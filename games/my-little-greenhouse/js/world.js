'use strict';
/* ---------- persistent state ---------- */
const SAVE_KEY = 'mlg_save_v1';
function newState() {
  return {
    v: 1, cash: 0, gems: 0, built: { gh0: 1, r0_0: 1, g0_0: 1, s0_1: 1 }, paid: {}, up: {}, hat: 'straw', hats: { straw: 1 }, town: 0, life: 0, all: {}, medal: {}, dog: 0, dogCash: 0, qv: QVER, q: 0, qb: null, qe: 0, rep: [0, 0, 0, 0, 0, 0], seen: {},
    st: { picked: 0, loaded: 0, served: 0, sold: [0, 0, 0, 0, 0], bricks: 0, bees: 0, deals: 0, packed: 0, shipped: 0, earned: 0, time: 0, made: 0, jars: 0, fed: 0, caught: 0, giant: 0, stocked: 0, rush: 0, gold: 0, calm: 0, star: 0, mole: 0, chest: 0 },
    jar: [0, 0, 0, 0, 0], mach: [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], shelf: [0, 0, 0, 0, 0], bin: {}, hop: [0, 0, 0, 0, 0], tr: [0, 0, 0, 0, 0], cr: [0, 0, 0, 0, 0], intake: [0, 0, 0, 0, 0], boxes: [0, 0, 0, 0, 0], pile: {}, offers: [], trucks: [], daily: { n: 0, last: '' }, chest: { d: '', n: 0, m: 0 }, last: Date.now(), rate: 0,
    set: { snd: 1, mus: 1, vib: 1, lang: LANG }, px: -1.7, pz: 18.2
  };
}
let S = newState();
const townK = (n = S.town) => 1 + n, townOf = (n = S.town) => TOWNS[n % TOWNS.length];
/* crops, icons and colours of the current town */
function applyTown() {
  const t = townOf(); t.crops.forEach((c, i) => { COLCROP[i] = c; }); Object.assign(PAL, t.pal);
  for (const b of BUILD) { const m = /^(bed|shelf|gh|press)_/.exec(b.icon); if (m) b.icon = m[1] + '_' + COLCROP[b.c]; }
  for (const k in UPG) { const u = UPG[k]; if (u.c !== undefined) u.icon = u.icon.split('_')[0] + '_' + COLCROP[u.c]; }
}
const has = id => !!S.built[id];
const lvl = k => S.up[k] || 0;
const perk = n => { const h = HATS.find(h => h.id === S.hat); let v = 0; if (h) for (const [k, a] of h.p) if (k === n) v += a; return v; };
const hatSet = () => HATSET * Math.max(0, Object.keys(S.hats).length - 1);        // the collection: percent on top of every price
function val(k) {
  let v = UPG[k].val(lvl(k));
  if (k === 'cap') v += perk('cap');
  else if (k === 'speed') v *= 1 + perk('speed') / 100;
  else if (k === 'wspeed' || k === 'aspeed' || k === 'kspeed' || k === 'pspeed') v *= 1 + perk('staff') / 100;
  else if (k.startsWith('grow')) v *= 1 + perk('grow') / 100;
  else if (k.startsWith('price')) v *= (1 + perk('price') / 100) * (1 + hatSet() / 100) * townK();
  return v;
}
const upCost = k => nice(UPG[k].cost(lvl(k)));
const colSeg = c => 1 + [1, 2, 3, 4, 5].filter(n => has(`e${c}_${n}`)).length;
const linked = c => has('sort') && (c === 0 || has('b' + c));
const tabsOf = c => { let n = 1; while (n < TABMAX && has(`s${c}_${n + 1}`)) n++; return n; }, shelfCap = c => TAB * tabsOf(c);   // stands in a shop, places on all of them
const openCols = () => [0, 1, 2, 3, 4].filter(c => has('gh' + c));
const soldAll = () => S.st.sold.reduce((a, b) => a + b, 0);
const reqOk = r => r === '@sold6' ? soldAll() >= 6 : r === '@ship1' ? S.st.shipped >= 1 : has(r);
const workersIn = c => { let n = 0; for (let i = 0; i < 12; i++) if (has(`w${c}_${i}`)) n++; return n; };
const tired = c => workersIn(c) > 5 && !has('m' + c);
const INTAKE_CAP = 80, BOX_CAP = 20, PER_BOX = 4;

function save() {
  keepStock();
  if (window.__noSave || W.title) return;
  S.last = Date.now(); S.px = player.x; S.pz = player.z;
  S.dogCash = W.dog ? W.dog.money : 0;
  S.trucks = W.trucks.map(t => t.job ? { job: t.job, got: t.got, st: t.st === 'load' ? 'load' : 'paid' } : null);
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* private mode */ }
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (!s || s.v !== 1) return false;
    const n = newState(), qv = s.qv || 1; S = Object.assign(n, s); S.st = Object.assign(newState().st, s.st); S.set = Object.assign(newState().set, s.set); if (LANGS.includes(S.set.lang)) LANG = S.set.lang; else S.set.lang = LANG; if (qv < 6) renewSave(); if (qv < 7) renewShop(); if (qv < 8) renewYard(); if (qv < 9) { S.px = 0; S.pz = 3; } if (qv < 10) renewTasks(); if (qv < 11 && (S.q === CHAP0[2] + 3 || S.q >= QUESTS.length)) S.qb = null; S.qv = QVER; applyTown(); return true;      // 9: the yard moved beside the shop
  } catch (e) { return false; }
}

