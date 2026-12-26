'use strict';
/* ---------- layout (world units, z grows towards the camera) ---------- */
const PITCH = 20, COLX = [0, -PITCH, 38, -2 * PITCH, 38 + PITCH];             // the truck yard lies between the first shop and the third one
const COLCROP = ['tomato', 'strawberry', 'pepper', 'eggplant', 'pineapple'];   // rewritten by applyTown()
/* every town has its own season, first crop and scenery; after the last one they repeat with a bigger bonus */
const TOWNS = [
  { id: 'meadow', crops: ['tomato', 'strawberry', 'pepper', 'eggplant', 'pineapple'], pal: { grass: '#8fe766', grass2: '#7fdc55', field: '#7fd35a', field2: '#74c950', walk: '#d3c7b7' }, deco: {} },
  { id: 'autumn', crops: ['pumpkin', 'corn', 'tomato', 'pepper', 'eggplant'], pal: { grass: '#d3dc63', grass2: '#c5cf53', field: '#c3bd4a', field2: '#b8ae42', walk: '#d9c6b0' }, plot: 'patch', fall: 'leaf', deco: { tree1: ['tree1_a', 'tree1_r'], bush: ['bush_a'], tuft: ['tuft_a'], rock: ['rock', 'leafpile'] } },
  { id: 'winter', crops: ['mushroom', 'strawberry', 'corn', 'pumpkin', 'pineapple'], pal: { grass: '#e6f1f9', grass2: '#d8e8f4', field: '#cfe1ef', field2: '#c3d8ea', walk: '#ccd3dc' }, plot: 'ice', fall: 'snow', deco: { tree1: ['tree1_w'], tree2: ['tree2_w'], bush: ['bush_w'], tuft: ['tuft_w'], flower: ['tuft_w'], rock: ['snowman'], house1: ['house1_w'], house2: ['house2_w'], house3: ['house3_w'] } },
  { id: 'beach', crops: ['watermelon', 'pineapple', 'pepper', 'corn', 'strawberry'], pal: { grass: '#ffe4a6', grass2: '#f9d891', field: '#f0ca7c', field2: '#e6bd6c', walk: '#e8d6bd' }, plot: 'pool', deco: { tree1: ['palm'], tree2: ['palm'], bush: ['bush', 'umbrella'], tuft: ['tuft', 'tuft_a'], rock: ['starfish', 'beachball'] } }
];
const Z = {
  roadN0: -24, roadN1: -17, walk1: -12.4, shop0: -12, shop1: 6, rail0: 8.1, line1: 5.3, hop: 12.9, gh0: 15, seg: 3.5, row0: 16.25,
  belt: 4.68, pal: -.9, dock: -4.9, truck: -9.2, lane: -18.7
};
/* the truck yard: right beside the first shop, a gate in the wall leads there, the trucks leave by the street */
const YARD = { x0: 9.4, x1: 28.5, z1: 10.4 }, GATE = { z0: -2.7, z1: .3 }, BIN = { x: 12.7, z: 4.9 }, palX = c => 13.4 + c * 2.4, inYard = (x, z) => x > YARD.x0 && x < YARD.x1 && z < YARD.z1 + .6;
const MAXSEG = 6, LINEX = 4.3, PALX = 1.42, PALZ = 4.5, HOP_CAP = 60, PAL_CAP = 12, BIN_CAP = 14, PER_CRATE = 4;   // greenhouse length, washing line, crates
/* the shop is one straight street from the beds to the door: stands along both sides of it, everything else along the walls */
const TAB = 18, TABMAX = 8, TABX = 2.75, TABZ = [1.85, .3, -2.8, -4.35];    // places on one stand, how many stands, where they are
const tabPos = (c, k) => ({ x: COLX[c] + (k % 2 ? -1 : 1) * TABX, z: TABZ[k >> 1], sd: k % 2 ? -1 : 1 });
const PRESS = { x: -7.9, z: 2.4 }, STAND = { x: -8.1, z: -2.2 }, CAFE = { x: 6.9, z: 2.1 };   // kitchen along the left wall, guest table in the right corner
const JAR_IN = 2, JAR_VAL = 5, PRESS_CAP = 16, TRAY_CAP = 12, STAND_CAP = 15;
const VAN = { x: 26.8, z: -9, pad: -4.3 };                         // the blue van that leaves for the next town
const BAYX = [13.6, 18.2, 22.8];
const TABLES = [[17, 3.4], [21.4, 3.4], [17, 7.4], [21.4, 7.4]];
const ghEnd = seg => Z.gh0 + Z.seg * seg + 1.3;                   // a free lane in front of the last beds
const rowPos = (c, i) => ({ x: COLX[c] + (i % 2 ? 1 : -1) * 5.7, z: Z.row0 + Z.seg * (i >> 1), side: i % 2 ? 1 : -1 });
const regPos = (c, i) => ({ x: COLX[c] + (i ? -6.6 : 6.6), z: -7.9, sd: i ? -1 : 1 });       // sd: the side where the cashier stands

/* ---------- economy ---------- */
const PRICE = [5, 24, 110, 520, 2500];
const COLK = [1, 14, 90, 520, 2900];
const OPENCOST = [0, 4400, 50000, 400000, 3000000];

