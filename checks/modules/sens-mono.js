/* Sensitivity probe: break what each section watches and insist that THAT
   section reports it. Every mutation lands on a copy; the real page is never
   touched, and a mutation whose anchor matches nothing is reported rather than
   passing as a success.

   Usage: node sens_mono.js */
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');

const SRC = '/home/user/Microeconomics-Trainers/unit4-monopoly-demand-to-profit.html';
const TMP = path.join(__dirname, 'mutant-mono.html');
const base = fs.readFileSync(SRC, 'utf8');

const sub = (from, to) => s => {
  const n = s.split(from).length - 1;
  if (n !== 1) throw new Error(`anchor matched ${n} times: ${JSON.stringify(from.slice(0, 70))}`);
  return s.replace(from, () => to);
};
/* data mutations go through the page's own PROBLEMS array, parsed and written
   back, so a mutation can never silently land on the wrong problem */
const RE = /const PROBLEMS = (\[[\s\S]*?\]);\n/;
const onData = f => s => {
  const P = JSON.parse(s.match(RE)[1]);
  const before = JSON.stringify(P);
  f(P);
  if (JSON.stringify(P) === before) throw new Error('the mutation left PROBLEMS untouched');
  return s.replace(RE, () => 'const PROBLEMS = ' + JSON.stringify(P) + ';\n');
};
const byId = (P, id) => { const p = P.find(x => x.id === id); if (!p) throw new Error('no ' + id); return p; };

