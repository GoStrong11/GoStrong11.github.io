'use strict';
/* ---------- turns the simulation into a picture ---------- */
const pop = (t, d = 0, dur = .75) => t > d + dur ? 1 : t <= d ? 0 : ease.outElastic((t - d) / dur);
const D = R.draw;
const Q = R.rect, put = R.put;
let T = 0, DT = 0;

/* ---------- people ---------- */
function drawActor(a) {
  if (!R.visible(a.x, a.z, 2)) return;
  const L = a.look, run = clamp(a.spd / 2.6, 0, 1), ph = a.phase, sn = Math.sin(ph), carry = a.trolley ? a.tk < .5 : a.stack.length > 0, k = (a.tall || 1) * pop(a.born, 0, .6), q = clamp(a.sq.x, -.09, .09);
  if (k <= .01) return;
  const bob = Math.abs(sn) * .09 * run + Math.sin(a.idle * 2.6) * .012 * (1 - run), hop = Math.sin(a.hop * Math.PI) * .5;
  const st = a.sit || 0; X.at(a.x, a.y + hop + st * .03, a.z).ry(a.ang).s(k * (1 + q * .9), k * (1 - q * 1.7), k * (1 + q * .9)).rx(run * (carry ? .03 : .13));
  const skin = a.skin, act = a.actT > 0 ? a.act : 0;
  for (const s of [-1, 1]) {
    X.push().t(s * .115, .42 + bob * .4, 0).rx(-s * sn * .95 * run * (1 - st) - 1.38 * st); D('leg', L.pants); X.t(0, -.36, 0); D('shoe', '#4a4152'); X.pop();
  }
  X.push().t(0, .4 + bob, 0).ry(-sn * .16 * run).rz(Math.cos(ph) * .05 * run); D('torso', L.shirt);
  if (L.bib) D('bib', L.bib); if (L.apron) D('apron', L.apron); if (L.tie) D('tie', L.tie); if (L.tail) { X.t(0, .1, -.2).ry(Math.sin(T * (run > .3 ? 13 : 5)) * .35).rx(-.75 + st * .5); D(L.tail); } X.pop();
  for (const s of [-1, 1]) {
    X.push().t(s * .225, .93 + bob, 0);
    if (act === 3 && s > 0) X.rz(.25).rx(-1.9);
    else if (act === 7) s > 0 ? X.rx(-1.25 + Math.sin(a.idle * 5) * .08) : X.rz(-.1).rx(-.35);   // watering
    else if (act === 4 && carry && s > 0) X.rz(-.35).rx(-1.75 - .4 * Math.max(0, Math.sin(a.idle * 9)));
    else if (act === 6) s > 0 || !carry ? X.rz(-s * .1).rx(-1.75 + Math.sin(a.idle * 15 + s) * .22) : X.rz(.06).rx(-1.4);   // tugging a fruit off
    else if (carry) X.t(0, 0, .1).rz(-s * .06).rx(-1.4 + sn * .05 * run + (act === 1 && s > 0 ? -.45 : 0));
    else if (act === 5) X.rz(s * .2).rx(-1.45 + s * sn * .4);        // sneaking on tiptoe
    else if (act === 2) X.rz(-s * .12).rx(-1.0 + Math.sin(T * 17 + s) * .35);
    else if (act === 1) X.rx(-1.75);
    else if (act === 4) { const m = Math.max(0, Math.sin(a.idle * 5.2)); s > 0 ? X.rz(-.3 * m).rx(-1.05 - 1.15 * m) : X.rz(.1).rx(-.95); }   // eating
    else X.rz(s * (.16 + (1 - run) * .05)).rx(s * sn * 1.05 * run + Math.sin(a.idle * 1.8 + s) * .05);
    D('arm', L.shirt); X.t(0, -.36, 0); D('hand', skin); if (act === 3 && s > 0) { X.t(0, -.06, .04).rx(1.6); D(a.role === 'logist' ? 'clip' : 'megaphone'); } if (act === 7 && s > 0) { X.t(0, -.1, .1).rx(1.25).ry(-Math.PI / 2).rz(-.55).s(.8); D('can'); } X.pop();
  }
  X.push().t(0, 1.27 + bob * 1.15, .01).rx(run * -.06 + (act === 2 ? .22 : act === 4 ? .1 + Math.sin(a.idle * 10.4) * .05 : 0)).ry(carry || run > .2 ? 0 : Math.sin(a.idle * .8) * .35).rz(sn * .035 * run + (a.state === 'dizzy' ? Math.sin(T * 7) * .3 : 0)); D(L.head || 'head', skin);
  const hat = a.me ? S.hat : L.hat; if (a.hair && (!hat || hat === 'crown')) D('hair_' + a.hair, a.hairc); if (hat) { X.t(0, clamp(a.sq.x * .8, 0, .1), 0); D('hat_' + hat, L.hatc); } X.pop();
  if (a.trolley) { X.at(a.x, 0, a.z).ry(a.ang).t(lerp(0, .62, a.tk), 0, lerp(.8, .16, a.tk)).rz(Math.sin(T * 31 + a.phase) * .012 * run).s(clamp(k * 1.05, 0, 1)); D('trolley'); }
  for (let i = 0; i < a.stack.length; i++) {
    const it = a.stack[i]; if (!it.on) continue; stackPos(a, i, V); const e = it.k < 1 ? 1 + Math.sin(it.k * Math.PI) * .28 : 1, tl = Math.pow(i + 1, .6) * .012;
    X.at(V.x, V.y + (a.trolley ? Math.abs(sn) * .02 * run : bob + hop), V.z).ry(a.ang + (a.trolley ? i * 1.9 : 0)); if (!a.trolley) X.rx(clamp((a.sx.x * Math.sin(a.ang) + a.sz.x * Math.cos(a.ang)) * -tl, -.4, .4)).rz(clamp((a.sx.x * Math.cos(a.ang) - a.sz.x * Math.sin(a.ang)) * tl, -.4, .4)).s(e, 2 - e, e); drawItem(it.t);
  }
}
const crateFruit = (crop, n, y = .15) => { for (let i = 0; i < n; i++) { X.push().t((i % 2 - .5) * .28, y, ((i >> 1) - .5) * .22).ry(i * 1.9).s(.92); D(crop); X.pop(); } };
function drawItem(t) { if (t[0] === 'C') { D('ccrate'); crateFruit(COLCROP[+t[1]], +t[2]); } else if (t.startsWith('box')) D('box', CROPS[COLCROP[+t[3]]].c); else D(t); }

/* ---------- scenery ---------- */
const DECO = [];
(function () {
  let n = 0; const h = () => hash(++n * 1.37);
  const add = (m, x, z, s, c) => DECO.push({ m, x, z, s, a: h() * TAU, c });
  for (let i = 0; i < 380; i++) {
    const x = -62 + h() * 142, z = -34 + h() * 92, k = h();
    if (z > -25.4 && z < -11) continue; if (z < -25.4 && z > -36 && Math.abs((x + 60) % 14 - 7) < 4.6) continue;
    if (Math.abs(x) < 10.6 && z > -13 && z < 42) continue; if (k < .3 && x > 9 && x < 29.6 && z < 13.6) continue;
    const m = k < .16 ? 'tree1' : k < .3 ? 'tree2' : k < .46 ? 'bush' : k < .52 ? 'rock' : k < .74 ? 'flower' : 'tuft';
    if ((m[0] === 't' && m !== 'tuft') && Math.abs(Math.abs(x) - 10) < 2.4) continue;
    add(m, x, z, .8 + h() * .5, pick(['#ffffff', '#ffd0e4', '#fff0a8', '#ffb3b3', '#cdb8ff']));
  }
  for (let i = 0; i < 70; i++) { const k = h(), x = -9 + h() * 18, z = 20.4 + h() * 26; if (Math.abs(x) < 1.4 && k < .5) continue; add(k < .12 ? 'bush' : k < .18 ? 'rock' : k < .5 ? 'flower' : 'tuft', x, z, .8 + h() * .5, pick(['#ffffff', '#ffd0e4', '#fff0a8', '#ffb3b3', '#cdb8ff'])); }
  for (let i = 0; i < 70; i++) add(i % 3 ? 'tuft' : 'flower', (i % 2 ? 1 : -1) * (9.6 + h() * .9), 15 + h() * 22, .7 + h() * .4, '#ffffff');
})();
const BLOBS = []; for (let i = 0; i < 46; i++) BLOBS.push([-64 + hash(i * 3.1) * 148, -34 + hash(i * 5.7) * 96, 3 + hash(i * 7.9) * 6, hash(i) * 6]);
const themed = (m, k) => { const d = townOf().deco[m]; return d ? d[Math.floor(hash(k * 7.3) * d.length)] : m; };
function decoHidden(x, z) {
  if (x > YARD.x0 - .8 && x < YARD.x1 + 1 && z > -13 && z < YARD.z1 + 1.1) return true;
  for (const c of [0, 1, 2, 3, 4]) if (Math.abs(x - COLX[c]) < (c ? 10.4 : 9.7)) {
    if (!has('gh' + c)) { if (z > 5.4 && z < 8.8) return true; continue; } const n = colSeg(c); if (z > -12.6 && z < ghEnd(n) + (n < MAXSEG && has(`w${c}_0`) ? 4.2 : .5)) return true;
  }
  return false;
}
function drawOutdoors() {
  for (const b of BLOBS) if (R.visible(b[0], b[1], b[2])) { X.at(b[0], 0, b[1]).ry(b[3]).s(b[2], 1, b[2] * .7); D('blob', PAL.grass2); }
  // north street
  Q(2, -78, Z.roadN0 - .5, 98, Z.roadN1 + .5, '#c9c4bc'); Q(3, -78, Z.roadN0, 98, Z.roadN1, PAL.road); Q(2, -78, Z.roadN1 + .5, 98, Z.walk1, PAL.walk);
  for (let x = -78; x < 98; x += 4) if (Math.abs(x - player.x) < 34) { if (!W.cols.some(c => c && x + 2 > c.x - 2.3 && x < c.x + 2.3)) Q(4, x, -20.62, x + 2, -20.38, '#f4efe6'); Q(3, x, Z.roadN1 + .5, x + .08, Z.walk1, '#c1b4a2'); }
  for (let i = 0; i < 11; i++) { const x = -56 + i * 14; put(themed(['house1', 'house2', 'house3'][i % 3], i), x, 0, -30.5, 0, 1); put('lamp', x + (i === 5 ? 11.2 : 6.4), 0, -16, 0, 1); }
  for (const c of W.cars) { const y = .0, a = c.d > 0 ? Math.PI / 2 : -Math.PI / 2, b = Math.sin(T * 13 + c.x) * .012; put(c.m, c.x, y + b, c.z, a, 1, c.c); const w = c.m === 'bus' ? [1.0, 2.5] : c.m === 'van' ? [.84, 1.4] : [.76, 1.15]; for (const s of [-1, 1]) for (const f of [-1, 1]) { X.at(c.x, 0, c.z).ry(a).t(s * w[0], .37, f * w[1]).rx(c.roll).s(.84); D('bigwheel'); } }
  for (const d of DECO) if (R.visible(d.x, d.z, 2)) { if (!d.w || W.t > d.w || W.t < d.w - 1) { d.w = W.t + .3 + d.a * .05; d.h = decoHidden(d.x, d.z); d.n = themed(d.m, d.x); } const hid = d.h; if (hid && !d.k) continue; d.k = damp(d.k === undefined ? (hid ? 0 : 1) : d.k, hid ? 0 : 1, 6, DT); if (d.k > .02) put(d.n, d.x, 0, d.z, d.a, d.s * d.k, d.c); else if (hid) d.k = 0; }
}
function drawUnopened(c) {
  const X0 = COLX[c]; if (!R.visible(X0, 5, 16)) return; const next = W.pads.some(p => p.b.id === 'gh' + c);
  const plot = next ? 0 : townOf().plot;
  if (plot === 'pool' || plot === 'ice') {     // water between the fences: a pool at the beach, an ice rink in winter
    const pool = plot === 'pool', w = pool ? '#5fd6f2' : '#bfe6fa', w2 = pool ? '#9beaf9' : '#e6f7ff';
    Q(2, X0 - 8.6, 9, X0 + 8.6, 21, pool ? '#fff6df' : '#f7fbff'); Q(3, X0 - 7.8, 9.8, X0 + 7.8, 20.2, w);
    for (let i = 0; i < 9; i++) { const a = hash(i * 2.3 + c), b = hash(i * 4.7 + c), l = pool ? .8 + Math.sin(T * 1.6 + i * 2) * .45 : 1.4 + a, x = X0 - 6 + a * 12 + (pool ? Math.sin(T * .7 + i) * .3 : 0), z = 10.6 + b * 8.8; if (pool) Q(4, x - l / 2, z, x + l / 2, z + .13, w2); else R.ground('white', x, z, l, .09, w2, 1, .7); }
    if (pool) { put('swimring', X0 + 3.4 + Math.sin(T * .5 + c) * .6, Math.sin(T * 2.1) * .03, 13 + Math.cos(T * .4) * .5, T * .3, 1.35); put('beachball', X0 - 3.2 + Math.cos(T * .45) * .8, Math.sin(T * 1.8 + 1) * .05 - .05, 16.6 + Math.sin(T * .6) * .5, T * .5, 1.3); put('swimring', X0 - 4.6, Math.sin(T * 1.9 + 2) * .03, 11.6, -T * .2, 1.1); }
    else { put('snowman', X0 + 6.2, 0, 18.6, -.4, 1.35); put('snowman', X0 - 6.4, 0, 11, .5, 1.1); }
  } else {
    Q(2, X0 - 8.6, 9, X0 + 8.6, 21, next ? '#c9a06a' : PAL.field); for (let i = 0; i < 4; i++) Q(3, X0 - 7.6, 10 + i * 2.8, X0 + 7.6, 11.4 + i * 2.8, next ? '#b98d58' : PAL.field2);
    if (plot === 'patch') for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const q = hash(i * 7 + j * 3.1 + c); if (q > .25) put(q > .8 ? 'leafpile' : 'pumpkin', X0 - 5.6 + j * 3.7 + q, 0, 10.7 + i * 2.8, q * 9, q > .8 ? 1 : 2 + q * 1.6); }
  }
  for (let i = 0; i < 8; i++) { put('fence', X0 - 7.4 + i * 2.1, 0, 21.4); if (i !== 3 && i !== 4) put('fence', X0 - 7.4 + i * 2.1, 0, 8.7); }
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) put('fence', X0 + s * 8.6, 0, 9.8 + i * 2.1, Math.PI / 2);
}

