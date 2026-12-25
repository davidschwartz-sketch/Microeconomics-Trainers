/* Content guards, run against every trainer in the library.

   These started life inside the per-module checkers, where each one only ever
   saw a single file. Pulled out here they run across all 25, which is the
   whole point: a rule worth enforcing on the newest module is worth enforcing
   on the oldest one.

   Usage: node check-content.js [dir]   (default: the repo root) */
'use strict';
const fs = require('fs'), path = require('path');
const { extract } = require('./lib/extract');

const ROOT = process.argv[2] || path.join(__dirname, '..');
let fails = 0, checked = 0;
const problems = [];
const fail = (file, line, msg) => { problems.push({ file, line, msg }); fails++; };

/* ---------------------------------------------------------------- spelling
   The British forms are built from pieces on purpose. A blanket
   search-and-replace across this repo once rewrote a guard's own word list,
   turning the ban into its opposite -- the guard then demanded the very
   spelling it existed to forbid. Split strings survive that. */
const BRIT = [
  'behavi' + 'our', 'colo' + 'ur', 'favo' + 'ur', 'labo' + 'ur', 'neighbo' + 'ur',
  'hono' + 'ur', 'rumo' + 'ur', 'endeavo' + 'ur',
  'cent' + 're', 'fib' + 're', 'lit' + 're', 'met' + 're', 'theat' + 're',
  'anal' + 'yse', 'organi' + 'se', 'reali' + 'se', 'recogni' + 'se', 'maximi' + 'se',
  'minimi' + 'se', 'emphasi' + 'se', 'summari' + 'se', 'speciali' + 'se', 'utili' + 'se',
  'defen' + 'ce', 'offen' + 'ce', 'licen' + 'ce', 'practi' + 'se',
  'trave' + 'lled', 'cance' + 'lled', 'mode' + 'lling', 'labe' + 'lled',
  'judge' + 'ment', 'enro' + 'l ', 'whilst', 'amongst', 'dearer',
  'counci' + 'llor', 'programme',
];
/* words that merely contain a banned string are not the banned word */
const SPELL_OK = /\b(centred|centre[ds]?|specialist|specialty|practice|practices|practiced|practicing|licence[sd]?)\b/i;

/* ------------------------------------------------- positional references */
/* Two patterns, because the letter in "option B" has to be a CAPITAL. With the
   whole rule case-insensitive, "whichever choice a player used" read as
   "choice A", and a perfectly good distractor was reported as pointing at
   another option by position. */
const POSITIONAL = /\b(?:the\s+)?(?:first|second|third|fourth|last)\s+(?:option|choice|answer)\b|\b(?:answer|option|choice)\s+(?:above|below)\b/i;
const POSITIONAL_LETTER = /\b(?:option|choice|answer)\s+[A-D]\b/;
const pointsAtPosition = t => POSITIONAL.test(t) || POSITIONAL_LETTER.test(t);

function visibleText(src) {
  let b = src.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ');
  return b.replace(/<[^>]+>/g, ' ');
}

const files = fs.readdirSync(ROOT).filter(f => f.endsWith('.html') && f !== 'index.html').sort();

