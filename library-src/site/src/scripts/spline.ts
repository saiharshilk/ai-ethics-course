// Plays the owner's Spline scenes, from this site only. Each scene loads when its frame scrolls into
// view and is disposed when it leaves, so there is never more than one WebGL scene on screen.
// A still image (rendered from the same edited scene) shows first, and stays on devices that
// cannot or should not run 3D.
type App = {
  load(url: string): Promise<void>;
  dispose(): void; stop(): void; play(): void;
  setZoom(z: number): void; setBackgroundColor(c: string): void;
  findObjectByName(n: string): { visible: boolean; color?: string } | undefined;
  getAllObjects(): { name: string; type?: string; color?: string }[];
};
type Config = { spin?: string[]; file: string; zoom?: number; hide?: string[]; lights?: string[]; light?: string };

// The owner lifted "show exactly as they are": each scene is fitted to the site's palette.
const SCENES: Record<string, Config> = {
  // A pipeline toy: left as designed; the frame greys its purple glow.
  'data-flow': { file: 'data-flow' },
  // A grey Earth: backdrop cleared so the page's black shows, zoomed out so the whole globe fits a small frame.
  'earth-globe': { file: 'earth-globe', zoom: 1.2, spin: ['Sphere'] },
  // An orange AI chip: unknown logo hidden, lights made white (the frame greys the rest), zoomed out a little.
  'earth-clouds': { file: 'earth-clouds', zoom: 0.95, spin: ['ai chip ', 'stand '], hide: ['logo'], lights: ['Point Light'] },
  // The little bot: its "Get in touch" button (which linked to someone else's page) is hidden, lights white.
  cute: { file: 'chrome-objects', hide: ['Button', 'Text', 'Botón'], lights: ['Spot Light'] },
};

// Fonts the scenes name by Google address are answered from copies on this site, so a visitor's
// browser never contacts anyone else. (Same files, same look.)
const G = 'https://fonts.gstatic.com/s/';
const FONTS: Record<string, string> = {
  [`${G}roboto/v30/KFOlCnqEu92Fr1MmWUlvAx05IsDqlA.ttf`]: 'KFOlCnqEu92Fr1MmWUlvAx05IsDqlA.ttf',
  [`${G}rubik/v21/iJWZBXyIfDnIV5PNhY1KTN7Z-Yh-2Y-1UE80V4bVkA.ttf`]: 'iJWZBXyIfDnIV5PNhY1KTN7Z-Yh-2Y-1UE80V4bVkA.ttf',
  [`${G}manrope/v13/xn7_YHE41ni1AdIRqAuZuw1Bx9mbZk59E-_F87jxeN7B.ttf`]: 'manrope.ttf',
  [`${G}inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuI6fMZhrib2Bg-4.ttf`]: 'UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuI6fMZhrib2Bg-4.ttf',
  [`${G}inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuGKYMZhrib2Bg-4.ttf`]: 'UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuGKYMZhrib2Bg-4.ttf',
  [`${G}inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfMZhrib2Bg-4.ttf`]: 'UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfMZhrib2Bg-4.ttf',
};

const capture = () => !!(window as unknown as { __cwStill?: boolean }).__cwStill;
let base = '';
let runtime: Promise<{ Application: new (c: HTMLCanvasElement, o?: object) => App }> | null = null;
let shimmed = false;
let active: { frame: HTMLElement; app: App; canvas: HTMLCanvasElement; off?: () => void } | null = null;
let loading: HTMLElement | null = null;
let io: IntersectionObserver | null = null;
// Scenes are heavy, so they wake on the visitor's first move, touch or key. Until then the still shows,
// and the page's own loading stays fast.
let awake = false;
let wakeFn: (() => void) | null = null;
const sleepTest = () => !!(window as unknown as { __cwSleep?: boolean }).__cwSleep;
const WAKE = ['pointermove', 'pointerdown', 'keydown', 'touchstart', 'wheel'] as const;

function shim() {
  if (shimmed) return;
  shimmed = true;
  const real = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const local = FONTS[url];
    return real(local ? `${base}fonts/spline/${local}` : input, init);
  };
}

function capable(): boolean {
  if (capture()) return true;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (n.connection?.saveData || (n.deviceMemory ?? 8) < 4 || (n.hardwareConcurrency ?? 8) < 4) return false;
  try {
    const probe = document.createElement('canvas');
    return !!probe.getContext('webgl', { failIfMajorPerformanceCaveat: true });
  } catch { return false; }
}

function edit(app: App, cfg: Config) {
  const run = (fn: () => void) => { try { fn(); } catch { /* an edit that does not apply is skipped */ } };
  run(() => app.setBackgroundColor('transparent'));
  if (cfg.zoom) run(() => app.setZoom(cfg.zoom!));
  for (const name of cfg.hide ?? []) run(() => { const o = app.findObjectByName(name); if (o) o.visible = false; });
  for (const name of cfg.lights ?? []) {
    run(() => app.getAllObjects().filter((o) => o.name === name).forEach((o) => { (o as { color?: string }).color = '#ffffff'; }));
  }
}

