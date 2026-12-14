#!/usr/bin/env node
// Render a perspective shot file to a still (PNG/JPG) or a video (MP4/WebM/MOV).
//
//   node render.mjs shot.json --contact sheet.png [--per 4] [--shot 1]   (frames per shot + the check: fast review)
//   node render.mjs shot.json --check                                    (the check alone, no image)
//   node render.mjs shot.json --still out.png [--at 1.5] [--shot 0]
//   node render.mjs shot.json --video out.mp4 [--draft] [--dpr 2]
//   node render.mjs shot.json --serve                                    (live preview URL, real time)
//
// The shot file format is documented in ../references/shot-reference.md.

import { createServer } from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.resolve(HERE, '../assets');

// ---------------------------------------------------------------------------- args
const argv = process.argv.slice(2);
const flag = (name, fallback = undefined) => {
  const i = argv.indexOf('--' + name);
  if (i === -1) return fallback;
  const v = argv[i + 1];
  return v === undefined || v.startsWith('--') ? true : v;
};
const shotFile = argv.find((a) => !a.startsWith('--') && a.endsWith('.json'));
if (!shotFile || flag('help')) {
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 10).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(shotFile ? 0 : 1);
}
const shotPath = path.resolve(shotFile);
const shotDir = path.dirname(shotPath);
const config = JSON.parse(readFileSync(shotPath, 'utf8'));
// "defaults": keys shared by every shot (one camera, one look, one source for a whole reel)
const mergeShot = (d, s) => { const o = { ...d, ...s }; for (const k of ['camera', 'source', 'plane', 'dof']) if (d[k] && s[k] && typeof d[k] === 'object' && typeof s[k] === 'object' && !Array.isArray(d[k]) && !Array.isArray(s[k])) o[k] = { ...d[k], ...s[k] }; return o; };
const shots = (config.shots || [config]).map((s) => (config.defaults ? mergeShot(config.defaults, s) : s));
const draft = !!flag('draft');
const out = { width: 1920, height: 1080, fps: 60, dpr: 2, videoDpr: 1, ...(config.output || {}) };
// Stills are supersampled 2x. Video is not by default: text is already painted at close-up resolution,
// and a 4K capture per frame makes renders about six times slower. --dpr 2 gives a master-quality video.
if (flag('video') || flag('contact') || flag('check')) out.dpr = flag('contact') || flag('check') ? 1 : flag('dpr') ? +flag('dpr') : out.videoDpr;
// Masked blur layers stop working in Chrome above roughly 3000 device px. Stills get around this by
// being photographed in tiles; video frames cannot afford that, so video stays within the limit.
const SAFE_PX = 2200;
if (flag('video') && Math.max(out.width, out.height) * out.dpr > SAFE_PX && out.dpr > 1) {
  console.log(`Note: ${out.width}x${out.height} at dpr ${out.dpr} is beyond what blur layers can render per frame; using dpr 1.`);
  out.dpr = 1;
}
if (flag('width')) out.width = +flag('width');
if (flag('height')) out.height = +flag('height');
if (flag('fps')) out.fps = +flag('fps');
if (flag('dpr')) out.dpr = +flag('dpr');
if (draft) { out.dpr = 1; out.fps = Math.min(out.fps, 30); }

const tmp = mkdtempSync(path.join(tmpdir(), 'pv-'));
process.on('exit', () => { try { rmSync(tmp, { recursive: true, force: true }); } catch {} });