const CASES = [
  ['1a a repeated option', 1,
   onData(P => { byId(P, 'M1').steps[0].wrong[0].text = byId(P, 'M1').steps[0].key; })],

  ['1b a step with no AP wording of its own', 1,
   onData(P => { const st = byId(P, 'M2').steps[1]; st.ap = st.review; })],

  ['1c an explanation that only says no', 1,
   onData(P => { byId(P, 'M4').steps[3].wrong[0].why = 'Incorrect. Try again next time around.'; })],

  ['1d a right answer with nothing to read', 1,
   onData(P => { byId(P, 'M5').steps[4].keyWhy = 'Correct.'; })],

  ['2  a trap tag no option carries', 2,
   sub('"shutdown-rule": "Used the long-run test where the short-run one belongs"',
       '"shutdown-rule": "Used the long-run test where the short-run one belongs",\n '
     + '"never-used": "A trap nothing can reach"')],

  ['3a the problems dealt in the order they are written', 3,
   sub('  problemOrder = shuffledIndices(PROBLEMS.length).filter(i => i !== lastIdx);',
       '  problemOrder = [...Array(PROBLEMS.length).keys()].filter(i => i !== lastIdx);')],

  ['3b the options rendered in written order', 3,
   sub('  optionOrder = shuffledIndices(4);', '  optionOrder = [0, 1, 2, 3];')],

  ['4a Reshuffle that also moves the answer', 4,
   sub('function reshuffle(){\n  if(answered) return;',
       'function reshuffle(){\n  if(answered) return;\n'
     + '  const st = currentStep(); const t = st.key; st.key = st.wrong[0].text; st.wrong[0].text = t;')],

  ['4b Reshuffle that does nothing', 4,
   sub('  do { optionOrder = shuffledIndices(4); } while(optionOrder.join() === before && ++guard < 20);',
       '  ;')],

  ['4c Reshuffle still live after the answer', 4,
   sub("  document.getElementById('reshuffleBtn').disabled = true;", '  ;')],

  ['5a the retry handed out in AP mode too', 5,
   sub('  if(!right && mode === 1 && !retryUsed){', '  if(!right && !retryUsed){')],

  ['5b a second try that still earns the point', 5,
   sub('  if(right && !retryUsed){ score.correct++; perProblem[p.id].correct++; }',
       '  if(right){ score.correct++; perProblem[p.id].correct++; }')],

  ['5c the whole explanation given away before the retry', 5,
   sub("    document.getElementById('feedbackExplain').textContent =\n"
     + "      'That answer is already counted, so this try is for the understanding rather than the score. '\n"
     + "      + 'Look again at which curve the question is asking you to read.';",
       "    document.getElementById('feedbackExplain').textContent = st.wrong[idx - 1].why;")],

  ['5d AP mode keeping the reminder strip', 5,
   sub("  document.getElementById('identities').style.display = mode === 1 ? '' : 'none';",
       "  document.getElementById('identities').style.display = '';")],

  ['5e AP mode still using the scaffolded wording', 5,
   sub('function promptText(st){ return mode === 1 ? st.review : st.ap; }',
       'function promptText(st){ return st.review; }')],

  ['6  a mode change that keeps the score', 6,
   sub('  applyMode();\n  init();                /* a mode change restarts the module, as the note says */',
       '  applyMode();')],

  ['7a MR drawn before it has been worked out', 7,
   sub("  if(show('mr') && !g.rows){", '  if(!g.rows){')],

  ['7b the rectangle drawn from the first step', 7,
   sub("  if(show('rect') && g.atc !== undefined){", '  if(g.atc !== undefined){')],

  ['7c a loss drawn in green', 7,
   sub("    el('rect', { class: g.p >= g.atc ? 'rect-profit' : 'rect-loss',",
       "    el('rect', { class: 'rect-profit',")],

  ['8a a rectangle that starts at the quantity instead of zero', 8,
   sub('                 x: X(0), y: Y(top), width: X(g.q) - X(0), height: Y(bot) - Y(top) });',
       '                 x: X(g.q / 2), y: Y(top), width: X(g.q) - X(g.q / 2), height: Y(bot) - Y(top) });')],

  ['8b a rectangle bounded by MC instead of ATC', 8,
   sub('    const top = Math.max(g.p, g.atc), bot = Math.min(g.p, g.atc);',
       '    const base = g.mc !== undefined ? g.mc : g.atc;\n'
     + '    const top = Math.max(g.p, base), bot = Math.min(g.p, base);')],

  ['9a a trap counted that was never clicked', 9,
   sub("    trapCounts[w.trap] = (trapCounts[w.trap] || 0) + 1;",
       "    trapCounts[w.trap] = (trapCounts[w.trap] || 0) + 1;\n"
     + "    trapCounts['revenue-max'] = (trapCounts['revenue-max'] || 0) + 1;")],

  ['9b wrong answers that are not counted at all', 9,
   sub('  if(!right){\n    const w = st.wrong[idx - 1];', '  if(false){\n    const w = st.wrong[idx - 1];')],

  ['10a a band boundary moved', 10,
   sub('"min": 90,\n  "label": "Exam-ready"', '"min": 85,\n  "label": "Exam-ready"')],

  ['10b the practice-feedback line dropped', 10,
   sub('This is practice feedback, not an AP score prediction.<br>', '')],

  ['10c the trademark line dropped', 10,
   sub('AP&reg; is a trademark registered by the College Board, which is not affiliated with and does not endorse this product.',
       'AP is a registered trademark.')],

  ['11 the explanation shown before the answer', 11,
   sub("  document.getElementById('feedbackExplain').textContent = '';",
       "  document.getElementById('feedbackExplain').textContent = st.keyWhy;")],

  ['12a browser storage', 12,
   sub('<script>', '<script>try{localStorage.getItem("x");}catch(e){}')],

  ['12b a design token dropped', 12,
   sub('--correct: #2F7D4F;', '--correct: #2E7D4E;')],

  ['13a an instruction four options cannot answer', 13,
   onData(P => { byId(P, 'M1').steps[1].ap = 'Calculate the profit-maximizing quantity. Show your work.'; })],

  ['13b a comma splice at the rewrite seam', 13,
   onData(P => { byId(P, 'M2').steps[2].ap = 'State the price per crossing, Make sure you can name the curve.'; })],

  ['14 a given used but never stated in the blurb', 14,
   onData(P => { const p = byId(P, 'M8');
                 p.scenario = p.scenario.replace(/, and its accountant[^.]*\./, '.'); })],

  ['15a the capstone no longer pinned last', 15,
   sub('  if(lastIdx >= 0) problemOrder.push(lastIdx);',
       '  if(lastIdx >= 0) problemOrder.unshift(lastIdx);')],

  ['15b nothing shuffled at all', 15,
   sub('  problemOrder = shuffledIndices(PROBLEMS.length).filter(i => i !== lastIdx);',
       '  problemOrder = [...Array(PROBLEMS.length).keys()].filter(i => i !== lastIdx);')],

  ['16a a curve let off the panel', 16,
   sub("    el('line', { class: 'curve mc', 'clip-path': CLIP,\n"
     + "                 x1: X(0), y1: Y(0), x2: X(g.xmax), y2: Y(g.mcSlope * g.xmax) });",
       "    el('line', { class: 'curve mc',\n"
     + "                 x1: X(0), y1: Y(0), x2: X(g.xmax), y2: Y(g.mcSlope * g.xmax) });")],

  ['16b a smooth MR line back on a whole-unit table', 16,
   sub("  if(show('mr') && !g.rows){", "  if(show('mr')){")],

  ['17a the grid left on at AP difficulty', 17,
   sub('  if(mode === 1){\n    const xs = niceStep(g.xmax), ys = niceStep(g.ymax);',
       '  if(true){\n    const xs = niceStep(g.xmax), ys = niceStep(g.ymax);')],

  ['17b the grid taken away in Helpful Review too', 17,
   sub('  if(mode === 1){\n    const xs = niceStep(g.xmax), ys = niceStep(g.ymax);',
       '  if(false){\n    const xs = niceStep(g.xmax), ys = niceStep(g.ymax);')],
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
    execFileSync('node', [path.join(__dirname, 'check_mono.js'), TMP], { encoding: 'utf8' });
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
