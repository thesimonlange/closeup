#!/usr/bin/env node
// Check a live "interface mode" section (a tilted UI illustration in a real page).
//
//   node check-web.mjs <url|file.html> --out <dir> [--tilt ".tilt"] [--steps ".steps button"]
//
// Clicks through each step, screenshots every state at desktop and phone width onto one sheet,
// and prints "Check: passed" or one line per measurable fault.

import { mkdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const argv = process.argv.slice(2);
const opt = (name, d) => { const i = argv.indexOf('--' + name); return i === -1 ? d : argv[i + 1]; };
const input = argv.find((a, i) => !a.startsWith('--') && (i === 0 || !argv[i - 1].startsWith('--')));
if (!input) { console.error('Usage: node check-web.mjs <url|file.html> --out <dir> [--tilt ".tilt"] [--steps ".steps button"]'); process.exit(1); }
const out = path.resolve(opt('out', 'web-check'));
mkdirSync(out, { recursive: true });
const tiltSel = opt('tilt', '.tilt'), stepSel = opt('steps', '.steps button');
const url = /^https?:/i.test(input) ? input : pathToFileURL(path.resolve(input)).href;
if (!/^https?:/i.test(input) && !existsSync(path.resolve(input))) { console.error('File not found: ' + input); process.exit(1); }

let chromium;
try { ({ chromium } = await import('playwright-core')); } catch { ({ chromium } = await import('playwright')); }
let browser;
for (const o of [{ channel: 'chrome' }, {}, { channel: 'msedge' }]) { try { browser = await chromium.launch({ ...o, headless: true }); break; } catch {} }
if (!browser) { console.error('No Chromium-based browser found.'); process.exit(1); }

const notes = [];
const say = (m) => notes.push(m);
const shots = [];

async function visit(width, height, label, reduced) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(700);
  const tilt = page.locator(tiltSel).first();
  if (!(await tilt.count())) { say(`no element matches ${tiltSel}; pass --tilt "<selector of the tilted illustration>"`); await ctx.close(); return; }
  await tilt.scrollIntoViewIfNeeded();
  await tilt.dispatchEvent('pointerenter'); // a well-behaved section pauses its auto-advance here
  const n = await page.locator(stepSel).count();
  if (!n && !reduced && width > 600) say(`no step controls match ${stepSel}: a picture that never changes with the copy is decoration (or pass --steps)`);
  const seen = [];
  for (let i = 0; i < Math.max(1, n); i++) {
    if (n) await page.locator(stepSel).nth(i).click();
    await page.waitForTimeout(reduced ? 250 : 1400);
    const file = path.join(out, `${label}-${i}.png`);
    const box = await tilt.boundingBox();
    const pad = 28;
    await page.screenshot({ path: file, clip: { x: Math.max(0, box.x - pad), y: Math.max(0, box.y - pad), width: Math.min(width, box.width + pad * 2), height: box.height + pad * 2 } });
    if (!reduced) shots.push(file);
    // a fingerprint of what is visible: every element's opacity, transform and size, hashed
    seen.push(await tilt.evaluate((el) => {
      let h = 0;
      for (const e of el.querySelectorAll('*')) {
        const c = getComputedStyle(e), r = e.getBoundingClientRect();
        const sig = c.opacity + c.transform + Math.round(r.width) + 'x' + Math.round(r.height) + c.color + c.backgroundColor;
        for (let i = 0; i < sig.length; i++) h = (h * 31 + sig.charCodeAt(i)) | 0;
      }
      return h;
    }));
  }
  if (n > 1 && !reduced && new Set(seen).size < n) say(`${label}: ${n} steps but only ${new Set(seen).size} distinct picture state(s): every step should change something visible`);
  const m = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    const all = [el, ...el.querySelectorAll('*')];
    const cs = (e) => getComputedStyle(e);
    const area = (e) => { const r = e.getBoundingClientRect(); return r.width * r.height; };
    const whole = area(el) || 1;
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      blurred: all.filter((e) => /blur\(/.test(cs(e).filter)).map((e) => e.className || e.tagName).slice(0, 3),
      frosted: all.filter((e) => /blur\(/.test(cs(e).backdropFilter || '') && area(e) / whole > 0.25).map((e) => e.className || e.tagName).slice(0, 3),
      threeD: all.some((e) => cs(e).perspective !== 'none' || /matrix3d/.test(cs(e).transform)),
      tilted: cs(el).transform !== 'none' || all.some((e) => cs(e).transform.startsWith('matrix(') && Math.abs(parseFloat(cs(e).transform.split(',')[2])) > 0.02),
      smallest: (() => {
        // effective on-screen text size = font size x every zoom above it x the projection's mean scale
        const up = (e) => { let z = 1, M = new DOMMatrix(); for (let n = e; n && n.nodeType === 1; n = n.parentElement) { z *= parseFloat(cs(n).zoom) || 1; const t = cs(n).transform; if (t && t !== 'none') M = new DOMMatrix(t).multiply(M); } const a = M.m11, b = M.m12, c = M.m21, d = M.m22; const q = a * a + b * b + c * c + d * d, det = Math.abs(a * d - b * c); return z * Math.sqrt(det); }; // geometric mean of the two scale directions: squashed-but-wide text still reads
        const k = up(el);
        return Math.min(...all.filter((e) => e.getClientRects().length && cs(e).visibility !== 'hidden' && cs(e).opacity !== '0' && [...e.childNodes].some((c) => c.nodeType === 3 && c.nodeValue.trim())).map((e) => parseFloat(cs(e).fontSize) * k).filter(Boolean), 99);
      })(),
      clipped: (() => {
        // is any layer of the illustration sliced by an ancestor that is narrower than the page?
        const rects = all.map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height);
        const L = Math.min(...rects.map((r) => r.left)), R = Math.max(...rects.map((r) => r.right));
        for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
          if (!['hidden', 'clip', 'auto', 'scroll'].includes(cs(a).overflowX)) continue;
          const r = a.getBoundingClientRect();
          if (r.left <= 1 && r.right >= window.innerWidth - 1) continue; // clipping at the page edge is fine
          if (L < r.left - 1 || R > r.right + 1) return (a.className || a.tagName).toString().slice(0, 40);
        }
        return null;
      })(),
      running: document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations === Infinity).length,
      role: el.getAttribute('role'), label: el.getAttribute('aria-label'),
      focusable: [...document.querySelectorAll(sel + ' ~ *, body')].length && [...document.querySelectorAll('button, a[href], [tabindex]')].length,
    };
  }, tiltSel);
  if (m.overflow > 1) say(`${label} (${width}px): the page scrolls sideways by ${m.overflow}px. A rotated, sheared box is wider than its layout box: give the section overflow-x: clip and shrink the illustration with zoom at this width.`);
  if (m.blurred.length) say(`${label}: filter blur on ${m.blurred.join(', ')} inside the illustration. No depth blur on a live page; fade with a mask instead.`);
  if (m.frosted.length) say(`${label}: backdrop blur covers more than a quarter of the illustration (${m.frosted.join(', ')}). Frosting is a material for one small element, not a focus effect.`);
  if (!m.tilted) say(`${label}: nothing in ${tiltSel} is tilted (no rotate/skew or 3D transform found).`);
  if (m.clipped) say(`${label}: the illustration is cut off by \"${m.clipped}\" (overflow). A tilted box overhangs its layout box: clip sideways only at a full-width ancestor (the page), and give the scene margin for the overhang.`);
  if (m.smallest < 9.5) say(`${label}: smallest text renders at ${m.smallest.toFixed(1)}px. Below ~10px a miniature stops being readable; enlarge the type or show less.`);
  if (reduced && m.running) say(`reduced motion: ${m.running} looping animation(s) still running. Stop loops and auto-advance under prefers-reduced-motion.`);
  if (!reduced && label === 'desktop' && !(m.role === 'img' && m.label)) say(`the illustration needs role="img" and an aria-label that says what it shows (its inner text is not page content).`);
  if (errs.length) say(`${label}: page error: ${errs[0]}`);
  await ctx.close();
}

