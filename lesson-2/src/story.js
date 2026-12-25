// The lesson as a journey: every slide has a place, a camera hold, chalk pieces and world changes.
import * as THREE from 'three';
import { Piece, text, wrap, D, textWidth } from './chalk.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), V4 = (...a) => new THREE.Vector4(...a);
const YEL = [.95, .74, .30], RED = [.93, .42, .33], BLU = [.50, .72, .86], WHT = [.86, .85, .80];

// ───────── the chalk line that leaves the board and runs to the river
export function buildLine() {
  const P = []; const seg = (pts, n, w, smooth) => { const c = pts.map(p => V(...p)); const N = V(...n); if (!smooth) { for (let i = 0; i < c.length; i++) P.push([c[i], N, w]); return; } const cv = new THREE.CatmullRomCurve3(c, false, 'centripetal'), L = cv.getLength(), k = Math.ceil(L / (w * 9)); for (let i = 0; i <= k; i++) { const p = cv.getPointAt(i / k); P.push([p, N, w]); } };
  seg([[-.6, 1.03, .0325], [-1.6, 1.005, .0325], [-2.59, 1.03, .0325]], [0, 0, 1], .011, 1);
  seg([[-2.60, 1.03, .068], [-2.685, 1.035, .068]], [0, 0, 1], .011); seg([[-2.69, 1.035, .004], [-3.3, 1.07, .004], [-4.2, 1.02, .004], [-4.994, .93, .004]], [0, 0, 1], .011, 1);
  seg([[-4.995, .93, .006], [-4.995, .84, .7], [-4.995, .82, 1.6], [-4.995, .87, 2.35], [-4.995, .965, 2.60]], [1, 0, 0], .011, 1);
  seg([[-4.90, 1.0, 2.80], [-5.05, .997, 3.02], [-5.26, .997, 3.3]], [0, 1, 0], .012, 1); seg([[-5.275, .98, 3.32], [-5.275, .2, 3.38], [-5.275, -.74, 3.4]], [-1, 0, 0], .014, 1);
  seg([[-5.3, -.743, 3.4], [-7, -.743, 3.7], [-10, -.743, 4.9], [-13.5, -.743, 5.35], [-18, -.743, 5.3], [-22.5, -.743, 4.2], [-26.5, -.743, 3.45], [-30, -.743, 3.4], [-34, -.743, 3.4]], [0, 1, 0], .036, 1);
  seg([[-34, -.743, 3.4], [-60, -.743, 3.4], [-100, -.743, 3.4], [-140.8, -.743, 3.4]], [0, 1, 0], .045, 1);
  const river = P.length; for (let x = -142; x > -560; x -= 5) { const w = .10 + (-142 - x) * .0011; P.push([V(x, -1.58, 3.4), V(0, 1, 0), w, 1]); P.push([V(x - 2.9, -1.58, 3.4), V(0, 1, 0), w]); }
  const len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + P[i][0].distanceTo(P[i - 1][0]));
  return { P, len, at(x) { for (let i = 1; i < P.length; i++) if (P[i][0].x <= x) return len[i]; return len.at(-1); }, atZ(z) { for (let i = 1; i < P.length; i++) if (P[i][0].x < -4.98 && P[i][0].z >= z) return len[i]; return 0; }, point(l) { let a = 0, b = len.length - 1; l = Math.min(Math.max(l, 0), len[b]); while (b - a > 1) { const m = (a + b) >> 1; len[m] <= l ? a = m : b = m; } const k = (l - len[a]) / Math.max(1e-5, len[b] - len[a]); return P[a][0].clone().lerp(P[b][0], k); } };
}

