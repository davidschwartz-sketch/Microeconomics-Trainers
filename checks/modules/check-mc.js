/* Guards for the Unit 4 price-discrimination trainer.
   Everything is driven in a real browser and every guard reads the page's OWN
   constants, so a guard cannot quietly agree with a number this file invented.
   Usage: node check-pd.js [file.html] */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const FILE = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'unit4-monopolistic-competition.html'));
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
  sect(4, 'the story runs in order, and only the middle shuffles');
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
      if (run[0] !== 'M1') fail(`a run opened with ${run[0]}, not the short-run profit`);
      if (run[1] !== 'M2') fail(`${run[1]} came second; entry to the long run must`);
      ['M3', 'M4', 'M8'].forEach(id => {
        if (!(at.M2 < at[id])) fail(`${id} came before M2, whose numbers it uses`);
      });
      if (!(at.M6 < at.M7)) fail('the elasticity problem came before the campaign it measures');
      if (run[run.length - 1] !== 'M8') fail(`a run closed with ${run[run.length - 1]}, not the verdict`);
    });
    const mid = new Set(r.runs ? r.runs.map(x => x[2]) : []);
    if (mid.size < 2) fail('the shuffling block always opened with the same problem');
    okIfClean(`M1 then M2 every time, M8 last, and ${mid.size} different problems opening the `
            + `shuffling block`);
  }

  /* ------------------------------------------------------------------ 7 */
  sect(7, 'what is drawn is what the figures say');
  {
    const r = await page.evaluate(() => {
      const bad = [];
      const atcOf = q => 8 / q + 2 + q / 2;
      Object.entries(GEO).forEach(([id, g]) => {
        if (Math.abs(g.p - (g.a - g.slope * g.q)) > 1e-6)
          bad.push(`${id}: the marked point is off its own demand curve`);
        if (Math.abs(g.q - (g.a - 2) / (2 * g.slope + 1)) > 1e-6)
          bad.push(`${id}: the marked quantity is not where MR meets MC`);
        if (Math.abs(g.atcQ - atcOf(g.q)) > 1e-6)
          bad.push(`${id}: the ATC reading is not this firm's ATC at that quantity`);
        if (Math.abs((g.p - g.atcQ) * g.q - g.profit) > 1e-6)
          bad.push(`${id}: the rectangle is not the profit it prints`);
        if (Math.abs(g.atcmin - atcOf(g.qmin)) > 1e-6)
          bad.push(`${id}: the least-ATC mark is not on the ATC curve`);
      });
      return bad;
    });
    r.forEach(fail);
    okIfClean('every point on its own curve, every quantity from MR = MC, every figure its own area');
  }

  /* ------------------------------------------------------------------ 8 */
  sect(8, 'the long-run tangency is tangent in the DRAWING, not just in the data');
  {
    /* The whole point of problem 2 is a picture: demand touching ATC and
       running alongside it. Checking the arithmetic is not enough -- the
       curves on screen have to agree too, or the diagram quietly lies. So
       this measures the ATC polyline the page actually drew, either side of
       the tangency, and compares its slope with the drawn demand line's. */
    const r = await page.evaluate(() => {
      const i = PROBLEMS.findIndex(p => p.id === 'M2');
      problemOrder = [i]; pIdx = 0; loadProblem();
      const pr = PROBLEMS[i];
      pr.steps.forEach((st, s) => { sIdx = s; if (st.reveal) revealWith(st.reveal); });
      drawGraph();
      const svg = document.getElementById('graph');
      const atc = svg.querySelector('polyline.curve.atc');
      const dem = svg.querySelector('line.curve.demand:not(.ghost)');
      if (!atc || !dem) return { err: 'the panel drew no ATC curve or no demand line' };
      const pts = atc.getAttribute('points').trim().split(/\s+/)
        .map(s2 => s2.split(',').map(Number));
      /* demand's drawn slope, in screen pixels */
      const dSlope = (dem.y2.baseVal.value - dem.y1.baseVal.value) /
                     (dem.x2.baseVal.value - dem.x1.baseVal.value);
      /* where the tangency should be, in screen x */
      const marker = svg.querySelector('circle.marker');
      const tx = marker.cx.baseVal.value, ty = marker.cy.baseVal.value;
      /* the nearest drawn ATC point, and the curve's slope across it */
      let k = 0;
      for (let j = 1; j < pts.length; j++)
        if (Math.abs(pts[j][0] - tx) < Math.abs(pts[k][0] - tx)) k = j;
      const span = 6;
      const lo = pts[Math.max(0, k - span)], hi = pts[Math.min(pts.length - 1, k + span)];
      const aSlope = (hi[1] - lo[1]) / (hi[0] - lo[0]);
      /* and how far the drawn ATC is from the marker vertically */
      const gap = Math.abs(pts[k][1] - ty);
      /* does demand ever get BELOW the drawn ATC? a tangent never crosses */
      let crossings = 0, prev = null, worst = 0;
      pts.forEach(pt => {
        const dy = dem.y1.baseVal.value + dSlope * (pt[0] - dem.x1.baseVal.value);
        const diff = dy - pt[1];
        /* within a pixel and a half the curves are touching, and the sign of
           the difference is just rounding noise -- a touch is not a crossing */
        if (Math.abs(diff) < 1.5) return;
        const side = Math.sign(diff);
        if (prev !== null && side !== prev) { crossings++; worst = Math.max(worst, Math.abs(diff)); }
        prev = side;
      });
      return { dSlope, aSlope, gap, crossings, n: pts.length };
    });
    if (r.err) fail(r.err);
    else {
      if (r.n < 60) fail(`the ATC curve is only ${r.n} points -- too coarse to be a curve`);
      if (r.gap > 3) fail(`the drawn ATC passes ${r.gap.toFixed(1)}px from the marked point, so the curves do not touch`);
      if (Math.abs(r.aSlope - r.dSlope) > 0.09)
        fail(`at the touching point the drawn ATC slope is ${r.aSlope.toFixed(3)} against demand's `
           + `${r.dSlope.toFixed(3)} -- it crosses at an angle rather than lying flat against it`);
      if (r.crossings > 1)
        fail(`demand crosses the drawn ATC ${r.crossings} times; a tangent touches and parts`);
      okIfClean(`${r.n} sampled ATC points, touching within ${r.gap.toFixed(1)}px, slopes `
              + `${r.aSlope.toFixed(3)} against ${r.dSlope.toFixed(3)}, and no crossing`);
    }
  }

  /* ------------------------------------------------------------------ 9 */
  sect(9, 'ATC is a real U, sampled from the cost function');
  {
    const r = await page.evaluate(() => {
      const i = PROBLEMS.findIndex(p => p.id === 'M3');
      problemOrder = [i]; pIdx = 0; loadProblem();
      sIdx = 0; loadStep(); revealWith('minatc'); drawGraph();
      const atc = document.querySelector('#graph polyline.curve.atc');
      if (!atc) return { err: 'no ATC curve drawn' };
      const pts = atc.getAttribute('points').trim().split(/\s+/)
        .map(s2 => s2.split(',').map(Number));
      /* a U has exactly one turning point: y falls then rises (screen y inverts) */
      /* screen y grows downward, so the visual bottom of the U is the LARGEST y */
      const maxY = Math.max(...pts.map(pt => pt[1]));
      const flat = pts.filter(pt => maxY - pt[1] < 1);
      const loX = flat.reduce((a, pt) => a + pt[0], 0) / flat.length;
      const first = pts[0][1], last = pts[pts.length - 1][1];
      /* a U rises again at both ends: both ends sit visually ABOVE the bottom */
      const leftRise = maxY - first, rightRise = maxY - last;
      const marker = document.querySelector('#graph circle.marker.comp');
      return { loX, leftRise, rightRise, flatN: flat.length, n: pts.length,
               markX: marker ? marker.cx.baseVal.value : null };
    });
    if (r.err) fail(r.err);
    else {
      if (r.leftRise < 20)
        fail(`the drawn ATC only rises ${r.leftRise.toFixed(0)}px to the left of its bottom -- not a U`);
      if (r.rightRise < 4)
        fail(`the drawn ATC does not rise again to the right of its bottom -- not a U`);
      if (r.markX === null) fail('the least-ATC point is not marked');
      else if (Math.abs(r.loX - r.markX) > 6)
        fail(`the bottom of the drawn ATC is ${Math.abs(r.loX - r.markX).toFixed(0)}px from the `
           + `least-ATC marker`);
      okIfClean(`${r.n} sampled points rising ${r.leftRise.toFixed(0)}px left and `
              + `${r.rightRise.toFixed(0)}px right of a bottom that sits on the marker`);
    }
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
  console.log('\n' + (fails ? `MONOPOLISTIC COMPETITION CHECK FAILED: ${fails} problem(s)`
                            : 'MONOPOLISTIC COMPETITION CHECK PASSED'));
  process.exit(fails ? 1 : 0);
})();
