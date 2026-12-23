/* ================= РИСОВАНИЕ КАДРА ================= */
const alignR = (a, b) => { const c = V.cross(a,b), s = hypot(...c), d = V.dot(a,b); return s < 1e-4 ? (d > 0 ? M3.id() : M3.axis([1,0,0],PI)) : M3.axis(c.map(v => v/s),atan2(s,d)); };
let sunT = [0,1,0];
// тень на столе или на вареве от предмета, который висит в воздухе
function shade(p, r, k=1){ const l = local(p); let y = TBY, h = l[1]-y; let x = l[0]-sunT[0]/sunT[1]*h, z = l[2]-sunT[2]/sunT[1]*h; if (hypot(x,z) < 1.05) { y = LQY; h = l[1]-y; x = l[0]-sunT[0]/sunT[1]*h; z = l[2]-sunT[2]/sunT[1]*h; } if (h < 0 || z < -4.2) return; const s = proj(world(x,y,z)), q = r*s.k*(1.15+h*.32); quadP(SHAD,s.x,s.y,q*.82,0,ZERO,k*.62/(1+h*.55),0,1.25); }
const TBY = -.42;
function drawFloats(){ for (const f of floats) { const n = f.n.slice(0,3), s = f.s, hc = s*.15-f.dp*POT.r+(.05*f.bob*sin(f.t*9)+.010*sin(time*1.7+f.rz*3))*POT.r, dn = V.dot(f.pv,n), w = world(f.r*cos(f.an),LQY,f.r*sin(f.an)), p = V.add(w,UP,hc-s*(f.n[3]-dn)); const R = M3.mul(M3.axis(UP,f.rz+f.an*.7),M3.mul(M3.axis([1,0,0],f.tl+.03*sin(time*1.3+f.rz)+.2*f.bob*sin(f.t*8)),alignR(n,UP))), u = M3.tp(R,UP), hp = V.dot(V.add(p,w,-1),UP); f.sc = proj(w);
    drawFruit({f:f.f,p,R,s,pv:f.pv,c:[...f.c.slice(-3),[-u[0],-u[1],-u[2],hp/s-V.dot(f.pv,u)]],seed:f.seed,side:f.side,sh:.8}); } }
const BASIL = [...Array(9)].map((_,i) => ({x:-1.42+rnd(-.26,.26),z:-2.62+rnd(-.22,.22),y:rnd(.12,.52),a:i*2.4,t:rnd(.35,1.05),s:rnd(46,66),q:rnd(0,6)}));
function drawBasil(){ for (const b of BASIL) { const w = .09*sin(time*1.1+b.q)+shake*.006, R = M3.mul(M3.axis([1,0,0],PI/4),M3.mul(M3.axis([0,1,0],b.a),M3.axis([1,0,0],-b.t+w))); drawFruit({f:'mint',p:world(b.x,b.y,b.z),R,s:b.s,pv:[0,-.7,0],seed:b.q*.1}); } }
const FIRE = {k:3,a:lin('#ffd23a'),b:lin('#e0220c'),c:[1.6,.6,.1]};
function draw(){
  frameN++; LIGHT.uBo = scene.soup.map(v => v*scene.dim); sunT = TBL(LIGHT.uSun); gl.bindFramebuffer(gl.FRAMEBUFFER,SC.fb); gl.viewport(0,0,SC.w,SC.h); gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); drawScene();
  const D = scene.dim, dim = D < .98 ? ({...LIGHT,uSunC:LIGHT.uSunC.map(v => v*(.25+.75*D)),uSky:LIGHT.uSky.map(v => v*(.35+.65*D))}) : null, L0 = LIGHT; if (dim) LIGHT = dim;
  for (const i of items) if (i.t > 0 && i.p) shade(i.p,i.s); for (const b of bits) shade(b.p,b.s*.75,.8); if (boss && boss.st !== 'in') shade(boss.p,130,.8);
  for (const f of floats) if (f.sc) { const k = max(0,1-f.dp*3); quadP(SHAD,f.sc.x+3,f.sc.y+5,f.s*f.sc.k*1.35,0,ZERO,.42*k,0,1.25); }
  flushP(); fruitBegin(W,H); drawGoat(); drawBasil(); drawFloats();
  for (const f of floats) if (f.sc && f.dp < .1) quadP(RING,f.sc.x,f.sc.y+f.s*.03,f.s*f.sc.k*(1.02+.06*sin(time*2+f.rz)),0,[1,.85,.6],.10,0,1.32,.10); if (floats.length) flushP();
  drawParts(true); fruitBegin(W,H);
  if (boss) drawBoss(boss);
  for (const i of items) { if (i.t < 0 || !i.p) continue; const pw = i.pw ? .16+.10*sin(time*9) : 0; drawFruit({f:i.f,p:i.p,R:i.R,s:i.s,seed:i.seed,q:i.q,c:i.gash,hi:i.pw ? {cool:[.2,.8,1.1],x2:[1.1,.9,.2],fire:[1.2,.4,.1],garl:[.9,.9,.8]}[i.pw].map(v => v*pw*2) : i.nest ? [.12,.02,0] : undefined}); }
  for (const b of bits) drawFruit({f:b.f,p:b.p,R:b.R,s:b.s*(b.sc||1),c:b.c,pv:b.pv,seed:b.seed,side:b.side});
  drawParts(false);
  for (const l of lines) { const k = 1-l.t/.22, c = proj(l.p), a = atan2(l.d.y,l.d.x); quadP(SLASH,c.x,c.y,15*k+4,a,[3,2.8,2.5],k,0,l.l*(.7+.5*(1-k))/(15*k+4)); quadP(GLOW,c.x,c.y,l.l*.36,0,l.c.map(v => v*1.4+.1),k*k*.42,0,1); } flushP();
  const st = fire > 0 ? FIRE : F().st; if (trail.length > 1) drawTrail(trail,(F().w > 10 ? 12 : 8.5)+(fire > 0 ? 4 : 0),st,min(1.6,.25+chain*.05+(goatT > 0 ? .6 : 0)));
  LIGHT = L0; finishScene(); ui(); }
