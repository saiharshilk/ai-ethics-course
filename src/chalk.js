// Chalk writing: single-stroke font → timed centre lines → ribbons with a chalk shader
import * as THREE from 'three';
import FONT from './font.json';
import { CHALK_VS, CHALK_FS } from './glsl.js';

const CAP = 662, SL = .17;
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const glyphs = new Map();
function glyph(ch) {
  ch = ch === '’' || ch === '‘' ? "'" : ch; if (glyphs.has(ch)) return glyphs.get(ch);
  const g = FONT[ch] || FONT['?'], subs = []; let cur = null; const re = /([ML])\s*([-\d.]+)\s+([-\d.]+)/g; let m;
  while ((m = re.exec(g[1]))) { if (m[1] === 'M') subs.push(cur = []); cur.push([+m[2], +m[3]]); }
  const o = { adv: g[0], subs: subs.map(smooth) }; glyphs.set(ch, o); return o;
}
function smooth(p) { // Catmull-Rom through soft corners, keep hard ones
  if (p.length < 3) return p; const out = [p[0]], hard = p.map((q, i) => { if (!i || i === p.length - 1) return true; const a = p[i - 1], b = p[i + 1], u = [q[0] - a[0], q[1] - a[1]], v = [b[0] - q[0], b[1] - q[1]]; return (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) + 1e-6) < .42; });
  for (let i = 0; i < p.length - 1; i++) { const p1 = p[i], p2 = p[i + 1], p0 = hard[i] ? [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]] : p[i - 1], p3 = hard[i + 1] ? [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]] : p[i + 2]; const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 26));
    for (let k = 1; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(c => .5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t3))); } }
  return out;
}
export const textWidth = (s, size) => [...s].reduce((w, c) => w + (c === ' ' ? 250 : glyph(c).adv), 0) * size / CAP;
export function wrap(s, size, maxW) { const L = []; for (const para of s.split('\n')) { let l = ''; for (const w of para.split(' ')) { const t = l ? l + ' ' + w : w; if (l && textWidth(t, size) > maxW) { L.push(l); l = w; } else l = t; } L.push(l); } return L; }

// → [{pts:[[x,y]..], w}]  (x,y): baseline-left of the first line
export function text(str, x, y, size, o = {}) {
  const lines = Array.isArray(str) ? str : wrap(str, size, o.maxW || 1e9), lh = (o.lh || 1.95) * size, k = size / CAP, out = []; seed = 7 + str.length * 131;
  lines.forEach((ln, li) => { let cx = x + (o.center ? -textWidth(ln, size) / 2 : 0); const by = y - li * lh, ph = rnd() * 6; [...ln].forEach((c, i) => {
    if (c === ' ') { cx += 250 * k; return; } const g = glyph(c), dy = (Math.sin(i * .5 + ph) * .018 + (rnd() - .5) * .025) * size, rs = 1 + (rnd() - .5) * .05, sl = (o.slant ?? SL) + (rnd() - .5) * .035;
    for (const s of g.subs) out.push({ pts: s.map(p => [cx + (p[0] + p[1] * sl) * k * rs, by + dy + p[1] * k * rs]), w: (o.w || .098) * size }); cx += g.adv * k; }); });
  out.lines = lines.length; out.bottom = y - (lines.length - 1) * lh; return out;
}
// drawing helpers (hand wobble)
const wob = (pts, a) => pts.map((p, i) => [p[0] + Math.sin(i * .9 + pts.length) * a, p[1] + Math.cos(i * .7 + pts.length * 2) * a]);
export const D = {
  line: (a, b, w, n = 14) => ({ pts: wob(Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]), w * .10), w }),
  poly: (p, w) => { const o = []; for (let i = 0; i < p.length - 1; i++) { const n = 10; for (let k = i ? 1 : 0; k <= n; k++) o.push([p[i][0] + (p[i + 1][0] - p[i][0]) * k / n, p[i][1] + (p[i + 1][1] - p[i][1]) * k / n]); } return { pts: wob(o, w * .10), w }; },
  arc: (c, rx, ry, a0, a1, w) => { const n = Math.max(10, Math.ceil(Math.abs(a1 - a0) * 9)); return { pts: Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n, r = 1 + .012 * Math.sin(a * 2.3 + rx * 9); return [c[0] + Math.cos(a) * rx * r, c[1] + Math.sin(a) * ry * r]; }), w }; },
  circle: (c, r, w, ry = r) => D.arc(c, r, ry, 1.9, 1.9 + Math.PI * 2.05, w),
  rrect: (x, y, W, H, r, w) => { const p = [], q = (cx, cy, a) => { for (let i = 0; i <= 5; i++) { const t = a + Math.PI / 2 * i / 5; p.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } }; q(x + W - r, y + H - r, 0); q(x + r, y + H - r, Math.PI / 2); q(x + r, y + r, Math.PI); q(x + W - r, y + r, Math.PI * 1.5); p.push([x + W, y + H - r * .8]); return D.poly2(p, w); },
  poly2: (p, w) => { const o = [p[0]]; for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), n = Math.max(1, Math.ceil(L / (w * 6))); for (let k = 1; k <= n; k++) o.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k / n, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k / n]); } return { pts: wob(o, w * .08), w }; },
  arrow: (a, b, w, h = .08) => { const t = Math.atan2(b[1] - a[1], b[0] - a[0]); return [D.line(a, b, w), D.poly([[b[0] - Math.cos(t - .5) * h, b[1] - Math.sin(t - .5) * h], b, [b[0] - Math.cos(t + .5) * h, b[1] - Math.sin(t + .5) * h]], w)]; },
  hatch: (x, y, W, H, n, w) => Array.from({ length: n }, (_, i) => D.line([x + W * i / n, y], [x + W * (i + .9) / n, y + H], w, 6)),
};

