// All site behaviour. Listeners on document/window attach once; per-page setup runs on astro:page-load.
// Nothing here sends or collects anything.
import Lenis from 'lenis';
import { navigate } from 'astro:transitions/client';
import { runIntro } from './intro';
import { dissolve, cover } from './transition';
import { mountScenes, unmountScenes } from './spline';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];
const store = {
  get: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* private mode */ } },
};

/* ---------- dialogs ---------- */
let lenis: Lenis | null = null;
function openDialog(id: string) {
  const d = document.getElementById(id) as HTMLDialogElement | null;
  if (!d || d.open) return;
  $$<HTMLDialogElement>('dialog[open]').forEach((o) => o.close());
  d.showModal();
  lenis?.stop();
  d.addEventListener('close', () => lenis?.start(), { once: true });
  if (id === 'menu') {
    const input = $<HTMLInputElement>('.palette input', d)!;
    input.value = '';
    search('');
    input.focus();
  }
}

/* ---------- command palette ---------- */
type Entry = { kind: string; title: string; text: string; url: string };
let results: Entry[] = [];
let active = 0;
function search(q: string) {
  const all: Entry[] = JSON.parse($('#search-index')!.textContent!);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const found: { e: Entry; score: number }[] = [];
  for (const e of all) {
    const title = e.title.toLowerCase();
    const hay = `${e.kind} ${title} ${e.text}`.toLowerCase();
    if (words.every((w) => hay.includes(w))) {
      found.push({ e, score: words.filter((w) => title.includes(w)).length * 2 + (e.kind === 'Safety' ? 2 : e.kind === 'Page' ? 1 : 0) });
    }
  }
  results = words.length ? found.sort((a, b) => b.score - a.score).slice(0, 12).map((x) => x.e) : [];
  // With nothing typed the menu shows its seven big words; typing swaps in results.
  $('#menu')!.toggleAttribute('data-searching', words.length > 0);
  $('#palette-list')!.replaceChildren(...results.map((r, i) => {
    const li = document.createElement('li');
    li.id = `r${i}`;
    li.setAttribute('role', 'option');
    const a = document.createElement('a');
    a.href = r.url;
    a.tabIndex = -1;
    const kind = document.createElement('small');
    kind.textContent = r.kind;
    const title = document.createElement('span');
    title.textContent = r.title;
    a.append(kind, title);
    li.append(a);
    return li;
  }));
  $('.palette-empty')!.hidden = !words.length || results.length > 0;
  select(0);
}
function select(i: number) {
  const items = $$('#palette-list li');
  active = items.length ? (i + items.length) % items.length : 0;
  items.forEach((li, n) => li.setAttribute('aria-selected', String(n === active)));
  const input = $('.palette input')!;
  if (items.length) {
    input.setAttribute('aria-activedescendant', `r${active}`);
    items[active].scrollIntoView({ block: 'nearest' });
  } else input.removeAttribute('aria-activedescendant');
}