/* buildables: id, cost, req[], pos, icon, kind */
const BUILD = [], BY = {};
(function () {
  const add = o => { BUILD.push(o); BY[o.id] = o; };
  for (let c = 0; c < 5; c++) {
    const X0 = COLX[c], k = COLK[c], co = v => nice(v * k), first = 'gh' + c, dir = Math.sign(X0);
    const row = i => { const p = rowPos(c, i); return { x: p.x, z: p.z + .1 }; };
    const wrk = i => { const p = rowPos(c, i); return { x: X0 + p.side * 6.4, z: p.z + 1.75 }; };
    const end = off => () => ({ x: X0 + off, z: ghEnd(colSeg(c)) + 1.8 }), bed = 'bed_' + COLCROP[c];
    if (c) add({ id: first, cost: OPENCOST[c], req: c === 1 ? ['t1', 'w0_4'] : ['m' + (c - 1), 'gh' + (c - 1)], pos: () => ({ x: X0 - dir * 8.4, z: 7.4 }), icon: 'gh_' + COLCROP[c], kind: 'gh', c, w: 2.9, d: 2.2, big: 1 });
    const F = c ? [first] : [];
    /* the greenhouse starts with room for two beds and grows by two more with every extension */
    const RC = [0, 30, 200, 340, 800, 1200, 2800, 3800, 8500, 11000, 22000, 29000], WC = [50, 160, 260, 440, 950, 1350, 3300, 4400, 9800, 13000, 26000, 34000], EC = [0, 190, 700, 2500, 7800, 20000];
    for (let i = 0; i < 12; i++) {
      if (i) add({ id: `r${c}_${i}`, cost: co(RC[i]), req: i === 1 ? (c ? F : ['@sold6']) : i % 2 ? [`w${c}_${i - 1}`] : [`e${c}_${i >> 1}`], pos: () => row(i), icon: bed, kind: 'row', c, i, w: 3, d: 1.7 });
      add({ id: `w${c}_${i}`, cost: co(WC[i]), req: i ? [`r${c}_${i}`].concat(i === 1 ? [c ? `a${c}_0` : 'sort'] : []) : [`r${c}_1`], pos: () => wrk(i), icon: 'picker', kind: 'worker', c, i });
    }
    for (let n = 1; n < 6; n++) add({ id: `e${c}_${n}`, cost: co(EC[n]), req: n === 3 ? ['m' + c] : [`w${c}_${2 * n - 1}`], pos: end(3.4), icon: 'expand', kind: 'expand', c, n: n + 1 });
    add({ id: `k${c}_0`, cost: co(90), req: [`w${c}_0`], pos: () => ({ x: X0 + 8, z: -4.2 }), icon: 'cashier', kind: 'cashier', c, i: 0 });
    add({ id: `a${c}_0`, cost: co(120), req: [`k${c}_0`], pos: () => ({ x: X0 + 4.9, z: 4.2 }), icon: 'stocker', kind: 'stocker', c, i: 0 });
    /* eight stands, one after the other */
    [[150, c ? `a${c}_0` : '@ship1'], [420, `w${c}_2`], [1000, `w${c}_3`], [2200, `w${c}_5`], [4800, `w${c}_6`], [9500, `w${c}_8`], [17000, `w${c}_9`]].forEach(([cost, r], i) => add({ id: `s${c}_${i + 2}`, cost: co(cost), req: i ? [`s${c}_${i + 1}`, r] : [r], pos: () => tabPos(c, i + 1), icon: 'shelf_' + COLCROP[c], kind: 'shelf', c, n: i + 2, w: 1.5, d: 1.5 }));
    add({ id: `d${c}_0`, cost: co(320), req: [`s${c}_2`], pos: () => ({ x: X0 - 4.4, z: -9.4 }), icon: 'plantpot', kind: 'decor', c, n: 0 });
    add({ id: `g${c}_1`, cost: co(320), req: [`w${c}_2`], pos: () => ({ x: X0 - 6.6, z: -7.9 }), icon: 'till', kind: 'reg', c, i: 1, w: 1.7, d: 3 });
    add({ id: `k${c}_1`, cost: co(400), req: [`g${c}_1`], pos: () => ({ x: X0 - 8, z: -4.4 }), icon: 'cashier', kind: 'cashier', c, i: 1 });
    add({ id: `j${c}`, cost: co(620), req: [`w${c}_3`], pos: () => ({ x: X0 + PRESS.x, z: PRESS.z }), icon: 'press_' + COLCROP[c], kind: 'mach', c, w: 1.9, d: 2.8, big: 1 });
    add({ id: `q${c}`, cost: co(750), req: [`j${c}`], pos: () => ({ x: X0 - 5.4, z: 1.2 }), icon: 'cook', kind: 'cook', c });
    add({ id: `f${c}`, cost: co(850), req: [`q${c}`], pos: () => ({ x: X0 + CAFE.x, z: CAFE.z }), icon: 'cafe', kind: 'cafe', c, w: 2.2, d: 2 });
    add({ id: `a${c}_1`, cost: co(900), req: [`s${c}_3`], pos: () => ({ x: X0 - 4.6, z: 4.2 }), icon: 'stocker', kind: 'stocker', c, i: 1 });
    add({ id: `d${c}_1`, cost: co(1400), req: [`s${c}_3`, `d${c}_0`], pos: () => ({ x: X0 - 4.9, z: -9.8 }), icon: 'fridge', kind: 'decor', c, n: 1 });
    add({ id: `h${c}`, cost: co(1700), req: [`w${c}_5`], pos: () => ({ x: X0 - LINEX, z: 10.4 }), icon: 'washer', kind: 'wash', c, w: 2.4, d: 3, big: 1 });
    add({ id: `m${c}`, cost: co(c ? 1450 : 1900), req: [`w${c}_5`], pos: end(-3.4), icon: 'foreman', kind: 'manager', c, w: 2.1, d: 2.1, big: 1 });
    add({ id: `d${c}_2`, cost: co(6500), req: [`d${c}_1`, `m${c}`], pos: () => c ? { x: X0 + 7.4, z: 4.9 } : { x: 7.9, z: -4.3 }, icon: 'bench', kind: 'decor', c, n: 2 });
    if (c) add({ id: `b${c}`, cost: co(700), req: [first, `w${c}_2`].concat(c > 2 ? ['b' + (c - 2)] : []), pos: () => c & 1 ? { x: BIN.x, z: 8.8 } : { x: 26.4, z: 2.6 }, icon: 'belt', kind: 'belt', c, w: 2.4, d: 2 });
  }
  const T = (id, cost, req, x, z, icon, kind, o = {}) => add(Object.assign({ id, cost, req, pos: () => ({ x, z }), icon, kind }, o));
  T('sort', 120, ['a0_0'], 12.4, -1.2, 'boxes', 'sort', { w: 3, d: 2.2, big: 1 });
  T('p0', 260, ['sort', '@ship1'], 19.2, 5.6, 'packer', 'packer', { i: 0 });
  T('l0', 340, ['p0', 'e0_1'], 15.9, -5.6, 'loader', 'loader', { i: 0 });
  T('l1', 2400, ['t1'], 20.5, -5.6, 'loader', 'loader', { i: 1 });
  T('tb1', 2800, ['t1'], 21.4, 3.4, 'table', 'table', { i: 1, w: 2.6, d: 1.6 });
  T('p1', 3200, ['tb1'], 23.7, 5.6, 'packer', 'packer', { i: 1 });
  T('t1', 1200, ['l0', 'k0_1'], 18.2, -8.9, 'truck', 'truck', { i: 1, w: 2.6, d: 3 });
  T('lm', 7000, ['t1', 'p1'], 25.9, -.8, 'logist', 'logist', { w: 2.1, d: 2.1, big: 1 });
  T('tb2', 55000, ['p1', 'gh1'], 17, 7.4, 'table', 'table', { i: 2, w: 2.6, d: 1.6 });
  T('p2', 65000, ['tb2'], 19.2, 9.2, 'packer', 'packer', { i: 2 });
  T('l2', 70000, ['t1', 'gh1'], 24.9, -5.5, 'loader', 'loader', { i: 2 });
  T('t2', 180000, ['l2', 'lm'], 22.8, -8.9, 'truck', 'truck', { i: 2, w: 2.6, d: 3 });
  T('tb3', 700000, ['p2', 'gh2'], 21.4, 7.4, 'table', 'table', { i: 3, w: 2.6, d: 1.6 });
  T('p3', 850000, ['tb3'], 23.7, 9.2, 'packer', 'packer', { i: 3 });
  T('town', 25000000, ['m3', 'sort'], VAN.x, VAN.pad, 'van', 'town', { w: 3, d: 2.3, big: 1 });
  T('l3', 1100000, ['t2', 'gh2'], 11, -7.7, 'loader', 'loader', { i: 3 });
})();

/* ---------- upgrades: value(l), cost(l) ---------- */
const UPG = {
  cap: { tab: 'me', icon: 'carry', bdg: 'plus', max: 17, val: l => 3 + l, cost: l => 45 * Math.pow(1.85, l) },
  speed: { tab: 'me', icon: 'shoes', bdg: 'bolt', max: 12, val: l => 5.6 * (1 + .06 * l), cost: l => 70 * Math.pow(2.05, l), pct: l => 6 * l },
  wspeed: { tab: 'gh', icon: 'w_speed', bdg: 'bolt', max: 18, val: l => 1 + .14 * l, cost: l => 85 * Math.pow(1.82, l), pct: l => 14 * l, req: 'w0_0' },
  wcap: { tab: 'gh', icon: 'w_carry', bdg: 'plus', max: 10, val: l => 2 + l, cost: l => 150 * Math.pow(2.5, l), req: 'w0_0' },
  aspeed: { tab: 'shop', icon: 'a_speed', bdg: 'bolt', max: 14, val: l => 1 + .14 * l, cost: l => 110 * Math.pow(1.86, l), pct: l => 14 * l, req: 'a0_0' },
  acap: { tab: 'shop', icon: 'a_carry', bdg: 'plus', max: 5, val: l => 2 + l, cost: l => 240 * Math.pow(2.8, l), req: 'a0_0' },
  kspeed: { tab: 'shop', icon: 'k_speed', bdg: 'bolt', max: 15, val: l => 1 + .12 * l, cost: l => 180 * Math.pow(1.9, l), pct: l => 12 * l, req: 'k0_0' },
  pspeed: { tab: 'ship', icon: 'p_speed', bdg: 'bolt', max: 15, val: l => 1 + .12 * l, cost: l => 420 * Math.pow(1.85, l), pct: l => 12 * l, req: 'p0' },
  lcap: { tab: 'ship', icon: 'l_carry', bdg: 'plus', max: 6, val: l => 1 + l, cost: l => 700 * Math.pow(3.6, l), req: 'l0' },
  ccap: { tab: 'line', icon: 'c_cap', bdg: 'plus', max: 14, val: l => 12 + 6 * l, cost: l => 120 * Math.pow(1.88, l), req: 'r0_1' },
  cspeed: { tab: 'line', icon: 'train', bdg: 'bolt', max: 12, val: l => 4 * (1 + .11 * l), cost: l => 150 * Math.pow(1.92, l), pct: l => 11 * l, req: 'r0_1' },
  hspeed: { tab: 'line', icon: 'washer', bdg: 'bolt', max: 14, val: l => 2 * (1 + .15 * l), cost: l => 130 * Math.pow(1.85, l), req: 'a0_0' },
  ads: { tab: 'shop', icon: 'ads', bdg: 'plus', max: 20, val: l => 1 + .13 * l, cost: l => 140 * Math.pow(1.85, l), pct: l => 13 * l, req: 'k0_0' },
  basket: { tab: 'shop', icon: 'basket', bdg: 'plus', max: 8, val: l => 3 + l, cost: l => 400 * Math.pow(2.9, l), req: 's0_2' },
  deal: { tab: 'ship', icon: 'contract', bdg: 'coin', max: 15, val: l => 1 + .1 * l, cost: l => 500 * Math.pow(1.95, l), pct: l => 10 * l, req: 'p0' },
  mspeed: { tab: 'shop', icon: 'm_speed', bdg: 'bolt', max: 12, val: l => 1 + .15 * l, cost: l => 450 * Math.pow(1.95, l), pct: l => 15 * l, req: 'j0' },
  tspeed: { tab: 'ship', icon: 'truck', bdg: 'bolt', max: 10, val: l => 1 + .15 * l, cost: l => 900 * Math.pow(2.1, l), pct: l => 15 * l, req: 'l0' }
};
for (let c = 0; c < 5; c++) {
  UPG['price' + c] = { tab: 'shop', c, icon: 'price_' + COLCROP[c], bdg: 'coin', max: 30, val: l => PRICE[c] * Math.pow(1.13, l), cost: l => 60 * COLK[c] * Math.pow(1.52, l), money: 1, req: c ? 'gh' + c : null };
  UPG['grow' + c] = { tab: 'gh', c, icon: 'grow_' + COLCROP[c], bdg: 'bolt', max: 15, val: l => 1 + .12 * l, cost: l => 80 * COLK[c] * Math.pow(1.75, l), pct: l => 12 * l, req: c ? 'gh' + c : null };
}

