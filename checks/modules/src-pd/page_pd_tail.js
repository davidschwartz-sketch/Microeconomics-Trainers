/* ================= STATE =================
   mode 1 = Helpful Review: the conditions and the rule stay on screen, the step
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
  1: 'The conditions and the elasticity rule stay on screen, the steps walk you through, and a wrong answer buys one more try.',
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
function geo(){ return GEO[currentProblem().id]; }

/* ================= DIAGRAM =================
   Two shapes. A SEGMENTED market is two panels side by side, each its own
   little monopoly with its own demand, MR and profit rectangle, because that
   is exactly how the firm solves it. PERFECT discrimination is one panel in
   which the entire area between demand and marginal cost is profit -- and the
   point of drawing it that way is that the student can see consumer surplus
   has nowhere left to be. */
const VB = { w: 620, h: 360 };
const SVGNS = 'http://www.w3.org/2000/svg';

function money(v){
  v = Number(v);
  const s = Math.abs(v) % 1 > 1e-9 ? Math.abs(v).toFixed(2)
                                   : Math.abs(v).toLocaleString('en-US');
  return (v < 0 ? '-$' : '$') + s;
}
function num(v){
  v = Number(v);
  return Math.abs(v) % 1 > 1e-9 ? String(+v.toFixed(2)) : String(v);
}

