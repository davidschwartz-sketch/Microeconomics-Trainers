/* The end screen, on every trainer, reached the way a student reaches it.

   A trainer's last screen is the only part a student is guaranteed to read,
   and the brief fixes what it must carry: the score, a performance band, the
   line saying this is practice feedback rather than an AP score prediction,
   and the College Board trademark note. None of that can be checked by
   reading the source: two trainers once shipped a BANDS table the end screen
   could not read, so the band and its note rendered as empty strings while
   the HTML still "contained" everything. This plays each trainer through to
   the end and reads what is actually on the screen.

   A trainer whose end screen cannot be reached is REPORTED, never passed:
   an unreachable screen is unchecked, not clean.

   Usage: node check-end.js [dir] */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = process.argv[2] || path.join(__dirname, '..');
/* the three general trainers are not AP-specific and carry no AP(R) note */
const GENERAL = new Set(['comparative-advantage-trainer.html',
  'marginal-analysis-trainer.html', 'shift-or-slide.html']);
const TONES = ['good', 'mid', 'poor'];

const problems = [];
const fail = (f, m) => problems.push({ f, m });

(async () => {
  const browser = await chromium.launch();
  const files = fs.readdirSync(ROOT)
    .filter(f => f.endsWith('.html') && f !== 'index.html')
    .filter(f => /id="resultsPanel"/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')))
    .sort();
  if (!files.length) {
    console.log('\nno trainer has an end screen -- nothing was checked\n');
    process.exit(1);
  }

  let checked = 0;
  for (const f of files) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto('file://' + path.join(ROOT, f));
    await page.waitForTimeout(260);

    /* Play it through: answer whatever is on screen, then move on. Which
       answer is picked does not matter here -- every band is reachable and
       only the SHAPE of the end screen is under test. */
    let reached = false;
    for (let i = 0; i < 600 && !reached; i++) {
      reached = await page.evaluate(() => {
        const r = document.getElementById('resultsPanel');
        return !!r && r.classList.contains('show');
      });
      if (reached) break;
      await page.evaluate(() => {
        const live = b => b && !b.disabled && b.offsetParent !== null;
        const wrap = document.getElementById('optionsWrap')
                  || document.getElementById('predictButtons');
        let opts = wrap ? [...wrap.querySelectorAll('button')].filter(live) : [];
        if (!opts.length)
          opts = [...document.querySelectorAll('.choice-btn, .predict-btn, .option-btn, .opt')]
                   .filter(live);
        if (opts.length) { opts[0].click(); return; }
        const n = document.getElementById('nextBtn');
        if (live(n)) n.click();
      });
      await page.waitForTimeout(45);
      await page.evaluate(() => {
        const n = document.getElementById('nextBtn');
        if (n && !n.disabled && n.offsetParent !== null) n.click();
      });
      await page.waitForTimeout(45);
    }

    if (!reached) {
      fail(f, 'the end screen was never reached, so this trainer is unchecked, not clean');
      await page.close();
      continue;
    }
    checked++;

    const seenOnScreen = await page.evaluate(() => {
      const txt = id => {
        const e = document.getElementById(id);
        return e ? e.textContent.replace(/\s+/g, ' ').trim() : null;
      };
      const panel = document.getElementById('resultsPanel');
      return {
        band: txt('resultsBand'),
        tone: (document.getElementById('resultsBand') || {}).className || '',
        score: txt('resultsScore'),
        note: txt('resultsNote'),
        /* the disclaimers as RENDERED, so a line split across source lines
           still reads as one sentence */
        prose: panel.textContent.replace(/\s+/g, ' ').trim(),
      };
    });

    if (errs.length) fail(f, 'the page threw on the way to the end: ' + errs[0]);

    const bad = v => v === null || v === '' || /undefined|null|NaN/.test(v);
    if (bad(seenOnScreen.band))
      fail(f, 'the performance band is blank on the end screen (read: ' + JSON.stringify(seenOnScreen.band) + ')');
    if (!TONES.some(t => new RegExp('(^| )' + t + '( |$)').test(seenOnScreen.tone)))
      fail(f, 'the band carries no tone class, so it is not colored: ' + JSON.stringify(seenOnScreen.tone));
    if (bad(seenOnScreen.score) || !/\d+\s*\/\s*\d+/.test(seenOnScreen.score))
      fail(f, 'the score does not read as a score: ' + JSON.stringify(seenOnScreen.score));
    if (bad(seenOnScreen.note) || seenOnScreen.note.length < 25)
      fail(f, 'the band says nothing about what to do next: ' + JSON.stringify(seenOnScreen.note));
    /* the library words this two ways -- "This is practice feedback, not an
       AP score prediction" on the newer trainers, and "they are not an AP
       score prediction" on the older ones. Both make the same promise, so
       the check is on the promise rather than on one phrasing of it. The
       three general trainers are not AP-specific and carry neither. */
    if (!GENERAL.has(f) && !/not an AP score prediction/i.test(seenOnScreen.prose))
      fail(f, 'the end screen never says the result is not an AP score prediction');
    if (!GENERAL.has(f) && !/AP.{0,3} is a trademark registered by the College Board/i.test(seenOnScreen.prose))
      fail(f, 'the end screen carries no College Board trademark note');

    await page.close();
  }
  await browser.close();

  console.log('\nEND SCREEN');
  console.log('  %d trainers played through to the end', checked);
  if (!checked) { console.log('  nothing was checked'); process.exit(1); }
  if (problems.length) {
    console.log('\n  %d problem(s):', problems.length);
    problems.forEach(p => console.log('   - %s: %s', p.f, p.m));
    process.exit(1);
  }
  console.log('  score, band, band note and both disclaimers present on every one');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
