/* The hub: every trainer listed once, each card's claimed counts true, and the
   page readable on a phone. (Rebuilt after a restart cleared the scratchpad.)

   Usage: node check_index.js */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const REPO = process.argv[2] || path.join(__dirname, '..');
let fails = 0;
const fail = m => { console.log('  FAIL  ' + m); fails++; };

(async () => {
  const html = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');
  const linked = [...html.matchAll(/href="([^"]+\.html)"/g)].map(m => m[1]);
  const onDisk = fs.readdirSync(REPO).filter(f => f.endsWith('.html') && f !== 'index.html');

  console.log('1. every trainer listed, once');
  onDisk.forEach(f => {
    const n = linked.filter(x => x === f).length;
    if (n === 0) fail(`${f} is in the repo but not linked from the hub`);
    if (n > 1) fail(`${f} is linked ${n} times`);
  });
  linked.forEach(f => { if (!onDisk.includes(f)) fail(`the hub links ${f}, which is not in the repo`); });
  if (!fails) console.log(`  ok    ${onDisk.length} trainers, ${linked.length} links, one each`);

  console.log('\n2. the counts each card claims are true');
  const browser = await chromium.launch();
  for (const f of onDisk) {
    const card = html.split(`href="${f}"`)[1];
    if (!card) continue;
    const meta = card.split('</a>')[0];
    const claim = meta.match(/<span>([^<]+)<\/span>\s*<\/div>/);
    if (!claim) { fail(`${f}: no meta line on its card`); continue; }
    const text = claim[1].replace(/&middot;/g, '·');
    const page = await browser.newPage();
    await page.goto('file://' + path.join(REPO, f));
    await page.waitForTimeout(150);
    const real = await page.evaluate(() => {
      if (typeof PROBLEMS !== 'undefined' && PROBLEMS[0] && PROBLEMS[0].steps)
        return { problems: PROBLEMS.length,
                 steps: PROBLEMS.reduce((s, p) => s + p.steps.length, 0) };
      if (typeof CARDS !== 'undefined') return { cards: CARDS.length };
      if (typeof PROBLEMS !== 'undefined') return { problems: PROBLEMS.length };
      return {};
    });
    await page.close();
    const want = [];
    if (real.problems) want.push([real.problems, 'problems']);
    if (real.steps) want.push([real.steps, 'steps']);
    if (real.cards) want.push([real.cards, 'questions']);
    want.forEach(([n, what]) => {
      const rx = new RegExp(`\\b${n}\\b`);
      if (!rx.test(text)) fail(`${f}: the card says "${text}" but the page has ${n} ${what}`);
    });
    if (want.length) console.log(`  ok    ${f.padEnd(40)} ${text}`);
  }

  console.log('\n3. self-contained and readable on a phone');
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', e => fail('page error: ' + e.message));
    await page.goto('file://' + path.join(REPO, 'index.html'));
    await page.waitForTimeout(150);
    const over = await page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 1) fail(`the hub scrolls sideways by ${over}px at 390px wide`);
    for (const [rx, why] of [[/<script[^>]+src=/i, 'external script'],
                             [/<link[^>]+href=["']https?:/i, 'external stylesheet'],
                             [/https?:\/\//i, 'absolute URL']])
      if (rx.test(html)) fail(`the hub contains a(n) ${why}`);
    await page.close();
    console.log('  ok    no external resources, no sideways scroll at 390px');
  }
  await browser.close();
  console.log('\n' + (fails ? `INDEX CHECK FAILED (${fails})` : 'INDEX CHECK PASSED'));
  process.exit(fails ? 1 : 0);
})();
