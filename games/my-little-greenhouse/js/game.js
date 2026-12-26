'use strict';
/* ---------- simulation: everything here runs without rendering ---------- */
const V = { x: 0, y: 0, z: 0 };
const HT = { bag: .42, box: .47, cash: .14 }; for (const k in CROPS) { HT[k] = CROPS[k].h; HT['jar_' + k] = { strawberry: .32, eggplant: .32, pumpkin: .34, mushroom: .34, corn: .44, watermelon: .42 }[k] || .46; } for (let c = 0; c < 5; c++) for (let n = 1; n <= PER_CRATE; n++) HT['C' + c + n] = .4;
let sfx = () => { }, uiEvent = () => { };
const flies = [], parts = [], floats = [];

function fly(t, x, y, z, to, dur, cb, arc = 1.1, tint) { flies.push({ t, x, y, z, to, dur, cb, arc, tint, k: 0, sp: rnd(-4, 4), a: rnd(TAU) }); }
function burst(x, y, z, n, o = {}) {
  if (parts.length > 500) return;
  for (let i = 0; i < n; i++) {
    const a = rnd(TAU), v = rnd(o.v0 || .6, o.v1 || 2.4);
    parts.push({ m: o.m || 'puff', x: x + rnd(-1, 1) * (o.r || .1), y: y + rnd(0, o.r || .1), z: z + rnd(-1, 1) * (o.r || .1), vx: Math.cos(a) * v, vy: rnd(o.up0 === undefined ? .8 : o.up0, o.up || 2.6), vz: Math.sin(a) * v, g: o.g === undefined ? 5 : o.g, l: 0, life: rnd(o.l0 || .35, o.l1 || .7), s: rnd(o.s0 || .5, o.s1 || 1.1), c: Array.isArray(o.c) ? pick(o.c) : o.c || '#ffffff', a: rnd(TAU), va: rnd(-9, 9), drag: o.drag || 1.5 });
  }
}
const CONF = ['#ef4638', '#ffcf3f', '#57bd43', '#5b9df0', '#ff6fa5', '#ffffff', '#8d6ad0'];
const confetti = (x, z, n = 40) => burst(x, .6, z, n, { m: 'bit', v0: 1, v1: 4.2, up0: 4, up: 8, g: 9, l0: .9, l1: 1.7, s0: .8, s1: 1.5, c: CONF, r: .8, drag: 1.2 });
const floater = (txt, x, y, z, c, icon) => floats.push({ txt, x, y, z, c, icon, l: 0 });

/* ---------- actor helpers ---------- */
function stackPos(a, i, o) {
  if (a.trolley) { const k = i % 6, r = lerp(0, .62, a.tk) + (k % 2 - .5) * .24, f = lerp(.8, .16, a.tk) + ((k >> 1) - 1) * .23, s = Math.sin(a.ang), c = Math.cos(a.ang); o.x = a.x + r * c + f * s; o.z = a.z - r * s + f * c; o.y = .41 + ((i / 6) | 0) * .23; return o; }
  let y = .78 + a.y; for (let k = 0; k < i; k++) y += HT[a.stack[k].t] || .3;
  const f = a.me || (a.look && a.look.hat) ? .66 : .56, m = Math.hypot(a.sx.x, a.sz.x), lim = (y - .6) * .5, k = m > .01 ? lim * Math.tanh(m * Math.pow(i + .3, 1.35) * .011 / lim) / m : 0; // tall stacks lean, never lie flat
  const s = Math.sin(a.ang), c = Math.cos(a.ang); let lx = -a.sx.x * k, lz = -a.sz.x * k; const b = lx * s + lz * c; if (b < 0) { lx -= s * b * .9; lz -= c * b * .9; }   // but never back into the hat
  o.x = a.x + s * f + lx; o.z = a.z + c * f + lz; o.y = y; return o;
}
function give(a, t, x, y, z, cb) {
  const it = { t, on: false, k: 0 }; a.stack.push(it);
  fly(t, x, y, z, o => stackPos(a, Math.max(0, a.stack.indexOf(it)), o), .3, () => { it.on = true; a.sq.v += .9; if (cb) cb(); }, .9); return it;
}
function takeOff(a, t, o) { // remove topmost landed item of type t
  for (let i = a.stack.length - 1; i >= 0; i--) if (a.stack[i].t === t && a.stack[i].on) { stackPos(a, i, o); a.stack.splice(i, 1); a.sq.v += .5; return true; }
  return false;
}
const countOf = (a, t) => { let n = 0; for (const s of a.stack) if (s.t === t) n++; return n; };
function go(a, x, z) { a.path = findPath(a.x, a.z, x, z); a.pi = 0; }
function walk(a, sp, dt) {
  if (!a.path) { a.mv = 0; return true; }
  let left = sp * dt; a.mv = sp;
  while (left > 0) {
    const p = a.path[a.pi], dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz);
    if (d > .01) a.want = Math.atan2(dx, dz);
    if (d <= left) { a.x = p.x; a.z = p.z; left -= d; if (++a.pi >= a.path.length) { a.path = null; a.mv = 0; break; } }
    else { a.x += dx / d * left; a.z += dz / d * left; left = 0; }
  }
  if (a.want !== undefined) a.ang = angDamp(a.ang, a.want, 12, dt);
  return !a.path;
}
const face = (a, x, z, dt) => { a.ang = angDamp(a.ang, Math.atan2(x - a.x, z - a.z), 12, dt); };
function animActor(a, dt) {
  const ix = 1 / Math.max(dt, 1e-4), vx = clamp((a.x - a.px) * ix, -14, 14), vz = clamp((a.z - a.pz) * ix, -14, 14); a.px = a.x; a.pz = a.z;
  const sp = Math.hypot(vx, vz); a.spd = damp(a.spd, sp, 14, dt); a.phase += (sp * 2.15 + .0) * dt; a.idle += dt; a.born += dt;
  if (a.stack.length || a.me) { spring(a.sx, vx, 95, 9, dt); spring(a.sz, vz, 95, 9, dt); }
  spring(a.sq, 0, 220, 13, dt); if (a.actT > 0) a.actT -= dt; if (a.hop > 0) a.hop = Math.max(0, a.hop - dt * 2.4);
  for (const s of a.stack) if (s.on && s.k < 1) s.k = Math.min(1, s.k + dt * 5);
}

/* ---------- player ---------- */
const input = { x: 0, y: 0 };
function addCash(v) { S.cash += v; }
function earn(v) { S.st.earned += v; W.earn = (W.earn || 0) + v; }
function tickPlayer(dt) {
  const p = player, m = Math.hypot(input.x, input.y);
  if (m > .08 && !W.hold) {
    const k = Math.min(1, m) / m, cy = R.cam.rx, sy = R.cam.rz, ix = input.x * k, iy = input.y * k;
    const dx = cy * ix + sy * iy, dz = -sy * ix + cy * iy, sp = val('speed') * (W.boost > 0 ? 1.25 : 1);
    p.vx = damp(p.vx || 0, dx * sp, 18, dt); p.vz = damp(p.vz || 0, dz * sp, 18, dt); p.ang = angDamp(p.ang, Math.atan2(dx, dz), 16, dt); p.still = 0; W.moved = true;
  } else { p.vx = damp(p.vx || 0, 0, 20, dt); p.vz = damp(p.vz || 0, 0, 20, dt); p.still = (p.still || 0) + dt; }
  p.x += p.vx * dt; p.z += p.vz * dt; p.x = clamp(p.x, -51, 69); p.z = clamp(p.z, -15.8, 41.5);
  for (const c of W.cols) if (c) { const dx = p.x - c.x, zz = c.cart.z; if (Math.abs(dx) < .98 && p.z > zz - 1.1 && p.z < zz + wagons() * WG + 1.05) p.x = damp(p.x, c.x + ((Math.abs(p.vx) > .8 ? p.vx : dx) < 0 ? -1 : 1), 12, dt); } // the cart nudges you aside
  collide(p, .33);
  const ph = Math.floor(p.phase / Math.PI); if (ph !== p.lastStep && p.spd > 1.5) { p.lastStep = ph; sfx('step', { v: .5 }); if (p.spd > 4 && Math.random() < .6) burst(p.x, .05, p.z, 1, { v0: .1, v1: .5, up0: .3, up: .9, g: 0, s0: .3, s1: .55, l0: .3, l1: .45, c: '#ffffff' }); }
  p.pickT = (p.pickT || 0) - dt; p.dropT = (p.dropT || 0) - dt; p.boxT = (p.boxT || 0) - dt;
  const cap = val('cap'), boxes = p.stack.some(s => s.t.startsWith('box'));
  for (const col of W.cols) {
    if (!col || Math.abs(p.x - col.x) > 12) continue;
    // pick
    if (p.pickT <= 0 && p.stack.length < cap && !boxes && p.z > Z.gh0 && p.z < ghEnd(MAXSEG) + 1) for (const r of col.rows) {
      if (!r || Math.abs(p.z - r.z) > 1.55 || Math.abs(p.x - r.x) > 3.3) continue;
      let b = null, bd = 2.2; for (const f of r.slots) if (f.g >= 1 && !f.res) { const d = dist2(f.x, f.z, p.x, p.z); if (d < bd * bd && (!b || d < b.d)) { b = { f, d }; } }
      if (b) { pickFruit(p, b.f, col.crop); S.st.picked++; p.pickT = .13; p.act = 1; p.actT = .2; sfx('pick', { p: Math.min(p.stack.length, 14) }); if (p.stack.length === cap) { floater('MAX', p.x, 2.4, p.z, '#ffffff'); sfx('full'); } break; }
    }
    // kitchen: feed the press, take jars, fill the jar stand
    const m = col.mach, h = col.jar; if (m && !W.hold) {
      if (Math.abs(p.x - m.x) < 2 && Math.abs(p.z - m.z) < 2.2) {
        if (p.dropT <= 0 && pressFree(m) > 0 && takeOff(p, col.crop, V)) { toPress(m, col.crop, V.x, V.y, V.z); p.dropT = .085; }
        else if (p.pickT <= 0 && m.out && !boxes && p.stack.length < cap && !countOf(p, col.crop)) { m.out--; traySlot(col.c, m.out, V); give(p, jarOf(col.crop), V.x, V.y, V.z); p.pickT = .11; p.act = 1; p.actT = .2; sfx('clink', { p: p.stack.length }); }
      } else if (p.dropT <= 0 && Math.abs(p.x - h.x) < 2.3 && Math.abs(p.z - h.z) < 1.9 && standFree(h) > 0 && takeOff(p, jarOf(col.crop), V)) { toStand(col, V.x, V.y, V.z); p.dropT = .085; }
    }
    // crates from the pallet, then everything goes where the player stands: stand, crate at the bed, hopper, wagon
    const nc = cratesIn(p, col.c), tb = tabNear(col, p.x, p.z);
    if (p.boxT <= 0 && !W.hold) for (const L of col.lines) if (L.crates.length && Math.abs(p.x - L.px) < 1.75 && Math.abs(p.z - L.pz) < 1.75 && p.stack.length < cap && nc < 2 + Math.floor(cap / 3)) { takeCrate(p, L); p.boxT = .2; break; }
    if (p.dropT > 0 || W.star && W.star.state === 'wait' && W.star.col === col && p.spd > 1.2) continue;      // running to the star guest: nothing on the way takes the harvest, standing still unloads as always
    if (tb >= 0 && nc) { unpack(p, col, tb); S.st.stocked++; p.dropT = .07; continue; }
    if (nc && col.mach && Math.abs(p.x - col.mach.x) < 2 && Math.abs(p.z - col.mach.z) < 2.2 && pressFree(col.mach) > 0) { fromCrate(p, col.c, V); toPress(col.mach, col.crop, V.x, V.y, V.z); p.dropT = .085; continue; }
    if (!countOf(p, col.crop)) continue; const tr = col.cart; let dst = null;
    if (tb >= 0) dst = () => toShelf(col, V.x, V.y, V.z, tb);
    if (!dst) for (const L of col.lines) if (lineFree(L) > 0 && Math.abs(p.x - L.x) < 2.6 && Math.abs(p.z - Z.hop) < 2) { dst = () => toHopper(L, col.crop, V.x, V.y, V.z); break; }
    if (!dst && Math.abs(p.x - col.x) < 3.4) for (const r of col.rows) if (r && binFree(r.bin) > 0 && Math.abs(p.x - r.bin.x) < 1.35 && Math.abs(p.z - r.z) < 1.75) { dst = () => toBin(r, V.x, V.y, V.z); break; }
    if (!dst && Math.abs(tr.v) < .6 && tr.st !== 'yard' && Math.abs(p.x - tr.x) < 1.95) for (let i = 0; i < wagons(); i++) if (wagonFree(tr, i) > 0 && Math.abs(p.z - tr.z - i * WG) < 1.3) { dst = () => toWagon(tr, i, col.crop, V.x, V.y, V.z); break; }
    if (dst && takeOff(p, col.crop, V)) { dst(); S.st.loaded++; p.dropT = .075; }
  }
  // register service, money piles
  for (const g of W.regs) collectPile(g.pile, dt); for (const c of W.cols) if (c && c.cafe) collectPile(c.cafe.pile, dt);
  if (has('sort')) {
    collectPile(dockPile, dt);
    if (p.dropT <= 0 && !W.hold && Math.abs(p.x - BIN.x) < 2.7 && Math.abs(p.z - BIN.z) < 2.4) for (const c of openCols()) if (S.intake[c] + (W.inc[c] || 0) < INTAKE_CAP && (takeOff(p, COLCROP[c], V) || fromCrate(p, c, V))) { handSort(c, V.x, V.y, V.z); S.st.loaded++; p.dropT = .075; break; }
    if (p.boxT <= 0) {
      const need = c => W.trucks.some(t => t && t.st === 'load' && t.job.c === c && t.got + t.inc < t.job.n);
      const lost = p.stack.find(s => s.on && s.t.startsWith('box') && !need(+s.t[3])); p.lostT = lost ? (p.lostT || 0) + dt : 0;      // the staff was faster: a box nobody needs flies back by itself, hands stay free
      if (p.lostT > .9 && takeOff(p, lost.t, V)) { const c = +lost.t[3]; fly(lost.t, V.x, V.y, V.z, o => boxSlot(c, S.boxes[c], o), .6, () => { S.boxes[c]++; sfx('thud', { x: palX(c), z: Z.pal }); }, 2.4); p.boxT = .15; p.lostT = .75; }
      const bcap = Math.max(1, Math.floor(cap / 3)), nb = p.stack.filter(s => s.t.startsWith('box')).length;
      for (const c of openCols()) {
        const bx = palX(c); if (Math.abs(p.x - bx) > 1.35 || Math.abs(p.z - Z.pal) > 1.75) continue; const t = 'box' + c;
        if (need(c) && S.boxes[c] > 0 && nb < bcap && p.stack.length === nb && countOf(p, t) < needBoxes(c)) { S.boxes[c]--; boxSlot(c, S.boxes[c], V); give(p, t, V.x, V.y, V.z); p.boxT = .13; sfx('pick', { p: 0 }); }
        else if (!need(c) && countOf(p, t) && takeOff(p, t, V)) { fly(t, V.x, V.y, V.z, o => boxSlot(c, S.boxes[c], o), .3, () => { S.boxes[c]++; }); p.boxT = .13; sfx('drop'); }
        break;
      }
      for (const t of W.trucks) if (t && t.st === 'load' && Math.abs(p.x - t.bx) < 1.7 && Math.abs(p.z - Z.dock) < 2.2) { const k = 'box' + t.job.c; if (t.got + t.inc < t.job.n && takeOff(p, k, V)) { toTruck(t, k, V.x, V.y, V.z); p.boxT = .13; } }
    }
  }
}
/* the grey basket: one tap frees the hands. Boxes fly back to their pallet, everything else goes to the bin */
function emptyHands() {
  const p = player, l = p.stack; if (!l.length || W.hold || W.trip) return false; const s = Math.sin(p.ang), c = Math.cos(p.ang), b = { x: p.x + c * 1.05 + s * .25, z: p.z - s * 1.05 + c * .25, a: p.ang, t: 0, b: 0, end: .8 }; let k = 0;
  for (let i = l.length - 1; i >= 0; i--) {
    const it = l[i]; if (!it.on) continue; stackPos(p, i, V); if (it.t.startsWith('box')) { const n = +it.t[3]; fly(it.t, V.x, V.y, V.z, o => boxSlot(n, S.boxes[n], o), .6, () => { S.boxes[n]++; sfx('thud', { x: palX(n), z: Z.pal }); }, 2.4); continue; }
    const q = k++; fly(it.t, V.x, V.y, V.z, o => { o.x = b.x; o.y = .55; o.z = b.z; return o; }, .3 + q * .035, () => { b.b = 1; if (q < 8) sfx('drop', { p: 7 - q, v: .8 }); }, 1.1);
  }
  l.length = 0; p.sq.v += .8; p.pickT = p.boxT = 1.5; sfx('swoosh'); if (k) { b.end = .45 + k * .035 + .25; W.toss = b; setTimeoutSim(b.end - .1, () => { sfx('thud', { v: .7 }); burst(b.x, .75, b.z, 6, { s0: .5, s1: .9, v1: 1.2, up: 1.4, g: 1 }); }); } return true;
}
const allPiles = () => W.regs.map(g => g.pile).concat(W.cols.filter(c => c && c.cafe).map(c => c.cafe.pile), has('sort') ? [dockPile] : []);
const dockPile = { get d() { return S.pile.dock; }, x: 10.9, z: -4.7 };
const needBoxes = c => W.trucks.reduce((n, t) => n + (t && t.st === 'load' && t.job.c === c ? t.job.n - t.got - t.inc : 0), 0);
function pickFruit(a, f, crop) { give(a, crop, f.x, f.y, f.z); f.g = rnd(-.12, 0); f.res = null; if (f.ru) f.ru.v += (a.x > f.x ? -1 : 1) * 5.5; burst(f.x, f.y + .1, f.z, 2, { c: ['#6fd34f', '#4fb53c'], s0: .25, s1: .45, m: 'bit', v1: 1.4, up: 2 }); }
const shelfFree = col => shelfCap(col.c) - col.shelf.n - col.shelf.inc, tabFree = (col, k) => TAB - col.shelf.t[k] - col.shelf.ti[k];
function toShelf(col, x, y, z, k) {
  const h = col.shelf, i = h.t[k] + h.ti[k], t = col.tabs[k]; h.ti[k]++;
  fly(col.crop, x, y, z, o => tabSlot(col.c, k, Math.min(i, h.t[k]), o), .32, () => { h.ti[k]--; h.t[k]++; h.b[k] = 1; sfx('drop', { x: t.x, z: t.z, p: h.t[k] % 8 }); }, .8);
}
function offShelf(col, k) { const h = col.shelf; h.t[k]--; h.b[k] = .6; tabSlot(col.c, k, h.t[k], V); }     // the top fruit of a stand, its place goes to V
/* the stand within reach that has room: a walk down the street fills both sides */
function tabNear(col, x, z) { let b = -1, bd = 1e9; for (let k = tabsOf(col.c); k--;) { const t = col.tabs[k], dx = Math.abs(x - t.x), dz = Math.abs(z - t.z); if (dx > 2.5 || dz > 1.1 || tabFree(col, k) <= 0) continue; const d = dx + dz; if (d < bd) { bd = d; b = k; } } return b; }
/* the stand that needs goods most, seen from where somebody stands; two stockers do not choose the same one */
function tabNeed(col, a) { let b = -1, bs = -1e9; for (let k = tabsOf(col.c); k--;) { const f = tabFree(col, k), t = col.tabs[k]; if (f <= 0) continue; let s = f - dist(a.x, a.z, t.x, t.z) * .55; for (const o of W.staff) if (o !== a && o.role === 'stocker' && o.c === col.c && o.state === 'put' && o.k === k) s -= 9; if (s > bs) { bs = s; b = k; } } return b; }
/* the fullest stand, those near the kitchen first */
function tabFull(col) { let b = 0, bs = -1; for (let k = tabsOf(col.c); k--;) { const s = col.shelf.t[k] + (k & 1 ? 3 : 0); if (col.shelf.t[k] && s > bs) { bs = s; b = k; } } return b; }
const tabSpot = (t, a = 1.25) => ({ x: t.x - t.sd * a, z: t.z });                                          // the place in the street in front of a stand
/* ---------- crates: one crate holds up to four fruits, 'C' + greenhouse + amount ---------- */
const isCrate = s => s[0] === 'C', crateSlot = (a, c) => { for (let i = a.stack.length - 1; i >= 0; i--) { const s = a.stack[i]; if (s.on && isCrate(s.t) && +s.t[1] === c) return i; } return -1; };
const cratesIn = (a, c) => a.stack.reduce((n, s) => n + (isCrate(s.t) && (c === undefined || +s.t[1] === c) ? 1 : 0), 0);
function takeCrate(a, L) { const n = L.crates.pop(); palSlot(L, L.crates.length, V); L.pb = 1; give(a, 'C' + L.c + n, V.x, V.y, V.z); a.act = 1; a.actT = .2; sfx('crate', { x: a.x, z: a.z, v: a.me ? 1 : .5, p: a.stack.length }); }
function fromCrate(a, c, o) {                  // one fruit out of the top crate; an empty crate falls apart
  const i = crateSlot(a, c); if (i < 0) return false; stackPos(a, i, o); o.y += .22; const s = a.stack[i], n = +s.t[2] - 1; a.sq.v += .3;
  if (n) s.t = 'C' + c + n; else { a.stack.splice(i, 1); burst(o.x, o.y - .1, o.z, 5, { m: 'bit', c: ['#e0a56a', '#c98a52'], s0: .8, s1: 1.4, v1: 1.8, up: 3, g: 8 }); sfx('crate', { x: a.x, z: a.z, v: .6, p: 6 }); } return true;
}
function unpack(a, col, k) { if (!fromCrate(a, col.c, V)) return false; toShelf(col, V.x, V.y, V.z, k); a.act = 1; a.actT = .15; return true; }