/* the upgrade window follows the way of a vegetable over the map: you, greenhouse, train, shop, trucks; the order never changes */
const five = k => [0, 1, 2, 3, 4].map(c => k + c);
const SECT = {
  me: [['g_me', ['cap', 'speed']]],
  gh: [['g_pick', ['wspeed', 'wcap']], ['g_crop', five('grow')]],
  line: [['g_train', ['cspeed', 'ccap']], ['g_wash', ['hspeed']]],
  shop: [['g_cust', ['ads', 'basket']], ['g_price', five('price')], ['g_stock', ['aspeed', 'acap']], ['g_till', ['kspeed', 'mspeed']]],
  ship: [['g_pack', ['pspeed', 'lcap']], ['g_ord', ['deal', 'tspeed']]]
};

/* ---------- quests: short chapters, each one opens something new and ends with a present ---------- */
/* a quest: [type, arg, amount, gems] */
const CHAPS = [
  { id: 'c1', icon: 'crop0', r: { g: 10, hat: 'cap' }, q: [['pick', 0, 3, 0], ['load', 0, 3, 0], ['stock', 0, 1, 0], ['serve', 0, 1, 0], ['collect', 0, 5, 0], ['sell', 0, 6, 2], ['buy', 'r0_1', 1, 2], ['up', 'cap', 1, 3], ['buy', 'w0_0', 1, 3], ['buy', 'k0_0', 1, 4], ['buy', 'a0_0', 1, 4]] },
  { id: 'c2', icon: 'truck', r: { g: 15 }, q: [['buy', 'sort', 1, 5], ['deal', 0, 1, 2], ['pack', 0, 2, 3], ['ship', 0, 1, 6], ['buy', 's0_2', 1, 3], ['giant', 0, 1, 6], ['buy', 'w0_1', 1, 3], ['buy', 'p0', 1, 4], ['ship', 0, 2, 6]] },
  { id: 'c3', icon: 'expand', r: { g: 12, hat: 'leafy' }, q: [['up', 'price0', 2, 3], ['buy', 'e0_1', 1, 5], ['buy', 'r0_2', 1, 3], ['gold', 0, 1, 6], ['buy', 'w0_2', 1, 4]] },
  { id: 'c4', icon: 'loader', r: { g: 15 }, q: [['buy', 'l0', 1, 5], ['rush', 0, 1, 10], ['buy', 'r0_3', 1, 4], ['buy', 'w0_3', 1, 4], ['up', 'ccap', 3, 5], ['gold', 0, 2, 8]] },
  { id: 'c5', icon: 'shop', r: { g: 20 }, q: [['buy', 'g0_1', 1, 5], ['buy', 'k0_1', 1, 5], ['buy', 's0_3', 1, 5], ['rac', 0, 1, 8], ['up', 'ads', 2, 5], ['star', 0, 1, 10], ['buy', 'd0_0', 1, 5], ['buy', 't1', 1, 10], ['ship', 0, 3, 8]] },
  { id: 'c6', icon: 'press0', r: { g: 20, hat: 'frog' }, q: [['buy', 'j0', 1, 8], ['cook', 0, 3, 4], ['sellj', 0, 3, 5], ['buy', 'q0', 1, 6], ['dog', 0, 1, 5], ['buy', 'f0', 1, 6], ['cafe', 0, 3, 6], ['buy', 'a0_1', 1, 6], ['up', 'hspeed', 3, 5]] },
  { id: 'c7', icon: 'expand', r: { g: 20 }, q: [['buy', 'e0_2', 1, 8], ['buy', 'r0_4', 1, 5], ['mole', 0, 3, 10], ['buy', 'w0_4', 1, 5], ['up', 'price0', 7, 6], ['buy', 'r0_5', 1, 5], ['buy', 'w0_5', 1, 6], ['rush', 0, 2, 10]] },
  { id: 'c8', icon: 'gh1', r: { g: 25 }, q: [['buy', 'gh1', 1, 25], ['sell', 1, 12, 8], ['buy', 'r1_1', 1, 6], ['buy', 'w1_0', 1, 8]] },
  { id: 'c9', icon: 'foreman', r: { g: 25 }, q: [['buy', 'm0', 1, 10], ['buy', 'h0', 1, 10], ['buy', 's0_4', 1, 6], ['buy', 'l1', 1, 8]] },
  { id: 'c10', icon: 'logist', r: { g: 30, hat: 'bee' }, q: [['buy', 'tb1', 1, 8], ['buy', 'p1', 1, 8], ['buy', 'lm', 1, 12], ['ship', 0, 3, 10], ['buy', 'w1_2', 1, 10], ['buy', 'b1', 1, 12]] },
  { id: 'c11', icon: 'shelf0', r: { g: 30 }, q: [['buy', 'e0_3', 1, 12], ['buy', 'w0_7', 1, 10], ['buy', 'd0_1', 1, 8], ['buy', 's0_5', 1, 8], ['up', 'price1', 5, 10]] },
  { id: 'c12', icon: 'gh2', r: { g: 40 }, q: [['buy', 'j1', 1, 12], ['bee', 0, 1, 6], ['buy', 'e1_2', 1, 12], ['buy', 'm1', 1, 15], ['buy', 'gh2', 1, 40]] },
  { id: 'c13', icon: 'packer', r: { g: 40 }, q: [['sell', 2, 50, 15], ['giant', 0, 3, 10], ['buy', 'e0_4', 1, 15], ['buy', 'w0_9', 1, 12], ['buy', 's0_7', 1, 10], ['buy', 'l2', 1, 12], ['buy', 'tb2', 1, 12]] },
  { id: 'c14', icon: 'truck', r: { g: 45 }, q: [['buy', 'p2', 1, 12], ['rush', 0, 3, 15], ['buy', 't2', 1, 18], ['buy', 'j2', 1, 15], ['buy', 'b2', 1, 15], ['up', 'cap', 9, 12], ['buy', 'm2', 1, 20]] },
  { id: 'c15', icon: 'gh3', r: { g: 50 }, q: [['buy', 'gh3', 1, 60], ['sell', 3, 80, 20], ['buy', 'e0_5', 1, 20], ['buy', 'w0_11', 1, 20], ['buy', 's0_8', 1, 12], ['sellj', 0, 100, 15]] },
  { id: 'c16', icon: 'cup', r: { g: 55 }, q: [['buy', 'j3', 1, 20], ['buy', 'b3', 1, 20], ['rac', 0, 5, 18], ['ship', 0, 12, 20], ['buy', 'm3', 1, 25]] },
  { id: 'c17', icon: 'van', r: { g: 100 }, q: [['buy', 'gh4', 1, 100], ['sell', 4, 100, 30], ['buy', 'j4', 1, 30], ['buy', 'b4', 1, 30], ['buy', 'm4', 1, 50], ['buy', 'town', 1, 80]] }
];
const QUESTS = CHAPS.flatMap(c => c.q), CHAP0 = []; CHAPS.reduce((n, c) => { CHAP0.push(n); return n + c.q.length; }, 0);
const chapOf = q => { let i = CHAPS.length; if (q < QUESTS.length) { i = 0; while (i + 1 < CHAPS.length && q >= CHAP0[i + 1]) i++; } return i; };
const ENDLESS = [['rush', 0, 4, 15], ['gold', 0, 6, 12], ['serve', 0, 150, 12], ['ship', 0, 12, 15], ['bee', 0, 3, 12], ['sellany', 0, 500, 14], ['pack', 0, 60, 12], ['sellj', 0, 80, 14], ['rac', 0, 3, 14], ['giant', 0, 3, 14], ['star', 0, 2, 16], ['mole', 0, 8, 14], ['cafe', 0, 60, 12]];

