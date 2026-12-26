'use strict';
/* ---------- math / util ---------- */
const TAU = Math.PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const dist2 = (ax, az, bx, bz) => { const x = ax - bx, z = az - bz; return x * x + z * z; };
const dist = (ax, az, bx, bz) => Math.sqrt(dist2(ax, az, bx, bz));
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

function angDamp(a, b, k, dt) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
  return a + d * (1 - Math.exp(-k * dt));
}

const ease = {
  outBack: t => { const c = 1.9; t -= 1; return 1 + (c + 1) * t * t * t + c * t * t; },
  outElastic: t => t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -9 * t) * Math.sin((t * 8 - .75) * TAU / 3) + 1,
  outCubic: t => 1 - Math.pow(1 - t, 3),
  inCubic: t => t * t * t,
  inOut: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  bump: t => Math.sin(clamp(t, 0, 1) * Math.PI)
};

/* damped spring helper: s = {x, v} */
function spring(s, target, k, d, dt) {
  const n = dt > .02 ? 2 : 1, h = dt / n;
  for (let i = 0; i < n; i++) {
    s.v += ((target - s.x) * k - s.v * d) * h;
    s.x += s.v * h;
  }
  return s.x;
}

const SUFFIX = ['', 'K', 'M', 'B', 'T', 'AA', 'BB', 'CC', 'DD', 'EE'];
function fmt(n) {
  n = Math.floor(n + 1e-6);
  if (n < 1000) return '' + n;
  let i = 0, x = n;
  while (x >= 999.5 && i < SUFFIX.length - 1) { x /= 1000; i++; }
  let s = x < 10 ? x.toFixed(2) : x < 100 ? x.toFixed(1) : x.toFixed(0);
  if (s.includes('.')) s = s.replace(/\.?0+$/, '');
  return s + SUFFIX[i];
}
/* round a price to something a human would print on a tag */
function nice(n) {
  if (n < 20) return Math.round(n);
  if (n < 100) return Math.round(n / 5) * 5;
  const p = Math.pow(10, Math.floor(Math.log10(n)) - 1);
  return Math.round(n / p) * p;
}
function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, q = s % 60;
  return h ? h + ':' + String(m).padStart(2, '0') + ':' + String(q).padStart(2, '0') : m + ':' + String(q).padStart(2, '0');
}