/* ---------- harvest crates at the beds, hopper, wagons ---------- */
const binFree = b => BIN_CAP - b.n - b.inc, lineFree = L => L.born > .6 ? HOP_CAP - L.n - L.inc : 0;
function toBin(r, x, y, z) { const b = r.bin, i = b.n + b.inc; b.inc++; fly(r.crop, x, y, z, o => binSlotR(r, Math.min(i, b.n), o), .3, () => { b.inc--; b.n++; b.bump = 1; sfx('drop', { x: b.x, z: r.z, v: .8, p: b.n % 8 }); }, .9); }
function toHopper(L, crop, x, y, z, d = .32) { const i = L.n + L.inc; L.inc++; fly(crop, x, y, z, o => hopSlot(L, Math.min(i, L.n), o), d, () => { L.inc--; L.n++; L.hb = 1; sfx('drop', { x: L.x, z: Z.hop, p: L.n % 8 }); }, .8); }
const WG = 1.66, wagons = () => lvl('ccap') < 3 ? 1 : lvl('ccap') < 8 ? 2 : 3, wagonCap = () => Math.ceil(val('ccap') / wagons());
const wagonFree = (t, i) => i < wagons() ? wagonCap() - t.w[i] - t.inb[i] : 0, cartFree = t => { let n = 0; if (t.st !== 'yard') for (let i = 0; i < wagons(); i++) n += wagonFree(t, i); return n; };
const cartLoad = t => t.w[0] + t.w[1] + t.w[2], cartIn = t => t.inb[0] + t.inb[1] + t.inb[2];
/* a tipping tub is lifted a little and swings about its lower edge, clear of the wheels */
const TUBX = .46, TUBY = .13, tubY = t => .34 + Math.abs(t) * .24;
function tubPt(t, i, x, y, o) { const a = t.tl[i], h = a < 0 ? -TUBX : TUBX, s = Math.sin(a), c = Math.cos(a); x -= h; y -= TUBY; o.x = t.x + h + x * c + y * s; o.y = tubY(a) + TUBY + y * c - x * s; return o; }
function wagPos(t, i, k, o) { wagSlot(k, o); tubPt(t, i, o.x, o.y + .28, o); o.z += t.z + i * WG; return o; }
function toWagon(t, i, crop, x, y, z) { const k = t.w[i] + t.inb[i]; t.inb[i]++; fly(crop, x, y, z, o => wagPos(t, i, Math.min(k, t.w[i]), o), .34, () => { t.inb[i]--; t.w[i]++; t.jig.v += 1.3; sfx('drop', { x: t.x, z: t.z, p: t.w[i] % 8 }); }, 1); }
function collectPile(pl, dt) {
  const d = pl.d; pl.bump = Math.max(0, (pl.bump || 0) - dt * 4); if (!d.n) return;
  if (dist2(player.x, player.z, pl.x, pl.z) > 2.9 || W.hold) return;
  pl.ct = (pl.ct || 0) - dt; if (pl.ct > 0) return; pl.ct = .028;
  const k = Math.max(1, Math.ceil(d.n / 28));
  for (let i = 0; i < Math.min(k, 3); i++) { pileSlot(pl, d.n - 1 - i, V); fly('cash', V.x, V.y, V.z, o => { o.x = player.x; o.y = 1.1; o.z = player.z; return o; }, .32, () => { player.sq.v += .25; }, 1.3); }
  const v = d.n <= k ? d.v : d.v * k / d.n; d.v -= v; d.n = Math.max(0, d.n - k); addCash(v); S.st.bricks++; uiEvent('cash'); sfx('coin', { p: Math.min(24, pl.run = (pl.run || 0) + 1) });
  pl.sum = (pl.sum || 0) + v; if (!d.n) { floater('+' + fmt(pl.sum), player.x, 2.5, player.z, '#b8f28a', 'cash'); pl.sum = 0; pl.run = 0; d.v = 0; }
}
function pileSlot(pl, i, o) { if (pl.tb) { const k = i % 4; o.x = pl.x + (k % 2 - .5) * .37; o.z = pl.z + ((k >> 1) - .5) * .22; o.y = .84 + ((i / 4) | 0) * .135; return o; } const k = i % 12, l = (i / 12) | 0; o.x = pl.x + (k % 3 - 1) * .38; o.z = pl.z + (((k / 3) | 0) - 1.5) * .23; o.y = .18 + l * .135; return o; }

/* ---------- kitchen: two fruits become one jar ---------- */
const jarOf = crop => 'jar_' + crop, isJar = t => t.startsWith('jar_');
const itemVal = t => isJar(t) ? val('price' + COLCROP.indexOf(t.slice(4))) * JAR_VAL : val('price' + COLCROP.indexOf(t));
const pressFree = m => PRESS_CAP - m.in - m.inb, standFree = j => STAND_CAP - j.n - j.inc;
function toPress(m, crop, x, y, z) { m.inb++; fly(crop, x, y, z, o => { o.x = m.x; o.y = 1.5; o.z = m.z + .85; return o; }, .3, () => { m.inb--; m.in++; m.bump = 1; sfx('drop', { x: m.x, z: m.z, p: m.in % 8 }); }, 1); }
function toStand(col, x, y, z) { const h = col.jar, i = h.n + h.inc; h.inc++; fly(jarOf(col.crop), x, y, z, o => jarSlot(col.c, Math.min(i, h.n), o), .32, () => { h.inc--; h.n++; h.bump = 1; sfx('clink', { x: h.x, z: h.z, p: h.n % 6 }); }, .8); }
function tickMach(col, dt) {
  const m = col.mach, h = col.jar; m.born += dt; h.born += dt; m.bump = Math.max(0, m.bump - dt * 5); h.bump = Math.max(0, h.bump - dt * 5);
  m.work = m.in >= JAR_IN && m.out < TRAY_CAP && m.born > .8 ? 1 : 0; if (!m.work) return;
  m.prog += dt / 2 * val('mspeed') * (W.boost > 0 ? 1.6 : 1);
  if (Math.random() < dt * 6 && dist2(m.x, m.z, player.x, player.z) < 180) burst(m.x, 2.05, m.z - .02, 1, { v0: .1, v1: .35, up0: .5, up: 1, g: -1.4, s0: .45, s1: .95, l0: .5, l1: .95 });
  if (m.prog >= 1) { m.prog = 0; m.in -= JAR_IN; m.out++; m.bump = 1; S.st.made++; traySlot(col.c, m.out - 1, V); sfx('squirt', { x: m.x, z: m.z }); if (dist2(m.x, m.z, player.x, player.z) < 180) burst(V.x, V.y + .2, V.z, 3, { s0: .3, s1: .5, c: [CROPS[col.crop].c2, '#ffffff'], v1: 1 }); }
}
function tickCook(a, dt) {
  const col = W.cols[a.c], m = col.mach, h = col.jar, sp = 2.9 * Math.pow(val('mspeed') * staffK(a), .8), cap = 6 + (lvl('mspeed') >> 1), J = jarOf(col.crop); a.slow = tired(a.c); a.t -= dt;
  switch (a.state) {
    case 'idle': {
      a.mv = 0; if (a.t > 0) break; a.t = .25;
      if (countOf(a, J)) { a.state = 'putj'; go(a, h.x + 1.4, h.z); } else if (a.stack.length) { a.state = 'putf'; go(a, m.x + 1.25, m.z + .85); }
      else if (m.out && standFree(h) > 0 && (m.out >= Math.min(cap, 4) || !m.work || h.n < 3)) { a.state = 'getj'; go(a, m.x + 1.25, m.z - .95); }
      else if (pressFree(m) >= 4 && (col.shelf.n > 6 || col.lines.some(l => l.crates.length > 2))) { a.state = 'getf'; a.wt = 0; const L = a.L = col.lines.slice().sort((p, q) => q.crates.length - p.crates.length || Math.abs(p.px - m.x) - Math.abs(q.px - m.x))[0]; go(a, L.px - L.side * 1.18, L.pz - .55); }     // clean vegetables come from the pallet at the washer, never from the stands
      else if (a.path === null && dist2(a.x, a.z, m.x + 1.75, m.z - 1.9) > .5) { a.state = 'home'; go(a, m.x + 1.75, m.z - 1.9); } else face(a, a.x + 2, a.z + 3, dt); break;
    }
    case 'home': if (walk(a, sp, dt)) a.state = 'idle'; break;
    case 'getf': if (walk(a, sp, dt)) { const L = a.L, n = cratesIn(a), want = Math.min(cap >> 2, pressFree(m) >> 2); face(a, L.px, L.pz, dt); if (a.t <= 0) { if (n < want && L.crates.length) { takeCrate(a, L); a.t = .34; a.wt = 0; } else if (n >= want || n && a.wt > .8 || a.wt > 7) { if (a.stack.every(s => s.on)) { a.state = 'idle'; a.t = n ? 0 : 1.5; } } else a.wt += dt; } } break;
    case 'putf': if (walk(a, sp, dt)) { face(a, m.x, m.z + .85, dt); if (a.t <= 0) { if (pressFree(m) > 0 && (fromCrate(a, a.c, V) || takeOff(a, col.crop, V))) { toPress(m, col.crop, V.x, V.y, V.z); a.t = .11; a.act = 1; a.actT = .18; } else if (!a.stack.length) { a.state = 'idle'; a.t = .1; } } } break;
    case 'getj': if (walk(a, sp, dt)) { face(a, m.x, m.z - .95, dt); if (a.t <= 0) { if (m.out && a.stack.length < Math.min(cap, standFree(h))) { m.out--; traySlot(a.c, m.out, V); give(a, J, V.x, V.y, V.z); a.t = .13; a.act = 1; a.actT = .2; sfx('clink', { x: a.x, z: a.z, v: .5, p: a.stack.length }); } else if (a.stack.every(s => s.on)) { a.state = 'idle'; a.t = 0; } } } break;
    case 'putj': if (walk(a, sp, dt)) { face(a, h.x, h.z, dt); if (a.t <= 0) { if (standFree(h) > 0 && takeOff(a, J, V)) { toStand(col, V.x, V.y, V.z); a.t = .12; a.act = 1; a.actT = .18; } else if (!a.stack.length) { a.state = 'idle'; a.t = .1; } } } break;
  }
}

/* ---------- plants ---------- */
const GROW = [11, 12.5, 14, 15.5, 17];
function tickPlants(dt) {
  for (const col of W.cols) if (col) {
    const k = dt / GROW[col.c] * val('grow' + col.c) * (W.boost > 0 ? 2 : 1); col.born += dt; for (let i = 0; i < MAXSEG; i++) col.segBorn[i] += dt; if (col.decor) for (const d of col.decor) if (d) d.born += dt;
    for (const r of col.rows) if (r) { r.born += dt; r.bin.bump = Math.max(0, r.bin.bump - dt * 5); if (r.bin.n >= BIN_CAP) r.bin.wt = (r.bin.wt || 0) + dt; for (const f of r.slots) { if (f.g < 1) { f.g += k; if (f.g >= 1) f.pop = 0; } else if (f.pop < 9) f.pop += dt; } for (const u of r.ru) if (u.x || u.v) { spring(u, 0, 150, 5.5, dt); if (Math.abs(u.x) + Math.abs(u.v) < .002) u.x = u.v = 0; } if (player.spd > 1.5 && Math.abs(player.z - r.z - .9) < .75 && Math.abs(player.x - r.x) < 3.2) { const n = r.ru.length, i = Math.round((player.x - r.x + (n === 6 ? 2.6 : 2.4)) / (n === 6 ? 1.04 : 1.2)); if (r.ru[i] && Math.abs(r.ru[i].v) < 1.2) r.ru[i].v += Math.sign(player.vx || 1) * 1.8; } }
  }
}

/* ---------- the little train: rounds of the beds, then to the washing line ---------- */
function tickCart(col, dt) {
  const t = col.cart, nW = wagons(), L = (nW - 1) * WG, e = ghEnd(colSeg(col.c)), z1 = e - 2.8 - L, z0 = Math.min(Z.gh0 + 1, z1), V0 = val('cspeed') * (W.boost > 0 ? 1.5 : 1), load = cartLoad(t);
  let goal = t.z, free = 0; for (let i = 0; i < nW; i++) free += wagonFree(t, i); spring(t.jig, 0, 160, 9, dt); t.tm -= dt; for (let i = 0; i < 3; i++) t.tl[i] = damp(t.tl[i], t.pour === i ? t.side * 1.12 : 0, 9, dt);
  const full = col.rows.filter(r => r && r.bin.n > 0), toot = () => { sfx('toot', { x: t.x, z: t.z, v: .8 }); t.jig.v += 1.5; };
  const room = col.lines.reduce((n, l) => Math.max(n, lineFree(l)), 0), fits = room >= Math.min(load, 8);
  if (t.st === 'idle') {
    goal = Z.hop; const n = full.reduce((a, r) => a + r.bin.n, 0); t.wt = n ? t.wt + dt : 0; t.lin += dt;
    if (load && fits && (free < 4 || n < 6) && t.lin > .3) { t.st = 'yard'; t.pour = -1; t.lin = 0; }
    else if (free >= 4 && (n >= Math.min(val('ccap') * .7, 14) || t.wt > 2.5)) { t.st = 'collect'; t.seen = []; t.cur = null; toot(); }   // the washer is full: no waiting, on to the next beds
    else if (load && !fits && t.lin > .7) { t.st = 'lap'; t.far = true; }                 // washer and wagons are both full: an easy lap instead of standing still
  } else if (t.st === 'collect') {             // the fullest beds that have waited longest come first, each pair once per round
    if (!t.cur) { t.lin = 0; let bs = -1e9; const seen = t.seen || (t.seen = []); for (const r of full) if (!seen.includes(r.z)) { let s = -Math.abs(r.z - L / 2 - t.z) * .5; for (const q of full) if (q.z === r.z) s += q.bin.n + (q.bin.wt || 0) * 1.5; if (s > bs) { bs = s; t.cur = r; } } }
    if (free <= 0 || !t.cur) {
      if (!cartIn(t)) { t.st = load && fits ? 'yard' : 'idle'; t.pour = -1; t.lin = 0; if (t.st !== 'idle') toot(); }
    } else {
      const r = t.cur; goal = clamp(r.z - L / 2, z0, z1);
      if (Math.abs(t.z - goal) < .06) {
        const near = col.rows.filter(q => q && Math.abs(q.z - r.z) < .2), src = near.filter(q => q.bin.n > 0);
        if (src.length) { t.lin = 0; if (t.tm <= 0) { t.tm = (src.length > 1 ? .055 : .08) * 4 / V0; t.alt = !t.alt; const q = src[t.alt && src[1] ? 1 : 0]; let b = -1, bd = 9; for (let i = 0; i < nW; i++) if (wagonFree(t, i) > 0) { const d = Math.abs(t.z + i * WG - r.z); if (d < bd) { bd = d; b = i; } } if (b >= 0) { q.bin.n--; q.bin.wt = 0; q.bin.bump = .6; binSlotR(q, q.bin.n, V); toWagon(t, b, q.crop, V.x, V.y, V.z); } } }
        else { t.lin += dt; const come = near.some(q => q.worker && q.worker.stack.length && (q.worker.state === 'carry' || q.worker.state === 'drop')); if (t.lin > (come ? .5 : .12)) { t.seen.push(r.z); t.cur = null; } }
      }
    }
  } else if (t.st === 'lap') {
    if (fits) t.far = false; goal = t.far ? z1 : Z.hop; if (Math.abs(t.z - goal) < .06) { if (t.far) t.far = false; else { t.st = 'idle'; t.lin = 0; } }
  } else {                                     // every wagon stops at the hopper and tips over
    let i = 0; while (i < 3 && !t.w[i]) i++;
    if (i > 2) { t.pour = -1; goal = Z.hop; if (Math.max(...t.tl.map(Math.abs)) < .06) { t.st = 'idle'; t.lin = 0; } }
    else {
      goal = Z.hop - i * WG;
      if (Math.abs(t.z - goal) < .05) {
        const L1 = col.lines.filter(l => lineFree(l) >= Math.min(4, t.w[i])).sort((a, b) => lineFree(b) - lineFree(a))[0], cur = col.lines.find(l => l.side === t.side && lineFree(l) > 0);
        if (t.pour === i && cur) { if (t.tm <= 0 && Math.abs(t.tl[i]) > .75) { wagPos(t, i, t.w[i] - 1, V); t.w[i]--; toHopper(cur, col.crop, V.x, V.y, V.z, rnd(.26, .4)); t.tm = .036 * 4 / V0; t.jig.v += .5; } }
        else if (L1) { t.pour = i; t.side = L1.side; t.tm = .3; sfx('tip2', { x: t.x, z: t.z }); }
        else { t.pour = -1; if (Math.abs(t.tl[i]) < .25) { t.st = 'idle'; t.lin = 0; t.wt = 9; } }   // no room left: keep the rest and drive on
      }
    }
  }
  const d = goal - t.z, tv = Math.sign(d) * Math.min(t.st === 'lap' && !fits ? V0 * .6 : V0, Math.sqrt(2 * 5.5 * Math.abs(d))); t.v = Math.abs(d) < .03 ? 0 : t.v + clamp(tv - t.v, -9 * dt, 7 * dt); const oz = t.z;
  if (Math.abs(d) < Math.abs(t.v * dt) || Math.abs(d) < .03) { t.z = goal; if (Math.abs(t.v) > .4) t.jig.v += .8; t.v = 0; } else t.z += t.v * dt;
  t.roll += t.z - oz; t.chf += Math.abs(t.z - oz); const cx = t.x, cz = t.z + nW * WG + .32; t.puf = (t.puf || 0) - dt;
  if (t.chf > .62) { t.chf = 0; sfx('chuff', { x: cx, z: cz, v: .5 }); burst(cx, 1.62, cz, 2, { v0: .05, v1: .3, up0: 1.2, up: 1.9, g: -.6, s0: .5, s1: .95, l0: .6, l1: 1.1, c: '#f7f3ee' }); } else if (!t.v && t.puf <= 0) { t.puf = 1.1; burst(cx, 1.62, cz, 1, { v0: .02, v1: .1, up0: .6, up: .9, g: -.4, s0: .35, s1: .6, l0: .7, l1: 1.1, c: '#f7f3ee' }); }
}