/* ---------- shop + greenhouse ---------- */
function drawColumn(col) {
  const c = col.c, X0 = col.x, crop = CROPS[col.crop], b = col.born, seg = colSeg(c), e = ghEnd(seg);
  if (!R.visible(X0, 14, 40)) return;
  const near = d => W.cols.some(k => k && k.x === X0 + d), gk = clamp(b * 2.5, 0, 1);
  /* floors */
  Q(2, X0 - 9.35 * gk, -12.35, X0 + 9.35 * gk, 6.35, '#d6d9d2'); Q(3, X0 - 9 * gk, -12, X0 + 9 * gk, 6, crop.f[0]);
  if (gk === 1) {                              // one straight street from the yard to the door, a mat for every stand beside it
    Q(4, X0 - 2.02, -12, X0 + 2.02, 6, crop.f[2]); Q(5, X0 - 1.86, -12, X0 + 1.86, 6, '#fff5e6');
    for (const s of [-1, 1]) for (const [z0, z1] of [[-5.3, -1.85], [-.65, 2.8]]) Q(4, X0 + s * TABX - .92, z0, X0 + s * TABX + .92, z1, crop.f[1]);
    if (!c) { Q(4, 1.9, -2.12, 9.4, -.38, crop.f[2]); Q(5, 1.86, -1.98, 9.4, -.52, '#fff5e6'); }                    // and a cross street to the truck yard
    for (let k = tabsOf(c); k < TABMAX; k++) { const t = col.tabs[k]; Q(5, t.x - .72, t.z - .7, t.x + .72, t.z + .7, crop.f[2]); Q(6, t.x - .62, t.z - .6, t.x + .62, t.z + .6, crop.f[1]); }   // room for the next ones
  }
  Q(2, X0 - 9.8 * gk, 6.3, X0 + 9.8 * gk, Z.gh0, '#c9b48f'); if (near(PITCH)) Q(2, X0 + 9, 6.3, X0 + 11, Z.gh0, '#c9b48f'); if (gk === 1) drawYard(col, crop);
  for (let i = 0; i < seg; i++) {
    const k = i < 1 ? gk : clamp(col.segBorn[i] * 2.5, 0, 1), z0 = Z.gh0 + i * 3.5, z1 = z0 + 3.5 * k + (i === seg - 1 ? 1.3 : 0); Q(2, X0 - 9.3, z0, X0 + 9.3, z1 + .3, '#d8cfae'); Q(3, X0 - 9, z0, X0 + 9, z1, '#f3e6c6'); Q(4, X0 - 1.75, z0, X0 + 1.75, z1, '#e2cfa2');
    for (const s of [-1, 1]) { Q(4, X0 + s * 5.7 - 3.1, z0 + 1.9, X0 + s * 5.7 + 3.1, z0 + 1.9 + 1.5 * k, '#dcc596'); }
  }
  if (seg < MAXSEG && has(`w${c}_0`)) {        // the next plot is already staked out: this is where the greenhouse will grow
    const z0 = e + .35, z1 = e + 3.75, k = pop(col.segBorn[seg - 1], 1, .8); if (k > .01) {
      Q(1, X0 - 9 * k, z0, X0 + 9 * k, z1, '#a9dc6a'); for (let i = 0; i < 9; i += 2) Q(2, X0 + (-9 + i * 2) * k, z0, X0 + (-7 + i * 2) * k, z1, '#b9e57c');
      for (const s of [-1, 1]) { for (const z of [z0 + .25, z1]) put('stake', X0 + s * 8.9, 0, z, 0, k); X.at(X0 + s * 8.9, 0, (z0 + .25 + z1) / 2).ry(Math.PI / 2).s(z1 - z0 - .25, k, 1); D('rope'); for (const q of [3, 6]) put('stake', X0 + s * (q - .1), 0, z1, 0, k); for (const [a, b] of [[0, 2.9], [2.9, 5.9], [5.9, 8.9]]) { const m = X0 + s * (a + b) / 2; X.at(m, 0, z1).s(b - a, k, 1); D('rope'); if (a) for (const t of [-.8, 0, .8]) put('flag', m + t, (t ? .47 : .43) * k, z1, 0, k, t ? '#ffcf3f' : crop.c); } }
    }
  }
  /* walls of the shop */
  const w = pop(b, .15), wall = (x0, x1, z) => { X.at((x0 + x1) / 2, 0, z).s(x1 - x0, w, 1); D('wall1', PAL.wall); X.at((x0 + x1) / 2, 2.5 * w, z).s(x1 - x0, w, 1); D('wall_cap', '#f8f6f0'); X.at((x0 + x1) / 2, 2.05 * w, z + .01).s(x1 - x0, 1.1 * w, .92); D('wall_cap', crop.c); X.at((x0 + x1) / 2, 1.72 * w, z + .005).s(x1 - x0, 1.0 * w, .9); D('wall_cap', PAL.green); };
  if (w > .01) {
    wall(X0 - 9.15, X0 - 1.6, -12); wall(X0 + 1.6, X0 + 9.15, -12); put('door', X0, 0, -12, 0, w);
    const side = (x, z0, z1, y0 = 0) => { const m = (z0 + z1) / 2, l = z1 - z0; X.at(x, y0 * w, m).s(1, w * (1 - y0 / 2.5), l); D('wallz', PAL.wall); X.at(x, 2.5 * w, m).s(1, w, l + (y0 ? 0 : .15)); D('wallz_cap', '#f8f6f0'); X.at(x, 2.05 * w, m).s(.92, 1.1 * w, l + .06); D('wallz_cap', crop.c); if (y0 < 1.7) { X.at(x, 1.72 * w, m).s(.9, w, l + .04); D('wallz_cap', PAL.green); } };
    for (const s of [-1, 1]) if (!near(s * PITCH)) {
      const x = X0 + s * 9; if (c || s < 0) { side(x, -12, 6); continue; }
      side(x, -12, GATE.z0); side(x, GATE.z0, GATE.z1, 1.92); if (has('sort')) { side(x, GATE.z1, 4.0); side(x, 4.0, 5.36, 1.2); side(x, 5.36, 6); } else side(x, GATE.z1, 6);      // the gate to the trucks and a hatch for the conveyor
    }
    else if (s > 0) Q(4, X0 + 9, -12, X0 + 11, 6, crop.f[0]);
    if (near(PITCH)) { wall(X0 + 9.15, X0 + 10.85, -12); X.at(X0 + 10, 0, 6).s(2, 1, 1); D('curb', '#f2efe8'); }
    for (const s of [-1, 1]) { X.at(X0 + s * 5.6, 0, 6).s(6.8, w, 1); D('curb', '#f2efe8'); }
    for (const [x, i] of [[-7.3, 0], [7.6, 1]]) { X.at(X0 + x, .95, -11.84).s(pop(b, .4 + i * .08)); D('window'); }
    Q(6, X0 - 1.3, -11.5, X0 + 1.3, -10.1, crop.c2);
    for (let i = 0; i < 4; i++) put('basket', X0 - 2.6, .03 + i * .11, -11.2, 0, pop(b, .6 + i * .05));
    X.at(X0 + 4.9, 2.2, -11.9).s(pop(b, .5)); D('shopsign', crop.c); for (let i = -1; i <= 1; i++) { X.at(X0 + 4.9 + i * 1.1, 2.42, -11.72).ry(Math.sin(T * 1.3 + i) * .3).s(pop(b, .6 + i * .1) * (i ? 1.8 : 2.4)); D(col.crop); }
  }
  { const k = pop(b, .5), x = X0 + 4.9, z = -11.42; if (k > .01) { X.at(x, 0, z).s(k); D('case'); D('caseg'); for (const s of [-1, 1]) put('pie', x + s * .6, .72 * k, z, s * .7, k * 1.12, crop.c); X.at(x, 1.72 * k, z + .47).rx(-.12).s(k * 1.6); D(col.crop); } }
  if (w > .01) {                             // stock along the low wall, crossing outside the door
    put('rack', X0 - 6.3, 0, 5.36, 0, pop(b, .55));
    for (let i = 0; i < 6; i++) Q(4, X0 - 2 + i * .72, Z.roadN0 + .5, X0 - 1.6 + i * .72, Z.roadN1 - .5, '#f4efe6');
  }
  /* greenhouse shell */
  for (let i = 0; i < seg; i++) { const k = i < 1 ? pop(b, .3) : pop(col.segBorn[i], .1); if (k > .01) for (const s of [-1, 1]) { X.at(X0 + s * 9, 0, Z.gh0 + 1.75 + i * 3.5).s(1, k, 1); D('gh_side'); D('gh_sideg'); } }
  { const k = pop(b, .3); for (const s of [-1, 1]) { X.at(X0 + s * 9, 0, e - .65).s(1, k, 1.3 / 3.5); D('gh_side'); D('gh_sideg'); } }
  { const k = pop(b, .25); if (k > .01) { X.at(X0, 0, Z.gh0).s(1, k, 1); D('gh_low'); D('gh_lowg'); const f = pop(b, .5); X.at(X0, 0, e).s(1, f, 1); D('gh_front'); for (const x of [-9, 9, -2, 2]) put('gh_post', X0 + x, 0, e, 0, Math.abs(x) < 3 ? f * .5 : f); } }
  /* track on a gravel bed */
  const r1 = e - .5; Q(5, X0 - 1.02, Z.rail0 - .3, X0 + 1.02, r1, '#b9a78e'); Q(6, X0 - .9, Z.rail0 - .2, X0 + .9, r1, '#cdbda4');
  for (let z = Z.rail0 + .5; z < r1; z += 1) if (R.visible(X0, z, 1.5)) put('rail', X0, 0, z); put('buffer', X0, 0, Z.rail0 - .05); put('buffer', X0, 0, r1 + .05, Math.PI);
  /* rows */
  for (const r of col.rows) if (r && R.visible(r.x, r.z, 5)) drawRow(r);
  for (const l of col.lines) drawLine(l, col, crop); drawTrain(col); drawShelf(col); if (col.mach) drawKitchen(col); if (col.cafe) drawCafe(col.cafe, crop);
  if (col.decor) { const d = col.decor; if (d[0]) { const k = pop(d[0].born); for (const [x, z] of [[-8.3, -11.2], [8.3, -11.2], c ? [8.3, 5.2] : [8.05, 3.5]]) put('plantpot', X0 + x, 0, z, x, k * (z === 3.5 ? .92 : 1.1)); } if (d[1]) { X.at(X0 - 4.9, 0, -11.38).s(pop(d[1].born)); D('fridge'); } if (d[2]) { if (c) put('bench', X0 + 6.8, 0, 5.3, Math.PI, pop(d[2].born)); else put('bench', 8.3, 0, -4.4, -Math.PI / 2, pop(d[2].born)); put('plantpot', c ? X0 + 5.4 : 8.35, 0, c ? 5.3 : -3.2, 1, pop(d[2].born, .15)); } }
  for (const g of col.regs) if (g) drawReg(g);
}
function drawRow(r) {
  const k = pop(r.born); if (k < .01) return; X.at(r.x, 0, r.z).s(k, k, k); D('bed_' + r.crop); if (r.crop === 'tomato') { X.at(r.x, 0, r.z).s(1, pop(r.born, .2), 1); D('trellis'); }
  const n = PLANTX[r.crop]; for (let i = 0; i < n; i++) { const x = n === 6 ? -2.6 + i * 1.04 : -2.4 + i * 1.2; const u = clamp(r.ru[i].x, -.5, .5), g = pop(r.born, .25 + i * .07); X.at(r.x + x, 0, r.z - .05).rz(-u * .55).ry(i * 1.3).s(g * (1 + Math.abs(u) * .1), g * (1 - Math.abs(u) * .16), g); D('plant_' + r.crop); }
  { const b = r.bin, q = pop(r.born, .35), u = b.bump * .04; X.at(b.x, 0, r.z).s(q * (1 + u), q * (1 - u * 1.5), q * (1 + u)); D('hbin', CROPS[r.crop].c); if (q > .9) for (let i = 0; i < b.n; i++) { binSlotR(r, i, V); X.at(V.x, V.y, V.z).ry(i * 2.1); D(r.crop); } }
  if (r.born > .5) for (let i = 0; i < r.slots.length; i++) {
    const f = r.slots[i]; if (f.g < .12) continue; const ripe = f.g >= 1, s = ripe ? (f.pop < .7 ? .75 + .25 * ease.outElastic(f.pop / .7) : 1) : .3 + .5 * f.g;
    const u = clamp(f.ru.x, -.5, .5); X.at(f.x + u * f.y * .5, f.y - Math.abs(u) * .05, f.z).ry(i * 1.7).rz(Math.sin(T * 1.7 + i + f.x) * .06 - u * .9).s(s * .98); if (f.res === 'gold') X.s(1.5 + Math.sin(T * 5) * .1); D(f.res === 'gold' ? r.crop + '_gold' : ripe ? r.crop : r.crop + '_g', null, ripe && f.pop < .16 ? .55 : 0);
  }
}
/* the yard between greenhouse and shop */
function drawYard(col, crop) {
  const c = col.c, X0 = col.x, b = col.born, k = pop(b, .55), tw = has('h' + col.c); Q(3, X0 - 9.5, 6.45, X0 + 9.5, Z.gh0 - .1, '#e2d3b4');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2) Q(4, X0 - 9 + j * 2, 6.6 + i * 2.08, X0 - 7 + j * 2, 6.6 + (i + 1) * 2.08, '#eadec4');
  Q(5, X0 - 2.62, 6.45, X0 + 2.62, Z.gh0 - .1, '#d3bb8c'); Q(6, X0 - 2.45, 6.45, X0 + 2.45, Z.gh0 - .1, '#f8efda');   // the main path from the beds to the shop stays clear
  for (const s of tw ? [1, -1] : [1]) { const a = X0 + s * 2.95, z = X0 + s * 8.9; Q(5, Math.min(a, z), 6.75, Math.max(a, z), 14.3, '#a9cfdf'); for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { const x0 = a + s * (.1 + i * .97), x1 = x0 + s * .9; Q(6, Math.min(x0, x1), 6.85 + j * 1.055, Math.max(x0, x1), 7.835 + j * 1.055, (i + j) % 2 ? '#d5ecf4' : '#c6e3ee'); } }   // blue tiles mark the washing corner
  for (const s of tw ? [1, -1] : [1]) {
    const x = X0 + s * LINEX, w = x - s * PALX, z = PALZ; X.at(x, 0, 10.4).s(1.7, 1, 1.9); D('rug', '#a9d8ea'); put('tank', X0 + s * 7.35, 0, 10.45, s > 0 ? 0 : Math.PI, k);
    Q(6, w - .98, z - .86, w + .98, z - .74, '#ffcf3f'); Q(6, w - .98, z + .74, w + .98, z + .86, '#ffcf3f'); for (const q of [-1, 1]) Q(6, w + q * .92 - .06, z - .74, w + q * .92 + .06, z + .74, '#ffcf3f');
  }
  /* flower beds along the fence, tools and goods along the edges only */
  for (const s of [-1, 1]) if (!W.cols.some(c => c && c.x === X0 + s * PITCH)) { const x = X0 + s * 9.72, n = c === 2 && s < 0 ? 5 : 0; Q(5, x - .42, 7.0 + n * .78, x + .42, 14.1, '#8a5a3c'); for (let i = n; i < 9; i++) put(i % 3 === 1 ? 'tuft' : 'flower', x + (hash(i * 3.1 + s) - .5) * .4, 0, 7.4 + i * .78, i * 2.1, k * (1.05 + hash(i + s) * .4), i % 3 === 1 ? undefined : ['#ff8fc0', '#ffffff', '#ffd23f', '#b78cff'][(i * 3 + (s > 0 ? 1 : 0)) % 4]); }
  put('barrel', X0 + 7.0, 0, 13.6, .4, k); put('barrel', X0 + 7.8, 0, 13.9, 2.1, k); put('can', X0 + 8.3, 0, 12.7, 2.4, k); put('produce', X0 + 7.6, 0, 7.05, 0, k); put('plantpot', X0 + 6.15, 0, 7.0, 1, k); put('sack', X0 - 8.3, 0, 13.7, .3, k); put('sack', X0 - 7.65, 0, 13.9, 2, k * .9); put('plantpot', X0 - 8.5, 0, 6.95, 2, k * .95);
  for (const [x, y, z, a] of [[-6.5, 0, 13.6, .1], [-6.45, .34, 13.62, -.15], [-5.75, 0, 13.75, -.2]]) put('ccrate', X0 + x, y * k, z, a, k); if (!tw) { put('ccrate', X0 - 7.4, 0, 7.1, .2, k); put('ccrate', X0 - 6.7, 0, 7.0, -.1, k); put('ccrate', X0 - 7.1, .34 * k, 7.05, .4, k); }
}
/* washing line */
const BRUSHC = ['#ff6fa5', '#5fd0ff'];
function drawLine(L, col, crop) {
  const k = pop(L.born), x = L.x; if (k < .01 || !R.visible(x, 10.5, 6)) return; const hb = L.hb * .025, near = dist2(player.x, player.z, x, 10) < 150;
  X.at(x, 0, Z.hop).s(k * (1 + hb), k * (1 - hb * 1.5), k * (1 + hb)); D('hopper'); for (let i = 0, n = Math.min(HOP_CAP, L.n); i < n; i++) { hopSlot(L, i, V); X.at(V.x, V.y, V.z).ry(i * 2.3).rx(.2); D(col.crop); }
  for (let z = Z.hop - 1.1, i = 0; z > Z.line1 - .1; z -= 1, i++) { X.at(x, 0, z - .1).s(1, pop(L.born, i * .06), 1); D('lbelt'); if (k > .9) for (const q of [0, .5]) { const w = (((L.off || 0) + q) % 1); X.at(x, 0, z + .4 - w); D('lmark'); } }
  X.at(x, 0, Z.line1 - .62).s(k * (1 + L.bump * .03), k * (1 - L.bump * .05), k); D('ltable');
  const sh = L.work ? Math.sin(T * 31) * .008 : 0, wz = (WASH0 + WASH1) / 2, wk = pop(L.born, .2); X.at(x + sh, 0, wz).s(wk * (1 - sh), wk * (1 + sh), wk); D('washer'); D('wash_glass');
  for (const [z, d, c] of [[WASH0 + .1, 1, 0], [WASH1 - .1, -1, 1]]) { X.at(x, 1.34 * wk, z + d * .05).rx(L.spin * d).s(wk); D('brush', BRUSHC[c]); X.at(x, .68 * wk, z - d * .12).rx((L.work ? Math.sin(T * 9 + c) * .22 : .03) * d).s(wk); D('strips'); }
  for (const f of L.belt) for (let q = 0; q < f.n; q++) { const z = f.z + ((q >> 1) - .5) * .34; if (z < WASH0 - .1 && z > WASH1 + .1) continue; X.at(x + (q % 2 - .5) * .36, .67 + f.y + (f.w ? 0 : Math.abs(Math.sin(f.z * 5 + q)) * .03), z).ry(f.a + q * 1.7).rx(f.y ? f.r * .5 : 0); D(col.crop, null, f.w ? .14 : 0); if (f.w && z > 6.4 && hash(q * 3.1 + f.a) > .45) { const m = (T * 1.1 + q * .37) % 1; X.at(x + (q % 2 - .5) * .36 + .1, .98 + m * .1, z).ry(R.cam.yaw).s(.34 * Math.sin(m * Math.PI) + .01); D('spark', '#ffffff'); } }
  if (!L.slide && L.crates.length < PAL_CAP) { X.at(x, .62, Z.line1 - .62).s(k * (1 + L.bump * .05), k * (1 - L.bump * .08), k); D('ccrate'); crateFruit(col.crop, L.cur); }
  if (L.slide) { const e = ease.inOut ? ease.inOut(L.slide) : L.slide; palSlot(L, L.crates.length, V); X.at(lerp(x, V.x, e), lerp(.62, V.y, e) + Math.sin(e * Math.PI) * .5, lerp(Z.line1 - .62, V.z, e)).rz(-L.side * Math.sin(e * Math.PI) * .12); D('ccrate'); crateFruit(col.crop, L.sn); }
  put('pallet', L.px, 0, L.pz, 0, k * 1.08); const pb = L.pb * .04; L.crates.forEach((n, i) => { palSlot(L, i, V); X.at(V.x, V.y, V.z).ry((hash(i * 3.7) - .5) * .1).s(1 + (i === L.crates.length - 1 ? pb : 0), 1 - (i === L.crates.length - 1 ? pb * 1.6 : 0), 1); D('ccrate'); crateFruit(col.crop, n); });
  if (near && L.n > 8) R.text(L.n + '/' + HOP_CAP, x, 1.75, Z.hop, 0, .3, .42, L.n >= HOP_CAP ? '#ffcf3f' : '#ffffff');
}
/* a faster train wears a new coat */
const COAT = [null, '#3d8ff0', '#9a5cf0', '#ffb81f'], coat = l => COAT[Math.min(3, Math.floor(l / 4))];
function drawTrain(col) {
  const lt = coat(lvl('cspeed')) || CROPS[col.crop].c;
  const t = col.cart, k = pop(col.born, .6), nW = wagons(), c = CROPS[col.crop].c, j = t.jig.x; if (k < .01 || !R.visible(t.x, t.z + 2, 5)) return; const lz = t.z + nW * WG + .06, sw = clamp(t.v * -.008, -.05, .05), rock = t.v ? Math.sin(T * 19) * .012 : 0;
  const wh = (x, z, r = 1) => { X.at(t.x + x, .16 + .21 * r, z).rx(t.roll / .21).s(k * r); D('twheel'); };
  X.at(t.x, .165, lz).rx(sw).rz(rock).s(k * (1 + j * .1), k * (1 - j * .16), k * (1 + j * .1)); D('loco', lt); for (const s of [-1, 1]) for (const z of [-.5, .02, .5]) wh(s * .52, lz + z);
  for (const s of [-1, 1]) { const a = t.roll / .21; X.at(t.x + s * .6, .37 + Math.cos(a) * .08, lz - .24 + Math.sin(a) * .08).s(1, 1, .56); D('crank'); }
  for (let i = 0; i < nW; i++) {
    const z = t.z + i * WG; X.at(t.x, .165, z).s(k); D('wag_base'); for (const s of [-1, 1]) for (const q of [-.45, .45]) wh(s * .5, z + q, .86);
    const a = t.tl[i], h = a < 0 ? -TUBX : TUBX; if (Math.abs(a) > .04) { tubPt(t, i, -h * .55, TUBY, V); const x0 = t.x - h * .25, dx = V.x - x0, dy = V.y - .32, l = Math.hypot(dx, dy); for (const q of [-.3, .3]) { X.at(x0, .3, z + q).rz(-Math.atan2(dx, dy)); D('ramcase'); X.s(1, l, 1); D('ram'); } }
    X.at(t.x + h, tubY(a) + TUBY, z).rz(-a + rock).t(-h, -TUBY, 0).s(k * (1 + j * .3), k * (1 - j * .5), k * (1 + j * .2)); D('wag_tub', lt);
    for (let q = 0; q < Math.min(36, t.w[i]); q++) { wagPos(t, i, q, V); X.at(V.x, V.y, V.z).ry(q * 2.1).rz(-t.tl[i]); D(col.crop); }
  }
  const n = cartLoad(t); if (n + cartIn(t) > 0 && dist2(player.x, player.z, t.x, t.z) < 60) { const cap = val('ccap'); R.text(n + '/' + cap, t.x, 1.75, t.z + (nW - 1) * WG / 2, 0, .4, .46, n >= cap ? '#ffcf3f' : '#ffffff'); }
}
function drawShelf(col) {
  const c = col.c, n = tabsOf(c), h = col.shelf, k0 = pop(col.born, .45), cc = CROPS[col.crop].c;
  for (let k = 0; k < n; k++) {
    const t = col.tabs[k], s = k0 * pop(h.bt[k]), u = h.b[k] * .03; if (s < .01) continue; X.at(t.x, 0, t.z).s(s * (1 + u), s * (1 - u), s * (1 + u)); D('stall', cc);
    if (s > .9) for (let i = 0; i < h.t[k]; i++) { tabSlot(c, k, i, V); X.at(V.x, V.y, V.z).ry(i * 1.9 + k).rx(.2); D(col.crop); }
  }
  for (const g of [0, 1, 4, 5]) { if (g >= n) continue; const far = g + 2, open = far < n || W.pads.some(p => p.b.id === `s${c}_${far + 1}`), t = col.tabs[open ? far : g], s = k0 * pop(h.bt[g], .12), sg = h.sg || (h.sg = []), z = sg[g] = sg[g] === undefined ? t.z : sg[g] + (t.z - sg[g]) * .1; X.at(t.x, 0, z - .86).s(s); D('tab_sign'); X.at(t.x, 1.16 * s, z - .74).rx(.12).s(s * 1.5); D(col.crop); }   // one sign at the far end of every pair; it steps back when the plot behind it opens
}
function drawPress(x, z, k, crop, o, a = 0) {  // o: work, in, out, prog, bump, born
  const b = (o.bump || 0) * .03, q = o.work ? Math.sin(T * 15) * .03 + b : b, base = () => X.at(x, 0, z).ry(a).s(k); base(); D('press');
  base().t(0, .63, 0).s(1 + q, 1 - q * 1.5, 1 + q); D('press_pot', CROPS[crop].c); base().t(-.45, .3, .58).rz(o.work ? -T * 4 : .2); D('gear'); base().t(-.18, .22, .58).rz(o.work ? T * 4 : 0).s(.72); D('gear');
  for (let i = 0; i < Math.min(8, o.in); i++) { base().t(-.85 + Math.sin(i * 2.4) * (i ? .22 : 0), 1.2 + i * .035 + (o.work ? Math.sin(T * 15 + i * 2) * .012 : 0), Math.cos(i * 2.4) * (i ? .22 : 0)).ry(i * 1.9).rx(.3); D(crop); }
  if (o.work && o.prog > .72) { const j = (o.prog - .72) / .28; base().t(.72, .98 - j * j * .25, 0).s(.5 + j * .5); D(jarOf(crop)); }
}
function drawKitchen(col) {
  const m = col.mach, h = col.jar, k = pop(m.born), s = pop(h.born); if (!m) return; const near = dist2(player.x, player.z, m.x, m.z) < 60;
  if (k > .01) {
    Q(4, m.x - 1.1, -3.6, m.x + 1.55, 4.3, '#cfe6e0'); Q(5, m.x - 1.1, -3.5, m.x + 1.45, 4.2, '#e9f6f2'); drawPress(m.x, m.z, k, col.crop, m, Math.PI / 2);
    for (let i = 0; i < m.out; i++) { traySlot(col.c, i, V); X.at(V.x, V.y, V.z).ry((hash(i) - .5) * .5); D(jarOf(col.crop)); }
    if (m.work) bar(m.x, 2.35, m.z, m.prog); if (near && m.born > 1) R.text(m.in + '/' + PRESS_CAP, m.x, 1.62 + Math.min(8, m.in) * .03, m.z + .85, 0, .5, .4, m.in >= PRESS_CAP ? '#ffcf3f' : '#ffffff');
  }
  if (s > .01) {
    const b = 1 + h.bump * .03; X.at(h.x, 0, h.z).ry(Math.PI / 2).s(s * (2 - b), s * b, s); D('jarstand'); X.at(h.x, 0, h.z).ry(Math.PI / 2).t(0, 1.33, -.54).rx(.12).s(s * 1.25); D(jarOf(col.crop));
    if (h.born > .5) for (let i = 0; i < h.n; i++) { jarSlot(col.c, i, V); X.at(V.x, V.y, V.z).ry((hash(i * 3.3) - .5) * .5); D(jarOf(col.crop)); }
  }
}
function drawCafe(f, crop) {
  const k = pop(f.born), n = Math.min(32, f.pile.d.n); if (k < .01) return;
  X.at(f.x, 0, f.z).s(1.74 * k, 1, 1.74 * k); D('rug', '#fff6e4'); X.at(f.x, 0, f.z).s(1.58 * k, 1, 1.58 * k); D('rug2', crop.c2); put('cafetable', f.x, 0, f.z, .3, k);
  f.seats.forEach((s, i) => {
    put('stool', s.x, 0, s.z, i * 2.1, pop(f.born, .15 + i * .08)); const c = s.who; if (!c || !c.sat) return;
    const px = lerp(f.x, s.x, .47), pz = lerp(f.z, s.z, .47), e = clamp(c.t / c.eat, 0, 1), up = pop(c.t, .1, .5); if (up < .02) return; put('plate', px, .845, pz, 0, up);
    X.at(px, .87, pz).ry(i * 2 + e * 2).s(up * Math.max(.25, 1.2 - e * .95)); D(c.food); put('bag', s.x + (i ? 0 : .52), 0, s.z + (i ? .52 : 0), .4, up * .85);
  });
  for (let i = 0; i < n; i++) { pileSlot(f.pile, i, V); X.at(V.x, V.y + (i >= n - 2 ? (f.pile.bump || 0) * .06 : 0), V.z).ry((hash(i * 1.7) - .5) * .2); D('cash'); }
}
function drawVan() {
  if (!has('m3')) return; const r = W.trip, x = r ? r.x : VAN.x, z = r ? r.z : VAN.z, j = r ? r.jig * Math.sin(r.t * 26) * .05 : 0, mv = r && r.v ? Math.sin(T * 24) * .015 : 0; if (!R.visible(x, z, 5)) return;
  const base = () => X.at(x, mv, z).ry(r ? r.ang : Math.PI); base().s(1 + j, 1 - j, 1); D('van', '#4f93ea'); D('luggage'); for (const s of [-1, 1]) for (const q of [1.4, -1.4]) { base().t(s * .84, .37 - mv, q).rx(r ? r.roll : 0).s(.84); D('bigwheel'); }
  if (r || !has('town')) return; const pl = 1 + Math.sin(T * 5) * .05; R.ground('ring', VAN.x, VAN.pad, 2.2 * pl, 2.2 * pl, '#ffe14a', .95); R.ground('i_van', VAN.x, VAN.pad, 1.35, 1.35); bubble(x, 2.6, z, 'i_town_' + townOf(S.town + 1).id, null, 1.35 * pl);
}
function drawRac() {
  const r = W.rac; if (!r || !R.visible(r.x, r.z, 2)) return; const loose = racLoose(); if (loose) { const p = 1.35 + Math.sin(T * 9) * .12; R.ground('ring', r.x, r.z, p, p, '#ff5a4a', .85); }
  drawActor(r); if (r.state === 'dizzy') for (let i = 0; i < 3; i++) { const a = T * 5 + i * TAU / 3; X.at(r.x + Math.cos(a) * .42, 1.52 + Math.sin(T * 8 + i) * .05, r.z + Math.sin(a) * .42).ry(a * 1.5).s(.34); D('star'); }
}
function drawGold() {
  const g = W.gold; if (!g || !R.visible(g.f.x, g.f.z, 2)) return; const f = g.f, e = Math.min(1, g.t * 3), p = (1.25 + Math.sin(T * 5) * .1) * e; R.ground('ring', f.x, g.r.z + 1.0, p, p, '#ffe14a', .95); R.ground('glow', f.x, g.r.z + .55, 2.6 * e, 2.0 * e, '#ffe14a', .55);
  X.at(f.x, f.y + .75 + Math.abs(Math.sin(T * 3)) * .16, f.z + .2).ry(T * 2.4).s(.55 * e); D('star');
}
function drawGiant() {
  const g = W.giant; if (!g || !R.visible(g.r.x, g.r.z, 4)) return; const c = g.col.crop, r = g.r, u = clamp(g.u.x, -.6, .6), k = GIANT(c) * (g.k < 1 ? .15 + .85 * ease.outBack(g.k) * (1 + Math.sin(g.t * 24) * .035) : 1 - (1 - g.hp / g.max) * .12), br = g.k < 1 ? 0 : Math.sin(T * 3.2) * .022, top = .45 + k * CROPS[c].h;
  X.at(r.x, .4, r.z + .12).rz(u * .32).ry(.4 + u * .3).s(k * (1 + br + Math.abs(u) * .22), k * (1 - br - Math.abs(u) * .26), k * (1 + br + Math.abs(u) * .22)); D(c, null, Math.min(.4, Math.abs(g.u.v) * .03));
  if (g.k < 1) return; const p = 1.8 + Math.sin(T * 5) * .12; R.ground('ring', r.x, r.z + 1.15, p, p, '#ffe14a', .95); if (g.hp < g.max) bar(r.x, top + .5, r.z, g.hp / g.max); else bubble(r.x, top + .15 + Math.abs(Math.sin(T * 4)) * .2, r.z, 'i_' + c, '!', 1.05, '#ffe58a');
}
/* the star guest on a red carpet, moles between the beds, the grey basket */
function drawStar() {
  const g = W.star; if (!g || !R.visible(g.x, g.z, 3)) return; if (g.state === 'wait') { const k = 1.15 * Math.min(1, g.t * 4); X.at(g.x, 0, g.z).s(k * 1.12, 1, k * 1.12); D('rug', '#ffcf3f'); X.at(g.x, 0, g.z).s(k); D('rug2', '#ff5a6e'); if (Math.random() < DT * 5) burst(g.x + rnd(-.7, .7), rnd(.6, 1.7), g.z + rnd(-.3, .5), 1, { m: 'spark', c: ['#ffe27a', '#ffffff'], v1: .3, up0: .1, up: .5, g: -.2, s0: .5, s1: 1 }); }
  drawActor(g); if (g.state === 'wait') { const hot = g.left < 12, q = hot ? 1 + Math.sin(T * 9) * .07 : 1; bubble(g.x, 1.85, g.z, 'i_' + g.col.crop, g.got + '/' + g.need, 1.05, '#ffe58a'); bar(g.x, 4.2, g.z, g.left / g.max, hot ? '#ff5a4a' : '#ffb52e', 1.15 * q); R.bill('i_clock', g.x, 4.2, g.z, -1.05, 0, .68 * q, .68 * q); }
  else if (g.happy > 0) R.bill('smile', g.x, 1.8, g.z, 0, .6, 1, 1);
}
function drawMoles() {
  const m = W.moles; if (!m) return; for (const q of m.l) {
    if (!R.visible(q.x, q.z, 1.5)) continue; const h = pop(q.a0, 0, .4) * (q.st === 'gone' ? Math.max(0, 1 - q.t * 4) : 1), k = q.st === 'up' ? ease.outBack(clamp((q.t - .12) / .3, 0, 1)) : q.st === 'hit' ? Math.max(.25, 1 - q.t * 2.6) : Math.max(0, 1 - q.t * 4); X.at(q.x, 0, q.z).ry(q.a).s(h); D('molehill');
    if (k > .02) { const w = q.st === 'hit' ? 1.25 : 1; X.at(q.x, .06, q.z).ry(q.a + (q.st === 'hit' ? T * 14 : Math.sin(T * 2.2 + q.x) * .4)).s(1.12 * w, 1.12 * k * (1 + Math.sin(T * 7 + q.x) * .03), 1.12 * w); D('mole', null, q.st === 'hit' ? .3 : 0); }
    if (q.st === 'up') { const p = 2.0 + Math.sin(T * 7) * .14; R.ground('ring', q.x, q.z, p, p, '#ffe14a', .95); if (q.t < 1.4) bubble(q.x, 1.05, q.z, 'i_star', '!', .8, '#ffe58a'); } else if (q.st === 'hit') for (let i = 0; i < 3; i++) { const a = T * 6 + i * TAU / 3; X.at(q.x + Math.cos(a) * .45, .9, q.z + Math.sin(a) * .45).ry(a).s(.32); D('star'); }
  }
}
function drawToss() {
  const b = W.toss; if (!b) return; const k = pop(b.t, 0, .45) * (b.t > b.end ? Math.max(0, 1 - (b.t - b.end) * 5) : 1), u = b.b * .07, up = clamp(b.t * 7, 0, 1) * (1 - clamp((b.t - b.end + .28) * 6, 0, 1)); if (k < .02) return;
  X.at(b.x, 0, b.z).ry(b.a).s(k * (1 + u) * 1.1, k * (1 - u) * 1.1, k * (1 + u) * 1.1); X.push(); D('trash'); X.pop(); X.t(-.3 * up, .76 + .1 * up, -.3 * up).rx(-up * 1.35); D('trash_lid');
}
/* snow or falling leaves: a box of flakes that follows the camera */
const wrap = (v, c, w) => c + (((v - c) % w) + w * 1.5) % w - w / 2;
function drawFall() {
  const f = townOf().fall; if (!f) return; const snow = f === 'snow', n = snow ? 80 : 26, C = ['#ff9a3c', '#ffc95c', '#e8583a', '#ffb347'];
  for (let i = 0; i < n; i++) {
    const a = hash(i * 1.7), b = hash(i * 3.1 + 5), c = hash(i * 5.3 + 9), y = 7.5 - (T * (snow ? .9 + a * .7 : .6 + a * .4) + b * 30) % 7.5;
    const x = wrap(a * 18 + T * .45 + Math.sin(T * .9 + i) * (snow ? .35 : .8), R.cam.x, 18), z = wrap(c * 30 + Math.cos(T * .7 + i * 2) * .5, R.cam.z, 30), k = Math.min(1, y * 2, (7.5 - y) * 2);
    if (snow) { X.at(x, y, z).s(k * (.28 + b * .22)); D('puff', '#ffffff'); } else { X.at(x, y, z).ry(T * 1.4 + i).rx(Math.sin(T * 2.2 + i) * .9).s(k * 1.15); D('leaf1', C[i % 4]); }
  }
}
function drawPile(pl) {
  const d = pl.d, n = Math.min(240, d.n), full = Math.ceil(n / 12) - 2; put('pallet', pl.x, 0, pl.z, 0, .92); for (let i = 0; i < n; i++) { if (i / 12 < full && i % 3 !== 2 && i % 12 < 9) continue; pileSlot(pl, i, V); const top = i >= n - 3 ? (pl.bump || 0) * .06 : 0; X.at(V.x, V.y + top, V.z).ry((hash(i * 1.7) - .5) * .16); D('cash'); }
}
function drawReg(g) {
  const k = pop(g.born); if (k < .01) return; const cc = CROPS[COLCROP[g.c]], sd = g.sd, H = Math.PI / 2; Q(5, g.fx - .62, g.z - 1.6, g.fx + .62, g.z - 1.6 + 5.2 * k, '#fff6e4'); Q(6, g.fx - .5, g.z - 1.48, g.fx + .5, g.z - 1.72 + 5.2 * k, cc.c2);   // where the queue stands
  put('counter', g.x, 0, g.z, H, k); put('jar', g.x + sd * .25, .92 * k, g.z + 1.38, 0, k); X.at(g.tx, .92 * k, g.tz).ry(sd * H - .25 * sd).s(k * (1 + g.blink * .06), k * (1 - g.blink * .05), k); D('till'); put('pinpad', g.x - sd * .28, .93 * k, g.tz - .5, -sd * H, k); if (g.born > .5) drawPile(g.pile);
  if (!g.cashier) {
    const w = g.q[0] && g.q[0].ready, pl = 1 + Math.sin(T * 6) * .05 * (w ? 1 : 0); R.ground('ring', g.cx, g.cz, 1.6 * pl, 1.6 * pl, w ? '#ffe14a' : '#ffffff', w ? 1 : .55); R.ground('i_cashier', g.cx, g.cz, .95, .95, null, w ? .95 : .5);
  }
}

