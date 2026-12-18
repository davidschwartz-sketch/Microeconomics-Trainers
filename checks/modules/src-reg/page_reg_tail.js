/* ================= STATE =================
   mode 1 = Helpful Review: the three benchmarks stay on screen, the step
   wording scaffolds, and a wrong answer buys one retry before the explanation.
   mode 2 = AP Exam Difficulty: no strip, exam wording, first answer counts,
   and no gridlines.
   Switching restarts the module, which is why the note says so. */
let mode = 1;
let problemOrder = [], pIdx = 0, sIdx = 0;
let optionOrder = [];
let answered = false, retryUsed = false, scoredThisStep = false;
let score = { correct: 0, total: 0 };
let trapCounts = {};
let perProblem = {};
let revealed = {};

/* Every step that has been finally answered, keyed by problem and step id:
   { picked, right, retryUsed }. This is what makes going BACK safe. The score
   is added the first time a step is finally answered and never again, so
   revisiting a step -- however many times, and whatever is clicked there --
   cannot move it. A student may go back to see where they went wrong; they
   cannot go back to earn the mark. */
let seen = {};
const stepKey = (p, st) => p.id + '|' + st.id;

/* How far a staged reveal has got. The caption runs outside drawGraph and so
   cannot borrow the one in there; without it a staged key reads as undefined
   and the caption quietly drops the line instead of reporting it. */
function stageOf(k){
  if(revealed[k]) return Infinity;
  let n = 0;
  for(const r in revealed){
    const m = /^(.+):(\d+)$/.exec(r);
    if(m && m[1] === k && revealed[r]) n = Math.max(n, +m[2]);
  }
  return n;
}

const MODE_NOTE = {
  1: 'The three benchmarks stay on screen, the steps walk you through, and a wrong answer buys one more try.',
  2: 'No reminders, no gridlines, exam wording, and the first answer counts. Switching restarts the module.',
};