/* ---------- washing line: hopper, belt, brushes, crates ---------- */
const WASH0 = 11.4, WASH1 = 9.4, PACK = .86, FOAM = ['#ffffff', '#dff6ff', '#bfeaff'];
function tickLine(L, col, dt) {
  const rate = val('hspeed') * (W.boost > 0 ? 1.6 : 1), v = Math.max(1.5, rate * .42), near = dist2(L.x, 10, player.x, player.z) < 200; L.born += dt; for (const k of ['bump', 'hb', 'pb']) L[k] = Math.max(0, L[k] - dt * 5); L.feed -= dt;
  const jam = L.crates.length >= PAL_CAP, b = L.belt; L.jam = jam ? (L.jam || 0) + dt : 0; L.full = L.n >= HOP_CAP - 3 ? (L.full || 0) + dt : 0;
  /* four at a time: one handful goes through the brushes and fills one crate */
  L.few = L.n && L.n < PER_CRATE && !L.inc ? (L.few || 0) + dt : 0;
  if ((L.n >= PER_CRATE || L.few > (b.length || L.crates.length ? 5 : .8)) && L.feed <= 0 && !(b.length && b[b.length - 1].z > Z.hop - .95 - PACK)) { const n = Math.min(PER_CRATE, L.n); L.n -= n; L.feed = n / rate; L.hb = .7; b.push({ z: Z.hop - .95, n, y: .42, a: rnd(TAU), w: 0, r: 0 }); sfx('roll4', { x: L.x, z: Z.hop }); }
  let wet = 0, stop = Z.line1;
  for (let i = 0; i < b.length; i++) {
    const f = b[i], oz = f.z; f.z = Math.max(f.z - v * dt, stop); stop = f.z + PACK; f.r += (oz - f.z) * 4; f.y = Math.max(0, f.y - dt * 2.2);
    if (f.z < WASH0 && f.z > WASH1) { wet = 1; f.w = 1; }
    if (i === 0 && f.z <= Z.line1 + .01 && !L.slide && !L.cur && !L.cinc) { b.shift(); i--; for (let k = 0; k < f.n; k++) { L.cinc++; fly(col.crop, L.x + (k % 2 - .5) * .34, .82, f.z + ((k >> 1) - .5) * .34, o => { o.x = L.x + (k % 2 - .5) * .28; o.y = .78; o.z = Z.line1 - .62 + ((k >> 1) - .5) * .22; return o; }, .2 + k * .045, () => { L.cinc--; L.cur++; L.bump = 1; if (L.cur === 1) sfx('drop', { x: L.x, z: Z.line1, p: 5 }); }, .5); } }
  }
  L.work = wet; L.spin += dt * (wet ? 7 : .8); L.run = b.length && (b[0].z > Z.line1 + .02 || !jam) ? 1 : 0; if (L.run) L.off = ((L.off || 0) + v * dt) % 1;
  if (wet && near) { if (Math.random() < dt * 11) burst(L.x + rnd(-.6, .6), rnd(1.0, 1.7), rnd(WASH1, WASH0), 1, { m: 'bub', c: FOAM, v0: .1, v1: .6, up0: .4, up: 1.3, g: -.5, s0: .4, s1: 1.1, l0: .7, l1: 1.4 }); if (Math.random() < dt * 14) burst(L.x + rnd(-.3, .3), .8, WASH1 - .1, 1, { m: 'bub', c: '#a8e2ff', v1: .8, up0: .6, up: 1.6, g: 6, s0: .2, s1: .45, l0: .3, l1: .5 }); }
  /* a full crate hops onto the pallet beside the shop stand or rides to the truck yard */
  if (!L.slide && L.cur && !L.cinc) {
    if (toYard(L, col, jam)) { W.belts.push({ c: col.c, n: L.cur, x: L.x, y: .62, z: Z.belt, k: 0, sw: 0 }); W.inc[col.c] += L.cur; L.cur = 0; L.ny = 0; sfx('roll4', { x: L.x, z: Z.line1 }); }
    else if (!jam) { L.slide = .001; L.sn = L.cur; L.cur = 0; L.ny = (L.ny || 0) + 1; sfx('crate', { x: L.x, z: Z.line1, p: 2 }); }
  }
  if (L.slide) { L.slide += dt / .5 * Math.max(1, rate / 4); if (L.slide >= 1) { L.slide = 0; L.crates.push(L.sn); L.pb = 1; sfx('thud', { x: L.px, z: L.pz, v: .5 }); } }
}

/* every third crate belongs to the truck orders, every second one while an order waits, all of them when the pallet is full */
function toYard(L, col, jam) {
  const c = col.c, n = S.intake[c] + W.inc[c], ny = L.ny || 0; if (L.side < 0 || !linked(c) || n + PER_CRATE > INTAKE_CAP) return false;
  if (jam) return true; if (needBoxes(c) * PER_BOX > S.boxes[c] * PER_BOX + n) return ny >= (col.shelf.n < 5 ? 2 : 1); return n < 20 ? ny >= 2 : ny >= 1 && L.crates.length > 7;
}

/* ---------- stockers: crates from the pallet to the stand ---------- */
function tickStocker(a, dt) {
  const col = W.cols[a.c], sp = 2.6 * Math.pow(val('aspeed') * staffK(a), .72), cap = val('acap'); a.slow = tired(a.c); a.t -= dt;
  const kept = l => l.crates.length - (col.cook && col.cook.state === 'getf' && col.cook.L === l && col.shelf.n > 6 ? 2 : 0);        // the cook waits for a crate too
  const put = () => { const k = tabNeed(col, a); if (k < 0) { a.state = 'idle'; a.t = .5; return; } const p = tabSpot(col.tabs[k]); a.k = k; a.state = 'put'; go(a, p.x, p.z + rnd(-.25, .25)); };
  switch (a.state) {
    case 'idle': {
      a.mv = 0; if (a.t > 0) break; a.t = .3; if (cratesIn(a)) { put(); break; }
      const L = col.lines.slice().sort((p, q) => kept(q) - kept(p))[0]; if (L && kept(L) > 0 && shelfFree(col) >= 4) { a.L = L; a.state = 'get'; go(a, L.px - L.side * 1.18, L.pz + (a.i ? .3 : -.3)); }
      else { const hx = col.x + (a.i ? -1.5 : 1.5), hz = 3.3; if (dist2(a.x, a.z, hx, hz) > .4) { a.state = 'home'; go(a, hx, hz); } else face(a, a.x + (a.i ? .5 : -.5), a.z + 3, dt); } break;
    }
    case 'home': if (walk(a, sp, dt)) a.state = 'idle'; break;
    case 'get': if (walk(a, sp, dt)) { const L = a.L; face(a, L.px, L.pz, dt); if (a.t <= 0) { if (kept(L) > 0 && cratesIn(a) < cap) { takeCrate(a, L); a.t = .38; } else if (a.stack.every(s => s.on)) { a.state = 'idle'; if (cratesIn(a)) put(); } } } break;
    case 'put': if (walk(a, sp, dt)) { const t = col.tabs[a.k]; face(a, t.x, t.z, dt); if (a.t <= 0) { if (!cratesIn(a)) { a.state = 'idle'; a.t = 0; } else if (tabFree(col, a.k) > 0) { unpack(a, col, a.k); a.t = .1; } else put(); } } break;   // this one is full: on to the next
  }
}
W.inc = [0, 0, 0, 0, 0];
function handSort(c, x, y, z) { W.inc[c]++; const n = S.intake.reduce((a, b) => a + b, 0) + W.inc[c]; fly(COLCROP[c], x, y, z, o => binSlot(Math.min(n, 47), o), .32, () => { W.inc[c]--; S.intake[c]++; W.binBump = 1; sfx('drop', { p: n % 8 }); }, 1); }
/* crates on their way to the yard: by conveyor from the first shop, hanging from the overhead rail from all the others; over the bin they tip out */
const RAILZ = 6, RAILY = 2.05, BELTV = 2.4, RAILV = 3.6;
function tickBelts(dt) {
  for (let i = W.belts.length - 1; i >= 0; i--) {
    const b = W.belts[i], c = b.c; let end = false;
    if (!c) { b.x += BELTV * dt; end = b.x > BIN.x - 1.75; }
    else if (b.k < 1) { const e = b.k = Math.min(b.k + dt / 1.1, 1); if (e > .8 && W.belts.some(o => o !== b && o.c && o.k >= 1 && Math.abs(o.x - b.x) < 1.1)) b.k = .8; const q = b.k * b.k * (3 - 2 * b.k); b.y = lerp(.62, RAILY, q); b.z = lerp(Z.belt, RAILZ, q); }
    else { const d = BIN.x - b.x; b.sw = damp(b.sw, 1, 2, dt); b.x += Math.sign(d) * RAILV * b.sw * dt; end = Math.abs(d) < .15; }
    if (!end) continue; W.belts.splice(i, 1); const n = S.intake.reduce((a, q) => a + q, 0);
    for (let k = 0; k < b.n; k++) fly(COLCROP[c], b.x + (k % 2 - .5) * .28, b.y + .2, b.z + ((k >> 1) - .5) * .22, o => binSlot(Math.min(n + k, 47), o), .28 + k * .06 + (c ? .12 : 0), () => { W.inc[c]--; S.intake[c]++; W.binBump = 1; sfx('drop', { x: BIN.x, z: BIN.z, p: k }); }, c ? .1 : .7);
    burst(b.x, b.y + .1, b.z, 5, { m: 'bit', c: ['#e0a56a', '#c98a52'], s0: .8, s1: 1.4, v1: 1.8, up: 3, g: 8 }); sfx('crate', { x: b.x, z: b.z, v: .6, p: 5 });
  }
}

