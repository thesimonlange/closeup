// Virtual clock for frame-accurate rendering.
//
// Injected by render.mjs into every frame (stage + the UI being filmed) before any page
// script runs. Time stands still until the renderer calls __pvTime.advance(ms), so each
// video frame sees exactly 1/fps of elapsed time no matter how long the screenshot took.
//
// Covers: Date, performance.now, setTimeout/setInterval, requestAnimationFrame,
// requestIdleCallback, CSS animations + transitions + Web Animations (paused and stepped),
// SVG SMIL, and <video>/<audio> elements that are playing.
(() => {
  if (window.__pvTime) return;

  const real = {
    setTimeout: window.setTimeout.bind(window),
    clearTimeout: window.clearTimeout.bind(window),
    raf: window.requestAnimationFrame.bind(window),
    perfNow: performance.now.bind(performance),
    Date: Date,
  };

  const epoch = real.Date.now();
  const perfBase = real.perfNow();
  let now = 0; // virtual ms since install
  let seq = 0;
  let timers = new Map(); // id -> {at, fn, args, every}
  let rafs = new Map(); // id -> fn

  const vPerf = () => perfBase + now;
  const vDate = () => epoch + now;

  // --- clocks -------------------------------------------------------------------
  performance.now = vPerf;
  class FakeDate extends real.Date {
    constructor(...a) {
      if (a.length === 0) super(vDate());
      else super(...a);
    }
    static now() {
      return vDate();
    }
  }
  window.Date = FakeDate;

  // --- timers -------------------------------------------------------------------
  const addTimer = (fn, delay, args, every) => {
    const id = ++seq;
    const d = Math.max(0, Number(delay) || 0);
    timers.set(id, { at: now + d, fn, args, every: every ? Math.max(1, d) : 0, id });
    return id;
  };
  window.setTimeout = (fn, delay, ...args) => addTimer(fn, delay, args, false);
  window.setInterval = (fn, delay, ...args) => addTimer(fn, delay, args, true);
  window.clearTimeout = window.clearInterval = (id) => void timers.delete(id);
  window.requestAnimationFrame = (fn) => {
    const id = ++seq;
    rafs.set(id, fn);
    return id;
  };
  window.cancelAnimationFrame = (id) => void rafs.delete(id);
  window.requestIdleCallback = (fn) =>
    addTimer(() => fn({ didTimeout: false, timeRemaining: () => 8 }), 1, [], false);
  window.cancelIdleCallback = (id) => void timers.delete(id);

  const call = (fn, args) => {
    try {
      if (typeof fn === 'function') fn(...args);
      else (0, eval)(String(fn));
    } catch (e) {
      console.error('[pv-time]', e);
    }
  };

  const runTimersUntil = (target) => {
    for (let guard = 0; guard < 10000; guard++) {
      let next = null;
      for (const t of timers.values()) if (t.at <= target && (!next || t.at < next.at || (t.at === next.at && t.id < next.id))) next = t;
      if (!next) break;
      now = Math.max(now, next.at);
      if (next.every) next.at += next.every;
      else timers.delete(next.id);
      call(next.fn, next.args);
    }
    now = target;
  };

  const runRafs = () => {
    const batch = [...rafs.values()];
    rafs.clear();
    const ts = vPerf();
    for (const fn of batch) call(fn, [ts]);
  };

  // --- CSS / WAAPI animations ---------------------------------------------------
  const ours = new WeakSet();
  const adopt = () => {
    let list = [];
    try {
      list = document.getAnimations();
    } catch {}
    for (const a of list) {
      if (a.playState === 'running' || a.pending) {
        try {
          a.pause();
          if (a.currentTime == null) a.currentTime = 0;
          ours.add(a);
        } catch {}
      }
    }
    return list;
  };
  const stepAnimations = (dt) => {
    for (const a of adopt()) {
      if (!ours.has(a) || a.playState !== 'paused') continue;
      try {
        const rate = a.playbackRate || 1;
        const t = (Number(a.currentTime) || 0) + dt * rate;
        const end = a.effect ? a.effect.getComputedTiming().endTime : Infinity;
        if (Number.isFinite(Number(end)) && rate > 0 && t >= Number(end)) {
          ours.delete(a);
          a.finish(); // fires animationend / transitionend / finished promise
        } else {
          a.currentTime = t;
        }
      } catch {}
    }
  };

  // --- SVG SMIL + media ---------------------------------------------------------
  const stepSvg = () => {
    for (const svg of document.querySelectorAll('svg')) {
      try {
        if (!svg.__pv) {
          svg.pauseAnimations();
          svg.__pv = { t0: now, base: svg.getCurrentTime() };
        }
        svg.setCurrentTime(svg.__pv.base + (now - svg.__pv.t0) / 1000);
      } catch {}
    }
  };
  const stepMedia = (dt) => {
    const waits = [];
    for (const m of document.querySelectorAll('video, audio')) {
      if (m.dataset.pvManual != null) continue; // the stage drives this one itself
      if (!m.__pv && !m.paused) {
        m.pause();
        m.__pv = true;
      }
      if (!m.__pv) continue;
      let t = m.currentTime + (dt / 1000) * (m.playbackRate || 1);
      if (Number.isFinite(m.duration) && t >= m.duration) t = m.loop ? t % m.duration : m.duration;
      if (Math.abs(t - m.currentTime) < 1e-4) continue;
      waits.push(
        new Promise((res) => {
          const done = () => (real.clearTimeout(k), res());
          const k = real.setTimeout(done, 400);
          m.addEventListener('seeked', done, { once: true });
          m.currentTime = t;
        })
      );
    }
    return waits;
  };

  // --- public -------------------------------------------------------------------
  const advance = async (ms) => {
    const steps = Math.max(1, Math.ceil(ms / 16.667));
    const dt = ms / steps;
    let waits = [];
    for (let i = 0; i < steps; i++) {
      runTimersUntil(now + dt);
      stepAnimations(dt);
      runRafs();
    }
    stepSvg();
    waits = stepMedia(ms);
    adopt(); // anything the callbacks just started must not run on the real clock
    if (waits.length) await Promise.all(waits);
    return now;
  };

  window.__pvTime = {
    advance,
    sync: () => void adopt(),
    now: () => now,
    real,
    // two real frames, so style/layout/paint from the last tick is on screen
    paint: () => new Promise((r) => real.raf(() => real.raf(() => r()))),
  };

  // Catch animations that start during parsing/first paint.
  const earlyTick = () => {
    adopt();
    if (now === 0) real.setTimeout(earlyTick, 8);
  };
  real.setTimeout(earlyTick, 0);
})();