/* ---------- sorting centre ---------- */
/* the plot of the truck yard before it is bought: bare ground, a fence, building material and the first truck waiting by the street */
const YX = (YARD.x0 + YARD.x1) / 2, yardFence = (x0 = 10.9) => { for (let x = x0; x < YARD.x1 - .4; x += 2.1) put('fence', x, 0, YARD.z1 + .33); };
const yardBase = c => { Q(3, 9.5, -12.5, YARD.x1 + .2, YARD.z1 + .5, c); Q(3, 9.36, -12.5, 9.5, 6.3, c); };
function drawLot() {
  yardBase('#cda36c'); for (let i = 0; i < 7; i++) Q(4, YARD.x0 + .8, -5.4 + i * 2.3, YARD.x1 - .8, -4.3 + i * 2.3, '#bd925b'); const x = BAYX[0]; Q(5, x - 2.1, -12, x + 2.1, -6, '#a39d96'); for (const s of [-1, 1]) Q(6, x + s * 1.78 - .06, -11.8, x + s * 1.78 + .06, -6.2, '#f4efe6');
  yardFence(); if (!has('gh2')) for (let i = 0; i < 11; i++) put('fence', YARD.x1, 0, -10.9 + i * 2.1, Math.PI / 2); for (let i = 0; i < 6; i++) put('fence', 17.6 + i * 2.1, 0, -12);
  put('gh_sign', 17.4, 0, 1.6, 0, 1.7); R.bill('i_truck', 17.4, .9, 1.95, 0, .3, 1.75, 1.75); for (const [m, x, z, r, s] of [['pallet', 22.4, -7, .2, 1], ['ccrate', 22.2, -7, .3, 1.1], ['ccrate', 22.9, -6.9, -.1, 1.1], ['pallet', 24.4, -4.4, -.3, 1], ['sack', 25.6, 5.2, .4, 1.2], ['sack', 26.4, 5.6, 1.4, 1.1], ['barrel', 12.2, 8.4, 0, 1.1], ['cone', 11, -5.6, 0, 1.2], ['cone', 16.4, -5.6, 1, 1.2], ['cone', 11, -11.2, 2, 1.2], ['cone', 16.4, -11.2, 0, 1.2]]) put(m, x, m === 'ccrate' ? .17 : 0, z, r, s);
}
/* the overhead rail that brings crates from the other greenhouses */
function drawRail() {
  let lo = 99, hi = -99; for (let c = 1; c < 5; c++) if (has('b' + c)) { const k = clamp(((W.beltBorn[c] || 0) - .2) / 1.4, 0, 1), far = COLX[c] + LINEX, x = lerp(BIN.x, far, ease.inOut ? ease.inOut(k) : k); lo = Math.min(lo, x); hi = Math.max(hi, x); } if (lo > hi) return;
  lo = Math.min(lo, BIN.x) - .5; hi = Math.max(hi, BIN.x) + .5; for (let x = lo; x < hi; x += 5) { const l = Math.min(5, hi - x); if (R.visible(x + l / 2, 5, 4)) { X.at(x + l / 2, 0, RAILZ).s(l, 1, 1); D('hbeam'); } }
  for (const x of [-49, -42.4, -37.6, -29, -22.4, -17.6, -9, -2.4, 2.4, 9, 15.4, 22, 28.5, 35.6, 40.4, 48, 55.6, 60.4, 67]) if (x > lo && x < hi && (x > 8 || has('gh0'))) put('hpost', x, 0, RAILZ);
}
function drawBelts() {
  if (R.visible(8, Z.belt, 6)) for (let x = 5.42; x < BIN.x - 1.5; x++) { X.at(x, 0, Z.belt).s(1, pop(W.sortBorn, .5 + x * .05), 1); D('belt'); if (W.sortBorn > 1.5) { X.at(x - .5 + (T * BELTV) % 1, 0, Z.belt); D('beltmark'); } }
  drawRail();
  for (const b of W.belts) { if (!R.visible(b.x, b.z, 2)) continue; const sw = b.c ? Math.sin(T * 3.4 + b.x * .6) * .07 * b.sw : 0; if (b.c) { X.at(b.x, 0, b.z).t(0, 2.9, 0).rz(sw).t(0, -2.9 + (b.y - RAILY), 0); D('hook'); X.t(0, RAILY, 0); } else X.at(b.x, b.y, b.z); D('ccrate'); crateFruit(COLCROP[b.c], b.n); }
}
function drawSort() {
  const built = has('sort'), b = W.sortBorn, k = clamp(b * 2, 0, 1), w = pop(b, .15); if (W.beltBorn && built) drawBelts(); if (!R.visible(YX, -2, 19)) return;
  /* the way over the pavement to the street */
  const d1 = built ? 25.2 : BAYX[0] + 2.1; Q(4, BAYX[0] - 2.1, Z.roadN1 - .1, d1, -12, '#a39d96'); for (let x = BAYX[0] - 1.9; x < d1 - .3; x += .9) Q(5, x, Z.roadN1 + .06, x + .45, Z.roadN1 + .46, '#ffcf3f');
  if (!built) { drawLot(); if (W.guest) drawTruck(W.guest); return; }
  const x1 = YARD.x1 + .2; yardBase('#c3ccd2'); Q(4, YARD.x0 + .1, -12.4, x1, -6.35, '#a39d96');
  Q(4, YX - (YX - YARD.x0) * k, -6.35, YX + (x1 - YX) * k, YARD.z1 + .2, '#e3eaee'); if (k === 1) { for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2 && j * 2.8 + YARD.x0 < x1) Q(5, YARD.x0 + j * 2.8, -6.35 + i * 2.8, Math.min(x1, YARD.x0 + (j + 1) * 2.8), Math.min(YARD.z1 + .2, -6.35 + (i + 1) * 2.8), '#d8e1e7'); Q(6, palX(0) - 1, Z.pal - 1.35, palX(4) + 1, Z.pal - 1.23, '#ffcf3f'); Q(6, palX(0) - 1, Z.pal + 1.23, palX(4) + 1, Z.pal + 1.35, '#ffcf3f'); }
  for (let x = YARD.x0 + .3; x < YARD.x1 - .4; x += 1) Q(6, x, -6.5, x + .5, -6.14, '#ffcf3f'); Q(5, YARD.x0, GATE.z0 + .15, YARD.x0 + 1.5, GATE.z1 - .15, '#5b9df0'); Q(6, YARD.x0, GATE.z0 + .32, YARD.x0 + 1.33, GATE.z1 - .32, '#7fb6f7');
  for (const s of BAYX) for (const q of [-1.7, 1.7]) Q(5, s + q - .065, -12, s + q + .065, -6.8, '#f4efe6'); if (has('m3')) R.ground('i_van', VAN.x, VAN.z, 1.5, 1.5, null, .5);
  if (!has('gh2')) { X.at(YARD.x1, 0, -3).s(1, w * .42, 18); D('wallz', '#dfe8f2'); X.at(YARD.x1, 1.05 * w, -3).s(1, w, 18.3); D('wallz_cap', PAL.blue); } yardFence(); put('fence', 10.5, 0, -12.05);
  put('board', 15.4, 0, YARD.z1 - .5, .12, pop(b, .6));
  const bb = 1 + (W.binBump || 0) * .04; X.at(BIN.x, 0, BIN.z).s(w * (2 - bb), w * bb, w); D('bin'); let i = 0; for (const c of openCols()) for (let j = 0; j < S.intake[c] && i < 48; j++, i++) { binSlot(i, V); X.at(V.x, V.y, V.z).ry(i * 2).rx(.2); D(COLCROP[c]); }
  const tot = S.intake.reduce((a, q) => a + q, 0); if (tot) R.text('' + tot, BIN.x, 1.3, BIN.z, 0, .5, .48, '#ffffff');
  for (const t of W.tables) if (t) {
    const p = pop(t.born); X.at(t.x, 0, t.z).s(p * (1 + t.bump * .03), p * (1 - t.bump * .04), p); D('table'); if (p < .5) continue;
    if (t.prog > 0) { const e = Math.min(1, t.prog * 1.5), sh = Math.sin(t.prog * 40) * .03; X.at(t.x, .86, t.z).ry(sh).s(1, .35 + .65 * e, 1); D('box', CROPS[COLCROP[Math.max(0, t.crop)]].c); bar(t.x, 2.0, t.z, t.prog); }
    else for (let j = 0; j < t.n; j++) { X.at(t.x + (j % 2 - .5) * .34, .86, t.z + ((j >> 1) - .5) * .3).ry(j); D(COLCROP[t.crop]); }
    if (!t.packer) { R.ground('ring', t.x, t.z + 1.3, 1.75, 1.75, '#ffffff', .6); R.ground('i_boxes', t.x, t.z + 1.3, .95, .95, null, .6); }
  }
  for (const c of openCols()) { const x = palX(c); put('pallet', x, 0, Z.pal, 0, pop(b, .4 + c * .05)); for (let j = 0; j < S.boxes[c]; j++) { boxSlot(c, j, V); put('box', V.x, V.y, V.z, 0, 1, CROPS[COLCROP[c]].c); } R.ground('i_' + COLCROP[c], x, Z.pal + .98, .62, .62); }
  /* arrows painted on the floor show the way of a box: bin, table, pallet, truck */
  if (k === 1) for (const [ax, az, bx, bz, n, w] of [[14.5, 5.3, 15.7, 5.3, 2, 'p0'], [15.2, 3.4, 13.9, 1.2, 3, 'p0'], [13.4, -2.7, 13.5, -4.6, 3, 'l0']]) if (!has(w)) for (let i = 0; i < n; i++) { const u = i / (n - 1), pl = .5 + .4 * Math.max(0, Math.sin(T * 3 - i * .8)); R.ground('chev', lerp(ax, bx, u), lerp(az, bz, u), .8, .8, '#ffffff', pl, Math.atan2(bx - ax, bz - az) + Math.PI); }
  for (const [m, x, z, r, s] of [['ccrate', 27.6, 9.4, .2, 1.1], ['ccrate', 26.8, 9.5, -.2, 1.1], ['sack', 27.7, 8.4, 1, 1.1], ['barrel', 27.7, 5.2, 0, 1.05], ['plantpot', 10.1, 2.5, 0, 1.2], ['plantpot', 27.7, -5.6, 1, 1.2]]) if (m !== 'barrel' || !has('gh2')) put(m, x, 0, z, r, s * w); put('ccrate', 27.2, .37 * w, 9.45, .5, 1.1 * w);
  drawPile(dockPile);
  for (const t of W.trucks) if (t) drawTruck(t);
}
function drawTruck(t) {
  if (t.st === 'away') return; const k = pop(t.born), j = t.jig.x, mv = t.st === 'go' || t.st === 'back' ? Math.sin(T * 22) * .012 : 0; const base = () => X.at(t.x, mv, t.z).ry(t.ang).s(k); base().s(1 + j * .15, 1 - j * .3, 1); D('truck', t.col);
  for (const s of [-1, 1]) for (const f of [1.75, -1.9]) { base().t(s * .95, .44, f).rx(t.roll); D('bigwheel'); }
  if (t.job && t.st !== 'back') { for (let i = 0; i < t.got; i++) { bedSlot(i, V); base().t(V.x, V.y - j * .15, V.z); D('box', CROPS[COLCROP[t.job.c]].c); } if (t.st === 'load') bubble(t.x, 2.9, t.z - 1.4, 'i_' + COLCROP[t.job.c], t.got + '/' + t.job.n, 1.15, t.job.u > 0 ? '#ffd0c8' : '#ffffff');
    if (t.st === 'load' && t.job.u > 0) { const y = 5.5, z = t.z - 1.4, u = t.job.u, hot = u < 15 ? 1 + Math.sin(T * 9) * .07 : 1; bar(t.x, y, z, u / t.job.U, u < 15 ? '#ff5a4a' : '#ffb52e', 1.35 * hot); R.bill('i_clock', t.x, y, z, -1.25, 0, .8 * hot, .8 * hot); R.text(Math.ceil(u) + '', t.x, y, z, 0, .02, .46 * hot, '#ffffff'); } }
  else if (t === W.guest && t.st === 'idle') bubble(t.x, 2.9, t.z - 1.4, 'i_boxes', '!', 1.3 + Math.sin(T * 5) * .06, '#ffe58a');
  else if (t.st === 'idle' && S.offers.some(Boolean) && !has('lm')) bubble(t.x, 2.9, t.z - 1.4, 'i_contract', null, 1 + Math.sin(T * 5) * .06);
}