/* ---------- customers ---------- */
const HAIRS = ['short', 'bun', 'bob', 'pony', 'mohawk', 'puffs', 'afro', 'beanie'], HAIRC = ['#5a3b2a', '#2f2730', '#e8b04a', '#c4552d', '#8d6ad0', '#ff7fb0', '#e9e4da', '#3f7fd0'];
const SHIRTS = ['#ff7a6b', '#ffb84d', '#8fd66b', '#6bc4ff', '#b48bf2', '#ff94c2', '#5fd6bd', '#fff1a8', '#ffffff', '#ff9a5c'], PANTS = ['#4a5a8a', '#7a5a4a', '#5a5f74', '#3f8a7a', '#a14a6a', '#c9a06a'];
/* how many shoppers still need crop c: keeps an empty stand from clogging the shop */
const waitingFor = c => W.cust.reduce((n, k) => n + (k.wi < k.wants.length && k.wants.some((w, i) => i >= k.wi && w.c === c && !w.j) ? 1 : 0), 0);
function spawnCust(o = {}) {
  const cols = openCols().filter(c => o.first || o.vip || waitingFor(c) < 2 + W.cols[c].shelf.n / 4 + (c ? 0 : 3)); if (!cols.length) return null;
  const vip = o.vip || !o.first && S.st.served > 25 && Math.random() < .045, k = cols.length > 1 && Math.random() < .5 ? 2 : 1, bag = cols.slice().sort(() => Math.random() - .5);
  const wants = bag.slice(0, k).map(c => ({ c, n: (o.first ? 2 : rndi(1, val('basket'))) * (vip ? 2 : 1), got: 0 })).sort((a, b) => Math.abs(COLX[b.c]) - Math.abs(COLX[a.c]));
  if (!o.first && Math.random() < .42) {     // sauces: only what the kitchen can really deliver
    const left = c => { const q = W.cust.reduce((n, k) => n + k.wants.reduce((s, w, i) => s + (i >= k.wi && w.j && w.c === c ? w.n - w.got : 0), 0), 0), k = W.cols[c]; return k.jar ? k.jar.n + (k.cook ? 4 : 0) - q : 0; };
    const js = openCols().filter(c => left(c) > 0); if (js.length) { const c = pick(js); wants.push({ c, j: 1, n: rndi(1, Math.min(left(c), vip ? 5 : 1 + Math.ceil(val('basket') / 3))), got: 0 }); wants.sort((a, b) => Math.abs(COLX[b.c]) - Math.abs(COLX[a.c])); }
  }
  const dx = COLX[wants[0].c], side = Math.random() < .5 ? -1 : 1, x = o.x !== undefined ? o.x : clamp(dx + side * rnd(17, 22), -52, 70), z = o.z !== undefined ? o.z : rnd(-15.6, -13.6);
  const c = actor({ x, z, trolley: !o.first && wants.reduce((n, w) => n + w.n, 0) >= 4, tk: 0, hair: pick(HAIRS), hairc: pick(HAIRC), look: { shirt: vip ? '#ffcf3f' : pick(SHIRTS), pants: vip ? '#8d3f8f' : pick(PANTS), hat: vip ? 'crown' : null }, wants, wi: 0, state: 'in', spot: null, vip, sp: rnd(3.0, 3.7), t: 0, cust: 1, tall: rnd(.93, 1.05), paid: 0, born: 9, mood: 0, moodT: 9, wt: 0, pat: o.first ? 1e9 : rnd(.9, 1.3) });
  go(c, dx + rnd(-.8, .8), -13.2); W.cust.push(c); return c;
}
/* shoppers never cut through the truck yard: from one side of it to the other they take the pavement, and there they let a truck pass */
const homeX = x => openCols().reduce((b, c) => Math.abs(COLX[c] - x) < Math.abs(b - x) ? COLX[c] : b, 0);
function cgo(c, x, z) {
  const out = c.z < -12, to = z < -12, b = homeX(x); if (out && to || !out && !to && c.x > YARD.x0 === x > YARD.x0) return go(c, x, z);
  let p = [], sx = c.x, sz = c.z; if (!out) { p = findPath(sx, sz, sx = homeX(sx), sz = -13.5); } if (!to && Math.abs(sx - b) > 2.5) { p = p.concat({ x: b, z: -13.5 }); sx = b; sz = -13.5; }
  c.path = p.concat(findPath(sx, sz, x, z)); c.pi = 0;
}
const waits = c => { if (c.z > -12.5 || !c.path) return false; for (const t of W.trucks) if (t && (t.st === 'go' && !(t.wait > 0) && t.s > 0 && t.s < .75 || t.st === 'back' && t.s > 0)) { const d = t.bx - c.x; if (Math.abs(d) > 1.4 && Math.abs(d) < 3.6 && (c.path[c.pi].x - c.x) * d > 0) return true; } return false; };
/* a place at the jars or at a stand that still has goods, close by and not too crowded */
function freeSpot(c, w) {
  const col = W.cols[w.c], h = w.j ? col.jar : col.shelf, n = tabsOf(w.c); let s = null, bs = -1e9; if (w.j) s = h.spots.find(s => !s.who);
  else for (const q of h.spots) if (q.k < n && !q.who) { const v = Math.min(h.t[q.k], w.n - w.got + 2) * 1.2 - q.r * 4 - dist(c.x, c.z, q.x, q.z) * .3 + rnd(0, 4); if (v > bs) { bs = v; s = q; } }
  if (s) { s.who = c; c.spot = s; cgo(c, s.x, s.z); return true; } return false;
}
function chooseReg(c) {
  let b = null, bs = 1e9; for (const g of W.regs) { const s = g.q.length * 2.4 + dist(c.x, c.z, g.x, g.z) / 5 + (g.cashier ? 0 : 5); if (s < bs) { bs = s; b = g; } } c.reg = b; b.q.push(c); c.state = 'queue'; c.qi = -1;
}
/* ---------- mood: people are patient. Only two things make them cross: every stand with what they came for is empty, or they stand far back in a very long queue ---------- */
const CALM0 = 300, FARBACK = 4, PATIENCE = { e: 22, q: 30 };      // seconds of play without any trouble; the place in the queue that counts as far; seconds of waiting without a break
const moodOn = () => !W.title && S.st.time > CALM0 && (S.q >= CHAP0[1] || S.town > 0), inShop = c => c.state === 'seek' || c.state === 'take' || c.state === 'queue';
function kept(c) {                             // 'e': sold out everywhere, 'q': a very long queue, '': nothing is wrong
  if (c.state === 'queue') return c.qi >= FARBACK ? 'q' : ''; if (c.state !== 'seek' && c.state !== 'take') return '';
  const w = c.wants[c.wi]; return !w.j && W.cols[w.c].shelf.n <= 0 ? 'e' : '';
}
function setMood(c, m) { c.mood = m; c.moodT = 0; if (m < 2) return; c.hop = .7; if (!(W.madT > W.t)) { W.madT = W.t + 5; sfx('error', { x: c.x, z: c.z, v: .7 }); } uiEvent('mad', c.why); }
function tickMood(c, dt) {
  c.moodT += dt; const y = kept(c), lim = PATIENCE[y || c.why] * c.pat; if (y) { c.why = y; c.wt = Math.min(c.wt + dt, lim + 1); } else c.wt = Math.max(0, c.wt - dt * 3);      // as soon as things move again, the anger goes away by itself
  if (c.mood === 2) { if (!inShop(c) || c.moodT < .35) return; if (!W.hold && dist2(player.x, player.z, c.x, c.z) < 2.6) cheerUp(c); else if (c.wt < lim * .55) { setMood(c, 0); c.happy = 1.6; } return; }
  if (c.calm || !c.why) return; const m = c.wt > lim ? 2 : c.wt > lim * .6 ? 1 : 0; if (m !== c.mood) setMood(c, m);
}
function cheerUp(c) {
  priceBack(); c.mood = 0; c.calm = 1; c.happy = 2.2; c.hop = 1; S.st.calm++; player.act = 1; player.actT = .35; player.hop = .7; sfx('accept'); uiEvent('caught');
  burst(c.x, 1.6, c.z, 7, { m: 'heart', v0: .3, v1: 1.1, up0: 1.3, up: 2.6, g: .7, s0: .24, s1: .42, l0: .7, l1: 1.25, r: .3 }); prize(treat(itemVal(COLCROP[c.wants[0].c]) * 2, 4), S.st.calm % 5 ? 0 : 1, c.x, c.z, 5);
}
/* a rare exception: when several people are cross at once, the price of what they wait for falls by 5 to 20 percent. It comes back as soon as the reason is gone, when somebody is cheered up, or when the time is over */
const LOWTIME = 40, LOWREST = 300, LOWMANY = 3, grump = c => c.mood === 2 && inShop(c), lowK = crop => W.low && !W.low.ok && W.low.crop === crop ? 1 - W.low.cut / 100 : 1;
function priceFall(l) {
  const of = c => (c.wants[c.wi] || c.wants[0]).c, n = [0, 0, 0, 0, 0]; for (const c of l) n[of(c)]++; const k = n.indexOf(Math.max(...n));
  W.low = { crop: COLCROP[k], c: k, cut: rndi(5, 20), t: LOWTIME, ok: 0, fine: 0, why: l.some(c => of(c) === k && c.why === 'e') ? 'e' : 'q' }; sfx('error'); uiEvent('low');
}
function priceBack() { const l = W.low; if (!l || l.ok) return; l.ok = 1; l.t = 2.6; W.lowT = LOWREST; uiEvent('lowok'); }
function tickLow(dt) {
  const l = W.low; if (l) { l.t -= dt; l.fine = (l.why === 'q' ? W.regs.some(g => g.q.length > FARBACK) : W.cols[l.c].shelf.n <= 0) ? 0 : l.fine + dt; if (l.t <= 0 || !l.ok && (l.fine > 1.2 || !W.cust.some(grump))) { if (l.ok) W.low = null; else priceBack(); } return; }
  W.lowT = Math.max(0, W.lowT - dt); if (W.lowT > 0 || !moodOn()) return; const g = W.cust.filter(c => grump(c) && c.moodT > 4); if (g.length >= LOWMANY) priceFall(g);
}
const qPos = (g, i) => { let z = g.fz; for (let k = 1; k <= i; k++) z += .98 + (g.q[k] && g.q[k].trolley ? .72 : 0); return { x: g.fx, z }; };   // the queue runs along the wall
function tickCust(c, dt) {
  c.t += dt; if (moodOn()) tickMood(c, dt); if (c.trolley) c.tk = damp(c.tk, c.state === 'take' || c.state === 'pay' || c.ready ? 1 : 0, 9, dt); // parks the trolley at their side
  if (c.sit && c.state !== 'cafe') c.sit = Math.max(0, c.sit - dt * 6); if (waits(c)) { c.mv = 0; return; }
  const w = c.wants[c.wi];
  switch (c.state) {
    case 'cafe': {                             // sits down, eats, leaves a tip on the table
      const s = c.seat, f = s.f;
      if (!c.sat) { if (walk(c, c.sp, dt)) { c.sat = 1; c.t = 0; c.eat = rnd(7, 11); c.food = pick(c.had); c.stack.length = 0; c.mt = 1; sfx('drop', { x: c.x, z: c.z, p: 3 }); } break; }
      c.mv = 0; c.sit = damp(c.sit || 0, 1, 9, dt); face(c, f.x, f.z, dt);
      if (c.t > .7) { c.act = 4; c.actT = .15; c.mt -= dt; if (c.mt <= 0) { c.mt = rnd(.85, 1.3); sfx('munch', { x: c.x, z: c.z }); if (dist2(c.x, c.z, player.x, player.z) < 150) burst(lerp(c.x, f.x, .3), 1.05, lerp(c.z, f.z, .3), 2, { m: 'bit', c: [CROPS[c.food.replace('jar_', '')].c, '#ffe9c4'], s0: .25, s1: .4, v0: .2, v1: .8, up0: .6, up: 1.4 }); if (c.happy <= 0 && Math.random() < .2) c.happy = 1.5; } }
      if (c.t > c.eat) {
        const v = c.paid * .35, n = clamp(Math.ceil(c.units / 2) + 1, 2, 5); s.who = null; c.seat = null; c.act = 0; c.hop = 1; c.happy = 2.4; c.state = 'out'; c.step = 0; S.st.fed++; earn(v);
        for (let i = 0; i < n; i++) setTimeoutSim(i * .06, () => fly('cash', c.x, 1.1, c.z, o => pileSlot(f.pile, Math.min(f.pile.d.n, 31), o), .38, () => { f.pile.d.v += v / n; f.pile.d.n = Math.min(32, f.pile.d.n + 1); f.pile.bump = 1; }, 1));
        sfx('coin', { x: c.x, z: c.z, p: 4 }); if (Math.random() < .03) { S.gems++; floater('+1', c.x, 2.3, c.z, '#8fe3ff', 'gem'); sfx('quest', { x: c.x, z: c.z }); }
        c.stack.push({ t: 'bag', on: true, k: 1 }); go(c, COLX[c.reg.c] + rnd(-.6, .6), -10.2);
      } break;
    }
    case 'in': if (walk(c, c.sp, dt)) { sfx('door', { x: c.x, z: -12 }); go(c, COLX[c.wants[0].c], -10.4); c.state = 'enter'; } break;
    case 'enter': if (walk(c, c.sp, dt)) { c.state = 'seek'; c.t = 0; } break;
    case 'seek':
      if (!c.spot) { if (!freeSpot(c, w)) { if (!c.path && c.t > 1.2) { c.t = 0; cgo(c, COLX[w.c] + (w.j || Math.random() < .5 ? -1 : 1) * rnd(2.6, 4.6), rnd(-7.2, -6.2)); } walk(c, c.sp * .8, dt); break; } }
      if (walk(c, c.sp, dt)) { c.state = 'take'; c.t = 0; } break;
    case 'take': {
      const col = W.cols[w.c], h = w.j ? col.jar : col.shelf, k = c.spot.k, at = w.j ? h : col.tabs[k], left = w.j ? h.n : h.t[k]; c.mv = 0; face(c, at.x, clamp(c.z, at.z - .5, at.z + .5), dt);
      if (c.t > .3 && left > 0) { c.t = 0; if (w.j) { h.n--; h.bump = .6; jarSlot(w.c, h.n, V); } else offShelf(col, k); give(c, w.j ? jarOf(col.crop) : col.crop, V.x, V.y, V.z); c.act = 1; c.actT = .25; w.got++; sfx(w.j ? 'clink' : 'take', { x: c.x, z: c.z }); }
      else if (!w.j && !left && c.t > .9 && h.n > 0) {       // sold out here: over to a stand that still has some
        const o = c.spot; c.t = 0; c.spot = null; if (freeSpot(c, w) && h.t[c.spot.k] > 0) { o.who = null; c.state = 'seek'; break; } if (c.spot) c.spot.who = null; c.spot = o; o.who = c; c.path = null;
      }
      if (w.got >= w.n) { c.spot.who = null; c.spot = null; c.wi++; c.t = 0; c.hop = 1; if (c.wi < c.wants.length) { c.state = 'seek'; } else chooseReg(c); } break;
    }
    case 'queue': {
      const i = c.reg.q.indexOf(c); if (i !== c.qi) { c.qi = i; const p = qPos(c.reg, i); if (dist2(c.x, c.z, p.x, p.z) < 6) { c.path = [p]; c.pi = 0; } else cgo(c, p.x, p.z); }
      if (walk(c, c.sp, dt)) { if (i === 0) { face(c, c.reg.tx, c.reg.tz + .3, dt); c.ready = true; } else c.ang = angDamp(c.ang, Math.PI, 10, dt); } break;
    }
    case 'pay': c.mv = 0; face(c, c.reg.tx, c.reg.tz + .3, dt); break;
    case 'out': if (walk(c, c.sp * 1.08, dt)) { if (c.step === 0) { c.step = 1; const x = COLX[c.reg.c] + rnd(-.7, .7); go(c, x, -13.6); } else if (c.step === 1) { c.step = 2; go(c, clamp(c.x + (Math.random() < .5 ? -1 : 1) * rnd(17, 24), -52.5, 70.5), rnd(-15.6, -13.8)); } else c.dead = true; } break;
  }
}
function staffed(g) {
  if (g.cashier && dist2(g.cashier.x, g.cashier.z, g.cx, g.cz) < .2) return g.cashier;
  return !W.hold && dist2(player.x, player.z, g.cx, g.cz) < 2.2 && (player.x - g.x) * g.sd > 0 ? player : null;
}
function tickReg(g, dt) {
  g.born += dt; g.blink = Math.max(0, g.blink - dt * 5); const c = g.q[0]; if (!c || !c.ready) return; const who = staffed(g); if (!who) return;
  g.t -= dt; if (g.t > 0) return; const sp = who === player ? 4.2 : 2.1 * val('kspeed') * (W.boost > 0 ? 1.6 : 1); c.state = 'pay';
  const it = c.stack.filter(s => s.on).pop();
  if (it) {
    const crop = it.t, jar = isJar(crop); takeOff(c, crop, V); g.t = 1 / sp; g.blink = 1; who.act = 2; who.actT = .22; c.paid += itemVal(crop) * (c.vip ? 4 : 1) * lowK(crop) * (W.hype > 0 ? 1.5 : 1); c.units = (c.units || 0) + (jar ? 2 : 1); if (jar) S.st.jars++; else S.st.sold[COLCROP.indexOf(crop)]++; c.scan = (c.scan || 0) + 1; (c.had = c.had || []).push(crop);
    fly(crop, V.x, V.y, V.z, o => { o.x = g.tx; o.y = 1.0; o.z = g.tz; return o; }, .22, null, .5); sfx('beep', { x: g.x, z: g.z, p: c.scan });
  } else if (!c.stack.length) {
    g.q.shift(); g.t = .3; const v = c.paid, n = clamp(c.units * 2, 2, 14); earn(v); S.st.served++; if (c.tour) tourPaid(c);
    for (let i = 0; i < n; i++) setTimeoutSim(i * .035, () => fly('cash', c.x, 1.1, c.z, o => pileSlot(g.pile, Math.min(g.pile.d.n, 239), o), .42, () => { g.pile.d.v += v / n; g.pile.d.n = Math.min(240, g.pile.d.n + 1); g.pile.bump = 1; }, 1.4));
    sfx(c.vip ? 'vip' : 'kaching', { x: g.x, z: g.z }); give(c, 'bag', g.tx, 1, g.tz); c.state = 'out'; c.step = 0; c.hop = 1; c.happy = 2.4; c.ready = false; go(c, g.fx - g.sd * .8, g.fz - 1.9);
    const cf = W.cols[g.c].cafe, seat = cf && !c.trolley && !c.vip && c.mood < 2 && cf.born > 1 && cf.seats.find(s => !s.who); if (seat) { seat.who = c; c.seat = seat; c.sat = 0; c.state = 'cafe'; go(c, seat.x, seat.z); }
    if (c.vip) { confetti(c.x, c.z, 26); }
  }
}
/* a bus full of tourists: serve them all before anybody gets cross and there is an extra reward */
function tourPaid(c) { const q = c.tour; q.out++; if (c.mood === 2) q.bad++; if (!q.done || q.out < q.all || q.all < 3 || q.bad) return; uiEvent('busok'); sfx('vip'); prize(treat(itemVal(COLCROP[0]) * 12, 25), 2, player.x, player.z); confetti(player.x, player.z, 30); }
const timers = []; function setTimeoutSim(t, f) { timers.push({ t, f }); }
function tickSpawn(dt) {
  W.spawnT -= dt; if (W.spawnT > 0) return; const cols = openCols(), cap = 4 + cols.reduce((n, c) => n + 6 + tabsOf(c) * 1.2, 0) + W.regs.length * 2,      // more stands, more people in the shop
    qn = W.regs.reduce((n, g) => n + g.q.length, 0);
  let dec = 0; for (const c of cols) for (let i = 0; i < 3; i++) if (has(`d${c}_${i}`)) dec++;
  let st = 0; for (const c of cols) st += tabsOf(c) - 1; const rate = val('ads') * (1 + .1 * dec + .13 * st) * (1 + .55 * (cols.length - 1)) * (W.boost > 0 ? 1.4 : 1);
  if (!S.st.loaded && !W.cust.length && S.st.picked < 1) { W.spawnT = .5; return; }
  if (S.st.served < 1) { if (!W.cust.length) spawnCust({ first: 1 }); W.spawnT = 1; return; }
  let away = 0; for (const c of W.cust) if (c.state === 'cafe' || c.state === 'out') away++;
  if (W.cust.length - away < cap && qn < W.regs.length * 6) spawnCust(); W.spawnT = rnd(.75, 1.25) * (has('k0_0') ? 2.05 : 3.8) / rate;
}