const hexCache = {};
function rgb(h) {
  if (typeof h !== 'string') return h;
  let c = hexCache[h];
  if (!c) { const q = h.length === 4 ? h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h.slice(1), n = parseInt(q, 16); c = hexCache[h] = [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  return c;
}

/* ---------- 3x4 transform stack (row-major) ---------- */
const X = (() => {
  const S = []; for (let i = 0; i < 32; i++) S.push(new Float32Array(12));
  let d = 0, m = S[0];
  const o = {
    get m() { return m; },
    reset() { d = 0; m = S[0]; m.fill(0); m[0] = m[5] = m[10] = 1; return o; },
    at(x, y, z) { d = 0; m = S[0]; m[0] = m[5] = m[10] = 1; m[1] = m[2] = m[4] = m[6] = m[8] = m[9] = 0; m[3] = x; m[7] = y; m[11] = z; return o; },
    push() { S[++d].set(m); m = S[d]; return o; },
    pop() { m = S[--d]; return o; },
    t(x, y, z) {
      m[3] += m[0] * x + m[1] * y + m[2] * z;
      m[7] += m[4] * x + m[5] * y + m[6] * z;
      m[11] += m[8] * x + m[9] * y + m[10] * z; return o;
    },
    s(x, y, z) {
      if (y === undefined) y = z = x;
      m[0] *= x; m[4] *= x; m[8] *= x; m[1] *= y; m[5] *= y; m[9] *= y; m[2] *= z; m[6] *= z; m[10] *= z; return o;
    },
    ry(a) {
      const c = Math.cos(a), s = Math.sin(a), a0 = m[0], a2 = m[2], a4 = m[4], a6 = m[6], a8 = m[8], b0 = m[10];
      m[0] = a0 * c - a2 * s; m[2] = a0 * s + a2 * c; m[4] = a4 * c - a6 * s; m[6] = a4 * s + a6 * c; m[8] = a8 * c - b0 * s; m[10] = a8 * s + b0 * c; return o;
    },
    rx(a) {
      const c = Math.cos(a), s = Math.sin(a), a1 = m[1], a2 = m[2], a5 = m[5], a6 = m[6], a9 = m[9], b0 = m[10];
      m[1] = a1 * c + a2 * s; m[2] = a2 * c - a1 * s; m[5] = a5 * c + a6 * s; m[6] = a6 * c - a5 * s; m[9] = a9 * c + b0 * s; m[10] = b0 * c - a9 * s; return o;
    },
    rz(a) {
      const c = Math.cos(a), s = Math.sin(a), a0 = m[0], a1 = m[1], a4 = m[4], a5 = m[5], a8 = m[8], a9 = m[9];
      m[0] = a0 * c + a1 * s; m[1] = a1 * c - a0 * s; m[4] = a4 * c + a5 * s; m[5] = a5 * c - a4 * s; m[8] = a8 * c + a9 * s; m[9] = a9 * c - a8 * s; return o;
    }
  };
  return o.reset();
})();

/* ---------- geometry builder ---------- */
class Geo {
  /* Geo.k: how detailed the shapes are, 1 = everything, .5 = only the outline of a shadow */
  constructor() { this.data = []; this.small = []; this.st = []; this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; this.col = [1, 1, 1]; this.fl = [0, 0, 0, 0]; this.rad = 0; }
  push() { this.st.push(this.m.slice()); return this; }
  pop() { this.m = this.st.pop(); return this; }
  _mul(b) {
    const a = this.m, r = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++)
      r[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j === 3 ? a[i * 4 + 3] : 0);
    this.m = r; return this;
  }
  t(x, y, z) { return this._mul([1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]); }
  s(x, y, z) { if (y === undefined) y = z = x; return this._mul([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0]); }
  ry(a) { const c = Math.cos(a), s = Math.sin(a); return this._mul([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]); }
  rx(a) { const c = Math.cos(a), s = Math.sin(a); return this._mul([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]); }
  rz(a) { const c = Math.cos(a), s = Math.sin(a); return this._mul([c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]); }
  /* c: '#rrggbb'; flags: tint, gloss, glow, wind (0..1) */
  c(hex, f = {}) { this.col = rgb(hex); this.fl = [f.tint || 0, f.gloss || 0, f.glow || 0, f.wind || 0]; return this; }
  at(x, y, z, fn) { this.push().t(x, y, z); fn(this); return this.pop(); }

  /* faces: [{p:[[x,y,z]..], n?:[[..]..]}] counter-clockwise seen from outside */
  part(faces) {
    const m = this.m, i0 = this.data.length / 16; let bx = 1e9, by = 1e9, bz = 1e9, cx = -1e9, cy = -1e9, cz = -1e9;
    const tp = p => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
    const cf = [
      m[5] * m[10] - m[6] * m[9], m[6] * m[8] - m[4] * m[10], m[4] * m[9] - m[5] * m[8],
      m[2] * m[9] - m[1] * m[10], m[0] * m[10] - m[2] * m[8], m[1] * m[8] - m[0] * m[9],
      m[1] * m[6] - m[2] * m[5], m[2] * m[4] - m[0] * m[6], m[0] * m[5] - m[1] * m[4]];
    const det = m[0] * cf[0] + m[1] * cf[1] + m[2] * cf[2];
    const sg = det < 0 ? -1 : 1;
    const nz = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
    const tn = n => nz([sg * (cf[0] * n[0] + cf[1] * n[1] + cf[2] * n[2]), sg * (cf[3] * n[0] + cf[4] * n[1] + cf[5] * n[2]), sg * (cf[6] * n[0] + cf[7] * n[1] + cf[8] * n[2])]);
    const key = p => Math.round(p[0] * 2000) + ',' + Math.round(p[1] * 2000) + ',' + Math.round(p[2] * 2000);
    const weld = {}, out = [];
    for (const f of faces) {
      let P = f.p.map(tp), N = f.n ? f.n.map(tn) : null;
      if (sg < 0) { P = P.slice().reverse(); if (N) N = N.slice().reverse(); }
      let fx = 0, fy = 0, fz = 0;
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; fx += (a[1] - b[1]) * (a[2] + b[2]); fy += (a[2] - b[2]) * (a[0] + b[0]); fz += (a[0] - b[0]) * (a[1] + b[1]); }
      const fn = nz([fx, fy, fz]);
      out.push([P, N, fn]);
      for (const p of P) {
        const w = weld[key(p)] || (weld[key(p)] = []);
        if (!w.some(q => q[0] * fn[0] + q[1] * fn[1] + q[2] * fn[2] > .98)) w.push(fn);
      }
    }
    const sm = {};
    for (const k in weld) { const s = [0, 0, 0]; for (const n of weld[k]) { s[0] += n[0]; s[1] += n[1]; s[2] += n[2]; } sm[k] = nz(s); }
    for (const [P, N, fn] of out)
      for (let i = 1; i < P.length - 1; i++)
        for (const j of [0, i, i + 1]) {
          const p = P[j], n = N ? N[j] : fn, s = sm[key(p)];
          this.data.push(p[0], p[1], p[2], n[0], n[1], n[2], s[0], s[1], s[2], this.col[0], this.col[1], this.col[2], this.fl[0], this.fl[1], this.fl[2], this.fl[3]);
          const r = Math.hypot(p[0], p[1], p[2]); if (r > this.rad) this.rad = r; if (p[0] < bx) bx = p[0]; if (p[0] > cx) cx = p[0]; if (p[1] < by) by = p[1]; if (p[1] > cy) cy = p[1]; if (p[2] < bz) bz = p[2]; if (p[2] > cz) cz = p[2];
        }
    this.small.push([i0, this.data.length / 16, Math.hypot(cx - bx, cy - by, cz - bz)]); return this;
  }

  /* box standing on y=0, optional chamfer */
  box(w, h, d, b = 0) {
    const hw = w / 2, hh = h / 2, hd = d / 2, F = [];
    b = Math.min(b, hw * .9, hh * .9, hd * .9); if (b <= (Geo.k > .9 ? .015 : Geo.k > .7 ? .035 : Geo.k > .55 ? .06 : 9)) b = 0;
    const add = ps => { // orient outward (convex, centred)
      const a = ps[0], u = [ps[1][0] - a[0], ps[1][1] - a[1], ps[1][2] - a[2]], v = [ps[2][0] - a[0], ps[2][1] - a[1], ps[2][2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const c = ps.reduce((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]], [0, 0, 0]);
      if (n[0] * c[0] + n[1] * c[1] + n[2] * c[2] < 0) ps.reverse();
      F.push({ p: ps.map(p => [p[0], p[1] + hh, p[2]]) });
    };
    const V = (sx, sy, sz, ax) => [sx * (ax === 0 ? hw : hw - b), sy * (ax === 1 ? hh : hh - b), sz * (ax === 2 ? hd : hd - b)];
    for (const s of [-1, 1]) {
      add([V(s, -1, -1, 0), V(s, 1, -1, 0), V(s, 1, 1, 0), V(s, -1, 1, 0)]);
      add([V(-1, s, -1, 1), V(1, s, -1, 1), V(1, s, 1, 1), V(-1, s, 1, 1)]);
      add([V(-1, -1, s, 2), V(1, -1, s, 2), V(1, 1, s, 2), V(-1, 1, s, 2)]);
    }
    if (b > 0) {
      for (const p of [-1, 1]) for (const q of [-1, 1]) {
        add([V(-1, p, q, 1), V(1, p, q, 1), V(1, p, q, 2), V(-1, p, q, 2)]);
        add([V(p, -1, q, 0), V(p, 1, q, 0), V(p, 1, q, 2), V(p, -1, q, 2)]);
        add([V(p, q, -1, 0), V(p, q, 1, 0), V(p, q, 1, 1), V(p, q, -1, 1)]);
        for (const r of [-1, 1]) add([V(p, q, r, 0), V(p, q, r, 1), V(p, q, r, 2)]);
      }
    }
    return this.part(F);
  }

  /* surface of revolution, prof = [[r,y],...] bottom to top */
  lathe(prof, seg = 10, smooth = true, rf, only) {          // only(j): keep some of the segments, for stripes
    if (Geo.k < 1 && !only) { if (rf) { if (seg > 20) seg = seg >> 1; } else if (seg > 5) seg = Math.max(seg > 7 ? 6 : 5, Math.round(seg * Geo.k)); }
    const R = (i, j) => { const a = j / seg * TAU, r = prof[i][0] * (rf ? rf(a, i / (prof.length - 1)) : 1); return [Math.sin(a) * r, prof[i][1], Math.cos(a) * r]; };
    const F = [], n = prof.length, NN = [];
    if (smooth) {
      for (let i = 0; i < n; i++) {
        let nr = 0, ny = 0;
        for (const [a, b] of [[i - 1, i], [i, i + 1]]) if (a >= 0 && b < n) {
          const dr = prof[b][0] - prof[a][0], dy = prof[b][1] - prof[a][1], l = Math.hypot(dr, dy) || 1; nr += dy / l; ny -= dr / l;
        }
        if (prof[i][0] < 1e-5) { nr = 0; ny = i === 0 ? -1 : 1; }
        const l = Math.hypot(nr, ny) || 1; NN[i] = [nr / l, ny / l];
      }
    }
    const NV = (i, j) => { const a = j / seg * TAU; return [Math.sin(a) * NN[i][0], NN[i][1], Math.cos(a) * NN[i][0]]; };
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) {
      if (only && !only(j)) continue;
      const a0 = prof[i][0] < 1e-5, a1 = prof[i + 1][0] < 1e-5;
      if (a0 && a1) continue;
      const ids = a0 ? [[i, j], [i + 1, j + 1], [i + 1, j]] : a1 ? [[i, j], [i, j + 1], [i + 1, j]] : [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]];
      F.push({ p: ids.map(q => R(q[0], q[1] % seg)), n: smooth ? ids.map(q => NV(q[0], q[1])) : null });
    }
    if (!only && prof[0][0] > 1e-5) { const p = []; for (let j = seg - 1; j >= 0; j--) p.push(R(0, j)); F.push({ p }); }
    if (!only && prof[n - 1][0] > 1e-5) { const p = []; for (let j = 0; j < seg; j++) p.push(R(n - 1, j)); F.push({ p }); }
    return this.part(F);
  }
  cyl(r0, r1, h, seg = 10, smooth = true) { return this.lathe([[r0, 0], [r1, h]], seg, smooth); }
  sphere(r, seg = 10, rings = 6, smooth = true) {
    if (Geo.k < 1) rings = Math.max(rings > 5 ? 4 : 3, Math.round(rings * Geo.k));
    const p = []; for (let i = 0; i <= rings; i++) { const a = i / rings * Math.PI; p.push([i === 0 || i === rings ? 0 : Math.sin(a) * r, -Math.cos(a) * r]); }
    return this.lathe(p, seg, smooth);
  }
  /* capsule from y=0 down to y=-len (limb pivot at the top) */
  limb(r0, r1, len, seg = 8) {
    const p = [], q = Geo.k < .9 ? 2 : 3;
    for (let i = 0; i <= q; i++) { const a = i / q * Math.PI / 2; p.push([Math.sin(a) * r1, -len - Math.cos(a) * r1 + r1 * .0]); }
    for (let i = 0; i <= q; i++) { const a = i / q * Math.PI / 2; p.push([Math.cos(a) * r0, Math.sin(a) * r0]); }
    p[0][0] = 0; p[p.length - 1][0] = 0;
    return this.lathe(p, seg, true);
  }
  /* extrude 2D polygon (xy, ccw) along z, centred */
  extrude(poly, d) {
    const F = [], n = poly.length;
    for (const t of earclip(poly)) {
      F.push({ p: t.map(i => [poly[i][0], poly[i][1], d / 2]) });
      F.push({ p: t.slice().reverse().map(i => [poly[i][0], poly[i][1], -d / 2]) });
    }
    for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; F.push({ p: [[a[0], a[1], d / 2], [a[0], a[1], -d / 2], [b[0], b[1], -d / 2], [b[0], b[1], d / 2]] }); }
    return this.part(F);
  }
  /* flat polygon on the ground, points [x,z] */
  flat(pts) {
    let ar = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; ar += a[0] * b[1] - b[0] * a[1]; }
    const q = ar > 0 ? pts.slice().reverse() : pts;
    const poly = q.map(p => [p[0], -p[1]]);
    return this.part(earclip(poly).map(t => ({ p: t.map(i => [q[i][0], 0, q[i][1]]) })));
  }
  rect(x0, z0, x1, z1) { return this.flat([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]); }
  /* rod between two points */
  rod(a, b, r, seg = 6) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d);
    this.push().t(...a).ry(Math.atan2(d[0], d[2])).rx(Math.acos(clamp(d[1] / l, -1, 1)));
    this.cyl(r, r, l, seg); return this.pop();
  }
  /* pointed leaf lying along +z, bent downwards */
  leaf(len, wid, bend = .4, thick = .03) {
    const P = [[0, 0], [wid * .5, len * .35], [wid * .38, len * .7], [0, len]], y = t => Math.sin(t * Math.PI * .6) * len * .18 - bend * t * t * len;
    const top = [], F = [];
    const pt = (x, z, dy) => [x, y(z / len) + dy, z];
    const L = [[0, 0], [-wid * .5, len * .35], [-wid * .38, len * .7], [0, len]];
    for (let i = 0; i < 3; i++) {
      const a = P[i], b = P[i + 1], c = L[i], d = L[i + 1];
      const up = [pt(a[0], a[1], thick), pt(c[0], c[1], thick), pt(d[0], d[1], thick), pt(b[0], b[1], thick)];
      const dn = [pt(a[0], a[1], 0), pt(b[0], b[1], 0), pt(d[0], d[1], 0), pt(c[0], c[1], 0)];
      const dd = q => q.filter((p, k) => q.findIndex(o => o[0] === p[0] && o[2] === p[2]) === k);
      F.push({ p: dd(up) }); if (Geo.k < .55) continue; F.push({ p: dd(dn) }); if (Geo.k < .9) continue;
      F.push({ p: [pt(a[0], a[1], 0), pt(a[0], a[1], thick), pt(b[0], b[1], thick), pt(b[0], b[1], 0)] });
      F.push({ p: [pt(c[0], c[1], thick), pt(c[0], c[1], 0), pt(d[0], d[1], 0), pt(d[0], d[1], thick)] });
    }
    return this.part(F);
  }
}

Geo.k = 1;

function earclip(poly) {
  const n = poly.length; if (n === 3) return [[0, 1, 2]];
  const idx = poly.map((_, i) => i), T = [];
  const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let guard = 0;
  while (idx.length > 3 && guard++ < 999) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length];
      if (cr(poly[a], poly[b], poly[c]) <= 1e-9) continue;
      let ok = true;
      for (const j of idx) if (j !== a && j !== b && j !== c) {
        const p = poly[j];
        if (cr(poly[a], poly[b], p) >= 0 && cr(poly[b], poly[c], p) >= 0 && cr(poly[c], poly[a], p) >= 0) { ok = false; break; }
      }
      if (ok) { T.push([a, b, c]); idx.splice(i, 1); cut = true; break; }
    }
    if (!cut) break;
  }
  if (idx.length === 3) T.push(idx.slice());
  return T;
}