function ui(){ btns = []; if (shot) shareCard(); else if (view) { view === 'shop' ? shop() : view === 'book' ? book() : view === 'faces' ? faces() : day(); drawWords(); } else { if (state === 'home' || state === 'intro' && stT > 1.6) { if (state === 'intro') logo(195,H*.315,1,stT-1.6); else home(); } hud(); drawWords(); if (state === 'ask') ask(); if (state === 'over') over(); }
  if (testAd) { fillR(195,H/2,W+4,H+4,'#0a0d14',.94); txt('TEST AD',195,H*.44,30,{c:WHT}); txt(ceil(testAd.t),195,H*.52,40,{c:LEM}); btns = []; } if (dimK > 0) fillR(195,H/2,W+4,H+4,'#07120f',dimK); flushUI(); }
let dimK = 1;

/* ================= ПАЛЕЦ ================= */
const at = e => { const r = glc.getBoundingClientRect(); return {x:(e.clientX-r.left)/S+195-W/2,y:(e.clientY-r.top)/S,on:1}; };
const hitB = p => { for (let i = btns.length-1; i >= 0; i--) { const b = btns[i]; if (p.x+OX() > b.x-4 && p.x+OX() < b.x+b.w+4 && p.y > b.y-4 && p.y < b.y+b.h+4) return b; } return null; };
function down(e){ unlock(); const p = at(e); if (testAd) return; if (state === 'intro') { if (stT > .25) endIntro(); return; } press = hitB(p); if (press) { sfx.touch(); return; } if (view) return; ptr = p; trail = [{x:p.x,y:p.y,f:1,t:performance.now()}]; }
function move(e){ if (press || !ptr) return; const p = at(e), a = ptr, l = hypot(p.x-a.x,p.y-a.y); if (l < 3) return; const now = performance.now(); trail.push({x:p.x,y:p.y,f:1,t:now}); if (trail.length > 26) trail.shift(); ptr = p;
  // чистый взмах вверх или вниз листает ленту и разрезом не считается
  let q = trail[0]; for (const t of trail) if (now-t.t < 90) { q = t; break; } const dx = p.x-q.x, dy = p.y-q.y; if (abs(dy) > abs(dx)*2.1 && abs(dy) > 14) return; if (l > 6 && now-wT > 130) { wT = now; sfx.whoosh(min(1,l/40)); } swipe(a,p); }
let wT = 0; function up(e){ const b = press; press = null; if (b) { const p = at(e), h = hitB(p); if (h && h.k === b.k && h.x === b.x) b.fn(); } if (ptr) ptr = null; }
wrap.addEventListener('pointerdown',e => { e.preventDefault(); down(e); }); wrap.addEventListener('pointermove',move); addEventListener('pointerup',up); addEventListener('pointercancel',() => { press = null; ptr = null; }); wrap.addEventListener('contextmenu',e => e.preventDefault());

