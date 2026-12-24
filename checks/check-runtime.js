/* Runtime guards, driven in a real browser against every trainer.

   Everything here needs the page actually running: a network request only
   happens when something asks for one, a palette token only resolves once the
   CSS has cascaded, and a shuffle only proves itself across repeated loads.

   Feature-detected throughout. The library spans months of work and the older
   trainers have no mode toggle and no trap tally; a check that does not apply
   is reported as "n/a", never as a pass, so an inapplicable check can never
   be mistaken for a clean one.

   Usage: node check-runtime.js [dir] */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = process.argv[2] || path.join(__dirname, '..');
const PALETTE = {
  '--bg': '#FBF6EE', '--surface': '#FFFFFF', '--surface-alt': '#F4EBDA',
  '--border': '#E7DCC6', '--ink': '#2B2118', '--ink-soft': '#6B5D4C',
  '--accent': '#D9A441', '--correct': '#2F7D4F', '--correct-soft': '#E5F2E9',
  '--incorrect': '#C23B3B', '--incorrect-soft': '#FBEAEA',
};
/* Three trainers are general-skills practice, not AP-topic drills, so the
   AP(R) disclaimer does not apply to them. Everything else in this file does. */
const GENERAL = new Set([
  'comparative-advantage-trainer.html',
  'marginal-analysis-trainer.html',
  'shift-or-slide.html',
]);
const hex = s => (s || '').trim().toLowerCase().replace(/\s/g, '');
const problems = [];
let na = 0, passed = 0;
const fail = (f, m) => problems.push({ f, m });

