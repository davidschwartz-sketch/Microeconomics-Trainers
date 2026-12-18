/* Guards for the Unit 4 welfare trainer. Everything is driven in a real
   browser; nothing is asserted by reading the source alone, and every guard
   reads the page's OWN constants rather than keeping a second copy of them.

   Usage: node check_welf.js [file.html] */
const fs = require('fs');
const { chromium } = require('playwright');

const path = require('path');
const FILE = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'unit4-monopoly-welfare.html'));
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
    const page = await browser.newPage({ viewport: { width: 1240, height: 1180 } });
    page.on('pageerror', e => fail('page error: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') fail('console: ' + m.text()); });
    page.on('request', r => { if (!r.url().startsWith('file://')) fail('network: ' + r.url()); });
    await page.goto('file://' + FILE);
    await page.waitForTimeout(200);
    return page;
  };
  const page = await open();
  const P = await page.evaluate(() => PROBLEMS);
  const TRAPS = await page.evaluate(() => TRAPS);
  const MARKETS = await page.evaluate(() => MARKETS);
  const EXTRA = await page.evaluate(() => EXTRA);
  const PINNED = await page.evaluate(() => PINNED_TAIL);
  const { M, PW, PH, GW, GH } = await page.evaluate(() => ({ M, PW, PH, GW, GH }));

  /* drive one problem to the end of its chain and hand back the finished SVG */
  const runProblem = `(i) => {
    init();
    problemOrder = [i, ...problemOrder.filter(x => x !== i)];
    pIdx = 0; loadProblem();
    const steps = currentProblem().steps;
    for (let s = 0; s < steps.length; s++) {
      const st = currentStep();
      [...document.querySelectorAll('.choice-btn')].find(b => b.textContent === st.key).click();
      if (s < steps.length - 1) document.getElementById('nextBtn').click();
    }
    return currentProblem().id;
  }`;

  /* ------------------------------------------------------------------ 1 */
  sect(1, 'structure');
  if (P.length !== 8) fail(`${P.length} problems, expected 8`);
  const steps = P.reduce((s, p) => s + p.steps.length, 0);
  if (steps !== 33) fail(`${steps} steps, expected 33`);
  P.forEach(p => {
    if (p.steps.length < 3 || p.steps.length > 5) fail(`${p.id} has ${p.steps.length} steps`);
    if (!p.scenario || p.scenario.length < 80) fail(`${p.id}: no real scenario`);
    if (!p.setup || !/[=·]/.test(p.setup)) fail(`${p.id}: no setup line`);
    if (!MARKETS[p.market]) fail(`${p.id}: names a market with no geometry`);
    p.steps.forEach(st => {
      const tag = `${p.id} ${st.id}`;
      if (st.wrong.length !== 3) fail(`${tag}: ${st.wrong.length} distractors`);
      const opts = [st.key, ...st.wrong.map(w => w.text)];
      if (new Set(opts).size !== 4) fail(`${tag}: a repeated option`);
      if (!st.review || !st.ap) fail(`${tag}: a mode is missing its wording`);
      if (st.review === st.ap) fail(`${tag}: both modes ask identically`);
      if (!st.keyWhy || st.keyWhy.length < 80) fail(`${tag}: no real line for a right answer`);
      st.wrong.forEach(w => {
        if (!w.why || w.why.length < 60) fail(`${tag}: a thin explanation for "${w.text}"`);
        if (!TRAPS[w.trap]) fail(`${tag}: unknown trap ${w.trap}`);
        if (/^(incorrect|wrong|no)\b/i.test(w.why)) fail(`${tag}: an explanation that only says no`);
      });
    });
  });
  okIfClean(`8 problems, ${steps} steps, four distinct options each, both mode wordings, `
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
    if (first.join() === [...Array(P.length).keys()].join()) fail('the deck opened unshuffled');
    const slots = await page.evaluate(() => {
      const seen = [0, 0, 0, 0];
      for (let i = 0; i < 400; i++) seen[shuffledIndices(4).indexOf(0)]++;
      return seen;
    });
    slots.forEach((n, i) => { if (n < 50) fail(`the key reached slot ${i + 1} only ${n}/400`); });
    const walk = await page.evaluate(() => {
      init();
      const where = [];
      for (let i = 0; i < 24; i++) {
        const st = currentStep();
        const shown = [...document.querySelectorAll('.choice-btn')].map(b => b.textContent);
        where.push(shown.indexOf(st.key));
        shown.length && [...document.querySelectorAll('.choice-btn')]
          .find(b => b.textContent === st.key).click();
        document.getElementById('nextBtn').click();
      }
      return where;
    });
    if (walk.some(x => x < 0)) fail('a rendered step did not show its own key');
    if (new Set(walk).size < 3)
      fail(`over 24 rendered steps the key fell in only ${new Set(walk).size} slot(s)`);
    okIfClean(`a fresh deal each load; the key reached all four slots over 400 shuffles and `
            + `${new Set(walk).size} over 24 rendered steps`);
  }

  /* ------------------------------------------------------------------ 4 */
  sect(4, 'Reshuffle reorders the options and nothing else');
  {
    const r = await page.evaluate(() => {
      init();
      const st = currentStep();
      /* by VALUE: the step object is the same reference the page holds, so a
         mutation that swapped st.key would slip past a reference comparison */
      const keyText = String(st.key);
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
               disabledAfter: document.getElementById('reshuffleBtn').disabled };
    });
    if (!r.moved) fail('Reshuffle never changed the order');
    if (!r.sameSet) fail('Reshuffle changed WHICH options are offered');
    if (!r.keyStaysKey) fail('Reshuffle changed which answer is correct');
    if (!/correct/i.test(r.verdict)) fail(`after reshuffling, the key scored "${r.verdict}"`);
    if (!r.disabledAfter) fail('Reshuffle is still live after the step is answered');
    okIfClean('same four options, new order, same right answer, and it locks once answered');
  }

  /* ------------------------------------------------------------------ 5 */
  sect(5, 'Helpful Review gives one retry; AP Exam Difficulty does not');
  {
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
    if (ap.strip !== 'none') fail('AP mode leaves the surplus reminder on the page');
    if (ap.prompt !== ap.ap) fail('AP mode is not using the exam wording');
    okIfClean('Review: one retry, no explanation until it is spent, no point for the second try. '
            + 'AP: locked on the first answer, no reminder strip, exam wording');
  }

  /* ------------------------------------------------------------------ 6 */
  sect(6, 'switching modes restarts the module');
  {
    const r = await page.evaluate(() => {
      document.getElementById('lvl1Btn').click();
      init();
      for (let i = 0; i < 5; i++) {
        const st = currentStep();
        [...document.querySelectorAll('.choice-btn')].find(b => b.textContent === st.key).click();
        document.getElementById('nextBtn').click();
      }
      document.getElementById('lvl2Btn').click();
      return { score: score.correct, total: score.total,
               where: document.getElementById('problemCount').textContent,
               step: document.getElementById('stepCount').textContent,
               traps: Object.keys(trapCounts).length };
    });
    if (r.score !== 0 || r.total !== 0) fail('the score survived a mode change');
    if (!/Problem 1 of 8/.test(r.where)) fail(`after switching: "${r.where}"`);
    if (!/Step 1 of/.test(r.step)) fail(`after switching: "${r.step}"`);
    if (r.traps) fail('the trap tally survived a mode change');
    okIfClean('a clean restart: score zeroed, tally cleared, back to problem 1');
  }

  /* ------------------------------------------------------------------ 7 */
  sect(7, 'no region is shaded before the step that works it out');
  {
    const r = await page.evaluate(`(() => {
      document.getElementById('lvl1Btn').click();
      const out = [];
      const shaded = () => {
        const svg = document.getElementById('graph');
        return { cs: !!svg.querySelector('polygon.cs'), ps: !!svg.querySelector('polygon.ps'),
                 dwl: !!svg.querySelector('polygon.dwl'), fc: !!svg.querySelector('polygon.fcband'),
                 lost: !!svg.querySelector('polygon.lost'),
                 point: !!svg.querySelector('line.priceline'),
                 qc: !!svg.querySelector('line.compline'),
                 unit: !!svg.querySelector('line.unitline') };
      };
      for (let i = 0; i < PROBLEMS.length; i++) {
        init();
        problemOrder = [i, ...problemOrder.filter(x => x !== i)];
        pIdx = 0; loadProblem();
        const p = currentProblem();
        out.push({ id: p.id, given: p.given.slice(), when: 'start', seen: shaded() });
        for (let s = 0; s < p.steps.length; s++) {
          const st = currentStep();
          [...document.querySelectorAll('.choice-btn')].find(b => b.textContent === st.key).click();
          out.push({ id: p.id, given: p.given.slice(), when: st.reveal || 'none',
                     after: st.id, seen: shaded() });
          if (s < p.steps.length - 1) document.getElementById('nextBtn').click();
        }
      }
      return out;
    })()`);
    /* at the start, only what the problem declares GIVEN may be on the panel */
    r.filter(x => x.when === 'start').forEach(x => {
      const allowed = new Set(x.given);
      ['cs', 'ps', 'dwl', 'fc', 'lost', 'unit'].forEach(k => {
        if (x.seen[k]) fail(`${x.id}: ${k} is on the panel before any answer`);
      });
      ['point', 'qc'].forEach(k => {
        if (x.seen[k] && !allowed.has(k)) fail(`${x.id}: ${k} is drawn but is not given`);
        if (!x.seen[k] && allowed.has(k)) fail(`${x.id}: ${k} is declared given but never drawn`);
      });
    });
    /* and each region must be there once its own step has been answered */
    const WANT = { cs: 'cs', ps: 'ps', dwl: 'dwl', profit: 'fc', compare: 'lost', unit: 'unit',
                   point: 'point', qc: 'qc' };
    r.filter(x => WANT[x.when]).forEach(x => {
      if (!x.seen[WANT[x.when]])
        fail(`${x.id} ${x.after}: answered the step that reveals "${x.when}" and nothing appeared`);
    });
    r.filter(x => x.when === 'split').forEach(x => {
      if (!x.seen.ps || !x.seen.dwl)
        fail(`${x.id} ${x.after}: the split step shows ${x.seen.ps ? '' : 'no PS'}${x.seen.dwl ? '' : ' no DWL'}`);
    });
    okIfClean('nothing shaded before its own step; every reveal puts its region on the panel');
  }

  /* ------------------------------------------------------------------ 8 */
  sect(8, 'each shaded region really is the area the student was told');
  {
    const r = await page.evaluate(`(() => {
      const out = [];
      ${runProblem.replace('(i) =>', 'const run = (i) =>')};
      for (let i = 0; i < PROBLEMS.length; i++) {
        const id = run(i);
        const p = PROBLEMS.find(x => x.id === id);
        const g = MARKETS[p.market];
        const svg = document.getElementById('graph');
        const read = sel => {
          const el = svg.querySelector(sel);
          if (!el) return null;
          return el.getAttribute('points').trim().split(/\\s+/).map(pt => {
            const [px, py] = pt.split(',').map(Number);
            return [ (px - M.l) / PW * g.xmax, (M.t + PH - py) / PH * g.ymax ];
          });
        };
        out.push({ id, g, extra: EXTRA[id] || {},
                   cs: read('polygon.cs'), ps: read('polygon.ps'),
                   dwl: read('polygon.dwl'), fc: read('polygon.fcband'),
                   lost: read('polygon.lost') });
      }
      return out;
    })()`);
    const area = pts => Math.abs(pts.reduce((s, [x1, y1], i) => {
      const [x2, y2] = pts[(i + 1) % pts.length];
      return s + x1 * y2 - x2 * y1;
    }, 0)) / 2;
    const near = (a, b) => Math.abs(a - b) < 0.05;
    r.forEach(x => {
      const g = x.g;
      /* a problem shades only what its own steps work out, so what counts as
         "missing" is read from the bank, never assumed */
      const prob = P.find(q => q.id === x.id);
      const revs = new Set(prob.steps.map(st => st.reveal).filter(Boolean));
      if (revs.has('split')) { revs.add('ps'); revs.add('dwl'); }
      const check = (name, pts, want, expected) => {
        if (!pts) {
          if (expected) fail(`${x.id}: a step works out ${name} and no region is drawn for it`);
          return;
        }
        if (!expected) { fail(`${x.id}: a ${name} region is shaded that no step works out`); return; }
        const got = area(pts);
        if (!near(got, want))
          fail(`${x.id}: the ${name} region measures ${got.toFixed(2)} on the panel, but the `
             + `student was told ${want}`);
      };
      check('consumer surplus', x.cs, g.cs, revs.has('cs'));
      check('producer surplus', x.ps, g.ps, revs.has('ps'));
      check('deadweight loss', x.dwl, g.dwl, revs.has('dwl'));
      check('fixed-cost band', x.fc, x.extra.fc, revs.has('profit'));
      check('the surplus buyers lost', x.lost, g.csComp - g.cs, revs.has('compare'));
      /* the outline has to CONTAIN the two pieces it splits into, or the problem's
         whole argument is not what the picture shows */
      if (x.lost && x.ps && x.dwl && !near(area(x.lost), area(x.ps) + area(x.dwl)))
        fail(`${x.id}: the outlined loss does not equal the transfer plus the wedge`);
      /* and the three do not overlap: CS above the price, PS below it, DWL out
         past the monopoly quantity */
      const EPS = 1e-6;
      if (x.cs && x.cs.some(([q, pr]) => q > g.qm + EPS || pr < g.pm - EPS))
        fail(`${x.id}: the consumer-surplus region strays below the price or past Q`);
      if (x.ps && x.ps.some(([q, pr]) => q > g.qm + EPS || pr > g.pm + EPS))
        fail(`${x.id}: the producer-surplus region strays above the price or past Q`);
      if (x.dwl && x.dwl.some(([q]) => q < g.qm - EPS))
        fail(`${x.id}: the deadweight-loss wedge reaches back inside the monopoly quantity`);
      /* the wedge's own corners: demand at Qm on top, MC at Qm beneath, apex
         where demand meets MC */
      if (x.dwl) {
        const mcAt = q => g.mcSlope !== undefined ? g.mcSlope * q : g.mc;
        const want = [[g.qm, g.pm], [g.qc, g.pc], [g.qm, mcAt(g.qm)]];
        want.forEach(([wq, wp]) => {
          if (!x.dwl.some(([q, pr]) => Math.abs(q - wq) < 1e-6 && Math.abs(pr - wp) < 1e-6))
            fail(`${x.id}: the wedge has no corner at (${wq}, $${wp})`);
        });
      }
      /* the rising-MC market must NOT come out at the flat-MC rectangle */
      if (g.mcSlope !== undefined && x.ps) {
        const flatRule = (g.pm - g.mcSlope * g.qm) * g.qm;
        if (near(area(x.ps), flatRule))
          fail(`${x.id}: producer surplus is drawn as the flat-MC rectangle (${flatRule})`);
      }
    });
    okIfClean('every shaded area, measured off the panel, equals the figure the step gave; '
            + 'the three regions do not overlap; the wedge sits on its three real corners');
  }

  /* ------------------------------------------------------------------ 9 */
  sect(9, 'the tally counts what was actually clicked');
  {
    const r = await page.evaluate(() => {
      document.getElementById('lvl2Btn').click();   /* no retries, so one click per step */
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
      Object.keys(r.counted).forEach(k => {
        if (!r.mine[k]) fail(`trap ${k} was counted but never clicked`);
      });
      const top = Object.entries(r.mine).sort((a, b) => b[1] - a[1])[0];
      if (top && !r.slip.includes(String(top[1])))
        fail(`"Most common slip" says "${r.slip}", top trap was ${top[0]} x${top[1]}`);
      const rowSum = r.rows.reduce((s, x) => s + Number(x[1]), 0);
      const clicked = Object.values(r.mine).reduce((s, x) => s + x, 0);
      if (rowSum !== clicked) fail(`the breakdown adds to ${rowSum}, ${clicked} wrong answers were given`);
      okIfClean(`${clicked} deliberate wrong answers, every one counted under its own trap, and `
              + `the headline slip matches`);
    }
  }

  /* ----------------------------------------------------------------- 10 */
  sect(10, 'the bands and the two required lines');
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

  /* ----------------------------------------------------------------- 11 */
  sect(11, 'nothing on screen gives the step away');
  {
    const r = await page.evaluate(() => {
      const bad = [];
      for (let p = 0; p < PROBLEMS.length; p++) {
        init();
        problemOrder = [p, ...problemOrder.filter(i => i !== p)];
        pIdx = 0; loadProblem();
        const prob = currentProblem();
        for (let s = 0; s < prob.steps.length; s++) {
          const st = currentStep();
          const visible = document.getElementById('quizPanel').innerText + ' '
                        + document.getElementById('graphNote').innerText;
          /* the feedback box is hidden before an answer, so its TEXT is read
             too: text sitting there is one CSS slip from being on screen */
          const inBox = document.getElementById('feedbackExplain').textContent
                      + ' ' + document.getElementById('feedbackVerdict').textContent;
          if (inBox.includes(st.keyWhy.slice(0, 40)))
            bad.push(`${prob.id} ${st.id}: the right-answer line is already in the feedback box`);
          st.wrong.forEach(w => {
            if (inBox.includes(w.why.slice(0, 40)))
              bad.push(`${prob.id} ${st.id}: a distractor's explanation is already in the box`);
          });
          if (visible.includes(st.keyWhy.slice(0, 40)))
            bad.push(`${prob.id} ${st.id}: the right-answer line is on screen early`);
          st.wrong.forEach(w => {
            if (visible.includes(w.why.slice(0, 40)))
              bad.push(`${prob.id} ${st.id}: a distractor's explanation is on screen early`);
          });
          if (document.getElementById('feedback').classList.contains('show'))
            bad.push(`${prob.id} ${st.id}: the feedback box is open before an answer`);
          [...document.querySelectorAll('.choice-btn')].find(b => b.textContent === st.key).click();
          if (s < prob.steps.length - 1) document.getElementById('nextBtn').click();
        }
      }
      return bad;
    });
    r.forEach(fail);
    okIfClean(`no explanation and no verdict on screen before the answer, across all ${steps} steps`);
  }

  /* ----------------------------------------------------------------- 12 */
  sect(12, 'self-contained');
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
      const rx = new RegExp('--' + name + ':\\s*' + hex + ';', 'i');
      if (!rx.test(html)) fail(`the --${name} token is not declared as ${hex}`);
    }
    okIfClean('one file, no network, no storage, and the series palette present');
  }

  /* ----------------------------------------------------------------- 13 */
  sect(13, 'the AP wording asks only for what four options can answer');
  {
    const bad = [];
    P.forEach(p => p.steps.forEach(st => {
      for (const rx of [/(?:^|\. )Show your work\.?$/, /(?:^|\. )Explain using numbers\.?$/,
                        /(?:^|\. )Justify your answer with numbers\.?$/,
                        /\band (?:say which|name the) curve\b/i,
                        /\band compare it with\b/i,
                        /(?:^|\. )Shade\b/i, /(?:^|\. )Draw\b/i, /(?:^|\. )Label\b/i])
        if (rx.test(st.ap)) bad.push(`${p.id} ${st.id}: "${st.ap}"`);
      if (/,\s*Make sure/.test(st.ap)) bad.push(`${p.id} ${st.id}: a comma splice before "Make sure"`);
      st.ap.split('. ').forEach(x => {
        if (x && /^[a-z]/.test(x)) bad.push(`${p.id} ${st.id}: a sentence starting lowercase`);
      });
    }));
    bad.forEach(fail);
    okIfClean('no step asks a multiple-choice answer to show work, explain, shade or draw; '
            + 'those are "make sure you know how to" reminders now');
  }

  /* ----------------------------------------------------------------- 14 */
  sect(14, 'a problem states its own givens in the blurb');
  {
    P.forEach(p => {
      const blurb = p.scenario;
      const g = MARKETS[p.market];
      if (!/P\s*=|demand/i.test(blurb)) fail(`${p.id}: the blurb never gives demand`);
      if (!/cost/i.test(blurb)) fail(`${p.id}: the blurb never gives a cost`);
      /* anything the problem claims as GIVEN has to be in the words, with the
         quantity as a bare number and the price with its dollar sign */
      const tail = '(?!\\d)(?!\\.\\d)';
      if (p.given.includes('point')) {
        if (!new RegExp('(?<![$\\d.])' + g.qm + tail).test(blurb))
          fail(`${p.id}: claims the monopoly quantity is given, but ${g.qm} is not in the blurb`);
        if (!new RegExp('\\$' + g.pm + tail).test(blurb))
          fail(`${p.id}: claims the monopoly price is given, but $${g.pm} is not in the blurb`);
      }
      if (p.given.includes('qc') && !new RegExp('(?<![$\\d.])' + g.qc + tail).test(blurb))
        fail(`${p.id}: claims the competitive quantity is given, but ${g.qc} is not in the blurb`);
      /* and no blurb may lean on where its problem landed in the deck */
      if (p.id !== PINNED[PINNED.length - 1] &&
          /\b(the (first|second|third|last|previous|earlier|next) (problem|question|card|one)|back to|still the)\b/i
            .test(blurb))
        fail(`${p.id}: the blurb refers to another problem by position`);
      if (p.setup.includes('FC') && !/fixed|pays \$|a day/i.test(blurb))
        fail(`${p.id}: the setup names a fixed cost the blurb never mentions`);
    });
    okIfClean('every problem gives demand, its costs and each figure it declares given, '
            + 'and none of them leans on the order of the deck');
  }

  /* ----------------------------------------------------------------- 15 */
  sect(15, 'the closing pair is dealt last, in order, and the rest shuffle');
  {
    const r = await page.evaluate(() => {
      const tails = [], firsts = [];
      for (let i = 0; i < 16; i++) {
        init();
        if (new Set(problemOrder).size !== PROBLEMS.length) return { err: 'a problem was dropped' };
        tails.push(problemOrder.slice(-PINNED_TAIL.length).map(i2 => PROBLEMS[i2].id).join(','));
        firsts.push(PROBLEMS[problemOrder[0]].id);
      }
      return { tails, firsts, want: PINNED_TAIL.join(',') };
    });
    if (r.err) fail(r.err);
    else {
      if (new Set(r.tails).size !== 1 || r.tails[0] !== r.want)
        fail(`the closing pair varied: ${[...new Set(r.tails)]}, expected only ${r.want}`);
      if (new Set(r.firsts).size < 4)
        fail(`over 16 deals only ${new Set(r.firsts).size} different problems came first`);
      if (r.firsts.some(id => PINNED.includes(id)))
        fail('a pinned problem opened a run');
      okIfClean(`${r.want} closes every run in that order; ${new Set(r.firsts).size} different `
              + `problems opened one over 16 deals`);
    }
  }

  /* ----------------------------------------------------------------- 16 */
  sect(16, 'nothing escapes the panel');
  {
    const r = await page.evaluate(`(() => {
      const out = [];
      ${runProblem.replace('(i) =>', 'const run = (i) =>')};
      for (let i = 0; i < PROBLEMS.length; i++) {
        const id = run(i);
        const svg = document.getElementById('graph');
        out.push({ id,
          curves: [...svg.querySelectorAll('line.curve')].map(l => ({
            cls: l.getAttribute('class'), clipped: !!l.getAttribute('clip-path'),
            x1: +l.getAttribute('x1'), x2: +l.getAttribute('x2'),
            y1: +l.getAttribute('y1'), y2: +l.getAttribute('y2') })),
          polys: [...svg.querySelectorAll('polygon')].map(p => ({
            cls: p.getAttribute('class'),
            pts: p.getAttribute('points').trim().split(/\\s+/)
                  .map(pt => pt.split(',').map(Number)) })),
          labels: [...svg.querySelectorAll('text.area-lab, text.flag')].map(t => ({
            text: t.textContent, cls: t.getAttribute('class'),
            x: +t.getAttribute('x'), y: +t.getAttribute('y'),
            anchor: t.getAttribute('text-anchor') || 'start' })) });
      }
      return out;
    })()`);
    r.forEach(x => {
      x.curves.forEach(c => {
        const outside = [c.y1, c.y2].some(y => y < M.t - 0.5 || y > M.t + PH + 0.5)
                     || [c.x1, c.x2].some(v => v < M.l - 0.5 || v > M.l + PW + 0.5);
        if (outside && !c.clipped)
          fail(`${x.id}: the ${c.cls} line leaves the panel and is not clipped to it`);
      });
      x.polys.forEach(p => {
        p.pts.forEach(([px, py]) => {
          if (px < M.l - 0.5 || px > M.l + PW + 0.5 || py < M.t - 0.5 || py > M.t + PH + 0.5)
            fail(`${x.id}: the ${p.cls} region has a corner outside the plot box`);
        });
      });
      x.labels.forEach(l => {
        const w = l.text.length * 6.3;
        const left = l.anchor === 'end' ? l.x - w : (l.anchor === 'middle' ? l.x - w / 2 : l.x);
        if (left < 2 || left + w > GW - 2)
          fail(`${x.id}: the label "${l.text}" runs off the side of the drawing `
             + `(${left.toFixed(0)}..${(left + w).toFixed(0)} of 0..${GW})`);
        /* a figure nudged out of the bottom lands on the note box below it;
           one nudged UP lands on the axis it is labelling */
        if (l.y - 14 < 2 || l.y + 4 > GH - 2)
          fail(`${x.id}: the label "${l.text}" sits at y=${l.y}, outside the ${GH}-tall drawing`);
        if (/flag comp|^flag$/.test(l.cls || '') && Math.abs(l.y - (M.t + PH)) < 10)
          fail(`${x.id}: the label "${l.text}" has been pushed onto the axis line`);
      });
      if (new Set(x.labels.map(l => l.text)).size !== x.labels.length)
        fail(`${x.id}: a figure is printed on the diagram twice`);
    });
    okIfClean('curves clipped to the plot box, every shaded corner inside it, and no figure '
            + 'running off the edge or printed twice');
  }

  /* ----------------------------------------------------------------- 17 */
  sect(17, 'AP Exam Difficulty takes the grid away');
  {
    const r = await page.evaluate(() => {
      document.getElementById('lvl1Btn').click(); init();
      const st1 = currentStep();
      [...document.querySelectorAll('.choice-btn')].find(b => b.textContent === st1.key).click();
      const review = { ticks: document.querySelectorAll('#graph text.tick').length,
                       grid: document.querySelectorAll('#graph line.gridline').length };
      document.getElementById('lvl2Btn').click();
      const st2 = currentStep();
      [...document.querySelectorAll('.choice-btn')].find(b => b.textContent === st2.key).click();
      return { review,
               ap: { ticks: document.querySelectorAll('#graph text.tick').length,
                     grid: document.querySelectorAll('#graph line.gridline').length,
                     axes: document.querySelectorAll('#graph line.axis').length,
                     curves: document.querySelectorAll('#graph line.curve').length } };
    });
    if (r.review.ticks < 4) fail(`Helpful Review shows only ${r.review.ticks} gridline values`);
    if (r.review.grid < 4) fail(`Helpful Review draws only ${r.review.grid} gridlines`);
    if (r.ap.ticks) fail(`AP Exam Difficulty still prints ${r.ap.ticks} gridline values`);
    if (r.ap.grid > 1) fail(`AP Exam Difficulty still draws ${r.ap.grid} gridlines`);
    if (r.ap.axes < 2) fail('AP Exam Difficulty dropped the axes themselves');
    if (r.ap.curves < 3) fail('AP Exam Difficulty dropped the curves');
    okIfClean(`Review: ${r.review.grid} gridlines with ${r.review.ticks} values. AP: none of `
            + `either, with the axes and all three curves still drawn`);
  }

  await page.close();
  await browser.close();
  console.log('\n' + (fails ? `WELFARE CHECK FAILED: ${fails} problem(s)` : 'WELFARE CHECK PASSED'));
  process.exit(fails ? 1 : 0);
})();
