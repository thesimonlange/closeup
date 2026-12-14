#!/usr/bin/env node
// Runs the skill's own check on every bundled example, so a change to the stage or the renderer
// cannot quietly break one. Run `npm install` in skills/closeup/scripts first.
//
//   node scripts/check-examples.mjs            every example
//   node scripts/check-examples.mjs wall soft-reel
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skill = path.join(root, 'skills', 'closeup');
const only = process.argv.slice(2);
const shots = readdirSync(path.join(skill, 'examples')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
const unknown = only.filter((name) => name !== 'web-section' && !shots.includes(name));
if (unknown.length) {
  console.error(`Unknown example(s): ${unknown.join(', ')}. Choose from ${[...shots, 'web-section'].join(', ')}.`);
  process.exit(1);
}
let failed = 0;
const run = (label, args) => {
  const r = spawnSync(process.execPath, args, { encoding: 'utf8' });
  const verdict = [r.stdout, r.stderr, r.error?.message].filter(Boolean).join('\n').trim();
  const ok = r.status === 0 && /^Check: passed$/m.test(verdict);
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : '\n' + verdict}`);
};
for (const n of shots) {
  if (!only.length || only.includes(n)) run(n, [path.join(skill, 'scripts', 'render.mjs'), path.join(skill, 'examples', `${n}.json`), '--check']);
}
if (!only.length || only.includes('web-section')) run('web-section', [path.join(skill, 'scripts', 'check-web.mjs'), path.join(skill, 'examples', 'web-section.html'), '--out', path.join(root, 'out', 'web-check')]);
console.log(failed ? `\n${failed} example(s) failed.` : only.length ? '\nSelected examples pass.' : '\nEvery example passes.');
process.exit(failed ? 1 : 0);