/* ---------- staff ---------- */
function staffK(a) { let k = a.c !== undefined && tired(a.c) ? .5 : 1; if (a.c !== undefined && has('m' + a.c)) k *= 1.2; if (W.boost > 0) k *= 1.8; return k; }
/* a picker walks to a fruit, tugs it off, fills the hands and empties them into the crate at the end of the bed */
function tickPicker(a, dt) {
  const r = a.row, col = W.cols[a.c], bn = r.bin, k = val('wspeed') * staffK(a), sp = 1.45 * Math.pow(k, .6), lane = r.z + 1.0; a.slow = tired(a.c); a.t -= dt; a.sp = sp;
  const carry = () => { a.state = 'carry'; a.path = [{ x: bn.x + r.side * .1, z: lane }]; a.pi = 0; a.tgt = null; a.wt = 0; };
  switch (a.state) {
    case 'idle': a.state = 'pick'; break;
    case 'pick': {
      if (a.stack.length >= val('wcap')) { carry(); break; }
      if (!a.tgt || a.tgt.g < 1 || a.tgt.res) { a.tgt = null; let b = null, bd = 1e9; for (const f of r.slots) if (f.g >= 1 && !f.res) { const d = Math.abs(f.x - a.x); if (d < bd) { bd = d; b = f; } } a.tgt = b; if (b) { a.path = [{ x: b.x, z: lane }]; a.pi = 0; } }
      if (!a.tgt) {                            // nothing ripe: empty the hands, then look after the plants
        a.mv = 0; a.wt = (a.wt || 0) + dt; face(a, a.x, r.z, dt); if (a.wt < .7) break; if (a.stack.length) { carry(); break; }
        let w = null, lo = .8; for (const f of r.slots) if (f.g < lo) { lo = f.g; w = f; } if (w) { a.tgt = w; a.state = 'water'; a.pt = 0; a.path = [{ x: w.x, z: lane }]; a.pi = 0; } break;
      } a.wt = 0;
      if (walk(a, sp, dt)) { a.state = 'pull'; a.pt = 0; a.tug = 0; } break;
    }
    case 'water': {
      if (!walk(a, sp, dt)) break; a.mv = 0; face(a, a.tgt.x, r.z, dt); a.act = 7; a.actT = .15; a.pt += dt; const f = a.tgt; f.g = Math.min(1, f.g + dt * .05); f.ru.v += Math.sin(a.idle * 9) * 6 * dt;
      if (dist2(a.x, a.z, player.x, player.z) < 90) { if (Math.random() < dt * 26) burst(lerp(a.x, f.x, .55) + rnd(-.12, .12), 1.0, lerp(a.z, r.z, .6), 1, { m: 'bub', c: ['#8fdcff', '#c9f1ff'], v1: .35, up0: .1, up: .5, g: 7, s0: .3, s1: .6, l0: .35, l1: .5 }); if (!a.said) { a.said = 1; sfx('water', { x: a.x, z: a.z, v: .5 }); } }
      if (a.pt > 1.7) { a.said = 0; a.tgt = null; a.wt = .5; a.state = 'pick'; } break;
    }
    case 'snack': a.mv = 0; a.ang = angDamp(a.ang, .3 * r.side, 7, dt); a.act = 4; a.actT = .15; a.pt += dt; a.mt = (a.mt || 0) - dt;   // the crate is full: a tomato break
      if (a.mt <= 0) { a.mt = .62; sfx('munch', { x: a.x, z: a.z, v: .5 }); if (dist2(a.x, a.z, player.x, player.z) < 90) burst(a.x + Math.sin(a.ang) * .35, 1.15, a.z + Math.cos(a.ang) * .35, 2, { m: 'bit', c: [CROPS[col.crop].c, '#ffe9c4'], s0: .25, s1: .4, v1: .8, up: 1.3 }); }
      if (a.pt > 2.4) { a.happy = 1.4; a.jam = 1; a.state = 'drop'; } break;
    case 'pull': {                             // three tugs, then it pops off
      a.mv = 0; face(a, a.tgt.x, r.z, dt); if (a.tgt.g < 1 || a.tgt.res) { a.tgt = null; a.state = 'pick'; break; } a.act = 6; a.actT = .15; a.pt += dt * Math.pow(k, .62) / 1.5; const n = Math.floor(a.pt * 3.2);
      if (n !== a.tug) { a.tug = n; a.tgt.ru.v += (n & 1 ? 1 : -1) * 2.6; a.sq.v += .5; if (dist2(a.x, a.z, player.x, player.z) < 60) { sfx('rustle', { x: a.x, z: a.z, v: .5 }); burst(a.tgt.x, a.tgt.y + .2, a.tgt.z, 1, { c: ['#6fd34f', '#4fb53c'], s0: .3, s1: .5, m: 'bit', v1: 1, up: 1.4 }); } }
      if (a.pt >= 1) { pickFruit(a, a.tgt, col.crop); a.tgt = null; a.act = 1; a.actT = .25; a.state = 'pick'; sfx('pick', { x: a.x, z: a.z, v: .35, p: a.stack.length }); } break;
    }
    case 'carry': if (walk(a, sp, dt)) { a.state = 'drop'; a.t = .1; } break;
    case 'drop': a.mv = 0; face(a, bn.x, r.z, dt); if (!a.stack.length) { a.state = 'pick'; a.jam = 0; break; } if (binFree(bn) <= 0) { a.jam = (a.jam || 0) + dt; if (a.jam > 7 && a.stack.every(s => s.on)) { a.stack.pop(); a.state = 'snack'; a.pt = 0; } break; } a.jam = 0; if (a.t <= 0 && takeOff(a, col.crop, V)) { toBin(r, V.x, V.y, V.z); a.t = .16; a.act = 1; a.actT = .15; } break;
  }
}
function tickCashier(a, dt) { const g = a.reg; a.mv = 0; if (g.q[0] && g.q[0].ready) face(a, g.fx, g.fz, dt); else a.ang = angDamp(a.ang, -g.sd * Math.PI / 2 + Math.sin(a.idle * .7) * .5, 4, dt); }
function tickForeman(a, dt) {
  a.t -= dt; const col = W.cols[a.c];
  if (a.state === 'walk') { if (walk(a, 2.2, dt)) { a.state = 'shout'; a.t = 2.2; a.said = false; a.dirv = Math.random() < .5 ? -1 : 1; } }
  else { a.mv = 0; if (a.state === 'shout') { face(a, a.x + a.dirv * 5, a.z, dt); if (!a.said && a.t < 1.7) { a.said = true; a.act = 3; a.actT = 1.1; sfx('whistle', { x: a.x, z: a.z }); for (const r of col.rows) if (r && r.worker && Math.abs(r.z - a.z) < 4) r.worker.hop = 1; } } if (a.t <= 0) { a.state = 'walk'; go(a, col.x + (Math.random() < .5 ? -1 : 1) * 1.9, rnd(Z.gh0 + 1.6, ghEnd(colSeg(a.c)) - 1.2)); } }
}
function bestCrop(minN) { // crop for packing: ordered first, then most stocked
  let b = -1, bs = 0; for (const c of openCols()) if (S.intake[c] >= minN && S.boxes[c] + (W.boxInc[c] || 0) < BOX_CAP) { const s = S.intake[c] + (needBoxes(c) > S.boxes[c] ? 500 : 0) + (S.offers.some(o => o && o.c === c) ? 40 : 0) + (4 - S.boxes[c] / 8); if (s > bs) { bs = s; b = c; } } return b;
}
W.boxInc = [0, 0, 0, 0, 0];
function finishBox(t) { const c = t.crop; t.n = 0; t.prog = 0; t.crop = -1; S.st.packed++; W.boxInc[c]++; return c; }
function tickPacker(a, dt) {
  const t = a.table, sp = 3.2 * (W.boost > 0 ? 1.6 : 1); a.t -= dt;
  switch (a.state) {
    case 'idle': a.mv = 0; if (a.t <= 0) { a.t = .4; if (t.n && !t.inc) { S.intake[t.crop] += t.n; t.n = 0; t.prog = 0; t.crop = -1; } const c = bestCrop(PER_BOX);   // a box the farmer has begun goes back into the bin first
       if (c >= 0 && !t.n && !t.inc) { a.cr = c; S.intake[c] -= PER_BOX; a.left = PER_BOX; a.state = 'fetch'; go(a, BIN.x + 1.85, BIN.z + rnd(-.7, .8)); } else if (dist2(a.x, a.z, t.x, t.z + 1.15) > .3) { go(a, t.x, t.z + 1.15); a.state = 'home'; } } break;
    case 'home': if (walk(a, sp, dt)) a.state = 'idle'; break;
    case 'fetch': if (walk(a, sp, dt)) { face(a, BIN.x, a.z, dt); if (a.t <= 0) { if (a.left > 0) { a.left--; give(a, COLCROP[a.cr], BIN.x + rnd(-.3, .9), .8, BIN.z + rnd(-.5, .5)); a.t = .12; sfx('pick', { x: a.x, z: a.z, v: .4, p: 4 - a.left }); } else if (a.stack.every(s => s.on)) { a.state = 'bring'; go(a, t.x, t.z + 1.15); } } } break;
    case 'bring': if (walk(a, sp, dt)) { face(a, t.x, t.z, dt); if (a.t <= 0) { if (takeOff(a, COLCROP[a.cr], V)) { t.crop = a.cr; t.inc++; const i = t.n + t.inc - 1; fly(COLCROP[a.cr], V.x, V.y, V.z, o => { o.x = t.x + (i % 2 - .5) * .34; o.y = .86; o.z = t.z + ((i >> 1) - .5) * .3; return o; }, .24, () => { t.inc--; t.n++; t.bump = 1; }, .5); a.t = .1; } else if (!a.stack.length && !t.inc) a.state = 'pack'; } } break;
    case 'pack': a.mv = 0; face(a, t.x, t.z, dt); a.act = 2; a.actT = .2; t.help = !W.hold && Math.abs(player.x - t.x) < 2.1 && Math.abs(player.z - t.z) < 2.1; if (t.help) { player.act = 2; player.actT = .2; }   // two pairs of hands pack three times as fast
      t.prog += dt / 2.2 * val('pspeed') * (W.boost > 0 ? 1.6 : 1) * (t.help ? 3 : 1); t.tape = (t.tape || 0) - dt; if (t.tape <= 0) { t.tape = .55; sfx('tape', { x: t.x, z: t.z }); }
      if (t.prog >= 1) { a.bc = finishBox(t); give(a, 'box' + a.bc, t.x, .9, t.z); a.state = 'store'; go(a, palX(a.bc) + rnd(-.3, .3), Z.pal + 1.05); burst(t.x, 1, t.z, 5, { s0: .4, s1: .8 }); sfx('boxed', { x: t.x, z: t.z }); } break;
    case 'store': if (walk(a, sp, dt)) { const k = a.bc; if (takeOff(a, 'box' + k, V)) { fly('box' + k, V.x, V.y, V.z, o => boxSlot(k, Math.min(S.boxes[k], BOX_CAP + 4), o), .28, () => { W.boxInc[k]--; S.boxes[k]++; sfx('thud', { x: palX(k), z: Z.pal }); }, .5); } if (!a.stack.length) { a.state = 'idle'; a.t = 0; } } break;
  }
}
/* player working at a free table */
function tickTable(t, dt) {
  t.born += dt; t.bump = Math.max(0, t.bump - dt * 5); if (t.packer) return;
  const at = !W.hold && Math.abs(player.x - t.x) < 1.5 && player.z > t.z && player.z < t.z + 2.1; t.tm = (t.tm || 0) - dt; if (!at) return;
  if (t.n + t.inc < PER_BOX && t.tm <= 0) {
    if (!t.n && !t.inc) t.crop = bestCrop(PER_BOX); if (t.crop < 0 || !S.intake[t.crop]) return;
    S.intake[t.crop]--; const i = t.n + t.inc++; t.tm = .13; fly(COLCROP[t.crop], BIN.x + rnd(-.8, .8), .8, BIN.z, o => { o.x = t.x + (i % 2 - .5) * .34; o.y = .86; o.z = t.z + ((i >> 1) - .5) * .3; return o; }, .42, () => { t.inc--; t.n++; t.bump = 1; sfx('drop', { p: t.n }); }, 1.8);
  } else if (t.n >= PER_BOX) {
    t.prog += dt / 1.3; player.act = 2; player.actT = .2; t.tape = (t.tape || 0) - dt; if (t.tape <= 0) { t.tape = .45; sfx('tape'); }
    if (t.prog >= 1) { const c = finishBox(t); sfx('boxed'); burst(t.x, 1, t.z, 6, { s0: .4, s1: .8 }); fly('box' + c, t.x, .9, t.z, o => boxSlot(c, Math.min(S.boxes[c], BOX_CAP + 4), o), .6, () => { W.boxInc[c]--; S.boxes[c]++; sfx('thud'); }, 2); }
  }
}
function tickLoader(a, dt) {
  if (a.no === undefined) a.no = W.staff.filter(s => s.role === 'loader').indexOf(a);
  const sp = (3.1 + a.no * .16) * (W.boost > 0 ? 1.6 : 1); a.t -= dt;
  const want = c => { let n = needBoxes(c); for (const s of W.staff) if (s !== a && s.role === 'loader' && s.bc === c) n -= s.plan || 0; return n; };
  switch (a.state) {
    case 'idle': // waits at a place of their own, not on top of a colleague
      if (a.path) walk(a, sp * .8, dt); else a.mv = 0; if (a.t > 0) break; a.t = .35 + a.no * .06; if (!a.path && dist2(a.x, a.z, 15.9 + a.no * 1.15, -3.1) > 1) go(a, 15.9 + a.no * 1.15, -3.1);
      for (const c of openCols()) { const n = Math.min(want(c), S.boxes[c], val('lcap')); if (n > 0) { a.bc = c; a.plan = n; a.state = 'get'; go(a, palX(c) + rnd(-.4, .4), Z.pal - 1.05); break; } } break;
    case 'get': if (walk(a, sp, dt)) { const c = a.bc; face(a, a.x, Z.pal, dt); if (a.t <= 0) { if (a.stack.length < a.plan && S.boxes[c] > 0) { S.boxes[c]--; boxSlot(c, S.boxes[c], V); give(a, 'box' + c, V.x, V.y, V.z); a.t = .16; } else if (!a.stack.length) { a.plan = 0; a.bc = -1; a.state = 'idle'; } else if (a.stack.every(s => s.on)) { const t = W.trucks.find(t => t && t.st === 'load' && t.job.c === c && t.got + t.inc < t.job.n); a.tr = t; a.state = t ? 'put' : 'back'; if (t) go(a, t.bx + rnd(-.5, .5), Z.dock - .4); else go(a, palX(c), Z.pal - 1.05); } } } break;
    case 'put': if (walk(a, sp, dt)) { const t = a.tr; face(a, t.bx, Z.truck, dt); if (a.t <= 0) { const ok = t.st === 'load' && t.job.c === a.bc && t.got + t.inc < t.job.n; if (a.stack.length && !ok) { a.state = 'back'; go(a, palX(a.bc), Z.pal - 1.05); break; } if (a.stack.length) { if (takeOff(a, 'box' + a.bc, V)) toTruck(t, 'box' + a.bc, V.x, V.y, V.z); a.t = .16; } else { a.plan = 0; a.bc = -1; a.state = 'idle'; } } } break;
    case 'back': if (walk(a, sp, dt)) { const c = a.bc; if (a.t <= 0) { if (takeOff(a, 'box' + c, V)) { fly('box' + c, V.x, V.y, V.z, o => boxSlot(c, Math.min(S.boxes[c], BOX_CAP + 4), o), .28, () => S.boxes[c]++, .5); a.t = .15; } else if (!a.stack.length) { a.plan = 0; a.bc = -1; a.state = 'idle'; } } } break;
  }
}
function tickLogist(a, dt) { a.t -= dt; if (a.state === 'walk') { if (walk(a, 2, dt)) { a.state = 'idle'; a.t = rnd(1.5, 4); } } else { a.mv = 0; if (a.t <= 0) { a.state = 'walk'; go(a, rnd(15, 25), rnd(-4.2, -2.7)); } } }

/* ---------- contracts + trucks ---------- */
/* every delivery makes a client trust you more: up to five hearts, each one pays 10% extra */
const HEARTS = [1, 3, 6, 10, 16], hearts = s => { let n = 0; while (n < 5 && (S.rep[s] || 0) >= HEARTS[n]) n++; return n; };
const rushOn = () => S.offers.some(o => o && o.u) || W.trucks.some(t => t && t.job && t.job.u > 0);
function makeOffer(slot) {
  const cs = openCols().filter(linked); if (!cs.length) return null; const used = S.offers.filter((o, i) => o && i !== slot).map(o => o.c);
  if (!S.st.deals && slot) return null; const u = S.st.shipped > 1 && has('p0') && slot === 2 && !rushOn() && (curQuest()[0] === 'rush' || Math.random() < .5);
  let c = pick(cs); if (used.includes(c) && Math.random() < .6) c = pick(cs); if (u) c = cs.slice().sort((a, b) => S.boxes[b] * PER_BOX + S.intake[b] - S.boxes[a] * PER_BOX - S.intake[a])[0]; const tier = Math.min(16, 2 + Math.floor(S.st.shipped / 3)), n = slot === 0 ? rndi(2, Math.max(2, Math.ceil(tier / 2))) : rndi(Math.max(2, Math.ceil(tier * .5)), Math.max(3, tier + slot)), first = S.st.deals === 0;
  const boxes = first ? 2 : u ? clamp(Math.ceil(tier * .6), 3, 12) : clamp(n, 2, 18), shops = STORES.map((_, i) => i).filter(i => !S.offers.some((o, k) => o && k !== slot && o.s === i));
  return { c, n: boxes, k: first ? 5 : rnd(3, 3.6) * (1 + boxes * .018), s: pick(shops), t: rnd(70, 130), u: u ? 45 + boxes * 9 : 0 };
}
const offerPay = o => nice(o.n * PER_BOX * val('price' + o.c) * o.k * val('deal') * (1 + .1 * hearts(o.s)));
function acceptOffer(i) {
  const o = S.offers[i], t = W.trucks.find(t => t && t.st === 'idle'); if (!o || !t) return false;
  t.job = { c: o.c, n: o.n, pay: offerPay(o), s: o.s, u: o.u || 0, U: o.u || 0 }; t.got = 0; t.inc = 0; t.st = 'load'; S.st.deals++; S.offers[i] = null; W.offerT = 4; sfx('accept'); burst(t.x, 2, t.z - 1.6, 8, {}); t.jig.v = 2; save(); return true;
}
function toTruck(t, k, x, y, z) { const i = t.got + t.inc; t.inc++; fly(k, x, y, z, o => { bedSlot(i, o); o.x = t.x - o.x; o.z = t.z - o.z; return o; }, .34, () => { t.inc--; t.got++; t.jig.v += 1.4; sfx('thud', { x: t.x, z: t.z }); }, 1); }
function bez(p0, p1, p2, s, o) { const u = 1 - s; o.x = u * u * p0[0] + 2 * u * s * p1[0] + s * s * p2[0]; o.z = u * u * p0[1] + 2 * u * s * p1[1] + s * s * p2[1]; o.dx = 2 * u * (p1[0] - p0[0]) + 2 * s * (p2[0] - p1[0]); o.dz = 2 * u * (p1[1] - p0[1]) + 2 * s * (p2[1] - p1[1]); return o; }
/* the near lane belongs to cars, the bus and the trucks: everybody keeps a distance to the one in front */
function laneGap(x, half, me) {
  let g = 99; for (const c of W.cars) if (c !== me && c.d > 0 && c.x > x) g = Math.min(g, c.x - x - half - (c.m === 'bus' ? 2.9 : 1.9));
  for (const t of W.guest ? [W.guest] : W.trucks) if (t && t !== me && (t.st === 'go' || t.st === 'back') && t.z < -13 && t.x > x) g = Math.min(g, t.x - x - half - 2.9); return g;
}
const keepOff = g => Math.max(0, (g - 1.2) * 1.9), laneBusy = (x, me) => W.cars.some(c => c.d > 0 && c.x > x - 12 && c.x < x + 6) || W.trucks.some(t => t && t !== me && (t.st === 'go' || t.st === 'back') && t.z < -13 && t.x > x - 12 && t.x < x + 10);
function tickTruck(t, dt) {
  t.born += dt; spring(t.jig, 0, 170, 8, dt); const RZ = Z.lane, ox = t.x, oz = t.z, bx = t.bx;
  if (t.st === 'load') {
    const j = t.job; if (j.u > 0) { const b = Math.ceil(j.u); j.u -= dt; if (j.u <= 10 && Math.ceil(j.u) !== b) { t.jig.v += .8; sfx('tip', { x: t.x, z: t.z, v: 1.2 }); } if (j.u <= 0) { j.u = 0; uiEvent('late'); } }      // an urgent order pays double while its clock runs
    if (t.got >= j.n && !t.inc) {
      t.st = 'go'; t.s = 0; t.v = 0; t.wait = .7; sfx('honk', { x: t.x, z: t.z }); S.st.shipped++; const h = hearts(j.s);
      if (j.u > 0) { j.pay *= 2; S.st.rush++; confetti(t.x, Z.dock, 60); sfx('vip'); uiEvent('intime'); } earn(j.pay); S.rep[j.s] = (S.rep[j.s] || 0) + 1; if (hearts(j.s) > h) { S.gems += 3; setTimeoutSim(j.u > 0 ? 2.6 : .6, () => uiEvent('heart', j.s)); }
    }
  }
  else if (t.st === 'go') {
    if (t.wait > 0) { t.wait -= dt; t.jig.v += rnd(-1, 1) * .6; return; } if (!t.s && laneBusy(bx, t)) return; t.v = Math.min(13, t.v + 6 * dt, t.s < 1 ? 13 : keepOff(laneGap(t.x, 2.9, t))); t.s += t.v * dt / 15;
    if (t.s < 1) { bez([bx, Z.truck], [bx, RZ], [bx + 7, RZ], t.s, V); t.x = V.x; t.z = V.z; t.ang = Math.atan2(V.dx, V.dz); } else { t.ang = Math.PI / 2; t.x += t.v * dt; t.z = RZ; if (t.x > 86) { t.st = 'away'; t.away = S.st.shipped < 2 ? 2 : (8 + t.job.n * .5) / val('tspeed'); } }
    if (Math.random() < dt * 14) burst(t.x - Math.sin(t.ang) * 2.8, .5, t.z - Math.cos(t.ang) * 2.8, 1, { v1: .8, g: -1, up: 1, s0: .6, s1: 1.2, c: '#e9e6e0' });
  } else if (t.st === 'away') { t.away -= dt * (W.boost > 0 ? 1.6 : 1); if (t.away <= 0) { t.st = 'back'; t.x = -62; t.z = RZ; t.ang = Math.PI / 2; t.v = 12; t.s = 0; t.full = true; } }
  else if (t.st === 'back') {
    if (t.s === 0) { const d = bx + 7 - t.x; t.v = Math.min(12, Math.sqrt(2 * 7 * Math.max(0, d)) + .5, keepOff(laneGap(t.x, 2.9, t))); t.x += t.v * dt; if (d < .1) { t.s = .0001; t.v = 0; t.bp = 0; } }
    else { t.v = Math.min(5, t.v + 4 * dt); t.s = Math.min(1, t.s + Math.min(t.v, .6 + (1 - t.s) * 14) * dt / 15); t.bp -= dt; if (t.bp <= 0) { t.bp = .55; sfx('reverse', { x: t.x, z: t.z }); }
      bez([bx + 7, RZ], [bx, RZ], [bx, Z.truck], t.s, V); t.x = V.x; t.z = V.z; t.ang = Math.atan2(-V.dx, -V.dz);
      if (t.s >= 1) { t.x = bx; t.z = Z.truck; t.ang = Math.PI; t.st = 'idle'; if (!t.job) { sfx('honk', { x: t.x, z: t.z }); t.jig.v = 2; return; } const j = t.job, n = clamp(j.n * 4, 10, 60); t.job = null; t.got = 0; sfx('kaching', { x: t.x, z: t.z }); for (let i = 0; i < n; i++) setTimeoutSim(i * .03, () => fly('cash', bx, 1.8, Z.truck + 1.2, o => pileSlot(dockPile, Math.min(S.pile.dock.n, 239), o), .55, () => { S.pile.dock.v += j.pay / n; S.pile.dock.n = Math.min(240, S.pile.dock.n + 1); dockPile.bump = 1; }, 2.4)); } }
  }
  t.roll += Math.hypot(t.x - ox, t.z - oz) / .44 * (t.st === 'back' && t.s > 0 ? -1 : 1);
}
function tickSort(dt) {
  if (!has('sort')) return; W.sortBorn += dt; for (const c in W.beltBorn) W.beltBorn[c] += dt; W.binBump = Math.max(0, (W.binBump || 0) - dt * 5);
  for (let i = 0; i < 3; i++) { const o = S.offers[i]; if (o) { o.t -= dt; if (o.t <= 0 && S.st.deals > 0) S.offers[i] = null; } }
  W.offerT -= dt; if (W.offerT <= 0) { W.offerT = 3; for (let i = 0; i < 3; i++) if (!S.offers[i]) { const o = makeOffer(i); if (!o) continue; S.offers[i] = o; uiEvent('offers'); break; } if (curQuest()[0] === 'rush' && !rushOn() && S.offers[2]) S.offers[2] = null; }
  /* the dispatcher; while the task asks for urgent orders, boxes and a truck are kept for them */
  if (has('lm')) { W.lmT = (W.lmT || 0) - dt; if (W.lmT <= 0) { W.lmT = 1.5; const free = W.trucks.filter(t => t && t.st === 'idle').length, hot = curQuest()[0] === 'rush' && S.offers.find(o => o && o.u); if (free) { let b = -1, bs = -1; S.offers.forEach((o, i) => { if (!o || hot && !o.u && (free < 2 || o.c === hot.c)) return; const r = Math.min(1, (S.boxes[o.c] - needBoxes(o.c) + S.intake[o.c] / 4) / o.n), s = o.u ? r < (hot ? .5 : 1) ? -1 : 20 : r * 10 + offerPay(o) / 1e9; if (s > bs) { bs = s; b = i; } }); if (b >= 0 && bs > 2) { if (W.logist) { W.logist.act = 3; W.logist.actT = .8; } acceptOffer(b); } } } }
  for (const t of W.tables) if (t) tickTable(t, dt); for (const t of W.trucks) if (t) tickTruck(t, dt); tickBelts(dt);
}