/* ================= РАЗМЕР, ЦИКЛ, ЗАПУСК ================= */
let rsT = 0; function resize(){ const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return; W = max(390,760*w/h); S = w/W; H = h/S; DPR = min(3,devicePixelRatio||1); glc.width = round(w*DPR); glc.height = round(h*DPR); makeScene(); if (BK) { BK.free(); if (BK2) { BK2.free(); BK2 = null; scene.flip = 0; thm = flipQ ? flipQ.i : thm; flipQ = null; } BK = bakeTheme(thm); setLook(); } }
addEventListener('resize',() => { clearTimeout(rsT); rsT = setTimeout(resize,120); });
let last = 0, slow = 0, fastN = 0, live = 0; function frame(now){ requestAnimationFrame(frame); if (!live || document.hidden) { last = now; return; } const raw = (now-last)/1000; last = now; const dt = min(.05,max(.001,raw)); time += dt;
  // если телефону тяжело, картинка становится чуть мягче, а скорость остаётся
  if (stT > 2 && shRow >= SHC && raw > .0225 && raw < .2) slow += raw; else slow = max(0,slow-raw*.6); if (slow > 1.6 && quality > .5) { quality = quality > .75 ? .68 : .5; slow = -1.5; makeScene(); }
  if (state === 'intro') { introStep(stT); if (stT > INTRO) endIntro(); } dimK = max(0,dimK-dt*2.4); for (const p of trail) p.f = clamp(1-(now-p.t)/(ptr ? 260 : 190)); while (trail.length && trail[0].f <= 0) trail.shift(); step(dt); demo = max(0,demo-dt); if (shRow < SHC && frameN%2) stepSheet(); draw(); }
function endIntro(){ intro = 0; introN = 9; if (flipQ && !BK2) { BK2 = bakeTheme(flipQ.i); } goat.blink = 0; try { sessionStorage.setItem('slicegoat','1'); } catch (e) {} goHome(); }
const need1 = ['orange','lemon','goat','leaf','kiwi','tomato','fig'], ORDER = ['noise','goat','cells','orange','lemon','leaf','kiwi','tomato','fig','coin','avocado','onion','cucumber','beet','carrot','peach','pear','cabbage','pepper','eggplant','pome','apple','chili','star','garlic','nest','passion','dragon','corn','pumpkin','artichoke','coconut','romanesco','shroom','ball','pod','jar'];
function boot(){ startForge(ORDER); startSound(); makeAtlas(); bakeP = prog(FULLV,BAKEF,true); yardP = prog(FULLV,YARDF,true); bgP = prog(FULLV,BGF,true); partP = prog(PV,PF,true); trailP = prog(TV,TF,true); downP = prog(FULLV,DOWNF,true); blurP = prog(FULLV,BLURF,true); postP = prog(FULLV,POSTF,true); uiP = prog(UV_,UF_(),true); goatP = prog(FV(1),GOATF,true); for (const k of ['citrus','tomato','kiwi','fig','leaf']) fruitProg(k); let rest = 0;
  const ks = [...new Set(['tomato','kiwi','fig','onion','nest','carrot','pear','peach','ball','pod','chili','beet','pepper',...Object.values(FR).map(f => f.k),'jar'])], t0 = performance.now(); const wait = () => { if (N3 && C3 && !rest && [goatP,bgP,bakeP,yardP].every(p => p.ready())) { rest = 1; ks.forEach(fruitProg); } const ok = rest && need1.every(k => MESH[k]) && [partP,trailP,downP,blurP,postP,uiP].every(p => p.ready()) && ['citrus','leaf'].every(k => fruitProg(k).ready()); if (!ok) return setTimeout(wait,25); start(); }; wait(); }
function start(){ const first = (() => { try { return !sessionStorage.getItem('slicegoat'); } catch (e) { return true; } })(); thm = first ? 3 : homeTheme(); resize(); BK = bakeTheme(thm); setLook(); live = 1; last = performance.now(); if (first) { state = 'intro'; intro = 1; stT = 0; goat.blink = 1; } else goHome(); requestAnimationFrame(frame); const l = document.getElementById('load'); l.style.opacity = 0; setTimeout(() => l.remove(),400); }
document.addEventListener('visibilitychange',() => { if (document.hidden) { quiet(1); ptr = null; press = null; } else { quiet(0); last = performance.now(); } });
boot();
