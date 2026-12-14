#!/usr/bin/env node
// Screenshot a page (or local HTML file) and optionally cut chosen elements out as separate
// transparent layers, so the stage can float them above the page ("exploded" look).
//
//   node capture-layers.mjs <url|file.html> --out <dir> [--width 1440] [--height 900] [--dpr 2]
//        [--lift ".card:60"] [--lift "#toolbar:110"] [--full] [--wait 800] [--css "..."] [--dark]
//
// Writes <dir>/base.png, <dir>/layer-N.png and <dir>/shot.json (a ready-to-render starting point).

import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const argv = process.argv.slice(2);
const all = (name) => argv.flatMap((a, i) => (a === '--' + name ? [argv[i + 1]] : []));
const one = (name, d) => { const v = all(name)[0]; return v === undefined ? d : v; };
const has = (name) => argv.includes('--' + name);
const input = argv.find((a, i) => !a.startsWith('--') && (i === 0 || !argv[i - 1].startsWith('--') || ['--full', '--dark'].includes(argv[i - 1])));
if (!input || !one('out')) { console.error('Usage: node capture-layers.mjs <url|file.html> --out <dir> [--lift "selector:z"]...'); process.exit(1); }

const outDir = path.resolve(one('out'));
mkdirSync(outDir, { recursive: true });
const width = +one('width', 1440), height = +one('height', 900), dpr = +one('dpr', 2);
const url = /^https?:/i.test(input) ? input : pathToFileURL(path.resolve(input)).href;
if (!/^https?:/i.test(input) && !existsSync(path.resolve(input))) { console.error('File not found: ' + input); process.exit(1); }

let chromium;
try { ({ chromium } = await import('playwright-core')); } catch { ({ chromium } = await import('playwright')); }
let browser;
for (const opt of [{ channel: 'chrome' }, {}, { channel: 'msedge' }]) { try { browser = await chromium.launch({ ...opt, headless: true }); break; } catch {} }
if (!browser) { console.error('No Chromium-based browser found.'); process.exit(1); }

const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr, colorScheme: has('dark') ? 'dark' : 'light' });
await page.goto(url, { waitUntil: 'load' });
await page.waitForTimeout(+one('wait', 800));
await page.addStyleTag({ content: `::-webkit-scrollbar{display:none} *{caret-color:transparent!important}
  html.pv-iso, html.pv-iso body { background: transparent !important; }
  html.pv-iso * { visibility: hidden !important; }
  html.pv-iso .pv-keep, html.pv-iso .pv-keep * { visibility: visible !important; }
  html.pv-base .pv-lifted { visibility: hidden !important; }
  ${one('css', '')}` });
await page.evaluate(() => document.fonts.ready);

const lifts = all('lift').map((s) => { const i = s.lastIndexOf(':'); return { selector: s.slice(0, i), z: +s.slice(i + 1) }; });
const layers = [];
let n = 0;
for (const L of lifts) {
  const count = await page.locator(L.selector).count();
  if (!count) { console.warn('No element matches ' + L.selector); continue; }
  for (let k = 0; k < count; k++) {
    const loc = page.locator(L.selector).nth(k);
    const box = await loc.boundingBox();
    if (!box || !box.width) continue;
    const radius = await loc.evaluate((e) => { e.classList.add('pv-keep', 'pv-lifted'); return parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0; });
    await page.evaluate(() => document.documentElement.classList.add('pv-iso'));
    const file = `layer-${++n}.png`;
    await page.screenshot({ path: path.join(outDir, file), omitBackground: true, clip: box });
    await page.evaluate(() => document.documentElement.classList.remove('pv-iso'));
    await loc.evaluate((e) => e.classList.remove('pv-keep'));
    layers.push({ src: file, x: Math.round(box.x * 100) / 100, y: Math.round(box.y * 100) / 100, width: Math.round(box.width * 100) / 100, z: L.z, radius });
  }
}
await page.evaluate(() => document.documentElement.classList.add('pv-base'));
await page.screenshot({ path: path.join(outDir, 'base.png'), fullPage: has('full') });
const size = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
await browser.close();

const shot = {
  output: { width: 1920, height: 1080, fps: 60, dpr: 2 },
  shots: [{
    duration: 4,
    source: { type: 'image', src: 'base.png', scale: dpr, ...(has('full') ? { height } : {}) },
    look: has('dark') ? 'studio-dark' : 'studio-light',
    plane: { shadow: 0.3, extend: [0, 0, 2000, 0] },
    camera: { preset: layers.length ? 'float' : 'oblique' },
    ...(layers.length ? { layers } : {}),
  }],
};
writeFileSync(path.join(outDir, 'shot.json'), JSON.stringify(shot, null, 2));
console.log(`Captured ${width}x${has('full') ? size[1] : height} @${dpr}x -> ${outDir}/base.png` + (layers.length ? ` + ${layers.length} layer(s)` : ''));
console.log(`Starting point: ${path.join(outDir, 'shot.json')}`);