export function buildStory(S, tex, line) {
  const xy = (ux, uy, uz, uw, vx, vy, vz, vw) => ({ mx: V4(ux, uy, uz, uw), my: V4(-vx, -vy, -vz, 1 - vw) });
  const F = {
    board: { o: V(0, 0, .0315), r: V(1, 0, 0), u: V(0, 1, 0), n: V(0, 0, 1), sc: 1, surface: { map: tex.board, white: true, gain: .92, ...xy(1 / 5.2, 0, 0, .5, 0, 1 / 1.9, 0, -.95 / 1.9) } },
    front: { o: V(0, 0, .002), r: V(1, 0, 0), u: V(0, 1, 0), n: V(0, 0, 1), sc: .6, surface: { map: tex.front, gain: 7.6, ...xy(.1, 0, 0, .5, 0, 1 / 3.4, 0, 0) } },
    left: { o: V(-4.998, 0, 0), r: V(0, 0, -1), u: V(0, 1, 0), n: V(1, 0, 0), sc: .7, surface: { map: tex.left, gain: 8.5, ...xy(0, 0, -1 / 9, 1, 0, 1 / 3.4, 0, 0) } },
    right: { o: V(4.998, 0, 0), r: V(0, 0, 1), u: V(0, 1, 0), n: V(-1, 0, 0), sc: .8, surface: { map: tex.right, gain: 8, ...xy(0, 0, 1 / 9, 0, 0, 1 / 3.4, 0, 0) } },
    desk: { o: V(0, .7815, 0), r: V(1, 0, 0), u: V(0, 0, -1), n: V(0, 1, 0), sc: .4, surface: { gain: .40 } },
    page: { o: V(0, .813, 0), r: V(1, 0, 0), u: V(0, 0, -1), n: V(0, 1, 0), sc: .4, surface: { gain: .34 } },
    yard: { o: V(0, -.744, 0), r: V(0, 0, -1), u: V(-1, 0, 0), n: V(0, 1, 0), sc: 1.3, surface: { map: tex.yard, gain: 21, ...xy(1 / 23.7, 0, 0, 29 / 23.7, 0, 0, -1 / 26, 17 / 26) } },
    wallA: { o: V(0, 0, 8.985), r: V(-1, 0, 0), u: V(0, 1, 0), n: V(0, 0, -1), sc: 1.1, surface: { map: tex.wallA, gain: 13, ...xy(1 / 7, 0, 0, 61 / 7, 0, 1 / 4.18, 0, .63 / 4.18) } },
    wallB: { o: V(0, 0, -2.185), r: V(1, 0, 0), u: V(0, 1, 0), n: V(0, 0, 1), sc: 1.1, surface: { map: tex.wallB, gain: 14, ...xy(1 / 7, 0, 0, 96 / 7, 0, 1 / 4.18, 0, .63 / 4.18) } },
  };
  const skyFrame = (p, q, fov, dist = 30) => { const c = V(...p), f = V(...q).sub(c).normalize(), r = f.clone().cross(V(0, 1, 0)).normalize(), u = r.clone().cross(f); const hh = dist * Math.tan(fov * Math.PI / 360), hw = hh * 16 / 9; return { o: c.addScaledVector(f, dist), r, u, n: f.clone().negate(), sc: hw * 2 / 5.2, hw, hh, surface: { gain: .80 } }; };

  const beats = [], pieces = []; let last = null;
  const B = (slide, step, cam, env = {}, x = {}) => { const b = { i: beats.length, slide, step, cam, env, wipe: x.wipe, shape: x.shape, fx: x.fx, items: [], dur: x.dur || 0, stick: x.stick }; beats.push(b); return b; };
  const put = (b, frame, strokes, at, dur, o = {}) => { const p = new Piece(strokes, F[frame] || frame, dur, o); p.birth = b.i; p.at = at; p.group = o.group || null; pieces.push(p); b.items.push(p); b.dur = Math.max(b.dur, at + dur + .15); return p; };
  /** text block: kicker, title, story on `b1`, takeaway on `b2` */
  function block(b1, b2, frame, i, x, y, w, s, at, o = {}) {
    const sl = S[i], g = o.group, so = { group: g, ...o.piece }, kick = sl.kick.replace(/\s+/g, ' ');
    let t = at; const T = text(sl.title, x, y - .375 * s, .195 * s, { maxW: w * (o.tw || 1.25), w: .105, lh: 1.55 });
    put(b1, frame, text(kick, x + .01 * s, y - .060 * s, .084 * s, { w: .125 }), t, .55, { ...so, col: o.kc || BLU }); t += .5;
    const td = .55 + sl.title.length * .034; put(b1, frame, T, t, td, so); t += td + .1; const y2 = T.bottom - .265 * s;
    const st = text(sl.story, x + .01 * s, y2, .100 * s, { maxW: w, w: .122, lh: 2.0 }), sd = .5 + sl.story.length * .0165; put(b1, frame, st, t, sd, so); t += sd;
    const y3 = st.bottom - .285 * s; put(b1, frame, [D.line([x + .01 * s, y3 + .155 * s], [x + w * .30, y3 + .160 * s], .008 * s)], t - .05, .2, { ...so, col: YEL });
    const A = text(sl.ask, x + .01 * s, y3 - .035 * s, .100 * s, { maxW: w, w: .126, lh: 2.0 }), ad = .5 + sl.ask.length * .0185; put(b2, frame, A, o.at2 || .15, ad, { ...so, col: YEL }); return { t, ad, bottom: A.bottom };
  }
  const wipe = (b, g, at = 0, dur = .9) => { (b.wipes ||= []).push({ g, at, dur }); };

  // camera holds
  const H = { board: { p: [.30, 1.78, 4.46], q: [.03, 1.85, 0], f: 36.5 }, boardR: { p: [.50, 1.74, 4.40], q: [.05, 1.85, 0], f: 36.5 } };
  const K = (t, h, x = {}) => ({ t, ...h, ...x });

  // ═════ 1 · title: a strike of chalk, then the pull back
  let b0 = B(0, 0, [K(0, { p: [-2.12, 2.35, .56], q: [-2.255, 2.425, 0], f: 34 })], { tod: 0, exp: 1.9, dof: .020, shaft: 0, line: 0 }, { dur: .1, stick: 'ready' });
  let b = B(0, 1, null, { exp: [1.65, 4, 3], dof: [0.0, 4, 2], shaft: [.014, 4, 3] }, { fx: 'strike' });
  const T1 = text(globalThis.__LESSON__?.lines || ['AI ethics.', 'Who gets', 'a say?'], -2.34, 2.42, .30, { lh: 1.62, w: .10 }); const title = put(b, 'board', T1, 1.45, 4.3, { group: 'g1' });
  put(b, 'board', text(S[0].story, -2.32, 1.195, .088, { w: .11 }), 5.9, .95, { group: 'g1' }); put(b, 'board', text('Burch Library · Collierville, TN', .62, 1.20, .062, { w: .11 }), 6.9, .7, { group: 'g1', col: BLU }); put(b, 'board', text('Coworkshop: Sai + Siddharth', .62, 1.075, .062, { w: .11 }), 7.5, .6, { group: 'g1', col: BLU });
  // a pair of scales, half drawn: who gets a say?
  { const w = .012, cx = 1.55, cy = 2.0; put(b, 'board', [D.line([cx, 1.45], [cx, 2.5], w * 1.3), D.line([cx - .22, 1.44], [cx + .22, 1.44], w * 1.4), D.line([cx - .62, 2.36], [cx + .62, 2.50], w * 1.2), D.circle([cx, 2.53], .035, w), D.line([cx - .62, 2.36], [cx - .80, 1.88], w * .8), D.line([cx - .62, 2.36], [cx - .44, 1.88], w * .8), D.arc([cx - .62, 1.88], .2, .12, Math.PI, Math.PI * 2, w * 1.1), D.line([cx - .82, 1.88], [cx - .42, 1.88], w), D.line([cx + .62, 2.50], [cx + .44, 2.02], w * .8), D.line([cx + .62, 2.50], [cx + .80, 2.02], w * .8), D.arc([cx + .62, 2.02], .2, .12, Math.PI, Math.PI * 2, w * 1.1), D.line([cx + .42, 2.02], [cx + .82, 2.02], w), ...text('AI', cx - .70, 1.93, .10), D.circle([cx + .56, 2.13], .035, w * .8), D.arc([cx + .56, 2.03], .055, .06, 0, Math.PI, w * .8), D.circle([cx + .70, 2.12], .033, w * .8), D.arc([cx + .70, 2.03], .05, .055, 0, Math.PI, w * .8)], 6.5, 1.9, { group: 'g1' }); }
  const tip = (t, d, up = .0, ox = .10) => { const q = title.tip(t - 1.45); return { p: [q.x + ox, q.y - .10 + up, d], q: [q.x + .02, q.y - .02, 0], f: 34 }; };
  b.cam = [K(.45, { p: [-2.16, 2.36, .47], q: [-2.265, 2.42, 0], f: 34 }), K(1.35, { p: [-2.13, 2.38, .60], q: [-2.225, 2.45, 0], f: 34 }), K(2.1, tip(2.1, .66)), K(2.8, tip(2.8, .88)), K(3.6, { p: [-1.2, 2.2, 1.5], q: [-1.5, 2.2, 0], f: 34 }), K(5.1, { p: [-.5, 1.95, 2.9], q: [-.65, 1.95, 0], f: 33 }), K(6.9, { p: [.25, 1.80, 4.4], q: [0, 1.88, 0], f: 35 }), K(8.9, { p: [.42, 1.72, 4.95], q: [.03, 1.80, 0], f: 35.5 })];

  // ═════ 2 · what is AI ethics (first look at the room)
  b = B(1, 1, [K(1.5, { p: [1.5, 1.72, 6.5], q: [.1, 1.62, 0], f: 34 }), K(3.4, H.board)], { exp: [1.6, 0, 1] }, {}); wipe(b, 'g1', 0, 1.0); let b2 = B(1, 2, [K(1.6, H.boardR)]); block(b, b2, 'board', 1, -2.36, 2.78, 2.95, 1, 1.5, { group: 'g2' });
  { const w = .012, g = { group: 'g2' }; const sq = []; for (let i = 0; i < 4; i++) sq.push(...D.hatch(1.34 + i * .16 + (i % 2) * .0, 2.115, .08, .05, 3, w * .8));
    put(b, 'board', [D.poly([[1.06, 1.22], [1.06, 1.98], [2.30, 1.98], [2.30, 1.22], [1.06, 1.22]], w), D.line([1.68, 1.22], [1.68, 1.98], w), D.circle([1.60, 1.60], .02, w), D.circle([1.76, 1.60], .02, w), D.poly([[1.26, 1.98], [1.32, 2.10], [2.04, 2.10], [2.10, 1.98]], w), ...sq], 4.6, 1.1, g);
    put(b, 'board', [D.circle([1.68, 2.56], .085, w), D.poly([[1.56, 2.63], [1.68, 2.76], [1.80, 2.63]], w), D.poly([[1.46, 2.18], [1.52, 2.40], [1.84, 2.40], [1.90, 2.18]], w), D.poly([[1.54, 2.36], [1.40, 2.24], [1.50, 2.16]], w)], 5.7, .8, g); // the turbaned figure is left out on purpose: just a cap
    put(b2, 'board', [D.circle([1.32, 1.70], .085, w * 1.2), D.poly([[1.32, 1.61], [1.36, 1.42], [1.54, 1.42], [1.54, 1.28]], w * 1.2), D.poly([[1.33, 1.55], [1.50, 1.60], [1.60, 1.80]], w * 1.2), D.line([1.36, 1.42], [1.22, 1.30], w * 1.2)], .9, 1.0, { ...g, col: YEL }); }

  // ═════ 3 · one piece at a time, then the flood
  b = B(2, 1, [K(1.2, H.board)], {}, {}); wipe(b, 'g2'); b2 = B(2, 2, [K(1.0, { p: [-1.3, 1.45, 1.9], q: [-1.7, 1.25, 0], f: 34 }), K(2.3, { p: [.3, 1.55, 3.4], q: [.5, 1.35, 0], f: 36 }), K(4.4, { p: [.0, 1.72, 7.9], q: [0, 1.62, 0], f: 52 }), K(5.6, { p: [0, 1.74, 8.25], q: [0, 1.68, 0], f: 54 })], { flood: [1.15, .5, 4.4], dark: [1, 2.6, 2.0], focus: [.93, 3.8, 1.2], shaft: [0, 2, 1.5], exp: [1.75, 2, 2] }, { fx: 'flood' });
  wipe(b2, 'g3', 3.0, 1.2);
  { const sl = S[2], g = { group: 'g3' }; const save = sl.ask; sl.ask = ' '; const blk = block(b, b, 'board', 2, -2.36, 2.78, 2.95, 1, .9, { group: 'g3', at2: 99 }); sl.ask = save; b.items.pop(); const dead = pieces.pop(); dead.mesh.geometry.dispose(); b.dur = blk.t + .1;
    const w = .010; put(b, 'board', text('Taco. Is it a', -2.33, 1.28, .13, { w: .11 }), blk.t + .1, .8, g); const tt = blk.t + .95;
    [['snack?', 1.72, .35, WHT], ['sandwich?', 1.30, 0, YEL], ['taco!', 1.04, .75, WHT]].forEach(([s, y, k, c], i) => { const a = [-.98, 1.33], e = [1.02, y + .05], pts = Array.from({ length: 25 }, (_, q) => { const m = q / 24, z = m * m * (3 - 2 * m); return [a[0] + (e[0] - a[0]) * m, a[1] + (e[1] - a[1]) * z]; }); put(b, 'board', [{ pts, w: w * (i ? .7 : 1.1) }], tt + i * .25, .3, { ...g, col: c }); put(b, 'board', [...text(s, 1.10, y, .115, { w: .11 }), ...(k ? D.hatch(1.76, y, .64 * k, .11, Math.round(13 * k), w) : D.hatch(2.04, y, .36, .11, 8, w))], tt + .3 + i * .3, .5, { ...g, col: c }); });
    F.flood = skyFrame([0, 1.74, 8.25], [0, 1.68, 0], 54, 4.6); F.flood.surface.gain = 1.05; const f = F.flood; const L = wrap(sl.ask, .30, 5.8); put(b2, 'flood', text(L, 0, .58 + (L.length - 2) * .3, .30, { center: true, w: .11, lh: 1.9 }), 4.7, 1.9, { group: 'g3b', col: YEL, order: 9 }); }

  // ═════ 4 · hallucination: the words fall as dust, the board is clean again
  b = B(3, 1, [K(1.9, { p: [.15, 1.70, 6.4], q: [0, 1.75, 0], f: 40 }), K(3.4, H.board)], { fall: [1, .1, 1.9], dark: [0, .5, 1.6], focus: [0, .2, .8], haze: [.0, 0, .1], shaft: [.018, 1, 2], exp: [1.65, 1, 2] }, { fx: 'fall' }); wipe(b, 'g3b', 0, .7); 
  b2 = B(3, 2, [K(1.5, H.boardR)]); block(b, b2, 'board', 3, -2.36, 2.78, 2.95, 1, 2.3, { group: 'g4', kc: RED });
  { const w = .011, g = { group: 'g4' }, pg = (x, y) => [D.rrect(x, y, .40, .50, .03, w), ...[0, 1, 2, 3].map(i => D.line([x + .06, y + .40 - i * .10], [x + (i % 2 ? .28 : .34), y + .40 - i * .10], w * .8))]; put(b, 'board', [...pg(.98, 2.14), ...pg(1.48, 2.14), ...pg(1.98, 2.14)], 4.6, 1.2, g); put(b, 'board', [D.line([1.04, 1.86], [1.30, 2.06], w * 1.5), D.line([1.04, 2.06], [1.30, 1.86], w * 1.5), D.poly([[1.56, 1.95], [1.64, 1.87], [1.82, 2.06]], w * 1.5), D.line([2.04, 1.86], [2.30, 2.06], w * 1.5), D.line([2.04, 2.06], [2.30, 1.86], w * 1.5)], 5.9, .6, { ...g, col: RED });
    put(b2, 'board', [...text('under $2', 1.02, 1.42, .21, { w: .1 }), ...text('an hour', 1.30, 1.16, .13)], .9, 1.0, { ...g, col: YEL }); }

  // ═════ 5 · the book on the teacher's desk
  const desk = { p: [3.415, 2.12, 1.62], q: [3.415, .78, 1.275], f: 36 };
  b = B(4, 1, [K(1.5, { p: [2.6, 1.85, 2.9], q: [3.3, 1.0, 1.0], f: 36 }), K(3.0, desk)], { exp: [2.5, .6, 2], dof: [.010, 1, 2], shaft: [0, 0, 1.2] }); b2 = B(4, 2, [K(2, { ...desk, p: [3.435, 2.08, 1.60] })]); block(b, b2, 'desk', 4, 2.72, -.875, .93, .345, 2.2, { group: 'g5', tw: 1.0 }); b.wipes = [{ g: 'g4', at: 1.6, dur: .1 }];
  { const g = { group: 'g5' }, bx = 3.88, bz = -1.40; put(b, 'page', [D.circle([bx - .095, bz + .010], .062, .005), D.arc([bx - .095, bz + .010], .030, .034, .8, Math.PI * 2 - .8, .006)], 5.4, .8, { ...g, col: [.75, .16, .10] }); put(b2, 'page', [...text('$3,000', bx + .026, bz + .02, .034, { w: .15 }), ...text('a book', bx + .050, bz - .045, .026, { w: .14 })], 1.5, .8, { ...g, col: [.10, .32, .16] }); }

  // ═════ 6 · the class chat, on the side wall
  const wr = { p: [1.35, 1.52, 3.95], q: [5, 1.52, 3.95], f: 40 };
  b = B(5, 1, [K(1.6, { p: [2.6, 1.7, 3.1], q: [4.6, 1.35, 2.7], f: 38 }), K(3.2, wr)], { exp: [2.9, .4, 2.2], dof: [0, .3, 1] }); b2 = B(5, 2, [K(1.8, { ...wr, p: [1.42, 1.50, 4.05] })]); block(b, b2, 'right', 5, 1.78, 2.40, 2.18, .82, 2.3, { group: 'g6' });
  { const g = { group: 'g6' }, w = .010, X = 4.32, photo = x => D.rrect(x, 1.36, .74, .82, .04, w), a = X + .37, r = X + 1.21, y = 1.78;
    put(b, 'right', [photo(X), D.circle([a, y + .02], .19, w, .20), D.circle([a - .21, y + .06], .065, w), D.circle([a + .21, y + .06], .065, w), D.arc([a, y - .06], .13, .10, 0, Math.PI * 2.03, w), D.circle([a - .065, y + .09], .018, w * 1.4), D.circle([a + .065, y + .09], .018, w * 1.4), D.arc([a, y - .05], .075, .05, Math.PI, Math.PI * 2, w), ...text('monkey', X + .16, 1.18, .085)], 4.4, 1.3, g);
    put(b, 'right', [photo(X + .84), D.rrect(r - .19, y - .16, .38, .34, .05, w), D.line([r, y + .18], [r, y + .28], w), D.circle([r, y + .30], .02, w), D.circle([r - .08, y + .05], .035, w), D.circle([r + .08, y + .05], .035, w), D.line([r - .09, y - .08], [r + .09, y - .08], w), D.line([r - .045, y - .11], [r - .045, y - .05], w), D.line([r + .045, y - .11], [r + .045, y - .05], w), ...text('AI', X + 1.14, 1.18, .085)], 5.8, 1.2, g);
    put(b2, 'right', [D.line([X + .05, 1.42], [X + .69, 2.12], .016), D.line([X + .69, 1.42], [X + .05, 2.12], .016), D.line([X + .89, 1.42], [X + 1.53, 2.12], .016), D.line([X + 1.53, 1.42], [X + .89, 2.12], .016)], 1.2, .8, { ...g, col: RED }); put(b2, 'right', [...text('no human author,', X + .10, .92, .112, { w: .12 }), ...text('no copyright', X + .26, .70, .112, { w: .12 })], 2.1, .8, { ...g, col: YEL }); }

  // ═════ 7 · bias enters: back at the board
  b = B(6, 1, [K(1.4, { p: [1.6, 1.7, 3.9], q: [2.4, 1.7, .6], f: 36 }), K(2.9, H.board)], { exp: [1.65, .3, 2], shaft: [.014, 1, 2] }, {}); b2 = B(6, 2, [K(1.5, H.boardR)]); block(b, b2, 'board', 6, -2.36, 2.78, 2.95, 1, 1.9, { group: 'g7', kc: RED }); b.wipes = [{ g: 'g5', at: 1.4, dur: .1 }, { g: 'g6', at: 1.4, dur: .1 }];
  { const g = { group: 'g7' }, w = .012; put(b, 'board', [D.rrect(1.02, 2.20, .60, .42, .05, w), D.line([1.22, 2.20], [1.16, 2.10], w), D.line([1.42, 2.20], [1.48, 2.10], w), ...text('9 seconds', 1.74, 2.42, .10), ...text('= 1 question', 1.74, 2.24, .085)], 4.9, 1.3, g);
    const a = [], z = []; for (let i = 0; i < 100; i++) { const X = 1.02 + (i % 20) * .068, Y = 1.78 - Math.floor(i / 20) * .085; if (i < 4) z.push(D.line([X - .020, Y + .058], [X + .028, Y - .004], .015, 3), D.line([X + .028, Y + .058], [X - .020, Y - .004], .015, 3)); else a.push(D.line([X, Y + .055], [X + .006, Y], .012, 3)); } put(b2, 'board', a, .6, 1.2, { ...g, lift: 0 }); put(b2, 'board', [...z, ...text('data centers: 4 of every 100', 1.02, 1.20, .072, { w: .12 })], 1.8, .9, { ...g, col: RED, lift: 0 }); }

  // ═════ 8 · the gap: 90 of 100, 60 of 100
  b = B(7, 1, [K(1.2, H.board)]); wipe(b, 'g7'); b2 = B(7, 2, [K(1.5, H.boardR)]); block(b, b2, 'board', 7, -2.36, 2.78, 2.82, 1, .9, { group: 'g8' });
  { const g = { group: 'g8' }, w = .012, hum = x => ({ pts: Array.from({ length: 30 }, (_, i) => [x + i * .018, 1.60 + Math.sin(i * .9) * .035]), w }); put(b, 'board', [D.line([1.68, 2.66], [1.68, 1.16], w), D.line([1.24, 2.48], [1.24, 2.64], w * 1.6), D.line([1.16, 2.56], [1.32, 2.56], w * 1.6), ...text('jobs', 1.02, 2.22, .13), ...text('taxes', 1.02, 1.98, .13)], 4.4, 1.3, g);
    put(b2, 'board', [D.line([1.98, 2.56], [2.14, 2.56], w * 1.6), ...text('power', 1.80, 2.22, .13), ...text('water', 1.80, 1.98, .13), ...text('noise', 1.80, 1.74, .13), hum(1.82)], .9, 1.3, { ...g, col: YEL }); }

  // ═════ 9 · a fair test: the microphone
  const mic = { p: [3.02, 1.60, 2.42], q: [3.60, 1.66, 0], f: 38 };
  b = B(8, 1, [K(2.4, mic)], { exp: [2.0, .3, 2], dof: [.006, .8, 1.5], shaft: [0, 0, 1.5] }); b2 = B(8, 2, [K(2, { ...mic, p: [3.08, 1.57, 2.36] })]); wipe(b, 'g8', 0, 1.0); block(b, b2, 'front', 8, 2.80, 2.42, 1.42, .565, 1.7, { group: 'g9', tw: 1.15 });
  { const g = { group: 'g9' }, c = [4.42, 1.40], w = .009; put(b, 'front', [1.2, 2.2, 3.2].flatMap(k => [D.arc(c, .10 * k + .04, .12 * k + .04, -.7, .7, w), D.arc(c, .10 * k + .04, .12 * k + .04, Math.PI - .7, Math.PI + .7, w)]), 4.6, .9, { ...g, col: BLU }); }

  // ═════ 10 · your work: the line leaves the board and finds the window
  const lw = { p: [-1.95, 1.60, 1.95], q: [-5, 1.62, 1.72], f: 42 };
  b = B(9, 1, [K(1.3, { p: [.6, 1.5, 2.3], q: [-.6, 1.25, 0], f: 36 }), K(2.6, { p: [-2.3, 1.45, 1.9], q: [-3.9, 1.25, 0], f: 38 }), K(4.0, lw)], { exp: [2.9, 1, 2.4], dof: [0, .2, 1], line: [line.atZ(2.0), .5, 3.2], tod: [.12, 0, 4] }); b2 = B(9, 2, [K(2, { ...lw, q: [-5, 1.62, 1.80] })], { line: [line.atZ(2.55), .4, 1.2] }); block(b, b2, 'left', 9, -2.46, 2.46, 2.25, .70, 2.9, { group: 'g10', kc: RED, tw: 1.1 }); b.wipes = [{ g: 'g9', at: 0, dur: .8 }];

  // ═════ 11 · out of the window: a poem in sidewalk chalk
  const yd = { p: [-14.70, 4.25, 2.62], q: [-15.50, -.75, 2.62], f: 40 };
  b = B(10, 1, [K(1.0, { p: [-3.3, 1.62, 3.05], q: [-6.4, 1.2, 3.40], f: 40 }), K(1.9, { p: [-5.4, 1.45, 3.4], q: [-9, .6, 3.6], f: 46 }), K(3.4, { p: [-9.2, 1.7, 3.3], q: [-14.5, -.3, 3.0], f: 44 }), K(4.6, yd)], { exp: [2.5, .8, 2.6], tod: [.28, 1, 3], line: [line.at(-17), .4, 4.0], gold: 1 }, { fx: 'fly' }); b2 = B(10, 2, [K(2, { ...yd, p: [-14.76, 4.18, 2.59] })]);
  F.yard.r = V(0, 0, -1); F.yard.u = V(-1.32, 0, 0); block(b, b2, 'yard', 10, -4.92, 12.98, 2.95, 1.08, 4.0, { group: 'g11', tw: 1.05 }); b.wipes = [{ g: 'g10', at: 1.6, dur: .1 }];
  { const g = { group: 'g11' }, X = -1.72, Y = 12.55, w = .014, M = [X + .46, Y - .58], U = [X + 1.10, Y - .82]; // a rough map: the river, the city, us
    put(b, 'yard', [D.rrect(X, Y - 1.42, 1.5, 1.36, .06, w), { pts: Array.from({ length: 40 }, (_, i) => { const q = i / 39; return [X + .24 + Math.sin(q * 7) * .055 - q * .05, Y - .12 - q * 1.24]; }), w: w * 1.8 }, D.line([X + .24, Y - 1.10], [X + 1.44, Y - 1.09], w * .7)], 6.6, .9, g);
    put(b, 'yard', [D.circle(M, .05, w * 1.4), ...text('Memphis', X + .68, Y - .61, .10, { w: .12 }), D.circle(U, .035, w), ...text('us', X + 1.17, Y - .88, .10, { w: .12 }), ...text('Mississippi', X + .56, Y - 1.30, .085, { w: .12 })], 7.6, 1.1, g);
    put(b2, 'yard', [D.circle(M, .12, w * 1.4), D.circle(M, .17, w)], 1.6, .7, { ...g, col: YEL }); }

  // ═════ 12 · down main street
  const wa = { p: [-57.55, 1.36, 3.35], q: [-57.55, 1.58, 9], f: 38 };
  b = B(11, 1, [K(1.2, { p: [-16, 1.5, 4.2], q: [-26, .3, 3.5], f: 48 }), K(2.3, { p: [-29, .75, 3.6], q: [-40, .5, 3.4], f: 54 }), K(3.4, { p: [-43, .6, 3.5], q: [-55, .6, 3.8], f: 54 }), K(4.3, { p: [-53.5, 1.0, 3.3], q: [-60, 1.2, 7.4], f: 46 }), K(5.4, wa)], { exp: [1.6, 1, 3], tod: [.92, .8, 3.4], gold: [0, .8, 3.0], line: [line.at(-66), .3, 4.0] }, { fx: 'fly' }); b2 = B(11, 2, [K(2, { ...wa, p: [-57.6, 1.34, 3.45] })]); block(b, b2, 'wallA', 11, 54.62, 3.04, 3.75, 1.42, 4.9, { group: 'g12' });
  { const g = { group: 'g12' }, w = .018, X = 58.62, Y = .56, A = [X + .95, Y + 1.28], B = [X + .42, Y + .48], C = [X + 1.48, Y + .48]; put(b, 'wallA', [D.rrect(X, Y, 1.9, 1.75, .12, w), D.line(A, B, w), D.line(A, C, w), D.line(B, C, w), D.circle(A, .05, w), D.circle(B, .05, w), D.circle(C, .05, w), ...text('uses it', X + .70, Y + 1.46, .115, { w: .115 }), ...text('next door', X + .12, Y + .16, .115, { w: .115 }), ...text('gets paid', X + 1.10, Y + .16, .115, { w: .115 })], 7.4, 1.7, g);
    put(b2, 'wallA', [D.circle(B, .12, w * 1.4), D.circle(B, .175, w)], 1.6, .7, { ...g, col: YEL }); }

  // ═════ 13 · a lit window: what stays private
  const wb = { p: [-92.55, 1.36, 3.5], q: [-92.55, 1.56, -2.2], f: 38 };
  b = B(12, 1, [K(1.1, { p: [-64, .85, 3.8], q: [-74, .6, 3.4], f: 52 }), K(2.4, { p: [-81, .65, 3.4], q: [-92, .8, 2.4], f: 54 }), K(3.4, { p: [-89.3, 1.05, 3.5], q: [-95, 1.3, -.6], f: 46 }), K(4.4, wb)], { tod: [1.12, 0, 3], line: [line.at(-99), .2, 3.4] }, { fx: 'fly' }); b2 = B(12, 2, [K(2, { ...wb, p: [-92.5, 1.34, 3.4] })]); block(b, b2, 'wallB', 12, -95.62, 3.06, 3.95, 1.36, 3.9, { group: 'g13', kc: RED });
  { const g = { group: 'g13' }, X = -92.74, Y = -.12, w = .016; put(b2, 'wallB', [D.rrect(X, Y, 1.80, .54, .1, w), D.poly([[X + 1.28, Y + .54], [X + 1.52, Y + .74], [X + 1.46, Y + .54]], w), ...text('Why are you hungry?', X + .13, Y + .22, .112, { w: .12 })], 2.0, 1.2, { ...g, col: YEL }); }

  // ═════ 14 · the river: one name hidden, three clues left
  const c14 = { p: [-131.2, 1.05, 3.4], q: [-171, 8.6, 3.4], f: 40 }; F.s14 = skyFrame(c14.p, c14.q, 40);
  const LX = f => [-2.36, 1.30, 2.95];
  const skyBlock = (b, b2, f, i, at, o) => block(b, b2, f, i, -.905 * F[f].hw, .915 * F[f].hh, 3.0 * F[f].sc * (o.w || 1), F[f].sc * (o.s || 1.0), at, o);
  b = B(13, 1, [K(1.2, { p: [-100, .8, 3.4], q: [-112, .7, 3.4], f: 52 }), K(2.6, { p: [-121, .75, 3.7], q: [-136, .4, 3.4], f: 50 }), K(4.0, { p: [-130.4, .95, 3.5], q: [-160, 1.4, 3.4], f: 42 }), K(5.4, c14)], { tod: [1.62, .4, 4.4], exp: [1.65, 0, 3], line: [line.at(-140), .2, 3.2] }, { fx: 'fly' }); b2 = B(13, 2, [K(2, { ...c14, p: [-131.6, 1.1, 3.4] })]); skyBlock(b, b2, 's14', 13, 4.6, { group: 'g14' });
  { const f = F.s14, s = f.sc, g = { group: 'g14' }, x0 = .34 * f.hw, y0 = -.06 * f.hh, w = .012 * s, at = (x, y) => [x0 + x * s, y0 + y * s]; put(b, 's14', [D.poly([at(0, 1.30), at(0, 0), at(1.40, 0)], w), ...text('jobs', ...at(.06, 1.16), .088 * s, { w: .12 }), ...text('2016', ...at(.01, -.16), .078 * s, { w: .12 }), ...text('now', ...at(1.20, -.16), .078 * s, { w: .12 })], 8.0, 1.0, g);
    put(b, 's14', [...Array.from({ length: 8 }, (_, i) => D.line(at(.09 + i * .16, .64 - i * .076), at(.185 + i * .16, .595 - i * .076), w, 4)), ...text('predicted', ...at(.70, .44), .072 * s, { w: .12 })], 9.0, .8, { ...g, col: RED });
    put(b2, 's14', [...D.arrow(at(.09, .66), at(1.32, 1.08), w * 1.5, .11 * s), ...text('what happened', ...at(.42, 1.18), .072 * s, { w: .12 })], 1.4, 1.1, { ...g, col: YEL }); }

  // ═════ 15 · deepfake: dust builds a face, and a mask that slides off it
  const night = (x, y, z, q, f = 40) => ({ p: [x, y, z], q, f });
  const c15 = night(-158, 6.2, 2.0, [-198, 14.2, 3.4]); F.s15 = skyFrame(c15.p, c15.q, 40);
  b = B(14, 1, [K(1.4, { p: [-139, 1.8, 3.4], q: [-160, 1.2, 3.4], f: 44 }), K(3.6, c15)], { tod: [2, .2, 3.2], exp: [1.55, 0, 2], line: [line.at(-470), .2, 3.2] }, { shape: { name: 'face', at: 1.2, dur: 3.2, f: 's15' } }); b2 = B(14, 2, [K(2, { ...c15, p: [-158.6, 6.3, 1.7] })], {}, { shape: { name: 'mask', at: .3, dur: 2.2, f: 's15' } }); skyBlock(b, b2, 's15', 14, 2.6, { group: 'g15', piece: { off: 0 } }); b.wipes = [{ g: 'g14', at: 0, dur: .9 }, { g: 'g13', at: 1, dur: .1 }, { g: 'g12', at: 1, dur: .1 }, { g: 'g11', at: 1, dur: .1 }];

  // ═════ 16 · why this video next: one card becomes a horizon of cards
  const c16 = night(-166, 7.0, 3.4, [-206, 15.0, 3.4]); F.s16 = skyFrame(c16.p, c16.q, 40);
  b = B(15, 1, [K(2.6, c16)], { cards: [.06, .8, 1.6] }, { shape: { name: 'burst', at: 0, dur: 2.4, f: 's16' } }); b2 = B(15, 2, [K(3.4, { ...c16, p: [-167.5, 8.4, 3.4], q: [-207.5, 16.0, 3.4] })], { cards: [1, .2, 3.4] }); wipe(b, 'g15'); skyBlock(b, b2, 's16', 15, 1.4, { group: 'g16', kc: RED, w: .84, s: .86 });

  // ═════ 17 · would you share it: one clip under the lens
  const c17 = night(-172, 7.2, 4.6, [-212, 15.2, 3.0]); F.s17 = skyFrame(c17.p, c17.q, 40);
  b = B(16, 1, [K(2.4, c17)], { cards: [0, 0, 1.3], solo: [1, .6, 1.4] }, { shape: { name: 'drift', at: 0, dur: 2, f: 's17' } }); b2 = B(16, 2, [K(2.2, { ...c17, p: [-173, 7.3, 4.2] })], {}, { shape: { name: 'lens', at: .2, dur: 2.4, f: 's17' } }); wipe(b, 'g16'); skyBlock(b, b2, 's17', 16, 1.3, { group: 'g17', s: .92, tw: 1.0 });

  // ═════ 18 · popularity: everything points back to one post
  const c18 = night(-178, 7.4, 2.4, [-218, 15.4, 3.8]); F.s18 = skyFrame(c18.p, c18.q, 40);
  b = B(17, 1, [K(2.4, c18)], { solo: [0, 0, 1.0] }, { shape: { name: 'crowd', at: .1, dur: 2.6, f: 's18' } }); b2 = B(17, 2, [K(2.4, { ...c18, p: [-179, 7.5, 2.9] })], {}, { shape: { name: 'net', at: .1, dur: 2.6, f: 's18' } }); wipe(b, 'g17'); skyBlock(b, b2, 's18', 17, 1.2, { group: 'g18', w: .92 });

  // ═════ 19 · is practice canceled: the coach's whistle
  const c19 = night(-184, 7.4, 4.0, [-224, 15.4, 3.4]); F.s19 = skyFrame(c19.p, c19.q, 40);
  b = B(18, 1, [K(2.4, c19)], {}, { shape: { name: 'whistle', at: .1, dur: 2.8, f: 's19' } }); b2 = B(18, 2, [K(2.2, { ...c19, p: [-184.8, 7.5, 3.6] })], {}, { shape: { name: 'whistle2', at: .1, dur: 1.6, f: 's19' } }); wipe(b, 'g18'); skyBlock(b, b2, 's19', 18, 1.3, { group: 'g19' });

  // ═════ 20 · the ring, then the dust settles into a slow spiral
  const c20 = night(-190, 7.0, 3.4, [-230, 14.4, 3.4], 42); F.s20 = skyFrame(c20.p, c20.q, 42);
  b = B(19, 1, [K(3.2, c20)], { ringdim: [1, 1, 2] }, { shape: { name: 'ring', at: 0, dur: 4.2, f: 's20' } }); b2 = B(19, 2, [K(4, { ...c20, p: [-193, 8.2, 3.4], q: [-233, 15.6, 3.4] })], {}, { shape: { name: 'galaxy', at: .1, dur: 4, f: 's20' } }); wipe(b, 'g19');
  { const f = F.s20, s = f.sc, sl = S[19], g = { group: 'g20', order: 9 }, cy = .29 * f.hh; put(b, 's20', text(sl.kick.replace(/\s+/g, ' '), 0, cy + .62 * s, .062 * s, { center: true, w: .11 }), 2.2, .5, { ...g, col: BLU }); put(b, 's20', text(sl.title, 0, cy + .31 * s, .172 * s, { center: true }), 2.7, 1.3, g); const L = wrap(sl.story, .098 * s, 2.75 * s); const st = text(L, 0, cy + .05 * s, .098 * s, { center: true, w: .112, lh: 2 }); put(b, 's20', st, 4.0, 2.1, g); put(b2, 's20', text(sl.ask, 0, st.bottom - .30 * s, .108 * s, { center: true, w: .115 }), .6, 1.4, { ...g, col: YEL }); }

  return { beats, pieces, F };
}
