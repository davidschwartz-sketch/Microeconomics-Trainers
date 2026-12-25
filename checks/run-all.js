#!/usr/bin/env node
/* Run every check in this directory and print one summary.

   Usage: node checks/run-all.js            every check
          node checks/run-all.js --fast     skip the browser-driven ones

   Exit code is non-zero if anything failed, so this can gate a commit. */
'use strict';
const { spawnSync } = require('child_process');
const path = require('path');

const fast = process.argv.includes('--fast');
const here = __dirname;
const steps = [
  ['content   (all trainers)', 'check-content.js', here],
  ...(fast ? [] : [
    ['runtime   (all trainers)', 'check-runtime.js', here],
    ['hub       (index.html)', 'check-hub.js', here],
    ['back      (every trainer with one)', 'check-back.js', here],
    ['end       (every trainer, played through)', 'check-end.js', here],
    ['module    monopoly: demand to profit', 'modules/check-mono.js', here],
    ['module    monopoly welfare', 'modules/check-welf.js', here],
    ['module    which curves move', 'modules/check-cm.js', here],
    ['module    regulating a monopoly', 'modules/check-reg.js', here],
    ['module    price discrimination', 'modules/check-pd.js', here],
    ['module    monopolistic competition', 'modules/check-mc.js', here],
    ['module    oligopoly and collusion', 'modules/check-olig.js', here],
    ['module    payoff matrices', 'modules/check-pay.js', here],
    ['module    unit 4 concept check', 'modules/check-u4cc.js', here],
  ]),
];

const results = [];
for (const [label, script, cwd] of steps) {
  process.stdout.write(`\n\u2500\u2500 ${label} ${'\u2500'.repeat(Math.max(2, 52 - label.length))}\n`);
  const r = spawnSync(process.execPath, [path.join(here, script)], { cwd, encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  /* show failures in full; show a passing run's last line only */
  const lines = out.trimEnd().split('\n');
  if (r.status === 0) console.log('   ' + (lines[lines.length - 1] || 'passed').trim());
  else console.log(out.trimEnd());
  results.push({ label: label.trim(), ok: r.status === 0 });
}

console.log('\n' + '='.repeat(58));
for (const r of results) console.log(`  ${r.ok ? 'PASS' : 'FAIL'}  ${r.label}`);
const bad = results.filter(r => !r.ok).length;
console.log('='.repeat(58));
console.log(bad ? `\n${bad} of ${results.length} check groups failed.\n`
                : `\nall ${results.length} check groups passed.\n`);
process.exit(bad ? 1 : 0);
