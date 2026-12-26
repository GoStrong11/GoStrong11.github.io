'use strict';
/* All sound is synthesised while the title screen is up: soft, rounded effects in the key of the music + a small bossa band with the theme. */
const Sound = (() => {
  const SR = 44100, raw = {}, buf = {}, tune = {}, jobs = []; let ac = null, master, sBus, mBus, dk, verb, vIn, ready = false, last = {}, KEY = 0, busy = [];
  const noiseSeed = () => { let s = 1234567; return () => { s = (s * 16807) % 2147483647; return s / 1073741823.5 - 1; }; };
  const env = (t, a, d) => t < a ? t / a : Math.exp(-(t - a) / d);
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);

  /* fn(t, noise) -> sample; soft clipped, faded at the end and normalised to peak. Rendered later, a few at a time */
  function make(name, dur, peak, fn) {
    jobs.push(() => {
      const n = Math.floor(SR * dur), d = new Float32Array(n), nz = noiseSeed(); let m = 0, dc = 0;
      for (let i = 0; i < n; i++) { d[i] = Math.tanh(fn(i / SR, nz, i)); dc += d[i]; } dc /= n;
      for (let i = 0; i < n; i++) { d[i] = (d[i] - dc) * Math.min(1, (n - i) / (SR * .012), i / (SR * .0015)); m = Math.max(m, Math.abs(d[i])); }
      if (m > 0) for (let i = 0; i < n; i++) d[i] *= peak / m; raw[name] = d;
    });
  }
  /* endless texture: the tail is folded into the head, so there is no dip and no click at the seam */
  function endless(name, dur, peak, fn) {
    jobs.push(() => {
      const n = Math.floor(SR * dur), x = Math.floor(SR * .25), a = new Float32Array(n + x), d = new Float32Array(n), nz = noiseSeed(); let m = 0; for (let i = 0; i < n + x; i++) a[i] = Math.tanh(fn(i / SR, nz, i));
      for (let i = 0; i < n; i++) { const k = i / x; d[i] = i < x ? a[i] * Math.sin(k * Math.PI / 2) + a[n + i] * Math.cos(k * Math.PI / 2) : a[i]; m = Math.max(m, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] *= peak / m; raw[name] = d;
    });
  }
  function pump() { const t = performance.now(); while (jobs.length && performance.now() - t < 9) jobs.shift()(); if (jobs.length) setTimeout(pump, 14); }
  function sample(name) { if (!buf[name] && raw[name] && ac) { const b = ac.createBuffer(1, raw[name].length, SR); b.getChannelData(0).set(raw[name]); buf[name] = b; } return buf[name]; }
  /* phase-accurate pitch sweep */
  const sweep = f => { let p = 0; return t => { p += f(t) / SR; return Math.sin(p * TAU); }; };
  const lpf = k => { let y = 0; return x => y += (x - y) * k; };
  const hpf = k => { const l = lpf(k); return x => x - l(x); };
  const bell = (t, f, d, br = 1) => (Math.sin(TAU * f * t) * Math.exp(-t / d) + .45 * br * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t / (d * .42)) + .22 * br * Math.sin(TAU * f * 5.4 * t) * Math.exp(-t / (d * .2)));
  const marim = (t, f, d = .28) => t < 0 ? 0 : (Math.sin(TAU * f * t) + .28 * Math.sin(TAU * f * 3.98 * t) * Math.exp(-t / .045) + .1 * Math.sin(TAU * f * 9.2 * t) * Math.exp(-t / .014)) * Math.exp(-t / d) * Math.min(1, t / .0015);
  const brass = (t, f, len) => { if (t < 0 || t > len + .3) return 0; let s = 0; const e = Math.min(1, t / .03) * (t > len ? Math.exp(-(t - len) / .07) : 1), br = 3 + 5 * Math.min(1, t / .07) * Math.exp(-t / .6); for (let h = 1; h < 11; h++) s += Math.sin(TAU * f * h * t * (1 + .0008 * Math.sin(t * 31))) / h * Math.exp(-h / br); return s * e; };

  function samples() {
    /* ---- band ---- */
    const string = (name, f, dur, dec, bright, peak) => { const N = Math.round(SR / f), d = new Float32Array(N), nz = noiseSeed(), l = lpf(bright); for (let i = 0; i < N * 3; i++) d[i % N] = l(nz()); tune[name] = f * (N + .5) / SR; let p = 0; const body = lpf(.4); make(name, dur, peak, t => { const q = (p + 1) % N, v = d[p]; d[p] = (d[p] * .5 + d[q] * .5) * dec; p = q; return body(v) * 1.5; }); };
    for (const m of [60, 64, 67, 72]) string('uke' + m, midi(m), 1.1, .986, .6, .5);
    for (const m of [36, 43]) { const f = midi(m), l = lpf(.12); make('bass' + m, 1.3, .8, (t, n) => { let s = 0; for (let h = 1; h < 7; h++) s += Math.sin(TAU * f * h * t * (1 + .00015 * h * h)) * [0, 1, .62, .34, .2, .11, .06][h] * Math.exp(-t * (1.5 + h * 1.5)); return s * Math.min(1, t / .004) + l(n()) * 1.2 * Math.exp(-t / .012); }); }
    for (const m of [60, 72, 84]) make('mar' + m, 1.0, .6, t => marim(t, midi(m), .5 - (m - 60) * .009));
    for (const m of [72, 84]) make('glo' + m, 1.3, .4, t => bell(t, midi(m), .45, .5));
    { const l = lpf(.3), f = midi(72); let ph = 0; make('flu72', 2.2, .4, (t, n) => { ph += f * (1 + .005 * Math.sin(TAU * 5.2 * t) * Math.min(1, t / .3)) / SR; return (Math.sin(TAU * ph) + .2 * Math.sin(TAU * 2 * ph) + .06 * Math.sin(TAU * 3 * ph) + l(n()) * .05) * Math.min(1, t / .05) * Math.exp(-Math.max(0, t - .3) / 1.1); }); }
    for (const m of [72, 84]) { const l = lpf(.22), f = midi(m); let ph = 0; make('whi' + m, 2.4, .42, (t, n) => { ph += f * (1 - .035 * Math.exp(-t / .028) + .0065 * Math.sin(TAU * 5.4 * t) * clamp((t - .16) / .3, 0, 1)) / SR; return (Math.sin(TAU * ph) + .05 * Math.sin(TAU * 2 * ph) + l(n()) * .07) * Math.min(1, t / .035) * Math.exp(-t / 2.4); }); }
    for (const m of [52, 64]) { const w = TAU * midi(m); make('ep' + m, 2.4, .5, t => (Math.sin(w * t + 1.15 * Math.exp(-t / .45) * Math.sin(w * t)) + .05 * Math.sin(14 * w * t) * Math.exp(-t / .04)) * Math.min(1, t / .004) * Math.exp(-t / .95)); }
    make('rim', .09, .3, t => marim(t, 830, .014) + .5 * marim(t, 1244, .01));
    { const h = hpf(.55); make('shk', .1, .24, (t, n) => h(n()) * Math.min(1, t / .018) * Math.exp(-t / .02)); }
    { const o = sweep(t => 48 + 95 * Math.exp(-t / .022)); make('kick', .28, .8, t => o(t) * env(t, .001, .085)); }
    { const h = hpf(.12), l = lpf(.4); make('snap', .16, .4, (t, n) => { const w = [0, .011, .022].reduce((s, a) => s + (t > a ? Math.exp(-(t - a) / .008) : 0), 0); return h(l(n())) * (w * .6 + .5 * Math.exp(-t / .035)); }); }
    make('start', 1.9, .5, t => { let s = 0; [60, 64, 67, 72, 76, 79, 81, 84].forEach((m, i) => { const a = i * .055; if (t > a) s += .6 * marim(t - a, midi(m), .3) + (i > 4 ? .22 * bell(t - a, midi(m + 12), .4, .4) : 0); }); return s; });
    { const o = sweep(t => 300 + 330 * Math.min(1, t / .045)); make('pick', .2, .46, t => o(t) * env(t, .004, .03) + .5 * marim(t - .012, 523.25, .07)); }
    { const o = sweep(t => 190 + 150 * Math.exp(-t / .02)); make('drop', .18, .42, t => o(t) * env(t, .002, .04) + .42 * marim(t, 392, .045)); }
    { const o = sweep(t => 62 + 100 * Math.exp(-t / .03)), l = lpf(.05); make('thud', .3, .6, (t, n) => o(t) * env(t, .003, .07) + l(n()) * 1.6 * Math.exp(-t / .03)); }
    { const o = sweep(t => 360 + 260 * Math.min(1, t / .04)); make('take', .12, .28, t => o(t) * env(t, .005, .03)); }
    make('beep', .22, .2, t => marim(t, 1046.5, .06) + .22 * Math.sin(TAU * 2093 * t) * env(t, .003, .03));
    make('coin', .34, .3, t => .8 * marim(t, 1046.5, .09) + .28 * bell(t, 1568, .11, .3));
    { const h = hpf(.3), l = lpf(.25); make('kaching', 1.1, .5, (t, n) => { const c = t < .05 ? l(n()) * .9 * Math.exp(-t / .012) : 0, c2 = t > .06 && t < .12 ? h(l(n())) * .8 * Math.exp(-(t - .06) / .012) : 0, u = t - .08; return c + c2 + (u > 0 ? .5 * bell(u, 1046.5, .3, .5) + .5 * bell(u, 1318.5, .34, .5) + (u > .09 ? .45 * bell(u - .09, 1568, .36, .4) : 0) : 0); }); }
    { const l = lpf(.32); make('pay', .12, .26, (t, n) => l(n()) * Math.exp(-t / .012) * .9 + marim(t, 523.25, .04) * .7); }
    { const l = lpf(.22), o = sweep(t => 150 + 190 * Math.exp(-(t % .13) / .014)); make('build', 1.15, .72, (t, n) => { const k = t < .26 ? t % .13 : 9; let s = (o(t) * .8 + l(n()) * 1.5) * Math.exp(-k / .026); const N = [72, 76, 79, 84, 88]; N.forEach((m, i) => { s += .6 * marim(t - .27 - i * .06, midi(m), .3); }); return s + (t > .55 ? .12 * bell(t - .55, 2637, .24) : 0); }); }
    { const o = sweep(t => t < .12 ? 900 + 5200 * t : t < .2 ? 1524 : 1524 + 3800 * Math.min(.13, t - .2)), h = hpf(.3); make('hire', .95, .5, (t, n) => { const w = t < .36 ? (o(t) + h(n()) * .1) * Math.min(1, t / .02) * (t > .12 && t < .19 ? .15 : 1) * Math.min(1, (.36 - t) / .04) : 0; let s = w * .55; [76, 79, 84].forEach((m, i) => { s += .7 * marim(t - .36 - i * .075, midi(m), .32); }); return s; }); }
    { const l = lpf(.35), o = sweep(t => 65 + 60 * Math.exp(-t / .05)); make('fanfare', 2.8, .66, (t, n) => { let s = 0; for (const [a, d, c] of [[0, .16, [52, 60, 64]], [.24, .09, [55, 64, 67]], [.36, .2, [57, 65, 69]], [.6, .1, [55, 64, 67]], [.78, .95, [48, 64, 67, 72, 76]]]) for (const m of c) s += brass(t - a, midi(m), d) * .24; [84, 88, 91, 96].forEach((m, i) => { const u = t - .86 - i * .07; if (u > 0) s += .2 * bell(u, midi(m), .4, .4); }); return l(s) * 1.3 + (t > .78 ? .5 * Math.sin(TAU * 65.4 * (t - .78)) * Math.exp(-(t - .78) / .25) : o(t) * .4 * Math.exp(-t / .1)); }); }
    make('upgrade', .8, .55, t => { let s = 0;[72, 76, 79, 84, 88, 91].forEach((m, i) => { s += marim(t - i * .045, midi(m), .2) * .7; if (t > i * .045) s += .1 * bell(t - i * .045, midi(m + 12), .16); }); return s; });
    make('quest', 1.7, .5, t => { let s = 0; [[0, 76], [.13, 79], [.195, 81], [.325, 84]].forEach(([a, m], i) => { if (t > a) s += .75 * marim(t - a, midi(m), .26 + i * .06) + .3 * bell(t - a, midi(m + 12), .22 + i * .1, .35); }); return s; });
    make('error', .4, .4, t => marim(t, 220, .07) + marim(t - .11, 174.6, .1));
    make('full', .4, .34, t => marim(t, 784, .08) + marim(t - .09, 1046.5, .12));
    make('bell', .9, .26, t => bell(t, 1046.5, .24, .4) + (t > .14 ? .8 * bell(t - .14, 1318.5, .3, .4) : 0));
    make('door', 1.4, .2, t => bell(t, 1046.5, .34, .3) + (t > .2 ? bell(t - .2, 784, .42, .3) : 0));
    { const l = lpf(.09), l2 = lpf(.2); make('step', .09, .12, (t, n) => l2(l(n())) * 4 * env(t, .006, .016)); }
    { const h = hpf(.12), l = lpf(.3); make('tape', .34, .15, (t, n) => h(l(n())) * (.6 + .4 * Math.sin(TAU * (40 + 50 * t) * t)) * Math.min(1, t / .03) * Math.min(1, (.34 - t) / .06)); }
    { const o = sweep(t => 95 + 200 * Math.exp(-t / .02)), l = lpf(.12); make('boxed', .6, .5, (t, n) => o(t) * env(t, .002, .05) + l(n()) * Math.exp(-t / .014) + .5 * marim(t - .07, 784, .14) + .5 * marim(t - .14, 1046.5, .18)); }
    { const l = lpf(.12); make('honk', .55, .3, t => { const on = t < .15 || (t > .22 && t < .5), e = on ? Math.min(1, (t < .2 ? t : t - .22) / .02) * Math.min(1, ((t < .2 ? .15 : .5) - t) / .03) : 0; let s = 0; for (const f of [349.2, 440]) for (let h = 1; h < 6; h++) s += Math.sin(TAU * f * h * t) / (h * h); return l(s) * e; }); }
    make('reverse', .26, .08, t => Math.sin(TAU * 784 * t) * Math.min(1, t / .02) * Math.max(0, Math.min(1, (.24 - t) / .04)));
    { const o = sweep(t => 1568 * (t < .2 ? 1 : 1.335) + 14 * Math.sin(TAU * 7 * t)), l = lpf(.3); make('whistle', .5, .12, (t, n) => (o(t) + l(n()) * .12) * Math.min(1, t / .03) * Math.min(1, (.5 - t) / .1) * (t > .16 && t < .21 ? .1 : 1)); }
    { const o = sweep(t => 210 + 18 * Math.sin(TAU * 7 * t)); make('bee', 1.35, .55, t => { const z = t < .4 ? (o(t) + .5 * Math.sin(3 * TAU * 210 * t)) * .35 * Math.min(1, t / .05) * Math.min(1, (.4 - t) / .1) : 0; let s = z;[79, 83, 86, 91, 95, 98].forEach((m, i) => { if (t > .2 + i * .065) s += .42 * bell(t - .2 - i * .065, midi(m), .24, .5); }); return s; }); }
    make('vip', 1.4, .6, t => { let s = 0;[84, 88, 91, 96, 100, 103].forEach((m, i) => { if (t > i * .055) s += .4 * bell(t - i * .055, midi(m), .28, .7); }); return s; });
    { const o = sweep(t => 80 + 150 * Math.exp(-t / .02)), l = lpf(.2); make('accept', .8, .6, (t, n) => o(t) * env(t, .001, .05) + l(n()) * 1.3 * Math.exp(-t / .018) + (t > .1 ? .5 * bell(t - .1, 1568, .25, .6) : 0) + (t > .19 ? .5 * bell(t - .19, 2093, .28, .6) : 0)); }
    make('click', .1, .3, t => marim(t, 660, .025) + .4 * Math.sin(TAU * 330 * t) * env(t, .002, .02));
    { const h = hpf(.05); let y = 0; make('swoosh', .34, .14, (t, n) => { const k = .03 + .14 * Math.sin(Math.min(1, t / .3) * Math.PI); y += (n() - y) * k; return h(y) * Math.sin(Math.min(1, t / .33) * Math.PI); }); }
    make('gift', 1.7, .6, t => { let s = 0;[72, 76, 79, 84, 79, 84, 88, 91].forEach((m, i) => { s += .6 * marim(t - i * .085, midi(m), .35); if (t > i * .085) s += .13 * bell(t - i * .085, midi(m + 12), .2, .5); }); return s; });
    for (let k = 0; k < 3; k++) { const f0 = [3100, 3700, 2700][k], o = sweep(t => { const u = t % [.11, .16, .09][k]; return f0 + [1400, -1100, 1900][k] * u / .11 + 260 * Math.sin(t * 90); }); make('bird' + k, [.5, .5, .4][k], .1, t => { const p = [.11, .16, .09][k], u = t % p; return o(t) * Math.sin(Math.min(1, u / (p * .8)) * Math.PI) * (t < p * [4, 3, 4][k] ? 1 : 0); }); }

    { const yelp = (t, f) => { if (t < 0 || t > .15) return 0; const fr = f * (1 + .75 * Math.sin(Math.min(1, t / .13) * Math.PI)); return fr; }; let ph = 0; const l = lpf(.3); make('bark', .42, .42, (t, n) => { const u = t < .2 ? t : t - .2, f = yelp(u, t < .2 ? 430 : 500); if (!f) return 0; ph += f / SR; let s = 0; for (let h = 1; h < 7; h++) s += Math.sin(TAU * ph * h) * [0, 1, .7, .5, .22, .14, .08][h]; return (s * .7 + l(n()) * .5) * Math.min(1, u / .008) * Math.pow(Math.max(0, 1 - u / .15), .8); }); }
    { const l = lpf(.028), h = hpf(.006); endless('roll', 1.6, .5, (t, n) => { let k = 0; for (const a of [.3, .39, 1.1, 1.19]) k += marim(t - a, 146.8, .035) * .55; return h(l(n())) * 2 + k; }); }
    { const l = lpf(.05); endless('engine', 1, .5, t => { let s = 0; for (let h = 1; h < 8; h++) s += Math.sin(TAU * 56 * h * t) / (h * h); return l(s * (.8 + .3 * Math.sin(TAU * 7 * t))) * 1.6; }); }

    make('clink', .3, .24, t => .7 * marim(t, 1046.5, .06) + .35 * bell(t, 1568, .07, .4));
    { const o = sweep(t => 170 + 330 * Math.min(1, t / .16)), l = lpf(.14), q = sweep(t => 330 + 480 * Math.min(1, Math.max(0, t - .2) / .04)); make('squirt', .5, .34, (t, n) => (t < .19 ? (l(n()) * 1.1 + o(t) * .4) * Math.min(1, t / .03) * Math.min(1, (.19 - t) / .04) : 0) + (t > .2 ? q(t) * env(t - .2, .004, .035) : 0) + (t > .26 ? .5 * marim(t - .26, 1046.5, .09) : 0)); }
    { const B = [], nz = noiseSeed(), l = lpf(.025); for (let i = 0; i < 16; i++) B.push([.26 + (.5 + .5 * nz()) * 1.6, 130 + 170 * (.5 + .5 * nz()), .4 + .3 * (.5 + .5 * nz())]); const ph = B.map(() => 0); endless('boil', 2, .5, (t, n) => { let s = l(n()) * .5; B.forEach(([a, f, v], i) => { const u = t - a; if (u > 0 && u < .12) { ph[i] += f * (1 + 1.3 * u / .12) / SR; s += Math.sin(TAU * ph[i]) * v * Math.sin(Math.PI * u / .12); } }); return s; }); }

    { const l = lpf(.24), o = sweep(t => 150 + 90 * Math.exp(-t / .03)); make('munch', .22, .26, (t, n) => { let k = 0; for (const [a, v] of [[0, 1], [.045, .6], [.1, .75]]) if (t >= a) k += v * Math.exp(-(t - a) / .013); return l(n()) * k * 1.3 + o(t) * .45 * env(t, .003, .05); }); }

    /* railway, washing line, crates */
    { const l = lpf(.16); make('toot', .95, .26, (t, n) => { const on = t < .16 || (t > .24 && t < .72), u = t < .2 ? t : t - .24, len = t < .2 ? .16 : .48; if (!on) return 0; let s = 0; for (const f of [523.25, 659.25, 784]) for (let h = 1; h < 4; h++) s += Math.sin(TAU * f * h * t * (1 - .02 * Math.exp(-u / .04))) / (h * h * 1.6); return l(s * .8 + n() * .2) * Math.min(1, u / .04) * Math.min(1, (len - u) / .09); }); }
    { const l = lpf(.12), h = hpf(.02); make('chuff', .22, .16, (t, n) => h(l(n())) * Math.min(1, t / .02) * Math.exp(-t / .055) * 1.8); }
    { const l = lpf(.16), h = hpf(.03); make('water', 1.5, .17, (t, n) => h(l(n())) * Math.min(1, t / .2) * Math.min(1, (1.5 - t) / .4) + (Math.floor(t * 13) % 3 ? 0 : .2 * Math.sin(TAU * (420 + 330 * ((t * 13) % 1)) * t) * Math.sin(Math.PI * ((t * 13) % 1)) * Math.min(1, (1.5 - t) / .3))); }
    { const l = lpf(.06), o = sweep(t => 120 + 130 * Math.min(1, t / .3)); make('tip2', .6, .3, (t, n) => l(n()) * 1.4 * Math.exp(-t / .12) + .45 * o(t) * Math.min(1, t / .04) * Math.exp(-t / .16) + .6 * marim(t - .3, 261.6, .07)); }
    /* tomatoes tumbling into the washer: four soft plops */
    { const o = [0, 1, 2, 3].map(i => sweep(t => [330, 294, 392, 262][i] * (1 + .5 * Math.min(1, Math.max(0, t - i * .055) / .05)))); make('roll4', .42, .34, t => { let s = 0; o.forEach((f, i) => { const u = t - i * .055, v = f(t); if (u > 0) s += v * env(u, .005, .04) * [1, .7, .85, .6][i]; }); return s; }); }
    { const l = lpf(.14); make('crate', .24, .4, (t, n) => marim(t, 261.6, .05) + .7 * marim(t, 392, .035) + .6 * marim(t - .05, 330, .04) + l(n()) * .7 * Math.exp(-t / .014)); }
    { const l = lpf(.05), l2 = lpf(.09), h = hpf(.012), B = [], nz = noiseSeed(); for (let i = 0; i < 26; i++) B.push([.27 + (.5 + .5 * nz()) * 2.05, 290 + 420 * (.5 + .5 * nz())]); const ph = B.map(() => 0); endless('wash', 2.4, .5, (t, n) => { let s = h(l2(l(n()))) * 3.2 * (.72 + .28 * Math.sin(TAU * t / 1.2)); B.forEach(([a, f], i) => { const u = t - a; if (u > 0 && u < .09) { ph[i] += f * (1 + 5 * u) / SR; s += Math.sin(TAU * ph[i]) * .3 * Math.sin(Math.PI * u / .09); } }); return s; }); }
    /* raccoon, giant fruit, medals */
    { let p = 0; const l = lpf(.35); make('giggle', .62, .34, (t, n) => { const T1 = .105, k = Math.floor(t / T1), u = t - k * T1; if (k > 4) return 0; const f = (760 + [0, 70, 20, 110, 190][k]) * (1 + .22 * Math.sin(Math.min(1, u / .08) * Math.PI)); p += f / SR; let s = 0; for (let h = 1; h < 8; h++) s += Math.sin(TAU * p * h) * Math.exp(-Math.pow((f * h - 1750) / 900, 2)) + Math.sin(TAU * p * h) * .25 / h; return (l(s) * 1.1 + n() * .06) * Math.pow(Math.sin(Math.min(1, u / .088) * Math.PI), .7); }); }
    make('tip', .22, .3, (t, n) => marim(t, 196, .07) + .5 * marim(t, 392, .035) + n() * .12 * Math.exp(-t / .004));
    { const o = sweep(t => 205 + 260 * Math.exp(-t / .012) + 46 * Math.sin(TAU * 21 * t) * Math.exp(-t / .1)), l = lpf(.3); make('bonk', .34, .62, (t, n) => o(t) * env(t, .001, .07) + .38 * marim(t, 410, .05) + l(n()) * 1.1 * Math.exp(-t / .007)); }
    { const o = sweep(t => 150 * Math.pow(2, 1.9 * Math.min(1, t / 2.3)) * (1 + .05 * Math.sin(TAU * (5 + 5 * t) * t))), o2 = sweep(t => 300 * Math.pow(2, 1.9 * Math.min(1, t / 2.3)) * (1 + .05 * Math.sin(TAU * (5 + 5 * t) * t))), l = lpf(.06); make('grow', 2.7, .5, (t, n) => { const a = Math.min(1, t / .1) * Math.min(1, (2.35 - t) / .06) * (.6 + .4 * Math.sin(TAU * (5 + 5 * t) * t)); let s = t < 2.35 ? (o(t) + .35 * o2(t)) * a * .7 + l(n()) * a * 1.6 : 0; [79, 84, 88].forEach((m, i) => { const u = t - 2.36 - i * .05; if (u > 0) s += .55 * bell(u, midi(m), .14, .5); }); return s; }); }
    { const o = sweep(t => 72 + 190 * Math.exp(-t / .035)), l = lpf(.2), h = hpf(.03); let y = 0; make('splat', 1.15, .75, (t, n) => { y += (n() - y) * (.05 + .5 * Math.exp(-t / .07)); let s = o(t) * 1.1 * env(t, .001, .09) + h(y) * 2.1 * Math.exp(-t / .1); for (const [a, v] of [[.12, .6], [.19, .45], [.25, .5], [.34, .3]]) if (t > a) s += l(n()) * v * 1.2 * Math.exp(-(t - a) / .014); [84, 88, 91, 96].forEach((m, i) => { const u = t - .1 - i * .06; if (u > 0) s += .3 * bell(u, midi(m), .24, .6); }); return s; }); }
    make('medal', 1.5, .62, t => { let s = 0; for (const [a, l, c] of [[0, .1, [67, 71, 74]], [.13, .1, [67, 71, 74]], [.26, .5, [72, 76, 79, 84]]]) for (const m of c) s += brass(t - a, midi(m), l) * .22; [96, 100, 103, 108].forEach((m, i) => { const u = t - .3 - i * .07; if (u > 0) s += .22 * bell(u, midi(m), .3, .6); }); return s; });
    { const l = lpf(.1), l2 = lpf(.3); make('rustle', .22, .13, (t, n) => { const x = n(); return (l2(x) - l(x)) * (.5 + .5 * Math.sin(TAU * 26 * t)) * Math.sin(Math.min(1, t / .22) * Math.PI); }); }
    { const h = hpf(.1), l = lpf(.32), B = [], nz = noiseSeed(); for (let i = 0; i < 46; i++) B.push([Math.pow(.5 + .5 * nz(), 1.2) * 1.05, .4 + .6 * (.5 + .5 * nz())]); make('clap', 1.25, .2, (t, n) => { let k = 0; for (const [a, v] of B) if (t > a) k += v * Math.exp(-(t - a) / .008); return h(l(n())) * k; }); }

  }

  function record() { if (!jobs.length && !Object.keys(raw).length) { samples(); pump(); } }
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; record(); ac = new C(); const rate = ac.sampleRate;
    master = ac.createDynamicsCompressor(); master.threshold.value = -16; master.knee.value = 22; master.ratio.value = 4; master.attack.value = .006; master.release.value = .2;
    const out = ac.createGain(); out.gain.value = .9; master.connect(out); out.connect(ac.destination);
    const soft = ac.createBiquadFilter(); soft.type = 'highshelf'; soft.frequency.value = 3600; soft.gain.value = -7; soft.connect(master); sBus = ac.createGain(); mBus = ac.createGain(); dk = ac.createGain(); sBus.connect(soft); mBus.connect(dk); dk.connect(master);
    verb = ac.createConvolver(); vIn = ac.createGain(); vIn.gain.value = .32; const n = Math.floor(rate * 1.3), ir = ac.createBuffer(2, n, rate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += ((Math.random() * 2 - 1) - y) * (.5 - .4 * t); d[i] = y * Math.pow(1 - t, 3) * .55; } } verb.buffer = ir; vIn.connect(verb); verb.connect(master);
    ac.onstatechange = () => { if (ac.state === 'running') nextT = ac.currentTime + .12; };      // the first note right after the browser lets the sound out
    apply(); ready = true; nextT = ac.currentTime + .12; setInterval(schedule, 90);
  }
  function apply() { if (!ac) return; sBus.gain.setTargetAtTime(S.set.snd ? .85 : 0, ac.currentTime, .03); mBus.gain.setTargetAtTime(S.set.mus ? .55 : 0, ac.currentTime, .2); }
  /* the band steps back while a jingle plays */
  function duck(d) { const t = ac.currentTime; dk.gain.cancelScheduledValues(t); dk.gain.setTargetAtTime(.3, t, .05); dk.gain.setTargetAtTime(1, t + d, .45); }

  function voice(name, when, vol, rate, pan, bus, send, len) {
    const b = sample(name); if (!b) return; const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; const g = ac.createGain(); g.gain.value = vol; if (len) g.gain.setTargetAtTime(0, when + len, .07); s.connect(g); let o = g;
    if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -.8, .8); g.connect(p); o = p; } o.connect(bus);
    if (send && (bus === sBus ? S.set.snd : S.set.mus)) { const e = ac.createGain(); e.gain.value = send; o.connect(e); e.connect(vIn); } s.start(when); if (len) s.stop(when + len + .5); return s;
  }
  const SNEAK = [0, 1, 3, 2, 5, 4, 7, 6];                 // the raccoon tiptoes up a crooked scale
  const PENT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33];
  const GAP = { pick: .05, drop: .05, coin: .04, pay: .05, step: .1, beep: .09, take: .05, thud: .08, tape: .3, door: .8, error: .4, bell: .3, kaching: .12, bark: .5, clink: .06, squirt: .16, munch: .2, tip: .08, chuff: .3, toot: 3, crate: .07, rustle: .16, giggle: .5, bonk: .05, roll4: .12, honk: 1.2, tip2: .3 };
  const DUCK = { fanfare: 1.7, medal: 1, vip: .9, gift: 1.1, start: .7, grow: 2 };
  const TON = new Set('pick drop coin clink beep upgrade quest full crate bell pay start accept gift vip fanfare medal door boxed kaching bee hire build'.split(' ')); // these follow the key of the song
  const WET = { build: .5, hire: .4, fanfare: .5, upgrade: .5, vip: .5, gift: .5, bee: .5, kaching: .22, bell: .4, door: .5, accept: .4, whistle: .3, honk: .25, coin: .12, clink: .18, squirt: .15, giggle: .35, bonk: .15, grow: .3, splat: .35, medal: .5, tip: .2, clap: .35, toot: .45, crate: .12, tip2: .2, quest: .5, start: .5, pick: .06, beep: .1, roll4: .1, full: .25 };
  function play(name, o = {}) {
    if (!ready || !S.set.snd || ac.state !== 'running' || document.hidden || !sample(name)) return; const now = ac.currentTime, far = o.x !== undefined; if (now - (last[name] || -1) < (GAP[name] || .03) * (far ? 1.7 : 1)) return;
    if (far) { busy = busy.filter(t => now - t < .3); if (busy.length > 4) return; } // a busy shop murmurs, it does not rattle
    let v = o.v || 1, pan = 0; if (o.x !== undefined) { const dx = o.x - R.cam.x, dz = o.z - R.cam.z, d = Math.hypot(dx, dz); if (d > 17) return; v *= .55 * Math.pow(1 - d / 17, 1.4); pan = dx / 14; if (v < .02) return; busy.push(now); } last[name] = now; if (DUCK[name] && !far) duck(DUCK[name]);
    let r = 1; const p = o.p || 0;
    if (name === 'pick') r = Math.pow(2, PENT[Math.min(p, 14)] / 12); else if (name === 'clink') r = Math.pow(2, PENT[p % 6] / 24); else if (name === 'drop') r = Math.pow(2, PENT[p % 6] / 24); else if (name === 'coin') r = Math.pow(2, PENT[Math.min(12, p >> 1)] / 24); else if (name === 'pay') r = 1 + (p % 24) * .025; else if (name === 'beep') r = Math.pow(2, [0, 4, 7, 12][p % 4] / 24); else if (name === 'upgrade') r = Math.pow(2, (p % 5) / 12); else if (name === 'step') r = rnd(.85, 1.2); else if (name === 'crate') r = Math.pow(2, PENT[p % 6] / 24); else if (name === 'chuff') r = rnd(.9, 1.12); else if (name === 'tip') r = Math.pow(2, SNEAK[p % 8] / 12); else if (name === 'bonk') r = Math.pow(2, PENT[Math.min(p, 10)] / 24); else if (name === 'medal') r = Math.pow(2, (p % 6) / 12); else if (name === 'giggle' || name === 'rustle' || name === 'clap') r = rnd(.93, 1.08); else if (name === 'kaching' || name === 'thud' || name === 'take' || name === 'bark' || name === 'munch') r = rnd(.96, 1.05);
    if (S.set.mus && TON.has(name)) r *= Math.pow(2, KEY / 12);
    voice(name, now, v, r, pan, sBus, WET[name] || 0);
  }

  /* ---- the theme: a light bossa at 118 bpm. Its call (long-short-short, long-short-short) is also the task jingle and the fanfare ---- */
  const E = 60 / 118 / 2; let nextT = 0, step = 0, loops = 0;
  const CH = { C: [60, 64, 67, 71, 36], C6: [60, 64, 67, 69, 36], Am: [60, 64, 67, 69, 33], F: [60, 64, 65, 69, 41], G: [59, 62, 65, 67, 43], Em: [59, 62, 64, 67, 40], Dm: [60, 62, 65, 69, 38], Fm: [60, 63, 65, 68, 41], E7: [59, 62, 64, 68, 40] };
  const N = s => s.trim().split(/\s+/).map(x => x === '.' ? 0 : ({ c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 })[x[0]] + (x[1] === '#' ? 1 : x[1] === 'b' ? -1 : 0) + 12 * (+x.slice(-1) + 1));
  const Z8 = '. . . . . . . . ';
  const SEC = {
    I: { ch: 'C6 F/G', me: Z8 + '. . . . . . d5 .' },
    A: { ch: 'C Am F G C E7/Am F/Dm G', me: 'e5 . g5 a5 . g5 e5 .  c5 . d5 e5 . . . .  a4 . c5 d5 . c5 a4 .  g4 . b4 d5 . . . .  e5 . g5 a5 . g5 e5 .  g#5 . a5 c6 . . . .  a5 . g5 f5 . e5 d5 .  e5 . d5 b4 . . g4 .', an: Z8 + '. . . . . c6 a5 . ' + Z8 + '. . . . . b5 g5 . ' + Z8 + '. . . . . a5 e5 . ' + Z8 + Z8 },
    A2: { ch: 'C Am F G C E7/Am F/Dm G/C6', me: 'e5 . g5 a5 . g5 e5 .  c5 . d5 e5 . . . .  a4 . c5 d5 . c5 a4 .  g4 . b4 d5 . . . .  e5 . g5 a5 . g5 e5 .  g#5 . a5 c6 . . . .  a5 . g5 f5 . e5 d5 .  d5 . e5 c5 . . . .', an: Z8 + '. . . . . c6 a5 . ' + Z8 + '. . . . . b5 g5 . ' + Z8 + '. . . . . a5 e5 . ' + Z8 + '. . . . . g5 c6 .' },
    B: { ch: 'F G Em Am Dm G C6 G', me: 'a5 . . g5 a5 . c6 .  b5 . . a5 g5 . . .  g5 . . e5 g5 . b5 .  a5 . . g5 e5 . . .  f5 . . e5 f5 . a5 .  g5 . . f5 d5 . . .  e5 . g5 a5 . g5 e5 .  d5 . . . . . g4 b4', an: Z8 + '. . . . . d5 g5 . ' + Z8 + '. . . . . c5 e5 . ' + Z8 + '. . . . . b4 d5 . ' + Z8 + Z8 },
    C: { ch: 'Am F C G Am Fm C6/Am Dm/G', me: 'a4 . . c5 . . e5 .  d5 . . c5 . . a4 .  g4 . . c5 . . e5 .  d5 . . . . . . .  a4 . . c5 . . e5 .  f5 . . g#5 . . f5 .  e5 . . g5 . . a5 .  g5 . . . . . . .', an: Z8 + Z8 + Z8 + '. . g5 . b5 . d6 . ' + Z8 + Z8 + Z8 + '. . d5 . g5 . b5 .' }
  };
  for (const k in SEC) { const s = SEC[k]; s.c = s.ch.split(' ').map(x => { const p = x.split('/'); return [CH[p[0]], CH[p[1] || p[0]]]; }); s.n = N(s.me); s.q = s.an ? N(s.an) : []; s.l = s.n.map((m, i) => { let j = i + 1; while (j < s.n.length && !s.n[j] && j - i < 8) j++; return (j - i) * E * .96; }); }
  /* who plays: lead voices, drums 0..3, chords (u: ukulele, e: electric piano) */
  const FORM = [['I', '', 1, 'u'], ['A', 'whi', 2, 'u'], ['A2', 'whi mar', 3, 'ue'], ['B', 'flu', 2, 'e'], ['A2', 'whi glo', 3, 'ue'], ['C', 'ep', 0, 'e'], ['A', 'mar', 1, 'u'], ['B', 'flu mar', 3, 'ue'], ['A2', 'whi glo', 3, 'ue'],
    ['I', '', 2, 'ue'], ['A', 'mar glo', 2, 'u'], ['A2', 'flu', 3, 'ue'], ['C', 'whi', 1, 'e'], ['A', 'ep', 1, 'e'], ['B', 'whi', 3, 'ue'], ['A2', 'whi mar', 3, 'ue'], ['C', 'glo', 0, 'e'], ['A2', 'whi flu', 3, 'ue']], SONG = [];
  FORM.forEach(([s, l, dr, c]) => SEC[s].c.forEach((ch, i) => SONG.push({ ch, s: SEC[s], i, l: l ? l.split(' ') : [], dr, u: c.includes('u'), e: c.includes('e') })));
  const VOX = { whi: [[72, 84], .5, 0, .34], mar: [[60, 72, 84], .5, .18, .2], flu: [[72], .44, -.15, .32], glo: [[72, 84], .34, .3, .45], ep: [[52, 64], .42, -.1, .3] };
  const near = (pre, list, m) => { let b = list[0]; for (const l of list) if (Math.abs(l - m) < Math.abs(b - m)) b = l; return [pre + b, Math.pow(2, (m - b) / 12) * (tune[pre + b] || 1)]; };
  function note(kind, list, m, t, v, pan, send, len) { const [n, r] = near(kind, list, m + KEY); voice(n, t, v, r, pan, mBus, send, len); }
  /* endless sounds that follow the nearest moving cart and truck */
  const loopsOn = {};
  function hum(name, list, top) {
    let L = loopsOn[name]; if (!L) { if (!sample(name)) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[name]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(sBus); s.start(); L = loopsOn[name] = { s, g }; }
    let v = 0, sp = 0; if (W.hold !== 1) for (const [x, z, q] of list) { const k = Math.max(0, 1 - Math.hypot(x - R.cam.x, z - R.cam.z) / 13) * Math.min(1, q); if (k > v) { v = k; sp = q; } }
    L.g.gain.setTargetAtTime(v * top, ac.currentTime, .25); L.s.playbackRate.setTargetAtTime(.75 + sp * .45, ac.currentTime, .1);
  }
  const KEYS = [0, 2, -2, 3];
  function schedule() {
    if (ready && ac.state === 'running') { hum('roll', W.cols.filter(Boolean).map(c => [c.x, c.cart.z, Math.abs(c.cart.v) / 3.5]), .07); hum('wash', W.cols.flatMap(c => c ? c.lines.filter(l => l.work).map(l => [l.x, 10.4, .7]) : []), .085); hum('engine', W.trucks.filter(t => t && (t.st === 'go' || t.st === 'back')).map(t => [t.x, t.z, .35 + t.v / 13]), .16); hum('boil', W.cols.filter(c => c && c.mach && c.mach.work).map(c => [c.mach.x, c.mach.z, .6]), .11); }
    if (!ready || ac.state !== 'running') return; if (!S.set.mus || document.hidden) { nextT = Math.max(nextT, ac.currentTime + .1); return; } if (nextT < ac.currentTime - .3) nextT = ac.currentTime + .05;
    if (!step && !raw.shk) { nextT = ac.currentTime + .1; return; } // the band is still tuning up
    while (nextT < ac.currentTime + .28) {
      const bar = SONG[(step >> 3) % SONG.length], k = step & 7, ch = bar.ch[k >> 2], odd = bar.i & 1, t = nextT, L = (x = .005) => t + .006 + rnd(0, x), dr = bar.dr, run = !!racLoose(); if (!(step & 7)) KEY = KEYS[((loops >> 1) + S.town) % 4];
      if (run) { if (!(k & 1)) voice('kick', L(), .3, 1.05, 0, mBus, 0); note('mar', [60, 72, 84], ch[k & 3] + (k & 1 ? 13 : 12) - (k === 7 ? 1 : 0), L(), .34, k & 1 ? .4 : -.4, .15); if (k === 4) voice('snap', L(), .3, 1, .1, mBus, .25); }
      if (k === 0 || k === 4) note('bass', [36, 43], k ? ch[4] + (ch[4] > 38 ? -5 : 7) * (bar.ch[0] === ch ? 1 : 0) : ch[4], L(), .48, 0, 0, E * 2.7); else if ((k === 3 || k === 7) && dr) note('bass', [36, 43], k === 3 ? ch[4] + (ch[4] > 38 ? -5 : 7) : bar.ch[1][4], L(), .28, 0, 0, E * .9);
      const hit = (odd ? [0, 0, .32, 0, 0, .34, 0, .2] : [.36, 0, 0, .3, 0, 0, .34, 0])[k]; if (hit && bar.u) ch.slice(0, 4).forEach((m, i) => note('uke', [60, 64, 67, 72], m, L() + (odd ? 3 - i : i) * .012, hit * rnd(.8, 1) * 1.35, -.28, .16));
      if (bar.e && (k === 0 || (k === 4 && bar.ch[1] !== bar.ch[0]) || (dr && k === 3 && bar.ch[1] === bar.ch[0]))) ch.slice(0, 4).forEach(m => note('ep', [52, 64], m - (m > 66 ? 12 : 0), L(), (k === 3 ? .14 : .21) * (dr ? 1 : 1.25), .22, .25, E * (k === 0 && dr ? 2.6 : 4.4)));
      if (!dr) note('mar', [60, 72, 84], ch[[0, 2, 1, 3, 2, 1, 3, 2][k]] + 12, L(), k ? .13 : .18, -.3, .35);
      const at = bar.i * 8 + k, m = bar.s.n[at], q = bar.s.q[at]; if (m) for (let j = 0; j < bar.l.length; j++) { const [set, v, pan, wet] = VOX[bar.l[j]], n = bar.l[j]; note(n, set, m + (n === 'glo' ? 12 : 0), L(.004), v * (j ? .55 : 1) * rnd(.9, 1.05) * (k & 1 ? .92 : 1), pan, wet, n === 'mar' || n === 'glo' ? 0 : bar.s.l[at]); }
      if (q && bar.l.length) note(bar.l.includes('mar') || !dr ? 'glo' : 'mar', bar.l.includes('mar') || !dr ? [72, 84] : [60, 72, 84], q, L(), bar.l.includes('mar') || !dr ? .24 : .34, .35, .35);
      if (dr) { voice('shk', L(), [.12, .07, .17, .08, .12, .07, .17, .1][k] * rnd(.85, 1.1), rnd(.97, 1.05), .35, mBus, .05); if (k === 0 || k === 4) voice('kick', L(), dr > 1 ? .3 : .2, 1, 0, mBus, 0); if (dr > 1 && (odd ? k === 2 || k === 4 : k === 0 || k === 3 || k === 6)) voice('rim', L(), .22, 1, -.2, mBus, .18); if (dr > 2 && (k === 2 || k === 6)) voice('snap', L(), .13, rnd(.97, 1.03), .12, mBus, .2); }
      step++; nextT += run ? E / 1.25 : W.boost > 0 ? E / 1.08 : E; if (step >= SONG.length * 8) { step = 0; loops++; }
    }
    if (Math.random() < .012 && S.set.snd) { const k = rndi(0, 2); voice('bird' + k, ac.currentTime + .02, rnd(.3, .8), rnd(.9, 1.15), rnd(-.7, .7), sBus, .5); }
  }
  /* the music tries to start by itself; most browsers keep it silent until the first tap or key, then every tap calls init again */
  const prepare = () => { record(); init(); };      // the title already tries to sing; most browsers wait for the first tap
  return { init, play, apply, prepare, SONG, SEC, get raw() { return raw; }, get jobs() { return jobs.length; }, get step() { return step; }, set step(v) { step = v; }, get ac() { return ac; }, get buf() { return buf; }, suspend() { if (ac) ac.suspend(); }, resume() { if (ac) ac.resume(); } };
})();
sfx = (n, o) => Sound.play(n, o);