// ---------------------------------------------------------------------------- local server
// Everything is served from 127.0.0.1 so the stage and local UI files share an origin.
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', gif: 'image/gif', svg: 'image/svg+xml', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', ico: 'image/x-icon', txt: 'text/plain' };
const mounts = [['/__pv/', ASSETS], ['/__tmp/', tmp]];
const mountFor = (dir) => {
  let m = mounts.find(([, d]) => d === dir);
  if (!m) { m = [`/__m${mounts.length}/`, dir]; mounts.push(m); }
  return m[0];
};
const isRemote = (s) => /^(https?:|data:|blob:)/i.test(s);
// local path (relative to the shot file, or absolute) -> URL path on the local server
const localUrl = (src) => {
  if (!src || isRemote(src)) return src;
  const [file, ...rest] = src.split(/(?=[?#])/);
  const abs = path.resolve(shotDir, file.replace(/^file:\/\//, ''));
  if (!existsSync(abs)) throw new Error(`File not found: ${abs} (paths are relative to ${shotDir})`);
  return mountFor(path.dirname(abs)) + encodeURIComponent(path.basename(abs)) + rest.join('');
};
const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split(/[?#]/)[0]);
  const m = mounts.filter(([p]) => url.startsWith(p)).sort((a, b) => b[0].length - a[0].length)[0];
  if (!m) { res.writeHead(404).end(); return; }
  const file = path.resolve(m[1], url.slice(m[0].length));
  if (!file.startsWith(m[1]) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(file).slice(1).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;

// ---------------------------------------------------------------------------- prepare shots
const ffmpegOk = spawnSync('ffmpeg', ['-version']).status === 0;
function prepare(shot, i, realtime) {
  const s = structuredClone(shot);
  const src = (s.source ||= {});
  const type = src.type || (/\.(png|jpe?g|webp|avif|gif|svg)$/i.test(src.src || '') ? 'image' : /\.(mp4|mov|webm|m4v)$/i.test(src.src || '') ? 'video' : src.html != null ? 'html' : 'url');
  src.type = type;
  if (type === 'video' && !realtime && !isRemote(src.src)) {
    // Browsers seek video imprecisely (and bundled Chromium has no H.264), so film from extracted frames.
    if (!ffmpegOk) throw new Error('ffmpeg is required for video sources');
    const dir = path.join(tmp, `v${i}`);
    mkdirSync(dir, { recursive: true });
    const abs = path.resolve(shotDir, src.src);
    const fps = src.fps || out.fps;
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', abs, '-vf', `fps=${fps}`, '-q:v', '2', path.join(dir, '%06d.jpg')]);
    if (r.status !== 0) throw new Error('ffmpeg could not read ' + abs + '\n' + r.stderr);
    src.frames = { base: `/__tmp/v${i}/`, count: readdirSync(dir).length, fps, ext: 'jpg' };
  } else if (src.src) src.src = localUrl(src.src);
  for (const L of s.layers || []) if (L.src) L.src = localUrl(L.src);
  return s;
}

if (flag('serve')) {
  const prepared = { ...config, shots: shots.map((s, i) => prepare(s, i, true)) };
  writeFileSync(path.join(tmp, 'shot.json'), JSON.stringify(prepared));
  console.log(`Preview: ${ORIGIN}/__pv/stage.html?shot=/__tmp/shot.json&hud`);
  console.log('Keys: space = pause, r = restart shot, s = next shot, h = HUD. Ctrl+C to stop.');
  await new Promise(() => {});
}

// ---------------------------------------------------------------------------- browser
let chromium;
try {
  ({ chromium } = await import('playwright-core'));
} catch {
  try { ({ chromium } = await import('playwright')); } catch {
    console.error(`Playwright is not installed. Run once:\n  cd "${HERE}" && npm install`);
    process.exit(1);
  }
}
const launchArgs = ['--disable-web-security', '--disable-site-isolation-trials', '--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none', '--autoplay-policy=no-user-gesture-required'];
let browser;
for (const opt of [{ channel: 'chrome' }, {}, { channel: 'msedge' }]) {
  try { browser = await chromium.launch({ ...opt, headless: true, args: launchArgs }); break; } catch (e) { browser = null; }
}
if (!browser) {
  console.error('No Chromium-based browser found. Install Google Chrome, or run: npx playwright install chromium');
  process.exit(1);
}
const context = await browser.newContext({ viewport: { width: out.width, height: out.height }, deviceScaleFactor: out.dpr, bypassCSP: true, ignoreHTTPSErrors: true });
await context.addInitScript({ path: path.join(HERE, 'timeshim.js') });
// Let any site be placed on the plane: drop the headers that forbid framing.
await context.route('**/*', async (route) => {
  const req = route.request();
  if (req.resourceType() !== 'document' || req.url().startsWith(ORIGIN)) return route.continue();
  try {
    const resp = await route.fetch();
    const headers = { ...resp.headers() };
    delete headers['x-frame-options']; delete headers['content-security-policy']; delete headers['content-security-policy-report-only'];
    await route.fulfill({ response: resp, headers });
  } catch { await route.continue().catch(() => {}); }
});
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
const logs = [];
page.on('console', (m) => { if (['warning', 'error'].includes(m.type())) logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
await page.goto(`${ORIGIN}/__pv/stage.html`);

const everyFrame = (fn, arg) => Promise.all(page.frames().map((f) => f.evaluate(fn, arg).catch(() => null)));
const advance = (ms) => everyFrame((ms) => window.__pvTime && window.__pvTime.advance(ms), ms);
const sync = () => everyFrame(() => window.__pvTime && window.__pvTime.sync());
const shoot = async (format = 'png', quality) => {
  await page.evaluate(() => window.__pvTime.paint());
  // Playwright's own screenshot honours the device pixel ratio (a raw CDP capture does not).
  return page.screenshot({ type: format, quality, caret: 'initial', animations: 'allow', scale: 'device' });
};
const pngSize = (buf) => `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`;

const problems = new Set();
// "type": "wall" - several screens as tiles on one sheet. Pages among the items are opened at their
// own viewport and photographed once; images are used as they are. The sheet is built as markup, so
// the tiles are ordinary elements: aim at "#tile-3", pan along a row, let the wall run into blur.
const walls = new Map();
async function buildWall(shot, i) {
  const src = shot.source || {};
  if (src.type !== 'wall') return shot;
  const wallKey = JSON.stringify(src);
  if (walls.has(wallKey)) return { ...shot, source: walls.get(wallKey), plane: { extend: true, ...(shot.plane || {}) } };
  const items = (src.items || []).map((x) => (typeof x === 'string' ? { src: x } : x));
  if (items.length < 2) throw new Error(`shot ${i}: a wall needs at least two items in source.items`);
  const cols = Math.max(1, Math.min(src.columns || Math.ceil(Math.sqrt(items.length * 1.6)), items.length));
  const tile = src.tile || 560, gap = src.gap == null ? 28 : src.gap, ratio = src.ratio || 0.625, radius = src.radius == null ? 16 : src.radius;
  const tileH = Math.round(tile * ratio), stagger = Math.round(tileH * (src.stagger == null ? 0.42 : src.stagger));
  const urls = [];
  for (let k = 0; k < items.length; k++) {
    const it = items[k];
    if (/\.(png|jpe?g|webp|avif|gif|svg)([?#].*)?$/i.test(it.src || '')) { urls.push(localUrl(it.src)); continue; }
    const vw = it.width || (src.viewport || [1440, 900])[0], vh = it.height || Math.round(vw * ratio);
    const cap = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: Math.min(3, Math.max(1, Math.ceil((tile * 3) / vw))), colorScheme: (it.dark ?? src.dark) ? 'dark' : 'light', bypassCSP: true, ignoreHTTPSErrors: true });
    try {
      const p = await cap.newPage();
      await p.goto(isRemote(it.src) ? it.src : pathToFileURL(path.resolve(shotDir, it.src)).href, { waitUntil: 'load' });
      await p.addStyleTag({ content: '::-webkit-scrollbar{display:none}' + (src.css || '') + (it.css || '') });
      if (it.eval) await p.evaluate(it.eval).catch((e) => problems.add(`shot ${i}: wall item ${k}: eval failed: ${e.message}`));
      if (it.scrollY) await p.evaluate((y) => window.scrollTo(0, y), it.scrollY);
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(it.wait == null ? 600 : it.wait);
      const file = path.join(tmp, `wall${i}-${k}.png`);
      await p.screenshot({ path: file });
      urls.push(`/__tmp/wall${i}-${k}.png`);
    } finally { await cap.close().catch(() => {}); }
  }
  const columns = Array.from({ length: cols }, () => []);
  urls.forEach((u, k) => columns[k % cols].push(`<div class="tile" id="tile-${k + 1}"><img src="${u}" alt=""></div>`));
  const rows = Math.ceil(items.length / cols);
  const width = cols * tile + (cols + 1) * gap, height = rows * (tileH + gap) + gap + stagger;
  const bg = src.background || '#ecece9';
  const html = `<style>
    body { margin: 0; background: ${bg}; }
    .wall { display: flex; gap: ${gap}px; padding: ${gap}px; align-items: flex-start; width: ${width}px; box-sizing: border-box; }
    .col { display: flex; flex-direction: column; gap: ${gap}px; width: ${tile}px; }
    .col:nth-child(even) { margin-top: ${stagger}px; }
    .tile { width: ${tile}px; height: ${tileH}px; border-radius: ${radius}px; overflow: hidden; background: #fff; box-shadow: 0 0 0 1px rgba(20, 20, 30, 0.08), 0 20px 44px -28px rgba(20, 20, 30, 0.4); }
    .tile img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: top; }
  </style><div class="wall">${columns.map((c) => `<div class="col">${c.join('')}</div>`).join('')}</div>`;
  const made = { ...shot, source: { type: 'html', html, width, height, fullPage: true }, plane: { extend: true, ...(shot.plane || {}) } };
  walls.set(wallKey, made.source);
  return made;
}

async function loadShot(i) {
  const shot = prepare(await buildWall(shots[i], i), i, false);
  // "dark": true on the source asks the page for its dark colour scheme, as a visitor's dark-mode browser would
  await page.emulateMedia({ colorScheme: (shot.source || {}).dark ? 'dark' : 'light' });
  const info = await page.evaluate((s) => window.PV.load(s, { manualVideo: true }), shot);
  // Let the UI settle (entrance animations, fonts, lazy content) on the virtual clock.
  const settle = shot.source.settle == null ? 1 : shot.source.settle;
  for (let k = 0; k < Math.round(settle * 60); k++) await advance(1000 / 60);
  await sync();
  await page.evaluate(() => window.PV.resolve());
  info.problems.forEach((p) => problems.add(`shot ${i}: ${p}`));
  return { shot, info };
}
// Play one shot from 0 to `until`, calling onFrame(t, n) at every frame boundary.
async function runShot(i, { until, fps, onFrame }) {
  const { info } = await loadShot(i);
  const dur = Math.min(until ?? info.duration, info.duration);
  const total = Math.max(1, Math.round(dur * fps) + (until != null ? 1 : 0));
  for (let n = 0; n < total; n++) {
    const t = n / fps;
    if (n > 0) await advance(1000 / fps);
    const p = await page.evaluate((t) => window.PV.seek(t), t);
    await sync();
    p.forEach((x) => problems.add(`shot ${i}: ${x}`));
    if (onFrame) await onFrame(t, n, total);
  }
  return info;
}

const finish = async (code = 0) => {
  if (problems.size) console.log('\nProblems:\n' + [...problems].map((p) => '  - ' + p).join('\n'));
  const noisy = logs.filter((l) => !/target not found/.test(l)).slice(0, 12);
  if (noisy.length && flag('verbose')) console.log('\nBrowser console:\n' + noisy.map((l) => '  ' + l).join('\n'));
  await browser.close().catch(() => {});
  server.close();
  process.exit(code);
};

const ensureDir = (file) => mkdirSync(path.dirname(path.resolve(file)), { recursive: true });

// ---------------------------------------------------------------------------- still
if (flag('still')) {
  const file = path.resolve(String(flag('still')));
  const i = +flag('shot', 0);
  const at = flag('at') != null ? +flag('at') : shots[i].still ?? (shots[i].duration || 4) / 2;
  ensureDir(file);
  await runShot(i, { until: at, fps: 30 });
  const jpg = /\.jpe?g$/i.test(file);
  const cols = Math.ceil((out.width * out.dpr) / SAFE_PX), rows = Math.ceil((out.height * out.dpr) / SAFE_PX);
  if (cols * rows === 1 || !ffmpegOk) {
    if (cols * rows > 1) console.log('Note: ffmpeg not found, so this large still cannot be tiled; blur may fail. Install ffmpeg or use --dpr 1.');
    const buf = await shoot(jpg ? 'jpeg' : 'png', jpg ? 95 : undefined);
    writeFileSync(file, buf);
    console.log(`Still: ${file}  (${jpg ? `${out.width * out.dpr}x${out.height * out.dpr}` : pngSize(buf)}, shot ${i} at ${at}s)`);
  } else {
    // Photograph the frame in tiles (each with a margin so blur has neighbours to sample), then stitch.
    const m = 64, d = out.dpr;
    const bx = Array.from({ length: cols + 1 }, (_, k) => Math.round((k * out.width) / cols));
    const by = Array.from({ length: rows + 1 }, (_, k) => Math.round((k * out.height) / rows));
    const inputs = [], chains = [], rowsOut = [];
    let n = 0;
    for (let r = 0; r < rows; r++) {
      const cells = [];
      for (let c = 0; c < cols; c++) {
        const tw = bx[c + 1] - bx[c], th = by[r + 1] - by[r];
        await page.setViewportSize({ width: tw + 2 * m, height: th + 2 * m });
        await page.evaluate((v) => window.PV.setView(v), { W: out.width, H: out.height, x: bx[c] - m, y: by[r] - m });
        const f = path.join(tmp, `tile${n}.png`);
        writeFileSync(f, await shoot('png'));
        inputs.push('-i', f);
        chains.push(`[${n}]crop=${Math.round(tw * d)}:${Math.round(th * d)}:${Math.round(m * d)}:${Math.round(m * d)}[t${n}]`);
        cells.push(`[t${n}]`);
        n++;
      }
      chains.push(cols > 1 ? `${cells.join('')}hstack=${cols}[r${r}]` : `${cells[0]}null[r${r}]`);
      rowsOut.push(`[r${r}]`);
    }
    chains.push(rows > 1 ? `${rowsOut.join('')}vstack=${rows}[o]` : `${rowsOut[0]}null[o]`);
    const res = spawnSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', chains.join(';'), '-map', '[o]', ...(jpg ? ['-q:v', '2'] : []), file]);
    if (res.status !== 0) { console.error(String(res.stderr)); await finish(1); }
    console.log(`Still: ${file}  (${Math.round(out.width * d)}x${Math.round(out.height * d)}, shot ${i} at ${at}s, ${cols * rows} tiles)`);
  }
  await finish();
}

// ---------------------------------------------------------------------------- contact sheet + check
// The check turns the directing rules into lines you can act on. Every line is something a viewer
// will notice; "Check: passed" means none of the measurable faults are present (taste still applies).
function review(i, shot, samples, info = {}) {
  const notes = [];
  const say = (m) => notes.push(`shot ${i}: ${m}`);
  const dur = shot.duration || 4;
  // A fly-over is its own kind of shot: one take over a whole page, which is meant to be seen end to end.
  if (!Array.isArray(shot.camera) && (shot.camera || {}).move === 'flyover') {
    const f = info.fly;
    if (!f) { say('the fly-over found no page to fly over.'); return notes; }
    if (f.screens < 2.5) say(`the page is only ${f.screens.toFixed(1)} screens long; a fly-over needs about 3 or more. Use "move": "pan" for a short page.`);
    const fit = (v) => Math.ceil((dur * f.speed) / v * 2) / 2;
    if (f.speed > 0.6) say(`the glide runs at ${f.speed.toFixed(2)} frame widths per second and the text will strobe. Give the shot about ${fit(0.48)}s, lower the zoom, or trim the page with source.maxHeight.`);
    if (f.speed < 0.22) say(`the glide runs at only ${f.speed.toFixed(2)} frame widths per second, which reads as a slow pan. About ${fit(0.4)}s suits this page.`);
    if (shot.lift || (shot.source || {}).lift) say('a fly-over keeps the page whole. Lifted layers belong in a float shot; remove "lift" here.');
    if ((shot.actions || []).length) say('nothing else happens during a fly-over; remove the actions or give them their own shot.');
    return notes;
  }
  const cam = Array.isArray(shot.camera) ? shot.camera : [shot.camera || {}];
  const presetOf = (k) => (k && k.preset) || '';
  const preset = presetOf(cam[0]) || 'oblique';
  const keyframed = Array.isArray(shot.camera);
  const dofOff = shot.dof === false || (shot.dof && shot.dof.strength === 0);
  const studio = ['oblique', 'oblique-right', 'macro'].includes(preset) && !dofOff;
  // a wall is made of its screens: if they fill little of the frame it reads as a few cards on a big sheet
  if ((shot.source || {}).type === 'wall') { const t = Math.max(...samples.map((x) => x.tiles || 0)); if (t < 0.45) say(`the wall's screens fill only ${Math.round(t * 100)}% of the frame; the rest is bare sheet. Come closer (fill/zoom), aim at a tile in the middle, or add items so the wall runs off every edge.`);
    const names = ['top', 'right', 'bottom', 'left'], open = names.filter((_, k) => Math.min(...samples.map((x) => (x.wallEdges || [1, 1, 1, 1])[k])) < 0.6);
    if (open.length) say(`the wall ends inside the frame at the ${open.join(' and ')}: bare sheet shows there. Aim at a tile in a middle row and column, add items (five rows fill a 16:9 frame), or raise fill.`); }
  // In a white or black room the sheet and the room are the same colour, so an empty sheet reads as an
  // empty frame. What fills it must be UI: the subject, and the product around it out of focus.
  const filled = samples.map((x) => x.filled).filter((v) => v != null);
  if (flag('verbose') && filled.length) console.log(`shot ${i}: UI fills ${filled.map((v) => Math.round(v * 100) + '%').join(' ')} of the frame`);
  if (['clean', 'void'].includes(shot.look) && filled.length && Math.min(...filled) < 0.45) say(`only ${Math.round(Math.min(...filled) * 100)}% of the frame is UI; the rest is empty sheet, which in this room is just empty frame. Surround the subject with the rest of the product (neighbouring cards, the lines between them, the panel under it) so that out of focus it fills the frame, or come closer.`);
  const cover = samples.map((x) => x.cover);
  const minCover = Math.min(...cover);
  if (studio && !keyframed && minCover < 0.45) say(`only ${Math.round(minCover * 100)}% of the frame is UI, the rest is bare floor. Point the target at content, raise fill/zoom, or trim the page with source.height.`);
  if (!studio && Math.max(...cover) < 0.22) say(`the UI covers only ${Math.round(Math.max(...cover) * 100)}% of the frame. Raise zoom, or crop the page to its content with source.height.`);
  // A page is not a card: if its near edge is inside the frame it looks like a cut-off screenshot.
  const pl = shot.plane || {};
  const isObject = pl.object || pl.bezel > 0 || pl.thickness > 0;
  const foot = Math.min(...samples.map((x) => x.foot));
  if (!isObject && foot < 0.6) say(`the page ends inside the frame (only ${Math.round(foot * 100)}% of the frame's bottom edge is page). Let it run off: raise zoom/fill or move the target down, show the rest of the page with "fullPage": true, or continue the paper with plane.extend. If the UI really is a bounded object (card, window, phone), say so with "plane": { "object": true }.`);
  // UI should reach at least three of the four frame edges; one side of open floor is the look, two is waste
  if (studio && !keyframed && !isObject) {
    const worst = samples.reduce((m, x) => Math.min(m, x.edges.filter((e) => e >= 0.5).length), 4);
    if (worst < 3) say(`UI reaches only ${worst} of the 4 frame edges. Come closer (fill/zoom), move the target towards the page's middle, or extend the paper with plane.extend.`);
  }
  // how fast the picture slides: beyond ~10% of the frame width per second a move reads as a whip
  if (!keyframed && samples.length > 1) {
    const a0 = samples[0].fixed, a1 = samples[samples.length - 1].fixed;
    const speed = Math.hypot(a1[0] - a0[0], (a1[1] - a0[1]) * (out.height / out.width)) / dur;
    if (speed > 0.105) say(`the picture slides ${(speed * 100).toFixed(0)}% of the frame width per second; above ~10% reads as a whip. Lower the pan speed or drift (5-8% is a calm pan).`);
  }
  const subj = samples.map((x) => x.subject).filter(Boolean);
  if (subj.length && !keyframed) {
    const w = subj.map((x) => x.w);
    if (studio && Math.max(...w) < 0.25) say(`the subject spans ${Math.round(Math.max(...w) * 100)}% of the frame width; a close-up wants 40-70%. Set "fill": 0.5 on the camera.`);
    if (studio && Math.min(...w) > 1.05 && !subj[0].anchored) say(`the subject is ${Math.round(Math.min(...w) * 100)}% of the frame width and runs off both sides. Lower fill/zoom, or target a smaller element.`);
    const off = subj.find((x) => x.cx < 0.08 || x.cx > 0.92 || x.cy < 0.08 || x.cy > 0.92);
    if (off) say(`the subject's centre reaches the frame edge (${Math.round(off.cx * 100)}%, ${Math.round(off.cy * 100)}%). Reduce offset or drift.`);
    const growth = cam[0].move === 'pan' ? 1 : w[w.length - 1] / w[0];
    if (growth > 1.12 || growth < 0.9) say(`the subject changes size by ${Math.round(Math.abs(growth - 1) * 100)}% during the shot; drift should stay under ~6%. Lower drift.zoom / drift.pan.`);
  }
  const acts = shot.actions || [];
  const last = Math.max(0, ...acts.map((a) => (a.t || 0) + (a.dur || (a.type != null ? (a.text || '').length / (a.cps || 22) : 0))));
  // a shot framed as a photograph (still presets, or a held camera) is frozen with --at: cut timing does not apply
  const frozen = /^still/.test(preset) || (!keyframed && cam[0] && cam[0].drift === false);
  if (acts.length && !frozen && last > dur - 0.8) say(`the last action ends at ${last.toFixed(1)}s, ${Math.max(0, dur - last).toFixed(1)}s before the cut. Leave at least 0.8s to see the result (lengthen the shot or move the action earlier).`);
  for (const a of acts) if (a.t > dur) say(`an action at ${a.t}s is after the shot ends (${dur}s).`);
  const events = acts.filter((a) => a.click != null || a.type != null || a.scroll != null).length;
  if (events > 3) say(`${events} interactions in one shot. One idea per shot reads better; split it.`);
  if (dur < 1.8) say(`${dur}s is too short to read; punctuation shots run 2-3.5s, process shots 5-9s.`);
  if (dur > 7 && !keyframed) say(`${dur}s on one drifting framing is long; cut to a second angle after 3-4s.`);
  return notes;
}
function reviewSequence(list) {
  const notes = [];
  const sig = (shot) => {
    const c = Array.isArray(shot.camera) ? shot.camera[0] || {} : shot.camera || {};
    return { preset: c.preset || 'oblique', target: JSON.stringify(c.target ?? null), size: c.fill ?? c.zoom ?? null, yaw: c.yaw ?? null, array: Array.isArray(shot.camera) };
  };
  for (let i = 1; i < list.length; i++) {
    const a = sig(list[i - 1]), b = sig(list[i]);
    if (a.array || b.array) continue;
    // a one-camera reel keeps one angle on purpose: every shot is a pan or a hold from the same position
    const m = (shot) => (shot.camera || {}).move; if (['pan', 'hold'].includes(m(list[i - 1])) && ['pan', 'hold'].includes(m(list[i]))) continue;
    if (m(list[i - 1]) === 'flyover' || m(list[i]) === 'flyover') continue;
    // a soft reel keeps one camera on purpose: the shots meet in a focus transition, not a cut
    if (list[i - 1].focusOut && list[i].focusIn) continue;
    if (a.preset === b.preset && a.yaw === b.yaw) notes.push(`shots ${i - 1} and ${i}: same angle on both sides of the cut (${a.preset}). Alternate, e.g. oblique / oblique-right, or tight / desk.`);
  }
  return notes;
}

if (flag('contact') || flag('check')) {
  const file = flag('contact') ? path.resolve(String(flag('contact'))) : null;
  if (file) ensureDir(file);
  const per = +flag('per', 4);
  const frames = [];
  const which = flag('shot') != null ? [+flag('shot')] : shots.map((_, i) => i);
  const notes = [];
  for (const i of which) {
    const dur = shots[i].duration || 4;
    const want = Array.from({ length: per }, (_, k) => Math.round(((k + 0.5) / per) * dur * 15));
    const samples = [];
    const shotInfo = await runShot(i, { fps: 15, onFrame: async (t, n, total) => {
      if (want.includes(n) || n === 0 || n === total - 1) samples.push(await page.evaluate(() => window.PV.audit()));
      if (file && want.includes(n)) { const f = path.join(tmp, `c${String(frames.length).padStart(4, '0')}.jpg`); writeFileSync(f, await shoot('jpeg', 88)); frames.push(f); }
    } });
    notes.push(...review(i, shots[i], samples, shotInfo));
  }
  if (which.length === shots.length) notes.push(...reviewSequence(shots));
  if (file) {
    // one shot with many frames wraps into rows of four, so a long take stays large enough to judge
    const cols = which.length === 1 && per > 4 ? 4 : per, rowsN = which.length === 1 ? Math.ceil(per / cols) : which.length;
    const cellW = Math.round(+flag('sheet-width', 1920) / cols);
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(tmp, 'c%04d.jpg'), '-vf', `scale=${cellW}:-2:flags=lanczos,tile=${cols}x${rowsN}:padding=6:color=0x222222`, '-frames:v', '1', file]);
    if (r.status !== 0) { console.error(String(r.stderr)); await finish(1); }
    console.log(`Contact sheet: ${file}  (${which.length} shot(s) x ${per} frames, left to right in time)`);
  }
  const all = [...notes, ...[...problems]];
  problems.clear();
  console.log(all.length ? 'Check: ' + all.length + ' thing(s) to fix\n' + all.map((n) => '  - ' + n).join('\n') : 'Check: passed');
  await finish(all.length && flag('check') ? 2 : 0);
}

// ---------------------------------------------------------------------------- video
if (flag('video')) {
  if (!ffmpegOk) { console.error('ffmpeg is required for video output.'); await finish(1); }
  const file = path.resolve(String(flag('video')));
  ensureDir(file);
  const ext = path.extname(file).toLowerCase();
  const scale = `scale=${out.width}:${out.height}:flags=lanczos`;
  const codec = {
    '.mp4': ['-vf', scale, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', draft ? '23' : '15', '-preset', draft ? 'veryfast' : 'slow', '-movflags', '+faststart'],
    '.webm': ['-vf', scale, '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuv420p', '-crf', draft ? '36' : '24', '-b:v', '0', '-row-mt', '1'],
    '.mov': ['-vf', scale, '-c:v', 'prores_ks', '-profile:v', '3', '-pix_fmt', 'yuv422p10le'],
  }[ext];
  if (!codec) { console.error('Unsupported video extension: ' + ext); await finish(1); }
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(out.fps), '-c:v', draft ? 'mjpeg' : 'png', '-i', '-', ...codec, file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const ffDone = new Promise((res) => ff.on('close', res));
  const write = (buf) => new Promise((res, rej) => ff.stdin.write(buf, (e) => (e ? rej(e) : res())));
  const totalFrames = shots.reduce((n, s) => n + Math.round((s.duration || 4) * out.fps), 0);
  let done = 0;
  const t0 = Date.now();
  for (let i = 0; i < shots.length; i++) {
    await runShot(i, { fps: out.fps, onFrame: async () => {
      await write(await shoot(draft ? 'jpeg' : 'png', draft ? 90 : undefined));
      done++;
      if (done % 30 === 0 || done === totalFrames) process.stdout.write(`\r  frame ${done}/${totalFrames}  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
    } });
  }
  ff.stdin.end();
  const code = await ffDone;
  console.log(`\nVideo: ${file}  (${out.width}x${out.height} @ ${out.fps}fps, ${(totalFrames / out.fps).toFixed(1)}s, ${shots.length} shot(s))`);
  // Verify the delivered file, not the intention: probe it, and pull the middle of every shot onto one sheet.
  if (!code) {
    const probe = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_frames,pix_fmt', '-of', 'csv=p=0', file]);
    if (probe.status === 0) console.log(`Probe: ${String(probe.stdout).trim()}  (codec, width, height, pixel format, frame rate, frames)`);
    let t = 0;
    const mids = shots.flatMap((sh) => { const d = sh.duration || 4, n = d > 7 ? 4 : 1, at = Array.from({ length: n }, (_, k) => t + (d * (k + 0.5)) / n); t += d; return at; }); // a long take is shown at four moments
    const sheet = file.replace(/\.[^.]+$/, '') + '.frames.jpg';
    const args = ['-v', 'error', '-y'];
    for (const m of mids) args.push('-ss', m.toFixed(3), '-i', file);
    const cols = Math.min(4, mids.length), rowsN = Math.ceil(mids.length / cols);
    const chain = mids.map((_, k) => `[${k}:v]trim=end_frame=1,scale=640:-2[f${k}]`).join(';') + ';' + mids.map((_, k) => `[f${k}]`).join('') + `concat=n=${mids.length}:v=1,tile=${cols}x${rowsN}:padding=4[o]`;
    const sh = spawnSync('ffmpeg', [...args, '-filter_complex', chain, '-map', '[o]', '-frames:v', '1', '-q:v', '3', sheet]);
    if (sh.status === 0) console.log(`Frames from the finished file (the middle of each shot; four moments of a long one): ${sheet}`);
  }
  await finish(code || 0);
}

console.error('Nothing to do: pass --contact <file>, --check, --still <file>, --video <file> or --serve.');
await finish(1);