await visit(1280, 800, 'desktop', false);
await visit(390, 844, 'phone', false);
await visit(340, 700, 'narrow', false);
await visit(1280, 800, 'reduced', true);
await browser.close();

const sheet = path.join(out, 'sheet.png');
if (shots.length && spawnSync('ffmpeg', ['-version']).status === 0) {
  const args = ['-v', 'error', '-y']; shots.forEach((f) => args.push('-i', f));
  const cols = Math.min(3, Math.max(1, shots.filter((f) => /desktop/.test(f)).length));
  const chain = shots.map((_, k) => `[${k}]scale=640:420:force_original_aspect_ratio=decrease,pad=640:420:(ow-iw)/2:(oh-ih)/2:white[s${k}]`).join(';') + ';' + shots.map((_, k) => `[s${k}]`).join('') + `xstack=inputs=${shots.length}:layout=${shots.map((_, k) => `${(k % cols) * 640}_${Math.floor(k / cols) * 420}`).join('|')}:fill=white[o]`;
  const r = spawnSync('ffmpeg', [...args, '-filter_complex', shots.length > 1 ? chain : `[0]scale=640:-2[o]`, '-map', '[o]', '-frames:v', '1', sheet]);
  if (r.status === 0) console.log(`Sheet: ${sheet}  (rows: desktop, phone 390, narrow 340; one column per step)`);
}
console.log(notes.length ? `Check: ${notes.length} thing(s) to fix\n` + notes.map((n) => '  - ' + n).join('\n') : 'Check: passed');
process.exit(notes.some((n) => !n.startsWith('note:')) ? 2 : 0);