function drawGraph(){
  const svg = document.getElementById('graph');
  svg.innerHTML = '';
  const g = geo();
  const show = k => !!revealed[k];
  if(!g || g.kind === 'none'){
    const t = document.createElementNS(SVGNS, 'text');
    t.setAttribute('x', VB.w / 2); t.setAttribute('y', VB.h / 2);
    t.setAttribute('text-anchor', 'middle'); t.setAttribute('class', 'panel-name');
    t.textContent = 'This one is about the ideas, not the arithmetic.';
    svg.appendChild(t);
    return;
  }

  const el = (name, attrs, text, parent) => {
    const n = document.createElementNS(SVGNS, name);
    for(const k in attrs) n.setAttribute(k, attrs[k]);
    if(text !== undefined) n.textContent = text;
    (parent || svg).appendChild(n);
    return n;
  };

  const panels = g.panels || [g];
  const M = { l: 44, r: 16, t: 26, b: 40 };
  const gap = 24;
  const boxW = (VB.w - gap * (panels.length - 1)) / panels.length;

  panels.forEach((pn, i) => {
    const x0 = i * (boxW + gap);
    const P = { x0: x0 + M.l, x1: x0 + boxW - M.r, y0: VB.h - M.b, y1: M.t };
    const xmax = pn.xmax || (pn.a / pn.b) * 1.1;
    const ymax = pn.ymax || pn.a * 1.1;
    const X = q => P.x0 + (q / xmax) * (P.x1 - P.x0);
    const Y = v => P.y0 - (v / ymax) * (P.y0 - P.y1);
    const dAt = q => pn.a - pn.b * q;

    /* a clip so a curve run past the box is trimmed rather than escaping it */
    const clipId = 'clip' + i;
    const defs = el('defs', {});
    const cp = el('clipPath', { id: clipId }, undefined, defs);
    el('rect', { x: P.x0, y: P.y1, width: P.x1 - P.x0, height: P.y0 - P.y1 }, undefined, cp);
    const CLIP = 'url(#' + clipId + ')';

    if(panels.length > 1 || pn.name)
      el('text', { x: (P.x0 + P.x1) / 2, y: M.t - 10, 'text-anchor': 'middle',
                   class: 'panel-name' }, pn.name || '');

    /* axes */
    el('line', { class: 'axis', x1: P.x0, y1: P.y1, x2: P.x0, y2: P.y0 });
    el('line', { class: 'axis', x1: P.x0, y1: P.y0, x2: P.x1, y2: P.y0 });
    el('text', { x: (P.x0 + P.x1) / 2, y: VB.h - 8, 'text-anchor': 'middle',
                 class: 'lab' }, pn.xlab || 'Quantity');
    el('text', { x: x0 + 12, y: (P.y0 + P.y1) / 2, 'text-anchor': 'middle', class: 'lab',
                 transform: 'rotate(-90 ' + (x0 + 12) + ' ' + ((P.y0 + P.y1) / 2) + ')' },
       pn.ylab || 'Price ($)');

    /* ticks */
    const tick = pn.tick || Math.max(2, Math.round(xmax / 6));
    for(let q = tick; q <= xmax; q += tick){
      el('line', { class: 'grid', x1: X(q), y1: P.y0, x2: X(q), y2: P.y0 + 4 });
      el('text', { x: X(q), y: P.y0 + 16, 'text-anchor': 'middle', class: 'tick' }, num(q));
    }
    const vt = pn.vtick || Math.max(2, Math.round(ymax / 5));
    for(let v = vt; v <= ymax; v += vt){
      el('line', { class: 'grid', x1: P.x0 - 4, y1: Y(v), x2: P.x0, y2: Y(v) });
      el('text', { x: P.x0 - 7, y: Y(v) + 4, 'text-anchor': 'end', class: 'tick' }, money(v));
    }

    /* ---- the shaded regions, under the curves ---- */
    const poly = (pts, cls) =>
      el('polygon', { class: cls, 'clip-path': CLIP,
                      points: pts.map(pt => X(pt[0]) + ',' + Y(pt[1])).join(' ') });

    if(pn.profitKey && show(pn.profitKey)){
      if(pn.perfect)
        /* the whole triangle between demand and MC: every unit sold at its own
           buyer's valuation, so all of it is the firm's */
        poly([[0, pn.a], [0, pn.mc], [pn.q, pn.mc]], 'area profit');
      else
        poly([[0, pn.mc], [0, pn.p], [pn.q, pn.p], [pn.q, pn.mc]], 'area profit');
    }
    if(pn.csKey && show(pn.csKey) && !pn.perfect)
      poly([[0, pn.a], [0, pn.p], [pn.q, pn.p]], 'area cs');

    /* ---- the curves ---- */
    if(pn.dPts)
      el('polyline', { class: 'curve demand', 'clip-path': CLIP, fill: 'none',
                       points: pn.dPts.map(pt => X(pt[0]) + ',' + Y(pt[1])).join(' ') });
    else
      el('line', { class: 'curve demand', 'clip-path': CLIP,
                   x1: X(0), y1: Y(pn.a), x2: X(pn.a / pn.b), y2: Y(0) });
    if(!pn.noMr)
      el('line', { class: 'curve mr', 'clip-path': CLIP,
                   x1: X(0), y1: Y(pn.a), x2: X(pn.a / (2 * pn.b)), y2: Y(0) });
    el('line', { class: 'curve mc', 'clip-path': CLIP,
                 x1: X(0), y1: Y(pn.mc), x2: X(xmax), y2: Y(pn.mc) });

    /* Curve names, lifted clear of the axis. Both curves run down to the
       x-axis, so a label hung at the intercept lands on the axis line with
       the tick numbers just below it. Naming each curve part-way up instead
       keeps the label on its own curve and off everything else. */
    const name = (q, v, txt, cls, anchor) =>
      el('text', { x: Math.max(P.x0 + 4, Math.min(X(q) + 6, P.x1 - 4)),
                   y: Math.max(Y(v) - 7, P.y1 + 11),
                   class: cls, 'text-anchor': anchor || 'start' }, txt);
    name(pn.a / pn.b * 0.62, pn.a * 0.38, 'D', 'lab demand');
    if(!pn.noMr) name(pn.a / (2 * pn.b) * 0.08, pn.a * 0.93, 'MR', 'lab mr');
    el('text', { x: P.x1 - 2, y: Y(pn.mc) - 6, 'text-anchor': 'end', class: 'lab mc' }, 'MC');

    /* the elasticity figure, written on the panel it belongs to, so the
       comparison the step asks for is visible rather than remembered */
    if(pn.elas !== undefined && pn.elasKey && show(pn.elasKey))
      el('text', { x: (P.x0 + P.x1) / 2, y: P.y1 + 14, 'text-anchor': 'middle',
                   class: 'cs-zero' }, '|PED| = ' + pn.elas.toFixed(2));

    /* candidate single prices, one per step that works one out */
    (pn.marks || []).forEach(mk => {
      if(!show(mk.key)) return;
      el('line', { class: 'regline', x1: X(0), y1: Y(mk.p), x2: X(mk.q), y2: Y(mk.p) });
      el('circle', { class: mk.best ? 'marker comp' : 'marker', cx: X(mk.q), cy: Y(mk.p),
                     r: mk.best ? 5.5 : 4.5 });
      el('text', { x: Math.min(X(mk.q) + 8, P.x1 - 2), y: Y(mk.p) - 8, 'text-anchor': 'end',
                   class: mk.best ? 'flag comp' : 'flag' },
         money(mk.p) + ' \u2192 ' + num(mk.q) + (mk.profit !== undefined
           ? ', ' + money(mk.profit) : ''));
    });

    /* ---- the chosen point ---- */
    if(pn.pointKey && show(pn.pointKey) && pn.q !== undefined){
      el('line', { class: 'priceline', x1: X(0), y1: Y(pn.p), x2: X(pn.q), y2: Y(pn.p) });
      el('line', { class: 'priceline', x1: X(pn.q), y1: Y(0), x2: X(pn.q), y2: Y(pn.p) });
      el('circle', { class: 'marker', cx: X(pn.q), cy: Y(pn.p), r: 5.5 });
      el('text', { x: Math.min(X(pn.q) + 9, P.x1 - 2), y: Math.max(Y(pn.p) - 9, P.y1 + 11),
                   'text-anchor': 'end', class: 'flag' },
         num(pn.q) + ' at ' + money(pn.p));
    }
    /* perfect discrimination: the quantity it runs out to */
    if(pn.perfect && pn.quantityKey && show(pn.quantityKey)){
      el('line', { class: 'priceline', x1: X(pn.q), y1: Y(0), x2: X(pn.q), y2: Y(pn.mc) });
      el('circle', { class: 'marker comp', cx: X(pn.q), cy: Y(pn.mc), r: 5 });
      el('text', { x: X(pn.q) - 7, y: Y(pn.mc) + 16,
                   'text-anchor': 'end', class: 'flag comp' }, 'Q = ' + num(pn.q));
    }
    if(pn.perfect && show('efficient'))
      el('text', { x: X(pn.q) - 7, y: Y(pn.mc) + 30,
                   'text-anchor': 'end', class: 'flag comp' }, 'the competitive quantity');

    /* and the single-price point it is being measured against */
    if(pn.single && pn.compareKey && show(pn.compareKey)){
      el('line', { class: 'regline', x1: X(0), y1: Y(pn.single.p),
                   x2: X(pn.single.q), y2: Y(pn.single.p) });
      el('circle', { class: 'marker', cx: X(pn.single.q), cy: Y(pn.single.p), r: 4.5 });
      el('text', { x: Math.min(X(pn.single.q) + 8, P.x1 - 2), y: Y(pn.single.p) - 8,
                   'text-anchor': 'end', class: 'flag' },
         'one price ' + money(pn.single.p));
    }
    /* the segmented total set against the best single price, in words, because
       the two cannot both be drawn on one set of axes */
    if(pn.compareText && pn.compareKey && show(pn.compareKey))
      el('text', { x: (P.x0 + P.x1) / 2, y: P.y1 + 14, 'text-anchor': 'middle',
                   class: 'cs-zero' }, pn.compareText);

    /* CS = 0, said out loud on the diagram */
    /* Once the WHOLE area between demand and MC is shaded as profit there is
       nowhere left for consumer surplus to be, so the panel says so as soon as
       the shading appears -- not only in the problems that happen to have a
       step asking about it. That is the thing the diagram exists to show. */
    if(pn.perfect && pn.profitKey && show(pn.profitKey))
      el('text', { x: (P.x0 + P.x1) / 2, y: P.y1 + 16, 'text-anchor': 'middle',
                   class: 'cs-zero' },
         'Consumer surplus = $0'
         + (show('cs') ? ' \u2014 every dollar of it is profit' : '')
         + (show('dwl') ? '   \u00b7   Deadweight loss = $0' : ''));

    /* the profit figure, written on the shaded region */
    if(pn.profitKey && show(pn.profitKey) && pn.areaValue !== undefined)
      el('text', { x: X(pn.q * 0.30),
                   y: Y(pn.perfect ? pn.mc + (pn.a - pn.mc) * 0.35
                                   : pn.mc + (pn.p - pn.mc) * 0.34),
                   'text-anchor': 'middle', class: 'area-lab ps' },
         (pn.decomposeText && show('decompose')) ? pn.decomposeText : money(pn.areaValue));
  });
}