/* saves from before the longer greenhouse and the washing line */
function renewSave() {
  const B = S.built; for (let c = 0; c < 5; c++) if (B['gh' + c]) {
    const e1 = B[`e${c}_1`], e2 = B[`e${c}_2`]; delete B[`e${c}_1`]; delete B[`e${c}_2`]; if (e2) B[`e${c}_3`] = 1; if (e1) B[`e${c}_2`] = 1; if (e1 || B[`r${c}_2`] || B[`r${c}_3`]) B[`e${c}_1`] = 1;
    if (B[`k${c}_0`]) B[`a${c}_0`] = 1; if (B[`s${c}_3`]) B[`a${c}_1`] = 1; if (B['m' + c]) B['h' + c] = 1;
  }
  S.px = -1.7; S.pz = 18.2;
}
/* saves from before the shop street */
function renewShop() {
  if (S.up.wspeed && !S.up.aspeed) S.up.aspeed = Math.min(UPG.aspeed.max, S.up.wspeed);      // stockers used to share the pickers' upgrade
  if (S.pz < 6.6) { S.px = Math.round(S.px / PITCH) * PITCH; S.pz = 7.2; }
}
/* saves from before the chapters: money on unfinished plots comes back */
function renewYard() {
  for (const k in S.paid) S.cash += S.paid[k]; S.paid = {}; if (S.pz > ghEnd(colSeg(0))) { S.px = -1.7; S.pz = 18.2; }
}
/* the list of tasks changed: go on from the first thing that is not done yet; everything before the last finished building counts as done */
function renewTasks() {
  let last = -1; QUESTS.forEach((q, i) => { if (q[0] === 'buy' && has(q[1])) last = i; });
  const did = (q, i) => q[0] === 'buy' ? has(q[1]) : i < last || (q[0] === 'up' ? lvl(q[1]) >= q[2] : (statOf(q) || 0) >= q[2]);
  let q = 0; while (q < QUESTS.length && did(QUESTS[q], q)) q++; S.q = q; S.qb = null; for (const c of CHAPS.slice(0, chapOf(q))) if (c.r.hat) S.hats[c.r.hat] = 1;
}

/* ?stage=5 in the address: straight to chapter 5 with everything the earlier chapters give; such a visit is never saved */
function jumpTo(n) {
  const set = S.set; S = newState(); S.set = set; n = clamp(n, 1, CHAPS.length); const give = id => { if (!BY[id] || has(id)) return; for (const r of BY[id].req) if (r[0] !== '@') give(r); S.built[id] = 1; };
  for (const q of QUESTS.slice(0, CHAP0[n - 1])) if (q[0] === 'buy') give(q[1]); else if (q[0] === 'up') S.up[q[1]] = Math.max(lvl(q[1]), q[2]); else if (q[0] === 'dog') S.dog = 1;
  S.q = CHAP0[n - 1]; if (n > 1) { Object.assign(S.st, { picked: 90, loaded: 90, served: 40 * n, bricks: 200, stocked: 60 }); S.st.sold[0] = 60 * n; for (const k of ['cap', 'speed', 'ccap', 'cspeed', 'price0', 'grow0', 'wspeed', 'aspeed', 'kspeed', 'hspeed']) S.up[k] = Math.min(UPG[k].max, Math.max(lvl(k), n - 1)); }
  if (n > 2) { S.st.shipped = 3 * n; S.st.deals = 3 * n; S.st.packed = 8 * n; S.rep = [2, 3, 1, 2, 1, 2].map(v => v + n - 3); }
  for (const c of CHAPS.slice(0, n - 1)) { S.gems += c.r.g; if (c.r.hat) S.hats[c.r.hat] = 1; } S.cash = [0, 60, 200, 350, 500, 700, 900, 2500, 2500, 4000, 9000, 2e4, 6e4, 2e5, 5e5, 2e6, 4e6][n - 1]; for (const c of openCols()) S.shelf[c] = Math.min(24, shelfCap(c)); applyTown();
}

/* ---------- runtime world ---------- */
const W = { cols: [], regs: [], tables: [], trucks: [], cust: [], cars: [], staff: [], pads: [], belts: [], bee: null, boost: 0, spawnT: 1.5, t: 0, focus: null, hold: 0, offerT: 0 };
let solids = [];
const NAV = { x0: -53, z0: -16.2, c: .5, w: 248, h: 118 };
NAV.b = new Uint8Array(NAV.w * NAV.h); NAV.g = new Float32Array(NAV.w * NAV.h); NAV.st = new Int32Array(NAV.w * NAV.h); NAV.from = new Int32Array(NAV.w * NAV.h); NAV.cl = new Int32Array(NAV.w * NAV.h); NAV.tick = 0;