/* ---------- build pads ---------- */
function tickPads(dt) {
  for (const p of W.pads) {
    p.born += dt; p.bump = Math.max(0, p.bump - dt * 4); if (p.born < .3) continue; const b = p.b, q = b.pos(), w = (b.w || 1.75) / 2 + .15, d = (b.d || 1.75) / 2 + .15;
    const on = Math.abs(player.x - q.x) < w && Math.abs(player.z - q.z) < d; p.on = on;
    if (!on || W.hold) { p.stand = 0; p.pay = 0; continue; } if (player.still < .1) continue; p.stand += dt; if (p.stand < .12) continue;
    const paid = S.paid[b.id] || 0, left = b.cost - paid; p.pay += dt; const rate = b.cost / 1.25 * (.5 + p.pay * 1.6), amt = Math.min(left, S.cash, rate * dt);
    if (amt > 0 && S.cash >= .5) { S.cash -= amt; S.paid[b.id] = paid + amt; p.bump = Math.min(1, p.bump + .12); uiEvent('cash'); p.tick -= dt; if (p.tick <= 0) { p.tick = .05; p.n = (p.n || 0) + 1; fly('cash', player.x, 1.1, player.z, o => { o.x = q.x + rnd(-.3, .3); o.y = 0; o.z = q.z + rnd(-.3, .3); return o; }, .3, null, 1); sfx('pay', { p: p.n }); } }
    else if (!p.warn || p.warn < W.t) { p.warn = W.t + 1.5; uiEvent('poor'); sfx('error'); }
    if (S.paid[b.id] >= b.cost - .5) { build(b.id); break; }
  }
  W.pads = W.pads.filter(p => !has(p.b.id));
}
function build(id) {
  const b = BY[id], q = b.pos(); S.built[id] = 1; delete S.paid[id]; applyBuild(id, false); rebuildSolids();
  for (const a of [player]) collide(a, .35); for (const a of W.cust.concat(W.staff)) if (a.path && a.path.length) { const e = a.path[a.path.length - 1]; (a.cust ? cgo : go)(a, e.x, e.z); }
  const big = b.big || b.kind === 'expand'; confetti(q.x, q.z, big ? 80 : 36); burst(q.x, .2, q.z, big ? 22 : 12, { s0: 1, s1: 2.2, v0: 1.5, v1: 4, up: 2, g: 1, drag: 4 }); W.shake = big ? .22 : .1;
  if (id === 'town') setTimeoutSim(1.7, () => uiEvent('town')); sfx(big ? 'fanfare' : ['worker', 'cashier', 'packer', 'loader', 'manager', 'logist', 'cook', 'stocker'].includes(b.kind) ? 'hire' : 'build'); uiEvent('build', b);
  player.hop = 1; setTimeoutSim(big ? 1.4 : .5, () => { refreshPads(false); }); setTimeoutSim(.1, save);
}

/* ---------- the puppy: follows the player and fetches far-away cash ---------- */
const dogCost = () => curQuest()[0] === 'dog' && !S.dog ? 0 : DOGCOST[S.dog];
function buyDog() {
  if (S.dog >= DOGCOST.length || S.gems < dogCost()) return false; S.gems -= dogCost(); S.dog++; sfx('gift'); setTimeoutSim(.5, () => sfx('bark')); confetti(player.x, player.z, 50); if (W.dog) W.dog.hop = 1; save(); return true;
}
function buyBee() { if (S.gems < BEECOST) return false; S.gems -= BEECOST; W.boost = Math.max(0, W.boost) + BEETIME; sfx('bee'); confetti(player.x, player.z, 30); uiEvent('boost'); save(); return true; }
function tickDog(dt) {
  if (!S.dog) return; let d = W.dog;
  if (!d) d = W.dog = { x: player.x - 1, z: player.z + .7, px: 0, pz: 0, ang: 0, phase: 0, spd: 0, mv: 0, st: 'follow', money: 0, n: 0, t: 1.5, re: 0, hop: 1, born: 0, sit: 0, still: 0, path: null, pi: 0 };
  const top = (4.8 + S.dog * .55) * (W.boost > 0 ? 1.4 : 1); let dp = dist(d.x, d.z, player.x, player.z); d.t -= dt; d.re -= dt; d.born += dt; d.hop = Math.max(0, d.hop - dt * 2.4);
  if (dp > 60) { d.x = player.x - 1; d.z = player.z + .7; d.path = null; dp = 1.2; }
  if (d.st === 'follow') {
    if (dp > 2 && d.re <= 0) { d.re = .22; go(d, player.x - Math.sin(player.ang) * 1.1 + Math.cos(player.ang) * .5, player.z - Math.cos(player.ang) * 1.1 - Math.sin(player.ang) * .5); }
    if (d.path) { walk(d, clamp(dp * 2.4, 1.6, Math.max(top, val('speed') * 1.05)), dt); if (dp < 1.05) d.path = null; } else { d.mv = 0; if (dp < 2.4) face(d, player.x, player.z, dt * .4); }
    const rc = racLoose(); if (rc && rc.state !== 'in' && dist2(d.x, d.z, rc.x, rc.z) < 260) { d.st = 'chase'; d.re = 0; d.hop = 1; sfx('bark', { x: d.x, z: d.z }); }
    else if (d.t <= 0) { d.t = .7; let b = null, bv = 0; for (const p of allPiles()) if (p.d.n >= 10 && p.d.v > bv && dist2(player.x, player.z, p.x, p.z) > 14) { b = p; bv = p.d.v; } if (b) { d.st = 'fetch'; d.pl = b; go(d, b.x, b.z + 1); } }
  } else if (d.st === 'fetch') {
    if (d.pl.d.n < 1) { d.st = 'follow'; d.t = 1; } else if (walk(d, top, dt)) {
      const p = d.pl.d, k = Math.min(p.n, 8 + S.dog * 10), v = k >= p.n ? p.v : p.v * k / p.n; p.n -= k; p.v = Math.max(0, p.v - v); d.money = v; d.n = k; d.hop = 1; d.st = 'bring'; d.re = 0; sfx('bark', { x: d.x, z: d.z });
      for (let i = 0; i < 5; i++) fly('cash', d.pl.x + rnd(-.4, .4), .6, d.pl.z, o => { o.x = d.x; o.y = .75; o.z = d.z; return o; }, .25 + i * .04, null, .8);
    }
  } else if (d.st === 'chase') {                // the puppy slows the thief down
    const r = racLoose(); if (!r) { d.st = 'follow'; d.t = 1; d.path = null; }
    else { if (d.re <= 0) { d.re = .2; go(d, r.x, r.z); } walk(d, top * 1.2, dt); if (dist2(d.x, d.z, r.x, r.z) < 4) { r.slow = .4; if (!(d.bk > W.t)) { d.bk = W.t + .8; d.hop = 1; sfx('bark', { x: d.x, z: d.z }); } } }
  } else {
    if (d.re <= 0) { d.re = .3; go(d, player.x, player.z); } walk(d, top, dt);
    if (dist2(d.x, d.z, player.x, player.z) < 1.9) {
      const v = d.money; for (let i = 0; i < Math.min(8, d.n); i++) setTimeoutSim(i * .04, () => { fly('cash', d.x, .8, d.z, o => { o.x = player.x; o.y = 1.1; o.z = player.z; return o; }, .3, () => { player.sq.v += .25; }, 1.2); sfx('coin', { p: i * 2 }); });
      addCash(v); S.st.bricks += d.n; floater('+' + fmt(v), player.x, 2.5, player.z, '#b8f28a', 'cash'); uiEvent('cash'); sfx('bark', { x: d.x, z: d.z }); d.money = 0; d.n = 0; d.hop = 1; d.st = 'follow'; d.path = null; d.t = 1.2;
    }
  }
  const sp = clamp(dist(d.x, d.z, d.px, d.pz) / Math.max(dt, 1e-4), 0, 14); d.px = d.x; d.pz = d.z; d.spd = damp(d.spd, sp, 14, dt); d.phase += d.spd * 3.1 * dt; d.still = d.spd < .3 ? d.still + dt : 0; d.sit = damp(d.sit, d.still > 1.4 ? 1 : 0, 9, dt);
}

/* ---------- moving to the next town: shops start again, income grows for good ---------- */
function tickVan(dt) {
  if (!has('town') || W.trip) return; const at = !W.hold && Math.abs(player.x - VAN.x) < 1.4 && Math.abs(player.z - VAN.pad) < 1.1;
  if (!at) W.vanT = 0; else if (player.still > .1 && W.vanT >= 0) { W.vanT = (W.vanT || 0) + dt; if (W.vanT > .3) { W.vanT = -1; uiEvent('town'); } }
}
function startTrip() {
  if (W.trip || !has('town')) return false; if (dist2(player.x, player.z, VAN.x, VAN.z) > 90) { player.x = VAN.x - 2.2; player.z = VAN.pad; }
  W.trip = { t: 0, x: VAN.x, z: VAN.z, ang: Math.PI, v: 0, s: 0, px: player.x, pz: player.z, in: 0, jig: 0, roll: 0 }; player.vx = player.vz = 0; focusOn(VAN.x, VAN.z, 99); sfx('swoosh'); return true;
}
function tickTrip(dt) {
  const r = W.trip; r.t += dt; if (W.focus) { W.focus.x = r.x; W.focus.z = r.z; }
  if (!r.in) {
    const k = Math.min(1, r.t / .65); player.x = lerp(r.px, VAN.x - .5, k); player.z = lerp(r.pz, VAN.z - .7, k); player.y = Math.sin(k * Math.PI) * 1.7 + k * .5; player.ang = Math.atan2(VAN.x - r.px, VAN.z - r.pz);
    if (k === 1) { r.in = 1; r.jig = 1; player.y = 0; sfx('thud'); confetti(VAN.x, VAN.z, 50); setTimeoutSim(.35, () => sfx('honk')); } return;
  }
  const ox = r.x, oz = r.z; r.jig = Math.max(0, r.jig - dt * 2.2); if (Math.random() < dt * (r.v ? 22 : 9)) burst(r.x - Math.sin(r.ang) * 2.4, .4, r.z - Math.cos(r.ang) * 2.4, 1, { v1: .8, g: -1, up: 1, s0: .6, s1: 1.3, c: '#e9e6e0' });
  if (r.t < 1.5) return; r.v = Math.min(13, r.v + 7 * dt); r.s += r.v * dt / 11;
  if (r.s < 1) { bez([VAN.x, VAN.z], [VAN.x, Z.lane], [VAN.x + 7, Z.lane], r.s, V); r.x = V.x; r.z = V.z; r.ang = Math.atan2(V.dx, V.dz); } else { r.ang = Math.PI / 2; r.x += r.v * dt; r.z = Z.lane; }
  r.roll += Math.hypot(r.x - ox, r.z - oz) / .37; if (r.t > 3.3 && !r.done) { r.done = 1; uiEvent('trip'); }
}
function travel() {
  const o = S; S = newState(); for (const k of ['gems', 'hat', 'hats', 'dog', 'set', 'daily', 'medal', 'seen', 'chest']) S[k] = o[k]; for (const k in MSTAT) { S.all[k] = (o.all[k] || 0) + (k === 'sold' ? o.st.sold.reduce((a, b) => a + b, 0) : o.st[k] || 0); } S.town = o.town + 1; S.life = o.life + o.st.time;
  for (const l of [flies, parts, floats, timers]) l.length = 0;
  Object.assign(W, { boost: 0, hype: 0, bee: null, racT: undefined, giT: undefined, goldT: undefined, beeT: undefined, busT: undefined, stT: undefined, moT: undefined, spawnT: 1.5, focus: null, hold: 0, offerT: 0, trip: null, qWait: 0, earn: 0, rateT: 0, kc: 0, vanT: 0 }); W.inc = [0, 0, 0, 0, 0]; W.boxInc = [0, 0, 0, 0, 0];
  player.y = 0; player.vx = player.vz = 0; applyTown(); bootWorld(); if (window.__cam) __cam(player.x, player.z); questNow(); uiEvent('quest'); if (!window.__noSave) save();
}

/* ---------- upgrades / quests ---------- */
const upVisible = k => !UPG[k].req || has(UPG[k].req);
function buyUp(k) { if (lvl(k) >= UPG[k].max) return false; const c = upCost(k); if (S.cash < c) return false; S.cash -= c; S.up[k] = lvl(k) + 1; if (k === 'cspeed' && lvl(k) % 4 === 0) for (const c of W.cols) if (c) confetti(c.x, c.cart.z + 1, 40); sfx('upgrade', { p: lvl(k) }); burst(player.x, .3, player.z, 14, { m: 'spark', c: ['#ffe27a', '#ffffff', '#9ff27a'], v0: .8, v1: 1.8, up0: 2, up: 5, g: 3, l0: .6, l1: 1.1 }); player.hop = 1; uiEvent('up', k); return true; }
const curQuest = () => S.q < QUESTS.length ? QUESTS[S.q] : ENDLESS[S.qe % ENDLESS.length];
const statOf = q => ({ pick: S.st.picked, load: S.st.loaded, stock: S.st.stocked, serve: S.st.served, collect: S.st.bricks, sell: S.st.sold[q[1]] || 0, sellany: soldAll(), bee: S.st.bees, dog: S.dog, cook: S.st.made, sellj: S.st.jars, cafe: S.st.fed, rac: S.st.caught, giant: S.st.giant, deal: S.st.deals, pack: S.st.packed, ship: S.st.shipped, rush: S.st.rush, gold: S.st.gold, star: S.st.star, mole: S.st.mole })[q[0]];
/* the plot that leads to a building: its own, or the one that has to come first */
const padFor = id => { const p = W.pads.find(p => p.b.id === id); if (p || has(id)) return p; for (const r of BY[id].req) if (r[0] !== '@' && !has(r) && BY[r]) { const q = padFor(r); if (q) return q; } return null; };
const goalId = q => { const p = has(q[1]) ? null : padFor(q[1]); return p ? p.b.id : q[1]; };
const questNeed = q => S.q < QUESTS.length ? q[2] : Math.round(q[2] * (1 + Math.floor(S.qe / ENDLESS.length) * .5));
function questNow() { const q = curQuest(); if (q[0] === 'buy') { const id = goalId(q), c = BY[id].cost; return has(id) ? [c, c] : [Math.min(c, (S.paid[id] || 0) + S.cash), c]; } if (q[0] === 'up') return [Math.min(q[2], lvl(q[1])), q[2]]; if (S.qb === null) S.qb = S.q < QUESTS.length && q[2] <= 2 && ['deal', 'pack', 'bee', 'dog', 'rac', 'rush', 'star'].includes(q[0]) ? 0 : statOf(q); const n = questNeed(q); return [Math.min(n, statOf(q) - S.qb), n]; }
const questDone = () => { const q = curQuest(); if (q[0] === 'buy') return has(q[1]); const [a, b] = questNow(); return a >= b; };
/* a finished chapter: gems, sometimes a hat, and a look at what comes next */
function endChap(i) { const r = CHAPS[i].r; S.gems += r.g; W.chapHat = null; if (r.hat && !S.hats[r.hat]) { S.hats[r.hat] = 1; W.chapHat = r.hat; if (S.hat === 'straw') S.hat = r.hat; } W.chap = i; save(); }
function tickQuest(dt) {
  if (W.title) return;
  if (W.qWait > 0) { W.qWait -= dt; if (W.qWait <= 0) { const q = curQuest(); if (q[3]) S.gems += q[3]; if (S.q < QUESTS.length) { const c = chapOf(S.q++); if (chapOf(S.q) !== c) endChap(c); } else S.qe++; S.qb = null; questNow(); uiEvent('quest'); refreshPads(false); } return; }
  if (questDone()) { W.qWait = curQuest()[3] ? 1.25 : .35; sfx('quest'); uiEvent('questdone', curQuest()); }
}
const binHint = col => { let b = null, bd = 1e9; for (const r of col.rows) if (r && binFree(r.bin) > 0) { const d = dist2(r.bin.x, r.z, player.x, player.z); if (d < bd) { bd = d; b = r; } } return b ? { x: b.bin.x, z: b.z + .75, y: 1.1 } : null; };
/* the slowest link of the chain right now: the upgrade that would help most */
function bottleneck() {
  const cs = W.cols.filter(Boolean); let bins = 0, nb = 0, hop = 0, pal = 0, nl = 0, sh = 0, cap = 0, q = 0;
  for (const c of cs) { for (const r of c.rows) if (r) { nb++; bins += r.bin.n / BIN_CAP; } for (const l of c.lines) { nl++; hop += l.n / HOP_CAP; pal += l.crates.length / PAL_CAP; } sh += c.shelf.n; cap += shelfCap(c.c); } for (const g of W.regs) q += g.q.length; bins /= nb; hop /= nl; pal /= nl; const empty = sh / cap;
  const pickOf = l => l.filter(k => upVisible(k) && lvl(k) < UPG[k].max).sort((a, b) => upCost(a) - upCost(b))[0];
  if (q > W.regs.length * 3.2 && has('k0_0')) return pickOf(['kspeed']); if (empty > .75 && q < W.regs.length * 1.5) return pickOf(['ads', 'basket']);
  if (pal > .75 && empty < .8) return pickOf(['acap', 'aspeed']); if (hop > .55 && pal < .75) return pickOf(['hspeed']); if (bins > .6) return pickOf(['ccap', 'cspeed']); if (empty < .3) return pickOf(['wspeed', 'wcap']); return null;
}
/* what the helper arrow should point at: {x,z,y} or {ui:'...'} or null */
function hintTarget() {
  const q = curQuest(), P = (x, z, y = 1) => ({ x, z, y }), t = q[0], stand = col => { const k = tabNear(col, player.x, player.z), s = tabSpot(col.tabs[k < 0 ? Math.max(0, tabNeed(col, player)) : k]); return P(s.x, s.z, 1.1); };
  const work = c => {
    const col = W.cols[c]; if (!col) return null; const crop = col.crop, held = countOf(player, crop), cr = cratesIn(player, c);
    if (cr && shelfFree(col) > 0) return stand(col);
    if (held && (player.stack.length >= val('cap') || !col.rows.some(r => r && Math.abs(r.x - player.x) < 4.5 && Math.abs(r.z - player.z) < 2.4 && r.slots.some(f => f.g > .75)))) return binHint(col);
    const wait = col.regs.find(g => g && !g.cashier && g.q[0] && g.q[0].ready); if (wait && !held) return dist2(player.x, player.z, wait.cx, wait.cz) < 1.4 ? null : P(wait.cx, wait.cz, .4);
    const pile = col.regs.find(g => g && g.pile.d.n >= 4); if (pile && !held) return P(pile.pile.x, pile.pile.z, 1.1);
    if (!has('a' + c + '_0') && !held && shelfFree(col) > 3) { const L = col.lines.find(l => l.crates.length); if (L) return P(L.px, L.pz, 1.6); }
    let b = null, bs = -1; for (const r of col.rows) if (r && (!r.worker || c)) { const n = r.slots.filter(f => f.g >= 1).length; if (n > bs) { bs = n; b = r; } } return b ? P(b.x - b.side * 1.6, b.z + .9, 1.2) : null;
  };
  if (t === 'pick') { const r = W.cols[0].rows[0]; return P(r.x, r.z + .6, 1.7); }
  if (t === 'load') return countOf(player, COLCROP[0]) ? binHint(W.cols[0]) : P(W.cols[0].rows[0].x, W.cols[0].rows[0].z + .6, 1.7);
  if (t === 'stock') { const L = W.cols[0].lines[0]; return cratesIn(player) ? stand(W.cols[0]) : L.crates.length ? P(L.px, L.pz, 1.6) : L.cur || L.belt.length || L.n || L.slide ? P(L.px, L.pz, 1.2) : null; }
  if (t === 'collect') { const g = W.cols[0].regs[0]; return g.pile.d.n ? P(g.pile.x, g.pile.z, 1.1) : work(0); }
  if (t === 'serve') { if (S.q < 4) { const g = W.cols[0].regs[0]; return g.q[0] && g.q[0].ready ? (dist2(player.x, player.z, g.cx, g.cz) < 1.2 ? null : P(g.cx, g.cz, .4)) : P(g.cx, g.cz, .4); } return S.q < CHAP0[1] ? work(0) : null; }
  const soon = () => { const s = has('sort') && !has('lm') ? shipHint() : null; if (s && (!s.ui || S.q < 32)) return s; if (S.q < CHAP0[2]) return work(0); const g = W.gold; if (g) return P(g.f.x, g.f.z + .8, 1.3);
    let b = null; for (const p of allPiles()) if (p.d.n > 30 && (!b || p.d.v > b.d.v)) b = p; return b ? P(b.x, b.z + (b === dockPile ? 0 : .2), 1.1) : null; };      // while the money is not there yet: orders, then the shop
  if (t === 'buy') { const pd = padFor(q[1]), b = pd && pd.b; if (b && S.cash + (S.paid[b.id] || 0) >= b.cost) { const o = b.pos(); return P(o.x, o.z, .8); } return soon(); }
  if (t === 'up') return S.cash >= upCost(q[1]) ? { ui: 'up', key: q[1] } : soon();
  if (t === 'sell') return S.q < CHAP0[1] ? work(q[1]) : (S.st.sold[q[1]] < 12 && q[1] ? work(q[1]) : null);
  if (t === 'deal' || t === 'pack' || t === 'ship' || t === 'rush') return shipHint();
  if (t === 'cook' || t === 'sellj') {
    const col = W.cols.find(k => k && k.mach && !k.cook); if (!col || S.st.jars > 20) return null; const m = col.mach, h = col.jar, at = P(m.x + 1.35, m.z, 1.5), n = countOf(player, col.crop) + cratesIn(player, col.c) * 3, L = col.lines.slice().sort((p, q) => q.crates.length - p.crates.length)[0];
    if (countOf(player, jarOf(col.crop))) return standFree(h) > 0 ? P(h.x + 1.45, h.z, 1.3) : null; if (n && pressFree(m) > 0 && (n >= Math.min(val('cap'), 6) || dist2(player.x, player.z, m.x, m.z) < 60)) return at;
    if (!n && m.out > (m.work ? 2 : 0) && t === 'sellj' || !n && m.out && m.in < JAR_IN) return at; if (t === 'sellj' && h.n > 2 || m.in >= 8) return null;
    if (n) return L.crates.length ? P(L.px, L.pz, 1.6) : at; return P(L.px, L.pz, L.crates.length ? 1.6 : 1.2);
  }
  if (t === 'gold') return W.gold ? P(W.gold.f.x, W.gold.f.z + .8, 1.3) : soon(); if (t === 'dog') return { ui: 'hat' }; if (t === 'rac') return racLoose() ? P(W.rac.x, W.rac.z, 2.6) : hereCol() ? null : P(1.6, 2.4, 1.2); if (t === 'giant') return W.giant ? P(W.giant.r.x, W.giant.r.z + 1.15, .6) : hereCol() ? null : P(1.7, Z.gh0 + 2, 1.2);
  if (t === 'bee' && W.bee) return P(W.bee.x, W.bee.z, 2.4);
  if (t === 'star') return W.star ? starHint() : soon();
  if (t === 'mole') { let b = null, bd = 1e9; if (W.moles) for (const q of W.moles.l) if (q.st === 'up') { const d = dist2(q.x, q.z, player.x, player.z); if (d < bd) { bd = d; b = q; } } return b ? P(b.x, b.z, 1.2) : W.moles ? null : hereCol() ? soon() : P(1.7, Z.gh0 + 2, 1.2); }
  return null;
}