/* ---------- hats (cost in gems, two of them lie only in golden chests): the one you wear works at full strength, every one you own adds a little to all prices ---------- */
const HATS = [
  { id: 'straw', cost: 0, p: [] }, { id: 'uni', chest: 4, p: [['price', 35], ['speed', 15]] }, { id: 'king', chest: 8, p: [['price', 60], ['staff', 30]] }, { id: 'cap', cost: 60, p: [['speed', 10]] }, { id: 'leafy', cost: 120, p: [['grow', 15]] }, { id: 'frog', cost: 200, p: [['cap', 2]] },
  { id: 'bee', cost: 350, p: [['grow', 35]] }, { id: 'party', cost: 500, p: [['price', 20]] }, { id: 'chef', cost: 800, p: [['price', 30]] }, { id: 'wizard', cost: 1200, p: [['staff', 40]] },
  { id: 'halo', cost: 1800, p: [['price', 45], ['speed', 25]] }, { id: 'crown', cost: 3000, p: [['price', 70], ['staff', 25]] },
  { id: 'pump', cost: 3500, p: [['price', 110], ['grow', 60]], town: 1 }, { id: 'santa', cost: 4500, p: [['price', 150], ['staff', 60]], town: 2 }, { id: 'pirate', cost: 6000, p: [['price', 200], ['cap', 5]], town: 3 }, { id: 'astro', cost: 9000, p: [['price', 300], ['staff', 100]], town: 4 }
], HATSET = 2;
/* medals count over all towns: six steps each, paid in gems */
const MEDALGEMS = [5, 10, 20, 35, 60, 100], MEDALC = ['#d08a4e', '#cfd9e2', '#ffcf3f', '#5fe0b4', '#6bc4ff', '#c993ff'];
const MEDALS = [
  { k: 'caught', icon: 'rac', t: [1, 5, 15, 40, 80, 150] }, { k: 'giant', icon: 'giant', t: [1, 5, 15, 40, 80, 150] }, { k: 'gold', icon: 'gold', t: [3, 15, 50, 150, 400, 1000] }, { k: 'picked', icon: 'carry', t: [50, 300, 1000, 3000, 8000, 20000] },
  { k: 'sold', icon: 'basket', t: [100, 1000, 10000, 50000, 150000, 500000] }, { k: 'served', icon: 'cashier', t: [50, 500, 3000, 10000, 30000, 100000] }, { k: 'jars', icon: 'cook', t: [20, 200, 2000, 8000, 25000, 80000] },
  { k: 'fed', icon: 'cafe', t: [10, 100, 800, 3000, 8000, 25000] }, { k: 'shipped', icon: 'truck', t: [3, 25, 100, 300, 700, 1500] }, { k: 'bees', icon: 'bee', t: [1, 5, 15, 40, 80, 150] }, { k: 'star', icon: 'guest', t: [1, 5, 15, 40, 80, 150] }, { k: 'mole', icon: 'mole', t: [5, 30, 100, 300, 700, 1500] }, { k: 'chest', icon: 'chest', t: [2, 10, 30, 80, 160, 300] }, { k: 'towns', icon: 'van', t: [1, 2, 3, 4, 6, 8] }
];
/* the puppy fetches cash; each level costs gems and makes it faster and stronger */
const DOGCOST = [60, 90, 160, 260, 400], QVER = 11, VERSION = '1.1', BEECOST = 20, BEETIME = 120;
const DAILY = [{ g: 5 }, { m: 3 }, { g: 10 }, { b: 180 }, { g: 15 }, { m: 10 }, { g: 40 }];
/* chests for playing time: the first one for coming in, then after 3, 8, 13 minutes and so on every 5. Every second one is golden and gives everything at once */
const chestAt = n => n ? 180 + (n - 1) * 300 : 0, chestHit = m => m < 180 ? 1 : 2 + Math.floor((m - 180) / 300), chestGold = n => n > 0 && n % 2 === 0;
const CHESTG = [10, 15, 30, 20, 60, 25, 50, 30, 100], CHESTBREAK = 4 * 3600;      // gems inside; after a break this long (seconds) the row starts again
const STORES = [['#ef4638', 'Fresh'], ['#5b9df0', 'Aqua Mart'], ['#ff9a3c', 'Sunny'], ['#8d6ad0', 'Violet'], ['#34b58a', 'Eco Shop'], ['#ff6fa5', 'Rosie']];