/* people standing on one spot step apart on screen only; the simulation never sees these offsets */
const crowd = [];
function spreadOut(dt) {
  crowd.length = 0; for (const l of [W.staff, W.cust]) for (const a of l) { if (a.ox === undefined) a.ox = a.oz = 0; if (R.visible(a.x, a.z, 2)) crowd.push(a); else a.ox = a.oz = 0; }
  crowd.push(player); const n = crowd.length, rr = .64;
  for (const a of crowd) a.tx = a.tz = 0;
  const still = a => a.sat && a.state === 'cafe';
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = crowd[i], b = crowd[j]; if (still(a) || still(b)) continue; let dx = a.x - b.x, dz = a.z - b.z; if (dx > rr || dx < -rr || dz > rr || dz < -rr) continue; let d = Math.hypot(dx, dz); if (d >= rr) continue;
    if (d < .05) { const q = i * 2.4 + j; dx = Math.sin(q); dz = Math.cos(q); d = 1; const h = rr * .5; push(a, b, dx * h, dz * h); } else { const h = (rr - d) * .5 / d; push(a, b, dx * h, dz * h); }
  }
  crowd.pop(); for (const a of crowd) { const m = Math.hypot(a.tx, a.tz), k = m > .42 ? .42 / m : 1; a.ox = damp(a.ox, a.tx * k, 9, dt); a.oz = damp(a.oz, a.tz * k, 9, dt); a.x += a.ox; a.z += a.oz; }
}
function push(a, b, x, z) { const k = b === player ? 2 : 1; a.tx += x * k; a.tz += z * k; b.tx -= x; b.tz -= z; }
const spreadBack = () => { for (const a of crowd) { a.x -= a.ox; a.z -= a.oz; } };

