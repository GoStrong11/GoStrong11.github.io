'use strict';
/* every model in the game is built here from code */
const PAL = {
  grass: '#8fe766', grass2: '#7fdc55', grass3: '#66cf45', wood: '#c98a52', wood2: '#a86c3c', wood3: '#e0a56a', soil: '#7a4a34',
  white: '#f7f5f0', wall: '#e6ebe8', wall2: '#cfd8d6', red: '#ef4638', green: '#57bd43', leaf: '#4fb53c', leaf2: '#7ad04f', steel: '#aab4bd', steel2: '#77828e',
  dark: '#3b3a45', mint: '#74e6c1', mint2: '#c9f5e6', blue: '#5b9df0', glass: '#c8f0fb', yellow: '#ffcf3f', orange: '#ff9a3c', road: '#8b8580', walk: '#d3c7b7'
};
/* crops: everything that differs between greenhouses */
const CROPS = {
  tomato: { c: '#f0402f', c2: '#ffb59c', f: ['#ffd8bd', '#ffcaae', '#ffb79d'], h: .27 },
  strawberry: { c: '#ff3b63', c2: '#ffb3cc', f: ['#ffdde6', '#ffcfdc', '#ffbdd0'], h: .29 },
  pepper: { c: '#ffc21f', c2: '#ffe08a', f: ['#ffefc6', '#ffe6ab', '#ffda8c'], h: .31 },
  eggplant: { c: '#7b3fb0', c2: '#cfb0f0', f: ['#eadfff', '#dfd0fc', '#d0bbf6'], h: .30 },
  pineapple: { c: '#f0a21e', c2: '#a9ecd2', f: ['#d8f8eb', '#c6f3e2', '#aeeAd5'], h: .36 },
  pumpkin: { c: '#ff8a2b', c2: '#ffcf9e', f: ['#ffe8cb', '#ffdfb9', '#ffcf9e'], h: .27 },
  corn: { c: '#ffc81f', c2: '#ffe98f', f: ['#fff6cf', '#fff0b8', '#ffe594'], h: .40 },
  mushroom: { c: '#e8493c', c2: '#ffd3c4', f: ['#fdeee6', '#fae2d6', '#f5d0c0'], h: .32 },
  watermelon: { c: '#ff5a62', c2: '#ffc4bb', f: ['#ffe8e3', '#ffdcd5', '#ffc9bf'], h: .30 }
};

