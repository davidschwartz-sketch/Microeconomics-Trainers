/* Guards for the Unit 4 payoff-matrix trainer.
   Everything is driven in a real browser and every guard reads the page's OWN
   constants, so a guard cannot quietly agree with a number this file invented.
   Usage: node check-pay.js [file.html] */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const FILE = path.resolve(process.argv[2]
  || path.join(__dirname, '..', '..', 'unit4-payoff-matrices.html'));
const html = fs.readFileSync(FILE, 'utf8');
let fails = 0, mark = 0;
const fail = m => { console.log('  FAIL  ' + m); fails++; };
const ok = m => console.log('  ok    ' + m);
const sect = (n, t) => { console.log(`\n${n}. ${t}`); mark = fails; };
const okIfClean = m => { if (fails === mark) ok(m); };
process.on('unhandledRejection', e => {
  console.log(`  FAIL  the suite could not drive the page: ${e && e.message}`);
  process.exit(1);
});

/* The solver this file checks the page against. It is written here, from the
   definitions, rather than imported from the page: a guard that borrows the
   page's own answer agrees with it by construction and tests nothing. */
function solve(m) {
  const better = m.minimize ? (a, b) => a < b : (a, b) => a > b;
  const p = (i, j, who) => m.cells[i][j][who];
  const domRow = [0, 1].filter(i => [0, 1].every(j => better(p(i, j, 0), p(1 - i, j, 0))));
  const domCol = [0, 1].filter(j => [0, 1].every(i => better(p(i, j, 1), p(i, 1 - j, 1))));
  const nash = [];
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2; j++)
      if (!better(p(1 - i, j, 0), p(i, j, 0)) && !better(p(i, 1 - j, 1), p(i, j, 1)))
        nash.push([i, j]);
  return { domRow: domRow.length ? domRow[0] : null,
           domCol: domCol.length ? domCol[0] : null, nash };
}

