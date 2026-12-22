/* ================= STATE =================
   mode 1 = Helpful Review: the entry story and the excess-capacity note stay on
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
  1: 'The entry story and the excess-capacity note stay on screen, the steps walk you through, and a wrong answer buys one more try.',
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
   One panel per problem: demand, MR, the rising MC, and the U-shaped ATC.

   ATC is SAMPLED FROM ITS OWN FUNCTION, 8/Q + 2 + Q/2, not drawn as a
   convenient arc. That matters for problem 2: the long-run outcome is a
   tangency, and a tangency has to be a property of the geometry rather than
   something nudged into place by hand. If the curves were faked the slopes
   would not agree and the picture would quietly lie. */
const VB = { w: 600, h: 400 };
const SVGNS = 'http://www.w3.org/2000/svg';
const FCOST = 8;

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
const mcAt  = q => 2 + q;
const atcAt = q => FCOST / q + 2 + q / 2;
const avcAt = q => 2 + q / 2;

function drawGraph(){
  const svg = document.getElementById('graph');
  svg.innerHTML = '';
  const g = geo();
  if(!g) return;
  const show = k => !!revealed[k];

  const M = { l: 54, r: 20, t: 24, b: 48 };
  const P = { x0: M.l, x1: VB.w - M.r, y0: VB.h - M.b, y1: M.t };
  /* Step 2.1 sets the old demand curve against the new one, and that curve
     runs far above the frame the tangency needs. So the panel opens wide
     enough to hold both and zooms in once the firm's own point arrives. */
  const wide = g.wide && show('shift') && !show('point');
  const xmax = wide ? g.wide.xmax : g.xmax;
  const ymax = wide ? g.wide.ymax : g.ymax;
  const tickX = wide ? g.wide.tick : g.tick;
  const tickY = wide ? g.wide.vtick : g.vtick;
  const X = q => P.x0 + (q / xmax) * (P.x1 - P.x0);
  const Y = v => P.y0 - (v / ymax) * (P.y0 - P.y1);

  const el = (name, attrs, text, parent) => {
    const n = document.createElementNS(SVGNS, name);
    for(const k in attrs) n.setAttribute(k, attrs[k]);
    if(text !== undefined) n.textContent = text;
    (parent || svg).appendChild(n);
    return n;
  };
  const defs = el('defs', {});
  const cp = el('clipPath', { id: 'plot' }, undefined, defs);
  el('rect', { x: P.x0, y: P.y1, width: P.x1 - P.x0, height: P.y0 - P.y1 }, undefined, cp);
  const CLIP = 'url(#plot)';

  /* axes and ticks */
  el('line', { class: 'axis', x1: P.x0, y1: P.y1, x2: P.x0, y2: P.y0 });
  el('line', { class: 'axis', x1: P.x0, y1: P.y0, x2: P.x1, y2: P.y0 });
  el('text', { x: (P.x0 + P.x1) / 2, y: VB.h - 10, 'text-anchor': 'middle', class: 'lab' },
     'Quantity (hundreds of bottles)');
  el('text', { x: 14, y: (P.y0 + P.y1) / 2, 'text-anchor': 'middle', class: 'lab',
               transform: 'rotate(-90 14 ' + ((P.y0 + P.y1) / 2) + ')' }, 'Price / cost ($)');
  for(let q = tickX; q <= xmax + 1e-9; q += tickX){
    el('line', { class: 'grid', x1: X(q), y1: P.y0, x2: X(q), y2: P.y0 + 4 });
    el('text', { x: X(q), y: P.y0 + 17, 'text-anchor': 'middle', class: 'tick' }, num(q));
  }
  for(let v = tickY; v <= ymax + 1e-9; v += tickY){
    el('line', { class: 'grid', x1: P.x0 - 4, y1: Y(v), x2: P.x0, y2: Y(v) });
    el('text', { x: P.x0 - 7, y: Y(v) + 4, 'text-anchor': 'end', class: 'tick' }, money(v));
  }

  /* ---- the shaded rectangle: profit above ATC, loss below ---- */
  if(g.profitKey && show(g.profitKey) && Math.abs(g.profit) > 1e-9){
    const top = Math.max(g.p, g.atcQ), bot = Math.min(g.p, g.atcQ);
    el('rect', { class: 'area ' + (g.profit > 0 ? 'profit' : 'dwl'), 'clip-path': CLIP,
                 x: X(0), y: Y(top), width: X(g.q) - X(0), height: Y(bot) - Y(top) });
    el('text', { x: X(g.q / 2), y: (Y(top) + Y(bot)) / 2 + 4, 'text-anchor': 'middle',
                 class: 'area-lab ps' }, money(g.profit));
  }

  /* ---- the curves ---- */
  const sampled = (fn, cls, from) => {
    const pts = [];
    for(let q = from; q <= xmax + 1e-9; q += xmax / 240){
      const v = fn(q);
      if(v >= 0 && v <= ymax * 1.6) pts.push(X(q).toFixed(1) + ',' + Y(v).toFixed(1));
    }
    return el('polyline', { class: 'curve ' + cls, 'clip-path': CLIP, fill: 'none',
                            points: pts.join(' ') });
  };
  const straight = (a, slope, cls) =>
    el('line', { class: 'curve ' + cls, 'clip-path': CLIP,
                 x1: X(0), y1: Y(a), x2: X(a / slope), y2: Y(0) });

  if(g.ghost && show('shift') && !show('point')){
    straight(g.ghost.a, g.ghost.slope, 'demand ghost');
    el('text', { x: X(g.ghost.a / g.ghost.slope * 0.55) + 6,
                 y: Y(g.ghost.a * 0.45) - 6, class: 'lab demand', opacity: .55 }, 'D before');
  }
  straight(g.a, g.slope, 'demand');
  straight(g.a, 2 * g.slope, 'mr');
  el('line', { class: 'curve mc', 'clip-path': CLIP,
               x1: X(0), y1: Y(mcAt(0)), x2: X(xmax), y2: Y(mcAt(xmax)) });
  sampled(atcAt, 'atc', xmax / 240);
  if(g.showAvc) sampled(avcAt, 'avc', 0);

  /* curve names, each on its own curve and clear of the others */
  const name = (q, v, txt, cls, anchor) =>
    el('text', { x: Math.max(P.x0 + 4, Math.min(X(q) + 6, P.x1 - 4)),
                 y: Math.max(Y(v) - 7, P.y1 + 11), class: cls,
                 'text-anchor': anchor || 'start' }, txt);
  name(g.a / g.slope * 0.60, g.a * 0.40, 'D', 'lab demand');
  name(g.a / (2 * g.slope) * 0.10, g.a * 0.90, 'MR', 'lab mr');
  el('text', { x: P.x1 - 3, y: Y(Math.min(mcAt(xmax), ymax)) + 14, 'text-anchor': 'end',
               class: 'lab mc' }, 'MC');
  el('text', { x: X(xmax * 0.86), y: Y(atcAt(xmax * 0.86)) - 8, 'text-anchor': 'middle',
               class: 'lab atc' }, 'ATC');
  if(g.showAvc)
    el('text', { x: X(xmax * 0.5), y: Y(avcAt(xmax * 0.5)) + 15, 'text-anchor': 'middle',
                 class: 'lab' }, 'AVC');

  /* ---- the tangency, shown as the one slope both curves share ---- */
  if(show('tangency')){
    const half = xmax * 0.13;
    el('line', { class: 'tangent', 'clip-path': CLIP,
                 x1: X(g.q - half), y1: Y(g.p + g.slope * half),
                 x2: X(g.q + half), y2: Y(g.p - g.slope * half) });
    el('text', { x: X(g.q) + 12, y: Y(g.p) - 34, class: 'cs-zero' },
       'one slope, ' + num(-g.slope) + ', shared');
  }

  /* ---- the firm's chosen point ---- */
  if(g.pointKey && show(g.pointKey)){
    el('line', { class: 'priceline', x1: X(0), y1: Y(g.p), x2: X(g.q), y2: Y(g.p) });
    el('line', { class: 'priceline', x1: X(g.q), y1: Y(0), x2: X(g.q), y2: Y(g.p) });
    el('circle', { class: 'marker', cx: X(g.q), cy: Y(g.p), r: 5.5 });
    el('text', { x: X(g.q) + 9, y: Y(g.p) - 9, class: 'flag' },
       num(g.q) + ' at ' + money(g.p));
  }
  if(g.atcKey && show(g.atcKey) && Math.abs(g.atcQ - g.p) > 1e-6){
    el('circle', { class: 'marker atc', cx: X(g.q), cy: Y(g.atcQ), r: 5 });
    el('text', { x: X(g.q) + 9, y: Y(g.atcQ) + 15, class: 'lab atc' },
       'ATC ' + money(g.atcQ));
  } else if(g.atcKey && show(g.atcKey)){
    /* price and ATC coincide: say so once, rather than stack two labels */
    el('text', { x: X(g.q) - 10, y: Y(g.p) + 22, 'text-anchor': 'end', class: 'lab atc' },
       'ATC ' + money(g.atcQ) + ', the same');
  }
  if(g.showAvc && show('avc')){
    el('circle', { class: 'marker', cx: X(g.q), cy: Y(avcAt(g.q)), r: 4.5 });
    el('text', { x: X(g.q) + 9, y: Y(avcAt(g.q)) + 15, class: 'lab' },
       'AVC ' + money(avcAt(g.q)));
  }

  /* ---- least-cost scale, and the gap to it ---- */
  if(show('minatc') || show('gap') || show('pc') || show('compare') || show('atcgap')){
    el('circle', { class: 'marker comp', cx: X(g.qmin), cy: Y(g.atcmin), r: 5 });
    el('text', { x: X(g.qmin) + 9, y: Y(g.atcmin) - 9, class: 'flag comp' },
       'least ATC ' + money(g.atcmin) + ' at ' + num(g.qmin));
  }
  if(show('gap')){
    const y = Y(g.atcmin) + 30;
    el('path', { class: 'bracket', d: 'M' + X(g.q) + ',' + (y - 6) + ' L' + X(g.q) + ',' + y
                 + ' L' + X(g.qmin) + ',' + y + ' L' + X(g.qmin) + ',' + (y - 6) });
    el('text', { x: X((g.q + g.qmin) / 2), y: y + 15, 'text-anchor': 'middle',
                 class: 'cs-zero' }, 'excess capacity ' + num(g.qmin - g.q));
  }
  if(show('pc') || show('compare')){
    el('line', { class: 'regline', x1: X(0), y1: Y(g.atcmin), x2: X(g.qmin), y2: Y(g.atcmin) });
    el('text', { x: X(g.qmin) + 9, y: Y(g.atcmin) + 16, class: 'flag comp' },
       'perfect competition');
  }
  /* the two long runs set against each other, which is what the step asks */
  if(show('compare'))
    el('text', { x: (P.x0 + P.x1) / 2, y: P.y1 + 14, 'text-anchor': 'middle', class: 'cs-zero' },
       money(g.p) + ' and ' + num(g.q) + '   against   '
       + money(g.atcmin) + ' and ' + num(g.qmin));

  /* ---- the two gaps the verdict turns on ---- */
  if(show('mcgap')){
    el('line', { class: 'gapline', x1: X(g.q), y1: Y(g.p), x2: X(g.q), y2: Y(mcAt(g.q)) });
    el('text', { x: X(g.q) + 10, y: (Y(g.p) + Y(mcAt(g.q))) / 2 + 4, class: 'cs-zero' },
       'P \u2212 MC = ' + money(g.p - mcAt(g.q)));
  }
  if(show('atcgap')){
    el('line', { class: 'gapline', x1: X(g.qmin), y1: Y(g.atcQ), x2: X(g.qmin), y2: Y(g.atcmin) });
    el('text', { x: X(g.qmin) - 10, y: (Y(g.atcQ) + Y(g.atcmin)) / 2 + 4,
                 'text-anchor': 'end', class: 'cs-zero' },
       'ATC \u2212 least = ' + money(g.atcQ - g.atcmin));
  }

  /* a legend entry for something this panel does not draw is dimmed, so the
     key never promises a curve that is not there */
  const leg = (id, on) => {
    const e = document.getElementById(id);
    if(e) e.classList.toggle('off', !on);
  };
  leg('legAvc', !!g.showAvc);
  leg('legProfit', !!(g.profitKey && show(g.profitKey) && g.profit > 1e-9));
  leg('legLoss', !!(g.profitKey && show(g.profitKey) && g.profit < -1e-9));

  /* ---- elasticity, written where the step works it out ---- */
  if(g.elasAfter !== undefined && show('elasAfter'))
    el('text', { x: (P.x0 + P.x1) / 2, y: P.y1 + 14, 'text-anchor': 'middle', class: 'cs-zero' },
       'after the campaign  |PED| = ' + g.elasAfter.toFixed(2));
  if(g.elasBefore !== undefined && show('elasBefore'))
    el('text', { x: (P.x0 + P.x1) / 2, y: P.y1 + 30, 'text-anchor': 'middle', class: 'cs-zero' },
       'before  |PED| = ' + g.elasBefore.toFixed(2) + '  \u2014  less elastic now');
}

