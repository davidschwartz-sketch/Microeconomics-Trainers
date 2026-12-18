/* The back button, across every trainer that has one.

   The feature exists so a student can see where they went wrong. It must not
   be a way to collect the mark a second time, so this drives each trainer the
   way a student trying to game it would: answer a step wrong, go forward, come
   back, and then try every route to re-answer it -- clicking the options,
   re-enabling them first, and calling the answer handler directly. The score
   has to sit still through all of it.

   Usage: node check-back.js [dir] */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = process.argv[2] || path.join(__dirname, '..');
const problems = [];
const fail = (f, m) => problems.push({ f, m });

(async () => {
  const browser = await chromium.launch();
  const files = fs.readdirSync(ROOT)
    .filter(f => f.endsWith('.html') && /backBtn/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')))
    .sort();
  if (!files.length) { console.log('\nno trainer has a back button -- nothing was checked\n'); process.exit(1); }

  let checked = 0;
  for (const f of files) {
    const url = 'file://' + path.join(ROOT, f);
    const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(url);
    await page.waitForTimeout(320);

    /* the running score, read from the page's own state rather than a badge */
    /* Read the score from the page's own state. Two shapes exist: an object
       {correct,total}, and a plain number with a separate `asked`. A file
       whose score cannot be read is reported, never passed -- comparing
       "unreadable" against "unreadable" would pass every trainer silently. */
    const readScore = () => page.evaluate(() => {
      try {
        if (typeof score === 'object' && score && 'correct' in score)
          return score.correct + '/' + score.total;
        if (typeof score === 'number')
          return score + '/' + (typeof asked === 'number' ? asked : '?');
      } catch (e) {}
      return null;
    });

    const firstDisabled = await page.evaluate(() => document.getElementById('backBtn').disabled);
    if (!firstDisabled) fail(f, 'Back is live on the opening step, where there is nowhere to go');

    /* answer the opening step wrong, as many times as the mode allows */
    const answerWrong = () => page.evaluate(() => {
      const bs = [...document.querySelectorAll('#optionsWrap button')].filter(b => !b.disabled);
      if (!bs.length) return false;
      /* the key is whichever option carries the correct class once revealed;
         before that, just avoid the first and hope -- two tries covers it */
      bs[bs.length - 1].click();
      return true;
    });
    await answerWrong(); await page.waitForTimeout(140);
    await answerWrong(); await page.waitForTimeout(200);

    const settled = await readScore();
    if (settled === null) { fail(f, 'the running score cannot be read, so this trainer is unchecked, not clean'); await page.close(); continue; }
    const nextOk = await page.evaluate(() => {
      const n = document.getElementById('nextBtn');
      return n && !n.disabled;
    });
    if (!nextOk) { fail(f, 'the opening step never settled, so the back button was not exercised'); await page.close(); continue; }

    const where = () => page.evaluate(() => {
      const el = document.getElementById('stepCount') || document.getElementById('progress');
      return (el && el.textContent.trim()) || (typeof stepIndex === 'number' ? 'i' + stepIndex
             : typeof sIndex === 'number' ? 'i' + sIndex
             : typeof sIdx === 'number' ? 'i' + sIdx : null);
    });
    const atAnswer = await where();
    await page.click('#nextBtn'); await page.waitForTimeout(240);
    const atNext = await where();
    await page.click('#backBtn'); await page.waitForTimeout(260);
    const atBack = await where();
    if (atAnswer === null) fail(f, 'cannot tell which step is showing, so navigation is unchecked');
    else {
      if (atNext === atAnswer) fail(f, 'Next did not move off the step, so Back was never exercised');
      if (atBack !== atAnswer) fail(f, `Back did not return to the step that was answered (${atAnswer} -> ${atNext} -> ${atBack})`);
    }

    const back = await page.evaluate(() => ({
      locked: [...document.querySelectorAll('#optionsWrap button')].every(b => b.disabled),
      nOpts: document.querySelectorAll('#optionsWrap button').length,
      note: ((document.getElementById('backNote') || document.getElementById('revisitNote')) || {}).textContent || '',
      feedback: (document.getElementById('feedback') || {}).className || '',
    }));
    if (!back.nOpts) fail(f, 'going back left no options on screen at all');
    if (!back.locked) fail(f, 'a revisited step left its options clickable');
    if (!/settled/i.test(back.note)) fail(f, 'nothing on screen says the revisited step is already settled');
    if (!/show/.test(back.feedback)) fail(f, 'a revisited step does not show the answer that was given');
    const afterBack = await readScore();
    if (afterBack !== settled) fail(f, `the score moved just by going back: ${settled} -> ${afterBack}`);

    /* now try to cheat it */
    await page.evaluate(() => {
      document.querySelectorAll('#optionsWrap button').forEach(b => { b.disabled = false; b.click(); });
    });
    await page.waitForTimeout(200);
    const afterClicks = await readScore();
    if (afterClicks !== settled)
      fail(f, `re-enabling and clicking the options on a revisited step moved the score: ${settled} -> ${afterClicks}`);

    await page.evaluate(() => {
      try { handleAnswer.apply(null, [currentProblem().steps[0], 0, document.querySelector('#optionsWrap button')]); } catch (e) {}
      try { handleAnswer(0, document.querySelector('#optionsWrap button')); } catch (e) {}
    });
    await page.waitForTimeout(200);
    const afterForce = await readScore();
    if (afterForce !== settled)
      fail(f, `calling the answer handler directly on a revisited step moved the score: ${settled} -> ${afterForce}`);

    for (const e of errs) fail(f, 'page error: ' + e);
    checked++;
    await page.close();
  }
  await browser.close();

  console.log(`\nback button checked on ${checked} of ${files.length} trainers\n`);
  if (!problems.length) { console.log('  all clear -- going back cannot move the score\n'); process.exit(0); }
  const by = {};
  for (const p of problems) (by[p.f] = by[p.f] || []).push(p.m);
  for (const f of Object.keys(by).sort()) {
    console.log(`  ${f}`);
    for (const m of by[f]) console.log(`      ${m}`);
  }
  console.log(`\n${problems.length} problem(s) across ${Object.keys(by).length} file(s).\n`);
  process.exit(1);
})();