/* the star guest wants vegetables: fill the hands at a bed, then bring them over */
function starHint() {
  const g = W.star, left = g.need - g.got, ripe = r => r.slots.filter(f => f.g >= 1 && !f.res).length; let held = countOf(player, g.col.crop); for (const s of player.stack) if (isCrate(s.t) && +s.t[1] === g.col.c) held += +s.t[2];
  g.go = held > 0 && (g.go || held >= left || player.stack.length >= val('cap')); if (g.go && g.state === 'wait') return { x: g.x + .3, z: g.z + .9, y: 3.2 };
  if (!g.go && !held) for (const L of g.col.lines) if (L.crates.length * 4 >= left) return { x: L.px, z: L.pz, y: 1.4 };       // washed crates are the quickest way
  if (g.r && ripe(g.r) > 1) return { x: g.r.x - g.r.side * 1.6, z: g.r.z + .9, y: 1.2 }; let b = null, bs = -1e9; for (const r of g.col.rows) if (r) { const n = ripe(r) - Math.abs(r.z - Z.row0) * .35 - (r.worker ? 2 : 0); if (n > bs) { bs = n; b = r; } } g.r = b; return b ? { x: b.x - b.side * 1.6, z: b.z + .9, y: 1.2 } : null;
}

/* next useful step in the sorting centre while it is not fully staffed */
function shipHint() {
  const P = (x, z, y = 1) => ({ x, z, y }), tk = W.trucks.filter(k => k && k.st === 'load' && k.got + k.inc < k.job.n);
  if (!has('lm') && S.offers.some(Boolean) && W.trucks.some(k => k && k.st === 'idle')) return { ui: 'deal' };
  const hot = tk.some(k => k.job.u > 0), veg = player.stack.some(s => COLCROP.includes(s.t) || isCrate(s.t));      // with the clock running the farmer helps the staff
  if (!has('l0') || hot) for (const k of tk) if (!has('l0') || k.job.u > 0) { const c = k.job.c; if (countOf(player, 'box' + c)) return P(k.bx, Z.dock + .2, .4); if (S.boxes[c] && !player.stack.length) return P(palX(c), Z.pal - 1.25, 1.2); }
  if (veg && tk.length && inYard(player.x, player.z)) return P(BIN.x, BIN.z - 1.8, 1.4);
  if ((!has('p0') || hot) && tk.length) {
    const k = tk.find(k => k.job.u > 0) || tk[0], c = k.job.c, t = W.tables[0]; if (!t || S.boxes[c] + (W.boxInc[c] || 0) >= needBoxes(c)) return null;
    if (t.n || t.inc || S.intake[c] >= PER_BOX || t.packer && t.packer.state !== 'idle') return P(t.x, t.z + 1.2, .4); const col = W.cols[c], L = col.lines[0];
    if (cratesIn(player, c) || countOf(player, col.crop) >= Math.min(val('cap'), 4)) return P(BIN.x, BIN.z - 1.8, 1.4); if (W.inc[c] >= PER_BOX) return P(t.x, t.z + 1.2, .4); if (!player.stack.length && (L.crates.length || L.cur || L.belt.length || L.n > 3)) return P(L.px, L.pz, 1.6); let b = null, bs = -1; for (const r of col.rows) if (r) { const n = r.slots.filter(f => f.g >= 1).length + r.i * .4; if (n > bs) { bs = n; b = r; } } return b ? P(b.x - b.side * 1.6, b.z + .9, 1.2) : null;    // the bin is empty: bring some from the beds
  }
  return null;
}

/* ---------- medals: progress over all towns ---------- */
const MSTAT = { sold: () => soldAll(), served: () => S.st.served, jars: () => S.st.jars, shipped: () => S.st.shipped, fed: () => S.st.fed, picked: () => S.st.picked, caught: () => S.st.caught, giant: () => S.st.giant, bees: () => S.st.bees, gold: () => S.st.gold, chest: () => S.st.chest, star: () => S.st.star, mole: () => S.st.mole };
const lifeOf = k => k === 'towns' ? S.town : (S.all[k] || 0) + MSTAT[k](), medalTier = m => S.medal[m.k] || 0;
const medalReady = m => medalTier(m) < m.t.length && lifeOf(m.k) >= m.t[medalTier(m)];
function claimMedal(k) { const m = MEDALS.find(q => q.k === k); if (!m || !medalReady(m)) return 0; const n = medalTier(m), g = MEDALGEMS[n]; S.medal[k] = n + 1; S.gems += g; sfx('medal', { p: n }); confetti(player.x, player.z, 50); player.hop = 1; save(); return g; }

/* ---------- chests for playing time: S.chest = the day, how many are opened, seconds played. Chests that nobody opened wait ---------- */
const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }, chestReady = () => S.chest.m >= chestAt(S.chest.n), chestNew = () => { S.chest = { d: dayKey(), n: 0, m: 0 }; };
/* coming in: the row starts again on a new day or after a long break, but never while a chest is still waiting */
function chestDay(away = 0) { const c = S.chest; if (!c.d || c.m === undefined) return chestNew(); if (c.d !== dayKey() || away > CHESTBREAK) c.old = 1; if (c.old && !chestReady()) chestNew(); }
function tickChest(dt) {
  if (W.title || W.trip) return; if (!S.chest.d || S.chest.m === undefined) chestNew(); const c = S.chest, a = chestHit(c.m); c.m += dt; if (chestHit(c.m) > a) { sfx('gift'); uiEvent('chest', a); }
}
/* a free upgrade: the best one that a few minutes of income would buy */
const freeUp = () => { const l = Object.keys(UPG).filter(k => upVisible(k) && lvl(k) < UPG[k].max).sort((a, b) => upCost(a) - upCost(b)); if (!l.length) return null; const top = Math.max(upCost(l[0]), (S.rate || 0) * 150); return l.filter(k => upCost(k) <= top).pop(); };
const chestGems = n => CHESTG[n] || (chestGold(n) ? 60 : 35), vipOn = () => S.st.served > 25 && (S.q >= CHAP0[1] || S.town > 0);
/* the best thing in a golden chest is known before: a hat that nobody sells, rich guests or higher prices for a while */
const chestStar = n => { const h = HATS.find(h => h.chest === n); return h && !S.hats[h.id] ? { k: 'hat', v: h.id } : (n % 4 === 0 || n === 6) && (n > 4 || vipOn()) ? { k: 'vip', v: 8 } : { k: 'sale', v: 180 }; };
function chestPrizes() {
  const n = S.chest.n, gold = chestGold(n), k = freeUp(), gem = { k: 'gem', v: chestGems(n) }, cash = { k: 'cash', v: treat(80 * townK(), gold ? 240 : 120) }, up = k && { k: 'up', v: k };
  if (gold) return [gem, chestStar(n), up || cash]; if (S.q < 6 && !S.town) return [gem, cash, { k: 'sale', v: 180 }].sort(() => Math.random() - .5);
  const l = [cash, up, { k: 'boost', v: 90 }, { k: 'sale', v: 120 }, vipOn() && { k: 'vip', v: 5 }].filter(Boolean).sort(() => Math.random() - .5); return [gem, l[0], l[1]].sort(() => Math.random() - .5);
}
const hatSum = id => HATS.find(h => h.id === id).p.reduce((a, [k, v]) => a + (k === 'cap' ? v * 8 : v), 0);
const GIVE = {
  gem: v => { S.gems += v; }, cash: v => addCash(v), up: v => { S.up[v] = Math.min(UPG[v].max, lvl(v) + 1); }, boost: v => { W.boost = Math.max(0, W.boost) + v; }, sale: v => { W.hype = Math.max(0, W.hype || 0) + v; },
  vip: v => sendBus(v, 1), hat: v => { S.hats[v] = 1; if (hatSum(v) > hatSum(S.hat)) S.hat = v; player.hop = 1; }      // a better hat goes straight on the head
};
function openChest(list, i) {
  if (!chestReady()) return false; const c = S.chest; for (const p of chestGold(c.n) ? list : [list[i]]) GIVE[p.k](p.v);
  c.n++; S.st.chest++; if (c.old && !chestReady()) chestNew(); save(); return true;
}

/* ---------- the raccoon: sneaks in, grabs fruit, runs; catch it for a reward ---------- */
const hereCol = () => { let b = null; for (const c of W.cols) if (c && (!b || Math.abs(c.x - player.x) < Math.abs(b.x - player.x))) b = c; return b && Math.abs(b.x - player.x) < 11 && player.z < ghEnd(colSeg(b.c)) + 2 ? b : null; };
const racLoose = () => W.rac && ['in', 'steal', 'flee'].includes(W.rac.state) ? W.rac : null;
/* one adventure at a time, with a short rest in between */
const evBusy = () => W.t < (W.evT || 0) || !!(racLoose() || W.star || W.moles || W.giant && W.giant.t < 40), evDone = () => { W.evT = W.t + 7; };
function treat(k, sec) { return nice(Math.max(k, (S.rate || 0) * sec)); }     // rewards follow the player's income
function tickRac(dt) {
  const r = W.rac; if (W.trip || W.title) return;
  if (!r) {
    if (S.st.served < 40 || !has('k0_0')) return; W.racT = (W.racT === undefined ? 60 : curQuest()[0] === 'rac' ? Math.min(W.racT, 6) : W.racT) - dt; if (W.racT > 0) return; const col = hereCol();
    if (!col || col.shelf.n < 4 || W.hold || W.qWait > 0 || evBusy()) { W.racT = 4; return; } const side = Math.random() < .5 ? -1 : 1;
    const a = W.rac = actor({ x: clamp(col.x + side * 11, -52, 70), z: -14.4, look: RACLOOK, skin: '#5d6570', tall: .88, born: 9, col, state: 'in', side, n: 0, slow: 0 });
    a.k = tabFull(col); { const t = tabSpot(col.tabs[a.k]); go(a, t.x, t.z); } W.racT = rnd(150, 220); sfx('giggle'); uiEvent('rac'); return;
  }
  const h = r.col.shelf, crop = r.col.crop; r.t += dt; r.slow = Math.max(0, r.slow - dt);
  const out = () => go(r, clamp(r.col.x + r.side * 24, -52.5, 70.5), -14.6), ph = Math.floor(r.phase / Math.PI);
  switch (r.state) {
    case 'in': r.act = 5; r.actT = .2; if (ph !== r.ph) { r.ph = ph; sfx('tip', { x: r.x, z: r.z, p: r.n++ }); } if (walk(r, 2.5, dt)) { r.state = 'steal'; r.t = 0; r.act = 0; } break;
    case 'steal': r.mv = 0; face(r, r.col.tabs[r.k].x, r.z, dt); if (r.t > .3) { r.t = 0; if (r.stack.length < 6 && h.t[r.k] > 0) { offShelf(r.col, r.k); give(r, crop, V.x, V.y, V.z); r.act = 1; r.actT = .25; sfx('take', { x: r.x, z: r.z, v: 1.4 }); } else { r.state = 'flee'; r.hop = 1; sfx('giggle', { x: r.x, z: r.z, v: 1.3 }); out(); } } break;
    case 'flee': { const done = walk(r, 4.3 * (r.slow > 0 ? .6 : 1), dt); if (Math.random() < dt * 12) burst(r.x, .05, r.z, 1, { v0: .1, v1: .5, up0: .3, up: .9, g: 0, s0: .35, s1: .7, l0: .3, l1: .5 }); for (const c of W.cust) if (!c.scared && !c.sit && dist2(c.x, c.z, r.x, r.z) < 3) { c.scared = 1; c.hop = 1; } if (done) { sfx('giggle', { x: r.x, z: r.z }); W.rac = null; evDone(); return; } break; }
    case 'dizzy': r.mv = 0; r.sit = damp(r.sit || 0, 1, 12, dt); if (r.t > 1.7) { r.state = 'away'; r.hop = 1; out(); } break;
    case 'away': r.sit = Math.max(0, r.sit - dt * 6); if (Math.random() < dt * 20) burst(r.x, .05, r.z, 1, { v0: .1, v1: .5, up0: .3, up: .9, g: 0, s0: .35, s1: .7, l0: .3, l1: .5 }); if (walk(r, 7, dt)) { W.rac = null; return; } break;
  }
  animActor(r, dt);
  if (racLoose() && !W.hold && dist2(r.x, r.z, player.x, player.z) < 1.35) {
    S.st.caught++; const n = r.stack.length; for (let i = n - 1; i >= 0; i--) { stackPos(r, i, V); const k = tabNeed(r.col, r); if (k >= 0) toShelf(r.col, V.x, V.y, V.z, k); else fly(crop, V.x, V.y, V.z, o => { o.x = r.x + Math.sin(i * 2.4) * 1.6; o.y = 0; o.z = r.z + Math.cos(i * 2.4) * 1.6; return o; }, .5, null, 1.6); }
    r.stack.length = 0; r.state = 'dizzy'; r.t = 0; r.path = null; r.act = 0; r.sq.v += 3; player.hop = 1; player.act = 1; player.actT = .35; W.shake = .16; prize(treat(itemVal(crop) * 16, 30), 1, r.x, r.z); sfx('bonk', { p: 0 }); setTimeoutSim(.12, () => sfx('vip')); confetti(r.x, r.z, 34); uiEvent('caught'); evDone();
  }
}
function prize(v, gems, x, z, n = 12) {
  for (let i = 0; i < n; i++) setTimeoutSim(i * .035, () => { fly('cash', x + rnd(-.5, .5), 1, z + rnd(-.5, .5), o => { o.x = player.x; o.y = 1.1; o.z = player.z; return o; }, .42, () => { player.sq.v += .25; }, 1.9); sfx('coin', { p: i * 2 }); });
  addCash(v); uiEvent('cash'); floater('+' + fmt(v), x, 2.5, z, '#b8f28a', 'cash'); if (gems) { S.gems += gems; setTimeoutSim(.35, () => floater('+' + gems, x, 2.3, z, '#8fe3ff', 'gem')); }
}

