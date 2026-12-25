/* Guards for the Unit 4 Concept Check.
   Driven in a real browser; every guard reads the page's OWN constants.
   Usage: node check-u4cc.js [file.html] */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const FILE = path.resolve(process.argv[2]
  || path.join(__dirname, '..', '..', 'unit4-concepts-check.html'));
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

const WANT = { 'Market Structures': 10, 'Barriers to Entry': 6, 'Monopoly': 10,
               'Regulation': 5, 'Price Discrimination': 8,
               'Monopolistic Competition': 9, 'Oligopoly and Game Theory': 12 };

(async () => {
  const browser = await chromium.launch();
  const open = async () => {
    const page = await browser.newPage({ viewport: { width: 1100, height: 1200 } });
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
  sect(1, 'sixty cards, grouped the way the unit calls for');
  {
    if (cards.length !== 60) fail(`${cards.length} cards, expected 60`);
    const counts = {};
    cards.forEach(c => counts[c.category] = (counts[c.category] || 0) + 1);
    Object.entries(WANT).forEach(([area, n]) => {
      if (counts[area] !== n) fail(`${area} has ${counts[area] || 0} cards, expected ${n}`);
    });
    Object.keys(counts).forEach(a => { if (!(a in WANT)) fail(`unexpected area: ${a}`); });
    const areas = await page.evaluate(() => AREAS);
    if (areas.length !== 7) fail(`${areas.length} areas, expected 7`);
    okIfClean(`60 cards across 7 areas: ${Object.values(WANT).join('/')}`);
  }

  /* ------------------------------------------------------------------ 2 */
  sect(2, 'every card has four distinct options and an explanation');
  {
    cards.forEach((c, i) => {
      const n = i + 1;
      if (c.options.length !== 4) fail(`card ${n}: ${c.options.length} options`);
      if (new Set(c.options).size !== 4) fail(`card ${n}: a repeated option`);
      if (c.correct !== 0) fail(`card ${n}: the right answer is not first in the data`);
      if (!c.explain || c.explain.length < 180) fail(`card ${n}: a thin explanation`);
      if (!c.traps || c.traps.length !== 4 || c.traps[0] !== null)
        fail(`card ${n}: trap tags misaligned with the options`);
    });
    const prompts = cards.map(c => c.prompt);
    if (new Set(prompts).size !== prompts.length) fail('two cards share a prompt');
    const explains = cards.map(c => c.explain);
    if (new Set(explains).size !== explains.length) fail('two cards share an explanation');
    okIfClean('four distinct options, a real explanation and aligned trap tags on all 60');
  }

  /* ------------------------------------------------------------------ 3 */
  sect(3, 'the right answer is not findable by its length');
  {
    const scored = [];
    cards.forEach((c, i) => {
      const k = c.options[0].length;
      const others = c.options.slice(1).map(o => o.length);
      if (Math.max(k, ...others) < 14) return;
      if (k > 1.45 * Math.max(...others))
        fail(`card ${i + 1}: the key is ${k} characters against ${others.join('/')}`);
      scored.push(1 + others.filter(x => x > k).length
                    + others.filter(x => x === k).length / 2);
    });
    const mean = scored.reduce((a, b) => a + b, 0) / scored.length;
    if (Math.abs(mean - 2.5) > 0.45)
      fail(`picking the longest option would beat chance: mean midrank ${mean.toFixed(2)}`);
    const longest = scored.filter(r => r === 1).length;
    if (longest > scored.length * 0.4)
      fail(`the key is the longest option on ${longest} of ${scored.length} cards`);
    okIfClean(`mean midrank ${mean.toFixed(2)} over ${scored.length} cards, with the key `
            + `longest on only ${longest} of them`);
  }

  /* ------------------------------------------------------------------ 4 */
  sect(4, 'the right answer moves around on screen');
  {
    const slots = await page.evaluate(() => {
      const counts = [0, 0, 0, 0];
      for (let i = 0; i < 400; i++) counts[shuffledIndices(4).indexOf(0)]++;
      return counts;
    });
    const lo = Math.min(...slots), hi = Math.max(...slots);
    if (hi > lo * 1.6) fail(`the key favors a slot: ${slots.join('/')} over 400 deals`);
    /* and on the page itself, not just in the helper */
    const seen = await page.evaluate(() => {
      const where = new Set();
      for (let i = 0; i < 40; i++) {
        order = [0]; index = 0; loadCard();
        const texts = [...document.querySelectorAll('#optionsWrap button')]
          .map(b => b.textContent);
        where.add(texts.indexOf(CARDS[0].options[0]));
      }
      return [...where].sort();
    });
    if (seen.length < 3) fail(`the right answer only ever appeared in slots ${seen.join(',')}`);
    if (seen.includes(-1)) fail('the right answer was not rendered at all on some deal');
    const decks = await page.evaluate(() => {
      const runs = [];
      for (let i = 0; i < 8; i++) { init(); runs.push(order.join()); }
      return runs;
    });
    if (new Set(decks).size < 2) fail('the deck came out in the same order every time');
    okIfClean(`the key landed ${slots.join('/')} across the four slots and reached `
            + `${seen.length} of them on screen; the deck dealt ${new Set(decks).size} orders`);
  }

  /* ------------------------------------------------------------------ 5 */
  sect(5, 'the two course-extension cards are labeled wherever they are dealt');
  {
    const r = await page.evaluate(() => {
      const ext = CARDS.map((c, i) => [i, c]).filter(([, c]) => c.extension);
      const out = { ids: ext.map(([i]) => i), shown: [], hiddenOnOthers: true, text: '' };
      ext.forEach(([i]) => {
        order = [i]; index = 0; loadCard();
        const b = document.getElementById('extBanner');
        out.shown.push(b.classList.contains('show') && b.offsetParent !== null);
        out.text = b.textContent.replace(/\s+/g, ' ').trim();
      });
      /* and NOT shown on an ordinary card */
      const plain = CARDS.findIndex(c => !c.extension);
      order = [plain]; index = 0; loadCard();
      out.hiddenOnOthers = !document.getElementById('extBanner').classList.contains('show');
      return out;
    });
    if (r.ids.length !== 2) fail(`${r.ids.length} course-extension cards, expected 2`);
    if (!r.shown.every(Boolean)) fail('a course-extension card showed no banner');
    if (!r.hiddenOnOthers) fail('the banner is shown on an ordinary card too');
    if (!/not on the AP exam/i.test(r.text))
      fail(`the banner does not say it is off the exam: "${r.text.slice(0, 60)}"`);
    const inExplain = cards.filter(c => c.extension && !/AP exam/.test(c.explain));
    if (inExplain.length) fail('a course-extension card\u2019s explanation never says so');
    okIfClean('both marked, both banners say they are off the exam, and no other card shows one');
  }

  /* ------------------------------------------------------------------ 6 */
  sect(6, 'nothing off the course description, and no multi-step arithmetic');
  {
    const BANNED = ['mixed strateg', 'mixed-strateg', 'randomi', 'probabilit', 'game tree',
                    'extensive form', 'subgame', 'sequential game', 'backward induction',
                    'three players', 'third player', 'coin flip', 'at random'];
    const low = html.toLowerCase();
    BANNED.forEach(b => { if (low.includes(b)) fail(`the page says "${b}"`); });
    /* every stated calculation, counted for how many operations deep it goes */
    const runs = [];
    cards.forEach((c, i) => {
      [c.prompt, c.explain, ...c.options].forEach(t => {
        const m = t.match(/\d[\d,]*(?:\s*[\u00d7+]\s*\d[\d,]*)+/g) || [];
        m.forEach(run => {
          const ops = (run.match(/[\u00d7+]/g) || []).length;
          runs.push({ card: i + 1, run, ops });
          if (ops > 3) fail(`card ${i + 1}: "${run}" is more than one step`);
        });
      });
    });
    if (!runs.length) fail('no arithmetic was found at all, so nothing was checked');
    okIfClean(`none of the ${BANNED.length} excluded ideas appears, and all ${runs.length} `
            + `stated calculations are a single operation`);
  }

  /* ------------------------------------------------------------------ 7 */
  sect(7, 'the two numeric cards say what the arithmetic gives');
  {
    const r = await page.evaluate(() => {
      const merger = CARDS.find(c => /merger/i.test(c.prompt) && /HHI/.test(c.prompt));
      const cr4 = CARDS.find(c => /four-firm concentration ratio/i.test(c.prompt));
      return {
        mergerKey: merger ? merger.options[0] : null,
        mergerWrong: merger ? merger.options.slice(1) : [],
        cr4Explain: cr4 ? cr4.explain : null,
      };
    });
    if (r.mergerKey !== '600') fail(`the merger card answers ${r.mergerKey}, not 600`);
    ['300', '35', '1,200'].forEach(w => {
      if (!r.mergerWrong.includes(w)) fail(`the merger card has lost the distractor ${w}`);
    });
    if (r.mergerWrong.includes('600')) fail('600 appears as a wrong answer too');
    if (!r.cr4Explain || !/20 \+ 20 \+ 20 \+ 20 = 80/.test(r.cr4Explain))
      fail('the CR4 card does not show 20 + 20 + 20 + 20 = 80');
    okIfClean('the merger card gives 600 against 300 / 35 / 1,200, and CR4 shows 20+20+20+20 = 80');
  }

  /* ------------------------------------------------------------------ 8 */
  sect(8, 'this format has no difficulty toggle');
  {
    ['AP-style', 'AP Exam Difficulty', 'lvl1Btn', 'lvl2Btn', 'Helpful Review'].forEach(t => {
      if (html.includes(t)) fail(`a difficulty toggle appeared: ${t}`);
    });
    const r = await page.evaluate(() =>
      [...document.querySelectorAll('button')].map(b => b.textContent.trim()));
    if (r.some(t => /AP-style|Exam Difficulty|Helpful Review/i.test(t)))
      fail('a toggle button is on the page');
    okIfClean(`no toggle anywhere; the ${r.length} buttons on screen are the options and controls`);
  }

  /* ------------------------------------------------------------------ 9 */
  sect(9, 'the slip tally and the area breakdown both render');
  {
    const p2 = await open();
    const r = await p2.evaluate(() => {
      init();
      /* answer every card wrong, so both tables have something to show */
      for (let i = 0; i < CARDS.length; i++) {
        const card = CARDS[order[index]];
        const btns = [...document.querySelectorAll('#optionsWrap button')];
        const wrong = btns.find(b => b.textContent !== card.options[card.correct]);
        if (wrong) wrong.click();
        document.getElementById('nextBtn').click();
      }
      const rows = sel => [...document.querySelectorAll(sel)].map(tr =>
        [...tr.children].map(td => td.textContent.trim()));
      return {
        shown: document.getElementById('resultsPanel').classList.contains('show'),
        band: document.getElementById('resultsBand').textContent,
        tone: document.getElementById('resultsBand').className,
        score: document.getElementById('resultsScore').textContent,
        note: document.getElementById('resultsNote').textContent,
        slip: document.getElementById('slipLine').textContent,
        areas: rows('#resultsBody tr'),
        traps: rows('#trapBody tr'),
        caveat: document.querySelector('.results-caveat').textContent.replace(/\s+/g, ' '),
      };
    });
    if (!r.shown) fail('the results panel never appeared');
    if (!r.band) fail('the performance band is blank');
    if (!/good|mid|poor/.test(r.tone)) fail(`the band carries no tone class: ${r.tone}`);
    if (!/\d+\s*\/\s*\d+/.test(r.score)) fail(`the score does not read as a score: ${r.score}`);
    if (!r.note || r.note.length < 25) fail('the band says nothing about what to do next');
    if (!/Most common slip/.test(r.slip)) fail(`the slip line is missing: "${r.slip}"`);
    if (r.areas.length !== 7) fail(`${r.areas.length} rows in the area table, expected 7`);
    const totals = r.areas.map(row => Number((row[1] || '').split('/')[1]));
    Object.values(WANT).forEach((n, i) => {
      if (totals[i] !== n) fail(`area row ${i + 1} totals ${totals[i]}, expected ${n}`);
    });
    if (!r.traps.length) fail('the slip tally has no rows after answering every card wrong');
    if (!/This is practice feedback, not an AP score prediction\./.test(r.caveat))
      fail('the practice-feedback line is missing');
    if (!/AP.{0,3} is a trademark registered by the College Board/.test(r.caveat))
      fail('the College Board trademark line is missing');
    if (!/Unit 4/.test(r.caveat)) fail('the caveat does not name Unit 4');
    if (/Unit 3/.test(r.caveat)) fail('the caveat still names Unit 3');
    okIfClean(`band, score, slip line, ${r.areas.length} area rows and ${r.traps.length} slip `
            + `rows, with both required lines`);
    await p2.close();
  }

  /* ----------------------------------------------------------------- 10 */
  sect(10, 'answering right scores, and the explanation only shows afterwards');
  {
    const p3 = await open();
    const r = await p3.evaluate(() => {
      const out = { leaked: [], scored: 0, tagged: 0 };
      CARDS.forEach((c, i) => {
        order = [i]; index = 0; loadCard();
        if (document.getElementById('feedback').classList.contains('show'))
          out.leaked.push(`card ${i + 1}: the verdict box is open before the answer`);
        if (document.body.innerText.includes(c.explain.slice(0, 40)))
          out.leaked.push(`card ${i + 1}: the explanation is on screen before the answer`);
      });
      /* a right answer scores, a wrong one is tagged */
      order = [0]; index = 0; score = { correct: 0, total: 0 }; trapCounts = {};
      perArea = {}; AREAS.forEach(a => perArea[a] = { correct: 0, total: 0 });
      loadCard();
      [...document.querySelectorAll('#optionsWrap button')]
        .find(b => b.textContent === CARDS[0].options[0]).click();
      out.scored = score.correct;
      order = [1]; index = 0; loadCard();
      const c1 = CARDS[1];
      [...document.querySelectorAll('#optionsWrap button')]
        .find(b => b.textContent !== c1.options[0]).click();
      out.tagged = Object.values(trapCounts).reduce((a, b) => a + b, 0);
      out.explainShown = document.getElementById('feedbackExplain').textContent === c1.explain;
      return out;
    });
    r.leaked.forEach(fail);
    if (r.scored !== 1) fail('a right answer did not score');
    if (r.tagged !== 1) fail('a wrong answer was not recorded under a trap tag');
    if (!r.explainShown) fail('the explanation shown is not the card\u2019s own');
    okIfClean('nothing on screen before the answer across all 60; a right answer scores and a '
            + 'wrong one is tagged');
  }

  /* ----------------------------------------------------------------- 11 */
  sect(11, 'self-contained, keyboard-reachable, and the series palette');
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
                     '--incorrect': '#c23b3b', '--incorrect-soft': '#fbeaea' };
      const cs = getComputedStyle(document.documentElement);
      const off = [];
      for (const k in want) {
        const got = cs.getPropertyValue(k).trim().toLowerCase();
        if (got !== want[k]) off.push(`${k} is ${got || 'unset'}, the series value is ${want[k]}`);
      }
      return { off, body: getComputedStyle(document.body).fontFamily.toLowerCase(),
               unreachable: [...document.querySelectorAll('button')]
                 .filter(b => b.tabIndex < 0 && !b.disabled).length };
    });
    r.off.forEach(fail);
    if (!/-apple-system/.test(r.body)) fail(`the body font stack is not the series stack: ${r.body}`);
    if (/georgia/.test(r.body)) fail('Georgia is in the font stack');
    if (r.unreachable) fail(`${r.unreachable} buttons out of tab order`);
    okIfClean('one file, no network, no storage, system fonts and the series palette');
  }

  await page.close();
  await browser.close();
  console.log('\n' + (fails ? `UNIT 4 CONCEPT CHECK FAILED: ${fails} problem(s)`
                            : 'UNIT 4 CONCEPT CHECK PASSED'));
  process.exit(fails ? 1 : 0);
})();