/* ---------- puppy, butterflies ---------- */
function drawDog() {
  const d = W.dog; if (!d || !R.visible(d.x, d.z, 2)) return; const k = pop(d.born, 0, .7) * 1.12, run = clamp(d.spd / 3, 0, 1), sn = Math.sin(d.phase), hop = Math.sin(d.hop * Math.PI) * .45, sit = d.sit, bob = Math.abs(sn) * .07 * run; if (k < .02) return;
  const base = () => X.at(d.x, hop + bob, d.z).ry(d.ang).s(k);
  base().t(0, sit * -.05, 0).t(0, .2, -.2).rx(-sit * .55 + sn * .07 * run).t(0, -.2, .2); D('dog_body');
  for (const s of [-1, 1]) { base().t(s * .12, .22, .2).rx(sn * s * .9 * run); D('dog_leg'); base().t(s * .13, .22 - sit * .07, -.2 + sit * .06).rx(-sn * s * .9 * run - sit * 1.1); D('dog_leg'); }
  base().t(0, .4 - sit * .13, -.32 - sit * .02).rz(Math.sin(T * (d.n || run > .3 ? 22 : 13)) * .55).rx(-.55); D('dog_tail');
  base().t(0, .56 + sit * .1 + Math.sin(T * 9) * .012, .34 - sit * .08).ry(run > .3 ? 0 : Math.sin(T * .9) * .35).rx(-.06 + sn * .06 * run).rz(run > .3 ? 0 : Math.sin(T * .55) * .16); D('dog_head');
  const n = Math.min(7, Math.ceil(d.n / 5)); for (let i = 0; i < n; i++) { base().t(0, .54 + i * .135, -.08 - i * .012 * run * 3).ry(Math.PI / 2 + (hash(i * 1.7) - .5) * .3); D('cash'); }
}
const FLUT = Array.from({ length: 9 }, (_, i) => ({ c: ['#ffffff', '#ffd84a', '#ff94c2', '#8fc7ff', '#ffb066'][i % 5], k: i * 1.7, s: [1, -1, 1, -1, 0, 0, 0, 1, -1][i], x: [1.6, 1.4, 2.4, 2, 0, 5, -6, 3, 3][i], z: [10, 14, 19, 6, 27, 24, 25, 2, 21][i] }));
function drawButterflies() { // they stay in the grass around the outermost buildings
  let lo = 0, hi = 0; for (const c of openCols()) { lo = Math.min(lo, COLX[c]); hi = Math.max(hi, COLX[c]); }
  for (const f of FLUT) {
    if (!f.s) continue; const fx = f.s > 0 ? hi + 10.6 + f.x : f.s < 0 ? lo - 10.6 - f.x : f.x, p = t => [fx + Math.sin(t * .43 + f.k) * 1.9 + Math.sin(t * 1.1 + f.k * 2) * .5, f.z + Math.cos(t * .37 + f.k * 1.3) * 2.3], [x, z] = p(T); if (!R.visible(x, z, 1)) continue;
    const [nx, nz] = p(T + .1), a = Math.atan2(nx - x, nz - z), y = 1 + Math.sin(T * 1.9 + f.k) * .35 + Math.abs(Math.sin(T * 7 + f.k)) * .1, w = Math.sin(T * 15 + f.k) * .95; for (const s of [0, Math.PI]) { X.at(x, y, z).ry(a + s).rz(.25 + w).s(.8); D('butterfly_wing', f.c); }
  }
}