const chalkU = {}; export const setChalkShared = u => Object.assign(chalkU, u);
export class Piece {
  /** strokes in frame coordinates; frame = {o,r,u,n} (Vector3); dur = seconds to write */
  constructor(strokes, frame, dur, o = {}) {
    this.frame = frame; this.dur = dur; this.o = o; const pos = [], aL = [], aS = [], idx = [], tl = []; let t = 0; const lift = o.lift ?? .09; // tl: [t,x,y,down]
    const lens = strokes.map(s => { let l = 0; for (let i = 1; i < s.pts.length; i++) l += Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]); return l; });
    const avg = lens.reduce((a, b) => a + b, 0) / Math.max(1, strokes.length), un = avg || 1; let total = 0; lens.forEach((l, i) => total += l + un * .22 + (i ? Math.min(un * 3, Math.hypot(strokes[i].pts[0][0] - strokes[i - 1].pts.at(-1)[0], strokes[i].pts[0][1] - strokes[i - 1].pts.at(-1)[1])) * .35 : 0)); const k = dur / total;
    const { o: O, r: Rr, u: U, n: Nn } = frame, off = o.off ?? .0015; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    strokes.forEach((s, si) => {
      if (si) { const a = strokes[si - 1].pts.at(-1), b = s.pts[0]; t += Math.min(un * 3, Math.hypot(b[0] - a[0], b[1] - a[1])) * .35 * k; }
      let p = s.pts; if (p.length === 1 || lens[si] < s.w * .2) p = [p[0], [p[0][0] + s.w * .3, p[0][1] - s.w * .1]]; const hw = s.w * .5 * 1.7, n = p.length, base = pos.length / 3; let acc = 0; const L = Math.max(lens[si], s.w * .3), dl = L * k + un * .22 * k, rr = Math.random();
      // extend for round caps
      const dir = i => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
      const put = (x, y, d, tt, e) => { for (const sd of [-1, 1]) { const X = x - d[1] * hw * sd, Y = y + d[0] * hw * sd; pos.push(O.x + Rr.x * X + U.x * Y + Nn.x * off, O.y + Rr.y * X + U.y * Y + Nn.y * off, O.z + Rr.z * X + U.z * Y + Nn.z * off); aL.push(X, Y); aS.push(tt, sd, e, rr); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } };
      const hc = s.w * .5, d0 = dir(0), d1 = dir(n - 1); put(p[0][0] - d0[0] * hc, p[0][1] - d0[1] * hc, d0, t, 0);
      for (let i = 0; i < n; i++) { if (i) acc += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const tt = t + dl * acc / L; put(p[i][0], p[i][1], dir(i), tt, 1 + Math.min(acc, L - acc) / hc); tl.push(tt, p[i][0], p[i][1], 1); }
      put(p[n - 1][0] + d1[0] * hc, p[n - 1][1] + d1[1] * hc, d1, t + dl, 0); tl.push(t + dl, p[n - 1][0], p[n - 1][1], 0);
      for (let i = 0; i < n + 1; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } t += dl;
    });
    this.tl = tl; this.box = [x0, y0, x1, y1]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(aL, 2)); g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 4)); g.setIndex(idx);
    const wAvg = strokes.reduce((a, s) => a + s.w, 0) / strokes.length, S = frame.surface || {};
    this.mat = new THREE.ShaderMaterial({ vertexShader: CHALK_VS, fragmentShader: CHALK_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...chalkU, map: { value: S.map || null }, uP: { value: 0 }, uErase: { value: 0 }, uLit: { value: S.map ? (S.white ? 1 : 2) : 0 }, uGainC: { value: S.gain ?? 1 }, uGrain: { value: (o.grain || .055) / wAvg }, uAlpha: { value: 1 }, uFog: { value: S.fog || 0 }, uGlow: { value: 0 }, uDimF: { value: 1 }, uMapX: { value: S.mx || new THREE.Vector4() }, uMapY: { value: S.my || new THREE.Vector4() }, uCol: { value: new THREE.Color(...(o.col || [.86, .85, .80])) }, uWipeX: { value: new THREE.Vector2(...(o.wipe || [x0, x1])) } } });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = o.order || 5; this.mesh.visible = false; this.w = wAvg;
  }
  tip(t) { // {x,y,down}
    const T = this.tl, n = T.length / 4; if (t <= T[0]) return { x: T[1], y: T[2], down: 0 }; if (t >= T[(n - 1) * 4]) return { x: T[n * 4 - 3], y: T[n * 4 - 2], down: 0 };
    let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; T[m * 4] <= t ? a = m : b = m; } const k = (t - T[a * 4]) / Math.max(1e-6, T[b * 4] - T[a * 4]);
    return { x: T[a * 4 + 1] + (T[b * 4 + 1] - T[a * 4 + 1]) * k, y: T[a * 4 + 2] + (T[b * 4 + 2] - T[a * 4 + 2]) * k, down: T[a * 4 + 3] };
  }
  world(x, y, h = 0) { const { o, r, u, n } = this.frame; return new THREE.Vector3().copy(o).addScaledVector(r, x).addScaledVector(u, y).addScaledVector(n, h); }
}