function shuffledIndices(n){
  const a = [...Array(n).keys()];
  for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function currentProblem(){ return PROBLEMS[problemOrder[pIdx]]; }
function currentStep(){ return currentProblem().steps[sIdx]; }
function promptText(st){ return mode === 1 ? st.review : st.ap; }
function market(){ return MARKETS[currentProblem().market]; }
function geo(){ return GEO[currentProblem().id]; }

/* ================= DIAGRAM =================
   One frame for all nine, so the pictures can be compared. Nothing is drawn
   until the step that works it out has been answered. */
const GW = 560, GH = 430, M = { l: 56, r: 86, t: 20, b: 66 };
const PW = GW - M.l - M.r, PH = GH - M.t - M.b;
const SVGNS = 'http://www.w3.org/2000/svg';

function money(v){
  const r = Math.round(v * 100) / 100;
  const s = Number.isInteger(r) ? String(r) : r.toFixed(2);
  return r < 0 ? '-$' + s.slice(1) : '$' + s;
}

function drawGraph(){
  const mk = market(), g = geo();
  const svg = document.getElementById('graph');
  while(svg.firstChild) svg.removeChild(svg.firstChild);
  const X = q => M.l + (q / FRAME.xmax) * PW;
  const Y = p => M.t + PH - (p / FRAME.ymax) * PH;
  const el = (name, attrs, text, parent) => {
    const n = document.createElementNS(SVGNS, name);
    for(const k in attrs) n.setAttribute(k, attrs[k]);
    if(text !== undefined) n.textContent = text;
    (parent || svg).appendChild(n);
    return n;
  };
  /* A reveal key may be staged: 'two:1' then 'two:2'. Geometry that is a
     LIST -- two ATC readings, a subsidy and then a tax -- is drawn up to the
     stage reached, so a step never puts the next step's answer on the panel.
     A bare key still means "all of it". */
  const stage = k => {
    if(revealed[k]) return Infinity;
    let n = 0;
    for(const r in revealed){
      const m = /^(.+):(\d+)$/.exec(r);
      if(m && m[1] === k && revealed[r]) n = Math.max(n, +m[2]);
    }
    return n;
  };
  const show = k => !!revealed[k] || stage(k) > 0;
  const dAt = q => mk.a - mk.b * q;
  const mcAt = q => mk.mcSlope !== undefined ? mk.mcSlope * q : mk.mc;
  const atcAt = q => mk.mcSlope !== undefined ? (mk.mcSlope / 2) * q
                                              : mk.mc + mk.fc / q;
  const hasAtcCurve = mk.fc > 0 || mk.mcSlope !== undefined;

  const defs = el('defs', {});
  const clip = el('clipPath', { id: 'plotClip' }, undefined, defs);
  el('rect', { x: M.l, y: M.t, width: PW, height: PH }, undefined, clip);
  const CLIP = 'url(#plotClip)';

  /* labels are measured after drawing and moved afterwards, so the box a
     label reserves is the box the browser actually paints */
  const placed = [];
  const measure = (t, chars) => {
    let bb = null;
    try { bb = t.getBBox(); } catch(e) { bb = null; }
    if(bb && bb.width) return { x: bb.x, w: bb.width, top: bb.y, h: bb.height };
    const w = chars * 6.8, lx = +t.getAttribute('x'), a = t.getAttribute('text-anchor');
    return { x: a === 'end' ? lx - w : (a === 'middle' ? lx - w / 2 : lx), w: w,
             top: +t.getAttribute('y') - 11, h: 14 };
  };
  const clash = b => placed.some(o =>
    !(b.x2 <= o.x1 || b.x1 >= o.x2 || b.y2 <= o.y1 || b.y1 >= o.y2));
  const inside = b => b.y1 >= 2 && b.y2 <= GH - 2 && b.x1 >= 0 && b.x2 <= GW;
  const claim = t => { const m = measure(t, t.textContent.length);
                       placed.push({ x1: m.x - 2, y1: m.top - 1,
                                     x2: m.x + m.w + 2, y2: m.top + m.h + 1 }); };
  const label = (lx, ly, text, cls, anchor) => {
    const t = el('text', { class: cls, x: lx, y: ly, 'text-anchor': anchor || 'start' }, text);
    t.setAttribute('stroke', '#FFFFFF');
    t.setAttribute('stroke-width', '3');
    t.setAttribute('paint-order', 'stroke fill');
    const m = measure(t, String(text).length);
    const lift = ly - m.top;
    const boxAt = ty => ({ x1: m.x - 2, y1: ty - lift - 1,
                           x2: m.x + m.w + 2, y2: ty - lift + m.h + 1 });
    let chosen = null;
    for(let k = 0; k < 12 && chosen === null; k++){
      const ty = ly + (k === 0 ? 0 : (k % 2 ? -1 : 1) * 15 * Math.ceil(k / 2));
      const b = boxAt(ty);
      if(inside(b) && !clash(b)) chosen = ty;
    }
    if(chosen === null) chosen = ly;
    placed.push(boxAt(chosen));
    t.setAttribute('y', chosen);
    return t;
  };

  /* ---- grid (Helpful Review only), then axes ---- */
  if(mode === 1){
    for(let v = 2; v < FRAME.xmax; v += 2){
      el('line', { class: 'gridline', x1: X(v), y1: M.t, x2: X(v), y2: M.t + PH });
      claim(el('text', { class: 'tick', x: X(v), y: M.t + PH + 16,
                         'text-anchor': 'middle' }, String(v)));
    }
    for(let v = 4; v < FRAME.ymax; v += 4){
      el('line', { class: 'gridline', x1: M.l, y1: Y(v), x2: M.l + PW, y2: Y(v) });
      claim(el('text', { class: 'tick', x: M.l - 8, y: Y(v) + 4,
                         'text-anchor': 'end' }, '$' + v));
    }
  }
  el('line', { class: 'axis', x1: M.l, y1: M.t, x2: M.l, y2: M.t + PH });
  el('line', { class: 'axis', x1: M.l, y1: M.t + PH, x2: M.l + PW, y2: M.t + PH });
  claim(el('text', { class: 'lab', x: M.l + PW / 2, y: GH - 6,
                     'text-anchor': 'middle' }, 'Quantity'));
  el('text', { class: 'lab', x: 14, y: M.t + PH / 2, 'text-anchor': 'middle',
               transform: `rotate(-90 14 ${M.t + PH / 2})` }, 'Price / cost ($)');

  /* ---- shaded regions, under the curves ---- */
  const poly = (pts, cls) =>
    el('polygon', { class: cls, points: pts.map(([q, v]) => X(q) + ',' + Y(v)).join(' ') });
  /* R2 shades the stretch where demand sits above ATC: the profitable region */
  if(show('pick') && g.roots){
    const pts = [];
    for(let q = g.roots[0]; q <= g.roots[1] + 1e-9; q += 0.1) pts.push([q, dAt(q)]);
    for(let q = g.roots[1]; q >= g.roots[0] - 1e-9; q -= 0.1) pts.push([q, atcAt(q)]);
    poly(pts, 'band');
  }
  if(show('cs') && g.q !== undefined)
    poly([[0, g.p], [0, mk.a], [g.q, g.p]], 'area cs');
  if(show('profit') && g.atcQ !== undefined && g.q !== undefined){
    const top = Math.max(g.p, g.atcQ), bot = Math.min(g.p, g.atcQ);
    el('rect', { class: g.p >= g.atcQ ? 'rect-profit' : 'rect-loss',
                 x: X(0), y: Y(top), width: X(g.q) - X(0), height: Y(bot) - Y(top) });
  }
  (g.wedges || []).forEach(w => {
    if(!show(w.key)) return;
    const pts = [[w.q, w.p], [w.qEff, w.pEff], [w.q, mcAt(w.q)]];
    poly(pts, 'area dwl');
    poly(pts, 'area dwl hatch');
  });

  /* ---- the curves ---- */
  el('line', { class: 'curve demand', 'clip-path': CLIP,
               x1: X(0), y1: Y(mk.a), x2: X(mk.a / mk.b), y2: Y(0) });
  label(X(mk.a / mk.b) + 5, Y(0) - 4, 'D', 'lab demand');
  el('line', { class: 'curve mr', 'clip-path': CLIP,
               x1: X(0), y1: Y(mk.a), x2: X(mk.a / (2 * mk.b)), y2: Y(0) });
  label(X(mk.a / (2 * mk.b)) + 5, Y(0) + 14, 'MR', 'lab mr');
  if(mk.mcSlope !== undefined){
    el('line', { class: 'curve mc', 'clip-path': CLIP,
                 x1: X(0), y1: Y(0), x2: X(FRAME.xmax), y2: Y(mk.mcSlope * FRAME.xmax) });
    const qc = Math.min(FRAME.xmax * 0.78, (FRAME.ymax * 0.9) / mk.mcSlope);
    label(X(qc) + 7, Y(mk.mcSlope * qc) - 6, 'MC', 'lab mc');
  } else {
    el('line', { class: 'curve mc', 'clip-path': CLIP,
                 x1: X(0), y1: Y(mk.mc), x2: X(FRAME.xmax), y2: Y(mk.mc) });
    label(X(FRAME.xmax) + 5, Y(mk.mc) + 4, hasAtcCurve ? 'MC' : 'MC = ATC', 'lab mc');
  }
  if(hasAtcCurve){
    const pts = [];
    const qStart = mk.mcSlope !== undefined ? 0.1
                 : Math.max(mk.fc / (FRAME.ymax - mk.mc), 0.1);
    for(let q = qStart; q <= FRAME.xmax + 1e-9; q += 0.1) pts.push([q, atcAt(q)]);
    el('path', { class: 'curve atc', 'clip-path': CLIP,
                 d: pts.map(([q, v], i) => (i ? 'L' : 'M') + X(q) + ' ' + Y(v)).join(' ') });
    label(X(FRAME.xmax) + 5, Y(atcAt(FRAME.xmax)) + 4, 'ATC', 'lab atc');
  }

  /* ---- marked points ---- */
  const point = (q, v, cls, text, side) => {
    el('line', { class: 'qline', x1: X(q), y1: M.t + PH, x2: X(q), y2: Y(v) });
    el('circle', { class: cls, cx: X(q), cy: Y(v), r: 5 });
    if(text) label(X(q) + (side === 'end' ? -8 : 8), Y(v) - 8, text, 'flag', side);
  };
  /* ONE point, drawn once. The line through it says who chose the price:
     solid when the firm did, dashed when a regulator did. */
  const regulated = show('reg') || show('optimal');
  if((show('point') || regulated) && g.q !== undefined){
    el('line', { class: regulated ? 'regline' : 'priceline',
                 x1: X(0), y1: Y(g.p), x2: X(g.q), y2: Y(g.p) });
    point(g.q, g.p, show('optimal') ? 'marker comp' : 'marker',
          'Q = ' + g.q + ' at ' + money(g.p));
  }
  if(show('atc') && g.atcQ !== undefined){
    el('line', { class: 'atcline', x1: X(0), y1: Y(g.atcQ), x2: X(g.q), y2: Y(g.atcQ) });
    el('circle', { class: 'marker atc', cx: X(g.q), cy: Y(g.atcQ), r: 5 });
    label(X(0) + 6, Y(g.atcQ) + (g.atcQ < g.p ? 15 : -7), 'ATC ' + money(g.atcQ), 'lab atc');
  }
  if(show('profit') && g.atcQ !== undefined){
    const tall = Math.abs(Y(g.atcQ) - Y(g.p)) >= 24;
    label(X(g.q / 2), tall ? Y((g.p + g.atcQ) / 2) + 4 : Y(Math.min(g.p, g.atcQ)) + 17,
          (g.profit >= 0 ? 'Profit ' : 'Loss ') + money(Math.abs(g.profit)),
          'flag ' + (g.profit >= 0 ? 'profit' : 'loss'), 'middle');
  }
  if(show('roots') && g.roots){
    g.roots.forEach(q => {
      el('circle', { class: 'marker root', cx: X(q), cy: Y(dAt(q)), r: 6 });
      label(X(q), Y(dAt(q)) - 12, 'Q = ' + q, 'lab atc', 'middle');
    });
  }
  if(show('pick') && g.roots)
    el('circle', { class: 'marker pick', cx: X(g.q), cy: Y(g.p), r: 7 });
  if(show('ceiling') && g.ceil !== undefined){
    el('line', { class: 'ceilline', x1: X(0), y1: Y(g.ceil), x2: X(FRAME.xmax), y2: Y(g.ceil) });
    label(X(FRAME.xmax) + 5, Y(g.ceil) + 4, 'cap ' + money(g.ceil), 'flag ceil');
    if(g.qu !== undefined)
      point(g.qu, g.pu, 'marker root', 'was ' + g.qu + ' at ' + money(g.pu), 'end');
  }

  /* ---- R7's kinked effective MR, ON TOP of the cap it follows ---- */
  if(show('kink') && g.ceil !== undefined){
    const drop = Math.max(0, g.mrAtQ);
    el('polyline', { class: 'curve effmr', 'clip-path': CLIP,
                     points: [[0, g.ceil], [g.q, g.ceil], [g.q, drop]]
                       .map(([q, v]) => X(q) + ',' + Y(v)).join(' ') });
    label(X(g.q / 2), Y(g.ceil) - 9, 'effective MR', 'lab mr', 'middle');
  }
  if(show('compare') && g.points){
    g.points.forEach(pt => {
      el('line', { class: 'regline', x1: X(0), y1: Y(pt.p), x2: X(pt.q), y2: Y(pt.p) });
      point(pt.q, pt.p, 'marker', pt.label);
    });
  }
  if(g.twoQ && stage('two') > 0){
    g.twoQ.slice(0, stage('two')).forEach(q => {
      el('circle', { class: 'marker atc', cx: X(q), cy: Y(atcAt(q)), r: 5.5 });
      label(X(q) + 8, Y(atcAt(q)) - 7, money(atcAt(q)) + ' at ' + q, 'lab atc');
    });
  }
  if(g.shifts && stage('shift') > 0){
    g.shifts.slice(0, stage('shift')).forEach(sh => {
      el('line', { class: 'curve mc', 'clip-path': CLIP, 'stroke-dasharray': '5 4',
                   x1: X(0), y1: Y(sh.mc), x2: X(FRAME.xmax), y2: Y(sh.mc) });
      point(sh.q, sh.p, 'marker', sh.label);
    });
  }
  (g.wedges || []).forEach((w, i) => {
    if(!show(w.key)) return;
    if(i === 0){
      el('circle', { class: 'marker comp', cx: X(w.qEff), cy: Y(w.pEff), r: 5 });
      label(X(w.qEff) + 8, Y(w.pEff) + 14, 'efficient ' + w.qEff, 'flag comp');
    }
    label(X((2 * w.q + w.qEff) / 3) + 4, Y((w.p + w.pEff + mcAt(w.q)) / 3) + 4,
          'DWL ' + money(w.dwl), 'area-lab dwl');
  });

  ['legAtc:atcCurve', 'legReg:regLine', 'legCs:cs', 'legDwl:dwl'].forEach(pair => {
    const [id, key] = pair.split(':');
    const lit = key === 'atcCurve' ? hasAtcCurve
              : key === 'regLine' ? (show('reg') || show('optimal') || show('compare') || show('ceiling'))
              : show(key);
    document.getElementById(id).classList.toggle('off', !lit);
  });
}

function graphNote(){
  const note = document.getElementById('graphNote');
  const g = geo();
  const bits = [];
  if(revealed.point || revealed.reg || revealed.optimal)
    bits.push((revealed.point ? 'the firm sells ' : 'the regulator sets ') + g.q + ' at ' + money(g.p));
  if(revealed.atc && g.atcQ !== undefined) bits.push('ATC ' + money(g.atcQ) + ' at that quantity');
  if(revealed.profit && g.profit !== undefined)
    bits.push((g.profit >= 0 ? 'profit ' : 'a loss of ') + money(Math.abs(g.profit))
              + ' as the rectangle');
  if(revealed.cs) bits.push('consumer surplus ' + money(g.cs) + ' shaded above the price');
  if(revealed.roots) bits.push('demand meets ATC at ' + g.roots.join(' and '));
  if(revealed.pick) bits.push('the shaded stretch is where demand sits ABOVE ATC');
  if(stageOf('two') > 0 && g.twoQ)
    bits.push('ATC read at ' + g.twoQ.slice(0, stageOf('two')).join(' and '));
  if(revealed.ceiling) bits.push('the cap at ' + money(g.ceil) + ' drawn across');
  if(revealed.kink) bits.push('effective MR flat at the cap, then dropping at ' + g.q);
  if(stageOf('shift') > 0 && g.shifts)
    bits.push(g.shifts.slice(0, stageOf('shift')).map(sh => sh.label).join(' and ')
              + ': MC moved, and MR = MC with it');
  (g.wedges || []).forEach(w => {
    if(revealed[w.key])          /* the note runs outside drawGraph, so no show() here */
      bits.push('deadweight loss ' + money(w.dwl) + ' against the efficient ' + w.qEff);
  });
  if(revealed.compare) bits.push('all three regulated outcomes on one demand curve');
  note.textContent = bits.length ? bits.join(' · ') + '.'
    : 'Demand, marginal revenue and the cost curves are given. Everything else is drawn in as you work it out.';
  note.classList.toggle('waiting', !bits.length);
}

/* ================= THE RUN ================= */
function init(){
  /* ORDER is a list of groups: a group with `shuffle` reorders freely, a
     group with `fixed` holds its place. Problem 4 weighs up the three
     outcomes before it, so it cannot float; the rest of the first block can. */
  problemOrder = [];
  ORDER.forEach(grp => {
    const ids = grp.shuffle || [grp.fixed];
    const idx = ids.map(id => PROBLEMS.findIndex(p => p.id === id));
    const take = grp.shuffle ? shuffledIndices(idx.length).map(i => idx[i]) : idx;
    take.forEach(i => problemOrder.push(i));
  });
  pIdx = 0;
  score = { correct: 0, total: 0 };
  seen = {};
  trapCounts = {};
  perProblem = {};
  PROBLEMS.forEach(p => perProblem[p.id] = { correct: 0, total: 0 });
  document.getElementById('resultsPanel').classList.remove('show');
  document.getElementById('mainGrid').style.display = '';
  document.getElementById('metaRow').style.display = '';
  document.getElementById('resetRow').style.display = '';
  loadProblem();
}

function loadProblem(){
  sIdx = 0;
  revealed = {};
  const p = currentProblem();
  (p.given || []).forEach(k => revealed[k] = true);
  document.getElementById('bizName').textContent = p.title;
  document.getElementById('blurbText').textContent = p.scenario;
  document.getElementById('setupText').textContent = p.setup;
  document.getElementById('problemCount').textContent =
    `Problem ${pIdx + 1} of ${PROBLEMS.length}`;
  loadStep();
}

function loadStep(){
  answered = false; retryUsed = false; scoredThisStep = false;
  const p = currentProblem(), st = currentStep();
  const done = seen[stepKey(p, st)];

  /* Rebuild the diagram from the steps actually answered, so stepping back
     rolls the panel back with it instead of leaving later work on screen. */
  revealed = {};
  (p.given || []).forEach(k => revealed[k] = true);
  p.steps.forEach((s2, i) => {
    if(i > sIdx || !seen[stepKey(p, s2)]) return;
    if(s2.reveal) revealWith(s2.reveal);
  });
  document.getElementById('stepCount').textContent = `Step ${sIdx + 1} of ${p.steps.length}`;
  document.getElementById('scoreBadge').textContent = `Score: ${score.correct} / ${score.total}`;
  document.getElementById('promptText').textContent = promptText(st);
  document.getElementById('feedback').classList.remove('show');
  document.getElementById('feedbackVerdict').textContent = '';
  document.getElementById('feedbackExplain').textContent = '';
  document.getElementById('trapTag').textContent = '';
  document.getElementById('revisitNote').textContent = '';

  const nextBtn = document.getElementById('nextBtn');
  nextBtn.disabled = true;
  const lastStep = sIdx === p.steps.length - 1;
  const lastProblem = pIdx === PROBLEMS.length - 1;
  nextBtn.textContent = !lastStep ? 'Next step' : (lastProblem ? 'See your results' : 'Next problem');
  document.getElementById('reshuffleBtn').disabled = false;
  document.getElementById('backBtn').disabled = (pIdx === 0 && sIdx === 0);

  optionOrder = done ? done.order.slice() : shuffledIndices(4);
  renderOptions();
  if(done) restoreAnswered(done, st);
  drawGraph();
  graphNote();
}

/* A step you have come back to. It shows what you picked and why it was right
   or wrong, with the options locked: there is nothing to win here a second
   time, and the score has already been written. */
function restoreAnswered(done, st){
  answered = true; retryUsed = done.retryUsed;
  [...document.getElementById('optionsWrap').children].forEach((b, pos) => {
    b.disabled = true;
    if(optionOrder[pos] === 0) b.classList.add('correct');
    else if(optionOrder[pos] === done.picked) b.classList.add('incorrect');
  });
  document.getElementById('reshuffleBtn').disabled = true;
  const fb = document.getElementById('feedback');
  fb.classList.add('show');
  const v = document.getElementById('feedbackVerdict');
  const tag = document.getElementById('trapTag');
  if(done.right){
    v.textContent = done.retryUsed ? 'Right on the second try.' : 'Correct.';
    v.className = 'feedback-verdict correct';
    tag.textContent = '';
    document.getElementById('feedbackExplain').textContent = st.keyWhy;
  } else {
    const w = st.wrong[done.picked - 1];
    v.textContent = `Not quite — the answer is "${st.key}."`;
    v.className = 'feedback-verdict incorrect';
    tag.textContent = TRAPS[w.trap];
    document.getElementById('feedbackExplain').textContent = w.why;
  }
  document.getElementById('nextBtn').disabled = false;
  document.getElementById('revisitNote').textContent =
    'Looking back at a step you have already answered — the score for it is settled.';
}

function renderOptions(){
  const st = currentStep();
  const all = [st.key, ...st.wrong.map(w => w.text)];
  const wrap = document.getElementById('optionsWrap');
  wrap.innerHTML = '';
  optionOrder.forEach(idx => {
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.type = 'button';
    btn.textContent = all[idx];
    btn.addEventListener('click', () => handleAnswer(idx, btn));
    wrap.appendChild(btn);
  });
}

/* Reshuffle reorders the option TEXT and nothing else: the key keeps index 0
   in the data, so a reorder can never change which answer is right. */
function reshuffle(){
  if(answered) return;
  const before = optionOrder.join();
  let guard = 0;
  do { optionOrder = shuffledIndices(4); } while(optionOrder.join() === before && ++guard < 20);
  renderOptions();
}

/* a piece cannot be drawn without the pieces it stands on */
function revealWith(key){
  revealed[key] = true;
  if(key === 'atc' || key === 'cs') revealed.point = revealed.point || revealed.reg || revealed.optimal;
  if(key === 'profit'){ revealed.atc = true; revealed.point = revealed.point || revealed.reg; }
  if(key === 'reg') revealed.atc = true;   /* the price against ATC IS the profit */
  if(key === 'pick') revealed.roots = true;
  if(key === 'kink') revealed.ceiling = true;
  if(key === 'dwl' || key === 'dwl2')
    revealed.point = revealed.point || revealed.reg || revealed.ceiling;
}

function handleAnswer(idx, btn){
  if(answered) return;
  const p = currentProblem(), st = currentStep();
  /* A step already settled is never scored again, whatever is clicked on it.
     loadStep locks a revisited step, so this is a second lock behind the
     first: the score cannot be moved by going back. */
  if(seen[stepKey(p, st)]) return;
  const right = idx === 0;

  if(!right){
    const w = st.wrong[idx - 1];
    trapCounts[w.trap] = (trapCounts[w.trap] || 0) + 1;
  }

  if(!right && mode === 1 && !retryUsed){
    retryUsed = true;
    if(!scoredThisStep){ score.total++; perProblem[p.id].total++; scoredThisStep = true; }
    btn.classList.add('incorrect', 'spent');
    btn.disabled = true;
    const fb = document.getElementById('feedback');
    fb.classList.add('show');
    document.getElementById('trapTag').textContent = '';
    const v = document.getElementById('feedbackVerdict');
    v.textContent = 'Not that one — you have one more try.';
    v.className = 'feedback-verdict retry';
    document.getElementById('feedbackExplain').textContent =
      'That answer is already counted, so this try is for the understanding rather than the score. '
      + 'Look again at which rule the question is asking you to apply, and to which curve.';
    return;
  }

  answered = true;
  if(!scoredThisStep){ score.total++; perProblem[p.id].total++; scoredThisStep = true; }
  if(right && !retryUsed){ score.correct++; perProblem[p.id].correct++; }
  seen[stepKey(p, st)] = { picked: idx, right: right, retryUsed: retryUsed,
                           order: optionOrder.slice() };

  [...document.getElementById('optionsWrap').children].forEach((b, pos) => {
    b.disabled = true;
    if(optionOrder[pos] === 0) b.classList.add('correct');
    else if(b === btn) b.classList.add('incorrect');
  });
  document.getElementById('reshuffleBtn').disabled = true;
  document.getElementById('scoreBadge').textContent = `Score: ${score.correct} / ${score.total}`;

  const fb = document.getElementById('feedback');
  fb.classList.add('show');
  const v = document.getElementById('feedbackVerdict');
  const tag = document.getElementById('trapTag');
  if(right){
    v.textContent = retryUsed ? 'Right on the second try.' : 'Correct.';
    v.className = 'feedback-verdict correct';
    tag.textContent = '';
    document.getElementById('feedbackExplain').textContent = st.keyWhy;
  } else {
    const w = st.wrong[idx - 1];
    v.textContent = `Not quite — the answer is "${st.key}."`;
    v.className = 'feedback-verdict incorrect';
    tag.textContent = TRAPS[w.trap];
    document.getElementById('feedbackExplain').textContent = w.why;
  }

  if(st.reveal) revealWith(st.reveal);
  drawGraph();
  graphNote();
  document.getElementById('nextBtn').disabled = false;
}

document.getElementById('nextBtn').addEventListener('click', () => {
  const p = currentProblem();
  if(sIdx < p.steps.length - 1){ sIdx++; loadStep(); }
  else if(pIdx < PROBLEMS.length - 1){ pIdx++; loadProblem(); }
  else showResults();
});
document.getElementById('backBtn').addEventListener('click', () => {
  if(sIdx > 0){ sIdx--; loadStep(); }
  else if(pIdx > 0){
    pIdx--;
    const prev = currentProblem();
    loadProblem();
    sIdx = prev.steps.length - 1;
    loadStep();
  }
});
document.getElementById('reshuffleBtn').addEventListener('click', reshuffle);

/* ================= RESULTS ================= */
function showResults(){
  document.getElementById('mainGrid').style.display = 'none';
  document.getElementById('metaRow').style.display = 'none';
  document.getElementById('resetRow').style.display = 'none';

  const pct = score.total ? Math.round(score.correct / score.total * 100) : 0;
  const band = BANDS.find(b => pct >= b.min) || BANDS[BANDS.length - 1];
  const bandEl = document.getElementById('resultsBand');
  bandEl.textContent = band.label;
  bandEl.className = 'results-band ' + band.tone;
  document.getElementById('resultsScore').textContent =
    `${score.correct} / ${score.total}  ·  ${pct}%`;
  document.getElementById('resultsNote').textContent = band.note;

  const entries = Object.entries(trapCounts).sort((a, b) => b[1] - a[1]);
  const slip = document.getElementById('slipLine');
  slip.innerHTML = entries.length
    ? `Most common slip: <span>${TRAPS[entries[0][0]]}</span> — ${entries[0][1]} time`
      + (entries[0][1] === 1 ? '.' : 's.')
    : 'No wrong answers at all — there is no slip to name.';

  const body = document.getElementById('trapBody');
  body.innerHTML = '';
  if(!entries.length){
    body.innerHTML = '<tr><td class="topic-cell">Nothing to report</td><td class="topic-score full">0</td></tr>';
  } else {
    entries.forEach(([k, n]) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td class="topic-cell">${TRAPS[k]}</td><td class="topic-score low">${n}</td>`;
      body.appendChild(tr);
    });
  }
  document.getElementById('resultsPanel').classList.add('show');
  if(typeof window.scrollTo === 'function') window.scrollTo(0, 0);
}

/* ================= DIFFICULTY ================= */
function applyMode(){
  document.getElementById('identities').style.display = mode === 1 ? '' : 'none';
  document.getElementById('difficultyNote').textContent = MODE_NOTE[mode];
  [1, 2].forEach(n =>
    document.getElementById('lvl' + n + 'Btn').classList.toggle('active', mode === n));
}
[1, 2].forEach(n => document.getElementById('lvl' + n + 'Btn').addEventListener('click', () => {
  if(n === mode) return;
  mode = n;
  applyMode();
  init();                /* a mode change restarts the module, as the note says */
}));
document.getElementById('againBtn').addEventListener('click', init);
document.getElementById('resetBtn').addEventListener('click', init);

applyMode();
init();
</script>
</body>
</html>