function graphNote(){
  const note = document.getElementById('graphNote');
  const g = geo();
  const bits = [];
  if(g && g.kind !== 'none'){
    (g.panels || [g]).forEach(pn => {
      const who = pn.name ? pn.name.toLowerCase() + ': ' : '';
      if(pn.pointKey && revealed[pn.pointKey])
        bits.push(who + num(pn.q) + ' at ' + money(pn.p));
      if(pn.quantityKey && revealed[pn.quantityKey])
        bits.push(who + 'output out to ' + num(pn.q) + ', where demand meets MC');
      if(pn.profitKey && revealed[pn.profitKey] && pn.profit !== undefined)
        bits.push(who + (pn.areaValue !== pn.profit
          ? money(pn.areaValue) + ' shaded, ' + money(pn.profit) + ' once the fixed cost is paid'
          : 'profit ' + money(pn.profit) + ' shaded'));
      if(pn.csKey && revealed[pn.csKey])
        bits.push(pn.perfect ? 'consumer surplus nil, and no deadweight loss'
                             : who + 'consumer surplus shaded above the price');
      if(pn.single && pn.compareKey && revealed[pn.compareKey])
        bits.push('the single-price outcome marked for comparison');
      (pn.marks || []).forEach(mk => {
        if(revealed[mk.key])
          bits.push(money(mk.p) + ' sells ' + num(mk.q)
                    + (mk.profit !== undefined ? ' for ' + money(mk.profit) : ''));
      });
      if(pn.compareText && pn.compareKey && revealed[pn.compareKey])
        bits.push(pn.compareText.toLowerCase());
    });
  }
  note.textContent = bits.length ? bits.join(' \u00b7 ') + '.'
    : (g && g.kind === 'none'
       ? 'No diagram for this one: it turns on the conditions and the welfare story, not a curve.'
       : 'Demand, marginal revenue and marginal cost are given. Everything else is drawn in as you work it out.');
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
/* A piece cannot be drawn without the pieces it stands on: a profit
   rectangle needs its own price and quantity on the panel first, and the
   second market's rectangle does not erase the first market's. */
function revealWith(key){
  revealed[key] = true;
  if(key === 'adultProfit') revealed.adult = true;
  if(key === 'both'){ revealed.adult = true; revealed.student = true;
                      revealed.adultProfit = true; }
  if(key === 'profit') revealed.quantity = true;
  if(key === 'cs' || key === 'dwl'){ revealed.quantity = true; revealed.profit = true; }
  if(key === 'decompose'){ revealed.profit = true; revealed.quantity = true; }
  if(key === 'efficient'){ revealed.quantity = true; revealed.profit = true;
                           revealed.compare = true; }
  if(key === 'compare'){ revealed.quantity = true;
                         revealed.q5 = true; revealed.q6 = true; revealed.best = true; }
  if(key === 'q6') revealed.q5 = true;
  if(key === 'best'){ revealed.q5 = true; revealed.q6 = true; }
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