/* ---------- tabs (Safety sections, Program sessions) ---------- */
function scrollToY(top: number) {
  if (lenis) lenis.scrollTo(top, { immediate: true, force: true });
  else window.scrollTo({ top, behavior: 'instant' });
}
/** Shows the panel named in the URL hash (or the first). With `scroll`, brings the tab set into view. */
function showTab(scroll: boolean) {
  const wanted = decodeURIComponent(location.hash.slice(1));
  $$('[data-tabs]').forEach((box) => {
    const panels = $$('[data-panel]', box);
    const current = panels.find((p) => p.id === wanted) ?? panels[0];
    panels.forEach((p) => { p.hidden = p !== current; });
    box.setAttribute('data-ready', '');
    $$('[data-tab]', box).forEach((t) => {
      const on = t.dataset.tab === current.id;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    if (scroll && wanted === current.id) {
      const header = $('.top')!.offsetHeight;
      // Wide Safety layout keeps tabs beside the text; stacked layouts jump to the text itself.
      const stacked = box.classList.contains('side') && innerWidth <= 860;
      const target = stacked ? current : box;
      scrollToY(target.getBoundingClientRect().top + scrollY - header);
    }
  });
}
function setupTabs() {
  $$('[data-tabs]').forEach((box) => {
    const list = $('.tablist', box)!;
    list.setAttribute('role', 'tablist');
    if (box.classList.contains('side') && innerWidth > 860) list.setAttribute('aria-orientation', 'vertical');
    $$('[data-tab]', box).forEach((t) => {
      t.setAttribute('role', 'tab');
      t.setAttribute('aria-controls', t.dataset.tab!);
    });
    $$('[data-panel]', box).forEach((p) => {
      p.setAttribute('role', 'tabpanel');
      p.setAttribute('aria-labelledby', `tab-${p.id}`);
      p.tabIndex = 0;
    });
  });
}
/** Switching tabs rewrites the current history entry, so Back leaves the page instead of replaying tabs. */
function goTab(id: string) {
  history.replaceState(history.state, '', `#${id}`);
  showTab(false);
}

/* ---------- FAQ search ---------- */
function filterFaq(q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  let shown = 0;
  $$('[data-faq]').forEach((d) => {
    const hit = words.every((w) => d.textContent!.toLowerCase().includes(w));
    d.hidden = !hit;
    if (hit) shown++;
  });
  $('[data-faq-empty]')!.hidden = shown > 0;
  $('[data-faq-count]')!.textContent = words.length ? `${shown} ${shown === 1 ? 'answer' : 'answers'}` : '';
}

/* ---------- ambient sound: off until asked; a warm pad with soft bell notes ---------- */
let audio: AudioContext | null = null;
let gain: GainNode | null = null;
let master: BiquadFilterNode | null = null;
let chimeTimer = 0;
let soundOn = false;
const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
function chime() {
  if (!soundOn || !audio || !master) return;
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const env = audio.createGain();
  osc.type = 'sine';
  osc.frequency.value = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];
  env.gain.setValueAtTime(0, now);
  env.gain.linearRampToValueAtTime(0.16, now + 0.03);
  env.gain.exponentialRampToValueAtTime(0.0008, now + 2.4);
  osc.connect(env).connect(master);
  osc.start(now);
  osc.stop(now + 2.5);
  chimeTimer = window.setTimeout(chime, 2400 + Math.random() * 3600);
}
function toggleSound() {
  soundOn = !soundOn;
  if (!audio) {
    audio = new AudioContext();
    gain = audio.createGain();
    gain.gain.value = 0;
    master = audio.createBiquadFilter();
    master.type = 'lowpass';
    master.frequency.value = 2200;
    master.connect(gain).connect(audio.destination);
    // A soft C major pad: root, fifth, octave, third and fifth above, each breathing slowly.
    [130.81, 196, 261.63, 329.63, 392].forEach((f, i) => {
      const osc = audio!.createOscillator();
      const level = audio!.createGain();
      const lfo = audio!.createOscillator();
      const depth = audio!.createGain();
      osc.frequency.value = f;
      level.gain.value = 0.2 - i * 0.025;
      lfo.frequency.value = 0.06 + i * 0.027;
      depth.gain.value = level.gain.value * 0.55;
      lfo.connect(depth).connect(level.gain);
      osc.connect(level).connect(master!);
      osc.start();
      lfo.start();
    });
  }
  audio.resume();
  gain!.gain.setTargetAtTime(soundOn ? 0.1 : 0, audio.currentTime, 0.5);
  clearTimeout(chimeTimer);
  if (soundOn) chimeTimer = window.setTimeout(chime, 900);
  paintSound();
}
function paintSound() {
  const b = $('[data-sound]');
  b?.setAttribute('aria-pressed', String(soundOn));
  b?.setAttribute('aria-label', soundOn ? 'Turn ambient sound off' : 'Turn ambient sound on');
  const label = $('[data-sound] .label');
  if (label) label.textContent = soundOn ? 'Sound on' : 'Sound';
}
document.addEventListener('visibilitychange', () => {
  if (!audio) return;
  if (document.hidden) { audio.suspend(); clearTimeout(chimeTimer); }
  else if (soundOn) { audio.resume(); chimeTimer = window.setTimeout(chime, 900); }
});

/* ---------- global listeners (once) ---------- */
document.addEventListener('click', (e) => {
  const t = e.target as Element;
  const opener = t.closest<HTMLElement>('[data-open]');
  if (opener) return openDialog(opener.dataset.open!);
  if (t.closest('[data-close]')) return t.closest('dialog')!.close();
  if (t.closest('[data-sound]')) return toggleSound();
  if (t.closest('[data-print]')) return window.print();
  if (t instanceof HTMLDialogElement) {
    const r = t.getBoundingClientRect();
    const m = e as MouseEvent;
    if (m.clientX < r.left || m.clientX > r.right || m.clientY < r.top || m.clientY > r.bottom) t.close();
    return;
  }
  const link = t.closest('a');
  if (!link) return;
  link.closest('dialog')?.close();
  const m = e as MouseEvent;
  const world = $('[data-world].live') as (HTMLElement & { push?: () => Promise<string> }) | null;
  if (document.documentElement.dataset.page === 'home' && world?.push && !calm.matches && innerWidth >= 760 && !m.metaKey && !m.ctrlKey && !m.shiftKey && m.button === 0
    && /\/safety\/$/.test(link.pathname) && scrollY < innerHeight * 0.5) {
    e.preventDefault();
    const to = link.pathname + link.hash;
    document.documentElement.classList.add('leaving');
    world.push().then((shot) => { cover(shot); navigate(to); });
    return;
  }
  const tab = link.closest<HTMLElement>('[data-tab]');
  if (tab) {
    e.preventDefault(); // tells the page router to leave this click alone
    goTab(tab.dataset.tab!);
  } else if (link.hash && link.pathname === location.pathname) {
    setTimeout(() => showTab(true), 40);
  }
}, true);

document.addEventListener('input', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.closest('.palette')) search(t.value);
  if (t.matches('[data-faq-search]')) filterFaq(t.value);
});
document.addEventListener('change', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.matches('[data-shortcuts]')) store.set('cw-keys', t.checked ? 'on' : 'off');
});
function preview(n: string) {
  $$('[data-preview-panel]').forEach((p) => p.toggleAttribute('data-active', p.dataset.previewPanel === n));
}
document.addEventListener('pointerover', (e) => {
  const t = e.target as Element;
  const item = t.closest<HTMLElement>('[data-preview]');
  if (item) preview(item.dataset.preview!);
  const row = t.closest<HTMLElement>('#palette-list li');
  if (row) select($$('#palette-list li').indexOf(row));
});
document.addEventListener('focusin', (e) => {
  const item = (e.target as Element).closest<HTMLElement>('[data-preview]');
  if (item) preview(item.dataset.preview!);
});

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    const d = document.getElementById('menu') as HTMLDialogElement;
    return d.open ? d.close() : openDialog('menu');
  }
  const t = e.target as HTMLElement;
  if (t.closest?.('.palette')) {
    if (e.key === 'ArrowDown') { e.preventDefault(); select(active + 1); }
    if (e.key === 'ArrowUp') { e.preventDefault(); select(active - 1); }
    if (e.key === 'Enter' && results[active] && t.matches('input')) {
      e.preventDefault();
      $('#palette-list li[aria-selected="true"] a')!.click();
    }
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || $('dialog[open]')) return;

  const tab = t.closest?.<HTMLElement>('[data-tab]');
  if (tab && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
    e.preventDefault();
    const all = $$('[data-tab]', tab.parentElement!);
    const step = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : (all.indexOf(tab) + step + all.length) % all.length;
    goTab(all[j].dataset.tab!);
    all[j].focus();
    return;
  }
  if (t.matches?.('input, textarea, select') || store.get('cw-keys') === 'off') return;
  if (e.key === 'ArrowLeft') $('[data-prev]')?.click();
  if (e.key === 'ArrowRight') $('[data-next]')?.click();
  if (/^[1-6]$/.test(e.key) && document.getElementById(`session-${e.key}`)) {
    goTab(`session-${e.key}`);
    showTab(true);
  }
});

