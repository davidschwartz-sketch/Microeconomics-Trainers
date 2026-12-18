/* Pull the question data out of any trainer in the library, whatever shape it
   uses. The pages were written over months and do not agree. Four shapes
   exist, and all four are normalized here into one record per question:
   { options:[{text,trap,correct}], prompt, explain, file, line, shape }

     classic   options:["a","b"], correct:1, explain:"..."
     objects   options:[{text,trap,why}], correct:1   (or trap:null marks the key)
     keywrong  key:"...", wrong:[{text,trap,why}]     (the Unit 4 step-throughs)
     cards     CARDS:[{text,category,direction}]      (shift-or-slide: the
               options are global lists, not per card)

   Brace matching, not a regex, so an options array containing a brace does
   not end the object early.

   The rule this module exists to enforce: it never returns an empty list
   quietly, and it never reports a shape it did not actually parse. A checker
   handed nothing passes everything -- that is how a guard fails silently, and
   it is the failure this library has hit more than once. */
'use strict';
const fs = require('fs');

function matchFrom(s, i) {
  const open = s[i], close = open === '[' ? ']' : '}';
  let depth = 0, q = null;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (q) { if (c === '\\') { j++; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === open) depth++;
    else if (c === close) { depth--; if (!depth) return j; }
  }
  return -1;
}

const unesc = s => { try { return JSON.parse('"' + s.replace(/\n/g, '\\n') + '"'); } catch (e) { return s; } };
const str = (block, key) => {
  const m = new RegExp('"?' + key + '"?\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"').exec(block);
  return m ? unesc(m[1]) : '';
};

/* split an array block into its top-level element sources */
function elements(block) {
  const out = [];
  let depth = 0, q = null, start = 0;
  for (let j = 0; j <= block.length; j++) {
    const c = block[j];
    if (j === block.length) { const t = block.slice(start).trim(); if (t) out.push(t); break; }
    if (q) { if (c === '\\') { j++; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') depth--;
    else if (c === ',' && !depth) { const t = block.slice(start, j).trim(); if (t) out.push(t); start = j + 1; }
  }
  return out;
}

/* one element -> {text, trap} whether it is a bare string or an object */
function optionOf(el) {
  const t = el.trim();
  if (t[0] === '"' || t[0] === "'") {
    const m = /^["']((?:[^"'\\]|\\.)*)["']$/.exec(t);
    return { text: m ? unesc(m[1]) : t.slice(1, -1), trap: null, hadTrapKey: false };
  }
  const text = str(t, 'text') || str(t, 'label') || str(t, 'opt');
  const tm = /"?trap"?\s*:\s*(null|"((?:[^"\\]|\\.)*)")/.exec(t);
  return { text, trap: tm && tm[2] !== undefined ? unesc(tm[2]) : null, hadTrapKey: !!tm };
}

function enclosingObject(src, at) {
  let depth = 0;
  for (let j = at; j >= 0; j--) {
    if (src[j] === '}') depth++;
    else if (src[j] === '{') { if (!depth) { const e = matchFrom(src, j); return e > 0 ? src.slice(j, e + 1) : ''; } depth--; }
  }
  return '';
}

const lineAt = (src, i) => src.slice(0, i).split('\n').length;