function graphNote(){
  const note = document.getElementById('graphNote');
  const g = geo();
  const bits = [];
  if(g){
    if(revealed.shift) bits.push('the demand curve before entry, dashed');
    if(g.pointKey && revealed[g.pointKey]) bits.push(num(g.q) + ' at ' + money(g.p));
    if(g.atcKey && revealed[g.atcKey]) bits.push('ATC ' + money(g.atcQ) + ' at that quantity');
    if(revealed.avc) bits.push('AVC ' + money(avcAt(g.q)) + ', below the price');
    if(g.profitKey && revealed[g.profitKey] && Math.abs(g.profit) > 1e-9)
      bits.push((g.profit > 0 ? 'profit ' : 'a loss of ') + money(Math.abs(g.profit))
                + ' as the rectangle');
    if(g.profitKey && revealed[g.profitKey] && Math.abs(g.profit) <= 1e-9)
      bits.push('no rectangle at all: price and ATC are the same ' + money(g.p));
    if(revealed.tangency) bits.push('demand and ATC sharing one slope at the touching point');
    if(revealed.minatc) bits.push('least ATC ' + money(g.atcmin) + ' at ' + num(g.qmin));
    if(revealed.gap) bits.push('excess capacity of ' + num(g.qmin - g.q));
    if(revealed.pc || revealed.compare) bits.push('the competitive long run marked for comparison');
    if(revealed.mcgap) bits.push('price above marginal cost by ' + money(g.p - mcAt(g.q)));
    if(revealed.atcgap) bits.push('ATC above its own least by ' + money(g.atcQ - g.atcmin));
    if(revealed.elasAfter) bits.push('|PED| ' + g.elasAfter.toFixed(2) + ' after the campaign');
    if(revealed.elasBefore) bits.push('|PED| ' + g.elasBefore.toFixed(2) + ' before it');
  }
  note.textContent = bits.length ? bits.join(' \u00b7 ') + '.'
    : 'Demand, marginal revenue, marginal cost and average total cost are given. Everything else is drawn in as you work it out.';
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
/* A piece cannot be drawn without the pieces it stands on: a profit rectangle
   needs its own point first, and every verdict needs the point it is about. */
function revealWith(key){
  revealed[key] = true;
  if(key === 'atc') revealed.point = true;
  if(key === 'profit'){ revealed.point = true; revealed.atc = true; }
  if(key === 'avc'){ revealed.point = true; revealed.profit = true; }
  if(key === 'tangency'){ revealed.point = true; revealed.profit = true; }
  if(key === 'gap') revealed.minatc = true;
  if(key === 'compare'){ revealed.pc = true; revealed.point = true; }
  if(key === 'mcgap') revealed.point = true;
  if(key === 'atcgap'){ revealed.point = true; revealed.minatc = true; }
  if(key === 'elasBefore') revealed.elasAfter = true;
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
