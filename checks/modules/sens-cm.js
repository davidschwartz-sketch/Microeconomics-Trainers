/* Sensitivity probe: break what each section watches and insist THAT section
   reports it. Section 9 had already been passing on an empty set once in this
   build, so nothing here is taken on trust.

   Usage: node sens_cm.js */
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');

const SRC = '/home/user/Microeconomics-Trainers/unit4-which-curves-move.html';
const TMP = path.join(__dirname, 'mutant-cm.html');
const base = fs.readFileSync(SRC, 'utf8');

const sub = (from, to) => s => {
  const n = s.split(from).length - 1;
  if (n !== 1) throw new Error(`anchor matched ${n} times: ${JSON.stringify(from.slice(0, 70))}`);
  return s.replace(from, () => to);
};
const onConst = (name, f) => s => {
  const re = new RegExp('const ' + name + ' = ([\\s\\S]*?);\\n');
  const m = s.match(re);
  if (!m) throw new Error('no const ' + name);
  const v = JSON.parse(m[1]);
  const was = JSON.stringify(v);
  f(v);
  if (JSON.stringify(v) === was) throw new Error('the mutation left ' + name + ' untouched');
  return s.replace(re, () => 'const ' + name + ' = ' + JSON.stringify(v) + ';\n');
};
const byId = (C, id) => { const c = C.find(x => x.id === id); if (!c) throw new Error('no ' + id); return c; };