for (const f of files) {
  const file = path.join(ROOT, f);
  const src = fs.readFileSync(file, 'utf8');
  const items = extract(file);

  /* A file the extractor cannot read is NOT a clean file. */
  if (!items.length) { fail(f, 0, 'no question data found -- the checker is blind to this file, so it is unchecked, not clean'); continue; }

  /* ---- 1. structure ---- */
  for (const it of items) {
    if (it.shape === 'cards') continue;
    checked++;
    const n = it.options.length;
    if (n < 2) fail(f, it.line, `only ${n} option(s)`);
    const keys = it.options.filter(o => o.correct).length;
    if (keys !== 1) fail(f, it.line, `${keys} options marked correct (expected exactly 1)` + (it.prompt ? ` -- "${it.prompt.slice(0, 60)}"` : ''));
    if (it.correctIndex !== null && (it.correctIndex < 0 || it.correctIndex >= n))
      fail(f, it.line, `correct index ${it.correctIndex} out of range for ${n} options`);
    if (!it.prompt) fail(f, it.line, 'question has no prompt text');
    if (!it.explain) fail(f, it.line, `no explanation -- "${(it.prompt || '').slice(0, 60)}"`);

    /* ---- 2. duplicate options ---- */
    const norm = o => o.text.replace(/\s+/g, ' ').trim().toLowerCase();
    const seen = new Map();
    for (const o of it.options) {
      const k = norm(o);
      if (seen.has(k)) fail(f, it.line, `duplicate option "${o.text.slice(0, 50)}" -- a student can rule out two at once, and one of them may be the key`);
      seen.set(k, true);
    }

    /* ---- 3. the key must not be shaped differently from the distractors ----
       A key three times longer than every distractor is answerable without
       reading it. Only applied once the options are long enough for length to
       carry information: four bare money figures are not a tell. */
    const lens = it.options.map(o => o.text.length);
    if (Math.max(...lens) >= 14) {
      const key = it.options.find(o => o.correct);
      if (key) {
        const others = it.options.filter(o => !o.correct).map(o => o.text.length);
        const longest = Math.max(...others);
        if (key.text.length > longest * 1.85 && key.text.length - longest > 24)
          fail(f, it.line, `the key is ${key.text.length} chars against a longest distractor of ${longest} -- answerable on shape alone`);
      }
    }

    /* ---- 4. no option refers to another by position ---- */
    for (const o of it.options)
      if (pointsAtPosition(o.text))
        fail(f, it.line, `option refers to an answer by position: "${o.text.slice(0, 70)}" -- the deck is shuffled, so position means nothing`);
    if (pointsAtPosition(it.explain))
      fail(f, it.line, `explanation refers to an answer by position: "${it.explain.slice(0, 70)}"`);
  }

  /* ---- 5. trap tags: where a file tags its distractors, every one must be
            tagged, and every tag the page tallies must be reachable ---- */
  const tagged = items.filter(i => i.options.some(o => o.hadTrapKey));
  if (tagged.length) {
    const used = new Set();
    for (const it of tagged) {
      for (const o of it.options) {
        if (o.correct) continue;
        if (!o.trap) fail(f, it.line, `distractor "${o.text.slice(0, 44)}" carries no trap tag, so a student who picks it is told nothing`);
        else used.add(o.trap);
      }
    }
    /* every tag the page declares in its tally must actually occur */
    const decl = new Set();
    const tm = /TRAPS?\s*=\s*\{([\s\S]*?)\n\s*\}/.exec(src) || /"?traps"?\s*:\s*\{([\s\S]*?)\n\s*\}/.exec(src);
    if (tm) for (const k of tm[1].matchAll(/["']([a-z0-9-]{3,})["']\s*:/g)) decl.add(k[1]);
    for (const d of decl) if (!used.has(d)) fail(f, 0, `the tally declares trap "${d}" but no distractor carries it -- the tally row can never light up`);
    for (const u of used) if (decl.size && !decl.has(u)) fail(f, 0, `distractors use trap "${u}" but the tally does not declare it -- those picks are counted nowhere`);
  }

  /* ---- 6. American spelling, across the whole visible page ---- */
  const vis = visibleText(src);
  for (const w of BRIT) {
    const rx = new RegExp('\\b\\w*' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\w*', 'gi');
    for (const hit of vis.matchAll(rx)) {
      if (SPELL_OK.test(hit[0])) continue;
      fail(f, 0, `British spelling "${hit[0]}" (repo is American throughout)`);
      break;
    }
  }
}

/* ------------------------------------------------------------------ report */
console.log(`\ncontent checks over ${files.length} trainers, ${checked} questions\n`);
if (!problems.length) {
  console.log('  all clear\n');
  process.exit(0);
}
const byFile = {};
for (const p of problems) (byFile[p.file] = byFile[p.file] || []).push(p);
for (const f of Object.keys(byFile).sort()) {
  console.log(`  ${f}`);
  for (const p of byFile[f]) console.log(`      ${p.line ? 'line ' + String(p.line).padEnd(6) : '           '}${p.msg}`);
  console.log();
}
console.log(`${fails} problem(s) across ${Object.keys(byFile).length} file(s).\n`);
process.exit(1);