export function scriptTexture(S = 2048) { // the page of confident text that floods the room
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.lineCap = x.lineJoin = 'round';
  const T = globalThis.__LESSON__?.flood || ['once upon a time the next word followed the last word and the word after that sounded right', 'a sentence can be smooth and sure and still be wrong and the page will not tell you which', 'the most likely word came next and then the most likely word came next', 'it sounded like a textbook and it sounded like a teacher and nobody had checked', 'and so the story went on one piece at a time over the wall and across the floor', 'every line was neat and every line was certain and the facts were somewhere else', 'the pattern knew how an answer looks but not whether the answer was true'];
  const R = 32, h = S / R, z = h * .50 / CAP; for (let r = 0; r < R; r++) { let cx = -((r * 397) % 700), i = 0; const s = (T[r % 7] + ' ' + T[(r * 3 + 2) % 7] + ' ' + T[(r * 5 + 1) % 7] + ' ').repeat(3), y = r * h + h * .74, end = cx + S; x.strokeStyle = `rgba(255,255,255,${.62 + .38 * Math.abs(Math.sin(r * 2.7))})`; x.lineWidth = h * .062;
    while (cx < end) { const ch = s[i++]; if (ch === ' ') { cx += 250 * z; continue; } const g = glyph(ch); for (const off of [0, S]) { for (const sub of g.subs) { x.beginPath(); sub.forEach((p, k) => { const X = cx + off + (p[0] + p[1] * SL) * z, Y = y - p[1] * z; k ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); } } cx += g.adv * z; } }
  return c;
}
export function ghostTexture(W = 2048, H = 748) { // half-erased maths from earlier lessons
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round'; seed = 99;
  const put = (s, X, Y, size, a, bl) => { x.filter = `blur(${bl}px)`; x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = size * .1; for (const st of text(s, 0, 0, size)) { x.beginPath(); st.pts.forEach((p, k) => k ? x.lineTo(X + p[0], Y - p[1]) : x.moveTo(X + p[0], Y - p[1])); x.stroke(); } };
  [['48 × 7 = 336', 1240, 130, 62], ['+', 660, 420, 70], ['tion', 420, 640, 88], ['x + 12 = 40', 1420, 560, 54], ['du, de la, des', 150, 250, 44], ['chapter 8', 980, 660, 60], ['3', 1890, 330, 110], ['r r r r', 90, 470, 50], ['1/2 + 1/4', 760, 210, 52], ['read p. 112', 1560, 250, 46]].forEach(([s, X, Y, z], i) => put(s, X, Y, z, .20 + .16 * rnd(), 1.4 + rnd() * 1.6));
  for (let i = 0; i < 46; i++) { x.filter = `blur(${7 + rnd() * 10}px)`; x.strokeStyle = `rgba(255,255,255,${.03 + rnd() * .055})`; x.lineWidth = 34 + rnd() * 34; x.beginPath(); const X = rnd() * W, Y = rnd() * H; x.arc(X, Y + 200, 180 + rnd() * 260, 3.6 + rnd() * .8, 5 + rnd() * .9); x.stroke(); }
  x.filter = 'none'; for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(255,255,255,${.05 + rnd() * .12})`; x.lineWidth = .8 + rnd(); x.beginPath(); const X = rnd() * W, Y = rnd() * H; x.moveTo(X, Y); x.lineTo(X + (rnd() - .5) * 120, Y + (rnd() - .5) * 50); x.stroke(); }
  return c;
}
export { rnd };