(async () => {
  const browser = await chromium.launch();
  const open = async () => {
    const page = await browser.newPage({ viewport: { width: 1340, height: 1200 } });
    page.on('pageerror', e => fail('page error: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') fail('console: ' + m.text()); });
    page.on('request', r => { if (!r.url().startsWith('file://')) fail('network: ' + r.url()); });
    await page.goto('file://' + FILE);
    await page.waitForTimeout(240);
    return page;
  };
  const page = await open();
  const cards = await page.evaluate(() => CARDS);

  /* ------------------------------------------------------------------ 1 */
  sect(1, 'structure');
  {
    const r = await page.evaluate(() => ({
      n: CARDS.length,
      ids: CARDS.map(c => c.id),
      badOpts: CARDS.filter(c => c.wrong.length !== 3 || !c.key).map(c => c.id),
      dupes: CARDS.filter(c => new Set([c.key, ...c.wrong.map(w => w.text)]).size !== 4)
        .map(c => c.id),
      noWhy: CARDS.filter(c => c.wrong.some(w => !w.why || !w.trap)).map(c => c.id),
    }));
    if (r.n !== 12) fail(`${r.n} cards, expected 12`);
    if (new Set(r.ids).size !== r.ids.length) fail('two cards share an id');
    r.badOpts.forEach(x => fail(`${x} does not have one key and three wrong answers`));
    r.dupes.forEach(x => fail(`${x} repeats an option`));
    r.noWhy.forEach(x => fail(`${x} has a distractor with no trap tag or no explanation`));
    okIfClean(`${r.n} cards, four distinct options each`);
  }

  /* ------------------------------------------------------------------ 2 */
  sect(2, 'every game on the page is two players with two choices each');
  {
    const bad = [];
    let matrices = 0;
    cards.forEach(c => {
      (c.panel.show || []).concat(c.panel.after || []).forEach(m => {
        matrices++;
        if (m.rows.length !== 2 || m.cols.length !== 2)
          bad.push(`${c.id}: ${m.rows.length} rows and ${m.cols.length} columns`);
        if (m.cells.length !== 2 || m.cells.some(r => r.length !== 2))
          bad.push(`${c.id}: a table that is not two by two`);
        m.cells.forEach(row => row.forEach(cell => {
          if (!Array.isArray(cell) || cell.length !== 2)
            bad.push(`${c.id}: a cell that does not hold a pair`);
          if (typeof cell[0] !== 'number')
            bad.push(`${c.id}: a cell with no row payoff`);
        }));
      });
    });
    bad.forEach(fail);
    if (matrices < 12) fail(`only ${matrices} matrices across 12 cards`);
    okIfClean(`${matrices} matrices, every one two players and two choices`);
  }

  /* ------------------------------------------------------------------ 3 */
  sect(3, 'what the panel marks is what the panel\u2019s own numbers give');
  {
    const bad = [];
    let solved = 0;
    cards.forEach(c => {
      (c.panel.show || []).concat(c.panel.after || []).forEach(m => {
        if (m.single) {
          if (m.cells.some(r => r.some(cell => cell[1] !== null)))
            bad.push(`${c.id}: a one-player table carries the other player's payoff`);
          if (m.showNash) bad.push(`${c.id}: a one-player table claims an equilibrium`);
          return;
        }
        solved++;
        const want = solve(m);
        if (m.showDom) {
          if (m.domRow !== want.domRow)
            bad.push(`${c.id}: panel says row ${m.domRow}, its numbers say ${want.domRow}`);
          if (m.domCol !== want.domCol)
            bad.push(`${c.id}: panel says column ${m.domCol}, its numbers say ${want.domCol}`);
        } else if (m.domRow !== null || m.domCol !== null) {
          bad.push(`${c.id}: dominance marked on a table that is not showing it`);
        }
        if (m.showNash) {
          const got = JSON.stringify(m.nash.slice().sort());
          const exp = JSON.stringify(want.nash.slice().sort());
          if (got !== exp) bad.push(`${c.id}: panel marks ${got}, its numbers give ${exp}`);
        } else if (m.nash.length) {
          bad.push(`${c.id}: an equilibrium marked on a table that is not showing one`);
        }
      });
    });
    bad.forEach(fail);
    if (solved < 11) fail(`only ${solved} tables were solved, so little was checked`);
    okIfClean(`${solved} tables re-solved from their own cells, every mark confirmed`);
  }

  /* ------------------------------------------------------------------ 4 */
  sect(4, 'the deck covers the cases it exists to teach');
  {
    const shapes = { twoNash: [], noNash: [], oneDominantOnly: [], bothDominant: [],
                     minimize: [], twoTables: [], onePlayer: [] };
    cards.forEach(c => {
      if ((c.panel.show || []).length + (c.panel.after || []).length > 1) shapes.twoTables.push(c.id);
      (c.panel.show || []).forEach(m => {
        if (m.single) { shapes.onePlayer.push(c.id); return; }
        if (m.minimize) shapes.minimize.push(c.id);
        const s = solve(m);
        if (s.nash.length === 2) shapes.twoNash.push(c.id);
        if (s.nash.length === 0) shapes.noNash.push(c.id);
        if ((s.domRow === null) !== (s.domCol === null)) shapes.oneDominantOnly.push(c.id);
        if (s.domRow !== null && s.domCol !== null) shapes.bothDominant.push(c.id);
      });
    });
    Object.entries(shapes).forEach(([k, v]) => {
      if (!v.length) fail(`no card in the deck shows the case: ${k}`);
    });
    if (shapes.minimize.length !== 1)
      fail(`${shapes.minimize.length} cards minimize; the deck is meant to have exactly one`);
    okIfClean('two equilibria, none, one-sided dominance, both dominant, a minimizing game, '
            + 'a two-table card and a one-player card are all in the deck');
  }

  /* ------------------------------------------------------------------ 5 */
  sect(5, 'the minimizing card says so where a student will read it');
  {
    const c = cards.find(x => (x.panel.show || []).some(m => m.minimize));
    if (!c) fail('no card minimizes, so nothing was checked');
    else {
      const blob = (c.intro + ' ' + c.prompt).toLowerCase();
      if (!/minimi[sz]e/.test(blob) && !/fewer is better/.test(blob)
          && !/smaller number is/.test(blob))
        fail(`${c.id} is a minimizing game and never says so in its own prompt or scenario`);
      if (!/\bminimi[sz]e\b/i.test(c.intro))
        fail(`${c.id} does not use the word "minimize" in the scenario itself`);
      if (!/smaller number/i.test(c.intro))
        fail(`${c.id} does not spell out that a smaller number is the better outcome`);
      /* and no card that maximizes may muddle the direction */
      cards.filter(x => x.id !== c.id).forEach(o => {
        if (/\bminimi[sz]e\b/i.test(o.intro + ' ' + o.prompt))
          fail(`${o.id} maximizes but its wording talks about minimizing`);
        if (/years in jail/i.test(o.intro)) fail(`${o.id} also looks like a minimizing game`);
      });
      okIfClean(`${c.id} states the direction of optimization in the scenario a student reads`);
    }
  }

  /* ------------------------------------------------------------------ 6 */
  sect(6, 'nothing off the course description appears anywhere');
  {
    const BANNED = ['mixed strateg', 'mixed-strateg', 'randomi', 'probabilit', 'game tree',
                    'extensive form', 'extensive-form', 'subgame', 'sequential game',
                    'backward induction', 'three players', 'third player', 'coin flip',
                    'at random'];
    const low = html.toLowerCase();
    BANNED.forEach(b => { if (low.includes(b)) fail(`the page says "${b}"`); });
    /* and in the card data itself, where a distractor could hide one */
    const inData = await page.evaluate(banned => {
      const blob = JSON.stringify(CARDS).toLowerCase() + JSON.stringify(TRAPS).toLowerCase();
      return banned.filter(b => blob.includes(b));
    }, BANNED);
    inData.forEach(b => fail(`a card or trap tag says "${b}"`));
    okIfClean(`none of the ${BANNED.length} excluded ideas appears in the page or its cards`);
  }

  /* ------------------------------------------------------------------ 7 */
  sect(7, 'the panel never answers the card before it is answered');
  {
    const bad = await page.evaluate(() => {
      const out = [];
      CARDS.forEach((c, i) => {
        order = [i]; idx = 0; loadCard();
        const panel = document.getElementById('graphPanel');
        if (panel.querySelector('td.cell.nash'))
          out.push(`${c.id}: an equilibrium is outlined before the answer`);
        if (panel.querySelector('td.cell.domrow') || panel.querySelector('th.domhead'))
          out.push(`${c.id}: a dominant strategy is marked before the answer`);
        if (panel.querySelector('.no-nash'))
          out.push(`${c.id}: the no-equilibrium line is up before the answer`);
        if (document.getElementById('feedback').classList.contains('show'))
          out.push(`${c.id}: the verdict box is open before the answer`);
        if (document.body.innerText.includes(c.keyWhy.slice(0, 40)))
          out.push(`${c.id}: the explanation is on screen before the answer`);
      });
      return out;
    });
    bad.forEach(fail);
    okIfClean('no outline, no shading and no explanation on screen before the answer, '
            + 'across all 12 cards');
  }

  /* ------------------------------------------------------------------ 8 */
  sect(8, 'answering marks exactly what the card is about');
  {
    const bad = await page.evaluate(() => {
      const out = [];
      CARDS.forEach((c, i) => {
        order = [i]; idx = 0; loadCard();
        const key = currentCard().key;
        const btn = [...document.querySelectorAll('#optionsWrap button')]
          .find(b => b.textContent === key);
        if (!btn) { out.push(`${c.id}: the key is not among its own options`); return; }
        btn.click();
        const panel = document.getElementById('graphPanel');
        const want = (c.panel.show || []).concat(c.panel.after || [])
          .filter(m => m.showNash).reduce((a, m) => a + m.nash.length, 0);
        const got = panel.querySelectorAll('td.cell.nash').length;
        if (got !== want)
          out.push(`${c.id}: ${got} cells outlined after the answer, the data says ${want}`);
        const showsNoneLine = !!panel.querySelector('.no-nash');
        const shouldShow = (c.panel.show || []).concat(c.panel.after || [])
          .some(m => m.showNash && !m.single && m.nash.length === 0);
        if (showsNoneLine !== shouldShow)
          out.push(`${c.id}: the no-equilibrium line is ${showsNoneLine ? 'up' : 'missing'} `
                 + `where it should be ${shouldShow ? 'up' : 'absent'}`);
        if (!document.getElementById('feedback').classList.contains('show'))
          out.push(`${c.id}: answering produced no feedback`);
      });
      return out;
    });
    bad.forEach(fail);
    okIfClean('every card marks its own equilibria after the answer, and only those');
  }

  /* ------------------------------------------------------------------ 9 */
  sect(9, 'the matrix is a real table, read by rows and columns');
  {
    const r = await page.evaluate(() => {
      order = [0]; idx = 0; loadCard();
      const t = document.querySelector('#matrixStack table.payoff');
      if (!t) return { err: 'no table on the panel' };
      return {
        tag: t.tagName,
        rowHeads: [...t.querySelectorAll('tbody th[scope="row"]')].map(e => e.textContent),
        colHeads: [...t.querySelectorAll('thead th[scope="col"]')].map(e => e.textContent),
        cells: [...t.querySelectorAll('td.cell')].map(td => ({
          one: (td.querySelector('.pay1') || {}).textContent,
          two: (td.querySelector('.pay2') || {}).textContent,
        })),
        conv: document.getElementById('conventionStrip').textContent,
      };
    });
    if (r.err) fail(r.err);
    else {
      if (r.tag !== 'TABLE') fail('the matrix is not a table element');
      if (r.rowHeads.length !== 2 || r.rowHeads.some(h => !h))
        fail('the rows are not labeled with the row player\u2019s choices');
      if (r.colHeads.length !== 2 || r.colHeads.some(h => !h))
        fail('the columns are not labeled with the column player\u2019s choices');
      if (r.cells.length !== 4) fail(`${r.cells.length} cells, expected 4`);
      r.cells.forEach((c, k) => {
        if (!c.one || !c.two) fail(`cell ${k} does not carry both players' payoffs`);
      });
      if (!/row player/i.test(r.conv) || !/column player/i.test(r.conv))
        fail('the convention strip does not state which payoff is whose');
      okIfClean('a real table, both payoffs in every cell, and the convention stated on screen');
    }
  }

  /* ----------------------------------------------------------------- 10 */
  sect(10, 'the reading card then the dilemma open the deck, the rest shuffles, '
         + 'and the key moves slot');
  {
    const slots = await page.evaluate(() => {
      const counts = [0, 0, 0, 0];
      for (let i = 0; i < 200; i++) { optionOrder = shuffledIndices(4); counts[optionOrder.indexOf(0)]++; }
      return counts;
    });
    const lo = Math.min(...slots), hi = Math.max(...slots);
    if (hi > lo * 2.2) fail(`the key favors a slot: ${slots.join('/')} over 200 deals`);
    const decks = await page.evaluate(() => {
      const seen = [];
      for (let i = 0; i < 40; i++) { init(); seen.push(order.map(j => CARDS[j].id)); }
      return { seen, pinned: PINNED };
    });
    const runs = decks.seen;
    const pinned = decks.pinned;
    if (new Set(runs.map(r => r.join())).size < 2)
      fail('the deck came out in the same order every time');
    /* the opening cards are pinned IN ORDER; every card after them must move */
    pinned.forEach((id, k) => {
      const atK = new Set(runs.map(r => r[k]));
      if (atK.size !== 1 || !atK.has(id))
        fail(`card ${k + 1} was ${[...atK].join('/')}, not always ${id}`);
    });
    const tail = runs.map(r => r.slice(pinned.length));
    const stuck = tail[0].filter((id, k) => tail.every(r => r[k] === id));
    if (stuck.length) fail(`${stuck.join(', ')} never moved across 40 deals`);
    if (new Set(tail.map(r => r.join())).size < 2)
      fail('everything after the pinned cards came out in one fixed order');
    if (!runs.every(r => new Set(r).size === r.length))
      fail('a deal repeated or dropped a card');
    if (!runs.every(r => r.length === 12)) fail('a deal was not 12 cards long');
    okIfClean(`the key landed ${slots.join('/')} across the four slots; ${pinned.join(' then ')} `
            + `opened all 40 deals and the other ${tail[0].length} moved`);
  }

  /* ----------------------------------------------------------------- 11 */
  sect(11, 'the tally counts what was actually clicked');
  {
    const p2 = await open();
    const r = await p2.evaluate(() => {
      mode = 2; applyMode(); init();
      let clicked = 0;
      for (let i = 0; i < 6; i++) {
        const c = currentCard();
        const wrongIdx = optionOrder.findIndex(o => o !== 0);
        const want = c.wrong[optionOrder[wrongIdx] - 1].trap;
        document.querySelectorAll('#optionsWrap button')[wrongIdx].click();
        clicked++;
        if (!(trapCounts[want] || 0))
          return { err: `clicked a ${want} answer and the tally did not record it` };
        document.getElementById('nextBtn').click();
      }
      return { clicked, total: Object.values(trapCounts).reduce((a, b) => a + b, 0) };
    });
    if (r.err) fail(r.err);
    else if (r.total !== r.clicked) fail(`${r.clicked} wrong answers but ${r.total} counted`);
    else ok(`${r.clicked} deliberate wrong answers, every one counted under its own trap`);
    await p2.close();
  }

  /* ----------------------------------------------------------------- 12 */
  sect(12, 'the toggle this format uses, and the two required lines');
  {
    const r = await page.evaluate(() => ({
      lvl1: document.getElementById('lvl1Btn').textContent.trim(),
      lvl2: document.getElementById('lvl2Btn').textContent.trim(),
      bands: BANDS.map(b => b.min),
      labels: BANDS.map(b => b.label),
      tones: BANDS.map(b => b.tone),
      notes: BANDS.map(b => b.note),
      caveat: (document.querySelector('.results-caveat') || {}).textContent || '',
    }));
    if (r.lvl2 !== 'AP-style') fail(`the toggle reads "${r.lvl2}", not "AP-style"`);
    if (r.lvl1 !== 'Helpful Review') fail(`the first toggle reads "${r.lvl1}"`);
    if (/AP Exam Difficulty/.test(html)) fail('the step-through toggle label is on a quiz-card page');
    if (r.bands.join() !== '90,75,55,0') fail(`bands are ${r.bands.join('/')}`);
    r.labels.forEach((l, i) => { if (!l) fail(`band ${i + 1} has no label`); });
    r.tones.forEach((t, i) => { if (!['good', 'mid', 'poor'].includes(t)) fail(`band ${i + 1} has tone ${JSON.stringify(t)}`); });
    r.notes.forEach((n, i) => { if (!n || n.length < 25) fail(`band ${i + 1} says nothing about what to do next`); });
    if (!/This is practice feedback, not an AP score prediction\./.test(r.caveat))
      fail('the practice-feedback line is missing from the end screen');
    if (!/AP.{0,3} is a trademark registered by the College Board/.test(r.caveat))
      fail('the College Board trademark line is missing from the end screen');
    okIfClean('"Helpful Review" and "AP-style", bands 90 / 75 / 55 / 0, and both required lines');
  }

  /* ----------------------------------------------------------------- 13 */
  sect(13, 'self-contained, keyboard-reachable, and the series palette');
  {
    for (const bad of ['http://', 'https://', '<link', 'localStorage', 'sessionStorage',
                       'fetch(', '<script src', '@font-face']) {
      if (html.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, '').includes(bad))
        fail(`the page is not self-contained: ${bad}`);
    }
    const r = await page.evaluate(() => {
      const want = { '--bg': '#fbf6ee', '--surface': '#ffffff', '--surface-alt': '#f4ebda',
                     '--border': '#e7dcc6', '--ink': '#2b2118', '--ink-soft': '#6b5d4c',
                     '--accent': '#d9a441', '--correct': '#2f7d4f', '--correct-soft': '#e5f2e9',
                     '--incorrect': '#c23b3b', '--incorrect-soft': '#fbeaea',
                     '--teal': '#2f6f62', '--orange': '#c1542c', '--indigo': '#4a5fb0' };
      const cs = getComputedStyle(document.documentElement);
      const off = [];
      for (const k in want) {
        const got = cs.getPropertyValue(k).trim().toLowerCase();
        if (got !== want[k]) off.push(`${k} is ${got || 'unset'}, the series value is ${want[k]}`);
      }
      const body = getComputedStyle(document.body).fontFamily.toLowerCase();
      const btns = [...document.querySelectorAll('button')];
      return { off, body, unreachable: btns.filter(b => b.tabIndex < 0 && !b.disabled).length };
    });
    r.off.forEach(fail);
    if (/georgia|serif/.test(r.body) && !/sans-serif/.test(r.body))
      fail(`the body font stack is ${r.body}`);
    if (!/-apple-system/.test(r.body)) fail(`the body font stack is not the series stack: ${r.body}`);
    if (r.unreachable) fail(`${r.unreachable} buttons out of tab order`);
    okIfClean('one file, no network, no storage, real buttons, system fonts and the series palette');
  }

  /* ----------------------------------------------------------------- 14 */
  sect(14, 'the AP wording asks only what four options can answer');
  {
    const r = await page.evaluate(() =>
      CARDS.filter(c => /\b(draw|shade|sketch|plot|show your work)\b/i.test(c.prompt))
        .map(c => c.id));
    r.forEach(x => fail(`${x} asks for something no button can do`));
    okIfClean('no card asks a multiple-choice answer to draw, shade, sketch or show work');
  }

  await page.close();
  await browser.close();
  console.log('\n' + (fails ? `PAYOFF MATRIX CHECK FAILED: ${fails} problem(s)`
                            : 'PAYOFF MATRIX CHECK PASSED'));
  process.exit(fails ? 1 : 0);
})();