addEventListener('hashchange', () => showTab(true));
addEventListener('popstate', () => setTimeout(() => showTab(false)));

/* ---------- cursor ring (mouse only) ---------- */
let cx = 0, cy = 0, tx = 0, ty = 0, cursorFrame = 0;
let magnet: DOMRect | null = null;
function moveCursor() {
  const gx = magnet ? magnet.left + magnet.width / 2 + (tx - magnet.left - magnet.width / 2) * 0.25 : tx;
  const gy = magnet ? magnet.top + magnet.height / 2 + (ty - magnet.top - magnet.height / 2) * 0.25 : ty;
  cx += (gx - cx) * 0.22;
  cy += (gy - cy) * 0.22;
  const c = $('.cursor');
  if (c) c.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
  cursorFrame = Math.abs(gx - cx) + Math.abs(gy - cy) > 0.2 ? requestAnimationFrame(moveCursor) : 0;
}
addEventListener('pointermove', (e) => {
  if (!fine.matches || calm.matches) return;
  tx = e.clientX;
  ty = e.clientY;
  const hit = (e.target as Element).closest?.('a, button, summary');
  const r = hit?.getBoundingClientRect() ?? null;
  magnet = r && r.width < 180 && r.height < 64 ? r : null;
  const c = $('.cursor');
  c?.classList.add('on');
  c?.classList.toggle('big', !!hit);
  if (!cursorFrame) cursorFrame = requestAnimationFrame(moveCursor);
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => $('.cursor')?.classList.remove('on'));

/* ---------- per page ---------- */
document.addEventListener('astro:before-swap', (e) => {
  const next = (e as Event & { newDocument: Document }).newDocument.documentElement;
  next.classList.add('js');
  if (document.documentElement.classList.contains('leaving')) next.classList.add('no-wipe');
  lenis?.destroy();
  lenis = null;
  unmountScenes();
});

document.addEventListener('astro:page-load', () => {
  // Smooth scrolling for mouse and trackpad only; touch and reduced motion keep native scrolling.
  if (!lenis && !calm.matches && fine.matches) lenis = new Lenis({ autoRaf: true, lerp: 0.14, allowNestedScroll: true });
  setupTabs();
  showTab(!!location.hash);
  paintSound();
  const keys = $<HTMLInputElement>('[data-shortcuts]');
  if (keys) keys.checked = store.get('cw-keys') !== 'off';

  runIntro();
  dissolve();
  mountScenes();

  const world = $('[data-world]');
  if (world) import('./world').then((m) => m.mount(world));

  const tip = $('.tip');
  if (tip && fine.matches && !store.get('cw-tip')) {
    setTimeout(() => {
      if (!tip.isConnected) return;
      store.set('cw-tip', '1');
      tip.textContent = tip.dataset.text!;
      setTimeout(() => { tip.textContent = ''; }, 6000);
    }, 3500);
  }
});