const CASES = [
  ['1a a repeated option', 1,
   onConst('CARDS', C => { byId(C, 'L1').wrong[0].text = byId(C, 'L1').key; })],

  ['1b an explanation that only says no', 1,
   onConst('CARDS', C => { byId(C, 'P2').wrong[0].why = 'Incorrect. Have another look next time.'; })],

  ['1c a right answer with nothing to read', 1,
   onConst('CARDS', C => { byId(C, 'D1').keyWhy = 'Correct.'; })],

  ['1d a card whose opening and shock do not add up', 1,
   onConst('CARDS', C => { byId(C, 'P1').shock = 'A tax arrives.'; })],

  ['1e the shared opening quietly different on one card', 1,
   onConst('CARDS', C => { const c = byId(C, 'D1');
                           c.intro = c.intro.replace('$16 a day', '$18 a day');
                           c.scen = c.intro + ' ' + c.shock; })],

  ['2  a trap tag no option carries', 2,
   onConst('TRAPS', T => { T['never-used'] = 'A trap nothing can reach'; })],

  ['3a the cards dealt in the order they are written', 3,
   sub('  order = shuffledIndices(CARDS.length);', '  order = [...Array(CARDS.length).keys()];')],

  ['3b the options rendered in written order', 3,
   sub('  optionOrder = shuffledIndices(4);', '  optionOrder = [0, 1, 2, 3];')],

  ['4a Reshuffle that also moves the answer', 4,
   sub('function reshuffle(){\n  if(answered) return;',
       'function reshuffle(){\n  if(answered) return;\n'
     + '  const c = currentCard(); const t = c.key; c.key = c.wrong[0].text; c.wrong[0].text = t;')],

  ['4b Reshuffle that does nothing', 4,
   sub('  do { optionOrder = shuffledIndices(4); } while(optionOrder.join() === was && ++guard < 20);',
       '  ;')],

  ['4c Reshuffle still live after the answer', 4,
   sub("  document.getElementById('reshuffleBtn').disabled = true;", '  ;')],

  ['5a AP-style keeping the reminder strip', 5,
   sub("  document.getElementById('identities').style.display = mode === 1 ? '' : 'none';",
       "  document.getElementById('identities').style.display = '';")],

  ['5b the step-through label on a quiz-card trainer', 5,
   sub('<button id="lvl2Btn" type="button">AP-style</button>',
       '<button id="lvl2Btn" type="button">AP Exam Difficulty</button>')],

  ['5c a wrong answer that leaves the options live', 5,
   sub('  [...document.getElementById(\'optionsWrap\').children].forEach((b, pos) => {\n    b.disabled = true;',
       '  [...document.getElementById(\'optionsWrap\').children].forEach((b, pos) => {\n    b.disabled = right;')],

  ['6  a mode change that keeps the score', 6,
   sub('  applyMode();\n  init();                /* a mode change restarts the deck, as the note says */',
       '  applyMode();')],

  ['7a the ghosts drawn before the answer', 7,
   sub('  if(showAfter && moved.length) drawState(before, true, moved);',
       '  if(moved.length || true) drawState(before, true, MOVES[card.after]);')],

  ['7b the "Before" legend key lit from the start', 7,
   sub("    document.getElementById('legGhost').style.visibility = 'hidden';",
       "    document.getElementById('legGhost').style.visibility = '';")],

  ['7d the panel opening on the post-shock curves', 7,
   sub('  const live = showAfter ? after : before;', '  const live = after;')],

  ['7e the monopoly point sitting at its post-shock place from the start', 7,
   sub('  point(live, false);', '  point(after, false);')],

  ['7c a card that moves nothing claiming it moved something', 7,
   sub("    note.innerHTML = '<b>No curve moved.</b> The picture is the one the card started with: '",
       "    note.innerHTML = '<b>Everything moved.</b> The picture is the one the card started with: '")],

  ['8a a moved curve with no ghost behind it', 8,
   sub('  if(showAfter && moved.length) drawState(before, true, moved);',
       "  if(showAfter && moved.length) drawState(before, true, moved.filter(k => k !== 'MC'));")],

  ['8b a ghost for a curve that did not move', 8,
   sub('  if(showAfter && moved.length) drawState(before, true, moved);',
       "  if(showAfter && moved.length) drawState(before, true, moved.concat(['MR']));")],

  ['8c the two states drawn almost on top of each other', 8,
   onConst('CASES', K => { K.utax.mc = 4.1; K.utax.q = 7.95; K.utax.p = 12.05; })],

  ['8d the monopoly point left at the old quantity', 8,
   sub('  point(live, false);', '  point(before, false);')],

  ['8e the shift arrow drawn whether or not the point moved', 8,
   sub('  if(movedPoint){\n    el(\'line\', { class: \'shiftarrow\'',
       '  if(showAfter){\n    el(\'line\', { class: \'shiftarrow\'')],

  ['9a MC drawn the wrong way', 9,
   sub("    if(want('MC'))\n      el('line', { class: cls('mc'), 'clip-path': CLIP,\n"
     + "                   x1: X(0), y1: Y(c.mc), x2: X(FRAME.xmax), y2: Y(c.mc) });",
       "    if(want('MC'))\n      el('line', { class: cls('mc'), 'clip-path': CLIP,\n"
     + "                   x1: X(0), y1: Y(8 - c.mc), x2: X(FRAME.xmax), y2: Y(8 - c.mc) });")],

  ['9b demand drawn the wrong way', 9,
   sub("    if(want('D'))\n      el('line', { class: cls('demand'), 'clip-path': CLIP,\n"
     + "                   x1: X(0), y1: Y(c.a), x2: X(c.qzero), y2: Y(0) });",
       "    if(want('D'))\n      el('line', { class: cls('demand'), 'clip-path': CLIP,\n"
     + "                   x1: X(0), y1: Y(44 - c.a), x2: X(44 - c.qzero), y2: Y(0) });")],

  ['9c MR left behind when demand shifts', 9,
   sub("    if(want('MR'))\n      el('line', { class: cls('mr'), 'clip-path': CLIP,\n"
     + "                   x1: X(0), y1: Y(c.a), x2: X(c.mrzero), y2: Y(0) });",
       "    if(want('MR'))\n      el('line', { class: cls('mr'), 'clip-path': CLIP,\n"
     + "                   x1: X(0), y1: Y(CASES[currentCard().before].a),\n"
     + "                   x2: X(CASES[currentCard().before].mrzero), y2: Y(0) });")],

  ['9d a demand shift that does not move MR at all', 9,
   onConst('MOVES', M => { M.demR = ['D']; M.demL = ['D']; })],

  ['10a a trap counted that was never clicked', 10,
   sub('    trapCounts[w.trap] = (trapCounts[w.trap] || 0) + 1;',
       "    trapCounts[w.trap] = (trapCounts[w.trap] || 0) + 1;\n"
     + "    trapCounts['mr-stays-put'] = (trapCounts['mr-stays-put'] || 0) + 1;")],

  ['10b wrong answers that are not counted at all', 10,
   sub('  else {\n    const w = card.wrong[i - 1];\n    trapCounts[w.trap]',
       '  else if(false) {\n    const w = card.wrong[i - 1];\n    trapCounts[w.trap]')],

  ['10c the card-type table counting the wrong card type', 10,
   sub('  perArea[card.area].total++;', "  perArea[AREAS[0]].total++;")],

  ['11a a band boundary moved', 11,
   sub('"min": 90,\n  "label": "Exam-ready"', '"min": 85,\n  "label": "Exam-ready"')],

  ['11b the monopsony note dropped', 11,
   sub('Monopsony &mdash; a single', 'This module &mdash; a single')],

  ['11c the trademark line dropped', 11,
   sub('AP&reg; is a trademark registered by the College Board, which is not affiliated with and does not endorse this product.',
       'AP is a registered trademark.')],

  ['11d the practice-feedback line dropped', 11,
   sub('This is practice feedback, not an AP score prediction.<br>', '')],

  ['12 the explanation shown before the answer', 12,
   sub("  document.getElementById('feedbackExplain').textContent = '';",
       "  document.getElementById('feedbackExplain').textContent = currentCard().keyWhy;")],

  ['13a browser storage', 13,
   sub('<script>', '<script>try{localStorage.getItem("x");}catch(e){}')],

  ['13b a design token dropped', 13,
   sub('--incorrect: #C23B3B;', '--incorrect: #C33B3B;')],

  ['13c the focus ring removed', 13,
   sub('.choice-btn:focus-visible{outline:3px solid var(--indigo);outline-offset:2px;}', '')],

  ['13d an option that is not a real button', 13,
   sub("    const btn = document.createElement('button');", "    const btn = document.createElement('div');")],

  ['14 a prompt four options cannot answer', 14,
   onConst('CARDS', C => { byId(C, 'L1').prompt = 'Draw the firm after the shock.'; })],

  ['15a a curve let off the panel', 15,
   sub("      el('line', { class: cls('mc'), 'clip-path': CLIP,\n"
     + "                   x1: X(0), y1: Y(c.mc), x2: X(FRAME.xmax), y2: Y(c.mc) });",
       "      el('line', { class: cls('mc'),\n"
     + "                   x1: X(0), y1: Y(c.mc), x2: X(FRAME.xmax), y2: Y(c.mc) });")],

  ['15b a label nudged off the bottom of the drawing', 15,
   sub('    if(chosen === null) chosen = ly;',
       "    if(chosen === null) chosen = ly;\n    if(cls.indexOf('flag') >= 0) chosen = GH + 30;")],

  ['15c a label printed twice', 15,
   sub("  label(X(live.q), M.t + PH + 32, 'Q = ' + live.q, 'flag', 'middle');",
       "  label(X(live.q), M.t + PH + 32, 'Q = ' + live.q, 'flag', 'middle');\n"
     + "  label(X(live.q) + 60, M.t + PH + 32, 'Q = ' + live.q, 'flag', 'middle');")],
];