function rebuildSolids() {
  const B = []; const add = (x0, z0, x1, z1) => B.push([x0, z0, x1, z1]);
  for (const c of openCols()) {
    const X0 = COLX[c], L = X0 - 9, Rr = X0 + 9, e = ghEnd(colSeg(c));
    add(L, -12.2, X0 - 1.6, -11.8); add(X0 + 1.6, -12.2, Rr, -11.8);           // shop front, door gap
    const near = d => openCols().some(k => COLX[k] === X0 + d);
    if (!near(-PITCH)) add(L - .15, -12, L + .15, 6); if (!c) { add(Rr - .15, -12, Rr + .15, GATE.z0); add(Rr - .15, GATE.z1, Rr + .15, 6); } else if (!near(PITCH)) add(Rr - .15, -12, Rr + .15, 6);
    add(L, 5.85, X0 - 2.2, 6.15); add(X0 + 2.2, 5.85, Rr, 6.15);               // low wall to the greenhouse
    add(L, Z.gh0 - .13, X0 - 2, Z.gh0 + .13); add(X0 + 2, Z.gh0 - .13, Rr, Z.gh0 + .13);
    add(L - .13, Z.gh0, L + .13, e); add(Rr - .13, Z.gh0, Rr + .13, e);
    add(L, e - .13, X0 - 2, e + .13); add(X0 + 2, e - .13, Rr, e + .13);
    for (let i = 0; i < 12; i++) if (has(`r${c}_${i}`)) { const p = rowPos(c, i), z = i < 2 ? Z.gh0 : p.z - .42; add(p.x - 3.05, z, p.x + 3.05, p.z + .42); add(X0 + p.side * BINX - .33, z, X0 + p.side * BINX + .33, p.z + .42); }
    for (const s of has('h' + c) ? [1, -1] : [1]) { const x = X0 + s * LINEX, k = (a, z0, b, z1) => add(Math.min(X0 + s * a, X0 + s * b), z0, Math.max(X0 + s * a, X0 + s * b), z1); k(LINEX - 1.5, Z.hop - .8, LINEX + 1.5, Z.hop + .85); k(LINEX - .55, Z.line1 - .98, LINEX + .55, Z.hop); k(LINEX - .95, 9.3, LINEX + .95, 11.5); k(LINEX - PALX - .76, PALZ - .64, LINEX - PALX + .76, PALZ + .64); k(6.6, 9.7, 8.1, 11.2); }
    add(X0 + 3.55, -11.9, X0 + 6.25, -10.95); if (has('f' + c)) add(X0 + CAFE.x - .5, CAFE.z - .5, X0 + CAFE.x + .5, CAFE.z + .5);   // pie case, guest table
    add(X0 - 7.4, 4.85, X0 - 5.25, 5.9);        // goods along the low wall
    for (let k = tabsOf(c); k--;) { const t = tabPos(c, k); add(t.x - .72, t.z - .79, t.x + .72, t.z + .79); }
    for (let i = 0; i < 2; i++) if (has(`g${c}_${i}`)) { const p = regPos(c, i); add(p.x - .5, p.z - 1.6, p.x + .5, p.z + 1.6); }
    if (has(`d${c}_1`)) add(X0 - 5.8, -11.9, X0 - 4, -10.95);
    if (has('j' + c)) { add(X0 + PRESS.x - .6, PRESS.z - 1.42, X0 + PRESS.x + .62, PRESS.z + 1.42); add(X0 + STAND.x - .66, STAND.z - 1.08, X0 + STAND.x + .66, STAND.z + 1.08); }
  }
  add(YARD.x0 + .5, YARD.z1 + .18, YARD.x1 + .1, YARD.z1 + .48); if (!has('gh2')) add(YARD.x1 - .15, -12, YARD.x1 + .15, 6);        // the fence around the truck yard
  if (W.guest) add(BAYX[0] - 1.1, Z.truck - 2.9, BAYX[0] + 1.1, Z.truck + 2.85);
  if (has('m3')) add(VAN.x - 1.05, VAN.z - 2.3, VAN.x + 1.05, VAN.z + 2.3);
  if (has('sort')) {
    add(BIN.x - 1.35, BIN.z - 1, BIN.x + 1.35, BIN.z + 1); add(4.8, Z.belt - .46, BIN.x - 1.3, Z.belt + .46);      // the bin and the conveyor from the washer
    TABLES.forEach((t, i) => { if (i === 0 || has('tb' + i)) add(t[0] - 1.05, t[1] - .55, t[0] + 1.05, t[1] + .55); });
    for (const c of openCols()) add(palX(c) - .65, Z.pal - .5, palX(c) + .65, Z.pal + .5);
    BAYX.forEach((x, i) => { if (i === 0 || has('t' + i)) add(x - 1.1, Z.truck - 2.9, x + 1.1, Z.truck + 2.85); });
  }
  solids = B;
  const N = NAV, r = .27; N.b.fill(0);
  for (const s of B) {
    const i0 = Math.max(0, Math.ceil((s[0] - r - N.x0) / N.c)), i1 = Math.min(N.w - 1, Math.floor((s[2] + r - N.x0) / N.c));
    const j0 = Math.max(0, Math.ceil((s[1] - r - N.z0) / N.c)), j1 = Math.min(N.h - 1, Math.floor((s[3] + r - N.z0) / N.c));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) N.b[j * N.w + i] = 1;
  }
}
function navCell(x, z) {
  const N = NAV; let i = clamp(Math.round((x - N.x0) / N.c), 0, N.w - 1), j = clamp(Math.round((z - N.z0) / N.c), 0, N.h - 1);
  if (!N.b[j * N.w + i]) return j * N.w + i;
  let best = -1, bd = 1e9;
  for (let r = 1; r < 9 && best < 0; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
    if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= N.w || q >= N.h || N.b[q * N.w + p]) continue;
    const d = dist2(N.x0 + p * N.c, N.z0 + q * N.c, x, z); if (d < bd) { bd = d; best = q * N.w + p; }
  }
  return best < 0 ? j * N.w + i : best;
}
function los(ax, az, bx, bz) {
  const N = NAV, d = dist(ax, az, bx, bz), n = Math.ceil(d / .22);
  for (let k = 1; k < n; k++) { const x = lerp(ax, bx, k / n), z = lerp(az, bz, k / n); const i = Math.round((x - N.x0) / N.c), j = Math.round((z - N.z0) / N.c); if (i < 0 || j < 0 || i >= N.w || j >= N.h || N.b[j * N.w + i]) return false; }
  return true;
}
const heapI = [], heapF = [];
function hpush(i, f) { let k = heapI.length; heapI.push(i); heapF.push(f); while (k) { const p = (k - 1) >> 1; if (heapF[p] <= f) break; heapI[k] = heapI[p]; heapF[k] = heapF[p]; k = p; } heapI[k] = i; heapF[k] = f; }
function hpop() {
  const r = heapI[0], i = heapI.pop(), f = heapF.pop(), n = heapI.length; if (!n) return r;
  let k = 0; for (; ;) { let c = 2 * k + 1; if (c >= n) break; if (c + 1 < n && heapF[c + 1] < heapF[c]) c++; if (heapF[c] >= f) break; heapI[k] = heapI[c]; heapF[k] = heapF[c]; k = c; } heapI[k] = i; heapF[k] = f; return r;
}
function findPath(ax, az, bx, bz) {
  if (dist2(ax, az, bx, bz) < .04) return [{ x: bx, z: bz }];
  if (los(ax, az, bx, bz)) return [{ x: bx, z: bz }];
  const N = NAV, s = navCell(ax, az), g = navCell(bx, bz), gi = g % N.w, gj = (g / N.w) | 0, T = ++N.tick;
  heapI.length = heapF.length = 0; N.g[s] = 0; N.st[s] = T; N.from[s] = -1; hpush(s, 0);
  let ok = false, guard = 0;
  while (heapI.length && guard++ < 30000) {
    const u = hpop(); if (u === g) { ok = true; break; } if (N.cl[u] === T) continue; N.cl[u] = T;
    const i = u % N.w, j = (u / N.w) | 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b) continue; const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= N.w || q >= N.h) continue;
      const v = q * N.w + p; if (N.b[v] && v !== g || N.cl[v] === T) continue; if (a && b && (N.b[j * N.w + p] || N.b[q * N.w + i])) continue;
      const c = N.g[u] + (a && b ? 1.4142 : 1); if (N.st[v] === T && N.g[v] <= c) continue;
      N.st[v] = T; N.g[v] = c; N.from[v] = u; const dx = Math.abs(p - gi), dz = Math.abs(q - gj); hpush(v, c + Math.max(dx, dz) + .4142 * Math.min(dx, dz));
    }
  }
  if (!ok) return [{ x: bx, z: bz }];
  const raw = []; for (let u = g; u >= 0; u = N.from[u]) raw.push({ x: N.x0 + (u % N.w) * N.c, z: N.z0 + ((u / N.w) | 0) * N.c }); raw.reverse();
  raw[raw.length - 1] = { x: bx, z: bz };
  const out = []; let cx = ax, cz = az, k = 0;
  while (k < raw.length) { let n = k; for (let m = Math.min(raw.length - 1, k + 40); m > k; m--) if (los(cx, cz, raw[m].x, raw[m].z)) { n = m; break; } out.push(raw[n]); cx = raw[n].x; cz = raw[n].z; k = n + 1; }
  return out;
}
/* push a circle out of the solids */
function collide(a, r) {
  for (const s of solids) {
    if (a.x + r < s[0] || a.x - r > s[2] || a.z + r < s[1] || a.z - r > s[3]) continue;
    const nx = clamp(a.x, s[0], s[2]), nz = clamp(a.z, s[1], s[3]); let dx = a.x - nx, dz = a.z - nz; const d = Math.hypot(dx, dz);
    if (d > r) continue;
    if (d > 1e-5) { a.x = nx + dx / d * r; a.z = nz + dz / d * r; }
    else { const l = a.x - s[0], q = s[2] - a.x, t = a.z - s[1], b = s[3] - a.z, m = Math.min(l, q, t, b); if (m === l) a.x = s[0] - r; else if (m === q) a.x = s[2] + r; else if (m === t) a.z = s[1] - r; else a.z = s[3] + r; }
  }
}

