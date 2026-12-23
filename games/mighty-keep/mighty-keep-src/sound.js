/* ================= ЗВУК: лютня, флейта, рожок, барабаны и мультяшные удары. Всё считается, записей нет ================= */
let ac = null, sfxBus, musBus, rev, beat = 0, beatAt = 0; const SR = 44100, SMP = {};
const midi = n => 440*Math.pow(2,(n-69)/12), nz = () => Math.random()*2-1;
// fc — срез верхов, atk — плавное начало: ничего не щёлкает и не режет ухо
const buf = (sec, fn, fc=2800, atk=.004) => { const n = Math.floor(sec*SR), d = new Float32Array(n), k = 1-Math.exp(-TAU*fc/SR), m = Math.floor(atk*SR); fn(d,n); let p = 0, a = 0, b = 0; for (let i = 0; i < n; i++) { a += (d[i]-a)*k; b += (a-b)*k; d[i] = b*(i < m ? .5-.5*Math.cos(Math.PI*i/m) : 1); p = Math.max(p,Math.abs(d[i])); } if (p) for (let i = 0; i < n; i++) d[i] *= .9/p; for (let i = 0; i < 400 && i < n; i++) d[n-1-i] *= i/400; return d; };
// звон тела: частоты, у каждой своё затухание и сила
const ring = (d, list, at=0, k=1) => { for (const [f,t,a] of list) { const w = TAU*f/SR, q = Math.exp(-1/(t*SR)); let e = a*k; const end = Math.min(d.length,at+Math.floor(t*SR*7)); for (let i = at; i < end; i++) { d[i] += Math.sin((i-at)*w)*e*Math.min(1,(i-at)/110); e *= q; } } };
// шум через резонанс: пыль, вода, порох
const air = (d, f, q, t, a, at=0, f1=0, atk=0) => { let lo = 0, bd = 0, e = 1; const n = Math.min(d.length-at,Math.floor(t*SR*6)), k = Math.exp(-1/(t*SR)); for (let i = 0; i < n; i++) { const F = f1 ? f*Math.pow(f1/f,Math.min(1,i/(t*SR*3))) : f, g = 2*Math.sin(Math.PI*Math.min(.24,F/SR)), hi = nz()-lo-q*bd; bd += g*hi; lo += g*bd; d[at+i] += bd*a*e*(atk ? Math.min(1,i/(atk*SR)) : 1); if (!atk || i > atk*SR) e *= k; } };
const slide = (d, f0, f1, t, dec, a=1) => { let ph = 0; for (let i = 0; i < d.length; i++) { const s = i/SR; ph += TAU*(f1+(f0-f1)*Math.exp(-s/t))/SR; d[i] += Math.sin(ph)*Math.exp(-s/dec)*a; } };
const string = (d, f, br, s, k, a=1) => { const N = Math.max(2,Math.round(SR/f)), r = new Float32Array(N); let lp = 0; for (let i = 0; i < N; i++) { lp += (nz()-lp)*br; r[i] = lp; } let j = 0; for (let i = 0; i < d.length; i++) { const v = r[j], x = r[(j+1)%N]; d[i] += v*a; r[j] = (v*(1-s)+x*s)*k; j = (j+1)%N; } };
function makeSamples(done){
  const B = new Proxy({},{set(o,k,v){ done(k,v); return true; }});
  // инструменты марша: лютня, арфа, флейта, рожок, бубен, барабан
  B.lute = buf(1.3,d => { string(d,midi(62),.34,.5,.9915); string(d,midi(62)*1.003,.20,.5,.990,.5); ring(d,[[196,.05,.10]]); },2300,.004);
  B.harp = buf(2.0,d => { string(d,midi(74),.22,.42,.9945); ring(d,[[midi(74),.34,.16]]); },2300,.005);
  B.flute = buf(.95,d => { let ph = 0; for (let i = 0; i < d.length; i++) { const t = i/SR, e = Math.min(1,t/.055)*Math.exp(-Math.max(0,t-.24)/.13), v = 1+.006*Math.sin(TAU*5.2*t)*Math.min(1,t/.2); ph += TAU*midi(74)*v/SR; d[i] = e*(Math.sin(ph)+.16*Math.sin(ph*2)+.05*Math.sin(ph*3)); } air(d,1100,1.2,.05,.05,0,0,.03); },2300,.02);
  B.horn = buf(1.5,d => { let ph = 0; for (let i = 0; i < d.length; i++) { const t = i/SR, e = Math.min(1,t/.07)*Math.exp(-Math.max(0,t-.5)/.22); ph += TAU*midi(50)*(1+.004*Math.sin(TAU*4.8*t))/SR; d[i] = e*[1,.62,.40,.20,.09].reduce((s,a,k) => s+a*Math.sin(ph*(k+1))*(k ? Math.min(1,t/(.05+.03*k)) : 1),0); } },1300,.03);
  B.bass = buf(1.0,d => { string(d,midi(38),.14,.5,.9935); ring(d,[[midi(50),.10,.12]]); },1500,.005);
  B.drum = buf(.5,d => { slide(d,168,96,.02,.11); ring(d,[[232,.05,.25]]); air(d,560,1,.016,.4); },1600,.004);
  B.tom = buf(.7,d => { slide(d,118,62,.035,.17); air(d,300,1,.03,.4); },1200,.005);
  B.shak = buf(.13,d => { for (let i = 0; i < 12; i++) air(d,rnd(1300,1900),1,.003,rnd(.2,1),Math.floor(Math.random()*.05*SR)); },1900,.008);
  // бой
  B.pop = buf(.26,d => { slide(d,210,560,.035,.055); slide(d,420,1120,.03,.03,.22); },2000,.004);
  B.poof = buf(.42,d => { air(d,480,.9,.07,1,0,240,.012); slide(d,150,80,.05,.08,.4); },1600,.008);
  B.thump = buf(.3,d => { slide(d,150,58,.03,.08); air(d,420,1,.012,.3); },1300,.004);
  B.merge = buf(1.3,d => { [0,4,7,12].forEach((n,i) => ring(d,[[523*Math.pow(2,n/12),.24,.42],[1046*Math.pow(2,n/12),.08,.08]],Math.floor(i*.028*SR))); slide(d,170,420,.10,.12,.6); air(d,600,1,.06,.25,0,1400,.04); },2300,.006);
  B.bow = buf(.24,d => { string(d,196,.5,.5,.965); air(d,900,1,.022,.35,0,1500); },2100,.004);
  B.boom = buf(1.3,d => { slide(d,160,58,.05,.22); air(d,460,.9,.11,.8,0,190); },1500,.005);
  B.zap = buf(.32,d => { for (let i = 0; i < 24; i++) air(d,rnd(500,1400),1.1,.004,rnd(.3,1)*(1-i/28),Math.floor(i*.008*SR)); slide(d,640,240,.05,.07,.4); },1900,.004);
  B.ray = buf(.5,d => { ring(d,[[659,.10,.6],[988,.08,.4]]); slide(d,980,494,.07,.09,.35); },2100,.006);
  B.glug = buf(.3,d => { slide(d,260,520,.03,.05); const e = new Float32Array(d.length); slide(e,340,690,.025,.04,.7); for (let i = 0; i < d.length-3000; i++) d[i+3000] += e[i]; },1800,.004);
  B.blade = buf(.2,d => { air(d,900,.9,.03,1,0,1700,.012); ring(d,[[1180,.03,.10]]); },2000,.008);
  B.splash = buf(.7,d => { air(d,420,.7,.12,1,0,1000,.05); slide(d,300,150,.08,.12,.3); },1700,.012);
  B.rocket = buf(.36,d => { air(d,420,.9,.06,1,0,900,.02); slide(d,130,240,.08,.08,.5); },1700,.01);
  B.song = buf(.8,d => { [0,4,7].forEach((n,i) => string(d.subarray(Math.floor(i*.03*SR)),midi(69+n),.24,.45,.988)); },2200,.005);
  B.smack = buf(.2,d => { ring(d,[[330,.02,1],[520,.014,.5]]); air(d,760,1.1,.014,.5); },2000,.004);
  B.squish = buf(.36,d => { slide(d,520,200,.04,.06); slide(d,210,430,.05,.09,.5); air(d,520,1,.03,.4); },1900,.005);
  B.froze = buf(1.1,d => { [880,1109,1319,1480].forEach((f,i) => ring(d,[[f,.14,.30]],Math.floor(i*.05*SR))); air(d,1400,.8,.12,.22,0,800,.06); },2100,.01);
  B.crack = buf(.4,d => { ring(d,[[420,.024,1],[660,.016,.6]]); air(d,1000,1,.014,.5); ring(d,[[500,.02,.6]],Math.floor(.05*SR)); ring(d,[[380,.03,.5]],Math.floor(.10*SR)); },2100,.004);
  B.crash = buf(1.4,d => { slide(d,130,52,.05,.2,.8); for (let i = 0; i < 16; i++) { const at = Math.floor(rnd(.0,.55)*SR); ring(d,[[rnd(120,420),rnd(.02,.05),rnd(.2,.6)]],at); air(d,rnd(400,900),1,.014,rnd(.1,.4),at); } },1700,.005);
  B.growl = buf(1.2,d => { let ph = 0; for (let i = 0; i < d.length; i++) { const t = i/SR; ph += TAU*(104+26*Math.sin(TAU*1.1*t)+5*Math.sin(TAU*17*t))/SR; d[i] = (Math.sin(ph)+.5*Math.sin(ph*2)+.25*Math.sin(ph*3))*Math.min(1,t/.12)*Math.exp(-Math.max(0,t-.4)/.22); } air(d,420,1.2,.2,.3,0,300,.1); },1300,.02);
  B.wind = buf(2.4,d => { air(d,380,.35,.55,1,0,620,.45); },1200,.05);
  B.gong = buf(2.4,d => ring(d,[[147,.60,.8],[220,.46,.5],[349,.30,.30],[440,.22,.18]]),1500,.008);
  // меню и награды
  B.coin = buf(.8,d => { ring(d,[[988,.05,.5]]); ring(d,[[1319,.18,.8],[1976,.05,.08]],Math.floor(.065*SR)); },2200,.005);
  B.tap = buf(.14,d => { ring(d,[[420,.020,1],[700,.012,.4]]); },1900,.003);
  B.no = buf(.25,d => { ring(d,[[220,.05,1],[294,.03,.3]]); },1400,.005);
  B.whoosh = buf(.5,d => air(d,340,.9,.10,1,0,1000,.08),1600,.015);
  B.fanf = buf(1.4,d => { [[50,0,.13],[54,.13,.13],[57,.26,.55]].forEach(([n,at,len]) => { let ph = 0; for (let i = Math.floor(at*SR); i < d.length; i++) { const t = i/SR-at, e = Math.min(1,t/.025)*Math.exp(-Math.max(0,t-len)/.12); ph += TAU*midi(n+12)/SR; d[i] += e*(Math.sin(ph)+.5*Math.sin(ph*2)+.25*Math.sin(ph*3)+.1*Math.sin(ph*4)); } }); },1500,.01);
}
function startSamples(){
  const add = (k, d) => { const b = new AudioBuffer({length:d.length, sampleRate:SR, numberOfChannels:1}); b.copyToChannel(d,0); SMP[k] = b; }; let ok = false;
  try { const src = 'const SR=44100,TAU=Math.PI*2;'+Object.entries({rnd,midi,nz,buf,ring,air,slide,string}).map(([k,f]) => 'const '+k+'='+f+';').join('')+makeSamples+';makeSamples((k,d)=>postMessage([k,d],[d.buffer]));', w = new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'}))); w.onmessage = e => { ok = true; add(...e.data); }; w.onerror = () => { if (!ok) makeSamples(add); }; } catch (e) { makeSamples(add); }
}
let woke = false; // звук собирается заранее, а включается только после касания
function initAudio(pre){
  try {
    if (!ac) { ac = new (window.AudioContext||window.webkitAudioContext)(); const co = ac.createDynamicsCompressor(), hp = ac.createBiquadFilter(), hs = ac.createBiquadFilter(), sh = ac.createWaveShaper(), cu = new Float32Array(1025); co.threshold.value = -14; co.ratio.value = 4; co.attack.value = .005; co.release.value = .2; hp.type = 'highpass'; hp.frequency.value = 60; hs.type = 'highshelf'; hs.frequency.value = 2600; hs.gain.value = -4; for (let i = 0; i < 1025; i++) { const x = i/512-1, a = Math.abs(x); cu[i] = Math.sign(x)*(a < .6 ? a : .6+.32*Math.tanh((a-.6)/.32)); } sh.curve = cu; co.connect(hp); hp.connect(hs); hs.connect(sh); sh.connect(ac.destination);
      sfxBus = ac.createGain(); musBus = ac.createGain(); sfxBus.connect(co); musBus.connect(co); const n = ac.sampleRate, ir = ac.createBuffer(2,Math.floor(n*1.9),n); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let lp = 0; for (let i = 0; i < q.length; i++) { const t = i/q.length; lp += (nz()-lp)*(.22-.15*t); q[i] = lp*Math.pow(1-t,3.2)*(i < n*.014 ? 0 : 1); } } const cv = ac.createConvolver(); cv.buffer = ir; rev = ac.createGain(); rev.gain.value = .9; rev.connect(cv); cv.connect(co); applyVol(); }
    if (pre) return; woke = true; if (ac.state !== 'running') { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); }
  } catch (e) { ac = null; }
}
const duck = t => { if (!ac || !save.mus) return; const g = musBus.gain, n = ac.currentTime; g.cancelScheduledValues(n); g.setTargetAtTime(.08,n,.06); g.setTargetAtTime(.5,n+t,.4); };
function applyVol(){ if (!ac) return; sfxBus.gain.value = save.sfx ? 1 : 0; musBus.gain.cancelScheduledValues(0); musBus.gain.value = save.mus ? .5 : 0; }
const lastAt = {};
// r — высота, p — слева/справа, w — эхо двора, d — задержка, gap — не чаще
function play(name, vol=1, o={}){ if (!ac || !woke || !SMP[name] || !(o.mus ? save.mus : save.sfx)) return; const now = ac.currentTime; if (o.gap) { if (now-(lastAt[name]||-9) < o.gap) return; lastAt[name] = now; } const s = ac.createBufferSource(), g = ac.createGain(), t = Math.max(now,(o.t||now)+(o.d||0)); s.buffer = SMP[name]; s.playbackRate.value = o.r||1; g.gain.value = vol; s.connect(g); let n = g; if (o.p && ac.createStereoPanner) { n = ac.createStereoPanner(); n.pan.value = clamp(o.p,-.8,.8); g.connect(n); } n.connect(o.mus ? musBus : sfxBus); if (o.w) { const w = ac.createGain(); w.gain.value = o.w*(o.mus ? .7 : 1); n.connect(w); w.connect(rev); } s.start(t); if (o.cut) { g.gain.setValueAtTime(vol,t+o.cut); g.gain.exponentialRampToValueAtTime(.0008,t+o.cut+.1); s.stop(t+o.cut+.12); } }
const note = (n, b=74) => Math.pow(2,(n-b)/12), vary = (k=.06) => 1+(Math.random()*2-1)*k, SCALE = [62,66,69,71,74,78,81,83,86,90], pan = x => (x-195)/260;
const chord = (l, v, st, o={}) => l.forEach((n,i) => play(o.n||'harp',v,{r:note(n),d:(o.d||0)+i*st,w:.4}));
const sfx = {
  blow(){ play('whoosh',.30,{r:1.2*vary(.1)}); play('pop',.36,{r:.9*vary(.08)}); }, land(x){ play('thump',.44,{r:1.1*vary(.08),p:pan(x)}); play('poof',.20,{r:1.2*vary(.1),p:pan(x)}); play('harp',.12,{r:note(pick([74,78,81])),d:.03,w:.4}); },
  fuse(rank, chain, x){ play('merge',.42,{r:note(SCALE[Math.min(9,chain+rank-2)],69),p:pan(x)*.6,w:.35}); play('thump',.6); play('poof',.26,{r:.9}); chord([0,2,4].map(k => SCALE[Math.min(9,chain-1+k)]+12),.14,.05,{d:.07}); if (chain > 2) play('horn',.16,{r:note(SCALE[Math.min(9,chain-1)],50+12),d:.05,w:.4}); if (rank > 3) play('fanf',.18,{d:.12,w:.4}); },
  pick(){ play('pop',.26,{r:1.2*vary(.06)}); play('tap',.3); }, nopair(){ play('no',.34); }, poor(){ play('no',.30,{r:.86}); play('tap',.2,{r:.7,d:.09}); },
  shot(i, x){ const o = {p:pan(x),gap:.045}; if (i === 0) play('bow',.17,{r:vary(.1),...o}); else if (i === 1) { play('boom',.14,{r:1.7*vary(.08),...o}); } else if (i === 2) play('zap',.14,{r:vary(.12),...o}); else if (i === 3) play('ray',.11,{r:vary(.05),w:.3,...o}); else if (i === 4) play('glug',.17,{r:vary(.1),...o}); else if (i === 5) play('blade',.15,{r:vary(.12),...o}); else if (i === 6) play('splash',.22,{r:vary(.08),...o}); else if (i === 7) play('coin',.05,{r:.8*vary(.08),...o}); else if (i === 8) play('song',.13,{r:pick([1,1.122,1.335]),...o}); else if (i === 10) play('rocket',.13,{r:1.1*vary(.1),...o}); else play('pop',.13,{r:1.3*vary(.14),...o}); },
  hit(x){ play('smack',.12,{r:1.1*vary(.16),p:pan(x),gap:.05}); }, boomlet(x){ play('boom',.26,{r:1.25*vary(.1),p:pan(x),gap:.05}); },
  kill(x, n){ play('squish',.26,{r:vary(.14),p:pan(x),gap:.03}); play('poof',.18,{r:1.1*vary(.1),p:pan(x),gap:.05}); play('harp',.08,{r:note(SCALE[n%10]+12),w:.4,gap:.06}); }, freeze(x){ play('froze',.26,{p:pan(x),w:.4}); }, chip(){ play('crack',.42,{r:1.1*vary(.1)}); }, free(){ play('crack',.44,{r:.85,w:.3}); play('pop',.3,{r:.9,d:.05}); },
  burn(){ play('whoosh',.45); play('drum',.4,{d:.05}); play('boom',.62,{d:.36,w:.35}); play('crash',.24,{d:.38,w:.3}); }, leak(){ duck(1); play('crash',.62,{w:.3}); play('gong',.30,{r:1.1,w:.5}); }, white(){ duck(.4); play('fanf',.42,{w:.5}); play('tom',.6); play('tom',.5,{d:.13,r:1.2}); play('tom',.6,{d:.26,r:1.4}); chord([74,78,81,86,90],.16,.05,{d:.26}); }, cool(){ play('poof',.24,{r:.7,w:.4}); play('no',.16,{r:.8}); },
  drum(){ for (let i = 0; i < 9; i++) play('drum',.2+.05*i,{d:i*.058,r:1.1+.03*i,w:.2}); },
  boss(){ duck(1.8); play('gong',.52,{w:.6}); play('growl',.5,{d:.35,w:.4}); [38,38,41].forEach((n,i) => play('horn',.42,{r:note(n+12,50),d:.1+i*.32,w:.5})); play('tom',.7,{d:.1,w:.3}); play('tom',.7,{d:.42,w:.3}); play('tom',.8,{d:.74,r:.9,w:.3}); }, half(){ duck(.8); play('growl',.55,{r:1.25,w:.4}); play('crash',.3,{r:1.1}); }, skill(){ play('growl',.28,{r:1.4*vary(.1),w:.4}); }, stomp(){ play('boom',.45,{r:.9,w:.3}); play('thump',.6,{r:.8}); },
  bossdie(){ duck(2); play('crash',.6,{r:.8,w:.4}); for (let i = 0; i < 5; i++) play('poof',.3,{r:rnd(.7,1.2),d:.06+i*.1,p:rnd(-.6,.6)}); play('boom',.6,{w:.4}); play('fanf',.42,{d:.5,w:.5}); [[62,66,69],[67,71,74],[69,73,76],[74,78,81,86]].forEach((c,i) => c.forEach(n => play('harp',.17,{r:note(n),d:.5+i*.17,w:.6}))); },
  wave(){ play('horn',.24,{r:note(62,50),w:.4}); play('horn',.24,{r:note(69,50),d:.16,w:.4}); play('drum',.3,{d:.16}); }, coin(i=0){ play('coin',.17,{r:vary(.03)*(1+.03*(i%6)),w:.3,gap:.04}); }, spark(){ play('tap',.06,{r:1.5*vary(.12),gap:.05}); }, click(){ play('tap',.44,{r:vary(.05)}); play('pop',.14,{r:1.3}); }, open(){ play('whoosh',.24,{r:1.1}); play('lute',.14,{r:note(74,62),d:.06,w:.4}); }, buy(){ play('coin',.24); chord([74,78,81,86],.20,.06,{d:.1}); play('merge',.24,{d:.1,w:.4}); }, pickcard(){ play('merge',.34,{w:.4}); play('fanf',.16,{r:1.12,w:.4}); },
  over(){ duck(2.4); play('crash',.34,{r:.8,w:.4}); [69,66,64,62].forEach((n,i) => play('horn',.26,{r:note(n-12,50),d:.3+i*.3,w:.6})); play('tom',.5,{d:1.5,w:.4}); }, best(){ play('fanf',.4,{w:.5}); chord([74,78,81,86,90,93],.18,.07,{d:.25}); }, light(){ play('fanf',.30,{w:.5}); play('drum',.4); play('drum',.4,{d:.13,r:1.1}); play('tom',.6,{d:.26}); }, letter(i){ play('thump',.55,{r:1-.02*i}); play('crack',.14,{r:.8}); play('harp',.20,{r:note(SCALE[i%10]),w:.5}); }, storm(){ play('wind',.6,{w:.3}); }
};
/* ---- музыка: походный марш; на боссах он темнеет ---- */
const CH = {d:[38,62,66,69],c:[36,60,64,67],g:[43,62,67,71],b:[35,62,66,71],e:[40,64,67,71],a:[33,61,64,69],D:[38,62,65,69],B:[34,62,65,70],A:[33,61,64,69],G:[43,62,67,70],C:[36,60,64,67]};
const TUNE = s => s.split(',').map(b => b.split(' ').map(Number)), SONG = 'ddcgdbeadgcgbgadbgdabgeadcgdgaga';
const MEL = TUNE('74 0 78 79 81 0 78 0,76 0 74 71 69 0 0 0,72 0 76 79 76 0 72 0,74 0 71 0 67 0 69 71,74 0 78 79 81 0 83 81,78 0 76 78 74 0 0 0,76 0 79 78 76 0 71 0,73 0 76 0 69 0 0 0,74 0 78 79 81 0 78 0,83 0 81 79 78 0 0 0,79 0 76 72 76 0 79 0,79 0 74 0 71 0 0 0,78 0 81 0 86 0 85 83,83 0 81 79 78 0 79 0,81 0 79 78 76 0 73 0,74 0 0 0 74 0 0 0,83 0 0 81 78 0 74 0,79 0 0 78 74 0 71 0,78 0 0 76 74 0 69 0,76 0 78 0 76 0 0 0,83 0 0 85 86 0 83 0,83 0 79 0 74 0 79 0,78 0 79 0 83 0 79 0,81 0 0 0 73 76 79 0,86 0 81 0 78 0 81 0,84 0 79 0 76 0 79 0,83 0 79 0 74 0 79 0,81 0 0 78 74 0 0 0,79 0 83 0 86 0 83 0,85 0 81 0 76 0 79 0,78 0 76 0 74 0 71 0,73 0 74 0 76 0 0 0');
const BSONG = 'DDBADDGABCDDGBAA', BMEL = TUNE('74 0 0 74 77 0 76 74,69 0 0 0 74 0 72 0,70 0 74 0 77 0 74 0,73 0 0 0 69 0 73 0,74 0 0 74 77 0 81 0,80 0 81 0 77 0 74 0,79 0 77 0 74 0 70 0,76 0 73 0 69 0 0 0,82 0 0 81 77 0 74 0,79 0 0 77 76 0 72 0,77 0 0 76 74 0 69 0,74 0 77 0 81 0 0 0,82 0 79 0 74 0 79 0,81 0 77 0 74 0 77 0,79 0 76 0 73 0 76 0,81 0 0 0 69 71 73 0');
// st: mood — 0 меню, 1 бой, 2 босс, 3 ярость; level — сколько слоёв играет
function music(st){ if (!ac || !save.mus || ac.state !== 'running') return; if (beatAt < ac.currentTime-.3) beatAt = ac.currentTime+.08; const sp = [.236,.202,.186,.172][st.mood]; while (beatAt < ac.currentTime+.24) { playBeat(st,beatAt,sp); beat++; beatAt += sp; } }
function playBeat(st, t, sp){ const i = beat%8, bar = Math.floor(beat/8), boss = st.mood === 2, key = boss ? 1 : Math.pow(2,[0,2,-3,5][Math.floor(bar/64)%4]/12), m = (n, v, o={}) => play(n,v*vary(.12),{mus:1,t:t+(o.sw||0),...o,r:(o.r||1)*(o.x ? 1 : key)}), L = st.level;
  if (boss) { const c = CH[BSONG[bar%16]], n = BMEL[bar%16][i]; if (i%4 === 0) m('bass',i ? .46 : .62,{r:note(c[0],38),cut:.32}); if (i === 6) m('bass',.40,{r:note(c[0]+12,38),cut:.2}); if (i === 0 || i === 3 || i === 6) m('tom',[.55,,,.36,,,.44][i],{x:1,r:i === 6 ? 1.25 : 1,w:.2}); if (i === 4) m('drum',.34,{x:1,w:.2}); m('lute',i%2 ? .10 : .17,{r:note(c[1+(i+bar)%3],62),p:i%2 ? .3 : -.3}); if (n) { m('horn',.30,{r:note(n-12,50),w:.4}); if (L > 1) m('flute',.12,{r:note(n),w:.4,p:.25}); } if (i%2 === 0) m('shak',.12,{x:1,p:.4}); return; }
  const c = CH[SONG[bar%32]], n = MEL[bar%32][i], calm = !st.mood, B = bar%32 > 15;
  if (calm) { if (i%4 === 0) m('bass',i ? .20 : .30,{r:note(c[0]+(i ? 7 : 0),38)}); m('harp',i%2 ? .09 : .13,{r:note(c[[1,2,3,2,1,3,2,3][i]]+(i === 5 ? 12 : 0)),p:.2,w:.4}); if (n) m(B ? 'lute' : 'flute',B ? .22 : .20,{r:note(n,B ? 62 : 74),w:.5}); if (i === 0 && bar%4 === 0) m('drum',.16,{x:1,w:.3}); return; }
  if (i%4 === 0) m('bass',i ? .46 : .58,{r:note(c[0]+(i && bar%2 ? 7 : 0),38),cut:.32}); if (i%2) for (let k = 1; k < 4; k++) m('lute',.10,{r:note(c[k],62),p:.28,d:k*.007,cut:.16});
  if (i === 0 || i === 4) m('drum',i ? .30 : .40,{x:1}); if (L > 0) { if (i === 3 || i === 6 || (i === 7 && bar%4 === 3)) m('drum',.18,{x:1,r:1.35}); m('shak',i%2 ? .13 : .07,{x:1,p:-.3}); } if (L > 1 && i%2 === 0) m('harp',.08,{r:note(c[1+(beat>>1)%3]+12),p:-.4,w:.4}); if (L > 2 && i === 0) m('tom',.34,{x:1});
  if (n) { m(B ? 'flute' : 'lute',B ? .25 : .30,{r:note(n,B ? 74 : 62),w:.35,p:.08}); if (st.mood === 3) { m('horn',.17,{r:note(n-12,50),w:.4,p:-.2}); m('harp',.12,{r:note(n+12),w:.4}); } else if (L > 1 && !B) m('flute',.09,{r:note(n),w:.4,p:-.2}); } if (L > 1 && i === 0 && bar%2 === 0) m('horn',.09,{r:note(c[1],50),w:.5}); if (st.mood === 3 && i%2 === 0) m('tom',.26,{x:1,r:1.2}); }
