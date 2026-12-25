/* ================= STATE =================
   mode 1 = Helpful Review: the reading convention and the two tests stay on
   screen above the deck.
   mode 2 = AP-style: those supports come off and the wording is all you get.
   One answer per card, scored on the first click, as in the other quiz-card
   trainers in this series. */
let mode = 1;
let order = [], idx = 0, optionOrder = [], answered = false;
let score = { correct: 0, total: 0 };
let trapCounts = {};
let perArea = {};

const MODE_NOTE = {
  1: 'The reading convention and the two tests stay on screen. Switching restarts the deck.',
  2: 'The supports are off the page \u2014 they have to come from you. Switching restarts the deck.',
};

function shuffledIndices(n){
  const a = [...Array(n).keys()];
  for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function currentCard(){ return CARDS[order[idx]]; }

function money(v){
  v = Number(v);
  return (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US');
}
function years(v){ return Number(v) + (Math.abs(Number(v)) === 1 ? ' year' : ' years'); }
function fmtOf(m){ return m.minimize ? years : money; }

/* ================= THE MATRIX =================
   Each game is a real table: the row player's strategies label the rows, the
   column player's label the columns, and every cell carries BOTH payoffs, the
   row player's in ink and the column player's in the series teal.

   What the card is asking about is never marked before it is answered. The
   equilibrium outline, the dominant-strategy shading and the "no equilibrium"
   line are all drawn from the same `showAfter` flag the feedback is. */
function drawMatrices(showAfter){
  const card = currentCard();
  const stack = document.getElementById('matrixStack');
  stack.innerHTML = '';
  const panels = card.panel.show.concat(showAfter ? (card.panel.after || []) : []);
  panels.forEach(m => stack.appendChild(matrixBlock(m, showAfter)));

  const conv = document.getElementById('conventionStrip');
  /* the card that shows one player's payoffs has one number per cell, so the
     two-payoff convention would be describing a table that is not there */
  const oneSided = card.panel.show.every(m => m.single);
  conv.innerHTML = oneSided
    ? 'Each cell here holds <span class="pay1">one number</span>: what the row player earns. '
      + 'The rival\u2019s choice picks the column.'
    : 'Each cell reads <span class="pay1">row player</span>, '
      + '<span class="pay2">column player</span>. The row player picks a row; the column '
      + 'player picks a column.';
  document.getElementById('panelTitle').textContent = card.biz;
}

function matrixBlock(m, showAfter){
  const wrap = document.createElement('div');
  wrap.className = 'matrix-block';
  const title = document.createElement('div');
  title.className = 'matrix-title';
  title.textContent = m.title;
  wrap.appendChild(title);

  const scroll = document.createElement('div');
  scroll.className = 'matrix-scroll';
  const tbl = document.createElement('table');
  tbl.className = 'payoff';
  const head = document.createElement('thead');
  const body = document.createElement('tbody');
  tbl.appendChild(head); tbl.appendChild(body);
  const fmt = fmtOf(m);
  const nash = showAfter && m.showNash ? (m.nash || []) : [];
  const domRow = showAfter && m.showDom ? m.domRow : null;
  const domCol = showAfter && m.showDom ? m.domCol : null;

  const corner = n => { const th = document.createElement('th'); th.className = 'corner';
                        th.colSpan = n; th.textContent = ''; return th; };
  const r0 = document.createElement('tr');
  r0.appendChild(corner(2));
  const cg = document.createElement('th');
  cg.className = 'colgroup'; cg.colSpan = m.cols.length;
  cg.textContent = m.single ? 'The rival chooses' : 'Column player chooses';
  r0.appendChild(cg);
  head.appendChild(r0);

  const r1 = document.createElement('tr');
  r1.appendChild(corner(2));
  m.cols.forEach((c, j) => {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = c;
    if(domCol === j) th.classList.add('domhead');
    r1.appendChild(th);
  });
  head.appendChild(r1);

  m.cells.forEach((cells, i) => {
    const tr = document.createElement('tr');
    if(i === 0){
      const rg = document.createElement('th');
      rg.className = 'rowgroup'; rg.rowSpan = m.cells.length;
      rg.textContent = m.single ? 'It chooses' : 'Row player chooses';
      tr.appendChild(rg);
    }
    const th = document.createElement('th');
    th.scope = 'row';
    th.textContent = m.rows[i];
    if(domRow === i) th.classList.add('domhead');
    tr.appendChild(th);
    cells.forEach((pairVals, j) => {
      const td = document.createElement('td');
      td.className = 'cell';
      if(m.single) td.classList.add('single');
      if(domRow === i) td.classList.add('domrow');
      const isNash = nash.some(n => n[0] === i && n[1] === j);
      if(isNash) td.classList.add('nash');
      const box = document.createElement('div');
      box.className = 'pair';
      const a = document.createElement('span');
      a.className = 'pay1';
      a.textContent = fmt(pairVals[0]);
      box.appendChild(a);
      if(pairVals[1] !== null && pairVals[1] !== undefined){
        const comma = document.createElement('span');
        comma.className = 'paycomma'; comma.textContent = ',';
        const b = document.createElement('span');
        b.className = 'pay2'; b.textContent = fmt(pairVals[1]);
        box.appendChild(comma); box.appendChild(b);
      }
      td.appendChild(box);
      if(isNash){
        const tag = document.createElement('span');
        tag.className = 'cell-tag';
        tag.textContent = 'equilibrium';
        td.appendChild(tag);
      }
      tr.appendChild(td);
    });
    body.appendChild(tr);
  });
  scroll.appendChild(tbl);
  wrap.appendChild(scroll);

  /* a game with no equilibrium says so once the card is answered, rather than
     leaving a student to wonder whether the panel simply failed to mark one */
  if(showAfter && m.showNash && !m.single && (m.nash || []).length === 0){
    const none = document.createElement('div');
    none.className = 'no-nash';
    none.textContent = 'No cell here is one both players would stay in.';
    wrap.appendChild(none);
  }
  if(m.note){
    const note = document.createElement('div');
    note.className = 'matrix-note';
    note.textContent = m.note;
    wrap.appendChild(note);
  }
  return wrap;
}

/* ================= THE CAPTION =================
   What the panel is showing, in words. Before the answer it says what is on
   screen; after it, it reports only what has actually been marked. */
function panelNote(showAfter){
  const card = currentCard();
  const note = document.getElementById('graphNote');
  if(!showAfter){
    note.textContent = card.panel.show.length > 1
      ? 'Both tables are given. Nothing is marked until you have answered.'
      : 'The game is given. Nothing is marked until you have answered.';
    note.classList.add('waiting');
    return;
  }
  const bits = [];
  const panels = card.panel.show.concat(card.panel.after || []);
  panels.forEach(m => {
    if(m.single){
      if(m.showDom && m.domRow !== null && m.domRow !== undefined)
        bits.push(m.rows[m.domRow] + ' now wins both columns');
      return;
    }
    const fmt = fmtOf(m);
    const lead = panels.length > 1 ? m.title.replace(/:.*$/, '') + ': ' : '';
    if(m.showDom && m.domRow !== null && m.domRow !== undefined)
      bits.push(lead + m.rows[m.domRow] + ' is dominant for the row player');
    if(m.showDom && m.domCol !== null && m.domCol !== undefined)
      bits.push(lead + m.cols[m.domCol] + ' is dominant for the column player');
    if(!m.showNash) return;
    if((m.nash || []).length)
      bits.push(lead + (m.nash.length > 1 ? 'two cells outlined, ' : 'one cell outlined, ')
        + m.nash.map(n => fmt(m.cells[n[0]][n[1]][0]) + ' and '
                        + fmt(m.cells[n[0]][n[1]][1])).join('; '));
    else
      bits.push(lead + 'no cell outlined, because none is an equilibrium');
  });
  note.textContent = bits.join(' \u00b7 ') + '.';
  note.classList.remove('waiting');
}

/* ================= THE RUN ================= */
function init(){
  /* The deck is shuffled, with one exception: the classic dilemma always
     opens it. Every other card in the module is set against that example --
     the cell both players would prefer is the one neither will stay in --
     so meeting it tenth is meeting it too late. Everything after it varies. */
  const pinned = CARDS.findIndex(c => c.id === FIRST);
  const rest = shuffledIndices(CARDS.length).filter(i => i !== pinned);
  order = pinned < 0 ? shuffledIndices(CARDS.length) : [pinned, ...rest];
  idx = 0;
  score = { correct: 0, total: 0 };
  trapCounts = {};
  perArea = {};
  AREAS.forEach(a => perArea[a] = { correct: 0, total: 0 });
  document.getElementById('resultsPanel').classList.remove('show');
  document.getElementById('mainArea').style.display = '';
  document.getElementById('metaRow').style.display = '';
  document.getElementById('resetRow').style.display = '';
  loadCard();
}

function loadCard(){
  answered = false;
  const card = currentCard();
  document.getElementById('areaTag').textContent = card.area;
  document.getElementById('bizName').textContent = card.biz;
  document.getElementById('scenarioText').textContent = card.intro;
  document.getElementById('promptText').textContent = card.prompt;
  document.getElementById('cardCount').textContent = `Card ${idx + 1} of ${CARDS.length}`;
  document.getElementById('scoreBadge').textContent = `Score: ${score.correct} / ${score.total}`;
  document.getElementById('feedback').classList.remove('show');
  document.getElementById('feedbackVerdict').textContent = '';
  document.getElementById('feedbackExplain').textContent = '';
  document.getElementById('trapTag').textContent = '';
  const nextBtn = document.getElementById('nextBtn');
  nextBtn.disabled = true;
  nextBtn.textContent = idx === CARDS.length - 1 ? 'See your results' : 'Next card';
  document.getElementById('reshuffleBtn').disabled = false;

  /* the key is written first in the source, so the options MUST be shuffled */
  optionOrder = shuffledIndices(4);
  renderOptions();
  drawMatrices(false);
  panelNote(false);
}

function renderOptions(){
  const card = currentCard();
  const all = [card.key, ...card.wrong.map(w => w.text)];
  const wrap = document.getElementById('optionsWrap');
  wrap.innerHTML = '';
  optionOrder.forEach(i => {
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.type = 'button';
    btn.textContent = all[i];
    btn.addEventListener('click', () => handleAnswer(i, btn));
    wrap.appendChild(btn);
  });
}

/* Reshuffle reorders the option TEXT and nothing else: the key keeps index 0
   in the data, so a reorder can never change which answer is right. */
function reshuffle(){
  if(answered) return;
  const was = optionOrder.join();
  let guard = 0;
  do { optionOrder = shuffledIndices(4); } while(optionOrder.join() === was && ++guard < 20);
  renderOptions();
}

function handleAnswer(i, btn){
  if(answered) return;
  answered = true;
  const card = currentCard();
  const right = i === 0;

  score.total++;
  perArea[card.area].total++;
  if(right){ score.correct++; perArea[card.area].correct++; }
  else {
    const w = card.wrong[i - 1];
    trapCounts[w.trap] = (trapCounts[w.trap] || 0) + 1;
  }
  document.getElementById('scoreBadge').textContent = `Score: ${score.correct} / ${score.total}`;

  [...document.getElementById('optionsWrap').children].forEach((b, pos) => {
    b.disabled = true;
    if(optionOrder[pos] === 0) b.classList.add('correct');
    else if(b === btn) b.classList.add('incorrect');
  });
  document.getElementById('reshuffleBtn').disabled = true;

  const fb = document.getElementById('feedback');
  fb.classList.add('show');
  const v = document.getElementById('feedbackVerdict');
  const tag = document.getElementById('trapTag');
  if(right){
    v.textContent = 'Correct.';
    v.className = 'feedback-verdict correct';
    tag.textContent = '';
    document.getElementById('feedbackExplain').textContent = card.keyWhy;
  } else {
    const w = card.wrong[i - 1];
    v.textContent = `Not quite — the answer is "${card.key}."`;
    v.className = 'feedback-verdict incorrect';
    tag.textContent = TRAPS[w.trap];
    document.getElementById('feedbackExplain').textContent = w.why;
  }

  /* the marking waits for the answer, so the panel never answers its own card */
  drawMatrices(true);
  panelNote(true);
  document.getElementById('nextBtn').disabled = false;
}

document.getElementById('nextBtn').addEventListener('click', () => {
  if(idx < CARDS.length - 1){ idx++; loadCard(); }
  else showResults();
});
document.getElementById('reshuffleBtn').addEventListener('click', reshuffle);

/* ================= RESULTS ================= */
function showResults(){
  document.getElementById('mainArea').style.display = 'none';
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

  const tb = document.getElementById('trapBody');
  tb.innerHTML = '';
  if(!entries.length){
    tb.innerHTML = '<tr><td class="topic-cell">Nothing to report</td><td class="topic-score full">0</td></tr>';
  } else {
    entries.forEach(([k, n]) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td class="topic-cell">${TRAPS[k]}</td><td class="topic-score low">${n}</td>`;
      tb.appendChild(tr);
    });
  }

  const ab = document.getElementById('areaBody');
  ab.innerHTML = '';
  AREAS.forEach(a => {
    const t = perArea[a];
    const cls = !t.total ? '' : (t.correct === t.total ? 'full' : (t.correct * 2 < t.total ? 'low' : ''));
    const tr = document.createElement('tr');
    tr.innerHTML = `<td class="topic-cell">${a}</td>`
                 + `<td class="topic-score ${cls}">${t.correct} / ${t.total}</td>`;
    ab.appendChild(tr);
  });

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
  init();                /* a mode change restarts the deck, as the note says */
}));
document.getElementById('againBtn').addEventListener('click', init);
document.getElementById('resetBtn').addEventListener('click', init);

applyMode();
init();
</script>
</body>
</html>