/* ---------- fruit slots on a bed, local to the row ---------- */
const SLOTS = {
  tomato: [], strawberry: [], pepper: [], eggplant: [], pineapple: [], pumpkin: [], corn: [], mushroom: [], watermelon: []
};
const PLANTX = { tomato: 5, strawberry: 6, pepper: 5, eggplant: 5, pineapple: 5, pumpkin: 5, corn: 5, mushroom: 5, watermelon: 5 };
(function () {
  for (let i = 0; i < 10; i++) {
    const p = Math.floor(i / 2), s = i % 2 ? 1 : -1, x5 = -2.4 + 1.2 * p;
    SLOTS.tomato.push([x5 + s * .2, .58 + (i * 5 % 4) * .27, .27]);
    SLOTS.strawberry.push([-2.65 + i * .589, i % 2 ? .22 : .62, i % 2 ? .56 : .36]);
    SLOTS.pepper.push([x5 + s * .25, .62 + (i % 4) * .15, .3]);
    SLOTS.eggplant.push([x5 + s * .27, .5 + (i % 4) * .16, .33]);
    SLOTS.pineapple.push([x5 + s * .29, .5, s > 0 ? .2 : .05]);
    SLOTS.pumpkin.push([x5 + s * .3, .42, s > 0 ? .24 : .1]);
    SLOTS.watermelon.push([x5 + s * .29, .42, s > 0 ? .1 : .24]);
    SLOTS.corn.push([x5 + s * .17, .82 + (i % 4) * .17, .15]);
    SLOTS.mushroom.push([x5 + s * .29, .41, s > 0 ? .22 : .02]);
  }
})();
/* the harvest crate at the end of a bed, the hopper of the washing line, finished crates, wagons */
const BINX = 2.27;
function gridSlot(i, nx, nz, dx, dz, dy, o) { const k = i % (nx * nz), l = (i / (nx * nz)) | 0; o.x = (k % nx - (nx - 1) / 2) * dx + (l & 1 ? .05 : 0); o.z = (((k / nx) | 0) - (nz - 1) / 2) * dz + (l & 1 ? .04 : 0); o.y = l * dy; return o; }
function binSlotR(r, i, o) { gridSlot(i, 2, 3, .27, .26, .2, o); o.x += r.bin.x; o.z += r.z; o.y += .3; return o; }
function hopSlot(L, i, o) { const k = Math.min(i, 59), l = (k / 15) | 0; gridSlot(k, 5, 3, .4, .36, .2, o); o.x = o.x * [.62, .84, 1.02, .78][l] + L.x; if (l > 2) o.z *= .8; o.z += Z.hop; o.y += .72; return o; }
function palSlot(L, i, o) { gridSlot(i, 2, 2, .7, .56, .37, o); o.x += L.px; o.z += L.pz; o.y += .17; return o; }
function wagSlot(i, o) { return gridSlot(i, 3, 4, .3, .3, .21, o); }
/* fruit i on stand k of shop c: twelve on the tray, six more heaped on top */
function tabSlot(c, k, i, o) {
  const p = tabPos(c, k), up = i >= 12, j = up ? i - 12 : i, m = up ? 3 : 4, r = (j / m) | 0;
  o.x = p.x + (r - (up ? .5 : 1)) * .4; o.y = .48 + (up ? CROPS[COLCROP[c]].h * .72 : 0); o.z = p.z + ((m - 1) / 2 - j % m) * .345; return o;
}
function jarSlot(c, i, o) { const r = (i / 5) | 0; o.x = COLX[c] + STAND.x + .42 - r * .4; o.y = .35 + r * .28; o.z = STAND.z + (2 - i % 5) * .395; return o; }
function traySlot(c, i, o) { o.x = COLX[c] + PRESS.x + (((i / 2) | 0) % 3 - 1) * .34; o.y = .73 + ((i / 6) | 0) * .4; o.z = PRESS.z - .8 - (i % 2) * .36; return o; }
function binSlot(i, o) { o.x = BIN.x + (i % 6 - 2.5) * .37; o.z = BIN.z + (((i / 6) | 0) % 4 - 1.5) * .4; o.y = .2 + ((i / 24) | 0) * .24; return o; }
function boxSlot(c, i, o) { o.x = palX(c) + (i % 2 - .5) * .66; o.z = Z.pal + (((i / 2) | 0) % 2 - .5) * .54; o.y = .17 + ((i / 4) | 0) * .465; return o; }
function bedSlot(i, o) { o.x = (i % 3 - 1) * .66; o.z = -2.35 + (((i / 3) | 0) % 6) * .54; o.y = .72 + ((i / 18) | 0) * .465; return o; }
function cartSlot(i, o) { o.x = (i % 3 - 1) * .34; o.z = (((i / 3) | 0) % 5 - 2) * .31; o.y = .34 + ((i / 15) | 0) * .24; return o; }