/* ---------- world-space interface ---------- */
function bar(x, y, z, k, c = '#7be04f', s = 1) { R.bill('pill', x, y, z, 0, 0, 1.5 * s, .36 * s, '#2a2028'); R.bill('white', x, y, z, (-.65 + .65 * k) * s, 0, 1.3 * k * s, .17 * s, c); }
function bubble(x, y, z, icon, txt, s = 1, col = '#ffffff') { const w = txt ? 1.95 : 1.25; R.bill(txt ? 'bubblew' : 'bubble', x, y, z, 0, .55 * s, w * s, 1.4 * s, col); R.bill(icon, x, y, z, txt ? -.44 * s : 0, .67 * s, .84 * s, .84 * s); if (txt) R.text(txt, x, y, z, .42 * s, .66 * s, .5 * s, '#ffffff'); }
function drawPads() {
  if (W.title) return;
  for (const p of W.pads) {
    const b = p.b, q = b.pos(); if (p.born <= 0 || !R.visible(q.x, q.z, 3)) continue; const k = pop(p.born, 0, .7) * (1 + p.bump * .05), paid = S.paid[b.id] || 0, can = S.cash + paid >= b.cost, w = (b.w || 1.75) * k, d = (b.d || 1.75) * k, pl = can ? .5 + .5 * Math.sin(T * 5) : 0;
    R.ground('white', q.x, q.z, w, d, can ? '#1f7a34' : '#28343a', can ? .62 : .42); const f = paid / b.cost; if (f > 0) R.ground('white', q.x, q.z + d / 2 - d * f / 2, w, d * f, '#8fe35a', .85);
    const cs = .55 * k, o = .1 + pl * .09, cc = can ? '#ffffff' : '#dfe5e8'; [[-1, -1, 0], [1, -1, -Math.PI / 2], [1, 1, Math.PI], [-1, 1, Math.PI / 2]].forEach(([sx, sz, r]) => R.ground('corner', q.x + sx * (w / 2 + o - cs / 2), q.z + sz * (d / 2 + o - cs / 2), cs, cs, cc, 1, r));
    const is = Math.min(w, d) * (b.big ? .72 : .66); R.ground('i_' + b.icon, q.x, q.z - d * .13, is, is, null, 1); const left = fmt(Math.ceil(b.cost - paid)), ts = b.big ? .56 : .46, tw = R.textW(left, ts * k) + .46 * k; R.ground('i_cash', q.x - tw / 2 + .18 * k, q.z + d * .33, .5 * k, .5 * k); R.gtext(left, q.x - tw / 2 + .46 * k, q.z + d * .33, ts * k, can ? '#ffffff' : '#ffd9d2', 1, 0);
    R.ground('p_' + b.kind, q.x, q.z - d / 2 - .4 * k, 4.95 * k, .72 * k);      // what this plot is
  }
}
function drawBubbles() {
  for (const c of W.cust) {
    if (!R.visible(c.x, c.z, 1)) continue; const y = 1.75 + (c.vip ? .25 : 0), mad = c.mood === 2, inn = c.state !== 'out' && c.state !== 'cafe', f = c.happy > 0 ? 'smile' : mad ? 'mad' : c.mood ? 'meh' : null, fs = mad ? 1 + .16 * Math.max(0, 1 - c.moodT * 2.5) : 1, fr = mad ? Math.sin(T * 13 + c.x) * .1 : 0;
    if (mad && inn) { const p = 1.35 + Math.sin(T * 6) * .1; R.ground('ring', c.x, c.z, p, p, '#ff6250', .85); }        // walk up to this one
    if (c.state === 'seek' || c.state === 'take' || c.state === 'in' || c.state === 'enter') { const w = c.wants[c.wi]; if (w) bubble(c.x, y, c.z, 'i_' + (w.j ? 'jar_' : '') + COLCROP[w.c], w.got + '/' + w.n, .74, c.vip ? '#ffe58a' : mad ? '#ffd0c8' : '#ffffff'); if (f) R.bill(f, c.x, y, c.z, -.72, .98, .66 * fs, .66 * fs, null, 1, fr); }
    else if (c.state === 'queue' && c.ready && !staffed(c.reg)) { bubble(c.x, y, c.z, 'i_cash', null, .8 + Math.sin(T * 6) * .05); if (f) R.bill(f, c.x, y, c.z, -.5, 1.05, .62 * fs, .62 * fs, null, 1, fr); }
    else if (inn && f && c.happy <= 0) R.bill(f, c.x, y, c.z, 0, .5, .78 * fs, .78 * fs, null, 1, fr);
    else if (c.happy > 0) { const k = Math.min(1, (2.4 - c.happy) * 5) * Math.min(1, c.happy * 4); R.bill(mad ? 'mad' : 'smile', c.x, y, c.z, 0, .55 + Math.sin(T * 5) * .04, .85 * k, .85 * k); }
  }
  /* the price fell: a red tag over the signs of that crop */
  { const l = W.low, col = l && !l.ok && W.cols[l.c], sg = col && col.shelf.sg; if (sg) for (const g in sg) { const t = col.tabs[g]; if (+g >= tabsOf(l.c) || !R.visible(t.x, sg[g], 1)) continue; const q = 1 + Math.sin(T * 6) * .05; R.bill('pill', t.x, 2.05, sg[g] - .8, 0, 0, 1.62 * q, .72 * q, '#2a2028'); R.bill('pill', t.x, 2.05, sg[g] - .8, 0, 0, 1.46 * q, .56 * q, '#ff4a3d'); R.text('-' + l.cut + '%', t.x, 2.05, sg[g] - .8, 0, .02, .5 * q, '#ffffff'); } }
  /* a link of the chain that is stuck says what it is waiting for */
  for (const col of W.cols) if (col) { let said = 0; for (const r of col.rows) if (r && r.worker && r.worker.jam > 2.5 && said < 2 && R.visible(r.bin.x, r.z, 1)) { said++; bubble(r.bin.x, 1.0, r.z, 'i_train', '!', .82 + Math.sin(T * 5) * .03, '#ffe58a'); } for (const l of col.lines) if (R.visible(l.x, 10, 3)) { if (l.jam > 4) bubble(l.px, 1.6, l.pz, shelfFree(col) > 8 ? 'i_stocker' : W.pads.some(p => p.b.kind === 'shelf' && p.b.c === col.c) ? 'i_shelf_' + col.crop : 'i_ads', '!', .9 + Math.sin(T * 5) * .03, '#ffe58a'); else if (l.full > 6) bubble(l.x, 2.2, (WASH0 + WASH1) / 2, 'i_washer', '!', .9 + Math.sin(T * 5) * .03, '#ffe58a'); } }
  for (const a of W.staff) if (a.slow && R.visible(a.x, a.z, 1)) { for (let i = 0; i < 2; i++) { const t = (T * .55 + i * .5 + a.x) % 1; R.bill('zzz', a.x, 1.75, a.z, .25 + t * .5, t * .9, .3 + t * .3, .3 + t * .3, null, 1 - t); } }
  else if (a.act === 3 && a.actT > 0 && a.role === 'foreman') for (let i = 0; i < 3; i++) { const t = (T * 2 + i / 3) % 1; R.bill('ring', a.x + Math.sin(a.ang) * 1, 1.5, a.z + Math.cos(a.ang) * 1, 0, 0, .3 + t * 1.6, .3 + t * 1.6, '#ffffff', (1 - t) * .8); }
  for (const f of floats) { const e = ease.outCubic(Math.min(1, f.l * 1.6)), al = f.l > .9 ? 1 - (f.l - .9) / .4 : 1, s = .62 * (f.l < .18 ? ease.outBack(f.l / .18) : 1), w = R.textW(f.txt, s); if (f.icon) R.bill('i_' + f.icon, f.x, f.y, f.z, -w / 2 - .32, e * 1.1, .62, .62, null, al); R.text(f.txt, f.x, f.y, f.z, f.icon ? .1 : 0, e * 1.1, s, f.c, al); }
}
let trail = null, trailT = 0, hint = null;
function drawHint() {
  hint = W.hold || W.title ? null : hintTarget(); if (!hint || hint.ui) { trail = null; return; }
  const y = hint.y + .75 + Math.abs(Math.sin(T * 4)) * .32, rs = 1.5 + Math.sin(T * 5) * .14; X.at(hint.x, y, hint.z).ry(R.cam.yaw + Math.sin(T * 2.2) * .5).s(.78); D('arrow');
  R.ground('ring', hint.x, hint.z, rs, rs, '#ffe14a', .9);
  const d = dist(player.x, player.z, hint.x, hint.z); if (d < 2.4) { trail = null; return; }
  trailT -= DT; if (!trail || trailT <= 0) { trailT = .35; const p = findPath(player.x, player.z, hint.x, hint.z), pts = [[player.x, player.z]]; for (const q of p) pts.push([q.x, q.z]); trail = pts; }
  let acc = (T * 1.6) % .95 + .9, n = 0; trail[0] = [player.x, player.z];
  for (let i = 0; i < trail.length - 1 && n < 14; i++) { const [ax, az] = trail[i], [bx, bz] = trail[i + 1], l = dist(ax, az, bx, bz); if (l < .01) continue; while (acc < l && n < 14) { const k = acc / l, al = Math.min(1, (acc + i) * .8) * (1 - n / 15); R.ground('chev', lerp(ax, bx, k), lerp(az, bz, k), .62, .62, '#ffe14a', al * .95, Math.atan2(bx - ax, bz - az) + Math.PI); acc += .95; n++; } acc -= l; }
}