/* ---------- text ---------- */
const TXT = {
  uk: {
    pick: 'Збери врожай', load: 'Поклади в ящик', stock: 'Розклади на прилавку', b_stocker: 'Найми комірника', b_wash: 'Друга мийка', best: 'Радимо', serve: 'Обслужи покупців', collect: 'Забери гроші', sell: 'Продай', sellany: 'Продай урожай', up: 'Поліпши', deal: 'Прийми замовлення', pack: 'Спакуй коробки', ship: 'Відправ фури', bee: 'Спіймай бджолу', dog: 'Заведи цуценя', cook: 'Приготуй соус', sellj: 'Продай соуси', b_mach: 'Прес для соусів', b_cook: 'Найми кухаря', b_cafe: 'Столик для гостей', cafe: 'Нагодуй гостей', b_town: 'Нове місто', rac: 'Дожени єнота', racup: 'Єнот! Дожени його!', giant: 'Розбий гіганта', medals: 'Медалі', m_caught: 'Спіймано єнотів', m_giant: 'Гіганти', m_picked: 'Зібрано руками', m_sold: 'Продано врожаю', m_served: 'Покупці', m_jars: 'Продано соусів', m_fed: 'Гості в кафе', m_shipped: 'Відправлено фур', m_bees: 'Спіймано бджіл', m_towns: 'Нові міста', tgo: 'Поїхали!', tx: 'Дохід назавжди', tkeep: 'Їде з тобою', tleave: 'Теплиці, гроші й покращення залишаться тут', tnew: 'Там росте', meadow: 'Зелений луг', autumn: 'Осінній парк', winter: 'Снігове місто', beach: 'Сонячний пляж', pumpkin: 'Гарбузи', corn: 'Кукурудза', mushroom: 'Гриби', watermelon: 'Кавуни', dogname: 'Цуценя', dogperk: 'Носить тобі гроші', beename: 'Бджола', free: 'Безкоштовно', lv: 'Рів.',
    b_row: 'Нова грядка', b_worker: 'Найми збирача', b_cashier: 'Найми касира', b_shelf: 'Новий прилавок', b_reg: 'Нова каса', b_expand: 'Розшир теплицю', b_manager: 'Найми бригадира', b_decor: 'Прикрась магазин', b_sort: 'Збудуй двір для фур', b_packer: 'Найми пакувальника', b_loader: 'Найми вантажника',
    b_table: 'Стіл для пакування', b_truck: 'Купи фуру', b_logist: 'Найми логіста', b_gh: 'Нова теплиця', b_belt: 'Підвісна дорога',
    p_row: 'Грядка', p_worker: 'Збирач', p_cashier: 'Касир', p_stocker: 'Комірник', p_shelf: 'Ще прилавок', p_reg: 'Друга каса', p_expand: 'Ще 2 місця', p_manager: 'Бригадир', p_decor: 'Краса', p_mach: 'Соусний прес', p_cook: 'Кухар', p_cafe: 'Столик', p_wash: 'Друга мийка', p_sort: 'Двір для фур', p_packer: 'Пакувальник', p_loader: 'Вантажник', p_table: 'Стіл', p_truck: 'Фура', p_logist: 'Логіст', p_gh: 'Нова теплиця', p_belt: 'Дорога до фур', p_town: 'Нове місто',
    w_worker: 'Сам збирає врожай у ящик біля грядки', w_cashier: 'Сам обслуговує чергу', w_stocker: 'Носить чисті овочі на прилавки', w_wash: 'Миє вдвічі більше овочів', w_cook: 'Сам варить соуси', w_mach: '2 овочі = 1 дорогий соус', w_cafe: 'Гості їдять і залишають чайові', w_manager: 'Робітники більше не втомлюються', w_reg: 'Черга стане коротшою', w_shelf: 'Місце ще для 18 овочів', w_expand: 'Місце для двох нових грядок', w_sort: 'Великі замовлення за великі гроші', w_packer: 'Сам збирає коробки', w_loader: 'Сам вантажить фури', w_table: 'Ще одне місце для пакування', w_truck: 'Ще одне замовлення одночасно', w_logist: 'Сам бере найкращі замовлення', w_gh: 'Новий овоч і нові покупці', w_belt: 'Ящики самі їдуть до фур',
    upsheet: 'Покращення', orders: 'Замовлення', lvl: 'рів.', task: 'Завдання', play: 'Грати', cont: 'Продовжити', petshop: 'Капелюхи та друзі', pets: 'Друзі', hats: 'Капелюхи', sets: 'Опції', gift: 'Подарунок', wagon: 'Новий вагон через', lvls: 'рів.', or: 'або', move: 'Рухайся', max: 'МАКС', collectbtn: 'Забрати', x2: 'x2', offline: 'Поки тебе не було', daily: 'Подарунок дня', day: 'День', sound: 'Звук', music: 'Музика', lang: 'Мова', reset: 'Почати заново', sure: 'Точно? Весь прогрес зітреться', yes: 'Стерти', no: 'Скасувати',
    gold: 'Збери золотий урожай', goldup2: 'Встигни зірвати, це дорого коштує', m_gold: 'Золотий урожай', rush: 'Встигни термінове замовлення', urgent: 'Терміново', ready: 'Готово', pickord: 'Обери замовлення. Фура відвезе коробки й повернеться з грошима', trusts: 'Довіра клієнта: кожне серце +10% до оплати', intime: 'Встигли! Оплата x2', late: 'Не встигли, оплата звичайна', heart: 'Клієнт задоволений!', heart2: 'тепер платить більше', busup: 'Приїхав автобус!', busup2: 'Обслужи всіх, поки не розсердились', guest: 'До тебе приїхала фура!', guest2: 'Збудуй двір і відправ перше замовлення', chap: 'Розділ', chdone: 'пройдено!', chnext: 'Далі', chgo: 'Вперед!', ver: 'Версія', all: 'Ферма мрії',
    c1: 'Перший урожай', c2: 'Перша фура', c3: 'Теплиця росте', c4: 'Термінова фура', c5: 'Повний магазин', c6: 'Соусна кухня', c7: 'Велика теплиця', c8: 'Друга теплиця', c9: 'Бригадир', c10: 'Велика команда', c11: 'Великий магазин', c12: 'Третя теплиця', c13: 'Потік замовлень', c14: 'Три фури', c15: 'Теплиця номер 4', c16: 'Найкраща ферма', c17: 'Нове місто',
    e2: 'Великі замовлення за великі гроші', e3: 'Більше грядок і більше врожаю', e4: 'Вантажник і подвійна оплата', e5: 'Друга каса, друга фура і зірковий гість', e6: 'Вари дорогі соуси й годуй гостей', e7: 'Більше грядок і хитрі кроти', e8: 'Новий урожай і нові покупці', e9: 'Робітники більше не втомлюються', e10: 'Логіст сам бере замовлення', e11: 'Ще більше грядок і прилавків', e12: 'Новий урожай і нові покупці', e13: 'Великі гроші за великі замовлення', e14: 'Усі фури працюють без зупинки', e15: 'Дуже дорогий урожай', e16: 'Останні кроки до мрії', e17: 'Збирай речі: час у дорогу',
    gi_tomato: 'Гігантський помідор!', go_tomato: 'Золотий помідор!', gi_strawberry: 'Гігантська полуниця!', go_strawberry: 'Золота полуниця!', gi_pepper: 'Гігантський перець!', go_pepper: 'Золотий перець!', gi_eggplant: 'Гігантський баклажан!', go_eggplant: 'Золотий баклажан!', gi_pineapple: 'Гігантський ананас!', go_pineapple: 'Золотий ананас!', gi_pumpkin: 'Гігантський гарбуз!', go_pumpkin: 'Золотий гарбуз!', gi_corn: 'Гігантська кукурудза!', go_corn: 'Золота кукурудза!', gi_mushroom: 'Гігантський гриб!', go_mushroom: 'Золотий гриб!', gi_watermelon: 'Гігантський кавун!', go_watermelon: 'Золотий кавун!',
    giant2: 'Підбіжи й бий, доки не лусне', mad: 'Покупець сердиться!', mad2: 'Стелаж порожній: принеси овочів', mad3: 'Довга черга: підійди й заспокой', lowe: 'Стелаж порожній', lowq: 'Довга черга', lowok: 'Ціна повернулась!', pr_tomato: 'Ціна помідора', pr_strawberry: 'Ціна полуниці', pr_pepper: 'Ціна перцю', pr_eggplant: 'Ціна баклажана', pr_pineapple: 'Ціна ананаса', pr_pumpkin: 'Ціна гарбуза', pr_corn: 'Ціна кукурудзи', pr_mushroom: 'Ціна гриба', pr_watermelon: 'Ціна кавуна', calm: 'Заспокой покупця', trash: 'Смітник', star: 'Потіш зіркового гостя', starup: 'Зірковий гість!', starup2: 'Принеси йому врожай, поки є час', starok: 'Гість у захваті!', starok2: 'Він усім розповів, їде автобус', starno: 'Гість не дочекався', starno2: 'Наступного разу встигнеш', mole: 'Прожени кротів', moleup: 'Кроти в теплиці!', moleup2: 'Біжи до них, поки не сховалися', moleok: 'Кротів прогнали!', busok: 'Усі туристи задоволені!', chests: 'Скрині за гру', chup: 'Нова скриня готова!', chup2: 'Натисни на неї праворуч', chopen: 'Відкрий', chpick: 'Обери одну скриню', chall: 'Золота скриня: забирай усе!', chnextin: 'Наступна скриня через', chday: 'Щодня нові скрині', chtake: 'Забрати', chmore: 'Ще одна скриня!', chplay: 'Зіграно', chleft: 'До скрині', chin: 'Вхід', chmin: 'хв', chall2: 'Усередині все одразу', chsale: 'Усі ціни +50%', chvip: 'Їдуть VIP-гості: платять x4', vipup: 'VIP-автобус!', vipup2: 'Гості в коронах платять x4', chup3: 'Покращення', hatset: 'Кожен твій капелюх додає +2% до всіх цін. Зараз', hatwear: 'Працює той капелюх, що на голові', m_star: 'Зіркові гості', m_mole: 'Прогнано кротів', m_chest: 'Відкрито скринь',
    accept: 'Прийняти', busy: 'Усі фури зайняті', slow: 'Робітникам потрібен бригадир!', boost: 'Прискорення x2', newhat: 'Новий капелюх', perk_speed: 'швидкість', perk_grow: 'ріст', perk_cap: 'руки', perk_price: 'ціна', perk_staff: 'робітники', wear: 'Одягти', on: 'Одягнено', nogl: 'Потрібен браузер із WebGL 2', gfx: 'Графіка', gfx0: 'Гарна', gfx1: 'Середня', gfx2: 'Легка', gfxtip: 'Якщо гра гальмує, обери легшу', lagtip: 'Гра гальмує?', lagtip2: 'Обери легшу графіку в налаштуваннях',
    tomato: 'Помідори', strawberry: 'Полуниця', pepper: 'Перець', eggplant: 'Баклажани', pineapple: 'Ананаси', t_me: 'Ти', t_gh: 'Теплиця', t_line: 'Потяг', t_shop: 'Магазин', t_ship: 'Фури', s_me: 'руки й ноги', s_gh: 'збирачі та врожай', s_line: 'вагони й мийка', s_shop: 'ціни, люди, каса', s_ship: 'коробки й замовлення', g_me: 'Твій фермер', g_hat: 'Твій капелюх', g_pick: 'Збирачі', g_crop: 'Урожай', g_train: 'Потяг', g_wash: 'Мийка', g_cust: 'Покупці', g_price: 'Ціни', g_stock: 'Комірники', g_till: 'Каса й кухня', g_pack: 'Коробки', g_ord: 'Замовлення', hatno: 'Без бонусу', hatgo: 'Змінити', vibr: 'Вібрація'
  },
  ru: {
    pick: 'Собери урожай', load: 'Положи в ящик', stock: 'Разложи на прилавке', b_stocker: 'Найми раскладчика', b_wash: 'Вторая мойка', best: 'Советуем', serve: 'Обслужи покупателей', collect: 'Забери деньги', sell: 'Продай', sellany: 'Продай урожай', up: 'Улучши', deal: 'Прими заказ', pack: 'Упакуй коробки', ship: 'Отправь фуры', bee: 'Поймай пчелу', dog: 'Заведи щенка', cook: 'Приготовь соус', sellj: 'Продай соусы', b_mach: 'Пресс для соусов', b_cook: 'Найми повара', b_cafe: 'Столик для гостей', cafe: 'Накорми гостей', b_town: 'Новый город', rac: 'Догони енота', racup: 'Енот! Догони его!', giant: 'Разбей гиганта', medals: 'Медали', m_caught: 'Поймано енотов', m_giant: 'Гиганты', m_picked: 'Собрано руками', m_sold: 'Продано урожая', m_served: 'Покупатели', m_jars: 'Продано соусов', m_fed: 'Гости в кафе', m_shipped: 'Отправлено фур', m_bees: 'Поймано пчёл', m_towns: 'Новые города', tgo: 'Поехали!', tx: 'Доход навсегда', tkeep: 'Едет с тобой', tleave: 'Теплицы, деньги и улучшения останутся здесь', tnew: 'Там растёт', meadow: 'Зелёный луг', autumn: 'Осенний парк', winter: 'Снежный город', beach: 'Солнечный пляж', pumpkin: 'Тыквы', corn: 'Кукуруза', mushroom: 'Грибы', watermelon: 'Арбузы', dogname: 'Щенок', dogperk: 'Носит тебе деньги', beename: 'Пчела', free: 'Бесплатно', lv: 'Ур.',
    b_row: 'Новая грядка', b_worker: 'Найми сборщика', b_cashier: 'Найми кассира', b_shelf: 'Новый прилавок', b_reg: 'Новая касса', b_expand: 'Расширь теплицу', b_manager: 'Найми бригадира', b_decor: 'Укрась магазин', b_sort: 'Построй двор для фур', b_packer: 'Найми упаковщика', b_loader: 'Найми грузчика',
    b_table: 'Стол упаковки', b_truck: 'Купи фуру', b_logist: 'Найми логиста', b_gh: 'Новая теплица', b_belt: 'Подвесная дорога',
    p_row: 'Грядка', p_worker: 'Сборщик', p_cashier: 'Кассир', p_stocker: 'Раскладчик', p_shelf: 'Ещё прилавок', p_reg: 'Вторая касса', p_expand: 'Ещё 2 места', p_manager: 'Бригадир', p_decor: 'Красота', p_mach: 'Соусный пресс', p_cook: 'Повар', p_cafe: 'Столик', p_wash: 'Вторая мойка', p_sort: 'Двор для фур', p_packer: 'Упаковщик', p_loader: 'Грузчик', p_table: 'Стол', p_truck: 'Фура', p_logist: 'Логист', p_gh: 'Новая теплица', p_belt: 'Дорога к фурам', p_town: 'Новый город',
    w_worker: 'Сам собирает урожай в ящик у грядки', w_cashier: 'Сам обслуживает очередь', w_stocker: 'Носит чистые овощи на прилавки', w_wash: 'Моет вдвое больше овощей', w_cook: 'Сам варит соусы', w_mach: '2 овоща = 1 дорогой соус', w_cafe: 'Гости едят и оставляют чаевые', w_manager: 'Рабочие больше не устают', w_reg: 'Очередь станет короче', w_shelf: 'Место ещё для 18 овощей', w_expand: 'Место для двух новых грядок', w_sort: 'Большие заказы за большие деньги', w_packer: 'Сам собирает коробки', w_loader: 'Сам грузит фуры', w_table: 'Ещё одно место для упаковки', w_truck: 'Ещё один заказ одновременно', w_logist: 'Сам берёт лучшие заказы', w_gh: 'Новый овощ и новые покупатели', w_belt: 'Ящики сами едут к фурам',
    upsheet: 'Улучшения', orders: 'Заказы', lvl: 'ур.', task: 'Задание', play: 'Играть', cont: 'Продолжить', petshop: 'Шляпы и друзья', pets: 'Друзья', hats: 'Шляпы', sets: 'Настройки', gift: 'Подарок', wagon: 'Новый вагон через', lvls: 'ур.', or: 'или', move: 'Двигайся', max: 'МАКС', collectbtn: 'Забрать', x2: 'x2', offline: 'Пока тебя не было', daily: 'Подарок дня', day: 'День', sound: 'Звук', music: 'Музыка', lang: 'Язык', reset: 'Начать заново', sure: 'Точно? Весь прогресс сотрётся', yes: 'Стереть', no: 'Отмена',
    gold: 'Собери золотой урожай', goldup2: 'Успей сорвать, это дорого стоит', m_gold: 'Золотой урожай', rush: 'Успей срочный заказ', urgent: 'Срочно', ready: 'Готово', pickord: 'Выбери заказ. Фура увезёт коробки и вернётся с деньгами', trusts: 'Доверие клиента: каждое сердце +10% к оплате', intime: 'Успели! Оплата x2', late: 'Не успели, плата обычная', heart: 'Клиент доволен!', heart2: 'теперь платит больше', busup: 'Приехал автобус!', busup2: 'Обслужи всех, пока не рассердились', guest: 'К тебе приехала фура!', guest2: 'Построй двор и отправь первый заказ', chap: 'Глава', chdone: 'пройдена!', chnext: 'Дальше', chgo: 'Вперёд!', ver: 'Версия', all: 'Ферма мечты',
    c1: 'Первый урожай', c2: 'Первая фура', c3: 'Теплица растёт', c4: 'Срочный заказ', c5: 'Полный магазин', c6: 'Соусная кухня', c7: 'Большая теплица', c8: 'Вторая теплица', c9: 'Бригадир', c10: 'Большая команда', c11: 'Большой магазин', c12: 'Третья теплица', c13: 'Поток заказов', c14: 'Три фуры', c15: 'Теплица номер 4', c16: 'Лучшая ферма', c17: 'Новый город',
    e2: 'Большие заказы за большие деньги', e3: 'Больше грядок и больше урожая', e4: 'Грузчик и двойная оплата', e5: 'Вторая касса, вторая фура и звёздный гость', e6: 'Вари дорогие соусы и корми гостей', e7: 'Больше грядок и хитрые кроты', e8: 'Новый урожай и новые покупатели', e9: 'Рабочие больше не устают', e10: 'Логист сам берёт заказы', e11: 'Ещё больше грядок и прилавков', e12: 'Новый урожай и новые покупатели', e13: 'Большие деньги за большие заказы', e14: 'Все фуры работают без остановки', e15: 'Очень дорогой урожай', e16: 'Последние шаги к мечте', e17: 'Собирай вещи: пора в путь',
    gi_tomato: 'Гигантский помидор!', go_tomato: 'Золотой помидор!', gi_strawberry: 'Гигантская клубника!', go_strawberry: 'Золотая клубника!', gi_pepper: 'Гигантский перец!', go_pepper: 'Золотой перец!', gi_eggplant: 'Гигантский баклажан!', go_eggplant: 'Золотой баклажан!', gi_pineapple: 'Гигантский ананас!', go_pineapple: 'Золотой ананас!', gi_pumpkin: 'Гигантская тыква!', go_pumpkin: 'Золотая тыква!', gi_corn: 'Гигантская кукуруза!', go_corn: 'Золотая кукуруза!', gi_mushroom: 'Гигантский гриб!', go_mushroom: 'Золотой гриб!', gi_watermelon: 'Гигантский арбуз!', go_watermelon: 'Золотой арбуз!',
    giant2: 'Подбеги и бей, пока не лопнет', mad: 'Покупатель сердится!', mad2: 'Стеллаж пуст: принеси овощей', mad3: 'Длинная очередь: подойди и успокой', lowe: 'Стеллаж пуст', lowq: 'Длинная очередь', lowok: 'Цена вернулась!', pr_tomato: 'Цена помидора', pr_strawberry: 'Цена клубники', pr_pepper: 'Цена перца', pr_eggplant: 'Цена баклажана', pr_pineapple: 'Цена ананаса', pr_pumpkin: 'Цена тыквы', pr_corn: 'Цена кукурузы', pr_mushroom: 'Цена гриба', pr_watermelon: 'Цена арбуза', calm: 'Успокой покупателя', trash: 'Мусорка', star: 'Порадуй звёздного гостя', starup: 'Звёздный гость!', starup2: 'Принеси ему урожай, пока есть время', starok: 'Гость в восторге!', starok2: 'Он всем рассказал, едет автобус', starno: 'Гость не дождался', starno2: 'В следующий раз успеешь', mole: 'Прогони кротов', moleup: 'Кроты в теплице!', moleup2: 'Беги к ним, пока не спрятались', moleok: 'Кротов прогнали!', busok: 'Все туристы довольны!', chests: 'Сундуки за игру', chup: 'Новый сундук готов!', chup2: 'Нажми на него справа', chopen: 'Открой', chpick: 'Выбери один сундук', chall: 'Золотой сундук: забирай всё!', chnextin: 'Следующий сундук через', chday: 'Каждый день новые сундуки', chtake: 'Забрать', chmore: 'Ещё один сундук!', chplay: 'Сыграно', chleft: 'До сундука', chin: 'Вход', chmin: 'мин', chall2: 'Внутри всё сразу', chsale: 'Все цены +50%', chvip: 'Едут VIP-гости: платят x4', vipup: 'VIP-автобус!', vipup2: 'Гости в коронах платят x4', chup3: 'Улучшение', hatset: 'Каждая твоя шляпа добавляет +2% ко всем ценам. Сейчас', hatwear: 'Работает та шляпа, что на голове', m_star: 'Звёздные гости', m_mole: 'Прогнано кротов', m_chest: 'Открыто сундуков',
    accept: 'Принять', busy: 'Все фуры заняты', slow: 'Рабочим нужен бригадир!', boost: 'Ускорение x2', newhat: 'Новая шляпа', perk_speed: 'скорость', perk_grow: 'рост', perk_cap: 'руки', perk_price: 'цена', perk_staff: 'рабочие', wear: 'Надеть', on: 'Надета', nogl: 'Нужен браузер с WebGL 2', gfx: 'Графика', gfx0: 'Красивая', gfx1: 'Средняя', gfx2: 'Лёгкая', gfxtip: 'Если игра тормозит, выбери полегче', lagtip: 'Игра тормозит?', lagtip2: 'Выбери графику полегче в настройках',
    tomato: 'Помидоры', strawberry: 'Клубника', pepper: 'Перец', eggplant: 'Баклажаны', pineapple: 'Ананасы', t_me: 'Ты', t_gh: 'Теплица', t_line: 'Поезд', t_shop: 'Магазин', t_ship: 'Фуры', s_me: 'руки и ноги', s_gh: 'сборщики и урожай', s_line: 'вагоны и мойка', s_shop: 'цены, люди, касса', s_ship: 'коробки и заказы', g_me: 'Твой фермер', g_hat: 'Твоя шляпа', g_pick: 'Сборщики', g_crop: 'Урожай', g_train: 'Паровозик', g_wash: 'Мойка', g_cust: 'Покупатели', g_price: 'Цены', g_stock: 'Раскладчики', g_till: 'Касса и кухня', g_pack: 'Коробки', g_ord: 'Заказы', hatno: 'Без бонуса', hatgo: 'Сменить', vibr: 'Вибрация'
  },
  en: {
    pick: 'Pick the harvest', load: 'Fill the crate', stock: 'Stock the stand', b_stocker: 'Hire a stocker', b_wash: 'Second washer', best: 'Best pick', serve: 'Serve customers', collect: 'Collect the cash', sell: 'Sell', sellany: 'Sell produce', up: 'Upgrade', deal: 'Accept an order', pack: 'Pack boxes', ship: 'Send trucks', bee: 'Catch the bee', dog: 'Adopt a puppy', cook: 'Make sauce', sellj: 'Sell sauces', b_mach: 'Sauce press', b_cook: 'Hire a cook', b_cafe: 'Guest table', cafe: 'Feed the guests', b_town: 'New town', rac: 'Catch the raccoon', racup: 'A raccoon! Catch it!', giant: 'Smash the giant', medals: 'Medals', m_caught: 'Raccoons caught', m_giant: 'Giants', m_picked: 'Picked by hand', m_sold: 'Produce sold', m_served: 'Customers', m_jars: 'Sauces sold', m_fed: 'Guests fed', m_shipped: 'Trucks sent', m_bees: 'Bees caught', m_towns: 'New towns', tgo: 'Let\'s go!', tx: 'Income forever', tkeep: 'Comes with you', tleave: 'Greenhouses, cash and upgrades stay here', tnew: 'Grows there', meadow: 'Green Meadow', autumn: 'Autumn Park', winter: 'Snow Town', beach: 'Sunny Beach', pumpkin: 'Pumpkins', corn: 'Corn', mushroom: 'Mushrooms', watermelon: 'Watermelons', dogname: 'Puppy', dogperk: 'Brings you cash', beename: 'Bee', free: 'Free', lv: 'Lv',
    b_row: 'New plant row', b_worker: 'Hire a picker', b_cashier: 'Hire a cashier', b_shelf: 'New stand', b_reg: 'New register', b_expand: 'Expand greenhouse', b_manager: 'Hire a foreman', b_decor: 'Decorate the shop', b_sort: 'Build the truck yard', b_packer: 'Hire a packer', b_loader: 'Hire a loader',
    b_table: 'Packing table', b_truck: 'Buy a truck', b_logist: 'Hire a dispatcher', b_gh: 'New greenhouse', b_belt: 'Overhead rail',
    p_row: 'Plant bed', p_worker: 'Picker', p_cashier: 'Cashier', p_stocker: 'Stocker', p_shelf: 'New stand', p_reg: 'Register', p_expand: '2 more spots', p_manager: 'Foreman', p_decor: 'Decor', p_mach: 'Sauce press', p_cook: 'Cook', p_cafe: 'Table', p_wash: 'Second washer', p_sort: 'Truck yard', p_packer: 'Packer', p_loader: 'Loader', p_table: 'Table', p_truck: 'Truck', p_logist: 'Dispatcher', p_gh: 'Greenhouse', p_belt: 'Rail to trucks', p_town: 'New town',
    w_worker: 'Fills the crate at a bed for you', w_cashier: 'Serves the queue for you', w_stocker: 'Brings clean produce to the stand', w_wash: 'Washes twice as much', w_cook: 'Makes the sauces for you', w_mach: '2 vegetables = 1 pricey sauce', w_cafe: 'Guests eat and leave tips', w_manager: 'Workers never get tired again', w_reg: 'Shorter queues', w_shelf: 'Room for 18 more vegetables', w_expand: 'Room for two more beds', w_sort: 'Big orders for big money', w_packer: 'Packs the boxes for you', w_loader: 'Loads the trucks for you', w_table: 'One more packing place', w_truck: 'One more order at a time', w_logist: 'Picks the best orders for you', w_gh: 'A new crop and new customers', w_belt: 'Crates ride to the trucks',
    upsheet: 'Upgrades', orders: 'Orders', lvl: 'lv', task: 'Task', play: 'Play', cont: 'Continue', petshop: 'Hats and friends', pets: 'Friends', hats: 'Hats', sets: 'Settings', gift: 'Gift', wagon: 'New wagon in', lvls: 'lv', or: 'or', move: 'Move', max: 'MAX', collectbtn: 'Collect', x2: 'x2', offline: 'While you were away', daily: 'Daily gift', day: 'Day', sound: 'Sound', music: 'Music', lang: 'Language', reset: 'Start over', sure: 'Sure? All progress will be erased', yes: 'Erase', no: 'Cancel',
    gold: 'Pick golden crops', goldup2: 'Pick it in time, it is worth a lot', m_gold: 'Golden crops', rush: 'Finish an urgent order', urgent: 'Urgent', ready: 'Ready', pickord: 'Choose an order. The truck takes the boxes and returns with cash', trusts: 'Client trust: every heart pays 10% more', intime: 'In time! Double pay', late: 'Too late, normal pay', heart: 'Happy client!', heart2: 'pays more now', busup: 'A bus is here!', busup2: 'Serve them all before they get grumpy', guest: 'A truck has come!', guest2: 'Build the yard and send the first order', chap: 'Chapter', chdone: 'complete!', chnext: 'Up next', chgo: 'Let\'s go!', ver: 'Version', all: 'Dream farm',
    c1: 'First harvest', c2: 'First truck', c3: 'Growing up', c4: 'Urgent order', c5: 'Busy shop', c6: 'Sauce kitchen', c7: 'Bigger farm', c8: 'Greenhouse 2', c9: 'The foreman', c10: 'Big team', c11: 'Bigger shop', c12: 'Greenhouse 3', c13: 'Order rush', c14: 'Three trucks', c15: 'Greenhouse 4', c16: 'The best farm', c17: 'New town',
    e2: 'Big orders for big money', e3: 'More beds and more harvest', e4: 'A loader and double pay', e5: 'Second till, second truck and a star guest', e6: 'Cook pricey sauces and feed the guests', e7: 'More beds and sneaky moles', e8: 'A new crop and new customers', e9: 'Workers never get tired again', e10: 'The dispatcher picks orders for you', e11: 'Even more beds and stands', e12: 'A new crop and new customers', e13: 'Big money for big orders', e14: 'All trucks run without a stop', e15: 'A very precious crop', e16: 'The last steps to the dream', e17: 'Pack your bags: time to go',
    gi_tomato: 'A giant tomato!', go_tomato: 'A golden tomato!', gi_strawberry: 'A giant strawberry!', go_strawberry: 'A golden strawberry!', gi_pepper: 'A giant pepper!', go_pepper: 'A golden pepper!', gi_eggplant: 'A giant eggplant!', go_eggplant: 'A golden eggplant!', gi_pineapple: 'A giant pineapple!', go_pineapple: 'A golden pineapple!', gi_pumpkin: 'A giant pumpkin!', go_pumpkin: 'A golden pumpkin!', gi_corn: 'A giant corn!', go_corn: 'A golden corn!', gi_mushroom: 'A giant mushroom!', go_mushroom: 'A golden mushroom!', gi_watermelon: 'A giant watermelon!', go_watermelon: 'A golden watermelon!',
    giant2: 'Run up and hit it until it bursts', mad: 'A grumpy customer!', mad2: 'The stand is empty: bring some more', mad3: 'Long queue: walk up and cheer them up', lowe: 'Stand is empty', lowq: 'Long queue', lowok: 'The price is back!', pr_tomato: 'Tomato price', pr_strawberry: 'Strawberry price', pr_pepper: 'Pepper price', pr_eggplant: 'Eggplant price', pr_pineapple: 'Pineapple price', pr_pumpkin: 'Pumpkin price', pr_corn: 'Corn price', pr_mushroom: 'Mushroom price', pr_watermelon: 'Watermelon price', calm: 'Cheer up a grumpy customer', trash: 'Trash', star: 'Please the star guest', starup: 'A star guest!', starup2: 'Bring the harvest before time runs out', starok: 'The guest loves it!', starok2: 'Word is out, a bus is coming', starno: 'The guest had to go', starno2: 'You will make it next time', mole: 'Chase the moles away', moleup: 'Moles in the greenhouse!', moleup2: 'Run to them before they hide', moleok: 'The moles are gone!', busok: 'All tourists are happy!', chests: 'Play time chests', chup: 'A new chest is ready!', chup2: 'Tap it on the right', chopen: 'Open', chpick: 'Pick one chest', chall: 'Golden chest: take it all!', chnextin: 'Next chest in', chday: 'New chests every day', chtake: 'Collect', chmore: 'One more chest!', chplay: 'Time played', chleft: 'To next chest', chin: 'Start', chmin: 'min', chall2: 'All of this inside', chsale: 'All prices +50%', chvip: 'VIP guests are coming: they pay x4', vipup: 'VIP bus!', vipup2: 'Guests with crowns pay x4', chup3: 'Upgrade', hatset: 'Every hat you own adds +2% to all prices. Now', hatwear: 'The hat you wear is the one that works', m_star: 'Star guests', m_mole: 'Moles chased', m_chest: 'Chests opened',
    accept: 'Accept', busy: 'All trucks are busy', slow: 'Workers need a foreman!', boost: 'Boost x2', newhat: 'New hat', perk_speed: 'speed', perk_grow: 'growth', perk_cap: 'carry', perk_price: 'price', perk_staff: 'staff', wear: 'Wear', on: 'Wearing', nogl: 'A browser with WebGL 2 is required', gfx: 'Graphics', gfx0: 'Beautiful', gfx1: 'Medium', gfx2: 'Light', gfxtip: 'If the game is slow, pick a lighter one', lagtip: 'Is the game slow?', lagtip2: 'Pick lighter graphics in the settings',
    tomato: 'Tomatoes', strawberry: 'Strawberries', pepper: 'Peppers', eggplant: 'Eggplants', pineapple: 'Pineapples', t_me: 'You', t_gh: 'Greenhouse', t_line: 'Train', t_shop: 'Shop', t_ship: 'Trucks', s_me: 'hands and feet', s_gh: 'pickers and crops', s_line: 'wagons and washer', s_shop: 'prices, staff, till', s_ship: 'boxes and orders', g_me: 'Your farmer', g_hat: 'Your hat', g_pick: 'Pickers', g_crop: 'Crops', g_train: 'Train', g_wash: 'Washer', g_cust: 'Customers', g_price: 'Prices', g_stock: 'Stockers', g_till: 'Till and kitchen', g_pack: 'Boxes', g_ord: 'Orders', hatno: 'No bonus', hatgo: 'Change', vibr: 'Vibration'
  }
};
/* upgrades: [who, what gets better, plain explanation, unit] */
const UPTXT = {
  uk: {
    cap: ['Ти', 'Носиш більше', 'Скільки овочів у руках', 'шт.'], speed: ['Ти', 'Бігаєш швидше', 'Швидкість твого фермера'],
    wspeed: ['Збирач', 'Працює швидше', 'Жвавіше збирає врожай'], wcap: ['Збирач', 'Носить більше', 'Скільки овочів за один раз', 'шт.'],
    aspeed: ['Комірник', 'Ходить швидше', 'Жвавіше носить ящики'], acap: ['Комірник', 'Носить більше', 'Скільки ящиків за один раз', 'ящ.'], kspeed: ['Касир', 'Швидше пробиває', 'Черга йде швидше'],
    pspeed: ['Пакувальник', 'Швидше пакує', 'Коробки готові раніше'], lcap: ['Вантажник', 'Носить більше', 'Скільки коробок за один раз', 'кор.'],
    ccap: ['Потяг', 'Більше місця', 'Скільки овочів за один рейс', 'шт.'], cspeed: ['Потяг', 'Їздить швидше', 'Їде й вантажиться жвавіше'], hspeed: ['Мийка', 'Миє швидше', 'Скільки овочів за секунду', 'шт/с'],
    ads: ['Реклама', 'Більше покупців', 'Люди заходять частіше'], basket: ['Покупці', 'Купують більше', 'Скільки може взяти одна людина', 'шт.'], mspeed: ['Кухня', 'Варить швидше', 'Прес і кухар спритніші'],
    deal: ['Замовлення', 'Платять більше', 'Більше грошей за фуру'], tspeed: ['Фури', 'Їздять швидше', 'Раніше повертаються'],
    price: ['', 'Вища ціна', 'Ціна за одну штуку'], grow: ['', 'Швидший ріст', 'Урожай достигає раніше']
  },
  ru: {
    cap: ['Ты', 'Носишь больше', 'Сколько овощей в руках', 'шт.'], speed: ['Ты', 'Бегаешь быстрее', 'Скорость твоего фермера'],
    wspeed: ['Сборщик', 'Работает быстрее', 'Живее собирает урожай'], wcap: ['Сборщик', 'Носит больше', 'Сколько овощей за один раз', 'шт.'],
    aspeed: ['Раскладчик', 'Ходит быстрее', 'Живее носит ящики'], acap: ['Раскладчик', 'Носит больше', 'Сколько ящиков за один раз', 'ящ.'], kspeed: ['Кассир', 'Быстрее пробивает', 'Очередь идёт быстрее'],
    pspeed: ['Упаковщик', 'Быстрее пакует', 'Коробки готовы раньше'], lcap: ['Грузчик', 'Носит больше', 'Сколько коробок за один раз', 'кор.'],
    ccap: ['Паровозик', 'Больше места', 'Сколько овощей за один рейс', 'шт.'], cspeed: ['Паровозик', 'Ездит быстрее', 'Едет и грузится живее'], hspeed: ['Мойка', 'Моет быстрее', 'Сколько овощей за секунду', 'шт/с'],
    ads: ['Реклама', 'Больше покупателей', 'Люди заходят чаще'], basket: ['Покупатели', 'Покупают больше', 'Сколько может взять один человек', 'шт.'], mspeed: ['Кухня', 'Варит быстрее', 'Пресс и повар шустрее'],
    deal: ['Заказы', 'Платят больше', 'Больше денег за фуру'], tspeed: ['Фуры', 'Ездят быстрее', 'Раньше возвращаются'],
    price: ['', 'Продаются дороже', 'Цена за одну штуку'], grow: ['', 'Растут быстрее', 'Урожай созревает раньше']
  },
  en: {
    cap: ['You', 'Carry more', 'Vegetables in your hands', 'pcs'], speed: ['You', 'Run faster', 'How fast your farmer moves'],
    wspeed: ['Picker', 'Works faster', 'Gathers the harvest quicker'], wcap: ['Picker', 'Carries more', 'Vegetables per trip', 'pcs'],
    aspeed: ['Stocker', 'Walks faster', 'Brings crates quicker'], acap: ['Stocker', 'Carries more', 'Crates per trip', 'crates'], kspeed: ['Cashier', 'Scans faster', 'The queue moves quicker'],
    pspeed: ['Packer', 'Packs faster', 'Boxes are ready sooner'], lcap: ['Loader', 'Carries more', 'Boxes per trip', 'boxes'],
    ccap: ['Train', 'More room', 'Vegetables per trip', 'pcs'], cspeed: ['Train', 'Drives faster', 'Drives and loads quicker'], hspeed: ['Washer', 'Washes faster', 'Vegetables per second', '/s'],
    ads: ['Advertising', 'More customers', 'People come more often'], basket: ['Customers', 'Buy more', 'How much one person can take', 'pcs'], mspeed: ['Kitchen', 'Cooks faster', 'Press and cook are quicker'],
    deal: ['Orders', 'Pay more', 'More money per truck'], tspeed: ['Trucks', 'Drive faster', 'They are back sooner'],
    price: ['', 'Sell for more', 'Price of one piece'], grow: ['', 'Grow faster', 'Harvest ripens sooner']
  }
};
const upName = k => { const u = UPG[k], t = UPTXT[LANG][u.c !== undefined ? k.replace(/\d+$/, '') : k]; return { who: u.c !== undefined ? tr(COLCROP[u.c]) : t[0], what: t[1], why: t[2], unit: t[3] || '' }; };
/* languages of the button, the first one is the default. Russian is hidden: add 'ru' to this list to bring it back */
const LANGS = ['en', 'uk'], LANGNAME = { en: 'English', uk: 'Українська', ru: 'Русский' };
let LANG = LANGS[0];
try { if (LANGS.includes(localStorage.site_lang)) LANG = localStorage.site_lang; } catch (e) { }   // the studio site remembers the visitor's language here
const tr = k => TXT[LANG][k] !== undefined ? TXT[LANG][k] : (TXT.en[k] || k);