/* ---------- the giant: one fruit in a bed grows huge, hit it until it bursts ---------- */
function tickGiant(dt) {
  const g = W.giant; if (W.trip) return;
  if (!g) {
    if (S.st.served < 14) return; W.giT = (W.giT === undefined ? 25 : curQuest()[0] === 'giant' ? Math.min(W.giT, 5) : W.giT) - dt; if (W.giT > 0) return; const col = hereCol(), rs = col ? col.rows.filter(r => r && r.born > 3 && Math.abs(r.z - player.z) < 14) : [];
    if (!rs.length || W.hold || evBusy()) { W.giT = 4; return; } const r = pick(rs); W.giant = { r, col, k: 0, hp: 10, max: 10, u: { x: 0, v: 0 }, hitT: 0, t: 0 }; sfx('grow', { x: r.x, z: r.z, v: 1.5 }); uiEvent('giant', col.crop); return;
  }
  const r = g.r, crop = g.col.crop, y = .4 + GIANT(crop) * CROPS[crop].h * .5; g.t += dt; spring(g.u, 0, 210, 8, dt);
  if (g.k < 1) { g.k = Math.min(1, g.k + dt / 2.6); if (g.k === 1) { g.u.v += 5; burst(r.x, y, r.z, 14, { m: 'spark', c: ['#ffe27a', '#ffffff'], v1: 3.4, g: 1, s0: .8, s1: 1.5 }); } return; }
  if (Math.random() < dt * 3) burst(r.x + rnd(-.8, .8), y + rnd(-.3, .6), r.z + .5, 1, { m: 'spark', c: '#fff3b8', v1: .4, g: -.5, s0: .5, s1: 1 });
  g.hitT -= dt; if (g.hitT > 0 || W.hold || Math.abs(player.x - r.x) > 2 || player.z < r.z || player.z > r.z + 2) return;
  g.hitT = .27; g.hp--; const n = g.max - g.hp, v = g.v || (g.v = treat(itemVal(crop) * 24, 45)); g.u.v += (n & 1 ? 1 : -1) * 6.5; player.act = 1; player.actT = .16; player.ang = Math.atan2(r.x - player.x, r.z - player.z); player.sq.v += .8;
  sfx('bonk', { p: n }); burst(r.x + rnd(-.4, .4), y + .2, r.z + .5, 5, { m: 'bit', c: [CROPS[crop].c, CROPS[crop].c2, '#6fd34f'], v0: 1, v1: 3, up0: 2, up: 4.5, g: 9, s0: .5, s1: 1 });
  if (g.hp > 0) { const q = v * .04; addCash(q); uiEvent('cash'); fly('cash', r.x + rnd(-.4, .4), y + .5, r.z, o => { o.x = player.x; o.y = 1.1; o.z = player.z; return o; }, .34, () => { player.sq.v += .25; sfx('coin', { p: n * 2 }); }, 1.5); return; }
  S.st.giant++; W.giant = null; evDone(); W.giT = rnd(130, 200); W.shake = .24; for (let i = 0, k = Math.min(12, binFree(r.bin)); i < k; i++) setTimeoutSim(i * .03, () => { if (binFree(r.bin) > 0) toBin(r, r.x + rnd(-.5, .5), y + rnd(0, .6), r.z); });
  burst(r.x, y, r.z, 46, { m: 'bit', c: [CROPS[crop].c, CROPS[crop].c, CROPS[crop].c2, '#ffffff', '#6fd34f'], v0: 1.5, v1: 5.5, up0: 3, up: 8, g: 11, s0: .9, s1: 1.9, l0: .7, l1: 1.4, r: .5 }); burst(r.x, y, r.z, 16, { s0: 1.4, s1: 2.6, v0: 2, v1: 4.5, up: 2.5, g: 1, drag: 4 });
  sfx('splat', { x: r.x, z: r.z, v: 1.4 }); prize(v * .64, 2, r.x, r.z); player.hop = 1; uiEvent('caught');
}
const GIANT = crop => 1.75 / Math.pow(CROPS[crop].h, .8);

/* ---------- a golden fruit: only the farmer can pick it, and not for long ---------- */
function tickGold(dt) {
  const g = W.gold; if (W.trip || W.title) return;
  if (!g) {
    if (S.st.served < 8 || W.hold) return; W.goldT = (W.goldT === undefined ? 12 : curQuest()[0] === 'gold' ? Math.min(W.goldT, 9) : W.goldT) - dt; if (W.goldT > 0) return;
    const col = W.cols.filter(Boolean).sort((a, b) => Math.abs(a.x - player.x) - Math.abs(b.x - player.x))[0], l = []; for (const r of col.rows) if (r && r.born > 3) for (const f of r.slots) if (f.g >= 1 && !f.res && f.z > r.z - .1) l.push([r, f]); if (!l.length) { W.goldT = 3; return; }
    const [r, f] = pick(l); f.res = 'gold'; f.pop = 0; W.gold = { r, f, col, t: 0 }; sfx('vip', { x: f.x, z: f.z, v: .8 }); uiEvent('gold', col.crop); return;
  }
  const f = g.f; g.t += dt; if (Math.random() < dt * 7) burst(f.x, f.y + .15, f.z + .1, 1, { m: 'spark', c: ['#ffe27a', '#ffffff'], v1: .7, up0: .3, up: 1.1, g: -.3, r: .25, s0: .5, s1: 1.1 });
  if (g.t > 32) { f.res = null; W.gold = null; W.goldT = rnd(25, 45); return; }
  if (W.hold || dist2(player.x, player.z, f.x, f.z) > 2.9) return;
  f.res = null; f.g = 0; f.ru.v += 5; W.gold = null; W.goldT = rnd(35, 60); S.st.gold++; player.act = 1; player.actT = .3; player.hop = 1; fly(g.col.crop + '_gold', f.x, f.y, f.z, o => { o.x = player.x; o.y = 1.6; o.z = player.z; return o; }, .4, () => { player.sq.v += 1.2; burst(player.x, 1.5, player.z, 14, { m: 'spark', c: ['#ffe27a', '#ffffff', '#ffcf3f'], v1: 2.4, g: 1, s0: .6, s1: 1.2 }); }, 1.6);
  prize(treat(itemVal(g.col.crop) * 8, 12), S.st.gold % 3 ? 0 : 1, f.x, f.z); sfx('vip'); uiEvent('caught');
}
/* ---------- the star guest: comes with an empty trolley and asks the farmer in person ---------- */
const STARLOOK = { shirt: '#ff4f9a', pants: '#ffffff', tie: '#ffd23f', hat: 'star' };
function tickStar(dt) {
  const g = W.star; if (W.trip || W.title) return;
  if (!g) {
    if (S.q < CHAP0[4] && !S.town || S.st.served < 40) return; W.stT = (W.stT === undefined ? 50 : curQuest()[0] === 'star' ? Math.min(W.stT, 4) : W.stT) - dt; if (W.stT > 0) return;
    const col = hereCol(); if (!col || W.hold || W.qWait > 0 || evBusy()) { W.stT = 4; return; } const side = Math.random() < .5 ? -1 : 1, need = S.st.star ? clamp(Math.round(val('cap') * 1.4), 5, 22) : Math.min(8, val('cap'));
    const a = W.star = actor({ x: clamp(col.x + side * 9, -52, 70), z: -14.4, look: STARLOOK, skin: pick(SKINS), born: 9, col, side, state: 'in', trolley: true, tk: 0, need, got: 0, dt: 0, max: 50 + need * 1.5, left: 50 + need * 1.5 }); go(a, col.x - .9, 3.3); sfx('door', { x: col.x, z: -12 }); return;
  }
  const crop = g.col.crop, out = () => { g.state = 'out'; g.hop = 1; go(g, clamp(g.col.x + g.side * 22, -52.5, 70.5), -14.6); evDone(); }; g.t += dt; g.tk = damp(g.tk, g.state === 'wait' ? 1 : 0, 8, dt); if (g.happy > 0) g.happy -= dt;
  if (g.state === 'in') { if (walk(g, 4.4, dt)) { g.state = 'wait'; g.t = 0; g.hop = 1; sfx('vip', { x: g.x, z: g.z, v: 1.5 }); uiEvent('star', crop); } }
  else if (g.state === 'out') { if (walk(g, 3.6, dt)) { W.star = null; return; } }
  else {
    g.mv = 0; face(g, player.x, player.z, dt * .5); const b = Math.ceil(g.left); g.left -= dt; g.dt -= dt; if (g.left <= 10 && Math.ceil(g.left) !== b) sfx('tip', { x: g.x, z: g.z, v: 1.3 });
    if (g.dt <= 0 && g.got < g.need && !W.hold && dist2(g.x, g.z, player.x, player.z) < 5.3 && (takeOff(player, crop, V) || fromCrate(player, g.col.c, V))) { give(g, crop, V.x, V.y, V.z); g.got++; g.dt = .085; g.act = 1; g.actT = .2; sfx('drop', { p: g.got % 8 }); }
    if (g.got >= g.need && g.stack.every(s => s.on)) { S.st.star++; g.happy = 3; W.stT = rnd(170, 240); W.busT = Math.min(W.busT === undefined ? 9 : W.busT, 9); prize(treat(itemVal(crop) * g.need * 4, 60), 4, g.x, g.z); confetti(g.x, g.z, 60); sfx('vip'); player.hop = 1; uiEvent('starok'); out(); }
    else if (g.left <= 0) { W.stT = rnd(110, 160); if (g.got) prize(itemVal(crop) * g.got * 2, 0, g.x, g.z, 6); uiEvent('starno'); out(); }
  }
  animActor(g, dt);
}

/* ---------- moles: they pop up between the beds; run over and bop all of them before they dig away ---------- */
const MOLES = 5;
function tickMoles(dt) {
  const m = W.moles; if (W.trip || W.title) return;
  if (!m) {
    if (S.q < CHAP0[6] && !S.town || S.st.served < 60) return; W.moT = (W.moT === undefined ? 60 : curQuest()[0] === 'mole' ? Math.min(W.moT, 4) : W.moT) - dt; if (W.moT > 0) return;
    const col = hereCol(); if (!col || W.hold || W.qWait > 0 || evBusy()) { W.moT = 4; return; } W.moles = { col, l: [], todo: MOLES, hit: 0, t: 0, nt: .4 }; sfx('giggle'); uiEvent('mole'); return;
  }
  m.t += dt; m.nt -= dt; const over = m.t > 38, crop = m.col.crop;
  if (!over && m.nt <= 0 && m.l.length < Math.min(3, m.todo)) {
    m.nt = .55; const pz = Math.max(player.z, Z.row0), rs = m.col.rows.filter(r => r && r.born > 2 && Math.abs(r.z - pz) < 9), l = rs.length ? rs : m.col.rows.filter(Boolean); let b = null;
    for (let i = 0; i < 9 && !b; i++) { const r = pick(l), x = r.x + rnd(-2.3, 2.3), z = r.z + 1.5; if (m.l.every(q => dist2(q.x, q.z, x, z) > 5) && dist2(player.x, player.z, x, z) > 5) b = { x, z }; }
    if (b) { m.l.push({ x: b.x, z: b.z, t: 0, a0: 0, st: 'up', life: rnd(6, 9), a: rnd(-.5, .5) }); burst(b.x, .1, b.z, 9, { m: 'bit', c: ['#8f5f41', '#7a4f35', '#b98a5e'], v0: .5, v1: 1.8, up0: 1.5, up: 3.6, g: 8, s0: .8, s1: 1.6 }); sfx('rustle', { x: b.x, z: b.z, v: 2 }); }
  }
  for (const q of m.l) {
    q.t += dt; q.a0 += dt; if (q.st !== 'up') continue; if (q.t > q.life || over) { q.st = 'gone'; q.t = 0; continue; }
    if (q.t < .3 || W.hold || dist2(q.x, q.z, player.x, player.z) > 1.7) continue;
    q.st = 'hit'; q.t = 0; m.hit++; m.todo--; S.st.mole++; player.act = 1; player.actT = .3; player.hop = .8; W.shake = .1; sfx('bonk', { p: m.hit }); burst(q.x, .7, q.z, 8, { m: 'spark', c: ['#ffe27a', '#ffffff'], v1: 2.6, g: 1, s0: .6, s1: 1.2 }); prize(treat(itemVal(crop) * 3, 6), 0, q.x, q.z, 5); uiEvent('caught');
  }
  m.l = m.l.filter(q => q.st === 'up' || q.t < (q.st === 'hit' ? .65 : .28)); if (m.l.length) return;
  if (m.todo <= 0) { W.moles = null; W.moT = rnd(170, 240); prize(treat(itemVal(crop) * 14, 25), 2, player.x, player.z); confetti(player.x, player.z, 50); sfx('vip'); uiEvent('moleok'); evDone(); } else if (over) { W.moles = null; W.moT = rnd(120, 170); evDone(); }
}
/* ---------- ambience: traffic, bee ---------- */
const CARC = ['#ef4638', '#5b9df0', '#ffcf3f', '#ffffff', '#57bd6a', '#8d6ad0', '#ff9a3c', '#5fd6bd'];
const sendBus = (n, vip = 0) => { W.cars.push({ m: 'bus', c: '#ffffff', x: -58, z: -18.5, d: 1, v: 9, roll: 0, stop: COLX[pick(openCols())], n, vip, tour: { all: 0, out: 0, bad: 0, done: 0 } }); };
function tickAmbient(dt) {
  W.carT = (W.carT || 0) - dt; if (W.carT <= 0) { W.carT = rnd(2.6, 6.5); const d = Math.random() < .5 ? 1 : -1; W.cars.push({ m: Math.random() < .55 ? 'car' : 'van', c: pick(CARC), x: player.x - d * 40, z: d > 0 ? Z.lane : -22.2, d, v: rnd(7, 10), roll: 0 }); }
  if (S.st.served > 30) { W.busT = (W.busT === undefined ? 70 : W.busT) - dt; if (W.busT <= 0) { W.busT = rnd(110, 160); sendBus(Math.min(10, 4 + openCols().length * 2)); } }
  for (const c of W.cars) {
    if (c.stop !== undefined && c.x > c.stop - 9 && !c.done) { const d = c.stop - c.x; c.v = Math.max(0, Math.min(9, Math.sqrt(2 * 5 * Math.max(0, d)))); if (d < .15) { c.v = 0; c.w = (c.w || 0) - dt; if (!c.honk) { c.honk = 1; sfx('honk', { x: c.x, z: c.z }); uiEvent(c.vip ? 'vipbus' : 'bus'); } if (c.w <= 0) { if (c.n-- > 0) { c.w = .3; const p = spawnCust({ x: c.x + rnd(-1, 2), z: -15.9, vip: c.vip }); if (p) { c.tour.all++; p.tour = c.tour; } } else { c.done = true; c.tour.done = 1; } } } } else if (c.done) c.v = Math.min(9, c.v + 4 * dt);
    const v = c.d > 0 ? Math.min(c.v, keepOff(laneGap(c.x, c.m === 'bus' ? 2.9 : 1.9, c))) : c.v; c.x += c.d * v * dt; c.roll += v * dt / .35;
  }
  W.cars = W.cars.filter(c => Math.abs(c.x - player.x) < 90 || c.stop !== undefined && c.x < 88);
  if (S.st.served > 12) {
    W.beeT = (W.beeT === undefined ? 25 : W.beeT) - dt; if (!W.bee && W.beeT <= 0) { W.beeT = rnd(130, 190); W.bee = { x: player.x + 9, z: player.z - 7, y: 1.6, hx: player.x, hz: player.z, t: 0, a: 0 }; }
    const b = W.bee; if (b) { b.t += dt; b.hx = damp(b.hx, player.x, .5, dt); b.hz = damp(b.hz, player.z, .5, dt); const tx = b.hx + Math.sin(b.t * .9) * 3.4, tz = b.hz + Math.sin(b.t * 1.35 + 1) * 2.6, nx = damp(b.x, tx, 1.8, dt), nz = damp(b.z, tz, 1.8, dt); b.a = Math.atan2(nx - b.x, nz - b.z); b.x = nx; b.z = nz; b.y = 1.35 + Math.sin(b.t * 4) * .18; if (b.t > 40) W.bee = null; else if (dist2(b.x, b.z, player.x, player.z) < 1.1) { W.bee = null; S.st.bees++; W.boost = 45; sfx('bee'); confetti(player.x, player.z, 30); burst(b.x, 1.4, b.z, 16, { m: 'spark', c: ['#ffcf3f', '#fff3b8'], g: 1, v1: 3 }); player.hop = 1; uiEvent('boost'); } }
  }
}

/* ---------- master tick ---------- */
function tick(dt) {
  W.t += dt; if (!W.title) S.st.time += dt; if (W.boost > 0) W.boost -= dt; if (W.hype > 0) W.hype -= dt;
  for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) { const f = timers[i].f; timers.splice(i, 1); f(); } }
  if (W.trip) tickTrip(dt); else tickPlayer(dt); if (W.guest) tickTruck(W.guest, dt); tickVan(dt); tickPlants(dt);
  for (const c of W.cols) if (c) { tickCart(c, dt); for (const l of c.lines) tickLine(l, c, dt); for (let k = 0; k < TABMAX; k++) { const h = c.shelf; h.bt[k] += dt; if (h.b[k] > 0) h.b[k] = Math.max(0, h.b[k] - dt * 5); } if (c.mach) tickMach(c, dt); if (c.cafe) c.cafe.born += dt; }
  tickSpawn(dt); for (const c of W.cust) { tickCust(c, dt); animActor(c, dt); if (c.happy > 0) c.happy -= dt; } if (W.cust.some(c => c.dead)) W.cust = W.cust.filter(c => !c.dead);
  for (const g of W.regs) tickReg(g, dt);
  for (const a of W.staff) { a.role === 'picker' ? tickPicker(a, dt) : a.role === 'cashier' ? tickCashier(a, dt) : a.role === 'foreman' ? tickForeman(a, dt) : a.role === 'packer' ? tickPacker(a, dt) : a.role === 'loader' ? tickLoader(a, dt) : a.role === 'cook' ? tickCook(a, dt) : a.role === 'stocker' ? tickStocker(a, dt) : tickLogist(a, dt); animActor(a, dt); }
  animActor(player, dt); tickDog(dt); tickSort(dt); tickPads(dt); tickQuest(dt); tickAmbient(dt); tickRac(dt); tickGiant(dt); tickGold(dt); tickStar(dt); tickMoles(dt); tickLow(dt); tickChest(dt); if (W.toss) { const b = W.toss; b.t += dt; b.b = Math.max(0, b.b - dt * 7); if (b.t > b.end + .25) W.toss = null; }
  for (let i = flies.length - 1; i >= 0; i--) { const f = flies[i]; f.k += dt / f.dur; if (f.k >= 1) { flies.splice(i, 1); if (f.cb) f.cb(); } }
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.l += dt; if (p.l > p.life) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * (p.g ? 1 : d) - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.va * dt; if (p.y < .03) { p.y = .03; p.vy *= -.25; p.vx *= .7; p.vz *= .7; } }
  for (let i = floats.length - 1; i >= 0; i--) { floats[i].l += dt; if (floats[i].l > 1.3) floats.splice(i, 1); }
  // income per second, smoothed: used for offline pay and gifts
  W.rateT = (W.rateT || 0) + dt; if (W.rateT > 10) { const r = (W.earn || 0) / W.rateT; S.rate = S.rate ? lerp(S.rate, r, .12) : r; W.earn = 0; W.rateT = 0; }
  if ((W.keepT = (W.keepT || 0) + dt) > .5) keepStock();
}
/* what lies around on shelves, in boxes and on belts goes into the save */
function keepStock() {
  W.keepT = 0; for (const c of W.cols) if (c) { S.shelf[c.c] = c.shelf.n; let h = 0, k = 0; S.tr[c.c] = cartLoad(c.cart); for (const l of c.lines) { h += l.n + l.belt.reduce((a, b) => a + b.n, 0); k += l.cur + l.crates.reduce((a, b) => a + b, 0) + (l.slide ? l.sn : 0); } S.hop[c.c] = h; S.cr[c.c] = k; for (const r of c.rows) if (r) S.bin[r.bin.id] = r.bin.n; if (c.mach) { S.jar[c.c] = c.jar.n; S.mach[c.c] = [c.mach.in, c.mach.out]; } }
}
