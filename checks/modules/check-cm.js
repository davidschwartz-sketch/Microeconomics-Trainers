/* Guards for the Unit 4 "Which Curves Move?" trainer. Everything is driven in
   a real browser, and every guard reads the page's OWN constants rather than
   keeping a second copy of them.

   Usage: node check_cm.js [file.html] */
const fs = require('fs');
const { chromium } = require('playwright');

const path = require('path');
const FILE = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'unit4-which-curves-move.html'));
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
    const page = await browser.newPage({ viewport: { width: 1240, height: 1150 } });
    page.on('pageerror', e => fail('page error: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') fail('console: ' + m.text()); });
    page.on('request', r => { if (!r.url().startsWith('file://')) fail('network: ' + r.url()); });
    await page.goto('file://' + FILE);
    await page.waitForTimeout(200);
    return page;
  };
  const page = await open();
  const C = await page.evaluate(() => CARDS);
  const TRAPS = await page.evaluate(() => TRAPS);
  const CASES = await page.evaluate(() => CASES);
  const MOVES = await page.evaluate(() => MOVES);
  const AREAS = await page.evaluate(() => AREAS);
  const { M, PW, PH, GW, GH, FRAME } =
    await page.evaluate(() => ({ M, PW, PH, GW, GH, FRAME }));

  /* answer one card by id and hand back whatever the probe asks for */
  const onCard = async (id, probe) => page.evaluate(([cid, src]) => {
    const i = CARDS.findIndex(c => c.id === cid);
    init();
    order = [i, ...order.filter(x => x !== i)];
    idx = 0; loadCard();
    const out = { before: eval('(' + src + ')')() };
    [...document.querySelectorAll('.choice-btn')]
      .find(b => b.textContent === currentCard().key).click();
    out.after = eval('(' + src + ')')();
    return out;
  }, [id, probe]);

  /* ------------------------------------------------------------------ 1 */
  sect(1, 'structure');
  if (C.length !== 24) fail(`${C.length} cards, expected 24`);
  C.forEach(c => {
    const tag = c.id;
    if (!c.scen || c.scen.length < 90) fail(`${tag}: no real scenario`);
    if (!c.prompt || c.prompt.length < 15) fail(`${tag}: no real prompt`);
    if (!c.biz) fail(`${tag}: no name above the scenario`);
    if ((c.intro + ' ' + c.shock).trim() !== c.scen)
      fail(`${tag}: the opening and the shock do not add up to the scenario`);
    if (!c.shock || c.shock.length < 40) fail(`${tag}: no sentence of its own`);
    if (!AREAS.includes(c.area)) fail(`${tag}: card type "${c.area}" is not in the list`);
    if (c.wrong.length !== 3) fail(`${tag}: ${c.wrong.length} distractors`);
    const opts = [c.key, ...c.wrong.map(w => w.text)];
    if (new Set(opts).size !== 4) fail(`${tag}: a repeated option`);
    if (!c.keyWhy || c.keyWhy.length < 120) fail(`${tag}: no real line for the right answer`);
    c.wrong.forEach(w => {
      if (!w.why || w.why.length < 70) fail(`${tag}: a thin explanation for "${w.text}"`);
      if (!TRAPS[w.trap]) fail(`${tag}: unknown trap ${w.trap}`);
      if (/^(incorrect|wrong|no)\b/i.test(w.why)) fail(`${tag}: an explanation that only says no`);
    });
    if (!CASES[c.before] || !CASES[c.after]) fail(`${tag}: names a case with no geometry`);
  });
  {
    const intros = new Set(C.map(c => c.intro).filter(Boolean));
    if (intros.size !== 1) fail(`the shared opening is not shared: ${intros.size} versions`);
    if (C.filter(c => !c.intro).length !== 3)
      fail(`${C.filter(c => !c.intro).length} cards have no shared opening, expected 3`);
  }
  okIfClean('24 cards, four distinct options each, one shared opening, a sentence of its own, '
          + 'a prompt and an explanation per option');

  /* ------------------------------------------------------------------ 2 */
  sect(2, 'every trap the module tallies is actually reachable');
  {
    const used = new Set();
    C.forEach(c => c.wrong.forEach(w => used.add(w.trap)));
    Object.keys(TRAPS).forEach(k => {
      if (!used.has(k)) fail(`the trap "${k}" is never used by any option`);
    });
    used.forEach(k => { if (!TRAPS[k]) fail(`option trap "${k}" has no label`); });
    okIfClean(`${used.size} traps, each reachable and each named on screen`);
  }

  /* ------------------------------------------------------------------ 3 */
  sect(3, 'the deck is shuffled, and the key does not sit in one slot');
  {
    const first = await page.evaluate(() => order.slice());
    const p2 = await open();
    const second = await p2.evaluate(() => order.slice());
    await p2.close();
    if (first.join() === second.join()) fail('two loads deal the cards in the same order');
    if (first.join() === [...Array(C.length).keys()].join()) fail('the deck opened unshuffled');
    const slots = await page.evaluate(() => {
      const seen = [0, 0, 0, 0];
      for (let i = 0; i < 400; i++) seen[shuffledIndices(4).indexOf(0)]++;
      return seen;
    });
    slots.forEach((n, i) => { if (n < 50) fail(`the key reached slot ${i + 1} only ${n}/400`); });
    const walk = await page.evaluate(() => {
      init();
      const where = [];
      for (let i = 0; i < 20; i++) {
        const shown = [...document.querySelectorAll('.choice-btn')].map(b => b.textContent);
        where.push(shown.indexOf(currentCard().key));
        [...document.querySelectorAll('.choice-btn')]
          .find(b => b.textContent === currentCard().key).click();
        document.getElementById('nextBtn').click();
      }
      return where;
    });
    if (walk.some(x => x < 0)) fail('a rendered card did not show its own key');
    if (new Set(walk).size < 3)
      fail(`over 20 rendered cards the key fell in only ${new Set(walk).size} slot(s)`);
    okIfClean(`a fresh deal each load; the key reached all four slots over 400 shuffles and `
            + `${new Set(walk).size} over 20 rendered cards`);
  }

  /* ------------------------------------------------------------------ 4 */
  sect(4, 'Reshuffle reorders the options and nothing else');
  {
    const r = await page.evaluate(() => {
      init();
      const keyText = String(currentCard().key);
      const was = [...document.querySelectorAll('.choice-btn')].map(b => b.textContent);
      let moved = false, sameSet = true, keyStaysKey = true;
      for (let i = 0; i < 12; i++) {
        document.getElementById('reshuffleBtn').click();
        const now = [...document.querySelectorAll('.choice-btn')].map(b => b.textContent);
        if (now.join('|') !== was.join('|')) moved = true;
        if ([...now].sort().join('|') !== [...was].sort().join('|')) sameSet = false;
        if (String(currentCard().key) !== keyText) keyStaysKey = false;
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
    if (!r.lockedAfter) fail('Reshuffle is still live after the card is answered');
    okIfClean('same four options, new order, same right answer, and it locks once answered');
  }

  /* ------------------------------------------------------------------ 5 */
  sect(5, 'the two modes, and one answer per card');
  {
    const labels = await page.evaluate(() => [
      document.getElementById('lvl1Btn').textContent.trim(),
      document.getElementById('lvl2Btn').textContent.trim()]);
    if (labels[0] !== 'Helpful Review') fail(`the first mode reads "${labels[0]}"`);
    if (labels[1] !== 'AP-style') fail(`the second mode reads "${labels[1]}", expected "AP-style"`);
    if (/AP Exam Difficulty/.test(html)) fail('the step-through label is on a quiz-card trainer');

    const r = await page.evaluate(() => {
      document.getElementById('lvl1Btn').click();
      init();
      const strip1 = getComputedStyle(document.getElementById('identities')).display;
      const c = currentCard();
      [...document.querySelectorAll('.choice-btn')].find(b => b.textContent === c.wrong[0].text).click();
      const afterWrong = {
        live: [...document.querySelectorAll('.choice-btn')].filter(b => !b.disabled).length,
        next: document.getElementById('nextBtn').disabled,
        why: document.getElementById('feedbackExplain').textContent,
        wantWhy: c.wrong[0].why,
        tag: document.getElementById('trapTag').textContent,
        scored: score.correct + '/' + score.total };
      document.getElementById('lvl2Btn').click();
      return { strip1, strip2: getComputedStyle(document.getElementById('identities')).display,
               afterWrong };
    });
    if (r.strip1 === 'none') fail('Helpful Review hides the reminder strip');
    if (r.strip2 !== 'none') fail('AP-style still shows the reminder strip');
    if (r.afterWrong.live !== 0) fail('a wrong answer left options live — this format scores the first click');
    if (r.afterWrong.next) fail('Next stayed locked after an answer');
    if (r.afterWrong.why !== r.afterWrong.wantWhy) fail('the wrong option showed the wrong explanation');
    if (!r.afterWrong.tag) fail('no trap was named beside a wrong answer');
    if (r.afterWrong.scored !== '0/1') fail(`a wrong answer scored ${r.afterWrong.scored}`);
    okIfClean('"Helpful Review" / "AP-style", the strip on then off, and the first click is the answer');
  }

  /* ------------------------------------------------------------------ 6 */
  sect(6, 'switching modes restarts the deck');
  {
    const r = await page.evaluate(() => {
      document.getElementById('lvl1Btn').click();
      init();
      for (let i = 0; i < 5; i++) {
        [...document.querySelectorAll('.choice-btn')]
          .find(b => b.textContent === currentCard().key).click();
        document.getElementById('nextBtn').click();
      }
      document.getElementById('lvl2Btn').click();
      return { score: score.correct, total: score.total,
               where: document.getElementById('cardCount').textContent,
               traps: Object.keys(trapCounts).length };
    });
    if (r.score !== 0 || r.total !== 0) fail('the score survived a mode change');
    if (!/Card 1 of 24/.test(r.where)) fail(`after switching: "${r.where}"`);
    if (r.traps) fail('the trap tally survived a mode change');
    okIfClean('a clean restart: score zeroed, tally cleared, back to card 1');
  }

  /* ------------------------------------------------------------------ 7 */
  sect(7, 'the panel shows nothing of the shock before the answer');
  {
    const probe = `() => {
      const g = document.getElementById('graph');
      const one = sel => g.querySelector(sel);
      const solid = [...g.querySelectorAll('.pt')].filter(e => !/before/.test(e.getAttribute('class')))[0];
      return {
        ghosts: g.querySelectorAll('.ghost').length,
        arrow: g.querySelectorAll('.shiftarrow').length,
        hollow: g.querySelectorAll('.pt.before').length,
        note: document.getElementById('graphNote').textContent,
        waiting: document.getElementById('graphNote').classList.contains('waiting'),
        legend: document.getElementById('legGhost').style.visibility,
        /* the state actually drawn, so a panel cannot open on the answer */
        mcY: one('.curve.mc:not(.ghost)') && +one('.curve.mc:not(.ghost)').getAttribute('y1'),
        dX: one('.curve.demand:not(.ghost)') && +one('.curve.demand:not(.ghost)').getAttribute('x2'),
        ptX: solid && +solid.getAttribute('cx'), ptY: solid && +solid.getAttribute('cy') };
    }`;
    for (const c of C) {
      const r = await onCard(c.id, probe);
      if (r.before.ghosts) fail(`${c.id}: ${r.before.ghosts} ghost curve(s) drawn before any answer`);
      if (r.before.arrow) fail(`${c.id}: the shift arrow is drawn before any answer`);
      if (r.before.hollow) fail(`${c.id}: the old monopoly point is drawn before any answer`);
      if (!r.before.waiting) fail(`${c.id}: the note is not in its waiting state before the answer`);
      if (r.before.legend !== 'hidden') fail(`${c.id}: the "Before" legend key is lit before the answer`);
      const moved = MOVES[c.after].length;
      if (moved && !r.after.ghosts) fail(`${c.id}: ${c.after} moves ${MOVES[c.after]} and no ghost was drawn`);
      if (!moved && r.after.ghosts) fail(`${c.id}: nothing moves, but ${r.after.ghosts} ghost(s) appeared`);
      if (!moved && !/No curve moved/i.test(r.after.note))
        fail(`${c.id}: nothing moved and the note does not say so`);

      /* the drawn state itself: BEFORE until answered, AFTER once answered */
      const X = q => M.l + (q / FRAME.xmax) * PW, Y = p => M.t + PH - (p / FRAME.ymax) * PH;
      const near = (a, b) => Math.abs(a - b) < 0.6;
      const check = (when, got, want) => {
        if (!near(got.mcY, Y(want.mc)))
          fail(`${c.id}: ${when} the answer, MC is drawn at the ${when === 'before' ? 'post' : 'pre'}-shock level`);
        if (!near(got.dX, X(want.qzero)))
          fail(`${c.id}: ${when} the answer, demand is drawn in its ${when === 'before' ? 'post' : 'pre'}-shock position`);
        if (!near(got.ptX, X(want.q)) || !near(got.ptY, Y(want.p)))
          fail(`${c.id}: ${when} the answer, the monopoly point is at the wrong Q or P`);
      };
      check('before', r.before, CASES[c.before]);
      check('after', r.after, CASES[c.after]);
    }
    okIfClean('no ghost, no arrow and no old point until the card is answered; after it, a ghost '
            + 'for every card that moves something and words for every card that does not');
  }

  /* ------------------------------------------------------------------ 8 */
  sect(8, 'the redraw moves the curves the shock moves, and only those');
  {
    const probe = `() => {
      const g = document.getElementById('graph');
      const read = sel => [...g.querySelectorAll(sel)].map(e => ({
        cls: e.getAttribute('class'), tag: e.tagName,
        x1: +e.getAttribute('x1'), y1: +e.getAttribute('y1'),
        x2: +e.getAttribute('x2'), y2: +e.getAttribute('y2'),
        d: e.getAttribute('d') }));
      return { live: read('.curve:not(.ghost)'), ghosts: read('.curve.ghost'),
               pts: [...g.querySelectorAll('.pt')].map(e => ({
                 before: /before/.test(e.getAttribute('class')),
                 cx: +e.getAttribute('cx'), cy: +e.getAttribute('cy') })),
               arrow: read('.shiftarrow') };
    }`;
    const kindOf = o => (/demand/.test(o.cls) ? 'D' : /\bmr\b/.test(o.cls) ? 'MR'
                        : /\bmc\b/.test(o.cls) ? 'MC' : /atc/.test(o.cls) ? 'ATC' : '?');
    /* a path's y where the student actually reads it: at the chosen quantity.
       Two ATC curves always converge at the right-hand edge, so the gap there
       is not the question. */
    const pts = d => [...d.matchAll(/[ML]\s*([\d.]+)\s+([\d.]+)/g)].map(m => [+m[1], +m[2]]);
    const yAt = (d, px) => {
      const p = pts(d);
      if (!p.length) return NaN;
      if (px <= p[0][0]) return p[0][1];
      for (let i = 1; i < p.length; i++) {
        if (p[i][0] >= px) {
          const [x0, y0] = p[i - 1], [x1, y1] = p[i];
          return x1 === x0 ? y1 : y0 + (y1 - y0) * (px - x0) / (x1 - x0);
        }
      }
      return p[p.length - 1][1];
    };
    for (const c of C) {
      const r = await onCard(c.id, probe);
      const a = r.after;
      const moved = MOVES[c.after];
      const live = {}, ghost = {};
      a.live.forEach(o => live[kindOf(o)] = o);
      a.ghosts.forEach(o => { const k = kindOf(o); if (k !== '?') ghost[k] = o; });
      ['D', 'MR', 'MC', 'ATC'].forEach(k => {
        if (!live[k]) fail(`${c.id}: the ${k} curve is not drawn at all`);
      });
      /* a ghost exists for exactly the curves that moved */
      ['D', 'MR', 'MC', 'ATC'].forEach(k => {
        const want = moved.indexOf(k) >= 0;
        if (want && !ghost[k]) fail(`${c.id}: ${k} moved but has no "before" ghost`);
        if (!want && ghost[k]) fail(`${c.id}: ${k} did not move but a ghost was drawn for it`);
      });
      /* the two states have to be far enough apart to SEE */
      const readAt = M.l + (CASES[c.after].q / FRAME.xmax) * PW;
      moved.forEach(k => {
        if (!ghost[k] || !live[k]) return;
        const gap = k === 'ATC'
          ? Math.abs(yAt(live[k].d, readAt) - yAt(ghost[k].d, readAt))
          : (k === 'MC' ? Math.abs(live[k].y1 - ghost[k].y1)
                        : Math.abs(live[k].x2 - ghost[k].x2));
        if (!(gap >= 6))
          fail(`${c.id}: the before and after ${k} are only ${gap.toFixed(1)}px apart — they will `
             + `read as one curve`);
      });
      /* the monopoly point, and the arrow that is drawn exactly when it moves */
      const after = CASES[c.after], before = CASES[c.before];
      const X = q => M.l + (q / FRAME.xmax) * PW, Y = p => M.t + PH - (p / FRAME.ymax) * PH;
      const solid = a.pts.filter(p => !p.before), hollow = a.pts.filter(p => p.before);
      if (solid.length !== 1) fail(`${c.id}: ${solid.length} current monopoly points`);
      else if (Math.abs(solid[0].cx - X(after.q)) > 0.6 || Math.abs(solid[0].cy - Y(after.p)) > 0.6)
        fail(`${c.id}: the monopoly point is not at Q = ${after.q}, P = ${after.p}`);
      const pointMoved = after.q !== before.q || after.p !== before.p;
      if (pointMoved && hollow.length !== 1) fail(`${c.id}: the point moved but the old one is not shown`);
      if (!pointMoved && hollow.length) fail(`${c.id}: the point did not move but an old one is shown`);
      if (pointMoved !== (a.arrow.length === 1))
        fail(`${c.id}: the shift arrow is ${a.arrow.length ? 'drawn' : 'missing'} and the point `
           + `${pointMoved ? 'did' : 'did not'} move`);
    }
    okIfClean('every moved curve has a visible ghost at least 6px away, every unmoved curve has '
            + 'none, and the arrow appears exactly when the monopoly point moves');
  }

  /* ------------------------------------------------------------------ 9 */
  sect(9, 'the direction drawn is the direction the shock describes');
  {
    const probe = `() => {
      const g = document.getElementById('graph');
      const pick = sel => { const e = g.querySelector(sel); return e && {
        y1: +e.getAttribute('y1'), x2: +e.getAttribute('x2'), d: e.getAttribute('d') }; };
      return { mc: pick('.curve.mc:not(.ghost)'), mcG: pick('.curve.ghost.mc'),
               d: pick('.curve.demand:not(.ghost)'), dG: pick('.curve.ghost.demand'),
               mr: pick('.curve.mr:not(.ghost)'), mrG: pick('.curve.ghost.mr'),
               atc: pick('.curve.atc:not(.ghost)'), atcG: pick('.curve.ghost.atc') };
    }`;
    const pts = d => [...d.matchAll(/[ML]\s*([\d.]+)\s+([\d.]+)/g)].map(m => [+m[1], +m[2]]);
    const yAt = (d, px) => {
      const p = pts(d);
      if (!p.length) return NaN;
      if (px <= p[0][0]) return p[0][1];
      for (let i = 1; i < p.length; i++) {
        if (p[i][0] >= px) {
          const [x0, y0] = p[i - 1], [x1, y1] = p[i];
          return x1 === x0 ? y1 : y0 + (y1 - y0) * (px - x0) / (x1 - x0);
        }
      }
      return p[p.length - 1][1];
    };
    for (const c of C) {
      const a = (await onCard(c.id, probe)).after;
      const before = CASES[c.before], after = CASES[c.after];
      /* screen y falls as price rises, so "up" means a SMALLER y */
      if (a.mcG) {
        const wantUp = after.mc > before.mc;
        const drawnUp = a.mc.y1 < a.mcG.y1;
        if (wantUp !== drawnUp)
          fail(`${c.id}: MC goes ${wantUp ? 'up' : 'down'} but is drawn ${drawnUp ? 'up' : 'down'}`);
      }
      if (a.atcG) {
        const readAt = M.l + (after.q / FRAME.xmax) * PW;
        const wantUp = after.fc > before.fc || after.mc > before.mc;
        const drawnUp = yAt(a.atc.d, readAt) < yAt(a.atcG.d, readAt);
        if (wantUp !== drawnUp)
          fail(`${c.id}: ATC goes ${wantUp ? 'up' : 'down'} but is drawn ${drawnUp ? 'up' : 'down'}`);
      }
      for (const [k, now, was] of [['demand', a.d, a.dG], ['MR', a.mr, a.mrG]]) {
        if (!was) continue;
        const wantRight = after.a > before.a;
        const drawnRight = now.x2 > was.x2;
        if (wantRight !== drawnRight)
          fail(`${c.id}: ${k} shifts ${wantRight ? 'right' : 'left'} but is drawn `
             + `${drawnRight ? 'right' : 'left'}`);
      }
      /* and the one the module exists for: D never moves without MR */
      if (!!a.dG !== !!a.mrG) fail(`${c.id}: demand and MR did not move together`);
    }
    okIfClean('every MC, ATC, demand and MR shift is drawn in the direction the shock describes, '
            + 'and demand never moves without MR');
  }

  /* ----------------------------------------------------------------- 10 */
  sect(10, 'the tally counts what was actually clicked');
  {
    const r = await page.evaluate(() => {
      init();
      const mine = {}, byArea = {};
      let guard = 0;
      while (!document.getElementById('resultsPanel').classList.contains('show')) {
        if (++guard > 200) return { err: 'never finished' };
        const c = currentCard();
        const wrong = guard % 3 === 0;
        const pick = wrong ? c.wrong[guard % 2] : null;
        byArea[c.area] = byArea[c.area] || { correct: 0, total: 0 };
        byArea[c.area].total++;
        if (wrong) mine[pick.trap] = (mine[pick.trap] || 0) + 1;
        else byArea[c.area].correct++;
        [...document.querySelectorAll('.choice-btn')]
          .find(b => b.textContent === (wrong ? pick.text : c.key)).click();
        document.getElementById('nextBtn').click();
      }
      return { mine, byArea, counted: JSON.parse(JSON.stringify(trapCounts)),
               slip: document.getElementById('slipLine').textContent,
               rows: [...document.querySelectorAll('#trapBody tr')]
                 .map(tr => [...tr.children].map(td => td.textContent)),
               areaRows: [...document.querySelectorAll('#areaBody tr')]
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
      if (r.areaRows.length !== AREAS.length) fail(`${r.areaRows.length} card-type rows, expected ${AREAS.length}`);
      r.areaRows.forEach(([name, sc]) => {
        const want = r.byArea[name];
        if (!want) { fail(`the card-type table lists "${name}", which is not a card type`); return; }
        if (sc.replace(/\s/g, '') !== `${want.correct}/${want.total}`)
          fail(`card type "${name}" reads ${sc}, actually ${want.correct}/${want.total}`);
      });
      okIfClean(`${clicked} deliberate wrong answers, every one counted under its own trap, the `
              + `headline slip matches, and all ${AREAS.length} card types tally`);
    }
  }

  /* ----------------------------------------------------------------- 11 */
  sect(11, 'the bands, the disclaimers and the monopsony note');
  {
    const bands = await page.evaluate(() =>
      [100, 90, 89, 75, 74, 55, 54, 0].map(x => [x, (BANDS.find(b => x >= b.min) || {}).label]));
    const want = { 100: 'Exam-ready', 90: 'Exam-ready', 89: 'Solid', 75: 'Solid',
                   74: 'Developing', 55: 'Developing', 54: 'Not yet', 0: 'Not yet' };
    bands.forEach(([x, label]) => {
      if (label !== want[x]) fail(`${x}% bands as "${label}", expected "${want[x]}"`);
    });
    const text = await page.evaluate(() => document.getElementById('resultsPanel').innerText);
    if (!/this is practice feedback, not an ap score prediction/i.test(text))
      fail('the practice-feedback line is missing');
    if (!/AP.{0,3} is a trademark registered by the College Board/i.test(text))
      fail('the College Board trademark line is missing');
    if (!/not affiliated with and does not endorse this product/i.test(text))
      fail('the trademark line is incomplete');
    if (!/monopsony/i.test(text)) fail('the monopsony note is missing');
    if (!/single\s+buyer/i.test(text)) fail('the monopsony note does not say "a single buyer"');
    if (!/Unit 5/.test(text)) fail('the monopsony note does not point at the Unit 5 trainers');
    okIfClean('90 / 75 / 55 fall the right way, both disclaimers are on the results screen, and '
            + 'the monopsony note points at Unit 5');
  }

  /* ----------------------------------------------------------------- 12 */
  sect(12, 'nothing on screen gives the card away');
  {
    const bad = await page.evaluate(() => {
      const out = [];
      for (let i = 0; i < CARDS.length; i++) {
        init();
        order = [i, ...order.filter(x => x !== i)];
        idx = 0; loadCard();
        const c = currentCard();
        const visible = document.getElementById('quizPanel').innerText + ' '
                      + document.getElementById('graphNote').innerText;
        const inBox = document.getElementById('feedbackExplain').textContent + ' '
                    + document.getElementById('feedbackVerdict').textContent + ' '
                    + document.getElementById('trapTag').textContent;
        if (inBox.trim()) out.push(`${c.id}: the feedback box already holds text`);
        if (visible.includes(c.keyWhy.slice(0, 40))) out.push(`${c.id}: the right-answer line is on screen early`);
        c.wrong.forEach(w => {
          if (visible.includes(w.why.slice(0, 40))) out.push(`${c.id}: a distractor's explanation is on screen early`);
        });
        if (document.getElementById('feedback').classList.contains('show'))
          out.push(`${c.id}: the feedback box is open before an answer`);
      }
      return out;
    });
    bad.forEach(fail);
    okIfClean('no explanation, verdict or trap tag on screen before the answer, across all 24 cards');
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
               focusable: opts.every(b => b.tabIndex >= 0),
               /* each interactive thing needs a focus rule of ITS OWN: one rule
                  somewhere in the sheet is not a focus ring on this button */
               rings: ['.choice-btn', '.btn', '.seg button', '.link-btn'].filter(sel =>
                 [...document.styleSheets[0].cssRules].some(r =>
                   (r.selectorText || '').indexOf(sel + ':focus-visible') >= 0
                   && /outline:\s*\d/.test(r.style.cssText || ''))) };
    });
    if (!kb.allButtons) fail('an option is not a real button');
    if (!kb.typed) fail('an option button has no type, so it can submit something');
    if (!kb.focusable) fail('an option cannot be reached by tabbing');
    ['.choice-btn', '.btn', '.seg button', '.link-btn'].forEach(sel => {
      if (!kb.rings.includes(sel)) fail(`${sel} has no :focus-visible outline of its own`);
    });
    okIfClean('one file, no network, no storage, real buttons with a focus ring, and the series palette');
  }

  /* ----------------------------------------------------------------- 14 */
  sect(14, 'the prompts ask only what four options can answer');
  {
    const bad = [];
    C.forEach(c => {
      for (const rx of [/(?:^|\. )Show your work\.?$/, /(?:^|\. )Draw\b/, /(?:^|\. )Shade\b/,
                        /(?:^|\. )Label\b/, /(?:^|\. )Sketch\b/])
        if (rx.test(c.prompt)) bad.push(`${c.id}: "${c.prompt}"`);
      if (/,\s*(Make sure|Say|State)/.test(c.prompt)) bad.push(`${c.id}: a comma splice in the prompt`);
      c.prompt.split('. ').forEach(x => {
        if (x && /^[a-z]/.test(x)) bad.push(`${c.id}: a sentence starting lowercase`);
      });
    });
    bad.forEach(fail);
    okIfClean('no card asks a multiple-choice answer to draw, shade, label or show work');
  }

  /* ----------------------------------------------------------------- 15 */
  sect(15, 'nothing escapes the panel');
  {
    const probe = `() => {
      const g = document.getElementById('graph');
      /* a rotated label's x/y are its rotation anchor, not its box, so the flat
         test below cannot read it; the axis title is the only one */
      /* the painted box, not an estimate of it; a rotated label's x/y are its
         rotation anchor, so the axis title is read out of this list */
      return { texts: [...g.querySelectorAll('text')].filter(t => !t.getAttribute('transform'))
                 .map(t => { const b = t.getBBox(); return {
                 text: t.textContent, left: b.x, right: b.x + b.width,
                 top: b.y, bottom: b.y + b.height }; }),
               curves: [...g.querySelectorAll('.curve')].map(e => ({
                 cls: e.getAttribute('class'), clipped: !!e.getAttribute('clip-path') })) };
    }`;
    for (const c of C) {
      const a = (await onCard(c.id, probe)).after;
      a.curves.forEach(x => {
        if (!x.clipped) fail(`${c.id}: the ${x.cls} curve is not clipped to the plot box`);
      });
      a.texts.forEach(t => {
        if (t.left < -2 || t.right > GW + 2)
          fail(`${c.id}: "${t.text}" runs off the side `
             + `(${t.left.toFixed(0)}..${t.right.toFixed(0)} of 0..${GW})`);
        if (t.top < -2 || t.bottom > GH + 2)
          fail(`${c.id}: "${t.text}" runs off the top or bottom `
             + `(${t.top.toFixed(0)}..${t.bottom.toFixed(0)} of 0..${GH})`);
      });
      /* and no two painted labels may overlap each other */
      for (let i = 0; i < a.texts.length; i++)
        for (let j = i + 1; j < a.texts.length; j++) {
          const p = a.texts[i], q = a.texts[j];
          if (!(p.right <= q.left || q.right <= p.left || p.bottom <= q.top || q.bottom <= p.top))
            fail(`${c.id}: "${p.text}" and "${q.text}" are painted on top of each other`);
        }
      const names = a.texts.map(t => t.text);
      if (new Set(names).size !== names.length)
        fail(`${c.id}: a label is printed twice (${names.filter((x, i) => names.indexOf(x) !== i)})`);
    }
    okIfClean('every curve clipped to the plot box, and no label off the edge or printed twice');
  }

  await page.close();
  await browser.close();
  console.log('\n' + (fails ? `CURVES CHECK FAILED: ${fails} problem(s)` : 'CURVES CHECK PASSED'));
  process.exit(fails ? 1 : 0);
})();
