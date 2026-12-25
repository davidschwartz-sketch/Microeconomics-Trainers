/* Guards for the Unit 4 monopoly trainer. Everything is driven in a real
   browser; nothing is asserted by reading the source alone.

   Usage: node check_mono.js [file.html] */
const fs = require('fs');
const { chromium } = require('playwright');

const path = require('path');
const FILE = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'unit4-monopoly-demand-to-profit.html'));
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
  const GEOM = await page.evaluate(() => GEOM);
  const { M, PW, PH } = await page.evaluate(() => ({ M, PW, PH }));

  /* ------------------------------------------------------------------ 1 */
  sect(1, 'structure');
  if (P.length !== 10) fail(`${P.length} problems, expected 10`);
  const steps = P.reduce((s, p) => s + p.steps.length, 0);
  if (steps !== 48) fail(`${steps} steps, expected 48`);
  P.forEach(p => {
    if (p.steps.length < 3 || p.steps.length > 6)
      fail(`${p.id} has ${p.steps.length} steps`);
    if (!p.scenario || p.scenario.length < 80) fail(`${p.id}: no real scenario`);
    if (!p.setup || !/[=·]/.test(p.setup)) fail(`${p.id}: no setup line`);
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
  okIfClean(`10 problems, ${steps} steps, four distinct options each, both mode wordings, `
          + `every option explained`);

  /* ------------------------------------------------------------------ 2 */
  sect(2, 'every trap the module tallies is actually reachable');
  {
    const used = new Set();
    P.forEach(p => p.steps.forEach(st => st.wrong.forEach(w => used.add(w.trap))));
    const known = await page.evaluate(() => Object.keys(TRAPS));
    known.forEach(k => { if (!used.has(k)) fail(`the trap "${k}" is never used by any option`); });
    used.forEach(k => { if (!known.includes(k)) fail(`option trap "${k}" has no label`); });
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
    if (first.join() === [...Array(10).keys()].join()) fail('the deck opened unshuffled');
    const slots = await page.evaluate(() => {
      const seen = [0, 0, 0, 0];
      for (let i = 0; i < 400; i++) seen[shuffledIndices(4).indexOf(0)]++;
      return seen;
    });
    slots.forEach((n, i) => { if (n < 50) fail(`the key reached slot ${i + 1} only ${n}/400`); });
    const walk = await page.evaluate(() => {
      const where = [];
      init();
      for (let n = 0; n < 24; n++) {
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
      /* by value: the step object is the same reference the page holds, so a
         mutation that swaps st.key would move under a reference comparison */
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
      /* and the right answer is still the right answer after reordering */
      const btn = [...document.querySelectorAll('.choice-btn')].find(b => b.textContent === keyText);
      btn.click();
      const verdict = document.getElementById('feedbackVerdict').textContent;
      const disabledAfter = document.getElementById('reshuffleBtn').disabled;
      return { moved, sameSet, keyStaysKey, verdict, disabledAfter };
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
                    badge: document.getElementById('scoreBadge').textContent,
                    explainShown: document.getElementById('feedbackExplain').textContent.includes(
                      st.wrong[0].why.slice(0, 30)) };
      click(st.key);
      return { mid, after: { verdict: document.getElementById('feedbackVerdict').textContent,
                             score: score.correct, total: score.total } };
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
    if (ap.strip !== 'none') fail('AP mode leaves the MR reminder on the page');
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
      const before = { score: score.correct, where: document.getElementById('problemCount').textContent,
                       order: problemOrder.join() };
      document.getElementById('lvl2Btn').click();
      return { before, after: { score: score.correct, total: score.total,
                                where: document.getElementById('problemCount').textContent,
                                step: document.getElementById('stepCount').textContent,
                                order: problemOrder.join(),
                                traps: Object.keys(trapCounts).length } };
    });
    if (r.after.score !== 0 || r.after.total !== 0) fail('the score survived a mode change');
    if (!/Problem 1 of 10/.test(r.after.where)) fail(`after switching: "${r.after.where}"`);
    if (!/Step 1 of/.test(r.after.step)) fail(`after switching: "${r.after.step}"`);
    if (r.after.traps) fail('the trap tally survived a mode change');
    okIfClean('a clean restart: score zeroed, tally cleared, back to problem 1');
  }

  /* ------------------------------------------------------------------ 7 */
  sect(7, 'the diagram shows nothing the student has not earned');
  {
    const r = await page.evaluate(() => {
      document.getElementById('lvl1Btn').click();
      const out = [];
      for (let p = 0; p < PROBLEMS.length; p++) {
        init();
        problemOrder = [p, ...problemOrder.filter(i => i !== p)];
        pIdx = 0; loadProblem();
        const id = currentProblem().id;
        const svgHas = () => document.getElementById('graph').innerHTML;
        /* before any answer */
        out.push({ id, when: 'start', mr: /class="curve mr"/.test(svgHas()),
                   rect: /rect-(profit|loss)/.test(svgHas()),
                   price: /class="priceline"/.test(svgHas()) });
        const steps = currentProblem().steps;
        for (let s = 0; s < steps.length; s++) {
          const st = currentStep();
          [...document.querySelectorAll('.choice-btn')].find(b => b.textContent === st.key).click();
          out.push({ id, when: st.reveal || 'none', after: st.id,
                     mr: /class="curve mr"/.test(svgHas()),
                     rect: /rect-(profit|loss)/.test(svgHas()),
                     green: /rect-profit/.test(svgHas()), red: /rect-loss/.test(svgHas()),
                     price: /class="priceline"/.test(svgHas()) });
          if (s < steps.length - 1) document.getElementById('nextBtn').click();
        }
      }
      return out;
    });
    const starts = r.filter(x => x.when === 'start');
    /* the toll bridge and the capstone never ask the student to derive MR -- it
       is part of what they are given -- so there it is drawn from the start */
    const givenMR = new Set(P.filter(p => !p.steps.some(st => st.reveal === 'mr')).map(p => p.id));
    starts.forEach(x => {
      if (x.mr && !givenMR.has(x.id)) fail(`${x.id}: MR is drawn before the student works it out`);
      if (!x.mr && givenMR.has(x.id)) fail(`${x.id}: MR is given but never drawn`);
      if (x.rect) fail(`${x.id}: the rectangle is drawn before any answer`);
      if (x.price) fail(`${x.id}: the price line is drawn before any answer`);
    });
    Object.entries(GEOM).forEach(([id, g]) => {
      const last = r.filter(x => x.id === id).pop();
      if (g.atc === undefined) return;
      if (!last.rect) fail(`${id}: the run ends without a profit rectangle`);
      const wantGreen = g.p >= g.atc;
      if (wantGreen && !last.green) fail(`${id}: profit of $${g.profit} is not drawn green`);
      if (!wantGreen && !last.red) fail(`${id}: a loss is not drawn red`);
    });
    okIfClean('nothing on the diagram before it is earned; every run ends on a rectangle, '
            + 'green for profit and red for loss');
  }

  /* ------------------------------------------------------------------ 8 */
  sect(8, 'the rectangle is the right rectangle');
  {
    const r = await page.evaluate(() => {
      const out = [];
      for (let p = 0; p < PROBLEMS.length; p++) {
        init();
        problemOrder = [p, ...problemOrder.filter(i => i !== p)];
        pIdx = 0; loadProblem();
        const id = currentProblem().id;
        const steps = currentProblem().steps;
        for (let s = 0; s < steps.length; s++) {
          const st = currentStep();
          [...document.querySelectorAll('.choice-btn')].find(b => b.textContent === st.key).click();
          if (s < steps.length - 1) document.getElementById('nextBtn').click();
        }
        const rect = document.querySelector('#graph rect[class^="rect-"]');
        if (!rect) { out.push({ id, missing: true }); continue; }
        const g = GEOM[id];
        const X = q => M.l + (q / g.xmax) * PW;
        const Y = v => M.t + PH - (v / g.ymax) * PH;
        out.push({ id,
          x: +rect.getAttribute('x'), w: +rect.getAttribute('width'),
          y: +rect.getAttribute('y'), h: +rect.getAttribute('height'),
          wantX: X(0), wantW: X(g.q) - X(0),
          wantY: Y(Math.max(g.p, g.atc)), wantH: Y(Math.min(g.p, g.atc)) - Y(Math.max(g.p, g.atc)) });
      }
      return out;
    });
    r.forEach(x => {
      if (x.missing) return;   /* reported by section 7 */
      const near = (a, b) => Math.abs(a - b) < 0.6;
      if (!near(x.x, x.wantX) || !near(x.w, x.wantW))
        fail(`${x.id}: the rectangle runs ${x.x}..${x.x + x.w}, expected ${x.wantX}..${x.wantX + x.wantW} (zero to Q)`);
      if (!near(x.y, x.wantY) || !near(x.h, x.wantH))
        fail(`${x.id}: the rectangle stands ${x.h}px tall, expected ${x.wantH} (the price to ATC)`);
    });
    okIfClean('every rectangle runs from zero to Q and from the price line to ATC');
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
        const pick = wrong ? st.wrong[guard % 3 === 0 ? (guard % 2) : 0] : null;
        if (wrong) { mine[pick.trap] = (mine[pick.trap] || 0) + 1; }
        [...document.querySelectorAll('.choice-btn')]
          .find(b => b.textContent === (wrong ? pick.text : st.key)).click();
        document.getElementById('nextBtn').click();
      }
      return { mine, counted: JSON.parse(JSON.stringify(trapCounts)),
               slip: document.getElementById('slipLine').textContent,
               rows: [...document.querySelectorAll('#trapBody tr')]
                 .map(tr => [...tr.children].map(td => td.textContent)),
               score: document.getElementById('resultsScore').textContent };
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
      [100, 90, 89, 70, 69, 55, 54, 0].map(x => [x, (BANDS.find(b => x >= b.min) || {}).label]));
    const want = { 100: 'Exam-ready', 90: 'Exam-ready', 89: 'Solid', 70: 'Solid',
                   69: 'Developing', 55: 'Developing', 54: 'Not yet', 0: 'Not yet' };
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
    okIfClean('90 / 70 / 55 fall the right way, and both required lines are on the results screen');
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
          /* the prompt may quote a figure it gives; what must not be on screen
             is the step's own answer, or its explanation */
          if (visible.includes(st.keyWhy.slice(0, 40))) bad.push(`${prob.id} ${st.id}: the right-answer line is on screen early`);
          st.wrong.forEach(w => {
            if (visible.includes(w.why.slice(0, 40))) bad.push(`${prob.id} ${st.id}: a distractor's explanation is on screen early`);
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
    okIfClean('no explanation and no verdict on screen before the answer, across all 48 steps');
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
                     accent: '#D9A441', correct: '#2F7D4F', 'correct-soft': '#E5F2E9',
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
      /* "Show your work" cannot be done by clicking one of four buttons */
      for (const rx of [/(?:^|\. )Show your work\.?$/, /(?:^|\. )Explain using numbers\.?$/,
                        /(?:^|\. )Justify your answer with numbers\.?$/,
                        /\band (?:say which|name the) curve\b/i,
                        /\band compare it with\b/i])
        if (rx.test(st.ap)) bad.push(`${p.id} ${st.id}: "${st.ap}"`);
      if (/,\s*Make sure/.test(st.ap)) bad.push(`${p.id} ${st.id}: a comma splice before "Make sure"`);
      st.ap.split('. ').forEach(x => {
        if (x && /^[a-z]/.test(x)) bad.push(`${p.id} ${st.id}: a sentence starting lowercase`);
      });
    }));
    bad.forEach(fail);
    okIfClean('no step asks a multiple-choice answer to show work, explain or name a curve; '
            + 'those are "make sure you can" reminders now');
  }

  /* ----------------------------------------------------------------- 14 */
  sect(14, 'a problem states its own givens in the blurb');
  {
    P.forEach(p => {
      const blurb = p.scenario.toLowerCase();
      const g = GEOM[p.id];
      if (!/p\s*=|demand/.test(blurb)) fail(`${p.id}: the blurb never gives demand`);
      /* ATC is a GIVEN in some problems and worked out from fixed or total cost
         in others; the blurb owes whichever one the student is handed */
      const givenATC = /ATC at the chosen/i.test(p.setup);
      if (givenATC && !/average total cost/.test(blurb))
        fail(`${p.id}: ATC is given in the setup but the blurb never states it`);
      if (!givenATC && g.atc !== undefined && !/(fixed|total cost|whatever)/.test(blurb))
        fail(`${p.id}: ATC has to be worked out, but the blurb gives no fixed or total cost`);
      if (!/cost/.test(blurb)) fail(`${p.id}: the blurb never gives a cost`);
    });
    okIfClean('every problem gives demand, its costs and any ATC in the blurb itself');
  }

  /* ----------------------------------------------------------------- 15 */
  sect(15, 'the capstone is dealt last, and the others shuffle');
  {
    const r = await page.evaluate(() => {
      const last = [], firsts = [];
      for (let i = 0; i < 12; i++) {
        init();
        last.push(PROBLEMS[problemOrder[problemOrder.length - 1]].id);
        firsts.push(PROBLEMS[problemOrder[0]].id);
        if (new Set(problemOrder).size !== PROBLEMS.length) return { err: 'a problem was dropped' };
      }
      return { last, firsts, pinned: PINNED_LAST };
    });
    if (r.err) fail(r.err);
    else {
      if (new Set(r.last).size !== 1 || r.last[0] !== r.pinned)
        fail(`the last problem varied: ${[...new Set(r.last)]}, expected only ${r.pinned}`);
      if (new Set(r.firsts).size < 4)
        fail(`over 12 deals only ${new Set(r.firsts).size} different problems came first`);
      okIfClean(`${r.pinned} ends every run; ${new Set(r.firsts).size} different problems opened `
              + `one over 12 deals`);
    }
  }

  /* ----------------------------------------------------------------- 16 */
  sect(16, 'the diagram stays inside its panel, and a table draws no smooth MR');
  {
    const r = await page.evaluate(() => {
      const out = [];
      for (let i = 0; i < PROBLEMS.length; i++) {
        init();
        problemOrder = [i, ...problemOrder.filter(x => x !== i)];
        pIdx = 0; loadProblem();
        const id = currentProblem().id;
        const steps = currentProblem().steps;
        for (let s = 0; s < steps.length; s++) {
          const st = currentStep();
          [...document.querySelectorAll('.choice-btn')].find(b => b.textContent === st.key).click();
          if (s < steps.length - 1) document.getElementById('nextBtn').click();
        }
        const svg = document.getElementById('graph');
        const curves = [...svg.querySelectorAll('line.curve')].map(l => ({
          cls: l.getAttribute('class'), clipped: !!l.getAttribute('clip-path'),
          y1: +l.getAttribute('y1'), y2: +l.getAttribute('y2'),
          x1: +l.getAttribute('x1'), x2: +l.getAttribute('x2') }));
        out.push({ id, curves, hasRows: !!GEOM[id].rows,
                   mrLine: curves.some(c => /mr/.test(c.cls)),
                   mrDots: svg.querySelectorAll('circle.dot.mr').length });
      }
      return out;
    });
    r.forEach(x => {
      x.curves.forEach(c => {
        const outside = [c.y1, c.y2].some(y => y < M.t - 0.5 || y > M.t + PH + 0.5)
                     || [c.x1, c.x2].some(v => v < M.l - 0.5 || v > M.l + PW + 0.5);
        if (outside && !c.clipped)
          fail(`${x.id}: the ${c.cls} line leaves the panel and is not clipped to it`);
      });
      if (x.hasRows && x.mrLine)
        fail(`${x.id}: a whole-unit table draws a smooth MR line its own points do not sit on`);
      if (x.hasRows && !x.mrDots)
        fail(`${x.id}: a whole-unit table draws no MR points`);
      if (!x.hasRows && !x.mrLine) fail(`${x.id}: no MR line at the end of the run`);
    });
    okIfClean('curves clipped to the plot box; the two table problems mark MR at each quantity '
            + 'and draw no smooth MR line');
  }

  /* ----------------------------------------------------------------- 17 */
  sect(17, 'AP Exam Difficulty takes the grid away');
  {
    /* Measured problem by problem, and against ITSELF in the other mode.
       Counting curves against a fixed threshold on whatever the shuffle dealt
       made this fail roughly one run in nine: the two table problems draw
       fewer curves than the rest by design, so "at least two" was a guess
       about the deal rather than a claim about the mode. What the mode is
       supposed to do is take the grid away and leave everything else, and
       that is what is checked now. */
    const r = await page.evaluate(() => {
      const look = (i, m) => {
        mode = m; applyMode();
        problemOrder = [i]; pIdx = 0; loadProblem(); sIdx = 0; loadStep();
        const st = currentStep();
        const btn = [...document.querySelectorAll('.choice-btn')]
          .find(b => b.textContent === st.key);
        if (btn) btn.click();
        return { ticks: document.querySelectorAll('#graph text.tick').length,
                 grid: document.querySelectorAll('#graph line.gridline').length,
                 axes: document.querySelectorAll('#graph line.axis').length,
                 curves: document.querySelectorAll('#graph line.curve').length
                       + document.querySelectorAll('#graph path.curve').length };
        };
      return PROBLEMS.map((p, i) => ({ id: p.id, review: look(i, 1), ap: look(i, 2) }));
    });
    let gridSeen = 0, curvesSeen = 0;
    r.forEach(x => {
      if (x.review.ticks < 4) fail(`${x.id}: Helpful Review shows only ${x.review.ticks} gridline values`);
      if (x.review.grid < 4) fail(`${x.id}: Helpful Review draws only ${x.review.grid} gridlines`);
      if (x.ap.ticks) fail(`${x.id}: AP Exam Difficulty still prints ${x.ap.ticks} gridline values`);
      if (x.ap.grid) fail(`${x.id}: AP Exam Difficulty still draws ${x.ap.grid} gridlines`);
      if (x.ap.axes < 2) fail(`${x.id}: AP Exam Difficulty dropped the axes themselves`);
      if (!x.ap.curves) fail(`${x.id}: AP Exam Difficulty left no curves at all`);
      if (x.ap.curves !== x.review.curves)
        fail(`${x.id}: ${x.review.curves} curves in Review but ${x.ap.curves} at AP Exam `
           + `Difficulty -- the mode is meant to take the grid away, not the curves`);
      gridSeen += x.review.grid;
      curvesSeen += x.ap.curves;
    });
    if (!gridSeen || !curvesSeen) fail('nothing was drawn in either mode, so nothing was measured');
    okIfClean(`across all ${r.length} problems: the grid and its values in Review, neither at `
            + `AP Exam Difficulty, and the same curves and axes in both`);
  }

  await page.close();
  await browser.close();
  console.log('\n' + (fails ? `MONOPOLY CHECK FAILED: ${fails} problem(s)` : 'MONOPOLY CHECK PASSED'));
  process.exit(fails ? 1 : 0);
})();