/* the stands of a shop: fruit on each (t), on its way there (ti), wobble (b), age (bt), places for customers on the outer side */
function makeShelf(c) {
  const n = tabsOf(c), z = v => Array(TABMAX).fill(v), h = { t: z(0), ti: z(0), b: z(0), bt: z(9), spots: [], get n() { let s = 0; for (const v of this.t) s += v; return s; }, get inc() { let s = 0; for (const v of this.ti) s += v; return s; } };
  for (let i = Math.min(S.shelf[c] || 0, shelfCap(c)); i-- > 0;) h.t[i % n]++;
  for (let k = 0; k < TABMAX; k++) { const p = tabPos(c, k); for (const r of k < 4 ? [0, 1] : [0]) for (const q of [-.4, .4]) h.spots.push({ k, r, x: p.x + p.sd * (1.35 + r * .95), z: p.z + q, who: null }); }
  return h;
}
function makeCol(c, instant) {
  const X0 = COLX[c], col = {
    c, crop: COLCROP[c], x: X0, rows: [], born: instant ? 9 : 0, segBorn: Array(MAXSEG).fill(instant ? 9 : 0), lines: [], shelf: makeShelf(c), tabs: Array.from({ length: TABMAX }, (_, k) => tabPos(c, k)), regs: [], foreman: null,
    cart: { c, x: X0, z: Z.hop, v: 0, st: 'idle', w: [0, 0, 0], inb: [0, 0, 0], tl: [0, 0, 0], side: 1, wt: 0, tm: 0, lin: 0, jam: 0, chf: 0, roll: 0, jig: { x: 0, v: 0 }, cur: null, zt: 99 }
  };
  { let n = instant ? S.tr[c] || 0 : 0; const q = Math.ceil(val('ccap') / wagons()); for (let i = 0; i < wagons(); i++) { col.cart.w[i] = Math.min(q, n); n -= col.cart.w[i]; } }
  W.cols[c] = col; makeLine(c, 1, instant); return col;
}
function makeRow(c, i, instant) {
  const p = rowPos(c, i), crop = COLCROP[c], r = { c, i, x: p.x, z: p.z, side: p.side, crop, born: instant ? 9 : 0, slots: SLOTS[crop].map((s, k) => ({ x: p.x + s[0], y: s[1], z: p.z + s[2], g: !S.st.picked && k % 4 ? 1 : instant || i === 0 ? rnd(.5, 1.2) : rnd(0, .55), pop: 9, res: null })), worker: null, ru: Array.from({ length: PLANTX[crop] }, () => ({ x: 0, v: 0 })) };
  const np = PLANTX[crop]; for (const f of r.slots) f.ru = r.ru[clamp(Math.round((f.x - p.x + (np === 6 ? 2.6 : 2.4)) / (np === 6 ? 1.04 : 1.2)), 0, np - 1)];
  const id = c + '_' + i; r.bin = { id, x: COLX[c] + p.side * BINX, n: Math.min(BIN_CAP, S.bin[id] || 0), inc: 0, bump: 0 };
  W.cols[c].rows[i] = r; return r;
}
/* washing line: hopper, belt through the washer, crates on a pallet */
function makeLine(c, side, instant) {
  const col = W.cols[c], x = COLX[c] + side * LINEX, first = side > 0; const L = { c, side, x, px: x - side * PALX, pz: PALZ, n: first && instant ? Math.min(HOP_CAP, S.hop[c]) : 0, inc: 0, belt: [], cur: 0, cinc: 0, crates: first && instant ? Array(Math.min(PAL_CAP, Math.ceil(S.cr[c] / PER_CRATE))).fill(PER_CRATE) : [], slide: 0, sn: 0, feed: 0, idle: 0, work: 0, spin: 0, bump: 0, hb: 0, pb: 0, born: instant ? 9 : 0 };
  col.lines.push(L); return L;
}
const ROLE = {
  picker: { shirt: '#ff8fc7', pants: '#4a78d0', bib: '#5b9df0', hat: 'cap', hatc: '#ff5a4a' },
  cashier: { shirt: '#ffe27a', pants: '#5a5f74', apron: '#ef4638', hat: 'visor', hatc: '#ef4638' },
  stocker: { shirt: '#a8e07a', pants: '#5a5f74', apron: '#3fa24a', hat: 'cap', hatc: '#3fa24a' },
  cook: { shirt: '#ffffff', pants: '#5a5f74', apron: '#ff9a3c', hat: 'chef', hatc: '#ffffff' },
  foreman: { shirt: '#ffffff', pants: '#3f4a6b', tie: '#ef4638', hat: 'boss', hatc: '#8a5a3a' },
  packer: { shirt: '#9be3c9', pants: '#5a5f74', apron: '#2fa98a', hat: 'cap', hatc: '#2fa98a' },
  loader: { shirt: '#ffb066', pants: '#5a5f74', bib: '#ff7a2e', hat: 'hard', hatc: '#ffcf3f' },
  logist: { shirt: '#cfe0ff', pants: '#3f4a6b', tie: '#5b6fe0', hat: 'hard', hatc: '#6fb0ff' }
};
const RACLOOK = { shirt: '#98a2ae', pants: '#7c8692', apron: '#eef1f4', head: 'rac_head', tail: 'rac_tail' };
const SKINS = ['#ffd7b0', '#f6c08f', '#d99a68', '#a86f48', '#7f5236', '#ffe3c8'];
function actor(o) {
  return Object.assign({ x: 0, z: 0, y: 0, ang: 0, px: 0, pz: 0, spd: 0, mv: 0, phase: rnd(TAU), stack: [], sx: { x: 0, v: 0 }, sz: { x: 0, v: 0 }, sq: { x: 0, v: 0 }, act: 0, actT: 0, hop: 0, born: 0, path: null, pi: 0, idle: rnd(9), skin: pick(SKINS), t: 0 }, o, { px: o.x || 0, pz: o.z || 0 });
}
function makeStaff(role, x, z, o) { const a = actor(Object.assign({ role, look: ROLE[role], x, z, state: 'idle' }, o)); W.staff.push(a); return a; }

