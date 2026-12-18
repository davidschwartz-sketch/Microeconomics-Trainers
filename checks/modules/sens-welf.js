/* Sensitivity probe: break what each section watches and insist that THAT
   section reports it. Every mutation lands on a copy; the real page is never
   touched, and a mutation whose anchor matches nothing is reported rather
   than passing as a success.

   Usage: node sens_welf.js */
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');

const SRC = '/home/user/Microeconomics-Trainers/unit4-monopoly-welfare.html';
const TMP = path.join(__dirname, 'mutant-welf.html');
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
   onData(P => { byId(P, 'W1').steps[0].wrong[0].text = byId(P, 'W1').steps[0].key; })],

  ['1b a step with no AP wording of its own', 1,
   onData(P => { const st = byId(P, 'W2').steps[1]; st.ap = st.review; })],

  ['1c an explanation that only says no', 1,
   onData(P => { byId(P, 'W3').steps[2].wrong[0].why = 'Incorrect. Try again next time around.'; })],

  ['1d a right answer with nothing to read', 1,
   onData(P => { byId(P, 'W7').steps[4].keyWhy = 'Correct.'; })],

  ['2  a trap tag no option carries', 2,
   sub('"figure-swap": "Reported one of the problem’s other figures"',
       '"figure-swap": "Reported one of the problem’s other figures",\n '
     + '"never-used": "A trap nothing can reach"')],

  ['3a the problems dealt in the order they are written', 3,
   sub('  problemOrder = shuffledIndices(PROBLEMS.length)\n'
     + '    .filter(i => tail.indexOf(i) < 0).concat(tail);',
       '  problemOrder = [...Array(PROBLEMS.length).keys()]\n'
     + '    .filter(i => tail.indexOf(i) < 0).concat(tail);')],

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
     + "      + 'Look again at which area the question is asking you to measure, and from which price.';",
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

  ['7a a region shaded before its own step', 7,
   sub("  if(show('cs')){\n    poly(", "  if(true){\n    poly(")],

  ['7c the outline of what buyers lost, drawn from the start', 7,
   sub("  if(show('compare')){\n    poly(", "  if(true){\n    poly(")],

  ['7b a given that is never drawn', 7,
   sub('  p.given.forEach(k => revealed[k] = true);', '  p.given.forEach(k => k);')],

  ['8a consumer surplus drawn as base times height', 8,
   sub('    poly([[0, g.pm], [0, g.a], [g.qm, g.pm]], \'area cs\');',
       '    poly([[0, g.pm], [0, g.a], [g.qm, g.a], [g.qm, g.pm]], \'area cs\');')],

  ['8b producer surplus by the flat-MC rule where MC rises', 8,
   sub('    poly([[0, g.pm], [g.qm, g.pm], [g.qm, mcAt(g.qm)], [0, mcAt(0)]], \'area ps\');',
       '    poly([[0, g.pm], [g.qm, g.pm], [g.qm, mcAt(g.qm)], [0, mcAt(g.qm)]], \'area ps\');')],

  ['8c the wedge hung from the wrong corner', 8,
   sub('    const pts = [[g.qm, g.pm], [g.qc, g.pc], [g.qm, mcAt(g.qm)]];',
       '    const pts = [[0, g.pm], [g.qc, g.pc], [g.qm, mcAt(g.qm)]];')],

  ['9a a trap counted that was never clicked', 9,
   sub('    trapCounts[w.trap] = (trapCounts[w.trap] || 0) + 1;',
       "    trapCounts[w.trap] = (trapCounts[w.trap] || 0) + 1;\n"
     + "    trapCounts['forgot-half'] = (trapCounts['forgot-half'] || 0) + 1;")],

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
   onData(P => { byId(P, 'W1').steps[1].ap = 'Calculate consumer surplus. Show your work.'; })],

  ['13b a comma splice at the rewrite seam', 13,
   onData(P => { byId(P, 'W2').steps[2].ap = 'Calculate producer surplus, Make sure you know how to show your work.'; })],

  ['14a a declared given the blurb never states', 14,
   onData(P => { const p = byId(P, 'W6');
                 p.scenario = p.scenario.replace('sells 8 units at $12',
                                                 'sells its chosen quantity at the monopoly price'); })],

  ['14b a blurb that leans on the order of the deck', 14,
   onData(P => { const p = byId(P, 'W4');
                 p.scenario = 'The same cartridge market as the first problem. ' + p.scenario; })],

  ['15a the closing pair no longer pinned', 15,
   sub('  problemOrder = shuffledIndices(PROBLEMS.length)\n'
     + '    .filter(i => tail.indexOf(i) < 0).concat(tail);',
       '  problemOrder = shuffledIndices(PROBLEMS.length);')],

  ['15b the pair pinned in the wrong order', 15,
   sub('  const tail = PINNED_TAIL.map(id => PROBLEMS.findIndex(p => p.id === id));',
       '  const tail = PINNED_TAIL.map(id => PROBLEMS.findIndex(p => p.id === id)).reverse();')],

  ['16a a curve let off the panel', 16,
   sub("    el('line', { class: 'curve mc', 'clip-path': CLIP,\n"
     + "                 x1: X(0), y1: Y(0), x2: X(g.xmax), y2: Y(g.mcSlope * g.xmax) });",
       "    el('line', { class: 'curve mc',\n"
     + "                 x1: X(0), y1: Y(0), x2: X(g.xmax), y2: Y(g.mcSlope * g.xmax) });")],

  ['16b a figure printed twice on one diagram', 16,
   sub("  if(show('cs')) areaLabel(X(g.qm / 3), Y((g.a + 2 * g.pm) / 3) + 4,\n"
     + "                           'CS ' + money(g.cs), 'cs', 'middle');",
       "  if(show('cs')){ areaLabel(X(g.qm / 3), Y((g.a + 2 * g.pm) / 3) + 4,\n"
     + "                           'CS ' + money(g.cs), 'cs', 'middle');\n"
     + "                  areaLabel(X(g.qm / 3), Y((g.a + 2 * g.pm) / 3) + 40,\n"
     + "                           'CS ' + money(g.cs), 'cs', 'middle'); }")],

  ['16c a label nudged off the bottom of the drawing', 16,
   sub("    if(chosen === null) chosen = ly;      /* nothing clear: stay where it belongs */",
       "    if(chosen === null) chosen = ly;\n    if(cls.indexOf('comp') >= 0) chosen = GH + 40;")],

  ['16d a quantity label pushed up onto the axis', 16,
   sub("    if(chosen === null) chosen = ly;      /* nothing clear: stay where it belongs */",
       "    if(chosen === null) chosen = ly;\n    if(cls.indexOf('comp') >= 0) chosen = M.t + PH;")],

  ['8d the outlined loss no longer equal to its two pieces', 8,
   sub("    poly([[0, g.pm], [g.qm, g.pm], [g.qc, g.pc], [0, g.pc]], 'area lost');",
       "    poly([[0, g.pm], [g.qm, g.pm], [g.qm, g.pc], [0, g.pc]], 'area lost');")],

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
    execFileSync('node', [path.join(__dirname, 'check_welf.js'), TMP], { encoding: 'utf8' });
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