function dispose() {
  if (!active) return;
  active.off?.();
  try { active.app.dispose(); } catch { /* already gone */ }
  active.canvas.remove();
  active.frame.classList.remove('live');
  active = null;
}

async function start(frame: HTMLElement) {
  const cfg = SCENES[frame.dataset.spline ?? ''];
  if (!cfg || active?.frame === frame || loading === frame || !capable()) return;
  dispose();
  loading = frame;
  shim();
  const stage = frame.querySelector<HTMLElement>('.scene-stage') ?? frame;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  try {
    runtime ??= import(/* @vite-ignore */ new URL(`${base}rt/runtime.js`, location.href).href);
    const { Application } = await runtime;
    const app = new Application(canvas, { wasmPath: `${base}rt` });
    await app.load(`${base}3d/${cfg.file}.splinecode`);
    if (loading !== frame || !frame.isConnected) { app.dispose(); canvas.remove(); return; }
    edit(app, cfg);
    active = { frame, app, canvas };
    if (frame.dataset.track === 'window') {
      // The bot follows the cursor anywhere on the page, not only over its own canvas.
      const forward = (e: PointerEvent) => {
        if (e.target === canvas) return;
        canvas.dispatchEvent(new PointerEvent('pointermove', { clientX: e.clientX, clientY: e.clientY, bubbles: true, pointerType: 'mouse' }));
      };
      addEventListener('pointermove', forward, { passive: true });
      active.off = () => removeEventListener('pointermove', forward);
    }
    if (cfg.spin) {
      // Drag to turn the model, with a little glide after letting go. The pointer also tilts the stage in 3D.
      const objs = cfg.spin.map((n) => { try { return app.findObjectByName(n); } catch { return null; } }).filter(Boolean) as { rotation: { y: number } }[];
      let down = false, lastX = 0, vel = 0, raf = 0;
      const tick = () => {
        if (!down) vel *= 0.94;
        if (Math.abs(vel) > 0.0004) { objs.forEach((o) => { o.rotation.y += vel; }); raf = requestAnimationFrame(tick); } else raf = 0;
      };
      const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
      const onDown = (e: PointerEvent) => { down = true; lastX = e.clientX; canvas.setPointerCapture?.(e.pointerId); };
      const onMove = (e: PointerEvent) => {
        const r = canvas.getBoundingClientRect();
        canvas.style.transform = `perspective(900px) rotateY(${(((e.clientX - r.left) / r.width) - 0.5) * 8}deg) rotateX(${(0.5 - ((e.clientY - r.top) / r.height)) * 6}deg)`;
        if (!down) return;
        vel = (e.clientX - lastX) * 0.006; lastX = e.clientX; kick();
      };
      const onUp = () => { down = false; kick(); };
      const onLeave = () => { canvas.style.transform = ''; };
      canvas.addEventListener('pointerdown', onDown);
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('pointerup', onUp);
      canvas.addEventListener('pointercancel', onUp);
      canvas.addEventListener('pointerleave', onLeave);
      canvas.style.cursor = 'grab';
      active.off = () => { cancelAnimationFrame(raf); };
    }
    frame.classList.add('live');
    frame.dataset.state = 'live';
  } catch {
    canvas.remove();
  } finally {
    if (loading === frame) loading = null;
  }
}

export function mountScenes() {
  io?.disconnect();
  const frames = [...document.querySelectorAll<HTMLElement>('[data-spline]')];
  if (!frames.length) return;
  base = document.documentElement.dataset.base ?? '/';
  const visible = new Set<HTMLElement>();
  const wake = () => {
    awake = true;
    WAKE.forEach((n) => removeEventListener(n, wake));
    visible.forEach((f) => { if (f.isConnected) start(f); });
  };
  wakeFn = wake;
  if (capture() && !sleepTest()) awake = true;
  else if (!awake) WAKE.forEach((n) => addEventListener(n, wake, { passive: true, once: true }));
  io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const frame = e.target as HTMLElement;
      if (e.isIntersecting) visible.add(frame); else visible.delete(frame);
      if (e.isIntersecting && awake) start(frame);
      else if (active?.frame === frame) dispose();
      else if (loading === frame) loading = null;
    }
  }, { rootMargin: '120px 0px', threshold: 0.15 });
  frames.forEach((f) => io!.observe(f));
}

export function unmountScenes() {
  io?.disconnect();
  if (wakeFn) WAKE.forEach((n) => removeEventListener(n, wakeFn!));
  wakeFn = null;
  loading = null;
  dispose();
}

// Pause while the tab is hidden.
document.addEventListener('visibilitychange', () => {
  if (!active) return;
  try { if (document.hidden) active.app.stop(); else active.app.play(); } catch { /* ignore */ }
});
