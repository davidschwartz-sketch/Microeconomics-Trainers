/* ---------------------------------------------------------------------------
   The same single-card engine as the Unit 2 and Unit 3 Concept Checks: one
   question, four options shuffled on screen, scored on the first click, with
   the deck shuffled on load. There is no difficulty toggle in this format and
   none is added here.

   What is new in this unit is the slip tally. Every wrong option carries a
   trap tag, so the end screen can name the mistake a student actually made
   alongside the per-area breakdown the earlier units already had.
--------------------------------------------------------------------------- */
let order = [];
let index = 0;
let answered = false;
let optionOrder = [];               // display position -> index in card.options
let score = { correct: 0, total: 0 };
let perArea = {};                   // category -> { correct, total }
let trapCounts = {};                // trap tag -> how many times it was picked

function shuffledIndices(n){
  const arr = [...Array(n).keys()];
  for(let i = arr.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function init(){
  order = shuffledIndices(CARDS.length);
  index = 0;
  score = { correct: 0, total: 0 };
  perArea = {};
  trapCounts = {};
  AREAS.forEach(a => perArea[a] = { correct: 0, total: 0 });
  showQuiz();
  loadCard();
}

function loadCard(){
  answered = false;
  const card = CARDS[order[index]];
  document.getElementById('cardCount').textContent = `Card ${index + 1} of ${CARDS.length}`;
  document.getElementById('scoreBadge').textContent = `Score: ${score.correct} / ${score.total}`;
  document.getElementById('categoryTag').textContent = card.category;
  document.getElementById('promptText').textContent = card.prompt;
  document.getElementById('feedback').classList.remove('show');
  document.getElementById('feedbackVerdict').textContent = '';
  document.getElementById('feedbackExplain').textContent = '';
  /* the banner rides with the card, so the two course-extension cards are
     marked wherever the shuffle happens to put them */
  document.getElementById('extBanner').classList.toggle('show', !!card.extension);

  const nextBtn = document.getElementById('nextBtn');
  nextBtn.disabled = true;
  nextBtn.textContent = index === CARDS.length - 1 ? 'See your results' : 'Next card';

  /* Every card is written with its right answer first, so the options MUST be
     shuffled here or the answer would sit in slot 1 every time. */
  optionOrder = shuffledIndices(card.options.length);
  const wrap = document.getElementById('optionsWrap');
  wrap.innerHTML = '';
  optionOrder.forEach(origIndex => {
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.textContent = card.options[origIndex];
    btn.addEventListener('click', () => handleAnswer(card, origIndex, btn));
    wrap.appendChild(btn);
  });
}

function handleAnswer(card, chosenIndex, btnEl){
  if(answered) return;
  answered = true;

  const isCorrect = chosenIndex === card.correct;
  score.total++;
  if(isCorrect) score.correct++;
  const tally = perArea[card.category];
  tally.total++;
  if(isCorrect) tally.correct++;
  if(!isCorrect){
    const trap = card.traps[chosenIndex];
    if(trap) trapCounts[trap] = (trapCounts[trap] || 0) + 1;
  }
  document.getElementById('scoreBadge').textContent = `Score: ${score.correct} / ${score.total}`;

  [...document.getElementById('optionsWrap').children].forEach((b, pos) => {
    b.disabled = true;
    if(optionOrder[pos] === card.correct) b.classList.add('correct');
    else if(b === btnEl) b.classList.add('incorrect');
  });

  const fb = document.getElementById('feedback');
  fb.classList.add('show');
  const verdict = document.getElementById('feedbackVerdict');
  verdict.textContent = isCorrect
    ? 'Correct.'
    : `Not quite \u2014 the answer is "${card.options[card.correct]}."`;
  verdict.className = 'feedback-verdict ' + (isCorrect ? 'correct' : 'incorrect');
  document.getElementById('feedbackExplain').textContent = card.explain;

  document.getElementById('nextBtn').disabled = false;
}

document.getElementById('nextBtn').addEventListener('click', () => {
  if(index < CARDS.length - 1){
    index++;
    loadCard();
  } else {
    showResults();
  }
});

function showQuiz(){
  document.getElementById('quizPanel').style.display = '';
  document.getElementById('metaRow').style.display = '';
  document.getElementById('resetRow').style.display = '';
  document.getElementById('resultsPanel').classList.remove('show');
}

function showResults(){
  document.getElementById('quizPanel').style.display = 'none';
  document.getElementById('metaRow').style.display = 'none';
  document.getElementById('resetRow').style.display = 'none';

  const pct = Math.round(100 * score.correct / score.total);
  const band = BANDS.find(b => pct >= b.min) || BANDS[BANDS.length - 1];
  const bandEl = document.getElementById('resultsBand');
  bandEl.textContent = band.label;
  bandEl.className = 'results-band ' + band.tone;
  document.getElementById('resultsScore').textContent =
    `${score.correct} / ${score.total}  (${pct}%)`;
  document.getElementById('resultsNote').textContent = band.note;

  /* the slip tally, new in this unit */
  const entries = Object.entries(trapCounts).sort((a, b) => b[1] - a[1]);
  const slip = document.getElementById('slipLine');
  slip.innerHTML = entries.length
    ? `Most common slip: <span>${TRAPS[entries[0][0]]}</span> \u2014 ${entries[0][1]} time`
      + (entries[0][1] === 1 ? '.' : 's.')
    : 'No wrong answers at all \u2014 there is no slip to name.';

  const tb = document.getElementById('trapBody');
  tb.innerHTML = '';
  if(!entries.length){
    tb.innerHTML = '<tr><td class="topic-cell">Nothing to report</td>'
                 + '<td class="topic-score full">0</td></tr>';
  } else {
    entries.forEach(([k, n]) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td class="topic-cell">${TRAPS[k]}</td>`
                   + `<td class="topic-score low">${n}</td>`;
      tb.appendChild(tr);
    });
  }

  /* the breakdown in the teaching order, not the shuffled order they saw */
  const body = document.getElementById('resultsBody');
  body.innerHTML = '';
  AREAS.forEach(a => {
    const t = perArea[a];
    const cls = !t.total ? '' : (t.correct === t.total ? 'full'
                                 : (t.correct / t.total < 0.5 ? 'low' : ''));
    const tr = document.createElement('tr');
    tr.innerHTML = `<td class="topic-cell">${a}</td>` +
                   `<td class="topic-score ${cls}">${t.correct} / ${t.total}</td>`;
    body.appendChild(tr);
  });

  document.getElementById('resultsPanel').classList.add('show');
  window.scrollTo(0, 0);
}

document.getElementById('againBtn').addEventListener('click', init);
document.getElementById('resetBtn').addEventListener('click', init);

init();
</script>
</body>
</html>