function drawWorld(t, dt) {
  T = t; DT = dt; drawOutdoors(); for (let c = 1; c < 5; c++) if (!W.cols[c]) drawUnopened(c);
  for (const c of W.cols) if (c) drawColumn(c); drawSort(); drawPads();
  spreadOut(dt); for (const a of W.staff) drawActor(a); for (const c of W.cust) drawActor(c);
  drawVan(); drawGiant(); drawGold(); drawRac(); drawStar(); drawMoles(); drawToss(); drawFall(); if (W.boost > 0 && !W.trip) { R.ground('glow', player.x, player.z, 2.6, 2.6, '#ffe14a', .55 + Math.sin(T * 8) * .15); if (Math.random() < dt * 16) burst(player.x, .2, player.z, 1, { m: 'spark', c: '#ffe27a', v1: 1, up0: 1, up: 2.5, g: 0, r: .4, l1: .8 }); }
  if (!W.trip || !W.trip.in) { drawActor(player); drawDog(); } if (townOf().fall !== 'snow') drawButterflies();
  for (const f of flies) { f.to(V); const k = f.k, e = k; X.at(lerp(f.x, V.x, e), lerp(f.y, V.y, e) + Math.sin(k * Math.PI) * f.arc, lerp(f.z, V.z, e)).ry(f.a + f.sp * k).s(1 + Math.sin(k * Math.PI) * .22); drawItem(f.t); }
  for (const p of parts) { const k = p.l / p.life, s = p.s * (k < .15 ? k / .15 : 1 - (k - .15) / .85); X.at(p.x, p.y, p.z); if (p.m === 'spark') X.ry(R.cam.yaw).rx(-R.cam.pitch + 1.2).rz(p.a); else if (p.m === 'heart') X.ry(R.cam.yaw).rx(-.7).rz(Math.sin(p.a) * .35); else X.ry(p.a).rx(p.a * 1.3); X.s(Math.max(.01, s)); D(p.m, p.c); }
  if (W.bee) { const b = W.bee, f = Math.sin(T * 60) * .7; X.at(b.x, b.y, b.z).ry(b.a); D('beebody'); for (const s of [-1, 1]) { X.at(b.x, b.y + .22, b.z).ry(b.a + (s > 0 ? 0 : Math.PI)).rz(.3 + f); D('beewing'); } R.ground('ring', b.x, b.z, 1.5, 1.5, '#ffe14a', .8); if (Math.random() < dt * 8) burst(b.x, b.y, b.z, 1, { m: 'spark', c: '#ffe27a', v1: .4, up0: -.3, up: .2, g: .6, l0: .5, l1: .9, s0: .35, s1: .7 }); }
  { const r = racLoose(); if (r && R.visible(r.x, r.z, 1)) bubble(r.x, 1.7 + (r.stack.length ? .9 : 0), r.z, 'i_rac', '!', .95 + Math.sin(T * 9) * .05, '#ffd0c8'); }
  drawBubbles(); spreadBack(); drawHint();
}