let bad = 0;
for (const [name, want, mutate] of CASES) {
  let mutated;
  try { mutated = mutate(base); }
  catch (e) { console.log(`  ANCHOR  ${name}: ${e.message}`); bad++; continue; }
  if (mutated === base) { console.log(`  ANCHOR  ${name}: the mutation changed nothing`); bad++; continue; }
  fs.writeFileSync(TMP, mutated);

  let out;
  try {
    execFileSync('node', [path.join(__dirname, 'check_cm.js'), TMP], { encoding: 'utf8' });
    console.log(`  MISSED  ${name}: the suite still passed`); bad++;
    continue;
  } catch (e) { out = (e.stdout || '') + (e.stderr || ''); }

  const hit = new Set();
  let cur = null;
  for (const line of out.split('\n')) {
    const h = line.match(/^(\d+)\. /);
    if (h) cur = +h[1];
    if (/^ {2}FAIL/.test(line) && cur) hit.add(cur);
  }
  if (!hit.has(want)) {
    console.log(`  MISSED  ${name}: section ${want} stayed silent; sections [${[...hit]}] fired`);
    bad++;
  } else {
    const extra = [...hit].filter(x => x !== want);
    console.log(`  caught  ${name}  -> section ${want}` + (extra.length ? `  (also ${extra.join(', ')})` : ''));
  }
}
try { fs.unlinkSync(TMP); } catch (e) {}
console.log(bad ? `\nSENSITIVITY FAILED: ${bad} guard(s) did not fire`
                : '\nALL GUARDS FIRE WHEN THEIR TARGET IS BROKEN');
process.exit(bad ? 1 : 0);
