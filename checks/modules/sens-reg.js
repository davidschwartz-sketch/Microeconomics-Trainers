/* Sensitivity probe: break what each section watches and insist THAT section
   reports it.  Usage: node sens_reg.js */
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');

const SRC = '/home/user/Microeconomics-Trainers/unit4-regulating-a-monopoly.html';
const TMP = path.join(__dirname, 'mutant-reg.html');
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
const byId = (P, id) => { const p = P.find(x => x.id === id); if (!p) throw new Error('no ' + id); return p; };

const CASES = [
  ['1a a repeated option', 1,
   onConst('PROBLEMS', P => { byId(P, 'R1').steps[0].wrong[0].text = byId(P, 'R1').steps[0].key; })],
  ['1b an explanation that only says no', 1,
   onConst('PROBLEMS', P => { byId(P, 'R3').steps[1].wrong[0].why = 'Incorrect. Try again.'; })],
  ['1c a right answer with nothing to read', 1,
   onConst('PROBLEMS', P => { byId(P, 'R5').steps[3].keyWhy = 'Correct.'; })],
  ['1d a step with no AP wording of its own', 1,
   onConst('PROBLEMS', P => { const st = byId(P, 'R6').steps[1]; st.ap = st.review; })],

  ['2  a trap tag no option carries', 2,
   onConst('TRAPS', T => { T['never-used'] = 'A trap nothing can reach'; })],

  ['3a the options rendered in written order', 3,
   sub('  optionOrder = shuffledIndices(4);', '  optionOrder = [0, 1, 2, 3];')],
  ['3b the problems dealt in the order they are written', 3,
   sub('    const take = grp.shuffle ? shuffledIndices(idx.length).map(i => idx[i]) : idx;',
       '    const take = idx;')],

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
  ['5c AP mode keeping the benchmark strip', 5,
   sub("  document.getElementById('identities').style.display = mode === 1 ? '' : 'none';",
       "  document.getElementById('identities').style.display = '';")],
  ['5d AP mode still using the scaffolded wording', 5,
   sub('function promptText(st){ return mode === 1 ? st.review : st.ap; }',
       'function promptText(st){ return st.review; }')],
  ['5e the quiz-card label on a step-through trainer', 5,
   sub('<button id="lvl2Btn" type="button">AP Exam Difficulty</button>',
       '<button id="lvl2Btn" type="button">AP-style</button>')],

  ['6  a mode change that keeps the score', 6,
   sub('  applyMode();\n  init();                /* a mode change restarts the module, as the note says */',
       '  applyMode();')],

  ['7a the consumer-surplus triangle drawn from the start', 7,
   sub("  if(show('cs') && g.q !== undefined)", '  if(g.q !== undefined)')],
  ['7b the price line drawn from the start', 7,
   sub("  if((show('point') || regulated) && g.q !== undefined){", '  if(g.q !== undefined){')],
  ['7c the profitable band shaded before the step that picks it', 7,
   sub("  if(show('pick') && g.roots){", '  if(g.roots){')],
  ['7d the ceiling drawn before any answer', 7,
   sub("  if(show('ceiling') && g.ceil !== undefined){", '  if(g.ceil !== undefined){')],
  ['7e a reveal that puts nothing on the panel', 7,
   sub("  if(show('roots') && g.roots){", "  if(false && g.roots){")],

  ['8a the profit rectangle bounded by MC instead of ATC', 8,
   sub('    const top = Math.max(g.p, g.atcQ), bot = Math.min(g.p, g.atcQ);',
       '    const base = mcAt(g.q);\n'
     + '    const top = Math.max(g.p, base), bot = Math.min(g.p, base);')],
  ['8b the rectangle starting at the quantity instead of zero', 8,
   sub("                 x: X(0), y: Y(top), width: X(g.q) - X(0), height: Y(bot) - Y(top) });",
       "                 x: X(g.q / 2), y: Y(top), width: X(g.q) - X(g.q / 2), height: Y(bot) - Y(top) });")],
  ['8c a loss drawn in green', 8,
   sub("    el('rect', { class: g.p >= g.atcQ ? 'rect-profit' : 'rect-loss',",
       "    el('rect', { class: 'rect-profit',")],
  ['8d the P = ATC crossings marked off the demand curve', 8,
   sub("      el('circle', { class: 'marker root', cx: X(q), cy: Y(dAt(q)), r: 6 });",
       "      el('circle', { class: 'marker root', cx: X(q), cy: Y(dAt(q) + 3), r: 6 });")],
  ['8e the deadweight wedge hung from the wrong corner', 8,
   sub("    const pts = [[w.q, w.p], [w.qEff, w.pEff], [w.q, mcAt(w.q)]];",
       "    const pts = [[0, w.p], [w.qEff, w.pEff], [w.q, mcAt(w.q)]];")],

  ['8i only one of the two wedges drawn', 8,
   sub('  (g.wedges || []).forEach(w => {\n    if(!show(w.key)) return;',
       "  (g.wedges || []).filter(w => w.key === 'dwl').forEach(w => {\n    if(!show(w.key)) return;")],

  ['8j a wedge labelled with the other wedge\'s figure', 8,
   sub("          'DWL ' + money(w.dwl), 'area-lab dwl');",
       "          'DWL ' + money(w.dwl + 1), 'area-lab dwl');")],
  ['8f the kink put where MC meets the cap', 8,
   sub('                     points: [[0, g.ceil], [g.q, g.ceil], [g.q, drop]]',
       '                     points: [[0, g.ceil], [7, g.ceil], [7, drop]]')],
  ['8g an effective MR that is not flat at the cap', 8,
   sub('    const drop = Math.max(0, g.mrAtQ);',
       '    const drop = Math.max(0, g.mrAtQ); g = Object.assign({}, g, { ceil: g.ceil - 3 });')],
  ['8h a marked point off its own demand curve', 8,
   sub("    el('circle', { class: cls, cx: X(q), cy: Y(v), r: 5 });",
       "    el('circle', { class: cls, cx: X(q), cy: Y(v) - 4, r: 5 });")],

  ['9a the welfare comparison dealt before what it compares', 9,
   onConst('ORDER', O => { O[0].shuffle.push('R4'); O.splice(1, 1); })],
  ['9b the second half opened before the first was closed', 9,
   onConst('ORDER', O => { O[0].shuffle.push('R6'); O.splice(2, 1); })],
  ['9c nothing shuffled at all', 9,
   onConst('ORDER', O => { O[0] = { fixed: 'R1' };
                           O.splice(1, 0, { fixed: 'R2' }, { fixed: 'R3' }, { fixed: 'R5' }); })],

  ['10a a trap counted that was never clicked', 10,
   sub('    trapCounts[w.trap] = (trapCounts[w.trap] || 0) + 1;',
       "    trapCounts[w.trap] = (trapCounts[w.trap] || 0) + 1;\n"
     + "    trapCounts['smaller-root'] = (trapCounts['smaller-root'] || 0) + 1;")],
  ['10b wrong answers that are not counted at all', 10,
   sub('  if(!right){\n    const w = st.wrong[idx - 1];', '  if(false){\n    const w = st.wrong[idx - 1];')],

  ['11a a band boundary moved', 11,
   sub('"min": 90,\n  "label": "Exam-ready"', '"min": 85,\n  "label": "Exam-ready"')],
  ['11b the practice-feedback line dropped', 11,
   sub('This is practice feedback, not an AP score prediction.<br>', '')],
  ['11c the trademark line dropped', 11,
   sub('AP&reg; is a trademark registered by the College Board, which is not affiliated with and does not endorse this product.',
       'AP is a registered trademark.')],

  ['12 the explanation shown before the answer', 12,
   sub("  document.getElementById('feedbackExplain').textContent = '';",
       "  document.getElementById('feedbackExplain').textContent = st.keyWhy;")],

  ['13a browser storage', 13,
   sub('<script>', '<script>try{localStorage.getItem("x");}catch(e){}')],
  ['13b a design token dropped', 13,
   sub('--correct: #2F7D4F;', '--correct: #2E7D4E;')],
  ['13c an option that is not a real button', 13,
   sub("    const btn = document.createElement('button');", "    const btn = document.createElement('div');")],

  ['14 an instruction four options cannot follow', 14,
   onConst('PROBLEMS', P => { byId(P, 'R1').steps[1].ap = 'Calculate average total cost. Show your work.'; })],

  ['15c a figure printed twice on one panel', 15,
   sub("    point(g.q, g.p, show('optimal') ? 'marker comp' : 'marker',\n"
     + "          'Q = ' + g.q + ' at ' + money(g.p));",
       "    point(g.q, g.p, show('optimal') ? 'marker comp' : 'marker',\n"
     + "          'Q = ' + g.q + ' at ' + money(g.p));\n"
     + "    label(X(g.q) + 40, Y(g.p) - 30, 'Q = ' + g.q + ' at ' + money(g.p), 'flag');")],

  ['15a a curve let off the panel', 15,
   sub("    el('line', { class: 'curve mc', 'clip-path': CLIP,\n"
     + "                 x1: X(0), y1: Y(0), x2: X(FRAME.xmax), y2: Y(mk.mcSlope * FRAME.xmax) });",
       "    el('line', { class: 'curve mc',\n"
     + "                 x1: X(0), y1: Y(0), x2: X(FRAME.xmax), y2: Y(mk.mcSlope * FRAME.xmax) });")],
  ['15b a label nudged off the bottom of the drawing', 15,
   sub('    if(chosen === null) chosen = ly;',
       "    if(chosen === null) chosen = ly;\n    if(cls.indexOf('atc') >= 0) chosen = GH + 30;")],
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
    execFileSync('node', [path.join(__dirname, 'check_reg.js'), TMP], { encoding: 'utf8' });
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