function extract(file) {
  const src = fs.readFileSync(file, 'utf8');
  const items = [];

  /* ---- shapes 1 & 2: an options array with a correct index ---- */
  let m, rx = /"?options"?\s*:\s*\[/g;
  while ((m = rx.exec(src))) {
    const lb = src.indexOf('[', m.index), le = matchFrom(src, lb);
    if (le < 0) continue;
    const els = elements(src.slice(lb + 1, le)).map(optionOf).filter(o => o.text);
    if (!els.length) continue;
    const obj = enclosingObject(src, m.index);
    const cm = /"?correct"?\s*:\s*(\d+)/.exec(src.slice(le, le + 400)) || /"?correct"?\s*:\s*(\d+)/.exec(obj);
    let correct = cm ? Number(cm[1]) : null;
    /* object options may instead mark the key with trap:null */
    if (correct === null && els.some(o => o.hadTrapKey)) {
      const i = els.findIndex(o => o.hadTrapKey && o.trap === null);
      if (i >= 0) correct = i;
    }
    els.forEach((o, i) => { o.correct = i === correct; });
    items.push({
      file, line: lineAt(src, m.index), shape: els.some(o => o.hadTrapKey) ? 'objects' : 'classic',
      options: els, correctIndex: correct,
      prompt: str(obj, 'prompt') || str(obj, 'q') || str(obj, 'question') || str(obj, 'ap') || str(obj, 'review'),
      explain: str(obj, 'explain') || str(obj, 'why') || str(obj, 'keyWhy'),
    });
  }

  /* ---- shape 3: key + wrong[] (the Unit 4 step-throughs) ---- */
  rx = /"?wrong"?\s*:\s*\[/g;
  while ((m = rx.exec(src))) {
    const lb = src.indexOf('[', m.index), le = matchFrom(src, lb);
    if (le < 0) continue;
    const wrong = elements(src.slice(lb + 1, le)).map(optionOf).filter(o => o.text);
    if (!wrong.length) continue;
    const obj = enclosingObject(src, m.index);
    const key = str(obj, 'key');
    if (!key) continue;
    const options = [{ text: key, trap: null, correct: true, hadTrapKey: false }]
      .concat(wrong.map(o => Object.assign(o, { correct: false })));
    items.push({
      file, line: lineAt(src, m.index), shape: 'keywrong', options, correctIndex: 0,
      prompt: str(obj, 'ap') || str(obj, 'review') || str(obj, 'prompt'),
      explain: str(obj, 'keyWhy') || str(obj, 'explain'),
    });
  }

  /* ---- shape 4: classify cards with global option lists ----
     ONLY when nothing above matched. In two trainers CARDS is the OUTER array
     that holds the options arrays already parsed above, so running this
     unconditionally counts every one of their questions twice. */
  const cm2 = items.length ? null : /(?:const|let|var)\s+CARDS\s*=\s*\[/.exec(src);
  if (cm2) {
    const lb = src.indexOf('[', cm2.index), le = matchFrom(src, lb);
    for (const el of elements(src.slice(lb + 1, le))) {
      const text = str(el, 'text');
      if (!text) continue;
      items.push({
        file, line: lineAt(src, lb), shape: 'cards',
        options: [{ text: str(el, 'category') + '/' + str(el, 'direction'), trap: null, correct: true }],
        correctIndex: 0, prompt: text, explain: str(el, 'explain'),
      });
    }
  }
  return items;
}

module.exports = { extract, matchFrom, elements, optionOf };

if (require.main === module) {
  const path = require('path');
  const dir = process.argv[2] || path.join(__dirname, '..', '..');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.html') && f !== 'index.html').sort();
  let empty = 0, totalQ = 0;
  for (const f of files) {
    const it = extract(path.join(dir, f));
    totalQ += it.length;
    const shapes = [...new Set(it.map(i => i.shape))].join('+') || '-';
    const noKey = it.filter(i => i.correctIndex === null).length;
    if (!it.length) { empty++; console.log(`  EMPTY   ${f}`); continue; }
    console.log(`  ${String(it.length).padStart(4)} q  ${String(it.reduce((a, b) => a + b.options.length, 0)).padStart(5)} opt  ` +
      `${shapes.padEnd(16)} ${noKey ? String(noKey).padStart(3) + ' no key' : '         '}  ${f}`);
  }
  console.log(`\n${files.length} trainers, ${totalQ} questions, ${empty} EMPTY.`);
  if (empty) { console.log('An empty trainer means the extractor is blind to its shape, not that it is clean.'); process.exit(1); }
}