/* ---------- icons: the same 3D models shot into small pictures ---------- */
const ICON = {};
function buildSprites() {
  const person = (role, o = {}) => () => { const a = actor(Object.assign({ x: 0, z: 0, look: ROLE[role], skin: '#ffd7b0', born: 9, idle: 0, spd: o.run ? 3 : 0, phase: 1.1, ang: o.ang || 0 }, o)); a.y = -.1; if (o.hold) a.stack = Array.from({ length: o.n || 3 }, () => ({ t: o.hold, on: true, k: 1 })); drawActor(a); };
  const m = (n, y = 0, s = 1, a = 0, c, x = 0, z = 0) => () => { X.at(x, y, z).ry(a).s(s); D(n, c); };
  const all = (...f) => () => f.forEach(q => q()), face = (hat, hc) => () => { X.at(0, .3, 0).ry(.2); D('head', '#ffd7b0'); D('hat_' + hat, hc); };
  const face2 = { yaw: .35, pitch: .42 };
  const wh = (x, z) => { X.at(x, .21, z); D('twheel'); }, locoIcon = z => { X.at(0, 0, z); D('loco', '#ef4638'); for (const s of [-1, 1]) for (const q of [-.5, .02, .5]) wh(s * .52, z + q); };
  const wagonIcon = z => { X.at(0, 0, z); D('wag_base'); for (const s of [-1, 1]) for (const q of [-.45, .45]) wh(s * .5, z + q); X.at(0, .16, z); D('wag_tub', '#ef4638'); for (let i = 0; i < 20; i++) { wagSlot(i, V); X.at(V.x, V.y + .44, V.z + z).ry(i * 2); D('tomato'); } };
  const L = {
    cash: [all(m('cash', 0, 2.2, .5), m('cash', .29, 2.2, .75)), { r: .56, y: .28 }], gem: [m('gem', 0, 1), { r: .33, y: .22 }], heart: [m('heart', .5, 1, .3), { r: .56, y: .5, pitch: .2 }], star: [m('star', .5, 1, .35), { r: .52, y: .5, pitch: .2 }], coin: [m('coin', .3, 1, .4), { r: .36, y: .3, pitch: .2 }],
    picker: [person('picker', { hold: 'tomato' }), { r: 1.0, y: .9, ...face2 }], cashier: [person('cashier'), { r: .95, y: .78, ...face2 }], foreman: [person('foreman', { act: 3, actT: 1 }), { r: 1.0, y: .85, ...face2 }], packer: [person('packer', { hold: 'box0', n: 1 }), { r: .98, y: .8, ...face2 }], loader: [person('loader', { hold: 'box0', n: 2 }), { r: 1.05, y: .88, ...face2 }], cook: [person('cook', { hold: 'jar_tomato', n: 2 }), { r: 1.02, y: .95, ...face2 }], m_speed: [() => drawPress(0, 0, 1, 'tomato', { work: 0, in: 8, out: 0, prog: 0 }), { r: 1.65, y: .85, ...face2 }], logist: [person('logist', { act: 3, actT: 1 }), { r: 1.0, y: .85, ...face2 }],
    plantpot: [m('plantpot'), { r: .8, y: .62 }], fridge: [m('fridge'), { r: 1.4, y: 1.15 }], bench: [m('bench'), { r: 1.05, y: .45 }], till: [m('till', 0, 1, .2), { r: .55, y: .32 }], table: [all(m('table'), m('box', .84)), { r: 1.3, y: .6 }], truck: [all(m('truck', 0, 1, 0, '#ff7a5c'), ...[-1, 1].flatMap(s => [1.75, -1.9].map(z => m('bigwheel', .44, 1, 0, null, s * .95, z)))), { r: 2.6, y: .9, yaw: .9 }], belt: [all(m('belt', 0, 1, 0, null, -.5), m('belt', 0, 1, 0, null, .5), m('strawberry', .62, 1.1, 0, null, -.45), m('pepper', .62, 1.1, 0, null, .35)), { r: 1.0, y: .5 }],
    boxes: [all(m('box', 0, 1, 0, '#ef4638', -.34), m('box', 0, 1, 0, '#ffc21f', .34), m('box', .47, 1, .2, '#ff3b63')), { r: .8, y: .45 }], box: [m('box', 0, 1, .1, '#ef4638'), { r: .52, y: .22 }], carry: [person('picker', { look: player.look, me: true, hold: 'tomato', n: 5 }), { r: 1.15, y: 1.0, ...face2 }], shoes: [all(m('shoeicon', 0, 1, 1.75, '#ff5a4a')), { r: .62, y: .24, yaw: .25, pitch: .3 }],
    w_speed: [person('picker', { run: 1 }), { r: 1.05, y: .82, ...face2 }], w_carry: [person('picker', { hold: 'tomato', n: 5 }), { r: 1.15, y: 1.0, ...face2 }], k_speed: [person('cashier', { act: 2, actT: 1 }), { r: 1.0, y: .8, ...face2 }], p_speed: [person('packer', { act: 2, actT: 1 }), { r: 1.0, y: .8, ...face2 }], l_carry: [person('loader', { hold: 'box0', n: 3 }), { r: 1.25, y: 1.1, ...face2 }],
    c_cap: [all(...[-.86, .86].map(z => () => wagonIcon(z))), { r: 1.55, y: .5, yaw: .75, pitch: .5 }], face_me: [face('straw', '#ef4638'), { r: .54, y: .44, yaw: .2, pitch: .28 }], face_staff: [face('cap', '#ff5a4a'), { r: .54, y: .44, yaw: .2, pitch: .28 }], plus: [m('plus', .3, 1, .3), { r: .7, y: .5, yaw: .2, pitch: .2 }], train: [() => locoIcon(0), { r: 1.2, y: .75, yaw: .6, pitch: .35 }],
    washer: [all(m('washer'), m('wash_glass'), ...[-1.4, 1.4].map(z => m('lbelt', 0, 1, 0, null, 0, z)), () => { X.at(0, 1.34, 1.15); D('brush', '#ff6fa5'); X.at(0, .68, .95); D('strips'); }, ...[0, 1, 2, 3].map(i => m('tomato', .67, 1.25, i * 2, null, (i % 2 - .5) * .42, 1.35 + (i >> 1) * .4))), { r: 1.9, y: .9, yaw: .6, pitch: .45 }],
    stocker: [person('stocker', { hold: 'C04', n: 1 }), { r: 1.0, y: .85, ...face2 }], a_speed: [person('stocker', { run: 1, hold: 'C04', n: 1 }), { r: 1.05, y: .85, ...face2 }], a_carry: [person('stocker', { hold: 'C04', n: 3 }), { r: 1.2, y: 1.05, ...face2 }], ads: [m('horn', .42, 1.1, 1.75, null, -.12), { r: .62, y: .45, yaw: .2, pitch: .25 }], basket: [all(m('basket', 0, 1.4), m('tomato', .1, 1.1, 0, null, -.17), m('pepper', .1, 1.1, 0, null, .17)), { r: .5, y: .22 }], contract: [m('clip', 0, 2.6, .2), { r: .56, y: .44, pitch: .25 }], dog: [() => { const o = W.dog; W.dog = { x: 0, z: 0, ang: .15, phase: 0, spd: 0, hop: 0, born: 9, sit: 1, n: 0 }; drawDog(); W.dog = o; }, { r: .72, y: .54, yaw: .45, pitch: .3 }], gift: [m('gift', 0, 1, .3, '#ff5a7a'), { r: .78, y: .45 }], bee: [all(m('beebody', .4, 1.2, .5), () => { for (const s of [-1, 1]) { X.at(0, .66, 0).ry(s > 0 ? .5 : .5 + Math.PI).s(1.2).rz(.5); D('beewing'); } }), { r: .66, y: .5 }], bolt: [m('bolt', .5, 1, .4), { r: .56, y: .5, pitch: .2 }], upg: [() => { X.at(0, .6, 0).ry(.35).rz(Math.PI).t(0, -.58, 0); D('arrowup'); }, { r: .68, y: .6, pitch: .2 }], clock: [m('clock', .5, 1, .35), { r: .56, y: .5, pitch: .2 }], chest: [m('chest', 0, 1, .2), { r: .72, y: .42 }], bush: [m('bush'), { r: .8, y: .4 }], hatbox: [m('hat_straw', 0, 1, .2, '#ef4638'), { r: .56, y: .22 }],
    expand: [all(m('gh_sign', 0, .9), () => { for (const s of [-1, 1]) { X.at(s * .52, .58, .16).rz(s * Math.PI / 2 * 1).s(.42); D('arrow'); } }), { r: 1.05, y: .5, yaw: .2, pitch: .3 }]
  };
  L.cafe = [all(m('cafetable', 0, 1, .3), m('plate', .845, 1.3, 0, null, -.3, .2), m('jar_tomato', .87, 1.5, 0, null, -.3, .2), m('plate', .845, 1.3, 0, null, .35, -.1), m('tomato', .87, 1.7, 0, null, .35, -.1), m('stool', 0, 1, 0, null, -1.1, .3), m('stool', 0, 1, 0, null, .95, .75)), { r: 1.25, y: .55, ...face2 }];
  L.hbin = [all(m('hbin', 0, 1, 0, '#ef4638'), ...[[-.14, -.26], [.14, -.24], [-.12, .02], [.15, .03], [-.14, .28], [.13, .27], [0, .1]].map(([x, z], i) => m('tomato', i > 5 ? .5 : .34, 1, i, null, x, z))), { r: .72, y: .36, yaw: .45, pitch: .42 }]; L.ccrate = [all(m('ccrate', 0, 1.3), ...[0, 1, 2, 3].map(i => m('tomato', .2, 1.2, i, null, (i % 2 - .5) * .36, ((i >> 1) - .5) * .28))), { r: .58, y: .26, yaw: .45, pitch: .42 }];
  L.rac = [m('rac_head', .3, 1, .2), { r: .43, y: .33, yaw: .25, pitch: .2 }]; L.guest = [() => { X.at(0, .3, 0).ry(.15); D('head', '#ffd7b0'); D('hat_star'); }, { r: .56, y: .42, yaw: .2, pitch: .2 }]; L.mole = [m('mole', 0, 1, .15), { r: .62, y: .42, yaw: .2, pitch: .25 }]; L.chest_g = [m('chest_g', 0, 1, .2), { r: .72, y: .42 }];
  L.bin = [all(m('trash', 0, 1, .2), m('tomato', .66, 1.25, .4, null, -.1, .12), () => { X.at(.1, .83, -.08).rz(-.42); D('trash_lid'); }), { r: .66, y: .5, yaw: .3, pitch: .3 }]; L.cog = [m('cog', .4, 1, .25), { r: .46, y: .4, yaw: .15, pitch: .15 }];
  for (let i = 0; i < 6; i++) L['medal' + i] = [m('medal', 0, 1, .3, MEDALC[i]), { r: .62, y: .54, yaw: .15, pitch: .15 }];
  L.cup = [m('medal', 0, 1, .3, '#ffcf3f'), { r: .62, y: .5, yaw: .15, pitch: .15 }]; L.lock = [m('medal', 0, 1, .3, '#c9c0b2'), { r: .62, y: .54, yaw: .15, pitch: .15 }];
  L.shop = [all(m('counter', 0, .8), m('till', .74, .8, .2, null, .5, 0), ...[-1, 1].map(s => m('gh_post', 0, .82, 0, null, s * 1.1, -.3)), ...[0, 1, 2, 3, 4, 5].map(i => () => { X.at(-1.05 + i * .42, 1.75, -.1).rx(.5); D('awn', i % 2 ? '#ffffff' : '#ef4638'); }), m('tomato', .74, 1.3, 0, null, -.6, .1), m('tomato', .74, 1.3, 2, null, -.25, .15)), { r: 1.5, y: 1, yaw: .3, pitch: .3 }];
  L.van = [all(m('van', 0, 1, 0, '#4f93ea'), m('luggage'), ...[-1, 1].flatMap(s => [1.4, -1.4].map(z => m('bigwheel', .37, .84, 0, null, s * .84, z)))), { r: 2.6, y: 1.15, yaw: .85 }];
  L.bus = [all(m('bus', 0, 1, 0, '#ffffff'), ...[-1, 1].flatMap(s => [2.5, -2.5].map(z => m('bigwheel', .37, .84, 0, null, s, z)))), { r: 3.5, y: 1.3, yaw: .85 }];
  for (const t of TOWNS) { const d = q => (t.deco[q] || [q])[0]; L['town_' + t.id] = [all(m(d('tree1'), 0, .8, .4, null, -.75, -.5), m(d('tree2'), 0, .62, 1.2, null, .95, -.7), m(d('bush'), 0, .8, 0, null, 1.15, .45), m(d('rock'), 0, 1.0, .3, null, -1.1, .75), m(t.crops[0], 0, 4.4, .3, null, .1, .75)), { r: 2.15, y: 1.3, yaw: .2, pitch: .35 }]; }
  for (const c of Object.keys(CROPS)) {                          // every crop has its own giant and its own golden fruit
    const big = 1 / CROPS[c].h; L['giant_' + c] = [all(m(c, 0, .96 * big, .3), m('star', .75, .7, .4, null, .55, .3), m('star', .15, .45, .4, null, -.62, .45)), { r: 1.0, y: .52, yaw: .25, pitch: .3 }]; L['gold_' + c] = [all(m(c + '_gold', 0, .84 * big, .3), m('star', .62, .6, .4, null, .48, .32)), { r: .9, y: .5, yaw: .25, pitch: .3 }];
    L[c] = [m(c), { r: { pineapple: .36, corn: .29 }[c] || .27, y: { pineapple: .3, corn: .2 }[c] || .17, yaw: .3, pitch: .35 }];
    L['bed_' + c] = [() => { X.at(0, 0, 0); D('bed_' + c); if (c === 'tomato') D('trellis'); const n = PLANTX[c]; for (let i = 0; i < n; i++) put('plant_' + c, n === 6 ? -2.6 + i * 1.04 : -2.4 + i * 1.2, 0, 0, i); for (const s of SLOTS[c]) put(c, s[0], s[1], s[2], s[0], 1.5); }, { r: 2.6, y: .8, yaw: .45, line: .035 }];
    L['shelf_' + c] = [() => { X.at(0, 0, 0).ry(Math.PI / 2); D('stall', CROPS[c].c); X.at(0, 0, -.82); D('tab_sign'); X.at(0, 1.16, -.7).s(1.5); D(c); for (let i = 0; i < 12; i++) { X.at((i % 4 - 1.5) * .345, .48, (((i / 4) | 0) - 1) * .4).ry(i); D(c); } }, { r: 1.15, y: .8, yaw: .3 }];
    L['gh_' + c] = [() => { X.at(0, 0, 0).s(.25); X.push(); D('gh_back'); D('gh_backg'); X.pop(); X.push().t(0, 0, 7).s(1, 1, 1); D('gh_front'); X.pop(); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { X.push().t(s * 9, 0, 1.75 + i * 3.5); D('gh_side'); D('gh_sideg'); X.pop(); } put(c, 0, .1, 1.0, 0, 4.4); }, { r: 1.95, y: .55, yaw: .35, line: .035 }];
    L['jar_' + c] = [m('jar_' + c, 0, 1, .1), { r: .29, y: .21, yaw: .25, pitch: .3 }]; L['press_' + c] = [() => { drawPress(0, 0, 1, c, { work: 0, in: 8, out: 0, prog: 0 }); for (let i = 0; i < 6; i++) { traySlot(0, i, V); X.at(PRESS.z - V.z, V.y, V.x - PRESS.x); D('jar_' + c); } }, { r: 1.6, y: .85, yaw: .35, pitch: .4 }];
    L['price_' + c] = [all(m('coin', .32, 1.15, .4, null, .3, -.2), m(c, 0, 1.7, 0, null, -.18, .2)), { r: .56, y: .3, yaw: .2, pitch: .3 }]; L['grow_' + c] = [all(m('can', .1, 1, .3, null, -.12, -.3), m(c, 0, 1.5, 0, null, .28, .3)), { r: .72, y: .36, yaw: .2, pitch: .35 }];
  }
  for (const h of HATS) L['hat_' + h.id] = [() => { X.at(0, .3, 0).ry(.15); D('head', '#ffd7b0'); D('hat_' + h.id, player.look.hatc); }, { r: ['wizard', 'party', 'santa', 'king', 'uni'].includes(h.id) ? .62 : .54, y: ['wizard', 'party', 'santa', 'king', 'uni'].includes(h.id) ? .55 : .44, yaw: .2, pitch: .28 }];
  const svT = T, svH = S.hat; S.hat = 'straw'; T = 0;
  const names = Object.keys(L), pics = R.icons(160, names.map(k => L[k]));
  for (let i = 0; i < names.length; i++) { const k = names[i], c = ICON[k] = pics[i]; if (!/^(price|grow|hat|giant|gold)_|^(guest|mole|chest_g|bin|cog)$|^medal|_speed$|_carry$|_cap$/.test(k)) R.slot('i_' + k, 144, 144, x => x.drawImage(c, 0, 0, 144, 144)); }
  T = svT; S.hat = svH;
  const INK = '#241a22';
  R.slot('bubble', 128, 144, x => { x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = 7; x.lineJoin = 'round'; x.beginPath(); x.arc(64, 60, 54, Math.PI * .62, Math.PI * .38); x.lineTo(64, 137); x.closePath(); x.fill(); x.stroke(); });
  R.slot('bubblew', 200, 144, x => { x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = 7; x.lineJoin = 'round'; x.beginPath(); x.moveTo(60, 6); x.lineTo(140, 6); x.arc(140, 60, 54, -Math.PI / 2, Math.PI / 2); x.lineTo(116, 114); x.lineTo(100, 137); x.lineTo(84, 114); x.lineTo(60, 114); x.arc(60, 60, 54, Math.PI / 2, Math.PI * 1.5); x.closePath(); x.fill(); x.stroke(); });
  R.slot('pill', 168, 40, x => { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(1, 1, 166, 38, 19); x.fill(); });
  R.slot('ring', 160, 160, x => { x.strokeStyle = '#fff'; x.lineWidth = 13; x.beginPath(); x.arc(80, 80, 70, 0, TAU); x.stroke(); x.globalAlpha = .22; x.fillStyle = '#fff'; x.fill(); });
  R.slot('glow', 128, 128, x => { const g = x.createRadialGradient(64, 64, 8, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  R.slot('corner', 64, 64, x => { x.strokeStyle = '#fff'; x.lineWidth = 13; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(8, 55); x.lineTo(8, 14); x.quadraticCurveTo(8, 8, 14, 8); x.lineTo(55, 8); x.stroke(); });
  R.slot('chev', 96, 96, x => { x.strokeStyle = INK; x.lineCap = x.lineJoin = 'round'; x.lineWidth = 34; const p = () => { x.beginPath(); x.moveTo(20, 66); x.lineTo(48, 32); x.lineTo(76, 66); x.stroke(); }; p(); x.strokeStyle = '#fff'; x.lineWidth = 20; p(); });
  R.slot('zzz', 64, 64, x => { x.lineCap = x.lineJoin = 'round'; const p = () => { x.beginPath(); x.moveTo(16, 15); x.lineTo(48, 15); x.lineTo(16, 49); x.lineTo(48, 49); x.stroke(); }; x.strokeStyle = INK; x.lineWidth = 20; p(); x.strokeStyle = '#bfe4ff'; x.lineWidth = 10; p(); });
  /* faces show the mood of a customer: happy, bored, cross */
  const mood = k => x => {
    x.lineWidth = 7; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = INK; x.fillStyle = ['#ffd84a', '#ffb545', '#ff6250'][k]; x.beginPath(); x.arc(64, 64, 56, 0, TAU); x.fill(); x.stroke(); x.fillStyle = INK; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(64 + s * 19, k ? 56 : 50, 6.5, k ? 9 : 11, 0, 0, TAU); x.fill(); }
    if (!k) { x.beginPath(); x.moveTo(34, 72); x.quadraticCurveTo(64, 80, 94, 72); x.quadraticCurveTo(88, 104, 64, 104); x.quadraticCurveTo(40, 104, 34, 72); x.fill(); x.fillStyle = '#ff6f7d'; x.beginPath(); x.ellipse(64, 97, 14, 7, 0, 0, TAU); x.fill(); return; }
    x.lineWidth = 9; x.beginPath(); if (k === 1) { x.moveTo(42, 88); x.lineTo(86, 84); } else { x.moveTo(40, 95); x.quadraticCurveTo(64, 72, 88, 95); } x.stroke(); if (k === 2) for (const s of [-1, 1]) { x.beginPath(); x.moveTo(64 + s * 36, 32); x.lineTo(64 + s * 10, 45); x.stroke(); }
  };
  ['smile', 'meh', 'mad'].forEach((n, k) => { R.slot(n, 128, 128, mood(k)); const c = ICON[n] = document.createElement('canvas'); c.width = c.height = 128; mood(k)(c.getContext('2d')); });
  /* names on the building plots, one drawing area each, redrawn when the language changes */
  for (const k in TXT.ru) if (k.startsWith('p_')) R.slot(k, 330, 48, () => { });
  // glyphs for numbers floating in the world
  for (const ch of '0123456789KMBTACDE.,+-/xX%!:') { const f = 58; R.atlas.getContext('2d').font = `${f}px MLG`; const w = R.atlas.getContext('2d').measureText(ch).width; const s = R.slot('g' + ch, Math.ceil(w + 22), 84, (x, W0) => { x.font = `${f}px MLG`; x.textBaseline = 'alphabetic'; x.textAlign = 'center'; x.lineJoin = 'round'; x.strokeStyle = INK; x.lineWidth = 15; x.strokeText(ch, W0 / 2, 62); x.fillStyle = '#fff'; x.fillText(ch, W0 / 2, 62); }); s.adv = (w + 1) / 64; }
  if (R.slots['gM']) for (const ch of 'AX') if (!R.slots['g' + ch]) console.warn('glyph', ch);
  plotNames();
}
function plotNames() {
  const x = R.atlas.getContext('2d'); for (const k in TXT.ru) if (k.startsWith('p_')) { const s = R.slots[k]; x.save(); x.beginPath(); x.rect(s.x, s.y, s.w, s.h); x.clip(); x.clearRect(s.x, s.y, s.w, s.h); x.font = '30px MLG'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.strokeStyle = '#241a22'; x.lineWidth = 10; x.strokeText(tr(k), s.x + s.w / 2, s.y + 35); x.fillStyle = '#fff'; x.fillText(tr(k), s.x + s.w / 2, s.y + 35); x.restore(); }
  R.uploadAtlas();
}
