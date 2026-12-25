/* ================= STATE =================
   mode 1 = Helpful Review: the definitions strip stays on screen, the wording
   walks you through, and a wrong answer buys one retry before the explanation.
   mode 2 = AP Exam Difficulty: no strip, exam wording, first answer counts.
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
   { picked, right, retryUsed, order }. This is what makes going BACK safe.
   The score is added the first time a step is finally answered and never
   again, so revisiting a step -- however many times, and whatever is clicked
   there -- cannot move it. A student may go back to see where they went
   wrong; they cannot go back to earn the mark. */
let seen = {};
const stepKey = (p, st) => p.id + '|' + st.id;

const MODE_NOTE = {
  1: 'The definitions stay on screen, the steps walk you through, and a wrong answer buys one more try.',
  2: 'No reminders, exam wording, and the first answer counts. Switching restarts the module.',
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
const show = k => !!revealed[k];

function money(v){
  v = Number(v);
  const s = Math.abs(v) % 1 > 1e-9 ? Math.abs(v).toFixed(2)
                                   : Math.abs(v).toLocaleString('en-US');
  return (v < 0 ? '-$' : '$') + s;
}
function num(v){
  v = Number(v);
  return Math.abs(v) % 1 > 1e-9 ? String(+v.toFixed(2))
                                : v.toLocaleString('en-US');
}

/* Which of the three panels is on screen. The concentration problems get a
   share table, the duopoly problems a demand diagram, and the game problems
   the payoff matrix -- problem 6 starts on the diagram and becomes the matrix
   the moment the matrix itself is worked out. */
function panelMode(){
  const g = geo();
  if(!g) return 'market';
  if(g.panel === 'shares') return 'shares';
  if(g.panel === 'matrix' && show('matrix')) return 'matrix';
  return 'market';
}

function drawPanel(){
  const which = panelMode();
  const g = geo() || {};
  document.getElementById('sharesWrap').classList.toggle('show', which === 'shares');
  document.getElementById('matrixWrap').classList.toggle('show', which === 'matrix');
  document.getElementById('graphWrap').style.display = which === 'market' ? '' : 'none';
  document.getElementById('legend').style.display = which === 'market' ? '' : 'none';
  document.getElementById('panelTitle').textContent =
    which === 'shares' ? (g.markets ? 'Two markets, side by side' : 'The market, firm by firm')
      : which === 'matrix' ? (g.ledger && g.ledger.length
          ? 'The same matrix, played five times over'
          : 'What each firm earns, by what both of them do')
      : 'Market demand, and where each outcome lands';
  if(which === 'shares') drawShares();
  else if(which === 'matrix') drawMatrix();
  else drawGraph();
  panelNote();
}

/* ================= THE SHARE TABLE =================
   Problems 1 to 3 are arithmetic on a list of shares, so the panel is that
   list. Nothing is drawn before the step that works it out: the squares
   column stays empty until HHI is asked for, and the four-firm block is
   shaded only once CR4 has been answered. */
function drawShares(){
  const g = geo();
  const tbl = document.getElementById('shareTable');
  const sum = document.getElementById('shareSum');
  tbl.innerHTML = '';
  sum.innerHTML = '';
  if(!g) return;

  const row = (cells, cls, parent) => {
    const tr = document.createElement('tr');
    if(cls) tr.className = cls;
    cells.forEach(c => {
      const el = document.createElement(c.head ? 'th' : 'td');
      if(c.cls) el.className = c.cls;
      if(c.span) el.colSpan = c.span;
      el.textContent = c.text;
      tr.appendChild(el);
    });
    parent.appendChild(tr);
    return tr;
  };
  const head = document.createElement('thead');
  const body = document.createElement('tbody');
  tbl.appendChild(head); tbl.appendChild(body);

  /* problem 2 sets two whole markets side by side */
  if(g.markets){
    const wantA = show('cr4both') || show('hhiA') || show('contrast');
    const wantB = show('cr4both') || show('hhiB') || show('contrast');
    row([{ head: true, text: 'Market' }, { head: true, text: 'Shares' },
         { head: true, text: 'CR4' }, { head: true, text: 'HHI' }], null, head);
    g.markets.forEach((m, i) => {
      const seenCr4 = show('cr4both') || show('contrast');
      const seenHhi = (i === 0 ? show('hhiA') : show('hhiB')) || show('contrast');
      row([{ text: m.name, cls: 'firm' },
           { text: m.shares.map(s => s + '%').join('  ') },
           { text: seenCr4 ? num(m.cr4) : '\u2014', cls: seenCr4 ? 'hit' : '' },
           { text: seenHhi ? num(m.hhi) : '\u2014', cls: seenHhi ? 'hit' : '' }],
          null, body);
    });
    const lines = [];
    if(wantA && wantB && (show('cr4both') || show('contrast')))
      lines.push('CR4 is <b>' + num(g.markets[0].cr4) + '</b> in both: four firms, the whole market.');
    if(show('hhiA'))
      lines.push(g.markets[0].name + ' squares to <b>' + num(g.markets[0].hhi) + '</b> \u2014 '
                 + g.markets[0].shares.map(s => s + '\u00b2').join(' + '));
    if(show('hhiB'))
      lines.push(g.markets[1].name + ' squares to <b>' + num(g.markets[1].hhi) + '</b> \u2014 '
                 + g.markets[1].shares.map(s => s + '\u00b2').join(' + '));
    if(show('contrast'))
      lines.push('Same CR4, and HHI <b>' + num(g.markets[1].hhi - g.markets[0].hhi)
                 + '</b> points apart. Squaring is what tells them apart.');
    sum.innerHTML = lines.map(l => '<span class="line">' + l + '</span>').join('');
    return;
  }

  /* problems 1 and 3: one market, six firms */
  const merged = g.merge && show('newhhi');
  const shares = merged ? g.newShares : g.shares;
  const names = merged ? g.newNames : g.names;
  const squares = show('hhi') || show('newhhi') || show('delta');
  row([{ head: true, text: 'Firm' }, { head: true, text: 'Share' },
       { head: true, text: 'Share\u00b2' }], null, head);
  const top = [...shares].sort((a, b) => b - a).slice(0, 4);
  /* the four largest BY ROW, so two firms on the same share are not both
     shaded when only one of them belongs in the top four */
  const topRows = [...shares.keys()].sort((a, b) => shares[b] - shares[a]).slice(0, 4);
  shares.forEach((s, i) => {
    row([{ text: names[i], cls: 'firm' },
         { text: s + '%' },
         { text: squares ? num(s * s) : '\u2014', cls: 'sq' }],
        topRows.includes(i) && show('cr4') ? 'top4' : null, body);
  });
  row([{ text: merged ? 'Merged market' : 'All firms', cls: 'firm' },
       { text: shares.reduce((a, b) => a + b, 0) + '%' },
       { text: squares ? num(shares.reduce((a, b) => a + b * b, 0)) : '\u2014' }],
      'total', body);

  const lines = [];
  if(show('cr4'))
    lines.push('CR4 = ' + top.join(' + ') + ' = <b>' + num(g.cr4) + '</b>, the shaded four.');
  if(show('hhi'))
    lines.push('HHI = ' + g.shares.map(s => s + '\u00b2').join(' + ') + ' = <b>' + num(g.hhi) + '</b>.');
  if(show('delta'))
    lines.push('A merger of ' + g.merge[0] + '% with ' + g.merge[1] + '% changes HHI by 2ab = 2 \u00d7 '
               + g.merge[0] + ' \u00d7 ' + g.merge[1] + ' = <b>' + num(g.delta) + '</b>.');
  if(show('newhhi'))
    lines.push('HHI after the merger: ' + num(g.hhi) + ' + ' + num(g.delta) + ' = <b>'
               + num(g.newHhi) + '</b>, which the merged shares give directly.');
  sum.innerHTML = lines.map(l => '<span class="line">' + l + '</span>').join('');
}

/* ================= THE DEMAND DIAGRAM =================
   One market, P = 24 - 2Q on COMBINED output, with MR and a marginal cost
   that sits on the axis. Each outcome is drawn only once its own step has
   been answered, and a profit rectangle is never drawn without the price and
   quantity it is built on. */
const VB = { w: 600, h: 400 };
const SVGNS = 'http://www.w3.org/2000/svg';

function drawGraph(){
  const svg = document.getElementById('graph');
  svg.innerHTML = '';
  const g = geo();
  if(!g || !g.a) return;

  const M = { l: 56, r: 22, t: 26, b: 50 };
  const P = { x0: M.l, x1: VB.w - M.r, y0: VB.h - M.b, y1: M.t };
  const xmax = g.xmax, ymax = g.ymax;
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

  el('line', { class: 'axis', x1: P.x0, y1: P.y1, x2: P.x0, y2: P.y0 });
  el('line', { class: 'axis', x1: P.x0, y1: P.y0, x2: P.x1, y2: P.y0 });
  el('text', { x: (P.x0 + P.x1) / 2, y: VB.h - 10, 'text-anchor': 'middle', class: 'lab' },
     'Combined output (units)');
  el('text', { x: 14, y: (P.y0 + P.y1) / 2, 'text-anchor': 'middle', class: 'lab',
               transform: 'rotate(-90 14 ' + ((P.y0 + P.y1) / 2) + ')' }, 'Price ($)');
  for(let q = g.tick; q <= xmax + 1e-9; q += g.tick){
    el('line', { class: 'gridline', x1: X(q), y1: P.y0, x2: X(q), y2: P.y0 + 4 });
    el('text', { x: X(q), y: P.y0 + 17, 'text-anchor': 'middle', class: 'tick' }, num(q));
  }
  for(let v = g.vtick; v <= ymax + 1e-9; v += g.vtick){
    el('line', { class: 'gridline', x1: P.x0 - 4, y1: Y(v), x2: P.x0, y2: Y(v) });
    el('text', { x: P.x0 - 7, y: Y(v) + 4, 'text-anchor': 'end', class: 'tick' }, money(v));
  }

  /* ---- the shaded rectangles, which are this module's profits ---- */
  (g.marks || []).forEach(m => {
    if(!m.profitKey || !show(m.profitKey)) return;
    /* A rectangle of zero height is not a rectangle, and its label lands on
       the axis with nothing to attach it to. Say so in words instead. */
    if(Math.abs(m.profit) < 1e-9){
      el('text', { x: X(xmax * 0.70), y: Y(ymax * 0.76), 'text-anchor': 'middle',
                   class: 'cs-zero' }, 'no profit rectangle: P = MC');
      return;
    }
    (m.slices || [{ from: 0, to: m.q, label: money(m.profit), cls: 'profit' }]).forEach(sl => {
      if(sl.needs && !show(sl.needs)) return;
      el('rect', { class: 'area ' + (sl.cls || 'profit'), 'clip-path': CLIP,
                   x: X(sl.from), y: Y(m.p), width: X(sl.to) - X(sl.from), height: Y(0) - Y(m.p) });
      el('text', { x: X((sl.from + sl.to) / 2), y: (Y(m.p) + Y(0)) / 2 + 4,
                   'text-anchor': 'middle', class: 'area-lab ps' }, sl.label);
    });
  });

  /* ---- demand, marginal revenue, and a marginal cost on the axis ---- */
  const straight = (a, slope, cls) =>
    el('line', { class: 'curve ' + cls, 'clip-path': CLIP,
                 x1: X(0), y1: Y(a), x2: X(a / slope), y2: Y(0) });
  straight(g.a, g.slope, 'demand');
  straight(g.a, 2 * g.slope, 'mr');
  el('line', { class: 'curve mc', 'clip-path': CLIP,
               x1: X(0), y1: Y(g.mc), x2: X(xmax), y2: Y(g.mc) });
  /* D sits at two fifths along its own curve, which is clear of every
     quantity this module marks (6, 7, 8 and 12) and of MR's own label */
  el('text', { x: X(g.a / g.slope * 0.40) + 7, y: Y(g.a * 0.60) - 8, class: 'lab demand' }, 'D');
  el('text', { x: X(g.a / (2 * g.slope) * 0.30) + 6, y: Y(g.a * 0.74) - 7, class: 'lab mr' }, 'MR');
  /* raised well clear of the axis: the price war's own point sits ON the
     marginal-cost line at the far right, and its flag is drawn just above it */
  el('text', { x: P.x1 - 3, y: Y(g.mc) - 27, 'text-anchor': 'end', class: 'lab mc' },
     'MC = ' + money(g.mc));

  /* ---- each outcome, drawn once its own step has been answered ---- */
  (g.marks || []).forEach(m => {
    if(!show(m.key)) return;
    el('line', { class: 'priceline', x1: X(0), y1: Y(m.p), x2: X(m.q), y2: Y(m.p) });
    el('line', { class: 'qline', x1: X(m.q), y1: Y(0), x2: X(m.q), y2: Y(m.p) });
    el('circle', { class: 'marker', cx: X(m.q), cy: Y(m.p), r: 5.5 });
    el('text', { x: X(m.q) + (m.flagLeft ? -10 : 10), y: Y(m.p) - 10,
                 'text-anchor': m.flagLeft ? 'end' : 'start', class: 'flag' },
       m.label + ': ' + num(m.q) + ' at ' + money(m.p));
  });

  const leg = (id, on) => {
    const e = document.getElementById(id);
    if(e) e.classList.toggle('off', !on);
  };
  leg('legProfit', (g.marks || []).some(m => m.profitKey && show(m.profitKey) && m.profit > 0));
}

/* ================= THE PAYOFF MATRIX =================
   A real table: row and column headers naming each firm's choice, both
   payoffs in every cell, and the first firm's figure in ink against the
   second firm's in the series teal so a cell can be read without a key. The
   equilibrium cell is marked only AFTER the step that identifies it, so the
   panel never answers its own question. */
function drawMatrix(){
  const g = geo();
  const tbl = document.getElementById('payoffTable');
  tbl.innerHTML = '';
  if(!g) return;
  const m = MATRIX;

  const head = document.createElement('thead');
  const body = document.createElement('tbody');
  tbl.appendChild(head); tbl.appendChild(body);

  const tr0 = document.createElement('tr');
  const corner = document.createElement('th');
  corner.className = 'corner'; corner.colSpan = 2; corner.textContent = '';
  tr0.appendChild(corner);
  const colGroup = document.createElement('th');
  colGroup.className = 'colgroup'; colGroup.colSpan = m.choices.length;
  colGroup.textContent = NAMES[1] + ' produces';
  tr0.appendChild(colGroup);
  head.appendChild(tr0);

  const tr1 = document.createElement('tr');
  const c2 = document.createElement('th');
  c2.className = 'corner'; c2.colSpan = 2; c2.textContent = '';
  tr1.appendChild(c2);
  m.choices.forEach(c => {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = num(c) + ' units';
    tr1.appendChild(th);
  });
  head.appendChild(tr1);

  m.rows.forEach((cells, i) => {
    const tr = document.createElement('tr');
    if(i === 0){
      const rg = document.createElement('th');
      rg.className = 'rowgroup'; rg.rowSpan = m.rows.length;
      rg.textContent = NAMES[0] + ' produces';
      tr.appendChild(rg);
    }
    const th = document.createElement('th');
    th.scope = 'row';
    th.textContent = num(m.choices[i]) + ' units';
    tr.appendChild(th);
    cells.forEach((pair, j) => {
      const td = document.createElement('td');
      td.className = 'cell';
      const isNash = show('nashCell') && m.nash[0] === i && m.nash[1] === j;
      if(isNash) td.classList.add('nash');
      /* step 6.5 asks why the better cell is not the equilibrium, so the
         panel marks the move itself: the cell both firms would like, and the
         cell one of them reaches by walking away from it alone. */
      const isFrom = show('deviate') && i === 0 && j === 0;
      const isTo = show('deviate') && i === 1 && j === 0;
      if(isFrom) td.classList.add('from');
      if(isTo) td.classList.add('to');
      const wrap = document.createElement('div');
      wrap.className = 'pair';
      const a = document.createElement('span'); a.className = 'pay1'; a.textContent = money(+pair[0]);
      const comma = document.createElement('span'); comma.className = 'paycomma'; comma.textContent = ',';
      const b = document.createElement('span'); b.className = 'pay2'; b.textContent = money(+pair[1]);
      wrap.appendChild(a); wrap.appendChild(comma); wrap.appendChild(b);
      td.appendChild(wrap);
      const tagText = isNash ? 'equilibrium'
                    : isFrom ? 'both would prefer this'
                    : isTo ? NAMES[0] + ' alone: ' + money(+m.rows[0][0][0]) + ' \u2192 '
                             + money(+pair[0])
                    : null;
      if(tagText){
        const tag = document.createElement('span');
        tag.className = 'cell-tag';
        tag.textContent = tagText;
        td.appendChild(tag);
      }
      tr.appendChild(td);
    });
    body.appendChild(tr);
  });

  /* the five-round ledger, when this problem has one */
  const lw = document.getElementById('ledgerWrap');
  const lt = document.getElementById('ledgerTable');
  const rows = (g.ledger || []).filter(r => show(r.key));
  lw.classList.toggle('show', rows.length > 0);
  lt.innerHTML = '';
  if(!rows.length) return;
  const lh = document.createElement('thead');
  const lb = document.createElement('tbody');
  lt.appendChild(lh); lt.appendChild(lb);
  const hr = document.createElement('tr');
  ['What the firm does', ...g.ledger[0].pays.map((_, i) => 'Round ' + (i + 1)), 'Total']
    .forEach(t => { const th = document.createElement('th'); th.textContent = t; hr.appendChild(th); });
  lh.appendChild(hr);
  const best = Math.max(...rows.map(r => r.total));
  rows.forEach(r => {
    const tr = document.createElement('tr');
    if(r.total === best && rows.length > 1) tr.className = 'best';
    const td = document.createElement('td'); td.className = 'path'; td.textContent = r.label;
    tr.appendChild(td);
    r.pays.forEach((v, i) => {
      const c = document.createElement('td');
      if(r.defectAt === i + 1) c.className = 'defect';
      c.textContent = money(v);
      tr.appendChild(c);
    });
    const tot = document.createElement('td'); tot.className = 'total'; tot.textContent = money(r.total);
    tr.appendChild(tot);
    lb.appendChild(tr);
  });
}

/* ================= THE CAPTION =================
   What is on the panel, in words, for a student reading it without the
   picture. It is built from the same `revealed` keys the panel draws from,
   so it cannot report something the panel has not drawn. */
function panelNote(){
  const note = document.getElementById('graphNote');
  const g = geo();
  const bits = [];
  if(g){
    if(show('cr4')) bits.push('CR4 ' + num(g.cr4) + ', the four largest shaded');
    if(show('hhi')) bits.push('HHI ' + num(g.hhi) + ', with every share squared');
    if(show('cr4both')) bits.push('both markets scoring CR4 ' + num(g.markets[0].cr4));
    if(show('hhiA')) bits.push(g.markets[0].name + ' at HHI ' + num(g.markets[0].hhi));
    if(show('hhiB')) bits.push(g.markets[1].name + ' at HHI ' + num(g.markets[1].hhi));
    if(show('contrast')) bits.push('the two set against each other');
    if(show('delta')) bits.push('a change of ' + num(g.delta) + ' from the merger');
    if(show('newhhi')) bits.push('the merged market at HHI ' + num(g.newHhi));
    (g.marks || []).forEach(m => {
      if(show(m.key)) bits.push(m.label + ' at ' + num(m.q) + ' and ' + money(m.p));
      if(m.profitKey && show(m.profitKey)) bits.push(m.profitNote);
    });
    if(show('matrix')) bits.push('the payoff matrix, both firms weighing the same two outputs');
    if(show('nashCell')) bits.push('the equilibrium cell outlined');
    if(show('deviate')) bits.push('what a single firm gains by breaking from the cartel cell');
    (g.ledger || []).forEach(r => { if(show(r.key)) bits.push(r.note); });
  }
  note.textContent = bits.length ? bits.join(' \u00b7 ') + '.' : (g && g.waiting) ||
    'The market is given. Everything else is filled in as you work it out.';
  note.classList.toggle('waiting', !bits.length);
}

/* ================= THE RUN ================= */
function init(){
  /* ORDER is a list of groups: a group with `shuffle` reorders freely, a
     group with `fixed` holds its place. The two concentration problems can
     float; everything in the duopoly half builds on what came before it. */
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
  const p = currentProblem();
  document.getElementById('bizName').textContent = p.title;
  document.getElementById('blurbText').textContent = p.scenario;
  document.getElementById('setupText').textContent = p.setup;
  document.getElementById('extBanner').classList.toggle('show', !!p.extension);
  document.getElementById('problemCount').textContent =
    `Problem ${pIdx + 1} of ${PROBLEMS.length}`;
  loadStep();
}

function loadStep(){
  answered = false; retryUsed = false; scoredThisStep = false;
  const p = currentProblem(), st = currentStep();
  const done = seen[stepKey(p, st)];

  /* Rebuild the panel from the steps actually answered, so stepping back
     rolls it back with them instead of leaving later work on screen. */
  revealed = {};
  (p.given || []).forEach(k => revealWith(k));
  p.steps.forEach((s2, i) => {
    if(i > sIdx) return;
    /* `before` goes up as the step OPENS -- a question that asks about the
       matrix has to be asked with the matrix on screen. `reveal` waits until
       the step has been answered. Stepping back undoes both, because this
       rebuilds the panel from scratch every time. */
    (s2.before || []).forEach(k => revealWith(k));
    if(!seen[stepKey(p, s2)]) return;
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
  drawPanel();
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

/* A piece cannot be drawn without the pieces it stands on: a profit
   rectangle needs its own price and quantity first, the equilibrium cell
   needs the matrix it sits in, and a ledger row needs the matrix it repeats. */
function revealWith(key){
  revealed[key] = true;
  if(key === 'colludeProfit') revealed.collude = true;
  if(key === 'warProfit') revealed.war = true;
  if(key === 'nashProfit') revealed.nash = true;
  if(key === 'cartel3Profit') revealed.cartel3 = true;
  if(key === 'cheatProfit') revealed.cheat = true;
  if(key === 'cheatOthers'){ revealed.cheat = true; revealed.cheatProfit = true; }
  if(key === 'nashCell') revealed.matrix = true;
  if(key === 'deviate'){ revealed.matrix = true; revealed.nashCell = true; }
  if(key === 'early' || key === 'late' || key === 'rounds') revealed.matrix = true;
  if(key === 'late') revealed.early = true;
  if(key === 'early') revealed.rounds = true;
  if(key === 'contrast'){ revealed.hhiA = true; revealed.hhiB = true; revealed.cr4both = true; }
  if(key === 'newhhi') revealed.delta = true;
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
      + 'Look again at which measure the question is asking for, and whose profit it is about.';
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
  drawPanel();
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
