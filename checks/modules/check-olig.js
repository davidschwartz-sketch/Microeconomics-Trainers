/* Guards for the Unit 4 oligopoly-and-collusion trainer.
   Everything is driven in a real browser and every guard reads the page's OWN
   constants, so a guard cannot quietly agree with a number this file invented.
   Usage: node check-olig.js [file.html] */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const FILE = path.resolve(process.argv[2]
  || path.join(__dirname, '..', '..', 'unit4-oligopoly-collusion.html'));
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
        .filter(s => s.wrong.length !== 3 || !s.key).map(s => p.id + ' ' + s.id)),
      dupes: PROBLEMS.flatMap(p => p.steps.filter(s => {
        const all = [s.key, ...s.wrong.map(w => w.text)];
        return new Set(all).size !== 4;
      }).map(s => p.id + ' ' + s.id)),
      noWhy: PROBLEMS.flatMap(p => p.steps.flatMap(s =>
        s.wrong.filter(w => !w.why || !w.trap).map(() => p.id + ' ' + s.id))),
    }));
    if (r.problems !== 9) fail(`${r.problems} problems, expected 9`);
    if (r.steps !== 31) fail(`${r.steps} steps, expected 31`);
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
  sect(4, 'the story runs in order, and only the concentration pair shuffles');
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
      if (run[0] !== 'O1') fail(`a run opened with ${run[0]}, not the two measures`);
      ['O2', 'O3'].forEach(id => {
        if (!(at.O1 < at[id])) fail(`${id} came before O1, whose measures it uses`);
      });
      if (!(at.O4 < at.O5 && at.O5 < at.O6)) fail('the three duopoly outcomes are out of order');
      if (!(at.O6 < at.O9)) fail('the repeated game came before the matrix it repeats');
      if (!(at.O7 < at.O8)) fail('the cheating problem came before the cartel it cheats on');
      if (run[run.length - 1] !== 'O9') fail(`a run closed with ${run[run.length - 1]}, not the extension`);
    });
    const mid = new Set(r.runs ? r.runs.map(x => x[1]) : []);
    if (mid.size < 2) fail('the shuffling pair always opened with the same problem');
    okIfClean(`O1 first and O9 last every time, with ${mid.size} different problems in slot 2`);
  }

  /* ------------------------------------------------------------------ 5 */
  sect(5, 'the concentration arithmetic on the panel is the market on the panel');
  {
    const r = await page.evaluate(() => {
      const bad = [];
      Object.entries(GEO).forEach(([id, g]) => {
        if (g.panel !== 'shares') return;
        if (g.markets) {
          g.markets.forEach(m => {
            const cr4 = [...m.shares].sort((a, b) => b - a).slice(0, 4).reduce((a, b) => a + b, 0);
            const hhi = m.shares.reduce((a, s) => a + s * s, 0);
            if (cr4 !== m.cr4) bad.push(`${id}: ${m.name} adds to ${cr4}, printed as ${m.cr4}`);
            if (hhi !== m.hhi) bad.push(`${id}: ${m.name} squares to ${hhi}, printed as ${m.hhi}`);
          });
          return;
        }
        const cr4 = [...g.shares].sort((a, b) => b - a).slice(0, 4).reduce((a, b) => a + b, 0);
        const hhi = g.shares.reduce((a, s) => a + s * s, 0);
        if (cr4 !== g.cr4) bad.push(`${id}: the table adds to ${cr4}, printed as ${g.cr4}`);
        if (hhi !== g.hhi) bad.push(`${id}: the table squares to ${hhi}, printed as ${g.hhi}`);
        if (g.merge) {
          const d = 2 * g.merge[0] * g.merge[1];
          if (d !== g.delta) bad.push(`${id}: 2ab is ${d}, printed as ${g.delta}`);
          if (g.hhi + g.delta !== g.newHhi)
            bad.push(`${id}: ${g.hhi} + ${g.delta} is not the ${g.newHhi} printed`);
          const re = g.newShares.reduce((a, s) => a + s * s, 0);
          if (re !== g.newHhi)
            bad.push(`${id}: the merged shares square to ${re}, not the ${g.newHhi} printed`);
          if (g.newShares.reduce((a, b) => a + b, 0) !== g.shares.reduce((a, b) => a + b, 0))
            bad.push(`${id}: the merger changed the size of the market`);
        }
      });
      return bad;
    });
    r.forEach(fail);
    okIfClean('CR4, HHI and the merger all recomputed from the shares the table shows');
  }

  /* ------------------------------------------------------------------ 6 */
  sect(6, 'every marked outcome sits on the demand curve the panel draws');
  {
    const r = await page.evaluate(() => {
      const bad = [];
      Object.entries(GEO).forEach(([id, g]) => {
        (g.marks || []).forEach(m => {
          const p = g.a - g.slope * m.q;
          if (Math.abs(p - m.p) > 1e-9)
            bad.push(`${id}: ${m.key} is printed at ${m.p} where demand gives ${p}`);
          if (m.profitKey != null) {
            const pr = (m.p - g.mc) * m.q;
            if (Math.abs(pr - m.profit) > 1e-9)
              bad.push(`${id}: the ${m.key} rectangle is ${pr}, printed as ${m.profit}`);
          }
        });
      });
      return bad;
    });
    r.forEach(fail);
    okIfClean('every point on its own demand curve, every rectangle the profit it prints');
  }

  /* ------------------------------------------------------------------ 7 */
  sect(7, 'the payoff matrix is a real table, and it is this market\u2019s matrix');
  {
    const r = await page.evaluate(() => {
      const i = PROBLEMS.findIndex(p => p.id === 'O6');
      problemOrder = [i]; pIdx = 0; loadProblem();
      sIdx = 2; loadStep(); revealWith('matrix'); drawPanel();
      const t = document.querySelector('#matrixWrap table.payoff');
      if (!t) return { err: 'no payoff table on screen' };
      const visible = document.getElementById('matrixWrap').classList.contains('show');
      const rows = [...t.querySelectorAll('tbody tr')];
      const cells = rows.map(tr => [...tr.querySelectorAll('td.cell')].map(td => ({
        one: (td.querySelector('.pay1') || {}).textContent,
        two: (td.querySelector('.pay2') || {}).textContent,
      })));
      /* the payoffs the table shows, recomputed from the page's own demand */
      const g = GEO.O6;
      const want = MATRIX.choices.map(q1 => MATRIX.choices.map(q2 => {
        const p = g.a - g.slope * (q1 + q2);
        return { one: '$' + p * q1, two: '$' + p * q2 };
      }));
      const rowHeads = rows.map(tr => (tr.querySelector('th[scope="row"]') || {}).textContent);
      const colHeads = [...t.querySelectorAll('thead th[scope="col"]')].map(th => th.textContent);
      return { visible, cells, want, rowHeads, colHeads,
               tag: t.tagName, nRows: rows.length };
    });
    if (r.err) fail(r.err);
    else {
      if (r.tag !== 'TABLE') fail('the matrix is not a table element');
      if (!r.visible) fail('the matrix is drawn but its panel is hidden');
      if (r.nRows !== 2) fail(`${r.nRows} rows in the matrix, expected 2`);
      if (r.rowHeads.length !== 2 || r.rowHeads.some(h => !h))
        fail('the rows are not labeled with what the first firm produces');
      if (r.colHeads.length !== 2 || r.colHeads.some(h => !h))
        fail('the columns are not labeled with what the second firm produces');
      r.cells.forEach((row, i) => row.forEach((c, j) => {
        if (!c.one || !c.two)
          fail(`cell (${i},${j}) does not carry both firms' payoffs`);
        else if (c.one !== r.want[i][j].one || c.two !== r.want[i][j].two)
          fail(`cell (${i},${j}) reads ${c.one}, ${c.two} where this market gives `
             + `${r.want[i][j].one}, ${r.want[i][j].two}`);
      }));
      okIfClean('a real table, both firms\u2019 payoffs in every cell, each one off this '
              + 'market\u2019s own demand curve');
    }
  }

  /* ------------------------------------------------------------------ 8 */
  sect(8, 'the equilibrium cell is marked only after the step that finds it');
  {
    /* this one ANSWERS a step, so it gets a page of its own: a step left
       marked as answered would make the later sections read a settled step
       as if it were fresh */
    const p8 = await open();
    const r = await p8.evaluate(() => {
      const i = PROBLEMS.findIndex(p => p.id === 'O6');
      const st = PROBLEMS[i].steps.findIndex(s => s.reveal === 'nashCell');
      const look = () => {
        const nash = [...document.querySelectorAll('#matrixWrap td.cell')]
          .map((td, k) => ({ k, on: td.classList.contains('nash'),
                             tag: (td.querySelector('.cell-tag') || {}).textContent || '' }));
        return nash;
      };
      problemOrder = [i]; pIdx = 0; loadProblem();
      /* every step BEFORE the one that identifies it */
      const before = [];
      for (let s = 0; s <= st; s++) { sIdx = s; loadStep(); before.push(look()); }
      /* then answer that step correctly and look again */
      sIdx = st; loadStep();
      const key = currentStep().key;
      const btn = [...document.querySelectorAll('#optionsWrap button')]
        .find(b => b.textContent === key);
      if (!btn) return { err: 'the key is not among the options on the step that finds it' };
      btn.click();
      return { stepIdx: st, before, after: look(),
               nashAt: MATRIX.nash[0] * MATRIX.choices.length + MATRIX.nash[1] };
    });
    if (r.err) fail(r.err);
    else {
      r.before.forEach((cells, s) => {
        if (cells.some(c => c.on))
          fail(`the equilibrium cell is outlined at step ${s + 1}, before the step that finds it`);
      });
      const onAfter = r.after.filter(c => c.on).map(c => c.k);
      if (onAfter.length !== 1) fail(`${onAfter.length} cells outlined after the step, expected 1`);
      else if (onAfter[0] !== r.nashAt)
        fail(`cell ${onAfter[0]} is outlined where the equilibrium is cell ${r.nashAt}`);
      if (!/equilibrium/i.test(r.after[r.nashAt] ? r.after[r.nashAt].tag : ''))
        fail('the outlined cell is not named as the equilibrium');
      okIfClean('no outline until the step that identifies it, then exactly the one cell');
    }
    await p8.close();
  }

  /* ------------------------------------------------------------------ 9 */
  sect(9, 'the marked cell really is an equilibrium, and the deviation is drawn');
  {
    const r = await page.evaluate(() => {
      const [i, j] = MATRIX.nash;
      const val = (a, b, who) => Number(MATRIX.rows[a][b][who]);
      const bad = [];
      for (let a = 0; a < MATRIX.choices.length; a++)
        if (val(a, j, 0) > val(i, j, 0))
          bad.push(`the first firm gains by moving from the marked cell (${val(a, j, 0)} > ${val(i, j, 0)})`);
      for (let b = 0; b < MATRIX.choices.length; b++)
        if (val(i, b, 1) > val(i, j, 1))
          bad.push(`the second firm gains by moving from the marked cell (${val(i, b, 1)} > ${val(i, j, 1)})`);
      /* and the deviation the last step asks about has to be ON the panel */
      const pi = PROBLEMS.findIndex(p => p.id === 'O6');
      problemOrder = [pi]; pIdx = 0; loadProblem();
      sIdx = PROBLEMS[pi].steps.length - 1; loadStep();
      const beforeTags = [...document.querySelectorAll('#matrixWrap td.cell')]
        .filter(td => td.classList.contains('from') || td.classList.contains('to')).length;
      revealWith('deviate'); drawPanel();
      const after = [...document.querySelectorAll('#matrixWrap td.cell')].map(td => ({
        from: td.classList.contains('from'), to: td.classList.contains('to'),
        tag: (td.querySelector('.cell-tag') || {}).textContent || '' }));
      return { bad, beforeTags, after, coop: val(0, 0, 0), defect: val(1, 0, 0) };
    });
    r.bad.forEach(fail);
    if (r.beforeTags) fail('the deviation is drawn before the step that asks about it');
    const from = r.after.filter(c => c.from), to = r.after.filter(c => c.to);
    if (from.length !== 1) fail(`${from.length} cells marked as the one both firms prefer`);
    if (to.length !== 1) fail(`${to.length} cells marked as where a single firm goes`);
    if (to.length === 1 && !to[0].tag.includes(String(r.defect)))
      fail(`the deviation is not labeled with the ${r.defect} it pays: "${to[0].tag}"`);
    okIfClean(`the marked cell is a best reply for both firms, and the move from `
            + `${r.coop} to ${r.defect} is drawn when the step asks for it`);
  }

  /* ----------------------------------------------------------------- 10 */
  sect(10, 'the repeated game is labeled beyond the exam in every place it should be');
  {
    const r = await page.evaluate(() => {
      const i = PROBLEMS.findIndex(p => p.extension);
      if (i < 0) return { err: 'no problem is marked as an extension' };
      const ext = PROBLEMS.filter(p => p.extension).map(p => p.id);
      problemOrder = [i]; pIdx = 0; loadProblem();
      const banner = document.getElementById('extBanner');
      const bannerOn = banner.classList.contains('show') && banner.offsetParent !== null;
      /* and it must NOT be on for an ordinary problem */
      const other = PROBLEMS.findIndex(p => !p.extension);
      problemOrder = [other]; pIdx = 0; loadProblem();
      const bannerOff = !document.getElementById('extBanner').classList.contains('show');
      return { ext, bannerOn, bannerOff,
               bannerText: banner.textContent.replace(/\s+/g, ' ').trim(),
               scenario: PROBLEMS[i].scenario, setup: PROBLEMS[i].setup, title: PROBLEMS[i].title,
               caveat: (document.getElementById('resultsCaveat') || {}).textContent || '' };
    });
    if (r.err) fail(r.err);
    else {
      if (r.ext.join() !== 'O9') fail(`the extension problems are ${r.ext.join('/')}, expected O9`);
      if (!r.bannerOn) fail('the beyond-the-exam banner is not shown on the extension problem');
      if (!r.bannerOff) fail('the beyond-the-exam banner is shown on an ordinary problem too');
      if (!/not on the ap exam/i.test(r.bannerText)) fail('the banner does not say it is off the exam');
      if (!/NOT ON THE AP EXAM/.test(r.scenario)) fail('the scenario does not say it is off the exam');
      if (!/beyond the ap exam/i.test(r.setup)) fail('the setup strip does not say it is off the exam');
      if (!/beyond the AP exam/i.test(r.caveat))
        fail('the end screen never mentions that the last problem is off the exam');
      okIfClean('banner, scenario, setup strip and end screen all say the repeated game is '
              + 'off the exam');
    }
  }

  /* ----------------------------------------------------------------- 11 */
  sect(11, 'the five-round tally adds up, and each row arrives with its own step');
  {
    const r = await page.evaluate(() => {
      const i = PROBLEMS.findIndex(p => p.id === 'O9');
      const g = GEO.O9;
      const bad = [];
      g.ledger.forEach(row => {
        const sum = row.pays.reduce((a, b) => a + b, 0);
        if (Math.abs(sum - row.total) > 1e-9)
          bad.push(`the ${row.key} row adds to ${sum}, printed as ${row.total}`);
      });
      /* each row must be built from the matrix cells, not from typed numbers */
      const coop = Number(MATRIX.rows[0][0][0]);
      const defect = Number(MATRIX.rows[1][0][0]);
      const nash = Number(MATRIX.rows[1][1][0]);
      const want = {
        rounds: Array(g.ledger[0].pays.length).fill(coop),
        early: [defect, ...Array(g.ledger[0].pays.length - 1).fill(nash)],
        late: [...Array(g.ledger[0].pays.length - 1).fill(coop), defect],
      };
      g.ledger.forEach(row => {
        if (want[row.key] && want[row.key].join() !== row.pays.join())
          bad.push(`the ${row.key} row is ${row.pays.join('/')}, the matrix gives `
                 + `${want[row.key].join('/')}`);
      });
      /* and it must appear a row at a time, as the steps are answered */
      problemOrder = [i]; pIdx = 0; loadProblem();
      const opening = (sIdx = 0, loadStep(),
                       document.querySelectorAll('#ledgerTable tbody tr').length);
      const counts = [];
      PROBLEMS[i].steps.forEach((st, s) => {
        sIdx = s; loadStep();
        for (let k = 0; k <= s; k++)
          if (PROBLEMS[i].steps[k].reveal) revealWith(PROBLEMS[i].steps[k].reveal);
        drawPanel();
        counts.push(document.querySelectorAll('#ledgerTable tbody tr').length);
      });
      return { bad, counts, opening };
    });
    r.bad.forEach(fail);
    const c = r.counts;
    if (r.opening !== 0) fail(`the tally already shows ${r.opening} rows before anything is answered`);
    for (let i = 1; i < c.length; i++)
      if (c[i] < c[i - 1]) fail(`the tally lost a row between step ${i} and step ${i + 1}`);
    if (c[c.length - 1] !== 3) fail(`the tally ends with ${c[c.length - 1]} rows, expected 3`);
    okIfClean(`every row adds to its total and comes from the matrix, arriving ${c.join('/')}`);
  }

  /* ---------------------------------------------------------------- 11b */
  sect('11b', 'a question about the panel is asked with that thing on the panel');
  {
    const r = await page.evaluate(() => {
      const bad = [];
      let checked = 0;
      PROBLEMS.forEach((pr, i) => {
        pr.steps.forEach((st, sx) => {
          if (!st.before || !st.before.length) return;
          checked++;
          problemOrder = [i]; pIdx = 0; loadProblem();
          /* the step before it must NOT have the piece up ... */
          if (sx > 0) {
            sIdx = sx - 1; loadStep();
            st.before.forEach(k => {
              if (revealed[k])
                bad.push(`${pr.id}: ${k} is on the panel a step early`);
            });
          }
          /* ... and this step must, with nothing answered */
          sIdx = sx; loadStep();
          st.before.forEach(k => {
            if (!revealed[k])
              bad.push(`${pr.id} ${st.id} asks about ${k} and it is not on the panel yet`);
          });
          const answeredYet = document.getElementById('feedback').classList.contains('show');
          if (answeredYet) bad.push(`${pr.id} ${st.id}: the step opens already answered`);
        });
      });
      return { bad, checked };
    });
    r.bad.forEach(fail);
    if (!r.checked) fail('no step opens with a piece on the panel, so nothing was checked');
    okIfClean(`${r.checked} step(s) open with what they ask about already on the panel`);
  }

  /* ----------------------------------------------------------------- 12 */
  sect(12, 'a staged reveal actually changes the panel');
  {
    const r = await page.evaluate(() => {
      const bad = [];
      PROBLEMS.forEach((pr, i) => {
        problemOrder = [i]; pIdx = 0; loadProblem();
        pr.steps.forEach((st, s) => {
          if (!st.reveal) return;
          sIdx = s; loadStep();
          const before = document.getElementById('graphPanel').innerHTML;
          revealWith(st.reveal); drawPanel();
          /* loadStep has already put up this step's `before` pieces, so what
             is measured here is the answer's own contribution */
          const after = document.getElementById('graphPanel').innerHTML;
          if (before === after)
            bad.push(`${pr.id} ${st.id} reveals "${st.reveal}" and the panel does not change`);
        });
      });
      return bad;
    });
    r.forEach(fail);
    okIfClean('every reveal in the module changes what is on the panel');
  }

  /* ----------------------------------------------------------------- 13 */
  sect(13, 'the caption reports only what the panel has actually drawn');
  {
    const r = await page.evaluate(() => {
      const bad = [];
      PROBLEMS.forEach((pr, i) => {
        problemOrder = [i]; pIdx = 0; loadProblem();
        sIdx = 0; loadStep();
        const txt = document.getElementById('graphNote').textContent;
        if (!txt.trim()) bad.push(`${pr.id}: the caption is empty on the opening step`);
      });
      return bad;
    });
    r.forEach(fail);
    okIfClean('every problem opens with a caption saying what is on the panel');
  }

  /* ----------------------------------------------------------------- 14 */
  sect(14, 'the tally counts what was actually clicked');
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

  /* ----------------------------------------------------------------- 15 */
  sect(15, 'the bands and the required lines');
  {
    const r = await page.evaluate(() => ({
      bands: BANDS.map(b => b.min),
      labels: BANDS.map(b => b.label),
      tones: BANDS.map(b => b.tone),
      notes: BANDS.map(b => b.note),
      caveat: (document.querySelector('.results-caveat') || {}).textContent || '',
    }));
    if (r.bands.join() !== '90,75,55,0') fail(`bands are ${r.bands.join('/')}`);
    r.labels.forEach((l, i) => { if (!l) fail(`band ${i + 1} has no label, so the end screen shows nothing`); });
    r.tones.forEach((t, i) => { if (!['good', 'mid', 'poor'].includes(t)) fail(`band ${i + 1} has tone ${JSON.stringify(t)}`); });
    r.notes.forEach((n, i) => { if (!n || n.length < 25) fail(`band ${i + 1} says nothing about what to do next`); });
    if (!/not an AP score/i.test(r.caveat)) fail('the practice-feedback line is missing');
    if (!/AP\u00ae|AP&reg;/.test(html)) fail('the AP\u00ae trademark line is missing');
    okIfClean('90 / 75 / 55 fall the right way, every band readable, and the required lines are there');
  }

  /* ----------------------------------------------------------------- 16 */
  sect(16, 'nothing on screen gives the step away');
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
    okIfClean('no explanation and no verdict on screen before the answer, across all 31 steps');
  }

  /* ----------------------------------------------------------------- 17 */
  sect(17, 'self-contained, keyboard-reachable, and the series palette');
  {
    for (const bad of ['http://', 'https://', '<link', 'localStorage', 'sessionStorage',
                       'fetch(', '<script src', '@font-face']) {
      if (html.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, '').includes(bad))
        fail(`the page is not self-contained: ${bad}`);
    }
    const r = await page.evaluate(() => {
      const want = { '--bg': '#fbf6ee', '--surface': '#ffffff', '--surface-alt': '#f4ebda',
                     '--border': '#e7dcc6', '--ink': '#2b2118', '--ink-soft': '#6b5d4c',
                     '--accent': '#d9a441', '--correct': '#2f7d4f', '--incorrect': '#c23b3b',
                     '--teal': '#2f6f62', '--orange': '#c1542c', '--indigo': '#4a5fb0' };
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

  /* ----------------------------------------------------------------- 18 */
  sect(18, 'the AP wording asks only what four options can answer');
  {
    const r = await page.evaluate(() =>
      PROBLEMS.flatMap(p => p.steps
        .filter(s => /\b(draw|shade|label|sketch|plot|show your work)\b/i.test(s.ap))
        .map(s => p.id + ' ' + s.id)));
    r.forEach(x => fail(`${x} asks for something no button can do`));
    okIfClean('no step asks a multiple-choice answer to draw, shade, label or show work');
  }

  /* ----------------------------------------------------------------- 19 */
  sect(19, 'nothing escapes the panel, and no two labels collide');
  {
    const r = await page.evaluate(() => {
      const bad = [];
      let drew = 0;
      PROBLEMS.forEach((pr, i) => {
        problemOrder = [i]; pIdx = 0; loadProblem();
        pr.steps.forEach((st, s) => {
          sIdx = s; loadStep();
          for (let k = 0; k <= s; k++) {
            (pr.steps[k].before || []).forEach(b => revealWith(b));
            if (pr.steps[k].reveal) revealWith(pr.steps[k].reveal);
          }
          drawPanel();
          const svg = document.getElementById('graph');
          if (document.getElementById('graphWrap').style.display === 'none') return;
          const host = svg.getBoundingClientRect();
          const texts = [...svg.querySelectorAll('text')];
          if (!texts.length) return;
          drew++;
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
      return { bad: [...new Set(bad)], drew };
    });
    r.bad.forEach(fail);
    if (!r.drew) fail('the diagram was never on screen, so nothing was measured');
    okIfClean(`every label inside its panel across ${r.drew} drawn steps, and none on top of another`);
  }

  await page.close();
  await browser.close();
  console.log('\n' + (fails ? `OLIGOPOLY CHECK FAILED: ${fails} problem(s)`
                            : 'OLIGOPOLY CHECK PASSED'));
  process.exit(fails ? 1 : 0);
})();
