'use strict';
/* ---------- boot + frame loop ---------- */
(async function () {
  const cv = $('gl');
  try { await Promise.race([document.fonts.load('40px MLG', 'A1Я'), new Promise(r => setTimeout(r, 2500))]); } catch (e) { }
  if (!R.init(cv)) { document.querySelector('#load .logo').textContent = tr('nogl'); return; }
  /* the picture level: what the player chose, or a guess from the device that a short test on the real scene corrects below */
  let gfx; try { gfx = JSON.parse(localStorage.getItem(SAVE_KEY)).set.gfx; } catch (e) { } const force = /[?&]gfx=(\d)/.exec(location.search); if (force) gfx = +force[1]; const chosen = gfx !== undefined;
  if (!chosen) {
    const ua = navigator.userAgent, phone = /Android|Mobile/i.test(ua), apple = /iPhone|iPad/.test(ua), mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4, av = +(/Android (\d+)/.exec(ua) || [])[1] || 99;
    gfx = /swiftshader|llvmpipe|software|basic render/i.test(R.gpu) ? 2 : apple || !phone ? 0 : mem <= 3 || cores <= 4 || av < 9 ? 2 : mem >= 8 && av > 11 ? 0 : 1;
  }
  R.setQuality(gfx); buildModels(); buildSprites();
  /* the phone took the graphics card away (long sleep, a call): keep the progress and come back */
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!window.__noSave) save(); window.__noSave = true; setTimeout(() => location.reload(), 600); });
  let last = performance.now(), saveT = 0, avg = 1 / 60, lag = 0, sx = 0, sz = 0, vk = 0, vt = 0;
  const stage = +(/[?&]stage=(\d+)/.exec(location.search) || [])[1] || 0; if (stage) { window.__noSave = true; load(); jumpTo(stage); }
  const old = stage || load(), away = old ? (Date.now() - S.last) / 1000 : 0; W.title = !stage && !/[?&]play/.test(location.search); vk = W.title ? 1 : 0; if (!old) { applyTown(); if (W.title) showcase(); } bootWorld(); UI.init();
  if (old) { W.moved = S.q > 3; if (W.moved) $('hand').remove(); } if (old || W.title) { for (let t = 0; t < (old ? 14 : 34); t += .05) tick(.05); W.focus = null; } // the shop is already busy when the picture appears
  Object.assign(R.cam, { x: player.x, z: player.z });
  if (!chosen) {                               // how long does one whole picture take here? the farm will grow, so there must be room to spare
    const shot = () => { const t = performance.now(); camera(.016); drawWorld(W.t, .016); R.frame(W.t, PAL.grass); R.finish(); return performance.now() - t; };
    for (; R.quality < 2; R.setQuality(R.quality + 1), buildModels()) { const t0 = performance.now(), a = []; while (performance.now() - t0 < 380) shot(); for (let i = 0; i < 15; i++) a.push(shot()); a.sort((x, y) => x - y); W.bench = a[4]; if (a[4] < (old && S.q > 40 ? 13 : 11)) break; }     // a card that slept needs a moment to wake up, so the first pictures do not count
  }
  S.set.gfx = R.quality; $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 450);
  /* coming in: first the money of the time away, then the chests */
  const welcome = () => { if (window.__noSave) return; chestDay(away); W.away = away; W.hello = old ? 1.3 : 2.1; if (away > 120 && has('k0_0') && S.rate > 0) { const v = nice(S.rate * Math.min(away, 3 * 3600) * .35); if (v > 10) setTimeout(() => UI.offline(v), 900); } };
  if (W.title) UI.title(!old, () => { W.title = false; if (!old) { const set = S.set; S = newState(); S.set = set; for (const l of [flies, parts, floats, timers]) l.length = 0; Object.assign(W, { inc: [0, 0, 0, 0, 0], boxInc: [0, 0, 0, 0, 0], bee: null, beeT: undefined, boost: 0, hype: 0, giT: undefined, stT: undefined, moT: undefined, low: null, earn: 0, rateT: 0, spawnT: 1.5, focus: null, hold: 0 }); bootWorld(); uiEvent('quest'); } welcome(); });
  else welcome();

  /* a thriving first greenhouse to look at behind the title when there is no own one yet */
  function showcase() {
    S.q = 60; S.cash = 5000; S.st.picked = 99; S.up = { wspeed: 4, aspeed: 4, wcap: 1, acap: 1, ccap: 5, cspeed: 4, hspeed: 5, ads: 4, kspeed: 4, basket: 1, price0: 4, grow0: 4 }; S.shelf[0] = 58; S.cr[0] = 24; S.hop[0] = 30; S.px = 2.4; S.pz = 10.4;
    for (const id of 'r0_1 r0_2 r0_3 r0_4 r0_5 w0_0 w0_1 w0_2 w0_3 w0_4 w0_5 e0_1 e0_2 k0_0 g0_1 k0_1 a0_0 s0_2 s0_3 s0_4 j0 q0 f0 d0_0 d0_1 m0'.split(' ')) S.built[id] = 1; for (let i = 0; i < 6; i++) S.bin['0_' + i] = 6 + i;
  }
  function camera(dt) {
    R.resize(); const c = R.cam, as = R.aspect, f = W.focus; let tx = player.x + (player.vx || 0) * .16, tz = player.z + (player.vz || 0) * .16 - .3, k = 7;
    if (f) { f.k += dt; if (f.k < f.t) { tx = f.x; tz = f.z; k = 4.5; if (!UI.open) W.hold = 2; } else { W.focus = f.next || null; if (W.hold === 2 && !W.focus) W.hold = 0; } } else if (W.hold === 2) W.hold = 0;
    if (!sx && !sz) { sx = c.x; sz = c.z; } sx = damp(sx, tx, k, dt); sz = damp(sz, tz, k, dt); c.x = sx; c.z = sz; W.shake = damp(W.shake || 0, 0, 8, dt); c.shake = W.shake > .005 ? W.shake : 0;
    /* title: a slow flight over the yard that ends at the farmer */
    vk = W.title ? 1 : Math.max(0, vk - dt / 1.7); vt += dt; const e = vk * vk * (3 - 2 * vk), wide = as > 1.2; c.yaw = .27 + e * (.2 + Math.sin(vt * .11) * .22); c.pitch = .93 - e * .17; c.zoom = 1 + e * (wide ? .42 : .16); if (e > 0) { c.x = lerp(c.x, 1.2 + Math.sin(vt * .13) * 2.2, e); c.z = lerp(c.z, 9 + Math.sin(vt * .17 + .6) * 5.5, e); }
    const hh = Math.max(5.3 / Math.max(as, .3), as > 1.3 ? 7.5 : 6.9), h2 = Math.min(hh, 11.6); c.dist = h2 / Math.tan(c.fov / 2); R.setCam(as);
  }
  function loop(now) {
    requestAnimationFrame(loop); let dt = (now - last) / 1000; last = now; if (dt <= 0) return; const real = dt; dt = Math.min(dt, .05);
    if (W.hold !== 1 || UI.open === 'deal') tick(dt); camera(dt); drawWorld(W.t, dt); R.frame(W.t, PAL.grass); UI.update(dt);
    saveT += dt; if (saveT > 6) { saveT = 0; if (!window.__noSave) save(); }
    /* the player owns the quality setting; if the game stays slow, one short tip says where it is */
    if (real < .25 && !W.title) { avg = damp(avg, real, .5, real); lag = avg > .034 ? lag + real : 0; if (lag > 12 && R.quality < 2 && !UI.open) { lag = -1e9; UI.toast('bolt', tr('lagtip'), tr('lagtip2')); } }
  }
  const pause = () => { if (!window.__noSave) save(); };
  addEventListener('visibilitychange', () => { if (document.hidden) { pause(); Sound.suspend(); } else { last = performance.now(); Sound.resume(); const a = (Date.now() - S.last) / 1000; if (a > 300 && !W.title && !window.__noSave) { chestDay(a); W.away = a; W.hello = 1.3; } if (a > 300 && has('k0_0') && S.rate > 0 && !UI.open) UI.offline(nice(S.rate * Math.min(a, 10800) * .35)); } }); addEventListener('pagehide', pause);
  window.__step = (sec, h = 1 / 30) => { for (let t = 0; t < sec; t += h) tick(h); };
  window.__draw = () => { camera(.016); drawWorld(W.t, .016); R.frame(W.t, PAL.grass); UI.update(.2); };
  window.__cam = (x, z) => { sx = R.cam.x = x; sz = R.cam.z = z; };
  requestAnimationFrame(loop); setTimeout(Sound.prepare, 300);
})().catch(e => { console.error(e); const l = document.querySelector('#load .logo'); if (l) { l.style.fontSize = '16px'; l.textContent = String(e.stack || e).slice(0, 400); } });