/* the kitchen of a shop: press + stand for jars */
function makeMach(c, instant) {
  const col = W.cols[c], X0 = COLX[c], [a, b] = S.mach[c]; col.mach = { x: X0 + PRESS.x, z: PRESS.z, in: a, inb: 0, out: b, prog: 0, born: instant ? 9 : 0, bump: 0, work: 0 };
  col.jar = { x: X0 + STAND.x, z: STAND.z, n: S.jar[c], inc: 0, bump: 0, born: instant ? 9 : -.35, spots: [[1.5, .4], [1.5, -.4], [1.5, 1.2], [1.5, -1.2], [2.3, 0], [2.3, .9]].map(([x, z]) => ({ x: X0 + STAND.x + x, z: STAND.z + z, who: null })) };
}
/* a round table where guests eat what they bought and leave a tip */
function makeCafe(c, instant) {
  const id = 'f' + c, x = COLX[c] + CAFE.x, z = CAFE.z; if (!S.pile[id]) S.pile[id] = { v: 0, n: 0 };
  const f = W.cols[c].cafe = { c, x, z, born: instant ? 9 : 0, bump: 0, pile: { d: S.pile[id], x, z, tb: 1 } };
  f.seats = [[0, -1.1], [-1.1, .05], [1.1, .05]].map(([a, b]) => ({ x: x + a, z: z + b, who: null, f }));
}
/* create everything that belongs to a buildable */
function applyBuild(id, instant) {
  const b = BY[id], born = instant ? 9 : 0;
  if (id === 'gh0' || (b && b.kind === 'gh')) {
    const c = b ? b.c : 0; if (!b || instant) { /* starting parts */ }
    Object.assign(S.built, { ['r' + c + '_0']: 1, ['g' + c + '_0']: 1, ['s' + c + '_1']: 1 });
    makeCol(c, instant); makeRow(c, 0, instant); makeReg(c, 0, instant); return;
  }
  const c = b.c, col = W.cols[c];
  switch (b.kind) {
    case 'row': makeRow(c, b.i, instant); break;
    case 'worker': { const r = col.rows[b.i]; r.worker = makeStaff('picker', r.x - r.side * .5, r.z + 1.0, { row: r, c, born }); break; }
    case 'cashier': { const g = col.regs[b.i]; g.cashier = makeStaff('cashier', g.cx, g.cz, { reg: g, c, born, ang: -g.sd * Math.PI / 2 }); break; }
    case 'reg': makeReg(c, b.i, instant); break;
    case 'stocker': makeStaff('stocker', col.x + (b.i ? -1.5 : 1.5), 3.3, { c, i: b.i, born }); break;
    case 'wash': makeLine(c, -1, instant); break;
    case 'shelf': col.shelf.bt[b.n - 1] = born; break;
    case 'expand': col.segBorn[b.n - 1] = born; break;
    case 'manager': col.foreman = makeStaff('foreman', col.x + 1.9, ghEnd(colSeg(c)) - 2, { c, born }); break;
    case 'decor': (col.decor = col.decor || [])[b.n] = { born }; break;
    case 'sort': W.sortBorn = born; makeTable(0, instant); makeTruck(0, instant); if (!instant) for (const k of W.cols) if (k) k.lines[0].ny = 9; break;   // the next crate goes straight to the yard
    case 'mach': makeMach(c, instant); break;
    case 'cafe': makeCafe(c, instant); break;
    case 'town': break;
    case 'cook': col.cook = makeStaff('cook', col.x + PRESS.x + 1.75, PRESS.z - 1.9, { c, born }); break;
    case 'table': makeTable(b.i, instant); break;
    case 'truck': makeTruck(b.i, instant); break;
    case 'packer': { const t = W.tables[b.i]; t.packer = makeStaff('packer', t.x, t.z + 1.15, { table: t, born, ang: Math.PI }); break; }
    case 'loader': makeStaff('loader', palX(b.i), Z.pal - 1.8, { born, i: b.i }); break;
    case 'logist': W.logist = makeStaff('logist', 24.6, -3, { born }); break;
    case 'belt': W.beltBorn = W.beltBorn || {}; W.beltBorn[c] = born; break;
  }
}
function makeReg(c, i, instant) {
  const p = regPos(c, i), id = `${c}_${i}`; if (!S.pile[id]) S.pile[id] = { v: 0, n: 0 };
  /* cx,cz: the cashier's place, fx,fz: the first customer, tx,tz: the till */
  W.cols[c].regs[i] = { c, i, id, x: p.x, z: p.z, sd: p.sd, cx: p.x + p.sd * 1.15, cz: p.z - .25, fx: p.x - p.sd * 1.18, fz: p.z - .4, tx: p.x + p.sd * .08, tz: p.z - .8, q: [], cashier: null, t: 0, born: instant ? 9 : 0, pile: { d: S.pile[id], x: p.x, z: p.z + 2.5 }, blink: 0 }; W.regs = W.cols.flatMap(k => k ? k.regs.filter(Boolean) : []);
}
function makeTable(i, instant) { W.tables[i] = { i, x: TABLES[i][0], z: TABLES[i][1], n: 0, inc: 0, crop: -1, prog: 0, packer: null, born: instant ? 9 : 0, bump: 0 }; }
const TRUCKC = ['#5b9df0', '#ff7a5c', '#57bd6a'];
function makeTruck(i, instant) { if (!i && W.guest) { W.trucks[0] = W.guest; W.guest = null; return; } W.trucks[i] = { i, bx: BAYX[i], x: BAYX[i], z: Z.truck, ang: Math.PI, st: 'idle', job: null, got: 0, inc: 0, s: 0, v: 0, col: TRUCKC[i], born: instant ? 9 : 0, roll: 0, jig: { x: 0, v: 0 }, away: 0 }; }