function buildModels() {
  const M = R.model, P = PAL;
  /* ---------- fruit (stand on y=0) ---------- */
  const calyx = (g, y, n, len, w, col = P.leaf) => { g.c(col); for (let i = 0; i < n; i++) g.push().t(0, y, 0).ry(i * TAU / n + .3).leaf(len, w, .35, .025).pop(); };
  const tomato = (g, col, leaf) => {
    g.c(col, { gloss: 1 }); g.at(0, .15, 0, () => g.s(1, .84, 1).sphere(.185, 10, 7)); calyx(g, .285, 5, .15, .075, leaf); g.c(leaf); g.at(0, .28, 0, () => g.cyl(.022, .016, .07, 5));
  };
  const strawberry = (g, col, leaf, dot) => {
    g.c(col, { gloss: 1 }).lathe([[0, 0], [.07, .02], [.135, .11], [.17, .21], [.14, .29], [0, .31]], 9);
    g.c(dot); for (let i = 0; i < 12; i++) { const y = [.09, .16, .23][i % 3], r = [.13, .165, .172][i % 3], a = i * 2.4; g.push().t(Math.sin(a) * r, y, Math.cos(a) * r).ry(a).rx(i % 3 ? .1 : .35).part([{ p: [[0, -.024, .004], [.014, 0, .004], [0, .024, .004], [-.014, 0, .004]] }]).pop(); }
    calyx(g, .3, 6, .16, .08, leaf); g.c(leaf); g.at(0, .3, 0, () => g.cyl(.02, .016, .06, 5));
  };
  const pepper = (g, col, leaf) => {
    g.c(col, { gloss: 1 }).lathe([[0, .02], [.09, 0], [.145, .06], [.175, .2], [.165, .29], [.09, .325], [0, .30]], 12, true, a => 1 + .11 * Math.cos(a * 4));
    g.c(leaf); g.at(0, .3, 0, () => g.cyl(.075, .05, .03, 7)); g.push().t(0, .32, 0).rx(.25).cyl(.03, .024, .11, 6).pop();
  };
  const eggplant = (g, col, leaf) => {
    g.c(col, { gloss: 1 }).lathe([[0, 0], [.1, .02], [.165, .1], [.165, .19], [.115, .31], [.08, .38], [0, .4]], 10);
    calyx(g, .385, 5, .15, .085, leaf); g.c(leaf); g.push().t(0, .38, 0).rx(.2).cyl(.03, .024, .1, 6).pop();
  };
  const pineapple = (g, col, col2, leaf) => {
    g.c(col, { gloss: .3 }).lathe([[0, 0], [.11, .01], [.165, .1], [.165, .24], [.11, .34], [0, .36]], 8, false);
    g.c(col2); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const a = (i + (r & 1) * .5) * TAU / 6, y = .09 + r * .09; g.push().t(Math.sin(a) * .163, y, Math.cos(a) * .163).ry(a).rz(.78).box(.045, .045, .02).pop(); }
    g.c(leaf); for (let i = 0; i < 9; i++) g.push().t(0, .33, 0).ry(i * 2.4).rx(-.6 - (i % 3) * .32).leaf(.27, .075, .25, .025).pop();
  };
  M('tomato', g => tomato(g, CROPS.tomato.c, P.leaf)); M('tomato_g', g => tomato(g, '#a8d64a', P.leaf), { noShadow: true });
  M('strawberry', g => strawberry(g, CROPS.strawberry.c, P.leaf, '#ffe680')); M('strawberry_g', g => strawberry(g, '#d6ec9c', P.leaf, '#f4f7c0'), { noShadow: true });
  M('pepper', g => pepper(g, CROPS.pepper.c, P.leaf)); M('pepper_g', g => pepper(g, '#8fd04a', P.leaf), { noShadow: true });
  M('eggplant', g => eggplant(g, CROPS.eggplant.c, P.leaf)); M('eggplant_g', g => eggplant(g, '#b9d88a', P.leaf), { noShadow: true });
  M('pineapple', g => pineapple(g, CROPS.pineapple.c, '#c97a12', P.leaf)); M('pineapple_g', g => pineapple(g, '#9fc65a', '#7ba53f', P.leaf), { noShadow: true });

  const pumpkin = (g, col, leaf) => {
    g.c(col, { gloss: .7 }).lathe([[0, .03], [.1, 0], [.17, .07], [.182, .14], [.15, .22], [.06, .25], [0, .22]], 16, true, a => 1 + .085 * Math.cos(a * 8));
    g.c('#7a9a3a'); g.push().t(0, .22, 0).rx(.25).cyl(.04, .026, .11, 6).pop(); g.c(leaf); g.push().t(0, .25, 0).ry(.6).rx(-.15).leaf(.17, .12, .4, .025).pop();
  };
  const corn = (g, col, col2, leaf) => {
    g.c(col, { gloss: .5 }).lathe([[0, 0], [.085, .02], [.11, .1], [.105, .25], [.065, .37], [0, .41]], 9);
    g.c(col2); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const a = (i + (r & 1) * .5) * TAU / 6, q = [.112, .11, .102, .08][r]; g.push().t(Math.sin(a) * q, .1 + r * .07, Math.cos(a) * q).ry(a).box(.04, .035, .018).pop(); }
    g.c(leaf); for (let i = 0; i < 4; i++) g.push().t(0, 0, 0).ry(i * TAU / 4 + .4).t(0, .01, .07).rx(-1.28).leaf(.3, .17, -.12, .025).pop();
  };
  const mushroom = (g, col, dot, stem) => {
    g.c(stem).lathe([[0, 0], [.11, 0], [.115, .05], [.085, .12], [.08, .18], [0, .18]], 9);
    g.c(col, { gloss: .8 }).push().t(0, .15, 0).lathe([[0, 0], [.15, -.01], [.188, .04], [.165, .11], [.09, .165], [0, .18]], 12).pop();
    g.c(dot); for (const [a, y, r, s] of [[.3, .26, .14, .046], [1.6, .24, .158, .038], [2.8, .265, .134, .048], [4.1, .24, .16, .038], [5.2, .27, .13, .044], [0, .325, .01, .055]]) g.at(Math.sin(a) * r, y, Math.cos(a) * r, () => g.s(1, .6, 1).sphere(s, 6, 4));
  };
  const watermelon = (g, col, col2, leaf) => {
    const pr = [[0, 0], [.1, .01], [.172, .08], [.19, .155], [.16, .24], [.08, .295], [0, .3]];
    g.c(col, { gloss: .8 }).lathe(pr, 14, true, null, j => j % 2 === 0); g.c(col2, { gloss: .8 }).lathe(pr, 14, true, null, j => j % 2 === 1);
    g.c(leaf); g.push().t(0, .29, 0).rx(.35).cyl(.018, .014, .08, 5).pop();
  };
  M('pumpkin', g => pumpkin(g, CROPS.pumpkin.c, P.leaf)); M('pumpkin_g', g => pumpkin(g, '#b9d066', P.leaf), { noShadow: true });
  M('corn', g => corn(g, '#ffd23a', '#ffb71c', '#7fce52')); M('corn_g', g => corn(g, '#cfe58a', '#bcd873', '#7fce52'), { noShadow: true });
  M('mushroom', g => mushroom(g, CROPS.mushroom.c, '#fff1da', '#fff4e2')); M('mushroom_g', g => mushroom(g, '#f3c3ae', '#fff6e8', '#fff8ec'), { noShadow: true });
  /* the golden one of every crop */
  const G1 = '#ffd02e', G2 = '#ffaf1c', G3 = '#fff2a6'; for (const [n, f] of Object.entries({ tomato: g => tomato(g, G1, G3), strawberry: g => strawberry(g, G1, G3, '#ffffff'), pepper: g => pepper(g, G1, G3), eggplant: g => eggplant(g, G1, G3), pineapple: g => pineapple(g, G1, G2, G3), pumpkin: g => pumpkin(g, G1, G3), corn: g => corn(g, G1, G3, G2), mushroom: g => mushroom(g, G1, '#ffffff', G3), watermelon: g => watermelon(g, G1, G2, G3) })) M(n + '_gold', f);
  M('watermelon', g => watermelon(g, '#a6ea6a', '#1f8a48', P.leaf)); M('watermelon_g', g => watermelon(g, '#e3f7b4', '#b7df84', P.leaf), { noShadow: true });

  /* ---------- plants: one bed, 6 long, stands at z=0 facing +z ---------- */
  const trough = (g, body, rim) => {
    g.c(body).box(6.1, .38, .86, .05); g.c(rim); g.at(0, .34, .42, () => g.box(6.2, .1, .1, .02)); g.at(0, .34, -.42, () => g.box(6.2, .1, .1, .02));
    g.at(3.06, .34, 0, () => g.box(.1, .1, .9, .02)); g.at(-3.06, .34, 0, () => g.box(.1, .1, .9, .02));
    g.c(P.soil); g.at(0, .36, 0, () => g.box(5.95, .06, .74));
  };
  const blade = (g, y, a, tilt, len, wid) => g.push().t(0, y, 0).ry(a).rx(tilt).leaf(len, wid, .45, .035).pop();
  M('bed_tomato', g => trough(g, P.wood, P.wood3)); M('bed_strawberry', g => { trough(g, P.white, '#ffffff'); }); M('bed_pepper', g => trough(g, '#6fb7e8', '#a5d8f7'));
  M('bed_eggplant', g => trough(g, P.wood2, P.wood)); M('bed_pineapple', g => trough(g, '#e58c5a', '#f7ab7c'));
  M('bed_pumpkin', g => trough(g, '#c9743a', '#ec9c5c')); M('bed_corn', g => trough(g, '#6fb35a', '#9ad584')); M('bed_mushroom', g => trough(g, '#8a6f60', '#b39684')); M('bed_watermelon', g => trough(g, '#f58a86', '#ffbdb6'));
  M('trellis', g => {                       // posts + wires for vines
    g.c(P.white); for (const x of [-2.95, 2.95]) g.at(x, 0, -.1, () => g.box(.1, 2.05, .1, .02)); g.at(0, 1.98, -.1, () => g.box(6.1, .08, .08, .02));
  });
  M('plant_tomato', g => {
    g.c('#5ea33a', { wind: .5 }); g.at(0, .38, 0, () => g.cyl(.045, .03, 1.5, 5));
    for (let i = 0; i < 9; i++) { g.c(i % 3 ? P.leaf : P.leaf2, { wind: .7 }); blade(g, .55 + i * .15, i * 2.35, -.25, .46 - i * .02, .24); }
  });
  M('plant_strawberry', g => { for (let i = 0; i < 11; i++) { g.c(i % 3 ? P.leaf : P.leaf2, { wind: .8 }); blade(g, .42, i * 2.4, -.75 + (i % 4) * .18, .5, .34); } g.c('#fff'); for (let i = 0; i < 3; i++) g.at(Math.sin(i * 2.1) * .2, .68, Math.cos(i * 2.1) * .2, () => { g.sphere(.055, 6, 3); }); });
  M('plant_pepper', g => { g.c('#5ea33a', { wind: .5 }); g.at(0, .38, 0, () => g.cyl(.05, .035, .9, 5)); for (let i = 0; i < 12; i++) { g.c(i % 3 ? '#43a53f' : P.leaf2, { wind: .7 }); blade(g, .6 + (i % 4) * .2, i * 2.4, -.35, .5, .28); } });
  M('plant_eggplant', g => { g.c('#7b5a8a', { wind: .5 }); g.at(0, .38, 0, () => g.cyl(.055, .035, 1.05, 5)); for (let i = 0; i < 12; i++) { g.c(i % 3 ? '#4a9d57' : '#76bf6a', { wind: .7 }); blade(g, .62 + (i % 4) * .22, i * 2.4, -.3, .52, .34); } g.c('#c79cf0'); g.at(.1, 1.45, .1, () => g.sphere(.08, 6, 4)); });
  M('plant_pineapple', g => { for (let i = 0; i < 16; i++) { g.c(i % 2 ? '#3fae6a' : '#6fd08a', { wind: .5 }); blade(g, .42, i * 2.4, -1.15 + (i % 4) * .28, .72, .13); } });

  M('plant_pumpkin', g => { for (let i = 0; i < 9; i++) { g.c(i % 3 ? '#4fa83e' : '#7cc653', { wind: .6 }); blade(g, .42 + (i % 3) * .05, i * 2.4, -.7 + (i % 4) * .16, .5, .44); } g.c('#ffd84a', { wind: .6 }); for (let i = 0; i < 5; i++) g.push().t(-.05, .74, -.1).ry(i * TAU / 5).rx(-.5).leaf(.15, .1, .4, .02).pop(); });
  M('plant_corn', g => { g.c('#6bb047', { wind: .5 }); g.at(0, .38, 0, () => g.cyl(.055, .035, 1.55, 6)); for (let i = 0; i < 9; i++) { g.c(i % 3 ? '#5cb548' : '#8bd45f', { wind: .9 }); blade(g, .6 + i * .13, i * 2.3, -.85 + (i % 3) * .14, .74, .15); } g.c('#f0c766', { wind: .9 }); for (let i = 0; i < 6; i++) g.push().t(0, 1.88, 0).ry(i * TAU / 6).rx(-1.1).leaf(.32, .06, .5, .02).pop(); });
  M('plant_mushroom', g => { g.c('#7c5a48').push().t(0, .4, 0).s(1.5, .32, .95).sphere(.36, 9, 5).pop(); g.c('#7cc653', { wind: .3 }); for (let i = 0; i < 8; i++) blade(g, .46, i * 2.4, -.95, .2, .1); for (const [x, z, s] of [[-.02, -.12, 1.25], [.14, .3, .6], [-.17, .27, .5]]) g.push().t(x, .46, z).s(s).at(0, 0, 0, () => mushroom(g, '#f0604c', '#fff1da', '#fff4e2')).pop(); });
  M('plant_watermelon', g => { for (let i = 0; i < 11; i++) { g.c(i % 3 ? '#8ed84f' : '#b5ea6c', { wind: .7 }); blade(g, .42 + (i % 3) * .05, i * 2.4, -.75 + (i % 4) * .18, .48, .26); } g.c('#ffe27a', { wind: .6 }); g.at(.05, .78, -.05, () => g.sphere(.055, 6, 4)); });

  /* ---------- people ---------- */
  const T = { tint: 1 };
  M('head', g => {
    g.c('#ffffff', T); g.s(1, .97, 1).sphere(.285, 12, 8);
    g.c('#231a20'); for (const s of [-1, 1]) g.at(s * .1, .02, .262, () => g.s(.75, 1.25, .5).sphere(.042, 6, 5));
  });
  M('torso', g => g.c('#ffffff', T).lathe([[0, 0], [.17, .01], [.235, .12], [.245, .3], [.19, .5], [.11, .62], [0, .65]], 11));
  M('arm', g => { g.c('#ffffff', T).limb(.085, .075, .3, 7); });
  M('hand', g => { g.c('#ffffff', T).sphere(.092, 8, 5); });
  M('leg', g => { g.c('#ffffff', T).limb(.115, .095, .3, 7); });
  M('shoe', g => { g.c('#ffffff', T); g.push().t(0, 0, .045).s(1, .75, 1.45).sphere(.11, 8, 5).pop(); });
  M('bib', g => {                            // overalls front + straps, hugs torso
    g.c('#ffffff', T); g.lathe([[.19, -.02], [.262, .1], [.268, .26], [.262, .27], [0, .27]], 11);
    g.push().t(0, .26, .19).rx(-.16).box(.26, .24, .06, .02).pop();
    g.c('#ffe27a'); g.at(-.085, .44, .2, () => g.sphere(.025, 5, 3)); g.at(.085, .44, .2, () => g.sphere(.025, 5, 3));
  });
  M('apron', g => { g.c('#ffffff', T); g.push().t(0, .02, .2).rx(-.06).box(.34, .42, .09, .03).pop(); });
  M('tie', g => { g.c('#ffffff', T); g.push().t(0, .24, .235).rx(-.16).extrude([[0, -.08], [.055, 0], [.025, .22], [-.025, .22], [-.055, 0]], .04).pop(); });
  /* hats — origin at head centre */
  const H = (n, f) => M('hat_' + n, f);
  H('straw', g => { g.c('#ffd873').push().t(0, .13, 0).rx(-.08).lathe([[.43, 0], [.45, .03], [.29, .07], [0, .07]], 14).pop(); g.c('#ffe08a').push().t(0, .15, 0).rx(-.08).lathe([[.27, 0], [.25, .17], [.16, .24], [0, .25]], 12).pop(); g.c('#ffffff', T).push().t(0, .17, 0).rx(-.08).lathe([[.28, 0], [.272, .065]], 12).pop(); });
  /* the two hats from golden chests: a unicorn and a tomato with a crown */
  H('uni', g => { g.c('#ffffff', { gloss: .4 }).push().t(0, .045, 0).lathe([[.315, 0], [.31, .13], [.21, .255], [0, .295]], 14).pop(); for (const s of [-1, 1]) { g.c('#ffffff').push().t(s * .19, .27, -.01).rz(-s * .38).cyl(.085, .012, .2, 7).pop(); g.c('#ff8fc4').push().t(s * .192, .275, .045).rz(-s * .38).cyl(.05, .008, .14, 6).pop(); }
    g.c('#ffc928', { gloss: 1 }).push().t(0, .3, .13).rx(.3).cyl(.078, .008, .42, 9).pop(); g.c('#ff9f2e', { gloss: 1 }); for (let i = 0; i < 4; i++) g.push().t(0, .3, .13).rx(.3).t(0, .05 + i * .085, 0).rz(.22).cyl(.074 - i * .0142, .068 - i * .0142, .022, 9).pop();
    [['#ff7dbd', .33, -.02, .1], ['#b48bf2', .32, -.13, .115], ['#6fcbff', .24, -.235, .115], ['#7fe3b0', .12, -.29, .1], ['#ff7dbd', .0, -.305, .085]].forEach(([c, y, z, r]) => { g.c(c); g.at(0, y, z, () => g.s(1.15, 1, 1).sphere(r, 9, 6)); }); });
  H('king', g => { g.c('#ff3f33', { gloss: 1 }).push().t(0, .06, 0).lathe([[.27, 0], [.36, .06], [.385, .17], [.33, .29], [.18, .35], [0, .33]], 18, true, a => 1 + .045 * Math.cos(a * 6)).pop(); g.c('#46b53a'); for (let i = 0; i < 6; i++) g.push().t(0, .4, 0).ry(i * TAU / 6 + .3).leaf(.3, .13, .55, .03).pop();
    g.c('#ffcf3f', { gloss: 1 }).push().t(0, .405, 0).lathe([[.15, 0], [.175, .1]], 12, false).pop(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; g.push().t(Math.sin(a) * .158, .49, Math.cos(a) * .158).cyl(.055, .001, .13, 5).pop(); g.at(Math.sin(a) * .165, .625, Math.cos(a) * .165, () => g.sphere(.026, 6, 4)); } g.c('#5fd0ff', { gloss: 1 }); g.at(0, .455, .17, () => g.sphere(.036, 6, 4)); });
  H('cap', g => { g.c('#ffffff', T).push().t(0, .06, 0).lathe([[.3, 0], [.285, .12], [.19, .23], [0, .27]], 11).pop(); g.push().t(0, .08, .24).rx(.12).box(.36, .045, .3, .02).pop(); g.c('#fff'); g.at(0, .33, 0, () => g.sphere(.035, 6, 4)); });
  H('visor', g => { g.c('#ffffff', T).push().t(0, .07, 0).lathe([[.297, 0], [.292, .09]], 12).pop(); g.push().t(0, .08, .26).rx(.16).box(.38, .04, .28, .02).pop(); g.c('#5a3b2a').push().t(0, .1, -.02).lathe([[.27, 0], [.25, .1], [.15, .2], [0, .23]], 10).pop(); });
  H('hard', g => { g.c('#ffffff', { tint: 1, gloss: 1 }).push().t(0, .06, 0).lathe([[.36, 0], [.36, .03], [.3, .04], [.28, .16], [.17, .27], [0, .3]], 11).pop(); g.push().t(0, .1, 0).box(.09, .28, .5, .04).pop(); });
  H('boss', g => { g.c('#ffffff', T).push().t(0, .12, 0).lathe([[.42, 0], [.43, .03], [.27, .05], [0, .05]], 12).pop(); g.push().t(0, .14, 0).lathe([[.26, 0], [.25, .2], [.2, .25], [0, .21]], 12).pop(); g.c('#ffcf3f').push().t(0, .16, 0).lathe([[.268, 0], [.262, .06]], 12).pop(); });
  H('chef', g => { g.c('#fff').push().t(0, .1, 0).cyl(.24, .24, .16, 10).pop(); for (let i = 0; i < 6; i++) g.at(Math.sin(i * TAU / 6) * .15, .34, Math.cos(i * TAU / 6) * .15, () => g.sphere(.14, 7, 5)); g.at(0, .4, 0, () => g.sphere(.15, 7, 5)); });
  H('crown', g => { g.c('#ffcf3f', { gloss: 1 }); g.push().t(0, .16, 0).lathe([[.23, 0], [.26, .12]], 10, false).pop(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; g.push().t(Math.sin(a) * .235, .26, Math.cos(a) * .235).cyl(.07, .001, .16, 5).pop(); } g.c('#ff4b6e', { gloss: 1 }); g.at(0, .22, .25, () => g.sphere(.045, 6, 4)); });
  H('leafy', g => { g.c(P.leaf); for (let i = 0; i < 5; i++) g.push().t(0, .24, 0).ry(i * TAU / 5).leaf(.42, .2, .7, .04).pop(); g.at(0, .22, 0, () => g.cyl(.045, .03, .2, 6)); });
  H('frog', g => { g.c('#6fd34f').push().t(0, .04, 0).lathe([[.31, 0], [.3, .13], [.2, .25], [0, .29]], 11).pop(); for (const s of [-1, 1]) { g.c('#6fd34f'); g.at(s * .15, .3, .1, () => g.sphere(.095, 8, 5)); g.c('#fff'); g.at(s * .15, .32, .16, () => g.sphere(.06, 7, 5)); g.c('#231a20'); g.at(s * .15, .325, .205, () => g.sphere(.03, 6, 4)); } });
  H('party', g => { g.c('#ff5fa2').push().t(0, .16, 0).cyl(.2, .01, .5, 9).pop(); g.c('#ffe27a'); g.at(0, .68, 0, () => g.sphere(.07, 7, 5)); for (let i = 0; i < 5; i++) g.at(Math.sin(i * 2.3) * (.17 - i * .025), .22 + i * .07, Math.cos(i * 2.3) * (.17 - i * .025), () => g.sphere(.03, 5, 3)); });
  H('halo', g => { g.c('#ffe27a', { glow: 1 }).push().t(0, .48, 0).lathe([[.17, 0], [.24, .03], [.17, .06], [.13, .03], [.17, 0]], 14).pop(); });
  H('wizard', g => { g.c('#5a55d6').push().t(0, .13, 0).lathe([[.43, 0], [.43, .03], [.25, .07], [.15, .32], [.06, .56], [0, .64]], 11).pop(); g.c('#ffcf3f').push().t(0, .19, 0).lathe([[.262, 0], [.23, .07]], 11).pop(); });
  H('bee', g => { g.c('#ffcf3f').push().t(0, .05, 0).lathe([[.305, 0], [.29, .13], [.19, .24], [0, .28]], 11).pop(); g.c('#3b2c25').push().t(0, .13, 0).lathe([[.304, 0], [.28, .05]], 11).pop(); for (const s of [-1, 1]) { g.rod([s * .08, .28, .05], [s * .16, .5, .1], .015, 5); g.at(s * .16, .52, .1, () => g.sphere(.045, 6, 4)); } });
  H('pump', g => { g.c('#ff8a2b').push().t(0, .05, 0).lathe([[.31, 0], [.335, .07], [.3, .18], [.18, .27], [0, .28]], 16, true, a => 1 + .06 * Math.cos(a * 8)).pop(); g.c('#7a9a3a').push().t(0, .31, 0).rx(.2).cyl(.05, .03, .14, 6).pop(); g.c(P.leaf); g.push().t(.03, .33, 0).ry(1.1).rx(-.2).leaf(.24, .16, .4, .03).pop(); });
  H('santa', g => { g.c('#ffffff').push().t(0, .06, 0).lathe([[.3, 0], [.345, .03], [.345, .09], [.3, .12]], 12).pop(); g.c('#ef3f3f').push().t(0, .15, 0).lathe([[.295, 0], [.25, .14], [.17, .27], [.1, .34], [0, .36]], 11).pop(); g.push().t(.04, .44, -.02).rz(-1.0).cyl(.12, .05, .26, 8).pop(); g.c('#ffffff'); g.at(.31, .52, -.03, () => g.sphere(.085, 8, 6)); });
  H('pirate', g => { g.c('#3b3a48').push().t(0, .13, 0).lathe([[.4, 0], [.41, .03], [.27, .05], [0, .05]], 12).pop(); g.push().t(0, .15, 0).lathe([[.27, 0], [.25, .14], [.14, .2], [0, .21]], 11).pop(); const W2 = [[-.43, 0], [.43, 0], [.36, .15], [.14, .3], [-.14, .3], [-.36, .15]]; for (const s of [-1, 1]) g.push().t(0, .13, s * .2).rx(s * -.3).extrude(W2, .05).pop(); g.c('#ffcf3f'); g.push().t(0, .135, .232).rx(-.3).box(.8, .035, .045, .01).pop(); g.c('#ffffff'); g.at(0, .3, .222, () => g.s(1, .95, .45).sphere(.078, 8, 6)); g.at(0, .235, .245, () => g.box(.07, .05, .03, .01)); g.c('#3b3a48'); for (const s of [-1, 1]) g.at(s * .028, .305, .254, () => g.sphere(.017, 5, 4)); });
  H('astro', g => { g.c('#f4f7fa', { gloss: 1 }).push().t(0, .015, -.135).sphere(.372, 14, 9).pop(); g.c('#ff8a3c'); g.push().t(0, .36, -.14).box(.13, .05, .4, .02).pop(); for (const s of [-1, 1]) { g.c('#aab4bd'); g.push().t(s * .345, .0, -.09).rz(-s * Math.PI / 2).cyl(.1, .08, .07, 10).pop(); } g.c('#aab4bd'); g.rod([.3, .12, -.12], [.4, .5, -.14], .016, 5); g.c('#ff5a4a', { glow: .5 }); g.at(.4, .52, -.14, () => g.sphere(.045, 7, 5)); });
  /* the star guest: golden quiff and big shades */
  H('star', g => {
    g.c('#ffd23f', { gloss: .6 }).push().t(0, .03, -.03).s(1, 1, 1.02).lathe([[.27, -.03], [.302, .06], [.265, .2], [.16, .29], [0, .32]], 11).pop(); for (const [x, y, z, r] of [[0, .3, .15, .15], [.12, .27, .13, .11], [-.13, .28, .1, .12], [.04, .39, .03, .13]]) g.at(x, y, z, () => g.sphere(r, 8, 5));
    g.c('#2b2230', { gloss: 1 }); for (const s of [-1, 1]) { g.push().t(s * .125, -.055, .262).ry(s * .18).box(.2, .15, .06, .03).pop(); g.push().t(s * .275, -.0, .1).box(.03, .04, .3).pop(); } g.at(0, .02, .29, () => g.box(.08, .035, .04)); g.c('#ffffff'); for (const s of [-1, 1]) g.push().t(s * .125 - .04, .03, .305).rz(-.5).box(.022, .06, .012).pop();
  });
  /* a mole in a miner's helmet and its heap of soil */
  M('mole', g => {
    g.c('#7a6462').lathe([[.29, 0], [.34, .1], [.35, .3], [.3, .52], [.18, .69], [0, .74]], 13); g.c('#d9b8a8').push().t(0, .2, .2).s(1, 1.15, .75).sphere(.2, 9, 6).pop(); g.push().t(0, .46, .27).s(1.2, .85, .9).sphere(.14, 9, 6).pop();
    g.c('#ff7d9c', { gloss: 1 }); g.at(0, .52, .4, () => g.s(1.2, .9, 1).sphere(.068, 8, 5)); g.c('#ffffff'); g.at(0, .33, .37, () => g.box(.1, .085, .035, .01)); g.c('#231a20'); for (const s of [-1, 1]) g.at(s * .15, .575, .245, () => g.s(.9, 1.2, .6).sphere(.042, 7, 5));
    for (const s of [-1, 1]) { g.c('#efc3b2').push().t(s * .33, .2, .2).rz(s * .3).s(.8, 1.15, .6).sphere(.12, 8, 5).pop(); g.c('#ffffff'); for (const q of [-1, 0, 1]) g.at(s * .33 + q * .055, .3, .22, () => g.cyl(.022, .004, .08, 5)); }
    g.c('#ffcf3f', { gloss: 1 }).push().t(0, .62, -.02).rx(-.1).lathe([[.31, 0], [.31, .03], [.255, .05], [.235, .14], [.14, .22], [0, .24]], 12).pop(); g.c('#f4f7fa', { glow: .8 }).push().t(0, .74, .2).rx(1.2).cyl(.075, .06, .06, 9).pop();
  });
  M('molehill', g => { g.c('#8f5f41').lathe([[.66, 0], [.6, .1], [.44, .19], [.33, .17], [0, .12]], 13, true, a => 1 + .06 * Math.cos(a * 5)); g.c('#7a4f35'); for (const [a, r, s] of [[.4, .62, .1], [1.7, .66, .075], [2.9, .6, .09], [4.2, .67, .08], [5.4, .61, .1]]) g.at(Math.sin(a) * r, .03, Math.cos(a) * r, () => g.sphere(s, 6, 4)); });
  /* the basket that swallows what the farmer does not want to carry: a toy bin, blue with a yellow lid */
  M('trash', g => {
    g.c('#3f9ff0', { gloss: .7 }).lathe([[0, .02], [.27, 0], [.37, .7], [.32, .7], [.23, .08], [0, .08]], 16); g.c('#2b78cf').lathe([[.285, .0], [.305, .03], [.312, .1], [.28, .1]], 16, false); g.c('#8fd0ff', { gloss: .7 }); for (let i = 0; i < 8; i++) { const a = (i + .5) * TAU / 8; g.push().ry(a).t(0, .14, .305).rx(.14).box(.085, .44, .05, .024).pop(); }
    g.c('#ffffff', { gloss: .6 }).push().t(0, .65, 0).lathe([[.36, 0], [.425, .02], [.43, .1], [.37, .13], [.32, .08]], 16, false).pop();
  });
  M('trash_lid', g => { g.c('#ffc62e', { gloss: .9 }).lathe([[0, 0], [.45, 0], [.46, .07], [.3, .16], [0, .2]], 16); g.c('#ff9a2e').push().t(0, .005, 0).lathe([[.455, 0], [.475, .03], [.455, .06]], 16, false).pop(); for (const s of [-1, 1]) g.push().t(s * .095, .17, 0).box(.05, .1, .075, .015).pop(); g.push().t(0, .255, 0).box(.25, .055, .085, .022).pop(); });
  /* the raccoon: same body as everybody, own head and tail */
  M('rac_head', g => {
    g.c('#98a2ae').push().s(1.07, .94, 1).sphere(.285, 12, 8).pop();
    for (const s of [-1, 1]) {
      g.c('#3d3a46').push().t(s * .118, .012, .2).rz(-s * .38).s(1.3, .82, .6).sphere(.105, 9, 6).pop(); g.c('#f6f8fa').push().t(s * .125, .125, .2).rz(-s * .38).s(1.35, .42, .5).sphere(.085, 8, 5).pop();
      g.c('#ffffff'); g.at(s * .105, .022, .262, () => g.s(.85, 1.1, .5).sphere(.046, 8, 5)); g.c('#231a20'); g.at(s * .099, .02, .283, () => g.s(.9, 1.1, .5).sphere(.027, 6, 5));
      g.c('#7c8692').push().t(s * .19, .19, -.02).rz(-s * .35).cyl(.105, .035, .17, 7).pop(); g.c('#f6f8fa').push().t(s * .195, .2, .035).rz(-s * .35).cyl(.06, .015, .115, 5).pop();
    }
    g.c('#f6f8fa').push().t(0, -.09, .22).s(1, .72, .85).sphere(.125, 9, 6).pop(); g.c('#231a20'); g.at(0, -.05, .328, () => g.s(1.25, .85, .8).sphere(.036, 6, 5));
  });
  M('rac_tail', g => { for (let i = 0; i < 6; i++) g.c(i % 2 ? '#3d3a46' : '#98a2ae').push().t(0, .06 + i * .105, -.012 * i * i).sphere([.075, .1, .118, .122, .108, .07][i], 9, 6).pop(); });
  M('medal', g => {
    for (const s of [-1, 1]) { g.c(s < 0 ? '#ff5a4a' : '#5b9df0').push().t(s * .13, .55, -.03).rz(-s * .3).box(.19, .5, .05, .01).pop(); }
    g.c('#ffffff', { tint: 1, gloss: 1 }).push().t(0, .36, -.03).rx(Math.PI / 2).cyl(.31, .31, .09, 18).pop(); const p = []; for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + Math.PI / 2, r = i % 2 ? .085 : .195; p.push([Math.cos(a) * r, Math.sin(a) * r]); } g.c('#fffaf0').push().t(0, .36, .07).extrude(p, .04).pop();
  });
  /* hair, tinted */
  const hair = (n, f) => M('hair_' + n, g => { g.c('#ffffff', T); f(g); });
  const capHair = (g, k = 1) => g.push().t(0, .02, -.03).s(1, 1, 1.02).lathe([[.27, -.02 * k], [.3, .06], [.26, .2], [.16, .29], [0, .32]], 10).pop();
  hair('short', g => capHair(g)); hair('bun', g => { capHair(g); g.at(0, .36, -.1, () => g.sphere(.12, 8, 5)); });
  hair('bob', g => { capHair(g); g.push().t(0, -.18, -.1).lathe([[.22, 0], [.31, .06], [.3, .3]], 10).pop(); });
  hair('pony', g => { capHair(g); g.push().t(0, .14, -.3).rx(.5).limb(.08, .06, .32, 7).pop(); });
  hair('mohawk', g => { for (let i = 0; i < 5; i++) { const a = -.9 + i * .42; g.push().rx(-a).t(0, .25, 0).box(.09, .2, .15, .03).pop(); } });
  hair('puffs', g => { capHair(g); for (const s of [-1, 1]) g.at(s * .28, .17, -.05, () => g.sphere(.13, 8, 5)); });
  hair('afro', g => g.push().t(0, .13, -.07).s(1, .9, .95).sphere(.37, 10, 7).pop());
  hair('beanie', g => { g.push().t(0, .04, 0).lathe([[.3, 0], [.3, .1], [.27, .11], [.25, .2], [.14, .3], [0, .33]], 11).pop(); g.c('#fff'); g.at(0, .36, 0, () => g.sphere(.07, 7, 5)); });
  M('megaphone', g => { g.c('#fff').push().rx(Math.PI / 2).cyl(.04, .13, .28, 9).pop(); g.c(P.red); g.push().rx(Math.PI / 2).t(0, .26, 0).cyl(.135, .14, .05, 9).pop(); });
  M('clip', g => { g.c(P.wood2).box(.26, .34, .03, .01); g.c('#fff'); g.at(0, .02, .02, () => g.box(.21, .27, .015)); g.c(P.steel); g.at(0, .29, .03, () => g.box(.1, .06, .03, .01)); });

  /* ---------- carried stuff ---------- */
  M('cash', g => { g.c('#74c043').box(.36, .13, .2, .015); g.c('#a7e070'); g.at(0, .125, 0, () => g.box(.12, .012, .205)); g.at(0, .02, 0, () => g.box(.12, .09, .206)); });
  M('bag', g => { g.c('#e8b77d').box(.36, .4, .24, .02); g.c('#c98f55'); g.at(0, .395, 0, () => g.box(.3, .012, .18)); g.c(P.green); g.push().t(0, .4, 0).leaf(.2, .1, .2).pop(); g.c('#fff'); g.at(0, .12, .122, () => g.push().rx(Math.PI / 2).cyl(.08, .08, .012, 9).pop()); });
  M('box', g => { g.c('#dba468').box(.62, .46, .5, .02); g.c('#f4dcae'); g.at(0, .455, 0, () => g.box(.14, .014, .5)); g.at(0, .27, .25, () => g.box(.14, .19, .012)); g.at(0, .27, -.25, () => g.box(.14, .19, .012)); g.c('#ffffff', T); g.at(.18, .1, .25, () => g.box(.18, .18, .014, .005)); g.at(-.18, .1, .25, () => g.box(.18, .18, .014, .005)); });
  M('basket', g => { g.c('#ff5a4a'); g.box(.46, .06, .32, .02); for (const [x, z, w, d] of [[0, .16, .5, .05], [0, -.16, .5, .05], [.23, 0, .05, .34], [-.23, 0, .05, .34]]) g.at(x, .03, z, () => g.box(w, .2, d, .015)); });

  /* ---------- greenhouse shell ---------- */
  M('gh_side', g => {                        // 3.5 long along z, origin mid
    g.c('#f2efe8').box(.26, .42, 3.5, .03); g.c('#fff'); for (const z of [-1.75, 0]) g.at(0, .4, z, () => g.box(.12, 1.75, .12, .02)); g.at(0, 2.1, 0, () => g.box(.17, .13, 3.5, .03)); g.at(0, 1.25, 0, () => g.box(.07, .07, 3.5));
  });
  M('gh_sideg', g => { g.c('#bdeeff', { glow: 1 }); g.at(0, .42, 0, () => g.box(.04, 1.7, 3.5)); }, { glass: .3, noLine: true, noShadow: true });
  M('gh_post', g => { g.c('#fff'); g.at(0, 0, 0, () => g.box(.2, 2.24, .2, .03)); g.c(P.green); g.at(0, 2.24, 0, () => g.sphere(.14, 8, 5)); });
  M('gh_front', g => { g.c('#f2efe8'); for (const s of [-1, 1]) g.at(s * 5.5, 0, 0, () => g.box(7.0, .24, .26, .03)); g.c('#fff'); for (const s of [-1, 1]) g.at(s * 5.5, .22, 0, () => g.box(7.0, .09, .32, .03)); });
  M('gh_back', g => {                        // gable with cart opening
    for (const s of [-1, 1]) { g.c('#f2efe8'); g.at(s * 5.5, 0, 0, () => g.box(7.0, .42, .26, .03)); g.c('#fff'); for (const x of [2, 4.3, 6.6]) g.at(s * x, .4, 0, () => g.box(.12, x === 2 ? 2.5 : 1.75, .12, .02)); g.at(s * 5.5, 2.1, 0, () => g.box(7.0, .13, .17, .03)); }
    g.c('#fff'); g.rod([-9, 2.2, 0], [0, 4.5, 0], .09, 6); g.rod([9, 2.2, 0], [0, 4.5, 0], .09, 6); g.rod([0, 2.95, 0], [0, 4.5, 0], .06, 5); g.at(0, 2.85, 0, () => g.box(4.1, .13, .17, .03));
    g.rod([-4.4, 2.2, 0], [-4.4, 3.35, 0], .05, 5); g.rod([4.4, 2.2, 0], [4.4, 3.35, 0], .05, 5);
  });
  M('stake', g => { g.c(P.wood3); g.at(0, 0, 0, () => g.cyl(.075, .06, .72, 7)); g.c('#ef4638'); g.at(0, .56, 0, () => g.cyl(.085, .085, .13, 7)); });
  M('rope', g => { g.c('#fff3d2'); const n = 10; for (let i = 0; i < n; i++) { const y = t => .6 - .16 * Math.sin(Math.PI * t), a = i / n, b = (i + 1) / n; g.rod([a - .5, y(a), 0], [b - .5, y(b), 0], .025, 5); } }, { noShadow: true });
  M('flag', g => { g.c('#ffffff', { tint: 1, wind: .3 }); g.push().rx(Math.PI / 2).extrude([[-.13, 0], [.13, 0], [0, .24]], .02).pop(); }, { noShadow: true });
  M('gh_low', g => {                         // the wall towards the yard stays low, the train and the washer behind it must be seen
    for (const s of [-1, 1]) { g.c('#f2efe8'); g.at(s * 5.5, 0, 0, () => g.box(7.0, .42, .26, .03)); g.c('#fff'); for (const x of [2, 4.3, 6.6]) g.at(s * x, .4, 0, () => g.box(.12, .62, .12, .02)); g.at(s * 5.5, .98, 0, () => g.box(7.1, .11, .17, .03)); g.c(P.green); g.at(s * 2, 1.08, 0, () => g.sphere(.13, 8, 5)); }
  });
  M('gh_lowg', g => { g.c('#bdeeff', { glow: 1 }); for (const s of [-1, 1]) g.at(s * 5.5, .42, 0, () => g.box(7, .58, .04)); }, { glass: .3, noLine: true, noShadow: true });
  M('gh_backg', g => { g.c('#bdeeff', { glow: 1 }); for (const s of [-1, 1]) g.at(s * 5.5, .42, 0, () => g.box(7, 1.7, .04)); g.at(0, 2.2, 0, () => g.extrude([[-9, 0], [9, 0], [0, 2.3]], .04)); }, { glass: .24, noLine: true, noShadow: true });
  M('gh_sign', g => { g.c(P.wood); g.box(2.3, 1.15, .14, .05); g.c(P.wood3); g.at(0, .1, .03, () => g.box(2.05, .95, .14, .04)); });

  /* ---------- railway: track, toy engine, tipping wagons ---------- */
  M('rail', g => {                           // one metre of track on gravel
    for (const [z, a] of [[-.34, .03], [0, -.02], [.34, .015]]) { g.c('#8a5a3a'); g.push().t(0, 0, z).ry(a).box(1.42, .09, .2, .02).pop(); g.c('#a8744c'); g.push().t(0, .085, z).ry(a).box(1.36, .012, .15).pop(); }
    for (const s of [-1, 1]) { g.c('#7d8894'); g.at(s * .5, .08, 0, () => g.box(.15, .03, 1)); g.at(s * .5, .1, 0, () => g.box(.055, .07, 1)); g.c('#dfe6ec', { gloss: 1 }); g.at(s * .5, .165, 0, () => g.box(.1, .035, 1)); g.c('#5b6570'); for (const z of [-.34, 0, .34]) for (const q of [-1, 1]) g.at(s * .5 + q * .1, .09, z, () => g.box(.05, .03, .07)); }
    g.c('#a99a86'); for (const [x, z, r] of [[-.86, -.38, .07], [-.83, .1, .055], [-.88, .36, .065], [.85, -.2, .065], [.88, .22, .055], [.82, .45, .07], [.02, -.17, .05], [-.2, .18, .045]]) g.at(x, .02, z, () => g.s(1.2, .7, 1).sphere(r, 5, 3));
  }, { noShadow: true });
  M('buffer', g => {                         // spring buffers in red and white
    g.c('#5b6570'); for (const s of [-1, 1]) { g.at(s * .5, 0, 0, () => g.box(.16, .62, .2, .03)); g.push().t(s * .5, .1, -.42).rx(.7).box(.1, .1, .62, .02).pop(); }
    g.c('#ef4638'); g.at(0, .36, .04, () => g.box(1.5, .26, .16, .04)); g.c('#ffffff'); for (const s of [-1, 0, 1]) g.push().t(s * .46, .365, .05).box(.2, .25, .17, .02).pop();
    for (const s of [-1, 1]) { g.c('#3b3a45'); g.push().t(s * .5, .49, .12).rx(Math.PI / 2).cyl(.06, .06, .16, 8).pop(); g.c('#ffcf3f'); g.push().t(s * .5, .49, .26).rx(Math.PI / 2).cyl(.13, .13, .05, 10).pop(); }
    g.c('#ff5a4a', { glow: .8 }); g.at(0, .68, .04, () => g.sphere(.085, 8, 6));
  });
  const along = (g, x, y, z, r0, r1, len, n = 14) => g.push().t(x, y, z).rx(Math.PI / 2).cyl(r0, r1, len, n).pop();   // a cylinder that lies along z
  M('loco', g => {                           // faces +z
    g.c('#3b3a45'); g.at(0, .2, 0, () => g.box(1.0, .17, 1.62, .03)); g.c('#ffcf3f'); g.push().t(0, .1, .86).rx(-.42).box(1.04, .3, .09, .03).pop(); g.c('#3b3a45'); for (const s of [-1, 0, 1]) g.push().t(s * .3, .12, .92).rx(-.42).box(.09, .25, .05).pop();
    g.c('#ffffff', { tint: 1, gloss: 1 }); along(g, 0, .76, -.2, .41, .41, .88, 18); g.at(0, .36, .15, () => g.box(.74, .22, 1.1, .05));
    g.c('#ffcf3f', { gloss: 1 }); for (const z of [.02, .38]) along(g, 0, .76, z, .428, .428, .07, 18);
    g.c('#45434f'); along(g, 0, .76, .62, .44, .44, .17, 18); g.c('#5c5a68'); along(g, 0, .76, .77, .36, .33, .05, 16); g.c('#ffcf3f'); along(g, 0, .76, .8, .1, .08, .05, 10);
    g.c('#ffcf3f'); g.at(0, 1.15, .74, () => g.box(.26, .26, .16, .04)); g.c('#fff7cf', { glow: 1 }); along(g, 0, 1.28, .8, .1, .1, .05, 12);
    g.c('#45434f').push().t(0, 1.1, .5).lathe([[.12, 0], [.12, .22], [.2, .4], [.2, .46], [.13, .46], [.1, .3], [0, .3]], 12).pop(); g.c('#ffcf3f').push().t(0, 1.48, .5).lathe([[.2, 0], [.215, .02], [.215, .07], [.15, .075]], 12).pop();
    g.c('#ffcf3f', { gloss: 1 }).push().t(0, 1.1, .1).lathe([[.17, 0], [.17, .1], [.12, .2], [0, .23]], 12).pop();
    g.c('#ffffff', { tint: 1 }); g.at(0, .3, -.5, () => g.box(1.08, .62, .66, .05)); g.c('#fff8ea'); for (const s of [-1, 1]) for (const z of [-.78, -.24]) g.at(s * .47, .88, z, () => g.box(.1, .56, .1, .02)); g.at(0, .88, -.24, () => g.box(.9, .12, .08)); g.c('#3b3a45'); g.at(0, .9, -.52, () => g.box(.84, .03, .44));
    g.c('#fff8ea'); g.at(0, 1.42, -.51, () => g.box(1.3, .1, .92, .05)); g.c('#ffffff', { tint: 1 }); g.at(0, 1.5, -.51, () => g.box(1.02, .09, .74, .04));
    for (const s of [-1, 1]) { g.c('#ffcf3f'); g.at(s * .555, .52, -.5, () => g.box(.03, .22, .38, .01)); g.c('#dfe6ec'); g.at(s * .56, .28, .0, () => g.box(.04, .06, .92, .01)); }
  });
  M('wag_base', g => {                       // bogie with a cradle; the tub on it is drawn tilted
    g.c('#3b3a45'); g.at(0, .2, 0, () => g.box(.78, .12, 1.46, .02)); g.c('#6d7683'); for (const z of [-.5, .5]) g.push().t(0, .3, z).extrude([[-.32, 0], [.32, 0], [.1, .16], [-.1, .16]], .1).pop(); g.c('#ffcf3f'); g.at(0, .2, .78, () => g.box(.14, .1, .16, .02)); g.at(0, .2, -.78, () => g.box(.14, .1, .16, .02));
  });
  M('wag_tub', g => {                        // origin on the pivot
    g.c('#7a4a34'); g.at(0, .13, 0, () => g.box(.84, .08, 1.24)); g.c('#ffffff', { tint: 1 });
    for (const s of [-1, 1]) { g.push().t(s * .43, .12, 0).rz(-s * .24).box(.09, .56, 1.42, .03).pop(); g.push().t(0, .12, s * .66).extrude([[-.46, 0], [.46, 0], [.6, .54], [-.6, .54]], .09).pop(); }
    g.c('#fff8ea'); for (const s of [-1, 1]) { g.push().t(s * .565, .63, 0).box(.14, .08, 1.5, .03).pop(); g.at(0, .63, s * .68, () => g.box(1.26, .08, .14, .03)); }
    g.c('#ffcf3f'); for (const s of [-1, 1]) for (const z of [-.42, .42]) g.push().t(s * .5, .2, z).rz(-s * .24).box(.06, .4, .1, .01).pop();
  });
  M('ram', g => { g.c('#dfe6ec', { gloss: 1 }); g.cyl(.05, .05, 1, 8); }, { noShadow: true });   // one long, stretched to the lifted tub
  M('ramcase', g => { g.c('#ffcf3f'); g.cyl(.095, .085, .3, 9); });
  M('crank', g => { g.c('#dfe6ec', { gloss: 1 }); g.at(0, -.03, 0, () => g.box(.04, .07, 1.1, .01)); }, { noShadow: true });
  M('twheel', g => { g.c('#3b3a45').push().rz(Math.PI / 2).t(0, -.05, 0).cyl(.21, .21, .1, 14).pop(); g.c('#ffcf3f').push().rz(Math.PI / 2).t(0, -.062, 0).cyl(.13, .13, .124, 10).pop(); g.c('#3b3a45'); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.push().t(s * .062, 0, 0).rx(i * Math.PI / 3).t(0, -.11, 0).box(.012, .22, .04).pop(); });

  /* ---------- crates, harvest box, washing line ---------- */
  M('ccrate', g => {                         // four fruits fit in
    g.c(P.wood2); g.at(0, .02, 0, () => g.box(.6, .05, .46)); g.c(P.wood3); for (const s of [-1, 1]) for (const y of [.03, .19]) { g.at(0, y, s * .235, () => g.box(.66, .12, .045, .01)); g.at(s * .31, y, 0, () => g.box(.045, .12, .46, .01)); }
    g.c(P.wood); for (const s of [-1, 1]) for (const q of [-1, 1]) g.at(s * .285, .02, q * .21, () => g.box(.07, .32, .07, .01));
  });
  M('hbin', g => {
    g.c(P.wood2); g.at(0, .02, 0, () => g.box(.6, .24, .82)); g.c(P.wood3); for (const s of [-1, 1]) for (const y of [.02, .2, .38]) { g.at(0, y, s * .42, () => g.box(.68, .15, .05, .01)); g.at(s * .32, y, 0, () => g.box(.05, .15, .84, .01)); }
    g.c(P.wood); for (const s of [-1, 1]) for (const q of [-1, 1]) g.at(s * .31, 0, q * .4, () => g.box(.09, .58, .09, .02)); g.c('#ffffff', T); g.at(0, .14, .45, () => g.box(.4, .28, .03, .03)); g.c('#fff8ea'); g.at(0, .2, .466, () => g.box(.24, .16, .02, .02));
  });
  M('hopper', g => {                         // wide tray, 3 across
    g.c('#6d7683'); for (const s of [-1, 1]) for (const q of [-1, 1]) g.at(s * 1.2, 0, q * .55, () => g.box(.12, .6, .12, .02)); g.c('#8fa3b3'); g.at(0, .56, 0, () => g.box(2.3, .1, 1.24, .02));
    g.c('#4fa3ee'); for (const s of [-1, 1]) { g.push().t(s * 1.16, .58, 0).rz(-s * .55).box(.09, .56, 1.62, .03).pop(); } g.push().t(0, .58, .64).rx(.28).box(2.75, .5, .09, .03).pop(); for (const s of [-1, 1]) g.push().t(s * .93, .58, -.66).rx(-.2).box(1.0, .46, .09, .03).pop();
    g.c('#ffcf3f'); for (const s of [-1, 1]) g.push().t(s * 1.46, 1.02, 0).box(.13, .09, 1.7, .03).pop(); g.at(0, 1.02, .79, () => g.box(3.0, .09, .13, .03)); g.c('#3b3a45'); for (const s of [-1, 1]) for (const z of [-.55, -.1, .35]) g.push().t(s * 1.462, 1.025, z).ry(.6).box(.1, .09, .14).pop();
  });
  M('lbelt', g => { g.c('#f4f7f9'); for (const s of [-1, 1]) g.at(s * .44, .52, 0, () => g.box(.1, .22, 1, .02)); g.c('#4b4f5c'); g.at(0, .52, 0, () => g.box(.8, .12, 1)); g.c('#8d97a3'); for (const s of [-1, 1]) g.at(s * .4, 0, 0, () => g.box(.1, .54, .12)); });
  M('lmark', g => { g.c('#717a8a'); g.at(0, .638, 0, () => g.box(.76, .014, .1)); }, { noShadow: true, noLine: true });
  M('ltable', g => { g.c('#8d97a3'); for (const s of [-1, 1]) for (const q of [-1, 1]) g.at(s * .36, 0, q * .24, () => g.box(.09, .5, .09)); g.c('#f4f7f9'); g.at(0, .48, 0, () => g.box(.92, .08, .66, .02)); g.c('#aab4bd'); for (let i = 0; i < 4; i++) g.push().t(-.3 + i * .2, .575, -.28).rx(Math.PI / 2).cyl(.04, .04, .56, 7).pop(); });
  M('washer', g => {                         // a car wash for vegetables: 2 long, belt runs through it
    g.c('#4fb4f0'); for (const s of [-1, 1]) g.at(s * .72, 0, 0, () => g.box(.4, 1.3, 2.0, .07)); g.at(0, 1.18, 0, () => g.box(1.84, .34, 2.0, .09));
    g.c('#ffffff'); for (const s of [-1, 1]) { g.at(s * .725, .5, 0, () => g.box(.42, .16, 2.02, .02)); } g.at(0, 1.5, 0, () => g.box(1.5, .1, 1.64, .05)); g.c('#ffcf3f'); for (const q of [-1, 1]) g.at(0, 1.2, q * .985, () => g.box(1.5, .2, .07, .03));
    for (const s of [-1, 1]) { g.c('#ffffff'); g.at(s * .925, .74, 0, () => g.box(.04, .42, .9, .05)); g.c('#8fe3ff', { glow: .6, gloss: 1 }); g.at(s * .935, .79, 0, () => g.box(.04, .32, .78, .04)); }
    g.c('#e9f2f6'); g.at(0, 1.58, -.1, () => g.cyl(.52, .52, .1, 18)); g.c('#46a9ee', { gloss: 1 }); g.at(0, 1.66, -.1, () => g.cyl(.43, .43, .42, 18)); g.c('#a9e2ff', { glow: .4 }); g.at(0, 2.075, -.1, () => g.cyl(.42, .42, .02, 18)); g.c('#ffffff', { glow: .5 }); for (const [x, z, r] of [[.12, 0, .07], [-.18, -.2, .1], [.05, -.32, .05], [-.12, .12, .05]]) g.at(x, 2.1, z, () => g.s(1, .5, 1).sphere(r, 7, 4));
    g.c('#8d97a3'); g.rod([.3, 1.6, .62], [.3, 1.95, .62], .06, 7); g.rod([.3, 1.95, .62], [.3, 1.95, .3], .06, 7);
  });
  M('tank', g => {                           // rain barrel that feeds the washer; the pipe leaves towards -x
    g.c(P.wood3); for (const s of [-1, 1]) for (const q of [-1, 1]) g.at(s * .42, 0, q * .42, () => g.box(.14, .62, .14, .02)); g.c(P.wood); g.at(0, .58, 0, () => g.box(1.24, .1, 1.24, .02));
    g.c('#4fb4f0', { gloss: 1 }); g.at(0, .68, 0, () => g.cyl(.58, .56, 1.18, 18)); g.c('#ffffff'); for (const y of [.86, 1.52]) g.at(0, y, 0, () => g.cyl(.6, .6, .1, 18)); g.c('#fff8ea'); g.at(0, 1.86, 0, () => g.cyl(.62, .5, .12, 18)); g.c('#ffcf3f'); g.at(0, 1.97, 0, () => g.cyl(.13, .1, .1, 10));
    g.c('#a9e2ff', { glow: .7 }); g.at(0, 1.05, .565, () => g.box(.16, .42, .06, .02)); g.c('#8d97a3'); g.rod([-.5, .86, 0], [-.95, .86, 0], .075, 8); g.rod([-.95, .86, 0], [-.95, 1.36, 0], .075, 8); g.rod([-.95, 1.36, 0], [-2.05, 1.36, 0], .075, 8);
    g.c('#ef4638'); g.push().t(-.95, 1.12, .1).rx(Math.PI / 2).cyl(.13, .13, .05, 10).pop();
  });
  M('wash_glass', g => { g.c('#d8f3ff', { glow: 1 }); g.at(0, 1.66, -.1, () => g.cyl(.5, .5, .62, 18)); }, { glass: .3, noLine: true, noShadow: true });
  M('brush', g => { g.push().rz(Math.PI / 2).t(0, -.58, 0); g.c('#ffffff', T).lathe([[.04, 0], [.27, .02], [.27, .36], [.04, .38]], 32, false, a => 1 + .2 * Math.cos(a * 8)); g.c('#fff8ea').push().t(0, .39, 0).lathe([[.04, 0], [.27, .02], [.27, .36], [.04, .38]], 32, false, a => 1 + .2 * Math.cos(a * 8)).pop(); g.c('#ffffff', T).push().t(0, .78, 0).lathe([[.04, 0], [.27, .02], [.27, .36], [.04, .38]], 32, false, a => 1 + .2 * Math.cos(a * 8)).pop(); g.pop(); });
  M('strips', g => { for (let i = 0; i < 6; i++) { g.c(i % 2 ? '#ffffff' : '#ff6f61'); g.at(-.4 + i * .16, .0, 0, () => g.box(.14, .5, .03, .005)); } }, { noShadow: true });
  M('bub', g => { g.c('#ffffff', { tint: 1, glow: .7, gloss: 1 }).sphere(.13, 8, 6); }, { noShadow: true });

  /* ---------- shop ---------- */
  M('stall', g => {                          // market table along the shop street, goods are in reach from both long sides
    g.c(P.wood2).box(1.12, .34, 1.4, .03); g.c(P.wood); g.at(0, .34, 0, () => g.box(1.34, .11, 1.5, .02));
    g.c(P.wood3); for (const s of [-1, 1]) { g.at(s * .7, .3, 0, () => g.box(.09, .32, 1.54, .03)); g.at(0, .3, s * .74, () => g.box(1.32, .27, .07, .02)); }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { if (i % 2) g.c('#fffaf0'); else g.c('#ffffff', T); g.at(s * .765, .2, -.6 + i * .3, () => g.box(.05, .3, .295, .02)); }   // striped cloth
  });
  M('tab_sign', g => { g.c(P.wood2); for (const s of [-1, 1]) g.at(s * .4, 0, 0, () => g.box(.08, 1.2, .08, .01)); g.c(P.wood3); g.at(0, .98, .02, () => g.box(1.1, .74, .09, .06)); g.c('#fff4dc'); g.at(0, 1.05, .05, () => g.box(.95, .6, .07, .05)); });
  M('counter', g => {
    g.c('#f4fbf8').box(3.1, .82, .92, .04); g.c('#d9efe8'); g.at(0, .0, .0, () => g.box(3.14, .14, .96, .02)); g.c(P.mint); g.at(0, .8, 0, () => g.box(3.3, .13, 1.08, .05));
    g.c('#4b4f5c'); g.at(-.6, .925, 0, () => g.box(1.5, .025, .7, .01));
  });
  M('till', g => { g.c('#8b95a1').box(.66, .2, .52, .04); g.c('#6d7683').push().t(0, .16, .02).box(.5, .18, .3, .03).pop(); g.c('#4b5360'); g.push().t(0, .3, -.12).rx(.22).box(.56, .4, .08, .03).pop(); g.c('#9fe3ff', { glow: 1 }); g.push().t(0, .35, -.09).rx(.22).box(.45, .28, .08, .01).pop(); g.c('#ffe27a'); for (let i = 0; i < 6; i++) g.at(-.12 + (i % 3) * .12, .345, .02 + (i > 2 ? .1 : 0), () => g.box(.07, .03, .06)); });
  M('pinpad', g => { g.c('#4b5360'); g.push().t(0, .02, 0).rx(-.25).box(.2, .07, .3, .02).pop(); g.c('#b9f28d', { glow: .8 }); g.push().t(0, .085, -.05).rx(-.25).box(.14, .02, .09).pop(); });
  M('pallet', g => { g.c(P.wood); for (let i = 0; i < 4; i++) g.at(-.51 + i * .34, .1, 0, () => g.box(.28, .07, 1.1, .01)); g.c(P.wood2); for (const z of [-.42, 0, .42]) g.at(0, 0, z, () => g.box(1.34, .1, .14)); });
  M('wall1', g => { g.c('#ffffff', T).box(1, 2.5, .3); g.c('#ffffff'); }, { noLine: true });
  M('wall_cap', g => { g.c('#ffffff', T).box(1, .22, .36); }, { noLine: true });
  M('wallz', g => { g.c('#ffffff', T).box(.3, 2.5, 1); }, { noLine: true }); M('wallz_cap', g => { g.c('#ffffff', T).box(.36, .22, 1); }, { noLine: true });
  M('curb', g => { g.c('#ffffff', T).box(1, .3, .3, .03); });
  M('door', g => {                           // 3.2 wide entrance with striped awning
    g.c('#fff'); for (const s of [-1, 1]) g.at(s * 1.68, 0, 0, () => g.box(.26, 2.75, .44, .05)); g.at(0, 2.6, 0, () => g.box(3.64, .3, .44, .05));
    for (let i = 0; i < 8; i++) { g.c(i % 2 ? '#fff' : P.red); g.push().t(-1.58 + i * .451, 2.55, -.5).rx(-.5).box(.45, .08, 1.05, .02).pop(); }
  });
  M('shopsign', g => { g.c('#ffffff', T).box(4.2, 1.25, .2, .08); g.c('#fff6e4'); g.at(0, .12, .05, () => g.box(3.9, 1.01, .2, .07)); });
  M('plantpot', g => { g.c('#ff8a5c').lathe([[.2, 0], [.3, .42], [.34, .42], [.34, .52], [.27, .52], [.26, .47], [0, .47]], 9); for (let i = 0; i < 9; i++) { g.c(i % 2 ? P.leaf : P.leaf2, { wind: .8 }); g.push().t(0, .46, 0).ry(i * 2.4).rx(-1.1 + (i % 3) * .3).leaf(.85, .28, .5, .04).pop(); } });
  M('fridge', g => { g.c(P.blue).box(1.7, 2.3, .85, .06); g.c('#d6eefc'); g.at(0, .5, .4, () => g.box(1.46, 1.55, .08, .02)); g.c('#3f7fd0'); g.at(0, .12, .42, () => g.box(1.4, .26, .05)); g.c('#7fbf9b'); for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) g.at(-.58 + i * .232, .62 + r * .7, .47, () => { g.cyl(.07, .07, .3, 6); g.at(0, .3, 0, () => g.cyl(.06, .025, .12, 6)); }); g.c('#fff'); g.at(0, .5, .46, () => g.box(.06, 1.55, .08)); g.at(0, 1.24, .46, () => g.box(1.46, .05, .08)); });
  M('bench', g => { g.c(P.wood); for (const z of [-.16, .02, .2]) g.at(0, .42, z, () => g.box(1.7, .07, .15, .02)); for (const y of [.62, .82]) g.at(0, y, -.3, () => g.box(1.7, .14, .07, .02)); g.c(P.steel2); for (const s of [-1, 1]) { g.at(s * .68, 0, 0, () => g.box(.1, .42, .5, .02)); g.at(s * .68, .4, -.3, () => g.box(.1, .55, .08, .02)); } });
  M('lamp', g => { g.c('#5a6472').cyl(.16, .13, .18, 8); g.cyl(.06, .05, 3.2, 7); g.at(0, 3.15, 0, () => g.cyl(.08, .22, .14, 8)); g.c('#fff3b8', { glow: 1 }); g.at(0, 3.42, 0, () => g.sphere(.2, 9, 6)); });

  /* goods and trimmings that make the shop feel stocked */
  M('rack', g => {
    g.c('#f7f1e6').box(1.95, .62, .62, .04); g.c(P.wood3); g.at(0, .6, 0, () => g.box(2.05, .09, .72, .03)); g.c(P.wood2); g.at(0, 0, 0, () => g.box(2.0, .1, .66, .02));
    const C = ['#ff6b5a', '#ffcf3f', '#6bc4ff', '#8fd66b', '#ff94c2', '#b48bf2', '#ff9a3c'];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) g.at(-.81 + i * .27, .69, r ? .16 : -.16, () => { g.c(C[(i * 2 + r * 3) % 7], { gloss: .5 }).cyl(.1, .1, .25, 8); g.c('#fff'); g.at(0, .245, 0, () => g.cyl(.085, .08, .05, 8)); });
    for (let i = 0; i < 4; i++) g.at(-.69 + i * .46, .16, .315, () => { g.c(C[i * 2 % 7]).box(.38, .34, .02, .01); g.c('#fff'); g.at(0, .1, .01, () => g.box(.22, .13, .02)); });
  });
  M('barrel', g => {
    g.c(P.wood).lathe([[.25, 0], [.31, .16], [.32, .34], [.28, .58], [.22, .58], [.2, .5], [0, .5]], 11); g.c(P.steel2); for (const [y, q] of [[.13, .312], [.42, .318]]) g.push().t(0, y, 0).lathe([[q, 0], [q, .055]], 11).pop();
    for (let i = 0; i < 6; i++) { g.c(i % 2 ? '#e8a04c' : '#f4bd6e'); g.push().t(Math.sin(i * 1.05) * .12, .42, Math.cos(i * 1.05) * .12).ry(i * 1.05).rx(Math.PI + .24).t(0, -.04, 0).limb(.055, .06, .46, 6).pop(); }
  });
  M('produce', g => {
    const crate = (y, a, c) => { g.push().t(0, y, 0).ry(a); g.c(P.wood3).box(.88, .32, .64, .03); g.c(P.wood2); for (const s of [-1, 1]) g.at(0, .12, s * .325, () => g.box(.9, .07, .02)); g.c(c, { gloss: 1 }); for (let i = 0; i < 8; i++) g.at((i % 4 - 1.5) * .2, .33 + (i % 3) * .02, i > 3 ? .14 : -.14, () => g.sphere(.115, 7, 5)); g.pop(); };
    g.push().t(-.5, 0, 0); crate(0, 0, '#8fdc4a'); g.pop(); g.push().t(.5, 0, .02); crate(0, .08, '#ff9a3c'); g.pop();
  });
  M('sack', g => { g.c('#ead9b8').lathe([[.2, 0], [.3, .06], [.31, .26], [.2, .44], [.1, .47], [.14, .56], [0, .54]], 9); g.c('#c98a52').push().t(0, .455, 0).lathe([[.112, 0], [.112, .04]], 9).pop(); g.c(P.leaf); g.push().t(0, .22, .305).rx(.1).extrude([[0, -.1], [.1, 0], [0, .13], [-.1, 0]], .02).pop(); });
  M('jar', g => { const C = ['#ff6b8a', '#ffcf3f', '#6bc4ff', '#8fd66b', '#ff9a3c']; for (let i = 0; i < 9; i++) { g.c(C[i % 5], { gloss: 1 }); g.at(Math.sin(i * 2.1) * .085, .06 + i * .024, Math.cos(i * 2.1) * .085, () => g.sphere(.062, 6, 4)); } g.c('#dff4ff').push().lathe([[.15, 0], [.165, .04], [.165, .07]], 10).pop(); g.c('#ff5a4a'); g.at(0, .3, 0, () => g.cyl(.12, .1, .07, 9)); });
  M('flag', g => g.c('#ffffff', T).extrude([[-.17, 0], [0, -.36], [.17, 0]], .025), { noShadow: true });

  /* ---------- kitchen ---------- */
  const label = (g, r, y0, y1, dot) => { g.c('#fff8ea').lathe([[r, y0], [r, y1]], 11); g.c(dot, { gloss: 1 }); g.at(0, (y0 + y1) / 2, r - .012, () => g.s(1, 1, .5).sphere((y1 - y0) * .36, 7, 5)); };
  M('jar_tomato', g => { g.c('#ef4638', { gloss: 1 }).lathe([[.12, 0], [.145, .03], [.145, .21], [.07, .33], [.055, .35]], 11); g.c('#ffffff').push().t(0, .34, 0).lathe([[.07, 0], [.06, .07], [.022, .12], [.015, .12]], 9).pop(); label(g, .151, .07, .19, CROPS.tomato.c); });
  M('jar_strawberry', g => { g.c('#ff5d84', { gloss: 1 }).lathe([[.13, 0], [.155, .03], [.155, .2], [.13, .24]], 11); g.c('#ffffff').push().t(0, .215, 0).lathe([[.185, 0], [.15, .06], [.14, .09], [0, .1]], 11).pop(); g.c('#ff94c2'); for (let i = 0; i < 6; i++) g.at(Math.sin(i * TAU / 6) * .1, .305, Math.cos(i * TAU / 6) * .1, () => g.sphere(.022, 5, 3)); label(g, .161, .05, .17, CROPS.strawberry.c); });
  M('jar_pepper', g => { g.c('#ffc21f', { gloss: 1 }).lathe([[.12, 0], [.14, .03], [.125, .14], [.14, .27], [.06, .33]], 11); g.c('#ff7a2e').push().t(0, .325, 0).lathe([[.075, 0], [.05, .06], [.014, .14], [.01, .14]], 9).pop(); label(g, .143, .07, .18, '#ff7a2e'); });
  M('jar_eggplant', g => { g.c('#8a4cc4', { gloss: 1 }).lathe([[.13, 0], [.16, .04], [.16, .2], [.125, .24]], 11); g.c('#ffcf3f', { gloss: 1 }).push().t(0, .235, 0).lathe([[.145, 0], [.145, .06], [.12, .08], [0, .08]], 11).pop(); label(g, .166, .06, .17, CROPS.eggplant.c); });
  M('jar_pineapple', g => { g.c('#ffb52e', { gloss: 1 }).lathe([[.12, 0], [.14, .03], [.14, .23], [.06, .33], [.06, .37]], 11); g.c('#57bd43').push().t(0, .36, 0).lathe([[.08, 0], [.08, .07], [0, .08]], 9).pop(); label(g, .146, .07, .19, CROPS.pineapple.c); });
  M('jar_pumpkin', g => { g.c('#ff9a3c', { gloss: 1 }).lathe([[.13, 0], [.165, .04], [.17, .16], [.14, .22]], 12); g.c('#6fbf4a').push().t(0, .21, 0).lathe([[.155, 0], [.15, .05], [.1, .09], [0, .1]], 11).pop(); g.c('#4f8f38'); g.at(0, .3, 0, () => g.cyl(.03, .02, .06, 6)); label(g, .172, .05, .16, CROPS.pumpkin.c); });
  M('jar_corn', g => {                       // a bucket of popcorn
    for (let i = 0; i < 8; i++) { g.c(i % 2 ? '#ffffff' : '#ef4638'); g.push().ry(i * TAU / 8).t(0, 0, .118).rx(.1).box(.112, .29, .03, .005).pop(); } g.c('#f7e3c0').cyl(.115, .14, .27, 8);
    g.c('#fff3c4'); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i < 6 ? .1 : .035; g.at(Math.sin(a) * r, .3 + (i > 5 ? .07 : 0) + (i % 3) * .012, Math.cos(a) * r, () => g.sphere(.058, 6, 4)); } g.c('#ffd95e'); for (let i = 0; i < 4; i++) g.at(Math.sin(i * 1.7) * .09, .35 + (i % 2) * .05, Math.cos(i * 1.7) * .09, () => g.sphere(.03, 5, 3));
  });
  M('jar_mushroom', g => { g.c('#e9d2ae', { gloss: 1 }).lathe([[.13, 0], [.16, .04], [.16, .2], [.125, .24]], 11); g.c('#e8493c').push().t(0, .23, 0).lathe([[.15, 0], [.15, .06], [.12, .09], [0, .09]], 11).pop(); g.c('#fff1da'); for (let i = 0; i < 4; i++) g.at(Math.sin(i * 1.6) * .08, .32, Math.cos(i * 1.6) * .08, () => g.s(1, .5, 1).sphere(.028, 5, 3)); label(g, .166, .06, .17, CROPS.mushroom.c); });
  M('jar_watermelon', g => { g.c('#ff5a68', { gloss: 1 }).lathe([[.11, 0], [.135, .03], [.14, .26], [.125, .33]], 11); g.c('#2fa35a').push().t(0, .32, 0).lathe([[.145, 0], [.14, .05], [0, .06]], 10).pop(); g.c('#ffffff'); g.rod([.03, .36, 0], [.07, .52, .02], .02, 5); label(g, .144, .09, .21, CROPS.watermelon.c); });
  M('press', g => {                          // hopper on the left, boiler in the middle, tray on the right
    g.c('#f4fbf8').box(2.7, .56, 1.12, .05); g.c('#d9efe8').box(2.74, .1, 1.16, .02); g.c(P.steel); g.at(0, .55, 0, () => g.box(2.82, .1, 1.24, .04));
    g.c(P.steel2); g.at(-.85, .64, 0, () => g.box(.42, .3, .42, .04)); g.c('#ffd35c').push().t(-.85, .86, 0).lathe([[.14, 0], [.2, .1], [.52, .5], [.56, .58], [.49, .58], [.2, .2], [0, .2]], 12).pop(); g.c('#b9772a').push().t(-.85, .86, 0).lathe([[.475, .572], [.19, .215], [0, .215]], 12).pop();
    g.c(P.steel2); g.rod([-.75, .82, 0], [-.2, .82, 0], .1, 7); g.rod([.25, 1.2, 0], [.72, 1.2, 0], .07, 7); g.rod([.72, 1.24, 0], [.72, .98, 0], .085, 7); g.rod([.02, 1.4, 0], [.02, 1.95, 0], .07, 7); g.at(.02, 1.93, 0, () => g.cyl(.12, .08, .08, 8));
    g.c(P.wood3); g.at(.98, .64, 0, () => g.box(.84, .07, 1.12, .02)); g.c(P.wood2); for (const s of [-1, 1]) g.at(.98, .64, s * .56, () => g.box(.88, .14, .06, .02)); g.at(1.4, .64, 0, () => g.box(.06, .14, 1.16, .02));
    g.c('#4b5360'); g.at(.86, .16, .56, () => g.box(.7, .28, .05, .02)); g.c(P.red, { gloss: 1 }); g.at(.68, .3, .6, () => g.sphere(.06, 7, 4)); g.c('#9ff27a', { glow: .7 }); g.at(.86, .3, .6, () => g.sphere(.045, 7, 4)); g.c(P.yellow, { gloss: 1 }); g.at(1.03, .3, .6, () => g.sphere(.045, 7, 4));
  });
  M('press_pot', g => {
    g.c('#ffffff', { tint: 1, gloss: 1 }).lathe([[.36, 0], [.46, .07], [.47, .46], [.4, .68], [.2, .78], [0, .8]], 13); g.c(P.steel); for (const y of [.09, .47]) g.push().t(0, y, 0).lathe([[.48, 0], [.48, .07]], 13).pop();
    g.c('#fff8ea').push().t(0, .31, .435).rx(Math.PI / 2 - .04).cyl(.15, .15, .06, 11).pop(); g.c('#ff5a4a').push().t(0, .31, .5).rz(-.7).box(.03, .11, .015).pop();
  });
  M('gear', g => { g.c('#ffcf3f').push().rx(Math.PI / 2).cyl(.17, .17, .07, 10).pop(); for (let i = 0; i < 8; i++) g.push().rz(i * TAU / 8).t(0, .14, .035).box(.085, .09, .07, .01).pop(); g.c('#c98a1f').push().rx(Math.PI / 2).cyl(.06, .06, .09, 7).pop(); });
  M('cog', g => { g.c('#a9b9c8', { gloss: .5 }).push().rx(Math.PI / 2).cyl(.27, .27, .15, 20).pop(); for (let i = 0; i < 8; i++) g.push().rz(i * TAU / 8).t(0, .22, .075).box(.135, .16, .15, .03).pop(); g.c('#dfe8f0', { gloss: .5 }).push().rx(Math.PI / 2).cyl(.2, .2, .19, 20).pop(); g.c('#4d5a68').push().rx(Math.PI / 2).cyl(.1, .1, .21, 14).pop(); });
  M('trolley', g => {                        // shopping trolley, pushed in front of a customer
    const G = '#4fb53c'; g.c(G); g.at(0, .36, 0, () => g.box(.46, .05, .7, .01)); for (const s of [-1, 1]) { g.at(s * .27, .7, 0, () => g.box(.06, .06, .82, .015)); g.at(0, .7, s * .39, () => g.box(.56, .06, .06, .015)); g.at(s * .25, .52, 0, () => g.box(.03, .035, .76)); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.at(s * .25, .38, -.32 + i * .213, () => g.box(.03, .34, .03)); for (const s of [-1, 1]) for (const x of [-.09, .09]) g.at(x, .38, s * .36, () => g.box(.03, .34, .03));
    g.c(P.steel2); for (const s of [-1, 1]) { g.rod([s * .2, .37, -.3], [s * .22, .1, -.34], .025, 5); g.rod([s * .2, .37, .3], [s * .22, .1, .3], .025, 5); g.rod([s * .26, .73, -.36], [s * .26, .9, -.5], .028, 5); }
    g.c(P.red); g.at(0, .87, -.51, () => g.box(.6, .075, .075, .025)); g.c('#3b3a45'); for (const s of [-1, 1]) for (const q of [-.34, .3]) g.push().t(s * .22, .075, q).rz(Math.PI / 2).t(0, -.03, 0).cyl(.075, .075, .06, 8).pop();
  });
  M('jarstand', g => {
    for (let r = 0; r < 3; r++) { g.c(P.wood); g.at(0, 0, .42 - r * .4, () => g.box(2.0, .29 + r * .28, .4, .02)); g.c(P.wood3); g.at(0, .28 + r * .28, .42 - r * .4, () => g.box(2.04, .06, .42, .015)); }
    g.c(P.wood2); for (const s of [-1, 1]) g.push().t(s * 1.03, 0, 0).ry(-Math.PI / 2).extrude([[-.66, 0], [.66, 0], [.66, .42], [-.66, 1.25]].map(p => [-p[0], p[1]]).reverse(), .08).pop(); g.at(0, 0, -.63, () => g.box(2.1, 1.3, .08, .02));
    g.c(P.wood3); g.push().t(0, 1.2, -.62).box(1.05, .8, .09, .06).pop(); g.c('#fff4dc'); g.push().t(0, 1.27, -.59).box(.9, .66, .07, .05).pop();
  });

  /* ---------- pie case by the wall, guest table ---------- */
  M('case', g => {
    g.c('#4b4550'); for (const s of [-1, 1]) for (const q of [-1, 1]) g.at(s * 1.24, 0, q * .36, () => g.box(.07, 1.62, .07, .01)); for (const y of [.62, 1.56]) { for (const q of [-1, 1]) g.at(0, y, q * .36, () => g.box(2.5, .06, .06)); for (const s of [-1, 1]) g.at(s * 1.24, y, 0, () => g.box(.06, .06, .72)); }
    g.c(P.wood); g.at(0, .62, 0, () => g.box(2.44, .1, .7, .01)); g.c(P.wood3); g.push().t(0, 1.5, .33).rx(-.12).box(.95, .72, .08, .06).pop();
  });
  M('caseg', g => { g.c('#d6f3fb', { glow: 1 }); g.at(0, .72, .36, () => g.box(2.44, .84, .02)); for (const s of [-1, 1]) g.at(s * 1.23, .72, 0, () => g.box(.02, .84, .68)); g.at(0, 1.56, 0, () => g.box(2.44, .02, .7)); }, { glass: .3, noLine: true, noShadow: true });
  M('pie', g => { g.c('#6a5a55').cyl(.44, .46, .05, 14); g.c('#eab25c').push().t(0, .04, 0).lathe([[.36, 0], [.43, .08], [.39, .14], [.33, .1]], 14).pop(); g.c('#ffffff', { tint: 1, gloss: .5 }).push().t(0, .05, 0).cyl(.35, .35, .07, 14).pop(); g.c('#f6cd84'); for (let i = 0; i < 3; i++) g.push().ry(i * Math.PI / 3 + .2).t(0, .115, 0).box(.7, .035, .07, .01).pop(); });
  M('cafetable', g => { g.c('#a34f27'); for (let i = 0; i < 4; i++) g.push().ry(i * TAU / 4 + .78).t(0, 0, .42).rx(-.12).box(.1, .74, .1, .02).pop(); g.c('#d8703c').push().t(0, .7, 0).lathe([[0, 0], [.78, 0], [.84, .04], [.84, .1], [.78, .13], [0, .13]], 18).pop(); g.c('#e8895a'); g.at(0, .83, 0, () => g.cyl(.62, .62, .012, 18)); });
  M('stool', g => { g.c('#a34f27'); for (let i = 0; i < 3; i++) g.push().ry(i * TAU / 3).t(0, 0, .17).rx(-.16).box(.07, .4, .07, .01).pop(); g.c('#ffcf3f').push().t(0, .36, 0).lathe([[0, 0], [.26, 0], [.29, .04], [.26, .1], [0, .11]], 13).pop(); });
  M('plate', g => { g.c('#ffffff').lathe([[0, 0], [.13, 0], [.22, .035], [.2, .045], [.12, .02], [0, .02]], 13); });
  M('rug', g => { const p = []; for (let i = 0; i < 28; i++) p.push([Math.cos(i / 28 * TAU), Math.sin(i / 28 * TAU)]); g.c('#ffffff', { tint: 1, glow: 1 }).flat(p); }, { ground: 5 });
  M('rug2', g => { const p = []; for (let i = 0; i < 28; i++) p.push([Math.cos(i / 28 * TAU), Math.sin(i / 28 * TAU)]); g.c('#ffffff', { tint: 1, glow: 1 }).flat(p); }, { ground: 6 });

  /* ---------- the van to the next town ---------- */
  M('luggage', g => { g.c('#4b5360'); for (const s of [-1, 1]) g.at(s * .8, 2.05, -.35, () => g.box(.06, .16, 2.9, .01)); for (let i = 0; i < 4; i++) g.at(0, 2.12, -1.55 + i * .8, () => g.box(1.66, .05, .08)); g.c('#c98a52'); g.at(-.35, 2.18, -1.0, () => g.box(.8, .42, .95, .06)); g.c('#ffcf3f'); g.at(.45, 2.18, -1.05, () => g.box(.6, .34, .8, .06)); g.c('#ff6f7d'); g.at(-.3, 2.18, .15, () => g.box(.9, .3, .7, .06)); g.c('#6fd34f'); g.at(.46, 2.18, 0, () => g.cyl(.24, .24, .42, 9)); g.c('#a86c3c'); g.at(-.35, 2.18, -1.0, () => g.box(.12, .435, .97, .01)); g.at(-.3, 2.18, .15, () => g.box(.1, .315, .72, .01)); });

  /* ---------- puppy ---------- */
  M('dog_body', g => { g.c('#f2a14e').push().t(0, .33, -.02).s(.82, .8, 1.32).sphere(.255, 10, 7).pop(); g.c('#fff6e8').push().t(0, .31, .17).s(.78, .82, .8).sphere(.215, 9, 6).pop(); g.c(P.red).push().t(0, .4, .25).rx(1.05).lathe([[.15, -.035], [.165, 0], [.15, .035]], 10).pop(); g.c('#ffcf3f', { gloss: 1 }); g.at(0, .28, .38, () => g.sphere(.04, 6, 4)); });
  M('dog_head', g => {
    g.c('#f2a14e').s(1, .92, .95).sphere(.215, 10, 7); g.s(1, 1 / .92, 1 / .95); g.c('#fff6e8'); g.push().t(0, -.055, .15).s(.95, .72, 1).sphere(.12, 8, 6).pop(); g.push().t(0, .07, .165).rx(-.35).box(.07, .16, .06, .02).pop();
    g.c('#231a20'); g.at(0, -.01, .262, () => g.s(1.2, .85, .8).sphere(.036, 6, 5)); for (const s of [-1, 1]) g.at(s * .095, .045, .178, () => g.s(.8, 1.25, .6).sphere(.03, 6, 5));
    for (const s of [-1, 1]) { g.c('#d9822f'); g.push().t(s * .13, .13, -.02).rz(-s * .32).cyl(.085, .015, .22, 5).pop(); } g.c('#ff7d8e'); g.push().t(0, -.135, .2).rx(.5).box(.06, .025, .09, .01).pop();
  });
  M('dog_leg', g => { g.c('#f2a14e').limb(.062, .055, .13, 6); g.c('#fff6e8'); g.push().t(0, -.17, .015).s(1, .7, 1.25).sphere(.062, 7, 4).pop(); });
  M('dog_tail', g => { g.c('#f2a14e').push().rx(Math.PI - .1).limb(.05, .06, .17, 6).pop(); g.c('#fff6e8'); g.at(0, .22, 0, () => g.sphere(.07, 7, 5)); });

  /* ---------- sorting centre ---------- */
  M('table', g => { g.c('#ffd35c'); for (const s of [-1, 1]) for (const q of [-1, 1]) g.at(s * .92, 0, q * .42, () => g.box(.13, .74, .13, .02)); g.c('#fff'); g.at(0, .72, 0, () => g.box(2.1, .12, 1.12, .04)); g.c('#cbd5dc'); g.at(0, .835, 0, () => g.box(1.1, .02, .8, .005)); g.c(P.steel2); g.at(.82, .84, -.25, () => g.box(.22, .1, .3, .02)); g.c('#ff7a5c'); g.push().t(.75, 1.02, -.25).rz(-Math.PI / 2).cyl(.13, .13, .14, 10).pop(); });
  M('bin', g => { g.c('#5fa8f5'); for (const s of [-1, 1]) { g.at(s * 1.28, 0, 0, () => g.box(.12, .85, 2.0, .03)); g.at(0, 0, s * .95, () => g.box(2.6, .85, .12, .03)); } g.c('#4287d6').box(2.5, .2, 1.85); g.c('#fff'); for (const s of [-1, 1]) { g.at(s * 1.28, .82, 0, () => g.box(.18, .09, 2.1, .03)); g.at(0, .82, s * .95, () => g.box(2.7, .09, .18, .03)); } });
  M('belt', g => { g.c('#ffd35c'); for (const s of [-1, 1]) g.at(0, .5, s * .42, () => g.box(1, .2, .1, .02)); g.c('#4b4f5c'); g.at(0, .5, 0, () => g.box(1, .12, .74)); g.c('#8d97a3'); for (const s of [-1, 1]) g.at(0, 0, s * .36, () => g.box(.1, .5, .1)); }, { noLine: false });
  M('hbeam', g => { g.c('#ffb52e'); g.at(0, 2.86, 0, () => g.box(1, .16, .2)); g.c('#e8932a'); g.at(0, 2.8, 0, () => g.box(1, .06, .1)); });
  M('hpost', g => { g.c('#7d8794').cyl(.17, .15, .14, 8); g.c('#ffb52e').cyl(.09, .085, 2.86, 8); g.c('#7d8794'); g.at(0, 2.72, 0, () => g.box(.26, .34, .3, .04)); });
  M('hook', g => { g.c('#5a6472'); for (const s of [-1, 1]) g.push().t(s * .17, 2.98, -.14).rx(Math.PI / 2).cyl(.09, .09, .28, 9).pop(); g.c('#8d97a3'); g.at(0, 2.66, 0, () => g.box(.5, .12, .3, .03)); g.at(0, 2.46, 0, () => g.box(.07, .24, .07)); for (const s of [-1, 1]) g.rod([0, 2.48, 0], [s * .34, 2.4, 0], .035, 5); });
  M('beltmark', g => { g.c('#6d7383'); g.at(0, .621, 0, () => g.box(.12, .012, .7)); }, { noShadow: true, noLine: true });
  M('truck', g => {                          // faces +z, open bed at the back
    g.c('#4a4652'); g.at(0, .42, 0, () => g.box(1.5, .2, 5.6, .04));
    g.c(P.wood3); g.at(0, .62, -1.05, () => g.box(2.1, .1, 3.5, .02));
    g.c('#ffffff', T); for (const s of [-1, 1]) g.at(s * 1.05, .66, -1.05, () => g.box(.1, .5, 3.5, .03)); g.at(0, .66, .68, () => g.box(2.1, .95, .12, .03)); g.at(0, .66, -2.8, () => g.box(2.1, .3, .1, .03));
    g.at(0, .55, 1.85, () => { g.box(2.1, .95, 1.9, .14); }); g.push().t(0, 1.42, 1.62).box(1.95, .8, 1.35, .16).pop();
    g.c('#bfeaff', { gloss: .6 }); g.push().t(0, 1.5, 2.24).rx(-.12).box(1.62, .58, .12, .04).pop(); for (const s of [-1, 1]) g.at(s * .95, 1.52, 1.62, () => g.box(.1, .5, .9, .04));
    g.c('#fff'); g.at(0, .5, 2.8, () => g.box(2.2, .24, .16, .05)); g.c('#ffe27a', { glow: .6 }); for (const s of [-1, 1]) g.at(s * .75, .95, 2.8, () => g.push().rx(Math.PI / 2).cyl(.15, .15, .06, 9).pop()); g.c('#4a4652'); g.at(0, .86, 2.79, () => g.box(.9, .24, .06, .02));
  });
  M('bigwheel', g => { g.c('#36343f').push().rz(Math.PI / 2).t(0, -.16, 0).cyl(.44, .44, .32, 14).pop(); g.c('#e8ebee').push().rz(Math.PI / 2).t(0, -.18, 0).cyl(.2, .2, .36, 7, false).pop(); });
  M('car', g => { g.c('#ffffff', T); g.at(0, .32, 0, () => g.box(1.75, .62, 3.7, .16)); g.push().t(0, .86, -.15).box(1.5, .62, 2.0, .2).pop(); g.c('#bfeaff', { gloss: .6 }); g.push().t(0, .95, .82).rx(-.35).box(1.25, .42, .08, .03).pop(); for (const s of [-1, 1]) g.at(s * .73, .96, -.15, () => g.box(.08, .36, 1.45, .03)); g.at(0, .95, -1.14, () => g.box(1.2, .36, .06, .03)); g.c('#ffe27a', { glow: .6 }); for (const s of [-1, 1]) g.at(s * .6, .6, 1.84, () => g.box(.3, .18, .06, .03)); g.c('#fff'); g.at(0, .34, 1.85, () => g.box(1.6, .16, .1, .03)); });
  M('van', g => { g.c('#ffffff', T); g.at(0, .36, 0, () => g.box(1.95, .95, 4.4, .2)); g.push().t(0, 1.2, -.35).box(1.85, .85, 3.5, .24).pop(); g.c('#bfeaff', { gloss: .6 }); g.push().t(0, 1.32, 1.42).rx(-.3).box(1.55, .55, .08, .03).pop(); for (const s of [-1, 1]) { g.at(s * .92, 1.32, .7, () => g.box(.08, .5, .95, .03)); g.at(s * .92, 1.32, -.8, () => g.box(.08, .5, 1.5, .03)); } g.c('#ffe27a', { glow: .6 }); for (const s of [-1, 1]) g.at(s * .7, .74, 2.2, () => g.box(.32, .2, .06, .03)); g.c('#fff'); g.at(0, .36, 2.18, () => g.box(1.85, .18, .14, .04)); });
  M('bus', g => { g.c('#ffc933'); g.at(0, .42, 0, () => g.box(2.3, 2.1, 7.4, .2)); g.c('#ff8f2e'); g.at(0, .8, 0, () => g.box(2.36, .16, 7.42, .02)); g.c('#bfeaff', { gloss: .6 }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) g.at(s * 1.14, 1.35, -2.7 + i * 1.25, () => g.box(.08, .75, 1.0, .03)); g.at(0, 1.25, 3.68, () => g.box(1.9, .95, .08, .03)); g.c('#fff'); g.at(0, .42, 3.68, () => g.box(2.2, .22, .14, .04)); g.at(0, 2.5, 0, () => g.box(1.4, .14, 3.4, .05)); });
  M('cone', g => { g.c('#ff7a2e').box(.46, .06, .46, .02); g.cyl(.17, .05, .6, 8); g.c('#fff'); g.at(0, .24, 0, () => g.cyl(.137, .105, .15, 8)); });
  M('board', g => { g.c(P.wood2); for (const s of [-1, 1]) g.at(s * .95, 0, 0, () => g.box(.12, 2.1, .12, .02)); g.c(P.wood); g.at(0, .7, 0, () => g.box(2.2, 1.4, .1, .04)); g.c('#fff'); g.push().t(-.55, .95, .07).rz(.05).box(.72, .85, .03).pop(); g.push().t(.4, 1.15, .07).rz(-.06).box(.72, .7, .03).pop(); g.c(P.red); g.at(-.55, 1.72, .1, () => g.sphere(.06, 6, 4)); g.c(P.blue); g.at(.4, 1.78, .1, () => g.sphere(.06, 6, 4)); g.c('#c9c3b8'); for (let i = 0; i < 3; i++) { g.at(-.55, 1.15 + i * .15, .095, () => g.box(.48, .05, .01)); g.at(.4, 1.3 + i * .14, .095, () => g.box(.48, .05, .01)); } });
  M('desk', g => { g.c(P.wood); g.box(1.8, .72, .8, .04); g.c(P.wood3); g.at(0, .7, 0, () => g.box(2.0, .1, .95, .03)); g.c('#4b5360'); g.push().t(-.25, .8, -.1).box(.7, .48, .06, .02).pop(); g.c('#9fe3ff', { glow: 1 }); g.at(-.25, .85, -.065, () => g.box(.6, .37, .02)); g.c('#fff'); g.at(.5, .8, .1, () => g.box(.4, .05, .5)); g.c(P.red); g.at(.7, .8, -.25, () => g.cyl(.08, .08, .17, 8)); });

  /* ---------- outdoors ---------- */
  const leafBall = (g, x, y, z, r, c) => { g.c(c, { wind: .25 }); g.at(x, y, z, () => g.s(1, .9, 1).sphere(r, 8, 6)); };
  M('tree1', g => { g.c('#9a6a45').cyl(.22, .15, 1.3, 7); leafBall(g, 0, 2.1, 0, 1.05, '#5cc242'); leafBall(g, .55, 1.75, .35, .66, '#6fd34f'); leafBall(g, -.5, 1.8, .3, .6, '#51b43a'); leafBall(g, .05, 2.85, .1, .66, '#7bdc58'); });
  M('tree2', g => { g.c('#9a6a45').cyl(.18, .14, .7, 7); g.c('#3fa653', { wind: .2 }); for (let i = 0; i < 3; i++) g.at(0, .55 + i * .75, 0, () => g.cyl(1.05 - i * .27, .04, 1.25, 8)); });
  for (const [n, a, b, c, d] of [['a', '#f59331', '#ffb347', '#e87a26', '#ffc95c'], ['r', '#e8583a', '#ff7a4a', '#d4442c', '#ff9a55'], ['w', '#eef6fd', '#ffffff', '#dfeefa', '#ffffff']]) M('tree1_' + n, g => { g.c('#9a6a45').cyl(.22, .15, 1.3, 7); leafBall(g, 0, 2.1, 0, 1.05, a); leafBall(g, .55, 1.75, .35, .66, b); leafBall(g, -.5, 1.8, .3, .6, c); leafBall(g, .05, 2.85, .1, .66, d); });
  M('tree2_w', g => { g.c('#9a6a45').cyl(.18, .14, .7, 7); for (let i = 0; i < 3; i++) { const r = 1.05 - i * .27, y = .55 + i * .75; g.c('#3f9e6a', { wind: .15 }); g.at(0, y, 0, () => g.cyl(r, .04, 1.25, 8)); g.c('#ffffff', { wind: .15 }); g.at(0, y + .5, 0, () => g.cyl(r * .66, .03, .8, 8)); } });
  for (const [n, a, b, c] of [['a', '#ef8a35', '#ffb04a', '#dc6a2c'], ['w', '#eef6fd', '#ffffff', '#dfeefa']]) M('bush_' + n, g => { leafBall(g, 0, .35, 0, .52, a); leafBall(g, .42, .27, .12, .36, b); leafBall(g, -.4, .28, .1, .38, c); });
  M('tuft_a', g => { g.c('#d9a441', { wind: 1 }); for (let i = 0; i < 4; i++) g.push().ry(i * 1.7).rx(-.95).leaf(.34, .1, .3, .025).pop(); }, { noShadow: true, noLine: true });
  M('tuft_w', g => { g.c('#ffffff'); g.push().s(1.3, .5, 1).sphere(.2, 7, 4).pop(); g.push().t(.22, 0, .06).s(1, .45, 1).sphere(.13, 6, 4).pop(); }, { noLine: true });
  M('leafpile', g => { g.c('#e07a2c').push().s(1.3, .45, 1).sphere(.42, 8, 5).pop(); for (let i = 0; i < 14; i++) { g.c(['#ffb347', '#e8583a', '#ffcf5c'][i % 3]); const a = i * 2.4, r = .12 + (i % 5) * .1; g.push().t(Math.sin(a) * r * 1.2, .2 - r * .16, Math.cos(a) * r).ry(a).rx(-.3).leaf(.2, .13, .3, .025).pop(); } });
  M('snowman', g => { g.c('#ffffff'); g.at(0, .27, 0, () => g.sphere(.36, 10, 7)); g.at(0, .74, 0, () => g.sphere(.26, 9, 6)); g.at(0, 1.1, 0, () => g.sphere(.19, 9, 6)); g.c('#ff8a2b').push().t(0, 1.1, .17).rx(Math.PI / 2).cyl(.045, .005, .22, 6).pop(); g.c('#2b2530'); for (const s of [-1, 1]) g.at(s * .07, 1.16, .165, () => g.sphere(.026, 5, 4)); for (const y of [.66, .8]) g.at(0, y, .25, () => g.sphere(.03, 5, 4)); g.c('#ef4638').push().t(0, .92, 0).lathe([[.2, 0], [.23, .04], [.19, .09]], 10).pop(); g.c('#4b4550'); g.at(0, 1.24, 0, () => { g.cyl(.24, .24, .035, 11); g.cyl(.15, .14, .24, 10); }); g.c('#a86c3c'); for (const s of [-1, 1]) g.rod([s * .22, .78, 0], [s * .55, 1.0, .04], .02, 5); });
  M('palm', g => {
    for (let i = 0; i < 6; i++) { g.c(i % 2 ? '#c08a55' : '#ad7845'); g.push().t(.035 * i * i, i * .43, 0).rz(-.055 * i).cyl(.185 - .014 * i, .15 - .012 * i, .5, 7).pop(); }
    for (let i = 0; i < 8; i++) { g.c(i % 2 ? '#4fb84a' : '#6fd15a', { wind: .7 }); g.push().t(1.02, 2.66, 0).ry(i * TAU / 8 + .2).rx(-.42 - (i % 2) * .22).leaf(1.45, .44, 1.0, .05).pop(); } g.c('#8a5a34'); for (const [x, z] of [[.95, .16], [1.14, .06], [.95, -.12]]) g.at(x, 2.5, z, () => g.sphere(.13, 7, 5));
  });
  M('umbrella', g => { g.c('#ffffff').push().rz(.12).cyl(.045, .04, 1.9, 6).pop(); g.push().t(-.23, 1.72, 0).rz(.12); g.pop(); for (let i = 0; i < 8; i++) { g.c(i % 2 ? '#ffffff' : '#ff6b5a'); g.push().t(-.23, 2.12, 0).rz(.12).ry(i * TAU / 8).rx(.42).leaf(1.12, .86, .2, .04).pop(); } g.c('#6bc4ff'); g.push().t(.65, 0, .45).ry(.3).box(.75, .04, 1.5, .01).pop(); g.c('#ffffff'); for (const z of [-.35, .1, .5]) g.push().t(.65, 0, .45).ry(.3).t(0, .01, z).box(.76, .04, .14).pop(); });
  M('starfish', g => { g.c('#ff8a6b'); const p = []; for (let i = 0; i < 10; i++) { const a = i * TAU / 10, r = i % 2 ? .1 : .27; p.push([Math.cos(a) * r, Math.sin(a) * r]); } g.push().t(0, .07, 0).rx(-Math.PI / 2).extrude(p, .07).pop(); g.c('#ffd0b8'); for (let i = 0; i < 5; i++) g.at(Math.cos(i * TAU / 5) * .13, .08, -Math.sin(i * TAU / 5) * .13, () => g.sphere(.025, 5, 3)); });
  M('beachball', g => { const C = ['#ff5a4a', '#ffffff', '#ffcf3f', '#ffffff', '#5b9df0', '#ffffff']; g.c('#ffffff'); g.at(0, .32, 0, () => g.sphere(.32, 12, 8)); for (let i = 0; i < 6; i += 2) { g.c(C[i]); for (let k = 1; k < 6; k++) { const v = k / 6 * Math.PI, r = Math.sin(v) * .322; g.push().t(0, .32 - Math.cos(v) * .322, 0).ry(i * TAU / 6).t(0, 0, r).rx(v - Math.PI / 2).t(0, -.085, -.01).box(.05 + r * .8, .17, .02).pop(); } } });
  M('swimring', g => { const p = []; for (let i = 0; i <= 8; i++) { const a = -i / 8 * TAU; p.push([.42 + Math.cos(a) * .15, .1 + Math.sin(a) * -.13]); } g.c('#ff5a62', { gloss: .6 }).lathe(p, 16, true, null, j => j % 4 < 2); g.c('#ffffff', { gloss: .6 }).lathe(p, 16, true, null, j => j % 4 > 1); });
  M('leaf1', g => { g.c('#ffffff', { tint: 1, glow: .3 }); g.leaf(.2, .13, .35, .015); }, { noLine: true, noShadow: true });
  M('bush', g => { leafBall(g, 0, .35, 0, .52, '#5cc242'); leafBall(g, .42, .27, .12, .36, '#6fd34f'); leafBall(g, -.4, .28, .1, .38, '#51b43a'); });
  M('flower', g => { g.c('#4fae3c', { wind: 1 }).cyl(.022, .02, .36, 4); g.c('#ffffff', { tint: 1, wind: 1 }); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; g.at(Math.sin(a) * .09, .38, Math.cos(a) * .09, () => g.s(1, .5, 1).sphere(.065, 6, 4)); } g.c('#ffd84a', { wind: 1 }); g.at(0, .4, 0, () => g.sphere(.05, 6, 4)); });
  M('tuft', g => { g.c('#5fc743', { wind: 1 }); for (let i = 0; i < 4; i++) g.push().ry(i * 1.7).rx(-.95).leaf(.34, .1, .3, .025).pop(); }, { noShadow: true, noLine: true });
  M('rock', g => { g.c('#c3c8cc').s(1, .7, .85).lathe([[.34, 0], [.42, .2], [.26, .45], [0, .52]], 7, false); });
  M('fence', g => { g.c('#fff'); for (const y of [.28, .58]) g.at(0, y, 0, () => g.box(2, .11, .06, .02)); for (let i = 0; i < 4; i++) g.at(-.75 + i * .5, 0, .04, () => { g.box(.17, .78, .07, .02); g.at(0, .78, 0, () => g.cyl(.085, .01, .1, 4, false)); }); });
  const house = (g, wall, roof, w = 5, h = 3) => { g.c(wall).box(w, h, 4, .05); g.c(roof); g.push().t(0, h, 0).ry(Math.PI / 2).extrude([[-2.5, 0], [2.5, 0], [0, 2]], w + .7).pop(); g.c('#fff'); for (const s of [-1, 1]) g.at(s * w * .3, 1.15, 2, () => g.box(1.1, 1.15, .1, .03)); g.c('#9fdcf7'); for (const s of [-1, 1]) g.at(s * w * .3, 1.25, 2.02, () => g.box(.9, .95, .1)); g.c(P.wood2); g.at(0, 0, 2, () => g.box(.95, 1.9, .12, .03)); g.c('#ffe27a'); g.at(.3, .9, 2.08, () => g.sphere(.07, 6, 4)); };
  M('house1_w', g => house(g, '#ffe6bf', '#f2f8fe')); M('house2_w', g => house(g, '#d8ecff', '#f2f8fe', 5.6, 3.6)); M('house3_w', g => house(g, '#ffe0ea', '#f2f8fe', 4.6, 3.2));
  M('house1', g => house(g, '#ffe6bf', '#ef6a5a')); M('house2', g => house(g, '#d8ecff', '#5b86d6', 5.6, 3.6)); M('house3', g => house(g, '#ffe0ea', '#8d6ad0', 4.6, 3.2));
  M('butterfly_wing', g => { g.c('#ffffff', T); g.push().rx(-Math.PI / 2).extrude([[0, -.06], [.18, -.2], [.3, -.1], [.24, .04], [.32, .22], [.14, .24], [0, .08]], .02).pop(); }, { noShadow: true });
  M('beebody', g => { g.c('#ffcf3f'); g.push().s(1, .95, 1.35).sphere(.3, 10, 7).pop(); g.c('#3b2c25'); for (const z of [-.16, .06]) g.push().t(0, 0, z).rx(Math.PI / 2).lathe([[.296 - Math.abs(z) * .13, -.035], [.302 - Math.abs(z) * .1, .035]], 10).pop(); for (const s of [-1, 1]) { g.at(s * .11, .08, .36, () => g.sphere(.05, 6, 5)); g.rod([s * .07, .2, .28], [s * .14, .42, .4], .016, 5); g.at(s * .14, .43, .41, () => g.sphere(.04, 6, 4)); } });
  M('beewing', g => { g.c('#eafcff', { glow: .7 }); g.push().t(.2, 0, 0).s(1, .15, .65).sphere(.24, 8, 5).pop(); }, { noShadow: true });
  M('gift', g => { g.c('#ffffff', T).box(.8, .62, .8, .04); g.at(0, .6, 0, () => g.box(.9, .18, .9, .04)); g.c('#ffe27a'); g.at(0, 0, 0, () => g.box(.18, .795, .92, .01)); g.box(.92, .795, .18, .01); for (const s of [-1, 1]) g.push().t(s * .13, .86, 0).rz(-s * .5).s(1.3, .7, .6).sphere(.14, 8, 5).pop(); });
  for (const [n, a, b, m] of [['chest', P.wood, P.wood2, '#ffcf3f'], ['chest_g', '#ffd23f', '#ffb52e', '#ff5f7d']]) M(n, g => { const f = n === 'chest' ? {} : { gloss: 1 }; g.c(a, f).box(1, .5, .7, .04); g.c(b, f); g.push().t(0, .48, 0).rz(Math.PI / 2).t(0, -.5, 0).lathe([[.35, 0], [.35, 1]], 12).pop(); g.c(n === 'chest' ? '#6f4526' : '#d9822b').push().t(0, .455, 0).box(1.02, .05, .735).pop(); g.c(m, { gloss: 1 }); for (const s of [-1, 1]) g.at(s * .36, 0, 0, () => g.box(.12, .84, .74, .02)); g.at(0, .36, .36, () => g.box(.2, .24, .06, .02)); });

  /* ---------- fx + ui solids ---------- */
  M('gem', g => g.c('#4bd8ff', { gloss: 1 }).lathe([[0, 0], [.26, .26], [.17, .42], [0, .42]], 6, false));
  M('heart', g => { const p = []; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, s = Math.sin(a); p.push([-.027 * 16 * s * s * s, .027 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]); } g.c('#ff4f6d', { gloss: .4 }).extrude(p, .18); });
  M('star', g => { const p = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i & 1 ? .2 : .44; p.push([Math.cos(a) * r, Math.sin(a) * r]); } g.c('#ffcf3f', { gloss: .4 }).extrude(p, .16); });
  M('coin', g => { g.c('#ffcf3f', { gloss: 1 }).push().rx(Math.PI / 2).t(0, -.05, 0).cyl(.3, .3, .1, 14).pop(); g.c('#ffe88a').push().rx(Math.PI / 2).t(0, -.065, 0).cyl(.2, .2, .13, 14).pop(); });
  M('arrow', g => g.c('#ffd52e', { glow: .35 }).push().rx(0).extrude([[0, 0], [.5, .55], [.21, .55], [.21, 1.15], [-.21, 1.15], [-.21, .55], [-.5, .55]], .26).pop());
  M('arrowup', g => g.c('#6fe03c', { glow: .2 }).extrude([[0, 0], [.5, .55], [.21, .55], [.21, 1.15], [-.21, 1.15], [-.21, .55], [-.5, .55]], .26));
  M('window', g => { g.c('#fff'); g.box(1.35, 1.0, .12, .03); g.c('#a9e4fa', { gloss: .4 }); g.at(-.31, .1, .03, () => g.box(.54, .8, .12)); g.at(.31, .1, .03, () => g.box(.54, .8, .12)); g.c('#fff'); g.at(0, -.06, .06, () => g.box(1.5, .1, .2, .02)); });
  M('chev', g => g.c('#ffffff', { tint: 1, glow: 1 }).flat([[0, .42], [-.42, -.02], [-.42, -.34], [0, .1], [.42, -.34], [.42, -.02]]), { ground: 90 });
  M('puff', g => g.c('#ffffff', { tint: 1, glow: .5 }).sphere(.2, 7, 5), { noShadow: true, noLine: true });
  M('bit', g => g.c('#ffffff', { tint: 1 }).box(.13, .02, .19), { noLine: true, noShadow: true });
  M('awn', g => { g.c('#ffffff', T).box(.42, .07, .95, .02); });
  M('plus', g => { g.c('#6fd43f'); g.at(0, .26, 0, () => g.box(.86, .3, .22, .06)); g.at(0, -.02, 0, () => g.box(.3, .86, .22, .06)); });
  M('spark', g => g.c('#ffffff', { tint: 1, glow: 1 }).extrude([[0, -.22], [.05, -.05], [.22, 0], [.05, .05], [0, .22], [-.05, .05], [-.22, 0], [-.05, -.05]], .03), { noLine: true, noShadow: true });
  M('clock', g => { g.c('#fff').push().rx(Math.PI / 2).t(0, -.08, 0).cyl(.42, .42, .16, 16).pop(); g.c(P.red).push().rx(Math.PI / 2).t(0, -.12, 0).lathe([[.42, 0], [.5, 0], [.5, .2], [.42, .2]], 16).pop(); g.c('#3b3a45'); g.push().t(0, 0, .1).rz(-.7).box(.06, .3, .05).pop(); g.push().t(0, 0, .1).rz(.9).box(.06, .22, .05).pop(); });
  M('can', g => { g.c('#5fa8f5').cyl(.3, .27, .46, 10); g.push().t(.24, .12, 0).rz(-.85).cyl(.07, .05, .5, 7).pop(); g.push().t(.62, .45, 0).rz(-.85).cyl(.06, .14, .1, 8).pop(); g.c('#3f7fd0'); g.push().t(-.32, .3, 0).rx(Math.PI / 2).lathe([[.15, -.03], [.2, -.03], [.2, .03], [.15, .03], [.15, -.03]], 10).pop(); });
  M('bolt', g => g.c('#ffd52e').extrude([[-.05, -.5], [.3, .08], [.08, .08], [.2, .5], [-.22, -.04], [.0, -.04]].slice(), .16));
  M('horn', g => { g.c('#ff7a5c').push().rx(Math.PI / 2 - .3).cyl(.07, .32, .55, 11).pop(); g.c('#fff').push().rx(Math.PI / 2 - .3).t(0, .5, 0).cyl(.33, .36, .08, 11).pop(); g.c('#4b5360'); g.at(0, -.28, .1, () => g.box(.1, .28, .1, .03)); });
  M('shoeicon', g => { g.c('#ffffff', { tint: 1 }).push().s(1, .8, 1).box(.36, .4, .9, .14).pop(); g.push().t(0, .24, -.24).box(.34, .36, .4, .1).pop(); g.c('#fff'); g.at(0, -.05, .02, () => g.box(.42, .12, 1, .05)); for (let i = 0; i < 3; i++) g.at(0, .3 - i * .015, .02 + i * .13, () => g.box(.3, .04, .05)); });

  /* ---------- ground sheets (unit squares, tinted) ---------- */
  for (let i = 1; i <= 6; i++) M('pl' + i, g => g.c('#ffffff', { tint: 1, glow: 1 }).rect(-.5, -.5, .5, .5), { ground: i });
  M('blob', g => { const p = []; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, r = 1 - .16 * hash(i * 3.3); p.push([Math.cos(a) * r, Math.sin(a) * r]); } g.c('#ffffff', { tint: 1, glow: 1 }).flat(p); }, { ground: 1 });
}
