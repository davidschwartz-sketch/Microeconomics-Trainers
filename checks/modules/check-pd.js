/* Guards for the Unit 4 price-discrimination trainer.
   Everything is driven in a real browser and every guard reads the page's OWN
   constants, so a guard cannot quietly agree with a number this file invented.
   Usage: node check-pd.js [file.html] */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const FILE = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'unit4-price-discrimination.html'));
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

(async () => {
  const browser = await chromium.launch();
  const open = async () => {
    const page = await browser.newPage({ viewport: { width: 1320, height: 1200 } });
    page.on('pageerror', e => fail('page error: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') fail('console: ' + m.text()); });
    page.on('request', r => { if (!r.url().startsWith('file://')) fail('network: ' + r.url()); });
    await page.goto('file://' + FILE);
    await page.waitForTimeout(240);
    return page;
  };
  const page = await open();

  /* ------------------------------------------------------------------ 1 */
  sect(1, 'structure');
  {
    const r = await page.evaluate(() => ({
      problems: PROBLEMS.length,
      steps: PROBLEMS.reduce((a, p) => a + p.steps.length, 0),
      ids: PROBLEMS.map(p => p.id),
      badOpts: PROBLEMS.flatMap(p => p.steps
        .filter(s => s.wrong.length !== 3 || !s.key)
        .map(s => p.id + ' ' + s.id)),
      dupes: PROBLEMS.flatMap(p => p.steps.filter(s => {
        const all = [s.key, ...s.wrong.map(w => w.text)];
        return new Set(all).size !== 4;
      }).map(s => p.id + ' ' + s.id)),
      noWhy: PROBLEMS.flatMap(p => p.steps.flatMap(s =>
        s.wrong.filter(w => !w.why || !w.trap).map(() => p.id + ' ' + s.id))),
    }));
    if (r.problems !== 8) fail(`${r.problems} problems, expected 8`);
    if (r.steps !== 29) fail(`${r.steps} steps, expected 29`);
    r.badOpts.forEach(x => fail(`${x} does not have one key and three wrong answers`));
    r.dupes.forEach(x => fail(`${x} repeats an option`));
    r.noWhy.forEach(x => fail(`${x} has a distractor with no trap tag or no explanation`));
    okIfClean(`${r.problems} problems, ${r.steps} steps, four distinct options each`);
  }

  /* ------------------------------------------------------------------ 2 */
  sect(2, 'every trap the module tallies is actually reachable');
  {
    const r = await page.evaluate(() => {
      const used = new Set();
      PROBLEMS.forEach(p => p.steps.forEach(s => s.wrong.forEach(w => used.add(w.trap))));
      return { declared: Object.keys(TRAPS), used: [...used] };
    });
    r.declared.forEach(t => { if (!r.used.includes(t)) fail(`the tally declares "${t}" but no distractor carries it`); });
    r.used.forEach(t => { if (!r.declared.includes(t)) fail(`distractors use "${t}" but the tally never declares it`); });
    okIfClean(`${r.declared.length} traps, every one reachable and every one declared`);
  }

  /* ------------------------------------------------------------------ 3 */
  sect(3, 'the deck is shuffled, and the key does not sit in one slot');
  {
    const slots = await page.evaluate(() => {
      const counts = [0, 0, 0, 0];
      for (let i = 0; i < 160; i++) { optionOrder = shuffledIndices(4); counts[optionOrder.indexOf(0)]++; }
      return counts;
    });
    const lo = Math.min(...slots), hi = Math.max(...slots);
    if (hi > lo * 2.2) fail(`the key favors a slot: ${slots.join('/')} over 160 deals`);
    okIfClean(`the key landed ${slots.join('/')} across the four slots in 160 deals`);
  }

  /* ------------------------------------------------------------------ 4 */
  sect(4, 'the order puts the concepts first and holds what must not float');
  {
    const r = await page.evaluate(() => {
      const runs = [];
      for (let i = 0; i < 16; i++) {
        init();
        if (new Set(problemOrder).size !== PROBLEMS.length) return { err: 'a problem was dropped' };
        runs.push(problemOrder.map(x => PROBLEMS[x].id));
      }
      return { runs };
    });
    if (r.err) fail(r.err);
    else r.runs.forEach(run => {
      const at = Object.fromEntries(run.map((id, i) => [id, i]));
      if (run[0] !== 'D1') fail(`a run opened with ${run[0]}, not the three conditions`);
      ['D3', 'D4', 'D5'].forEach(id => {
        if (!(at.D2 < at[id])) fail(`${id} came before D2, the segmented example it leans on`);
      });
      if (!(at.D4 < at.D5)) fail('the welfare card came before the single-price comparison it uses');
    });
    okIfClean('D1 opens every run, and nothing that leans on the segmented market precedes it');
  }

  /* ------------------------------------------------------------------ 5 */
  sect(5, 'Helpful Review gives one retry; AP Exam Difficulty does not');
  {
    for (const [m, retries] of [[1, true], [2, false]]) {
      const p2 = await open();
      await p2.evaluate(mm => { mode = mm; applyMode(); init(); }, m);
      await p2.waitForTimeout(140);
      const r = await p2.evaluate(() => {
        const bs = [...document.querySelectorAll('#optionsWrap button')];
        const wrongIdx = optionOrder.findIndex(o => o !== 0);
        bs[wrongIdx].click();
        return {
          live: [...document.querySelectorAll('#optionsWrap button')].filter(b => !b.disabled).length,
          next: document.getElementById('nextBtn').disabled,
        };
      });
      if (retries && r.live !== 3) fail(`Helpful Review left ${r.live} options live after a wrong answer, expected 3`);
      if (retries && !r.next) fail('Helpful Review unlocked Next before the retry was used');
      if (!retries && r.live !== 0) fail(`AP mode left ${r.live} options live after a wrong answer`);
      if (!retries && r.next) fail('AP mode did not unlock Next after the answer');
      await p2.close();
    }
    okIfClean('one retry in Helpful Review, none in AP Exam Difficulty');
  }

  /* ------------------------------------------------------------------ 6 */
  sect(6, 'nothing is on the panel before the step that works it out');
  {
    const r = await page.evaluate(() => {
      const bad = [];
      PROBLEMS.forEach((pr, i) => {
        const g = GEO[pr.id];
        if (!g || g.kind === 'none') return;
        problemOrder = [i]; pIdx = 0; loadProblem();
        pr.steps.forEach((st, s) => {
          sIdx = s; loadStep();
          for (let k = 0; k < s; k++) if (pr.steps[k].reveal) revealWith(pr.steps[k].reveal);
          drawGraph();
          /* count everything drawn, text included: several steps add a line of
             text rather than a shape, and a counter blind to text would read
             those as doing nothing */
          const sig = () => [...document.querySelectorAll('#graph *')]
            .map(e => e.tagName + ':' + (e.textContent || '')).join('|');
          const before = sig();
          if (st.reveal) revealWith(st.reveal);
          drawGraph();
          const after = sig();
          if (st.reveal && after === before)
            bad.push(`${pr.id} ${st.id} reveals ${st.reveal} and the panel does not change`);
          if (st.reveal && after.length < before.length)
            bad.push(`${pr.id} ${st.id} removed something from the panel when answered`);
        });
      });
      return bad;
    });
    r.forEach(fail);
    okIfClean('each step adds to the panel only once its own answer is in');
  }

  /* ------------------------------------------------------------------ 7 */
  sect(7, 'what is drawn is what the figures say');
  {
    const r = await page.evaluate(() => {
      const bad = [];
      Object.entries(GEO).forEach(([id, g]) => {
        (g.panels || []).forEach(pn => {
          if (pn.perfect) {
            const tri = 0.5 * pn.q * (pn.a - pn.mc);
            if (Math.abs(tri - pn.areaValue) > 1e-6)
              bad.push(`${id}: the shaded triangle is ${tri} but the panel prints ${pn.areaValue}`);
            if (Math.abs(pn.q - (pn.a - pn.mc) / pn.b) > 1e-6)
              bad.push(`${id}: perfect discrimination must run to demand = MC`);
          } else if (pn.q !== undefined && !pn.dPts) {
            if (Math.abs(pn.p - (pn.a - pn.b * pn.q)) > 1e-6)
              bad.push(`${id}: the marked point is off its own demand curve`);
            const sc = pn.moneyScale || 1;
            if (Math.abs((pn.p - pn.mc) * pn.q * sc - pn.profit) > 1e-4)
              bad.push(`${id}: the rectangle prints ${pn.profit}, but margin x quantity x scale `
                     + `is ${(pn.p - pn.mc) * pn.q * sc}`);
            /* MR = MC is where a segmented firm lands */
            const qStar = (pn.a - pn.mc) / (2 * pn.b);
            if (Math.abs(qStar - pn.q) > 1e-6)
              bad.push(`${id}: the marked quantity is not where MR meets MC`);
          }
          const msc = pn.moneyScale || 1;
          (pn.marks || []).forEach(mk => {
            if (Math.abs((mk.p - pn.mc) * mk.q * msc - mk.profit) > 1e-4)
              bad.push(`${id}: the ${mk.p} mark prints ${mk.profit}, not margin x quantity x scale`);
          });
        });
      });
      return bad;
    });
    r.forEach(fail);
    /* The figure a rectangle prints has to be the figure its own step asks
       for. A panel counting hundreds of tickets and a question counting
       dollars once disagreed by a factor of a hundred, and nothing noticed. */
    const agree = await page.evaluate(() => {
      const bad = [];
      PROBLEMS.forEach(pr => {
        const g = GEO[pr.id];
        (g.panels || []).forEach(pn => {
          /* only a figure the panel can actually print: a profit carried in the
             data but with no reveal key behind it never reaches the screen */
          if (pn.profit === undefined || !pn.profitKey) return;
          const printed = '$' + Math.round(pn.profit).toLocaleString('en-US');
          const anywhere = pr.steps.some(st =>
            st.key.includes(printed) || st.keyWhy.includes(printed) ||
            st.review.includes(printed) || st.wrong.some(w => w.text.includes(printed)));
          if (!anywhere)
            bad.push(`${pr.id}: the panel prints ${printed}, which no step of it mentions`);
        });
      });
      return bad;
    });
    agree.forEach(fail);
    okIfClean('every marked point sits on its own demand curve, every printed figure is its own '
            + 'area, and each figure on a panel appears in its own problem');
  }

  /* ------------------------------------------------------------------ 8 */
  sect(8, 'the segmented market really is drawn as two panels');
  {
    const r = await page.evaluate(() => {
      const out = {};
      ['D2', 'D3'].forEach(id => {
        const i = PROBLEMS.findIndex(p => p.id === id);
        problemOrder = [i]; pIdx = 0; loadProblem();
        const pr = PROBLEMS[i];
        pr.steps.forEach((st, s) => { sIdx = s; if (st.reveal) revealWith(st.reveal); });
        drawGraph();
        out[id] = {
          names: [...document.querySelectorAll('#graph .panel-name')].map(t => t.textContent),
          rects: document.querySelectorAll('#graph .area.profit').length,
          points: document.querySelectorAll('#graph .marker').length,
        };
      });
      return out;
    });
    Object.entries(r).forEach(([id, v]) => {
      if (v.names.length !== 2) fail(`${id} drew ${v.names.length} panels, expected two side by side`);
      if (!v.names.includes('Adults') || !v.names.includes('Students'))
        fail(`${id} panels are named ${JSON.stringify(v.names)}, expected Adults and Students`);
      if (id === 'D2' && v.rects !== 2) fail(`${id} drew ${v.rects} profit rectangles, expected one per group`);
      if (v.points < 2) fail(`${id} marked ${v.points} points, expected one in each market`);
    });
    okIfClean('two named panels, one profit rectangle and one marked point in each');
  }

  /* ------------------------------------------------------------------ 9 */
  sect(9, 'perfect discrimination says consumer surplus is nil, and draws none');
  {
    const r = await page.evaluate(() => {
      const out = [];
      ['D6', 'D7', 'D8'].forEach(id => {
        const i = PROBLEMS.findIndex(p => p.id === id);
        problemOrder = [i]; pIdx = 0; loadProblem();
        const pr = PROBLEMS[i];
        pr.steps.forEach((st, s) => { sIdx = s; if (st.reveal) revealWith(st.reveal); });
        drawGraph();
        out.push({
          id,
          csShaded: document.querySelectorAll('#graph .area.cs').length,
          profitShaded: document.querySelectorAll('#graph .area.profit').length,
          saysZero: [...document.querySelectorAll('#graph text')]
            .some(t => /consumer surplus\s*=\s*\$0/i.test(t.textContent)),
        });
      });
      return out;
    });
    r.forEach(v => {
      if (v.csShaded) fail(`${v.id} shades a consumer-surplus region under perfect discrimination`);
      if (!v.profitShaded) fail(`${v.id} shades no profit region`);
      if (!v.saysZero) fail(`${v.id} never says on the diagram that consumer surplus is $0`);
    });
    okIfClean('all three shade profit, none shades consumer surplus, and each says CS = $0 on the panel');
  }

  /* ----------------------------------------------------------------- 10 */
  sect(10, 'the tally counts what was actually clicked');
  {
    const p2 = await open();
    const r = await p2.evaluate(() => {
      mode = 2; applyMode(); init();
      let clicked = 0;
      for (let i = 0; i < 6; i++) {
        const st = currentStep();
        const wrongIdx = optionOrder.findIndex(o => o !== 0);
        const want = st.wrong[optionOrder[wrongIdx] - 1].trap;
        document.querySelectorAll('#optionsWrap button')[wrongIdx].click();
        clicked++;
        const n = trapCounts[want] || 0;
        if (!n) return { err: `clicked a ${want} answer and the tally did not record it` };
        document.getElementById('nextBtn').click();
      }
      return { clicked, total: Object.values(trapCounts).reduce((a, b) => a + b, 0) };
    });
    if (r.err) fail(r.err);
    else if (r.total !== r.clicked) fail(`${r.clicked} wrong answers but ${r.total} counted`);
    else ok(`${r.clicked} deliberate wrong answers, every one counted under its own trap`);
    await p2.close();
  }

  /* ----------------------------------------------------------------- 11 */
  sect(11, 'the bands and the two required lines');
  {
    const r = await page.evaluate(() => ({
      bands: BANDS.map(b => b.min),
      labels: BANDS.map(b => b.label),
      tones: BANDS.map(b => b.tone),
      notes: BANDS.map(b => b.note),
      caveat: (document.querySelector('.results-caveat') || {}).textContent || '',
    }));
    if (r.bands.join() !== '90,75,55,0') fail(`bands are ${r.bands.join('/')}`);
    /* a band the end screen cannot read renders as an empty heading, which is
       exactly how this shipped once. Every band needs all four fields. */
    r.labels.forEach((l, i) => { if (!l) fail(`band ${i + 1} has no label, so the end screen shows nothing`); });
    r.tones.forEach((t, i) => { if (!['good', 'mid', 'poor'].includes(t)) fail(`band ${i + 1} has tone ${JSON.stringify(t)}`); });
    r.notes.forEach((n, i) => { if (!n || n.length < 25) fail(`band ${i + 1} says nothing about what to do next`); });
    if (!/not an AP score/i.test(r.caveat)) fail('the practice-feedback line is missing');
    if (!/AP\u00ae|AP&reg;/.test(html)) fail('the AP\u00ae trademark line is missing');
    okIfClean('90 / 75 / 55 fall the right way, and both required lines are on the results screen');
  }

  /* ----------------------------------------------------------------- 12 */
  sect(12, 'nothing on screen gives the step away');
  {
    const r = await page.evaluate(() => {
      const bad = [];
      PROBLEMS.forEach((pr, i) => {
        problemOrder = [i]; pIdx = 0; loadProblem();
        pr.steps.forEach((st, s) => {
          sIdx = s; loadStep();
          const body = document.body.innerText;
          if (body.includes(st.keyWhy.slice(0, 40)))
            bad.push(`${pr.id} ${st.id}: the explanation is on screen before the answer`);
          const fb = document.getElementById('feedback');
          if (fb.classList.contains('show'))
            bad.push(`${pr.id} ${st.id}: the verdict box is open before the answer`);
        });
      });
      return bad;
    });
    r.forEach(fail);
    okIfClean('no explanation and no verdict on screen before the answer, across all 29 steps');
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
                     '--accent': '#d9a441', '--correct': '#2f7d4f', '--incorrect': '#c23b3b' };
      const cs = getComputedStyle(document.documentElement);
      const off = [];
      for (const k in want) {
        const got = cs.getPropertyValue(k).trim().toLowerCase();
        if (got && got !== want[k]) off.push(`${k} is ${got}, the series value is ${want[k]}`);
      }
      const btns = [...document.querySelectorAll('button')];
      return { off, unreachable: btns.filter(b => b.tabIndex < 0 && !b.disabled).length };
    });
    r.off.forEach(fail);
    if (r.unreachable) fail(`${r.unreachable} buttons out of tab order`);
    okIfClean('one file, no network, no storage, real buttons, and the series palette');
  }

  /* ----------------------------------------------------------------- 14 */
  sect(14, 'the AP wording asks only what four options can answer');
  {
    const r = await page.evaluate(() =>
      PROBLEMS.flatMap(p => p.steps
        .filter(s => /\b(draw|shade|label|sketch|plot|show your work)\b/i.test(s.ap))
        .map(s => p.id + ' ' + s.id)));
    r.forEach(x => fail(`${x} asks for something no button can do`));
    okIfClean('no step asks a multiple-choice answer to draw, shade, label or show work');
  }

  /* ----------------------------------------------------------------- 15 */
  sect(15, 'nothing escapes the panel, and no two labels collide');
  {
    const r = await page.evaluate(() => {
      const bad = [];
      PROBLEMS.forEach((pr, i) => {
        const g = GEO[pr.id];
        if (!g || g.kind === 'none') return;
        problemOrder = [i]; pIdx = 0; loadProblem();
        pr.steps.forEach((st, s) => {
          sIdx = s; loadStep();
          for (let k = 0; k <= s; k++) if (pr.steps[k].reveal) revealWith(pr.steps[k].reveal);
          drawGraph();
          const svg = document.getElementById('graph');
          const host = svg.getBoundingClientRect();
          const texts = [...svg.querySelectorAll('text')];
          texts.forEach(t => {
            const b = t.getBoundingClientRect();
            if (!b.width) return;
            if (b.left < host.left - 2 || b.right > host.right + 2 ||
                b.top < host.top - 2 || b.bottom > host.bottom + 2)
              bad.push(`${pr.id} ${st.id}: "${t.textContent}" is outside the panel`);
          });
          for (let x = 0; x < texts.length; x++)
            for (let y = x + 1; y < texts.length; y++) {
              const A = texts[x].getBoundingClientRect(), B = texts[y].getBoundingClientRect();
              if (!A.width || !B.width) continue;
              if (Math.min(A.right, B.right) - Math.max(A.left, B.left) > 1.5 &&
                  Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 1.5)
                bad.push(`${pr.id} ${st.id}: "${texts[x].textContent}" overlaps "${texts[y].textContent}"`);
            }
        });
      });
      return [...new Set(bad)];
    });
    r.forEach(fail);
    okIfClean('every label inside its panel, and no two of them on top of each other');
  }

  await page.close();
  await browser.close();
  console.log('\n' + (fails ? `PRICE DISCRIMINATION CHECK FAILED: ${fails} problem(s)`
                            : 'PRICE DISCRIMINATION CHECK PASSED'));
  process.exit(fails ? 1 : 0);
})();