(async () => {
  const browser = await chromium.launch();
  const files = fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).sort();

  for (const f of files) {
    const url = 'file://' + path.join(ROOT, f);
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const net = [], errs = [];
    const page = await browser.newPage({ viewport: { width: 1240, height: 1100 } });
    page.on('pageerror', e => errs.push('page error: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    page.on('request', r => { if (!r.url().startsWith('file://')) net.push(r.url()); });
    await page.goto(url);
    await page.waitForTimeout(260);

    /* ---- 1. self-contained ---- */
    for (const u of net) fail(f, `network request: ${u}`);
    const ext = await page.evaluate(() => {
      const bad = [];
      document.querySelectorAll('script[src]').forEach(s => bad.push('script ' + s.getAttribute('src')));
      document.querySelectorAll('link[href]').forEach(l => {
        const h = l.getAttribute('href');
        if (l.rel !== 'icon' || /^https?:/.test(h)) bad.push('link ' + h);
      });
      return bad.filter(b => /^(script|link)\s+https?:|\/\//.test(b));
    });
    for (const e of ext) fail(f, `external resource: ${e}`);
    if (/@import\s+url\(\s*['"]?https?:/i.test(src)) fail(f, 'CSS @import of a remote stylesheet');
    if (/\blocalStorage\b|\bsessionStorage\b|document\.cookie/.test(src))
      fail(f, 'uses browser storage (the brief forbids localStorage/cookies)');

    /* ---- 2. no errors on load ---- */
    for (const e of errs) fail(f, e);

    /* ---- 3. the series palette, resolved from the live page ---- */
    const vars = await page.evaluate(names => {
      const cs = getComputedStyle(document.documentElement);
      const out = {};
      for (const n of names) out[n] = cs.getPropertyValue(n);
      return out;
    }, Object.keys(PALETTE));
    let palChecked = 0;
    for (const [k, want] of Object.entries(PALETTE)) {
      const got = hex(vars[k]);
      if (!got) continue;            /* token not used by this page */
      palChecked++;
      if (got !== hex(want)) fail(f, `palette ${k} is ${got}, the series value is ${hex(want)}`);
    }
    if (!palChecked) fail(f, 'defines none of the series palette tokens');

    /* ---- 4. shuffle on load ---- */
    const orderOf = async p => p.evaluate(() => {
      const sel = ['.choice-btn', '.option', '.opt', '[data-opt]', '#optionsWrap button', '.options button']
        .map(s => Array.from(document.querySelectorAll(s))).find(a => a.length >= 2);
      return sel ? sel.map(e => (e.textContent || '').trim().slice(0, 40)).join('|') : null;
    });
    const first = await orderOf(page);
    if (first === null) { na++; }
    else {
      const seen = new Set([first]);
      for (let i = 0; i < 6 && seen.size < 2; i++) {
        const p2 = await browser.newPage({ viewport: { width: 1240, height: 1100 } });
        await p2.goto(url); await p2.waitForTimeout(200);
        const o = await orderOf(p2); if (o) seen.add(o);
        await p2.close();
      }
      if (seen.size < 2) fail(f, 'seven loads produced one option order -- nothing is being shuffled');
      else passed++;
    }

    /* ---- 5. keyboard reachability ---- */
    const kb = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const unreachable = btns.filter(b => b.tabIndex < 0 && !b.disabled).length;
      return { n: btns.length, unreachable, links: document.querySelectorAll('a[href]').length };
    });
    /* the hub is a page of link cards, not buttons -- either is reachable */
    if (!kb.n && !kb.links) fail(f, 'nothing focusable on the page at all');
    else if (kb.unreachable) fail(f, `${kb.unreachable} button(s) removed from tab order`);
    /* Whether keyboard focus is VISIBLE, measured rather than grepped.
       Most of the library defines no focus rule at all and is perfectly fine,
       because the browser's own ring still applies -- so "the source never
       says focus" is not the bug. The bug is suppressing the default ring
       without putting anything back, and the only way to tell them apart is
       to focus something and look at it. */
    const ring = await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll('button')).find(x => !x.disabled);
      if (!b) return null;
      const read = () => { const c = getComputedStyle(b); return c.outlineStyle + '|' + c.outlineWidth + '|' + c.outlineColor + '|' + c.boxShadow + '|' + c.borderColor; };
      b.blur(); const before = read();
      b.focus(); const after = read();
      const c = getComputedStyle(b);
      const hasRing = (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0) || c.boxShadow !== 'none';
      return { changed: before !== after, hasRing };
    });
    if (ring && !ring.changed && !ring.hasRing)
      fail(f, 'focusing a button changes nothing on screen -- the default ring is suppressed with no replacement');

    /* ---- 6. the two required lines (feature-detected) ---- */
    const text = await page.evaluate(() => document.body.innerText);
    const hasEnd = /\bscore\b|performance|you got|band/i.test(text) || /BANDS\s*=/.test(src);
    if (hasEnd) {
      /* Collapse whitespace first. The phrase wraps across a source line in
         several trainers ("not an\n    AP score prediction"), and testing the
         raw source reported two files as missing a line they already carried.
         Matching prose in HTML means matching it the way it renders. */
      const flat = src.replace(/\s+/g, ' ');
      /* the trademark is written three ways across the library: the literal
         character, and both HTML entity forms. All three are the disclaimer. */
      if (!GENERAL.has(f) && !/AP\u00ae|AP&reg;|AP&#174;/.test(flat))
        fail(f, 'no AP\u00ae trademark disclaimer');
      if (!GENERAL.has(f) && !/not an AP score/i.test(flat))
        fail(f, 'missing the "not an AP score prediction" line');
    } else na++;

    /* ---- 7. mode toggle wording (feature-detected) ---- */
    if (/Helpful Review/.test(src)) {
      if (!/AP Exam Difficulty|AP-style/.test(src))
        fail(f, '"Helpful Review" has no matching "AP Exam Difficulty" / "AP-style" label');
      if (/AP Exam Difficulity|AP exam difficulty/.test(src))
        fail(f, 'mode label is not spelled exactly "AP Exam Difficulty"');
    } else na++;

    /* ---- 8. nothing escapes its panel ---- */
    const spill = await page.evaluate(() => {
      const out = [];
      for (const svg of document.querySelectorAll('svg')) {
        const vb = svg.viewBox && svg.viewBox.baseVal;
        if (!vb || !vb.width) continue;
        /* Measure what the browser actually PAINTS, not the element's own
           local box. getBBox() ignores the element's transform, so a y-axis
           label drawn at x=14 and then rotate(-90)'d reports a box starting
           at x=-31 and reads as escaping the panel while rendering neatly
           inside it. Client rects are post-transform, so they answer the
           question actually being asked: is anything visibly outside? */
        const host = svg.getBoundingClientRect();
        if (!host.width || !host.height) continue;
        /* Only what a student can actually SEE. These pages park the
           not-yet-revealed pieces (a shifted curve's D'/S' label, a marker
           for a later step) off to one side at opacity 0 and fade them in
           when the step arrives. Measuring those reports an overhang for
           something nobody is looking at. */
        const visible = el => {
          for (let n = el; n && n !== document.body; n = n.parentElement) {
            const c = getComputedStyle(n);
            if (c.display === 'none' || c.visibility === 'hidden' || parseFloat(c.opacity) === 0) return false;
          }
          return true;
        };
        for (const el of svg.querySelectorAll('text, rect, circle, line, path, polygon')) {
          let b; try { b = el.getBoundingClientRect(); } catch (e) { continue; }
          if (!b.width && !b.height) continue;
          if (!visible(el)) continue;
          /* An element under a clip-path cannot paint outside it, whatever its
             own geometry says -- these pages deliberately run a curve well past
             the plot box and let the clip trim it. getBoundingClientRect()
             reports the untrimmed bounds, so measuring one of these reports a
             283px overhang for a line that renders exactly to the panel edge.
             Whether the clip region itself is right is the module checkers'
             job; it is not something this box can answer. */
          if (el.getAttribute('clip-path') || getComputedStyle(el).clipPath !== 'none') continue;
          const pad = 2;
          if (b.left < host.left - pad || b.top < host.top - pad ||
              b.right > host.right + pad || b.bottom > host.bottom + pad)
            out.push(`${el.tagName}${el.textContent ? ' "' + el.textContent.trim().slice(0, 22) + '"' : ''} ` +
              `overhangs by ${Math.round(Math.max(host.left - b.left, host.top - b.top, b.right - host.right, b.bottom - host.bottom))}px`);
        }
      }
      return out.slice(0, 4);
    });
    for (const s of spill) fail(f, `drawn outside the panel: ${s}`);

    /* ---- 9. it fits a phone ----
       A table inside a CSS grid item is the usual way this breaks: a grid item
       is min-width:auto by default, so a wide table pushes the whole PAGE
       sideways rather than scrolling inside its own panel. Measured at 390px,
       the narrow end of the phones students actually bring to class. */
    await page.setViewportSize({ width: 390, height: 900 });
    await page.waitForTimeout(140);
    const phone = await page.evaluate(() => {
      const doc = document.documentElement;
      if (doc.scrollWidth <= window.innerWidth + 1) return null;
      /* name the widest thing that is not itself a scrolling container */
      const worst = [...document.querySelectorAll('body *')]
        .filter(e => {
          const r = e.getBoundingClientRect();
          if (r.right <= window.innerWidth + 1) return false;
          for (let n = e.parentElement; n && n !== document.body; n = n.parentElement)
            if (['auto', 'scroll'].includes(getComputedStyle(n).overflowX)) return false;
          return true;
        })
        .sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right)[0];
      return { w: doc.scrollWidth, inner: window.innerWidth,
               what: worst ? worst.tagName + (worst.className ? '.' + String(worst.className).trim().split(/\s+/)[0] : '') : 'something' };
    });
    if (phone)
      fail(f, `at 390px the page scrolls sideways: ${phone.w}px wide, pushed out by ${phone.what}`);

    await page.close();
  }
  await browser.close();

  console.log(`\nruntime checks over ${files.length} files\n`);
  if (!problems.length) { console.log('  all clear\n'); process.exit(0); }
  const by = {};
  for (const p of problems) (by[p.f] = by[p.f] || []).push(p.m);
  for (const f of Object.keys(by).sort()) {
    console.log(`  ${f}`);
    for (const m of by[f]) console.log(`      ${m}`);
    console.log();
  }
  console.log(`${problems.length} problem(s) across ${Object.keys(by).length} file(s).\n`);
  process.exit(1);
})();
