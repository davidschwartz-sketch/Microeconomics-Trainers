/* Guards for the Unit 4 regulation trainer. Everything is driven in a real
   browser, and every guard reads the page's OWN constants.
   Usage: node check_reg.js [file.html] */
const fs = require('fs');
const { chromium } = require('playwright');

const path = require('path');
const FILE = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'unit4-regulating-a-monopoly.html'));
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
    const page = await browser.newPage({ viewport: { width: 1240, height: 1200 } });
    page.on('pageerror', e => fail('page error: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') fail('console: ' + m.text()); });
    page.on('request', r => { if (!r.url().startsWith('file://')) fail('network: ' + r.url()); });
    await page.goto('file://' + FILE);
    await page.waitForTimeout(220);
    return page;
  };
  const page = await open();
  const P = await page.evaluate(() => PROBLEMS);
  const TRAPS = await page.evaluate(() => TRAPS);
  const MARKETS = await page.evaluate(() => MARKETS);
  const GEO = await page.evaluate(() => GEO);
  const ORDER = await page.evaluate(() => ORDER);
  const { M, PW, PH, GW, GH, FRAME } = await page.evaluate(
    () => ({ M, PW, PH, GW, GH, FRAME }));
  const X = q => M.l + (q / FRAME.xmax) * PW;
  const Y = v => M.t + PH - (v / FRAME.ymax) * PH;
  const near = (a, b, tol) => Math.abs(a - b) < (tol === undefined ? 0.6 : tol);

  /* drive one problem to the end of its chain, then run a probe */
  const runProblem = async (id, probe) => page.evaluate(([pid, src]) => {
    const i = PROBLEMS.findIndex(p => p.id === pid);
    init();
    problemOrder = [i, ...problemOrder.filter(x => x !== i)];
    pIdx = 0; loadProblem();
    const out = { start: eval('(' + src + ')')(), steps: [] };
    const n = currentProblem().steps.length;
    for (let s = 0; s < n; s++) {
      const st = currentStep();
      [...document.querySelectorAll('.choice-btn')].find(b => b.textContent === st.key).click();
      out.steps.push({ id: st.id, reveal: st.reveal, got: eval('(' + src + ')')() });
      if (s < n - 1) document.getElementById('nextBtn').click();
    }
    out.end = eval('(' + src + ')')();
    return out;
  }, [id, probe]);

  /* ------------------------------------------------------------------ 1 */
  sect(1, 'structure');
  if (P.length !== 9) fail(`${P.length} problems, expected 9`);
  const steps = P.reduce((s, p) => s + p.steps.length, 0);
  if (steps !== 35) fail(`${steps} steps, expected 35`);
  P.forEach(p => {
    if (p.steps.length < 3 || p.steps.length > 6) fail(`${p.id} has ${p.steps.length} steps`);
    if (!p.scenario || p.scenario.length < 120) fail(`${p.id}: no real scenario`);
    if (!p.setup || !/·/.test(p.setup)) fail(`${p.id}: no setup line`);
    if (!MARKETS[p.market]) fail(`${p.id}: names a market with no geometry`);
    if (!GEO[p.id]) fail(`${p.id}: has no diagram data`);
    p.steps.forEach(st => {
      const tag = `${p.id} ${st.id}`;
      if (st.wrong.length !== 3) fail(`${tag}: ${st.wrong.length} distractors`);
      const opts = [st.key, ...st.wrong.map(w => w.text)];
      if (new Set(opts).size !== 4) fail(`${tag}: a repeated option`);
      if (st.review === st.ap) fail(`${tag}: both modes ask identically`);
      if (!st.keyWhy || st.keyWhy.length < 110) fail(`${tag}: no real line for a right answer`);
      st.wrong.forEach(w => {
        if (!w.why || w.why.length < 70) fail(`${tag}: a thin explanation for "${w.text}"`);
        if (!TRAPS[w.trap]) fail(`${tag}: unknown trap ${w.trap}`);
        if (/^(incorrect|wrong|no)\b/i.test(w.why)) fail(`${tag}: an explanation that only says no`);
      });
    });
  });
  okIfClean(`9 problems, ${steps} steps, four distinct options each, both mode wordings, `
          + `every option explained`);

  /* ------------------------------------------------------------------ 2 */
  sect(2, 'every trap the module tallies is actually reachable');
  {
    const used = new Set();
    P.forEach(p => p.steps.forEach(st => st.wrong.forEach(w => used.add(w.trap))));
    Object.keys(TRAPS).forEach(k => {
      if (!used.has(k)) fail(`the trap "${k}" is never used by any option`);
    });
    used.forEach(k => { if (!TRAPS[k]) fail(`option trap "${k}" has no label`); });
    okIfClean(`${used.size} traps, each reachable and each named on screen`);
  }

  /* ------------------------------------------------------------------ 3 */
  sect(3, 'the deck is shuffled, and the key does not sit in one slot');
  {
    /* Two loads are not evidence. Only part of the deck shuffles, so two runs
       coincide often enough to fail a few percent of the time -- which is how
       this check started reporting a shuffle bug that was not there. Deal
       several and ask only that they are not ALL the same. */
    const deals = [await page.evaluate(() => problemOrder.slice())];
    for (let i = 0; i < 5; i++) {
      const pN = await open();
      deals.push(await pN.evaluate(() => problemOrder.slice()));
      await pN.close();
    }
    if (new Set(deals.map(d => d.join())).size < 2)
      fail(`${deals.length} loads all dealt the problems in the same order`);
    const first = deals[0], second = deals[1];
    const slots = await page.evaluate(() => {
      const seen = [0, 0, 0, 0];
      for (let i = 0; i < 400; i++) seen[shuffledIndices(4).indexOf(0)]++;
      return seen;
    });
    slots.forEach((n, i) => { if (n < 50) fail(`the key reached slot ${i + 1} only ${n}/400`); });
    const walk = await page.evaluate(() => {
      init();
      const where = [];
      for (let i = 0; i < 22; i++) {
        const st = currentStep();
        const shown = [...document.querySelectorAll('.choice-btn')].map(b => b.textContent);
        where.push(shown.indexOf(st.key));
        [...document.querySelectorAll('.choice-btn')].find(b => b.textContent === st.key).click();
        document.getElementById('nextBtn').click();
      }
      return where;
    });
    if (walk.some(x => x < 0)) fail('a rendered step did not show its own key');
    if (new Set(walk).size < 3)
      fail(`over 22 rendered steps the key fell in only ${new Set(walk).size} slot(s)`);
    okIfClean(`a fresh deal each load; the key reached all four slots over 400 shuffles and `
            + `${new Set(walk).size} over 22 rendered steps`);
  }

  /* ------------------------------------------------------------------ 4 */
  sect(4, 'Reshuffle reorders the options and nothing else');
  {
    const r = await page.evaluate(() => {
      init();
      const keyText = String(currentStep().key);
      const before = [...document.querySelectorAll('.choice-btn')].map(b => b.textContent);
      let moved = false, sameSet = true, keyStaysKey = true;
      for (let i = 0; i < 12; i++) {
        document.getElementById('reshuffleBtn').click();
        const after = [...document.querySelectorAll('.choice-btn')].map(b => b.textContent);
        if (after.join('|') !== before.join('|')) moved = true;
        if ([...after].sort().join('|') !== [...before].sort().join('|')) sameSet = false;
        if (String(currentStep().key) !== keyText) keyStaysKey = false;
      }
      [...document.querySelectorAll('.choice-btn')].find(b => b.textContent === keyText).click();
      return { moved, sameSet, keyStaysKey,
               verdict: document.getElementById('feedbackVerdict').textContent,
               lockedAfter: document.getElementById('reshuffleBtn').disabled };
    });
    if (!r.moved) fail('Reshuffle never changed the order');
    if (!r.sameSet) fail('Reshuffle changed WHICH options are offered');
    if (!r.keyStaysKey) fail('Reshuffle changed which answer is correct');
    if (!/correct/i.test(r.verdict)) fail(`after reshuffling, the key scored "${r.verdict}"`);
    if (!r.lockedAfter) fail('Reshuffle is still live after the step is answered');
    okIfClean('same four options, new order, same right answer, and it locks once answered');
  }

  /* ------------------------------------------------------------------ 5 */
  sect(5, 'Helpful Review gives one retry; AP Exam Difficulty does not');
  {
    const labels = await page.evaluate(() => [
      document.getElementById('lvl1Btn').textContent.trim(),
      document.getElementById('lvl2Btn').textContent.trim()]);
    if (labels[0] !== 'Helpful Review') fail(`the first mode reads "${labels[0]}"`);
    if (labels[1] !== 'AP Exam Difficulty')
      fail(`the second mode reads "${labels[1]}", expected "AP Exam Difficulty"`);
    if (/AP-style/.test(html)) fail('the quiz-card label is on a step-through trainer');

    const rev = await page.evaluate(() => {
      document.getElementById('lvl1Btn').click();
      init();
      const st = currentStep();
      const click = t => [...document.querySelectorAll('.choice-btn')]
        .find(b => b.textContent === t).click();
      click(st.wrong[0].text);
      const mid = { verdict: document.getElementById('feedbackVerdict').textContent,
                    live: [...document.querySelectorAll('.choice-btn')].filter(b => !b.disabled).length,
                    next: document.getElementById('nextBtn').disabled,
                    explainShown: document.getElementById('feedbackExplain').textContent
                      .includes(st.wrong[0].why.slice(0, 30)) };
      click(st.key);
      return { mid, after: { score: score.correct, total: score.total } };
    });
    if (rev.mid.live !== 3) fail(`after a wrong answer ${rev.mid.live} options stay live, expected 3`);
    if (!rev.mid.next) fail('Next unlocked before the retry was used');
    if (rev.mid.explainShown) fail('the full explanation was given away before the retry');
    if (!/one more try/i.test(rev.mid.verdict)) fail(`the retry prompt reads "${rev.mid.verdict}"`);
    if (rev.after.score !== 0 || rev.after.total !== 1)
      fail(`a right answer after a retry scored ${rev.after.score}/${rev.after.total}, expected 0/1`);

    const ap = await page.evaluate(() => {
      document.getElementById('lvl2Btn').click();
      const st = currentStep();
      [...document.querySelectorAll('.choice-btn')].find(b => b.textContent === st.wrong[0].text).click();
      return { locked: [...document.querySelectorAll('.choice-btn')].every(b => b.disabled),
               next: document.getElementById('nextBtn').disabled,
               why: document.getElementById('feedbackExplain').textContent,
               wantWhy: st.wrong[0].why,
               tag: document.getElementById('trapTag').textContent,
               strip: getComputedStyle(document.getElementById('identities')).display,
               prompt: document.getElementById('promptText').textContent, ap: st.ap };
    });
    if (!ap.locked) fail('AP mode left the options live after the first answer');
    if (ap.next) fail('AP mode did not unlock Next after the answer');
    if (ap.why !== ap.wantWhy) fail('AP mode showed the wrong explanation');
    if (!ap.tag) fail('no trap was named beside a wrong answer');
    if (ap.strip !== 'none') fail('AP mode leaves the benchmark strip on the page');
    if (ap.prompt !== ap.ap) fail('AP mode is not using the exam wording');
    okIfClean('"Helpful Review" / "AP Exam Difficulty", one retry then none, and exam wording');
  }

  /* ------------------------------------------------------------------ 6 */
  sect(6, 'switching modes restarts the module');
  {
    const r = await page.evaluate(() => {
      document.getElementById('lvl1Btn').click();
      init();
      for (let i = 0; i < 5; i++) {
        [...document.querySelectorAll('.choice-btn')]
          .find(b => b.textContent === currentStep().key).click();
        document.getElementById('nextBtn').click();
      }
      document.getElementById('lvl2Btn').click();
      return { score: score.correct, total: score.total,
               where: document.getElementById('problemCount').textContent,
               step: document.getElementById('stepCount').textContent,
               traps: Object.keys(trapCounts).length };
    });
    if (r.score !== 0 || r.total !== 0) fail('the score survived a mode change');
    if (!/Problem 1 of 9/.test(r.where)) fail(`after switching: "${r.where}"`);
    if (!/Step 1 of/.test(r.step)) fail(`after switching: "${r.step}"`);
    if (r.traps) fail('the trap tally survived a mode change');
    okIfClean('a clean restart: score zeroed, tally cleared, back to problem 1');
  }

  /* ------------------------------------------------------------------ 7 */
  sect(7, 'nothing is on the panel before the step that works it out');
  {
    const probe = `() => {
      const g = document.getElementById('graph');
      return { price: !!g.querySelector('line.priceline'), reg: !!g.querySelector('line.regline'),
               rect: !!g.querySelector('rect[class^="rect-"]'), cs: !!g.querySelector('polygon.cs'),
               dwl: !!g.querySelector('polygon.dwl'), band: !!g.querySelector('polygon.band'),
               roots: g.querySelectorAll('circle.marker.root').length,
               atc: !!g.querySelector('circle.marker.atc'),
               ceil: !!g.querySelector('line.ceilline'), kink: !!g.querySelector('polyline.effmr'),
               note: document.getElementById('graphNote').textContent,
               waiting: document.getElementById('graphNote').classList.contains('waiting') };
    }`;
    const WANT = { point: 'price', reg: 'reg', optimal: 'reg', profit: 'rect', cs: 'cs',
                   dwl: 'dwl', pick: 'band', atc: 'atc', ceiling: 'ceil', kink: 'kink' };
    for (const p of P) {
      const r = await runProblem(p.id, probe);
      ['price', 'reg', 'rect', 'cs', 'dwl', 'band', 'atc', 'ceil', 'kink'].forEach(k => {
        if (r.start[k]) fail(`${p.id}: ${k} is on the panel before any answer`);
      });
      if (r.start.roots) fail(`${p.id}: the P = ATC crossings are marked before any answer`);
      if (!r.start.waiting) fail(`${p.id}: the note is not in its waiting state before the answer`);
      r.steps.forEach(s => {
        if (!s.reveal) return;
        const k = WANT[s.reveal];
        if (k && !s.got[k])
          fail(`${p.id} ${s.id}: answered the step that reveals "${s.reveal}" and nothing appeared`);
        if (s.reveal === 'roots' && s.got.roots !== 2)
          fail(`${p.id} ${s.id}: ${s.got.roots} crossings marked, expected 2`);
        if (s.reveal === 'two' && !s.got.atc)
          fail(`${p.id} ${s.id}: the two ATC readings were not marked`);
      });
    }
    okIfClean('every panel opens empty of the shock, and every reveal puts its own piece on it');
  }

  /* ------------------------------------------------------------------ 8 */
  sect(8, 'what is drawn is what the figures say');
  {
    const probe = `() => {
      const g = document.getElementById('graph');
      const rect = g.querySelector('rect[class^="rect-"]');
      return {
        marks: [...g.querySelectorAll('circle.marker')].map(c => ({
          cls: c.getAttribute('class'), cx: +c.getAttribute('cx'), cy: +c.getAttribute('cy') })),
        rect: rect && { cls: rect.getAttribute('class'), x: +rect.getAttribute('x'),
                        y: +rect.getAttribute('y'), w: +rect.getAttribute('width'),
                        h: +rect.getAttribute('height') },
        dwlLabels: [...g.querySelectorAll('text.area-lab.dwl')].map(t => t.textContent),
        polys: [...g.querySelectorAll('polygon')].map(p => ({
          cls: p.getAttribute('class'),
          pts: p.getAttribute('points').trim().split(/\\s+/).map(s => s.split(',').map(Number)) })),
        eff: (() => { const e = g.querySelector('polyline.effmr');
                      return e && e.getAttribute('points').trim().split(/\\s+/)
                        .map(s => s.split(',').map(Number)); })() };
    }`;
    for (const p of P) {
      const g = GEO[p.id], mk = MARKETS[p.market];
      const r = (await runProblem(p.id, probe)).end;
      const reveals = new Set(p.steps.map(st => st.reveal).filter(Boolean));
      const dAt = q => mk.a - mk.b * q;
      const mcAt = q => mk.mcSlope !== undefined ? mk.mcSlope * q : mk.mc;

      /* every plain marker sits on the demand curve at its own quantity */
      r.marks.filter(m => /^marker( comp)?$/.test(m.cls)).forEach(m => {
        const q = (m.cx - M.l) / PW * FRAME.xmax;
        if (!near(m.cy, Y(dAt(q)), 1.0))
          fail(`${p.id}: a marked point at Q = ${q.toFixed(2)} is not on the demand curve`);
      });
      /* the profit rectangle, on the problems whose steps actually work one out */
      if (reveals.has('profit')) {
        if (!r.rect) fail(`${p.id}: a step works out the profit and no rectangle is drawn`);
        else if (g.profit === undefined || g.atcQ === undefined)
          fail(`${p.id}: a rectangle is drawn with no profit to measure it against`);
        else {
          const top = Math.max(g.p, g.atcQ), bot = Math.min(g.p, g.atcQ);
          if (!near(r.rect.x, X(0)) || !near(r.rect.w, X(g.q) - X(0)))
            fail(`${p.id}: the rectangle does not run from zero to Q`);
          if (!near(r.rect.y, Y(top)) || !near(r.rect.h, Y(bot) - Y(top)))
            fail(`${p.id}: the rectangle does not stand from the price to ATC`);
          const wantGreen = g.profit >= 0;
          if (wantGreen !== /rect-profit/.test(r.rect.cls))
            fail(`${p.id}: a ${wantGreen ? 'profit' : 'loss'} is drawn in the wrong colour`);
          const area = (r.rect.w / PW * FRAME.xmax) * (r.rect.h / PH * FRAME.ymax);
          if (Math.abs(area - Math.abs(g.profit)) > 0.05)
            fail(`${p.id}: the rectangle measures ${area.toFixed(2)}, the profit is ${g.profit}`);
        }
      } else if (r.rect) {
        fail(`${p.id}: a profit rectangle is drawn that no step works out`);
      }
      /* the two P = ATC crossings really are crossings */
      if (g.roots) {
        const roots = r.marks.filter(m => /root/.test(m.cls));
        if (roots.length < 2) fail(`${p.id}: ${roots.length} crossings marked, expected 2`);
        g.roots.forEach(q => {
          const atcQ = mk.mc + mk.fc / q;
          if (Math.abs(dAt(q) - atcQ) > 1e-9)
            fail(`${p.id}: Q = ${q} is not a point where demand meets ATC`);
          if (!roots.some(m => near(m.cx, X(q)) && near(m.cy, Y(dAt(q)), 1.0)))
            fail(`${p.id}: no crossing is marked at Q = ${q}`);
        });
      }
      /* every wedge a step reveals: on its three real corners, and measuring
         the figure that step gave */
      const wedges = r.polys.filter(x => /\bdwl\b/.test(x.cls) && !/hatch/.test(x.cls));
      const owed = (g.wedges || []).filter(w => reveals.has(w.key));
      if (wedges.length !== owed.length)
        fail(`${p.id}: ${wedges.length} wedges drawn, ${owed.length} worked out by the steps`);
      owed.forEach(w => {
        const corners = [[w.q, w.p], [w.qEff, w.pEff], [w.q, mcAt(w.q)]];
        const mine = wedges.find(poly => corners.every(([wq, wv]) =>
          poly.pts.some(([px, py]) => near(px, X(wq)) && near(py, Y(wv), 1.0))));
        if (!mine) { fail(`${p.id}: no wedge sits on the corners of the ${w.dwl} triangle`); return; }
        const a = mine.pts.map(([px, py]) =>
          [(px - M.l) / PW * FRAME.xmax, (M.t + PH - py) / PH * FRAME.ymax]);
        const area = Math.abs(a.reduce((s, [x1, y1], i) => {
          const [x2, y2] = a[(i + 1) % a.length];
          return s + x1 * y2 - x2 * y1; }, 0)) / 2;
        if (Math.abs(area - w.dwl) > 0.05)
          fail(`${p.id}: a wedge measures ${area.toFixed(2)}, the step said ${w.dwl}`);
      });
      /* and the figure PRINTED on each wedge is that wedge's own figure */
      {
        const want = owed.map(w => 'DWL $' + (Number.isInteger(w.dwl) ? w.dwl : w.dwl.toFixed(2)));
        const got = r.dwlLabels.slice().sort();
        if (got.join('|') !== want.slice().sort().join('|'))
          fail(`${p.id}: the wedges are labelled [${got}], the steps worked out [${want}]`);
      }
      /* the kinked effective MR: flat at the cap out to Q, then a drop */
      if (g.ceil !== undefined) {
        if (!r.eff) fail(`${p.id}: no effective-MR polyline was drawn`);
        else {
          if (!near(r.eff[0][1], Y(g.ceil), 1.0) || !near(r.eff[1][1], Y(g.ceil), 1.0))
            fail(`${p.id}: the effective MR is not flat at the cap`);
          if (!near(r.eff[1][0], X(g.q)))
            fail(`${p.id}: the kink is not at the quantity the firm sells`);
          if (!(r.eff[2][1] > r.eff[1][1] + 6))
            fail(`${p.id}: the effective MR does not visibly drop at the kink`);
        }
      }
    }
    okIfClean('every marked point on its own demand curve, every profit rectangle equal to the '
            + 'profit, both P = ATC crossings real, the wedge on its corners, and the kink at Q');
  }

  /* ------------------------------------------------------------------ 9 */
  sect(9, 'the order shuffles only where shuffling is safe');
  {
    const r = await page.evaluate(() => {
      const runs = [];
      for (let i = 0; i < 16; i++) {
        init();
        if (new Set(problemOrder).size !== PROBLEMS.length) return { err: 'a problem was dropped' };
        runs.push(problemOrder.map(i2 => PROBLEMS[i2].id));
      }
      return { runs, order: ORDER };
    });
    if (r.err) fail(r.err);
    else {
      /* The unregulated result is worked out before any regulation is
         introduced, and the no-fixed-cost firm (R6) comes before the one
         carrying a fixed cost (R1). Everything after that may shuffle, except
         R4, which weighs up the three outcomes before it. */
      const pos = run => Object.fromEntries(run.map((id, i) => [id, i]));
      r.runs.forEach(run => {
        const at = pos(run);
        if (run[0] !== 'R6') fail(`a run opened with ${run[0]}, not the unregulated no-fixed-cost firm`);
        if (run[1] !== 'R1') fail(`${run[1]} came second; the fixed-cost unregulated firm must`);
        ['R2', 'R3', 'R5'].forEach(id => {
          if (!(at.R1 < at[id])) fail(`${id} came before R1, the benchmark it is measured against`);
        });
        ['R1', 'R2', 'R3'].forEach(id => {
          if (!(at[id] < at.R4)) fail(`${id} came after R4, which weighs it up`);
        });
        ['R7', 'R8', 'R9'].forEach(id => {
          if (!(at.R6 < at[id])) fail(`${id} came before R6, which introduces its firm`);
        });
      });
      const mid = new Set(r.runs.map(run => run[2]));
      const lasts = new Set(r.runs.map(run => run[run.length - 1]));
      if (mid.size < 2) fail(`over 16 deals the shuffling block always opened with the same problem`);
      if (lasts.size < 2) fail(`over 16 deals only ${lasts.size} problems closed a run`);
      [...mid].forEach(id => {
        if (!['R2', 'R3', 'R5'].includes(id)) fail(`${id} opened the shuffling block and should not`);
      });
      okIfClean(`R6 then R1 every time, then ${mid.size} different problems opening the `
              + `shuffling block and ${lasts.size} closing a run, with R4 always after the three `
              + `it compares`);
    }
  }

  /* ----------------------------------------------------------------- 10 */
  sect(10, 'the tally counts what was actually clicked');
  {
    const r = await page.evaluate(() => {
      document.getElementById('lvl2Btn').click();
      init();
      const mine = {};
      let guard = 0;
      while (!document.getElementById('resultsPanel').classList.contains('show')) {
        if (++guard > 200) return { err: 'never finished' };
        const st = currentStep();
        const wrong = guard % 3 === 0;
        const pick = wrong ? st.wrong[guard % 2] : null;
        if (wrong) mine[pick.trap] = (mine[pick.trap] || 0) + 1;
        [...document.querySelectorAll('.choice-btn')]
          .find(b => b.textContent === (wrong ? pick.text : st.key)).click();
        document.getElementById('nextBtn').click();
      }
      return { mine, counted: JSON.parse(JSON.stringify(trapCounts)),
               slip: document.getElementById('slipLine').textContent,
               rows: [...document.querySelectorAll('#trapBody tr')]
                 .map(tr => [...tr.children].map(td => td.textContent)) };
    });
    if (r.err) fail(r.err);
    else {
      Object.keys(r.mine).forEach(k => {
        if (r.counted[k] !== r.mine[k])
          fail(`trap ${k}: counted ${r.counted[k]}, actually clicked ${r.mine[k]}`);
      });
      Object.keys(r.counted).forEach(k => { if (!r.mine[k]) fail(`trap ${k} counted but never clicked`); });
      const top = Object.entries(r.mine).sort((a, b) => b[1] - a[1])[0];
      if (top && !r.slip.includes(String(top[1])))
        fail(`"Most common slip" says "${r.slip}", top trap was ${top[0]} x${top[1]}`);
      const rowSum = r.rows.reduce((s, x) => s + Number(x[1]), 0);
      const clicked = Object.values(r.mine).reduce((s, x) => s + x, 0);
      if (rowSum !== clicked) fail(`the breakdown adds to ${rowSum}, ${clicked} wrong answers were given`);
      okIfClean(`${clicked} deliberate wrong answers, every one counted under its own trap`);
    }
  }

  /* ----------------------------------------------------------------- 11 */
  sect(11, 'the bands and the two required lines');
  {
    const bands = await page.evaluate(() =>
      [100, 90, 89, 75, 74, 55, 54, 0].map(x => [x, (BANDS.find(b => x >= b.min) || {}).label]));
    const want = { 100: 'Exam-ready', 90: 'Exam-ready', 89: 'Solid', 75: 'Solid',
                   74: 'Developing', 55: 'Developing', 54: 'Not yet', 0: 'Not yet' };
    bands.forEach(([x, label]) => {
      if (label !== want[x]) fail(`${x}% bands as "${label}", expected "${want[x]}"`);
    });
    const caveat = await page.evaluate(() => document.querySelector('.results-caveat').innerText);
    if (!/this is practice feedback, not an ap score prediction/i.test(caveat))
      fail('the practice-feedback line is missing');
    if (!/AP.{0,3} is a trademark registered by the College Board/i.test(caveat))
      fail('the College Board trademark line is missing');
    if (!/not affiliated with and does not endorse this product/i.test(caveat))
      fail('the trademark line is incomplete');
    okIfClean('90 / 75 / 55 fall the right way, and both required lines are on the results screen');
  }

  /* ----------------------------------------------------------------- 12 */
  sect(12, 'nothing on screen gives the step away');
  {
    const bad = await page.evaluate(() => {
      const out = [];
      for (let p = 0; p < PROBLEMS.length; p++) {
        init();
        problemOrder = [p, ...problemOrder.filter(i => i !== p)];
        pIdx = 0; loadProblem();
        const prob = currentProblem();
        for (let s = 0; s < prob.steps.length; s++) {
          const st = currentStep();
          const visible = document.getElementById('quizPanel').innerText + ' '
                        + document.getElementById('graphNote').innerText;
          const inBox = document.getElementById('feedbackExplain').textContent + ' '
                      + document.getElementById('feedbackVerdict').textContent + ' '
                      + document.getElementById('trapTag').textContent;
          if (inBox.trim()) out.push(`${prob.id} ${st.id}: the feedback box already holds text`);
          if (visible.includes(st.keyWhy.slice(0, 40)))
            out.push(`${prob.id} ${st.id}: the right-answer line is on screen early`);
          st.wrong.forEach(w => {
            if (visible.includes(w.why.slice(0, 40)))
              out.push(`${prob.id} ${st.id}: a distractor's explanation is on screen early`);
          });
          if (document.getElementById('feedback').classList.contains('show'))
            out.push(`${prob.id} ${st.id}: the feedback box is open before an answer`);
          [...document.querySelectorAll('.choice-btn')].find(b => b.textContent === st.key).click();
          if (s < prob.steps.length - 1) document.getElementById('nextBtn').click();
        }
      }
      return out;
    });
    bad.forEach(fail);
    okIfClean(`no explanation and no verdict on screen before the answer, across all ${steps} steps`);
  }

  /* ----------------------------------------------------------------- 13 */
  sect(13, 'self-contained, keyboard-reachable, and the series palette');
  {
    const probe = html.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, '');
    for (const [rx, why] of [[/<link[^>]+href=["']https?:/i, 'external stylesheet'],
                             [/<script[^>]+src=/i, 'external script'], [/@font-face/i, 'web font'],
                             [/https?:\/\//i, 'absolute URL'],
                             [/localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest/i,
                              'storage or network']])
      if (rx.test(probe)) fail(`contains a(n) ${why}`);
    const TOKENS = { bg: '#FBF6EE', surface: '#FFFFFF', 'surface-alt': '#F4EBDA',
                     border: '#E7DCC6', ink: '#2B2118', 'ink-soft': '#6B5D4C',
                     accent: '#D9A441', teal: '#2F6F62', orange: '#C1542C', indigo: '#4A5FB0',
                     correct: '#2F7D4F', 'correct-soft': '#E5F2E9',
                     incorrect: '#C23B3B', 'incorrect-soft': '#FBEAEA' };
    for (const [name, hex] of Object.entries(TOKENS)) {
      if (!new RegExp('--' + name + ':\\s*' + hex + ';', 'i').test(html))
        fail(`the --${name} token is not declared as ${hex}`);
    }
    const kb = await page.evaluate(() => {
      init();
      const opts = [...document.querySelectorAll('.choice-btn')];
      return { allButtons: opts.every(b => b.tagName === 'BUTTON'),
               typed: opts.every(b => b.getAttribute('type') === 'button'),
               focusable: opts.every(b => b.tabIndex >= 0) };
    });
    if (!kb.allButtons) fail('an option is not a real button');
    if (!kb.typed) fail('an option button has no type');
    if (!kb.focusable) fail('an option cannot be reached by tabbing');
    okIfClean('one file, no network, no storage, real buttons, and the series palette');
  }

  /* ----------------------------------------------------------------- 14 */
  sect(14, 'the AP wording asks only what four options can answer');
  {
    const bad = [];
    P.forEach(p => p.steps.forEach(st => {
      for (const rx of [/(?:^|\. )Show your work\.?$/, /(?:^|\. )Draw\b/, /(?:^|\. )Shade\b/,
                        /(?:^|\. )Label\b/, /(?:^|\. )Sketch\b/])
        if (rx.test(st.ap)) bad.push(`${p.id} ${st.id}: "${st.ap}"`);
      if (/,\s*Make sure/.test(st.ap)) bad.push(`${p.id} ${st.id}: a comma splice`);
      st.ap.split('. ').forEach(x => {
        if (x && /^[a-z]/.test(x)) bad.push(`${p.id} ${st.id}: a sentence starting lowercase`);
      });
    }));
    bad.forEach(fail);
    okIfClean('no step asks a multiple-choice answer to draw, shade, label or show work');
  }

  /* ----------------------------------------------------------------- 15 */
  sect(15, 'nothing escapes the panel');
  {
    const probe = `() => {
      const g = document.getElementById('graph');
      return { curves: [...g.querySelectorAll('.curve')].map(e => ({
                 cls: e.getAttribute('class'), clipped: !!e.getAttribute('clip-path') })),
               texts: [...g.querySelectorAll('text')].filter(t => !t.getAttribute('transform'))
                 .map(t => { const b = t.getBBox(); return { text: t.textContent,
                   left: b.x, right: b.x + b.width, top: b.y, bottom: b.y + b.height }; }) };
    }`;
    for (const p of P) {
      const r = (await runProblem(p.id, probe)).end;
      r.curves.forEach(c => {
        if (!c.clipped) fail(`${p.id}: the ${c.cls} curve is not clipped to the plot box`);
      });
      r.texts.forEach(t => {
        if (t.left < -2 || t.right > GW + 2)
          fail(`${p.id}: "${t.text}" runs off the side `
             + `(${t.left.toFixed(0)}..${t.right.toFixed(0)} of 0..${GW})`);
        if (t.top < -2 || t.bottom > GH + 2)
          fail(`${p.id}: "${t.text}" runs off the top or bottom`);
      });
      /* the same figure printed twice is a drawing fault even when the two
         copies do not overlap: one of them came from a block that should not
         have run at all */
      const names = r.texts.map(t => t.text);
      const twice = names.filter((x, i) => names.indexOf(x) !== i);
      if (twice.length) fail(`${p.id}: printed twice on one panel — ${[...new Set(twice)]}`);
      for (let i = 0; i < r.texts.length; i++)
        for (let j = i + 1; j < r.texts.length; j++) {
          const a = r.texts[i], b = r.texts[j];
          if (!(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top))
            fail(`${p.id}: "${a.text}" and "${b.text}" are painted on top of each other`);
        }
    }
    okIfClean('every curve clipped to the plot box, and no label off the edge or overlapping');
  }

  /* ----------------------------------------------------------------- 16 */
  sect(16, 'a staged reveal shows one piece per step, not the whole list');
  {
    /* Section 7 watches single-value reveals and passed happily while a step
       that revealed a LIST -- two ATC readings, a subsidy and a tax -- drew
       every element of it at once, handing the student the next step's answer.
       This counts what is actually on the panel after each step and holds it
       to the stage that step declares. */
    const page16 = await open();
    const r = await page16.evaluate(() => {
      const out = [];
      PROBLEMS.forEach((pr, idx) => {
        const g = GEO[pr.id];
        const listKey = ['twoQ', 'shifts', 'points'].find(k => Array.isArray(g && g[k]) && g[k].length > 1);
        if (!listKey) return;
        const base = listKey === 'twoQ' ? 'two' : listKey === 'shifts' ? 'shift' : 'compare';
        problemOrder = [idx]; cur = 0; revealed = {};
        (pr.given || []).forEach(k => revealed[k] = true);
        pr.steps.forEach(st => {
          if (st.reveal) revealed[st.reveal] = true;
          drawGraph();
          const drawn = listKey === 'twoQ'
            ? document.querySelectorAll('svg .marker.atc').length
            : listKey === 'shifts'
            ? document.querySelectorAll('svg line.curve.mc[stroke-dasharray]').length
            : document.querySelectorAll('svg line.regline').length;
          const m = /^(.+):(\d+)$/.exec(st.reveal || '');
          const want = m && m[1] === base ? +m[2]
                     : st.reveal === base ? g[listKey].length : null;
          out.push({ id: pr.id, step: st.id, reveal: st.reveal, drawn, want,
                     total: g[listKey].length, base });
        });
      });
      return out;
    });
    if (!r.length) fail('no problem has a list-valued reveal, so this guard tested nothing');
    let staged = 0;
    r.forEach(row => {
      if (row.want === null) return;                 /* a step that reveals something else */
      staged++;
      if (row.drawn !== row.want)
        fail(`${row.id} ${row.step} reveals ${row.reveal} but ${row.drawn} of ${row.total} `
           + `pieces are on the panel, not ${row.want}`);
      if (row.want < row.total && row.drawn === row.total)
        fail(`${row.id} ${row.step} shows the whole list, giving away a later step`);
    });
    if (!staged) fail('every list reveal is unstaged, so nothing here was checked');
    okIfClean(`${staged} staged reveal(s) across ${new Set(r.map(x => x.id)).size} problems, `
            + `each showing exactly the pieces its own step has earned`);
    await page16.close();
  }

  /* ----------------------------------------------------------------- 17 */
  sect(17, 'going back shows the step but cannot move the score');
  {
    /* The back button exists so a student can see where they went wrong. It
       must not be a way to earn the mark a second time, so this answers a step
       wrong, steps forward, comes back, and then tries every way there is to
       re-answer it -- including re-enabling the buttons and calling the
       handler directly. The score has to sit still through all of it. */
    for (const modeName of ['Helpful Review', 'AP Exam Difficulty']) {
      const pg = await open();
      await pg.evaluate(m => {
        const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === m);
        if (b) b.click();
      }, modeName);
      await pg.waitForTimeout(160);
      const badge = () => pg.evaluate(() => document.getElementById('scoreBadge').textContent.trim());
      const wrong = () => pg.evaluate(() => {
        const bs = [...document.querySelectorAll('#optionsWrap button')].filter(b => !b.disabled);
        const w = bs.find(b => b.textContent.trim() !== currentStep().key);
        if (w) w.click();
      });
      await wrong(); await pg.waitForTimeout(90);
      await wrong(); await pg.waitForTimeout(140);
      const settled = await badge();
      await pg.click('#nextBtn'); await pg.waitForTimeout(160);
      await pg.click('#backBtn'); await pg.waitForTimeout(160);
      const back = await pg.evaluate(() => ({
        score: document.getElementById('scoreBadge').textContent.trim(),
        locked: [...document.querySelectorAll('#optionsWrap button')].every(b => b.disabled),
        note: document.getElementById('revisitNote').textContent.trim(),
        shown: document.getElementById('feedback').classList.contains('show'),
      }));
      if (!back.locked) fail(`${modeName}: a revisited step left its options clickable`);
      if (!back.shown) fail(`${modeName}: a revisited step does not show what was answered`);
      if (!back.note) fail(`${modeName}: nothing on screen says the step is already settled`);
      if (back.score !== settled) fail(`${modeName}: the score moved just by going back`);
      await pg.evaluate(() => {
        document.querySelectorAll('#optionsWrap button').forEach(b => { b.disabled = false; b.click(); });
        handleAnswer(0, document.querySelector('#optionsWrap button'));
      });
      await pg.waitForTimeout(160);
      const after = await badge();
      if (after !== settled)
        fail(`${modeName}: forcing the right answer on a revisited step moved the score `
           + `from ${settled} to ${after}`);
      await pg.close();
    }
    const fresh = await open();   /* `page` has been driven for 16 sections by now */
    const first = await fresh.evaluate(() => document.getElementById('backBtn').disabled);
    if (!first) fail('Back is live on the very first step, where there is nowhere to go');
    await fresh.close();
    okIfClean('a revisited step is locked and labelled, and the score holds in both modes '
            + 'even when the answer is forced');
  }

  await page.close();
  await browser.close();
  console.log('\n' + (fails ? `REGULATION CHECK FAILED: ${fails} problem(s)` : 'REGULATION CHECK PASSED'));
  process.exit(fails ? 1 : 0);
})();