/* the first truck arrives before there is a yard: it waits by the road and shows what comes next */
function guestTruck(parked) {
  makeTruck(0, parked); const t = W.guest = W.trucks[0]; W.trucks = []; if (!parked) Object.assign(t, { st: 'back', x: -8, z: Z.lane, ang: Math.PI / 2, v: 10, born: 9 });
}
function bootWorld() {
  W.guest = null; W.chap = undefined; W.star = W.moles = W.toss = W.low = null; W.lowT = 120; W.gold = null; W.goldT = undefined; W.inc = [0, 0, 0, 0, 0]; W.boxInc = [0, 0, 0, 0, 0];
  W.cols = []; W.regs = []; W.tables = []; W.trucks = []; W.cust = []; W.staff = []; W.belts = []; W.pads = []; W.logist = null; W.beltBorn = {}; W.cars = []; W.sortBorn = 9; W.dog = null; W.trip = null; W.rac = null; W.giant = null; if (S.dogCash) { S.cash += S.dogCash; S.dogCash = 0; }
  if (!S.pile.dock) S.pile.dock = { v: 0, n: 0 };
  applyBuild('gh0', true);
  for (const b of BUILD) if (has(b.id)) try { applyBuild(b.id, true); } catch (e) { delete S.built[b.id]; }   // a damaged save must never stop the game
  S.trucks.forEach((t, i) => { if (t && t.job && W.trucks[i]) { if (t.st === 'load') Object.assign(W.trucks[i], { job: t.job, got: t.got, st: 'load' }); else { S.pile.dock.v += t.job.pay; S.pile.dock.n += 20; } } });
  if (!has('sort') && BY.sort.req.every(reqOk)) guestTruck(true); rebuildSolids();
  Object.assign(player, { x: S.px, z: S.pz, px: S.px, pz: S.pz, stack: [], born: 9 }); collide(player, .35);
  refreshPads(true);
}
function refreshPads(quiet) {
  for (const b of BUILD) {
    if (has(b.id) || W.pads.some(p => p.b === b) || !b.req.every(reqOk)) continue;
    W.pads.push({ b, born: quiet ? 9 : -.25 * W.pads.filter(p => p.born < 0).length, pay: 0, stand: 0, tick: 0, bump: 0 });
    if (!quiet && b.id === 'sort') { guestTruck(); rebuildSolids(); focusOn(BAYX[0] + 1, Z.truck - 1, 5.2, { x: b.pos().x, z: b.pos().z, t: 1.5, k: 0 }); uiEvent('guest'); }
    else if (!quiet && b.big) focusOn(b.pos().x, b.pos().z, 1.6);
  }
  W.pads = W.pads.filter(p => !has(p.b.id));
}
function focusOn(x, z, t, next) { W.focus = { x, z, t, k: 0, next }; }
const player = actor({ x: 0, z: 18, skin: '#ffd7b0', look: { shirt: '#ffffff', pants: '#2f7fd8', bib: '#3f97f0', hat: 'straw', hatc: '#ef4638' }, me: true });
