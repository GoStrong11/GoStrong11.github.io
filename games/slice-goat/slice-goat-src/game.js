/* ================= СОХРАНЕНИЕ ================= */
const save = {best:0, coins:0, eq:0, own:[0], book:[], beat:[], sfx:1, mus:1, runs:0, xp:0, day:0, streak:0, spin:0, tasks:null, long:0};
try { Object.assign(save,JSON.parse(localStorage.getItem('slicegoat1')||'{}')); } catch (e) {}
const store = () => { try { localStorage.setItem('slicegoat1',JSON.stringify(save)); } catch (e) {} };
const buzz = n => { try { if (navigator.vibrate) navigator.vibrate(n); } catch (e) {} };

/* ================= РЕКЛАМА =================
   Приложение создаёт window.GameAds = { showRewarded(cb){ ... cb(true|false) } }. Пока его нет, показывается заглушка. */
let testAd = null;
const Ads = { rewarded(cb){ const a = window.GameAds; let done = false; const once = v => { if (!done) { done = true; cb(!!v); } }; if (a && a.showRewarded) { try { a.showRewarded(once); } catch (e) { once(false); } } else testAd = {t:3, cb:once}; } };

/* ================= РЕЦЕПТЫ: имя, что нужно, цвет варева ================= */
const REC = [
  ['LEMONADE',{lemon:4},'#e8c63a','#f7e88a'],['SALSA',{tomato:5,onion:2},'#c93a1c','#e8803a'],['FRUIT SALAD',{orange:3,kiwi:4},'#e8a02c','#a8c23a'],['PINK LEMONADE',{blood:4,lemon:3},'#e0506a','#f7a0a0'],
  ['GUACAMOLE',{avocado:5,lime:4},'#8fa83a','#c4d06a'],['SUNNY JUICE',{orange:4,peach:4},'#f09a24','#f7c45a'],['BORSCHT',{beet:4,carrot:3,cabbage:2},'#a01c48','#d2507a'],['PEAR PIE',{pear:5,apple:4},'#d8b45a','#f0dc96'],
  ['RATATOUILLE',{eggplant:3,tomato:4,pepper:3},'#b8481c','#e09a3a'],['FIG JAM',{fig:5,plum:4},'#6a1c3a','#a83a5a'],['GREEN SMOOTHIE',{kiwi:5,cucumber:3,lime:2},'#7aa82c','#b8d86a'],['GAZPACHO',{tomato:5,pepper:3,cucumber:2},'#d04a24','#f08a4a'],
  ['PUMPKIN SOUP',{pumpkin:4,carrot:4,garlic:2},'#e0801c','#f7b85a'],['COLESLAW',{cabbage:5,carrot:3,apple:2},'#c8a0c4','#efd6d8'],['TROPIC PUNCH',{passion:4,star:4,coconut:2},'#f0a81c','#fbd96a'],['GRENADINE',{pome:5,blood:5},'#a00c24','#e0405a'],
  ['CORN CHOWDER',{corn:5,onion:3,pepper:2},'#ecc34a','#fae6a0'],['DRAGON BOWL',{dragon:5,kiwi:3,coconut:2},'#e03a80','#f7a0c4'],['HOT SAUCE',{chili:6,garlic:3,tomato:2},'#c81c0c','#f05a1c'],['GREEN CURRY',{romanesco:4,eggplant:3,lime:3},'#8aa43c','#c4cc70'],
  ['GARDEN STEW',{artichoke:4,shroom:3,carrot:4},'#a07a3a','#d0b06a'],['RADISH MIX',{radish:6,cabbage:3,garlic:2},'#d85a90','#f0b0c8'],['ROYAL PUNCH',{pome:4,passion:4,star:3},'#c03040','#f0a040'],['GRAND FEAST',{artichoke:3,dragon:3,pumpkin:3,corn:3},'#c8702c','#f0b45a']
];
// как плод летит: axial — режется вдоль сердцевины красивее; long — длинный
const AXIAL = {kiwi:1,fig:1,avocado:1,cabbage:1,dragon:1,pear:1,apple:1,shroom:1,garlic:1,romanesco:1,peach:1,plum:1,pome:1,nest:1};
const EXTRA = ['lemon','orange','tomato','apple','kiwi','lime','onion','peach','pear','carrot','beet','pepper','eggplant','fig','cabbage','avocado','pome','passion','dragon','corn','pumpkin','artichoke','coconut'];

/* ================= СОСТОЯНИЕ ИГРЫ ================= */
let state = 'load', stT = 0, view = null, viewT = 0, score = 0, shown = 0, stage = 0, earned = 0, miss = 0, revs = 0, chain = 0, items = [], bits = [], floats = [], words = [], cues = [], coinsFly = [], btns = [];
let ptr = null, trail = [], stroke = null, freeze = 0, slowT = 0, slowK = 1, shake = 0, shx = 0, shy = 0, aberr = 0, meal = null, need = {}, waveT = 0, safe = 0, goatM = 0, goatT = 0, goatShow = 0, x2 = 0, fire = 0, cool = 0, garl = 0, dark = 0, ev = null, boss = null, run = {cuts:0,half:0,goat:0,boss:0,combo:0,meals:0}, bestSaid = 0, idle = 0, coinPop = 1, scorePop = 1, needPop = {}, sheetQ = [], hint = 0;
const cue = (t, fn) => cues.push({t,fn}), F = () => FLAVORS[save.eq], T0 = () => max(TUNE.flightMin,TUNE.flight*(1-TUNE.speedUp*stage))*(F().fl||1);
const setLook = () => { LIGHT = lightOf(TH[thm]); };

/* ---- бросок: точка вылета, вершина дуги, точка падения в котёл ---- */
const rdy = f => MESH[FR[f].m] && fruitProg(FR[f].k).ready(); // готов ли плод к показу: пока видеокарта собирает его вид, летят другие
function toss(f, o={}){
  if (!rdy(f)) f = any(EXTRA.filter(rdy))||'lemon'; const fr = FR[f], T = o.T||T0()*rnd(.94,1.06), ax = o.ax === undefined ? rnd(75,315) : o.ax, ay = (o.ay === undefined ? rnd(.25,.42) : o.ay)*H, x0 = o.x0 === undefined ? clamp(ax+rnd(-90,90),20,370) : o.x0, a = o.a === undefined ? rnd(0,TAU) : o.a, br = rnd(0,.55);
  const L = o.L||unproj(x0,H+90,-140), A = unproj(ax,ay,o.z === undefined ? rnd(-150,-50) : o.z), B = o.B||world(cos(a)*br,LQY,sin(a)*br*.8), hL = V.dot(L,UP), hA = V.dot(A,UP), hB = V.dot(B,UP), g1 = sqrt(2*max(1,hA-hL)), g2 = sqrt(2*max(1,hA-hB)), G = pow((g1+g2)/T,2), T1 = g1/sqrt(G), lt = (v, h) => V.add(v,UP,-h);
  const long = fr.long, ax2 = AXIAL[f], ti = o.ti === undefined ? (long ? rnd(-1.2,1.2) : ax2 ? PI/2*any([1,-1])+rnd(-.4,.4) : rnd(-.42,.42)) : o.ti;
  const it = {f,t:-(o.d||0),T,T1,G,hA,l:lt(L,hL),m:lt(A,hA),n:lt(B,hB),p:L,s:fr.s*(o.k||1),ti,tx:rnd(.1,.55)*(ax2 ? -1 : 1),sp:rnd(.8,2.2)*any([-1,1])*(long ? .6 : 1),home:o.home,wb:rnd(0,9),seed:rnd(.1,.95),R:M3.id(),pw:o.pw,nest:f === 'nest',big:o.big,hp:o.hp||0,safe:o.safe,coin:o.coin,hang:o.hang,q:null,sq:0,ent:null,row:o.row};
  if (it.pw || it.nest) it.fxT = 0; items.push(it); if (!o.mute) cue(max(0,(o.d||0)+.02),() => sfx.toss()); return it;
}
const LQY = -.27;
function itemAt(it, t){ const u = t/it.T1-1, h = it.hA-.5*it.G*pow(t-it.T1,2), a = it.T1, b = it.T, l0 = (t-a)*(t-b)/(a*b), l1 = t*(t-b)/(a*(a-b)), l2 = t*(t-a)/(b*(b-a)); return [0,1,2].map(i => it.l[i]*l0+it.m[i]*l1+it.n[i]*l2+UP[i]*h); }

/* ---- чем заполнен этап ---- */
const EVENTS = ['RUSH','ONE LINE','WASP HOUR','LONG CUTS','BLACKOUT','GIANT','SKY FALL'];
const EVTXT = {'RUSH':'CUT EVERYTHING','ONE LINE':'ALL IN ONE CUT','WASP HOUR':'DO NOT TOUCH','LONG CUTS':'CUT ALONG','BLACKOUT':'FOLLOW THE LAMP','GIANT':'DICE IT','SKY FALL':'FROM THE TREE'};
let evN = 0, freeFoam = 0;
function startStage(n){
  stage = n; safe = 0; ev = null; meal = null; need = {}; waveT = .9; dark = 0; const c = (n-1)%4;
  if (c === 3) return startBoss();
  if (c === 2) { ev = {n:EVENTS[evN++%EVENTS.length],t:13,got:0}; if (ev.n === 'GIANT') ev.t = 8; card(ev.n,EVTXT[ev.n],null); sfx.event(); waveT = 1.35; if (ev.n === 'BLACKOUT') dark = 1; if (ev.n === 'GIANT') cue(.9,() => toss(any(['pumpkin','cabbage','pome']),{ax:195,ay:.36,z:90,T:2.6,k:1.75,big:1,hang:1,safe:1})); return; }
  // следующий ещё не сваренный рецепт, потом по кругу
  const lv = min(REC.length-1,floor((n-1)/4)*2+c+min(8,floor(save.book.length/3))); let i = n === 1 && !save.book.length ? 0 : -1; for (let k = 0; k < REC.length && i < 0; k++) { const j = (lv+k)%REC.length; if (!save.book.includes(j) && j <= lv+4) i = j; } if (i < 0) i = (lv+floor(rnd(0,5)))%REC.length;
  const R = REC[i], hard = min(1.6,.85+n*.035); meal = {i,n:R[0],a:lin(R[2]),b:lin(R[3]),bad:0}; for (const k in R[1]) need[k] = {n:ceil(R[1][k]*(n < 3 ? .75 : hard)),of:0,pop:0}; for (const k in need) need[k].of = need[k].n; card(R[0],null,Object.keys(need)); sfx.card(); needPop = {};
}
const left = () => { let s = 0; for (const k in need) s += max(0,need[k].n); return s; };
function pickFruit(){ const w = Object.keys(need).filter(k => need[k].n > items.filter(i => i.f === k && i.t < i.T*.8).length); if (w.length && random() < .78) return any(w); const pool = EXTRA.slice(0,min(EXTRA.length,5+stage*2)); return any(pool); }
function wave(){
  const st = stage, live = items.filter(i => !i.nest).length; if (ev) return eventWave(); if (boss) return; if (live > 5+st*.2) { waveT = .3; return; }
  const n = min(7,1+floor(random()*min(6,1.4+st*.42))), kind = random(); let d = 0; const nests = st >= TUNE.nestFrom && garl <= 0 && random() < min(.55,.16+st*.028)*F().ns ? 1+(st > 8 && random() < .35 ? 1 : 0) : 0;
  if (n >= 3 && kind < .30) { const y = rnd(.28,.38), a = rnd(-.05,.05); for (let i = 0; i < n; i++) toss(pickFruit(),{ax:lerp(62,328,n > 1 ? i/(n-1) : .5),ay:y+a*(i/(n-1)-.5)*2,x0:lerp(90,300,i/(n-1)),z:-110,T:T0(),d:0,row:1}); } // ряд для одного взмаха
  else if (n >= 3 && kind < .5) for (let i = 0; i < n; i++) toss(pickFruit(),{ax:lerp(70,320,i/(n-1)),ay:.40-.13*sin(i/(n-1)*PI),x0:195,d:i*.09}); // веер
  else for (let i = 0; i < n; i++) { toss(pickFruit(),{d}); d += rnd(.10,.34); }
  for (let i = 0; i < nests; i++) toss('nest',{d:rnd(0,.4),ax:rnd(80,310)});
  if (st > 2 && random() < .17 && !items.some(i => i.pw)) { const p = any(['cool','x2','fire','garl']); toss({cool:'cucumber',x2:'star',fire:'chili',garl:'garlic'}[p],{pw:p,d:.25}); }
  waveT = lerp(1.5,.36,min(1,st/15))+n*.09; if (stage === 1 && !save.runs) waveT = 1.5;
}
function eventWave(){ const e = ev.n; waveT = .8;
  if (e === 'RUSH') { toss(any(EXTRA.slice(0,16)),{T:T0()*.95,safe:1}); waveT = .19; }
  else if (e === 'ONE LINE') { const n = min(6,3+floor(stage/5)+floor(random()*2)), y = rnd(.27,.38), a = rnd(-.07,.07), f = pickFruit(); for (let i = 0; i < n; i++) toss(random() < .7 ? f : pickFruit(),{ax:lerp(58,332,i/(n-1)),ay:y+a*(i/(n-1)-.5)*2,x0:lerp(80,310,i/(n-1)),z:-110,T:T0()*1.08,row:n}); waveT = 1.7; }
  else if (e === 'WASP HOUR') { const n = 2+floor(random()*2); for (let i = 0; i < n; i++) toss('nest',{d:i*.12,ax:lerp(80,310,(i+random()*.6)/n)}); for (let i = 0; i < 2; i++) toss(pickFruit(),{d:rnd(0,.4)}); waveT = 1.35; }
  else if (e === 'LONG CUTS') { toss(any(['cucumber','carrot','corn','eggplant','chili']),{k:1.12,ti:rnd(.5,2.6),T:T0()*1.1}); waveT = .72; }
  else if (e === 'BLACKOUT') { for (let i = 0; i < 2; i++) toss(pickFruit(),{d:i*.2,T:T0()*1.15}); waveT = .95; }
  else if (e === 'SKY FALL') { const x = rnd(60,330); toss(any(['lemon','orange','lime','pear','apple','peach','plum']),{L:unproj(x,-60,60),ax:x,ay:-.085,z:62,T:T0()*.72}); waveT = .34; }
  else waveT = 9; }
function eventEnd(){ const e = ev; safe = 1; ev = null; dark = 0; for (const i of items) i.safe = 1; const c = e.got > 9 ? 1 : 0; word(e.got+' CUTS',195,H*.34,32,LEM,{t:1.3}); if (c) gain(c,195,H*.42); sfx.clear(); cue(1.6,() => startStage(stage+1)); }
function mealDone(){ safe = 1; for (const i of items) i.safe = 1; run.meals++; const nw = !save.book.includes(meal.i); if (nw) save.book.push(meal.i); store(); task('meal',1); scene.swirlT = 1; if (miss > 0 && stage < 5) { miss--; cue(.9,() => word('FOAM DOWN',195,H*.45,18,WHT,{t:1.1})); } word(nw ? 'NEW DISH' : 'TASTY',195,H*.30,40,nw ? LEM : ORA,{t:1.5}); score += 5+stage; sfx.clear(); buzz(40); const c = world(0,LQY+.1,0); for (let i = 0; i < 26; i++) em(DROP,V.add(c,[rnd(-190,190),rnd(-90,90),0]),[rnd(-200,200),rnd(300,700),rnd(200,500)],rnd(4,11),rnd(.7,1.2),mix3(meal.a,meal.b,random()),{g:1500,wet:1}); steam(18); const tip = (run.meals === 1 ? 4 : 0)+(nw ? 1 : 0); if (tip) gain(tip,195,H*.4); goat.joy = 1; goat.hopT = .5; const m = meal; meal = null; need = {}; cue(.5,() => { floats.forEach(f => f.sink = 1); }); cue(1.75,() => startStage(stage+1)); }

/* ---- разрез: плоскость проходит там, где прошёл палец ---- */
const axisOf = it => { const a = V.norm(M3.ap(it.R,[0,1,0])); return [a[0],-a[1]]; };
function hitTest(it, a, b){ // расстояние от отрезка пальца до плода на экране
  const c = proj(it.p), r = it.s*c.k; if (FR[it.f].long) { const x = axisOf(it), L = r*.95, n = 5; let m = 9e9; for (let i = 0; i < n; i++) { const t = (i/(n-1)*2-1)*L; m = min(m,segD({x:c.x+x[0]*t,y:c.y+x[1]*t},a,b)); } return {c,r,d:m,h:r*.40}; } return {c,r,d:segD(c,a,b),h:r*.88}; }
const segD = (p, a, b) => { const dx = b.x-a.x, dy = b.y-a.y, t = clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy+1e-6)); return hypot(p.x-a.x-dx*t,p.y-a.y-dy*t); };
// вошёл палец в плод и вышел (или прошёл мимо середины) — значит, разрезал
function crossing(q, w, a, b, reach){ const h = hitTest(w,a,b), inn = h.d < h.h+reach; if (inn && !q.ent) q.ent = {x:a.x,y:a.y}; if (!q.ent) return null; const dx = b.x-q.ent.x, dy = b.y-q.ent.y, l = hypot(dx,dy), e = q.ent; if (l < 5) { if (!inn) q.ent = null; return null; } if (inn && (h.c.x-b.x)*dx+(h.c.y-b.y)*dy > 0) return null; q.ent = null; return q.cool > time ? null : {e,d:{x:dx/l,y:dy/l},c:h.c}; }
function swipe(a, b){ if (state !== 'play' && state !== 'home') return; const reach = F().w+(fire > 0 ? 16 : 0);
  if (boss) bossSwipe(a,b);
  for (const it of [...items]) { if (it.t < .04 || it.dead) continue; const x = crossing(it,it,a,b,reach); if (x) cutItem(it,x.e,x.d,x); } }
function planeOf(o, e, d, c){ // плоскость среза в осях плода: [нормаль, сдвиг]
  const v = V.norm(V.add(o.p,[0,0,CAM],-1)), n = V.norm(V.cross(v,[d.x,-d.y,0])), sd = (e.x-c.x)*n[0]-(e.y-c.y)*n[1], off = sd/(c.k*o.s*hypot(n[0],n[1])), no = M3.tp(o.R,n); return {n,no,off}; }
function split(o, P, vel, extra={}){ // две половинки
  const out = []; for (const s of [1,-1]) { const no = P.no.map(v => v*s), pv0 = o.pv||ZERO, piv = V.add(pv0,no,-(.36-P.off*s*.5)), c = [...(o.c||[]).slice(-2),[...no,P.off*s]], p = V.add(o.p,M3.ap(o.R,V.add(piv,pv0,-1)),o.s), n = P.n.map(v => v*s), z = V.norm([rnd(-.2,.2),.42,1]), ax = V.cross(n,z), al = hypot(...ax);
    const B = world(rnd(-.55,.55)+n[0]*.35,LQY,rnd(-.5,.45)), h = max(40,V.dot(V.add(p,B,-1),UP)), up = rnd(150,260), G = 1750, tl = (up+sqrt(up*up+2*G*h))/G, dl = V.add(B,p,-1), la = V.add(dl,UP,-V.dot(dl,UP)), v = V.add(V.add(la.map(q => q/tl),UP,up),n,rnd(150,215)); v[2] += 40;
    const b = {f:o.f,p,v,R:o.R,w:V.add((al > .05 ? ax.map(q => q/al) : [1,0,0]).map(q => q*rnd(4.2,5.4)),[rnd(-.6,.6),rnd(-.6,.6),rnd(-1.2,1.2)]),c,pv:piv,s:o.s,seed:o.seed,side:s,t:0,G,...extra}; bits.push(b); out.push(b); } if (bits.length > 34) bits.splice(0,bits.length-34); return out; }
function juice(p, d, col, n, k=1){ // брызги идут вдоль лезвия и в стороны
  for (let i = 0; i < n; i++) { const a = any([-1,1]), sp = rnd(80,620)*k, q = rnd(-.55,.55); em(DROP,V.add(p,[rnd(-14,14),rnd(-14,14),rnd(0,30)]),[(d.x*a+q*d.y)*sp,(-d.y*a+q*d.x)*sp+rnd(0,160),rnd(-60,260)],pow(random(),2)*7*k+1.6,rnd(.45,1.1),col.map(v => v*rnd(.85,1.2)),{g:1300,d:.9,wet:1}); }
  for (let i = 0; i < n*.4; i++) em(PULP,p,[rnd(-260,260)*k,rnd(-120,340)*k,rnd(0,200)],rnd(3,7)*k,rnd(.5,.9),col.map(v => v*rnd(.7,1.05)),{g:1400,wet:1}); em(DUST,p,[0,20,30],46*k,.42,col.map(v => v*.8+.1),{g:0,gr:130,a:.30}); }
const NOTE_WORDS = ['','','','JUICY','SO FRESH','CHEF CUT','LEGEND','UNREAL'];
function cutItem(it, e, d, h){
  const c = h.c, P = planeOf(it,e,d,c), long = FR[it.f].long, al = long ? abs((x => x[0]*d.x+x[1]*d.y)(axisOf(it))) > .86 : 0; P.off = clamp(P.off,-.62,.62);
  if (state === 'home') { begin(); it.safe = 1; }
  if (it.nest) return nestCut(it,P,d,c); idle = 0;
  if (it.big && !it.fin) return bigCut(it,P,d,c,e,h);
  const fr = FR[it.f], perfect = abs(P.off) < TUNE.half*F().pf && (!long || al); it.dead = 1; items.splice(items.indexOf(it),1);
  const V0 = itemAt(it,it.t+.02), hv = V.add(V0,it.p,-1).map(v => v*18), hs = split(it,P,hv); run.cuts++; chain++; task('cut',1); if (ev) ev.got++;
  const S = stroke||(stroke = {n:0,t:0,x:0,y:0}); S.n++; S.t = .38+F().cw; S.x = c.x; S.y = c.y; S.f = it.f;
  let g = 1; if (al) { g += 2; task('long',1); } if (perfect) { g += 2; run.half++; task('half',1); }
  if (perfect) { word(al ? 'LONG CUT' : '50/50',c.x,c.y-46,22,LEM,{t:.8,sm:1}); for (let i = 0; i < 9; i++) em(STAR,it.p,[rnd(-240,240),rnd(-240,240),60],rnd(9,20),rnd(.3,.6),[2.4,2.1,1.3],{g:0,d:3}); feed(hs[0]); if (fire > 0 || F().e === 'feed') feed(hs[1]); } else if (al) word('LONG CUT',c.x,c.y-46,18,WHT,{t:.7,sm:1}); else if (S.n >= 3 && S.n%2) feed(hs[0]);
  const mu = (goatT > 0 || x2 > 0 ? 2 : 1)*(ev && ev.n === 'WASP HOUR' ? 2 : 1); score += g*mu; scorePop = 1.25; plus(g*mu,c.x+28,c.y-20,perfect);
  if (need[it.f] && need[it.f].n > 0) { need[it.f].n--; need[it.f].pop = 1; if (left() <= 0 && !safe) mealDone(); }
  if (it.pw) power(it.pw,c); if (it.coin || (random() < TUNE.coinChance*F().cn && stage > 0)) gain(1,c.x,c.y);
  // удар: стоп-кадр, вспышка по линии, сок, волна, отклик двора
  freeze = max(freeze,perfect ? .045 : .018); if (perfect) { slowT = .10; slowK = .3; } shake = max(shake,perfect ? 7 : 3.5); juice(it.p,d,fr.j,(perfect ? 26 : 15)*(quality < .7 ? .6 : 1)); flash(it.p,d,c.k*it.s*1.7,fr.j); if (perfect) shock(c.x,c.y,10); if (fire > 0) burn(it.p); flavorFx(it.p,d); buzz(perfect ? 25 : 12);
  sfx.cut(it.f,S.n,chain,perfect); goat.look2 = [c.x,c.y,.5]; goat.earT[floor(random()*2)] = .5;
}
const lines = []; function flash(p, d, l, c){ lines.push({p,d,l,t:0,c}); }
function endStroke(){ const s = stroke; stroke = null; if (!s || s.n < 3) return; const n = min(7,s.n), g = (s.n+(F().cb||0))*(goatT > 0 || x2 > 0 ? 2 : 1); score += g; run.combo = max(run.combo,s.n); task('combo',s.n >= 3 ? 1 : 0); meter(s.n*3); word(NOTE_WORDS[n]+' ×'+s.n,195+clamp(s.x-195,-40,40),clamp(s.y-70,H*.22,H*.6),27+n*2,n > 4 ? TOM : n > 3 ? GRN : ORA,{t:1.15}); plus(g,s.x,s.y-30,1); shock(s.x,s.y,14+n*2); shake = max(shake,5+n); slowT = max(slowT,.12); slowK = .3; sfx.combo(n); buzz(30+n*5); goat.joy = max(goat.joy,.8); goat.hopT = .35; }
// кусок летит козе в пасть
function feed(b){ if (!b || goat.hide > .5) return; b.goat = 0; b.gp = [...b.p]; }
const meter = n => { if (goatT > 0 || boss && boss.in) return; const m = goatM; goatM = min(TUNE.goatNeed,goatM+n*F().gt); if (goatM >= TUNE.goatNeed && m < TUNE.goatNeed) cue(.35,goatMode); };
function goatMode(){ if (goatT > 0 || state !== 'play') return; if (boss && !boss.ready) return cue(.6,goatMode); goatT = TUNE.goatTime+F().gm; goatShow = 1.5; run.goat++; task('goat',1); sfx.goatMode(); goat.glasses = .02; goat.gl = 1; word('GOAT MODE',195,H*.30,46,LEM,{t:1.7,c2:ORA}); slowT = .5; slowK = .25; look.flash = [.10,.08,.04]; items = items.filter(i => { if (i.nest) { poof(i.p); return false; } return true; });
  cue(.30,() => { goat.butt = 1; }); cue(.55,() => { shake = 22; buzz(90); shock(195,H*.55,30); sfx.butt(); steam(12); for (let i = 0; i < 18; i++) em(DROP,world(rnd(-.7,.7),LQY,rnd(-.6,.6)),[rnd(-220,220),rnd(300,800),rnd(200,600)],rnd(4,10),1,scene.soup2,{g:1500,wet:1}); }); }
const poof = p => { for (let i = 0; i < 8; i++) em(DUST,p,[rnd(-90,90),rnd(-60,120),0],rnd(18,34),.6,[.5,.45,.38],{g:-60,gr:40,a:.5}); };
function nestCut(it, P, d, c){ it.dead = 1; items.splice(items.indexOf(it),1); split(it,P,ZERO); run.nest = 1; chain = 0; stroke = null; goatM = max(0,goatM-30); sfx.nest(); buzz([60,40,120]); shake = 18; aberr = .014; freeze = .09; slowT = .35; slowK = .3; look.tint = [.5,.15,-.3]; shock(c.x,c.y,24); goat.fear = 1.6; word('OUCH',clamp(c.x,90,300),c.y-50,38,TOM,{t:1.1}); for (let i = 0; i < 22; i++) wasp(it.p,rnd(1.4,3)); for (let i = 0; i < 16; i++) em(PULP,it.p,[rnd(-320,320),rnd(-160,380),rnd(0,200)],rnd(4,9),.9,[.42,.34,.24],{g:1200}); poof(it.p); rise('WASPS'); }
function wasp(p, l, o={}){ const a = rnd(0,TAU), r = rnd(50,190), sp = rnd(3,7)*any([-1,1]), c = [...p], up = rnd(20,120); em(WASP,p,ZERO,rnd(15,21),l,[1,1,1],{g:0,d:0,fade:4,in:9,w:0,fn(q){ const t = q.L-q.l, k = min(1,t*2.5), x = c[0]+cos(a+t*sp)*r*k+sin(t*11+a)*10, y = c[1]+sin(a*1.7+t*sp*.8)*r*.6*k+up*t+cos(t*13)*8; q.r = atan2(-(y-q.p[1]),x-q.p[0])+PI; q.p[0] = x; q.p[1] = y; },...o}); }
function bigCut(it, P, d, c, e, h){ it.hp = (it.hp||0)+1; it.cool = time+.09; ev && (ev.got++); score += goatT > 0 ? 2 : 1; scorePop = 1.2; P.off = max(.20,.80-it.hp*.045)*(P.off < 0 ? -1 : 1); if (it.hp > 13) { it.fin = 1; it.cool = 0; it.gash = []; return cutItem(it,e,d,h); } const hs = split({...it},P,ZERO); // отлетает ломоть, плод остаётся
  const sm = P.off > 0 ? hs[1] : hs[0], bg = P.off > 0 ? hs[0] : hs[1]; bits.splice(bits.indexOf(bg),1); sm.v = V.add(sm.v,[rnd(-120,120),rnd(80,200),60]); it.gash = it.gash||[]; if (it.gash.length < 3) it.gash.push(bg.c[bg.c.length-1]); else it.gash[it.hp%3] = bg.c[bg.c.length-1]; plus(1,c.x+rnd(-40,40),c.y-40); shake = max(shake,6); freeze = .02; juice(it.p,d,FR[it.f].j,16,1.2); flash(it.p,d,c.k*it.s*1.5,FR[it.f].j); sfx.cut(it.f,min(9,it.hp),it.hp,0); buzz(14); it.sq = .16; it.sp = -it.sp*1.02; }
function power(k, c){ if (k === 'cool') { cool = 4.5; word('COOL AS A CUCUMBER',195,H*.28,21,'#bfe6f2',{t:1.6}); sfx.cool(); } else if (k === 'x2') { x2 = 8; word('STAR TIME ×2',195,H*.28,30,LEM,{t:1.5}); sfx.star(); } else if (k === 'fire') { fire = 6; word('HOT BLADE',195,H*.28,32,TOM,{t:1.5}); sfx.fire(); } else { garl = 10; word('NO WASPS',195,H*.28,30,WHT,{t:1.5}); sfx.garlic(); items = items.filter(i => { if (i.nest) { poof(i.p); return false; } return true; }); } shake = 9; shock(c.x,c.y,18); }
const burn = p => { for (let i = 0; i < 5; i++) em(FLAME,p,[rnd(-60,60),rnd(60,220),20],rnd(12,26),rnd(.25,.5),[1,1,1],{g:-300,w:0,r:0}); };
const steam = (n, c=[.85,.82,.78]) => { for (let i = 0; i < n; i++) em(DUST,world(rnd(-.75,.75),LQY,rnd(-.7,.7)),[rnd(-26,26),rnd(50,130),rnd(40,100)],rnd(30,60),rnd(1.1,2.2),c,{g:0,gr:46,a:.16,in:2,fade:1.6}); };

/* ---- пена поднимается, котёл убегает ---- */
function rise(){ if (F().sh && !freeFoam) { freeFoam = 1; steam(10); word('FREE FOAM',195,H*.40,22,GRN,{t:1.1}); return; } if (save.runs < 2 && stage < 4 && miss >= TUNE.foam-1 && (run.care = (run.care||0)+1) < 5) { steam(10); word('CAREFUL',195,H*.40,24,TOM,{t:1.1}); return; } miss++; scene.boil = 1; const c = world(0,LQY,0); for (let i = 0; i < 20; i++) em(DROP,V.add(c,[rnd(-180,180),0,rnd(-60,60)]),[rnd(-120,120),rnd(200,520),rnd(200,420)],rnd(4,12),.9,[.9,.85,.78],{g:1500,wet:1}); steam(10); if (miss >= TUNE.foam) cue(.25,boilOver); else if (miss === TUNE.foam-1) cue(.5,() => word('LAST CHANCE',195,H*.40,24,TOM,{t:1.1})); }
function missed(it){ const l = local(it.p), s = proj(it.p); splashAt(l[0],l[2],1); if (it.nest || it.safe || safe || goatT > 0 || state !== 'play' || ev && ev.n === 'RUSH') { plop(it,.8); return; } plop(it,1.7); chain = 0; stroke = null; sfx.miss(miss+1); shake = max(shake,11); buzz(60); word('MISSED',clamp(s.x,80,310),s.y-40,24,TOM,{t:.9}); goat.shame = 1.1; look.tint = [.3,.0,-.1]; rise(); }
function plop(o, k){ const p = o.p, c = scene.soup2; for (let i = 0; i < 9*k; i++) em(DROP,p,[rnd(-150,150)*k,rnd(120,420)*k,rnd(120,330)*k],rnd(2.5,8)*k,rnd(.4,.8),c.map(v => v*rnd(.8,1.3)),{g:1500,wet:1}); }
function boilOver(){ if (state !== 'play') return; state = 'fail'; stT = 0; safe = 1; scene.over = 1; goat.fear = 2; stroke = null; trail = []; duck(2.4); sfx.boil(); buzz([80,60,160]); shake = 24; slowT = .9; slowK = .25; aberr = .012; steam(24); word('BOIL OVER',195,H*.34,46,WHT,{t:1.9}); cue(1.5,() => { stT = 0; revs < TUNE.revives ? state = 'ask' : gameOver(); }); }
function revive(ok){ if (!ok) return gameOver(); revs++; state = 'play'; miss = TUNE.foam-2; scene.over = 0; safe = 0; items = []; waveT = 1.2; sfx.revive(); word('SECOND HELPING',195,H*.34,30,GRN,{t:1.4}); if (boss) boss.calm = 1.5; }
function gameOver(){ state = 'over'; stT = 0; save.runs++; const nb = score > save.best; prev = save.best; newBest = nb && save.runs > 0; if (nb) save.best = score; const r0 = rankOf(); save.xp += score; rankUp = rankOf() > r0; dbl = 0; overGap = nb ? 0 : save.best-score; store(); sfx.over(nb); items = []; boss = null; ev = null; dark = 0; goatT = 0; goat.gl = 0; if (nb) { goat.joy = 2.5; cue(.9,() => sfx.best()); } else goat.shame = 2; }
let prev = 0, newBest = false, rankUp = false, dbl = 0, overGap = 0;
function reset(){ Object.assign(run,{cuts:0,half:0,goat:0,boss:0,combo:0,meals:0,care:0}); score = shown = earned = miss = revs = chain = 0; items = []; bits = []; words = []; cues = []; coinsFly = []; boss = null; ev = null; stroke = null; goatM = goatT = x2 = fire = cool = garl = dark = 0; goat.gl = 0; scene.over = 0; bestSaid = 0; safe = 0; freeFoam = 0; evN = floor(rnd(0,EVENTS.length)); view = null; if (thm !== homeTheme()) flipTo(homeTheme()); }
const homeTheme = () => save.runs < 3 ? 0 : (save.runs>>1)%TH.length;
function begin(){ if (state === 'play') return; state = 'play'; stT = 0; hint = 0; startStage(1); music.mood = 'play'; }
function again(){ reset(); state = 'play'; stT = 0; startStage(1); sfx.start(); }

/* ---- смена кухни: плитки переворачиваются волной ---- */
let flipQ = null; function flipTo(i, x=0, z=-1){ if (BK2) { BK2.free(); BK2 = null; scene.flip = 0; } flipQ = {i,x,z,t:0}; }
function stepFlip(dt){ if (!flipQ) return; const q = flipQ; if (!BK2) { BK2 = bakeTheme(q.i); scene.fx = q.x; scene.fz = q.z; sfx.flip(); q.from = LIGHT; } q.t += dt; scene.flip = q.t; const a = TH[q.i], k = inout(q.t/1.1), L = lightOf(a); LIGHT = {uSun:V.norm(mix3(q.from.uSun,L.uSun,k)),uSunC:mix3(q.from.uSunC,L.uSunC,k),uSky:mix3(q.from.uSky,L.uSky,k),uGnd:mix3(q.from.uGnd,L.uGnd,k),uKey:mix3(q.from.uKey,L.uKey,k),uBo:ZERO}; if (q.t > 1.45) { BK.free(); BK = BK2; BK2 = null; scene.flip = 0; thm = q.i; flipQ = null; setLook(); } }

/* ---- монеты и слова ---- */
function gain(n, x, y){ earned += n; save.coins += n; for (let i = 0; i < min(8,n); i++) coinsFly.push({x,y,t:-i*.07,vx:rnd(-90,90),vy:rnd(-260,-140),r:rnd(0,6),sx:x,sy:y}); sfx.coin(n); store(); }
function word(s, x, y, h, c, o={}){ if (!o.sm) for (const w of words) if (!w.sm && !w.pl && abs(w.y-y) < (w.h+h)*.62) w.t = max(w.t,w.L*.8); if (!o.sm && cardQ && abs(y-H*.3) < 95) cardQ.t = max(cardQ.t,(cardQ.bs ? 2 : 1.7)-.25); h = min(h,h*350/wid(s,h)); const hw = min(181,wid(s,h)/2); words.push({s,x:clamp(x,hw+14,376-hw),y,h,c,t:0,L:o.t||1.2,sm:o.sm,r:rnd(-.06,.06),c2:o.c2}); if (words.length > 7) words.shift(); }
const plus = (n, x, y, b) => words.push({s:'+'+n,x:clamp(x,24,350),y,h:b ? 22 : 16,c:WHT,t:0,L:.7,pl:1,r:0});

/* ================= ШАГ ВРЕМЕНИ ================= */
function step(rdt){
  if (testAd) { testAd.t -= rdt; if (testAd.t <= 0) { const c = testAd.cb; testAd = null; c(true); } return; }
  stT += rdt; viewT += rdt; if (view && state !== 'load') { stepMood(rdt); stepFx(rdt*.6); return; }
  let dt = rdt; if (freeze > 0) { freeze -= rdt; dt = rdt*.02; } else if (slowT > 0) { slowT -= rdt; dt = rdt*slowK; } if (cool > 0) { cool -= rdt; dt *= .45; }
  for (let i = cues.length-1; i >= 0; i--) { const c = cues[i]; c.t -= dt; if (c.t <= 0) { cues.splice(i,1); c.fn(); } }
  if (state === 'play') { if (goatT > 0) { goatT -= dt; goatShow -= dt; if (goatShow < 0) { goatShow = .17; toss(any(EXTRA),{T:T0()*rnd(.85,1.05),safe:1,coin:random() < .008}); } if (goatT <= 0) { goatM = 0; goat.gl = 0; for (const i of items) i.safe = 1; waveT = 1.1; sfx.goatEnd(); } }
    else if (!safe && !boss) { waveT -= dt; if (waveT <= 0) wave(); } if (ev && goatT <= 0) { ev.t -= dt; if (ev.t <= 0) eventEnd(); } if (x2 > 0) x2 -= dt; if (fire > 0) fire -= dt; if (garl > 0) garl -= dt; if (boss) stepBoss(dt);
    if (!bestSaid && save.best > 20 && score > save.best) { bestSaid = 1; word('NEW BEST',195,H*.24,34,LEM,{t:1.6}); sfx.best(); goat.joy = 2; } idle += dt; }
  if (stroke) { stroke.t -= rdt; if (stroke.t <= 0) endStroke(); }
  for (let i = items.length-1; i >= 0; i--) { const it = items[i]; it.t += dt*(it.hang && it.t > it.T1*.92 && it.t < it.T1*1.05 ? .035 : 1); if (it.home) { it.t = min(it.t,it.T1); } if (it.t < 0) continue; it.p = itemAt(it,it.t); const t = it.t; it.R = M3.mul(M3.mul(M3.axis([0,0,1],it.ti+.16*sin(t*2.1+it.wb)),M3.axis([1,0,0],it.tx+.2*sin(t*1.7+it.wb*2))),M3.axis([0,1,0],it.wb+t*it.sp)); if (it.sq > 0) it.sq = max(0,it.sq-dt*.9); it.q = it.sq > 0 ? [1+it.sq*sin(t*40)*.5,1-it.sq*sin(t*40),1+it.sq*sin(t*40)*.5] : null;
    if (it.nest) { it.fxT -= dt; if (it.fxT <= 0) { it.fxT = .16; wasp(it.p,rnd(.8,1.3),{fn:orbit(it)}); } } else if (it.pw) { it.fxT -= dt; if (it.fxT <= 0) { it.fxT = .05; const c = {cool:[.7,1.6,2.2],x2:[2.4,2,.7],fire:[2.6,.9,.2],garl:[1.8,1.8,1.6]}[it.pw]; em(STAR,V.add(it.p,[rnd(-1,1)*it.s,rnd(-1,1)*it.s,30]),[0,30,0],rnd(6,15),rnd(.3,.6),c,{g:-60,d:1}); } } else if (t < it.T1*.8 && random() < dt*9) em(DROP,V.add(it.p,[rnd(-20,20),-20,0]),[rnd(-30,30),rnd(-30,30),0],rnd(1.5,3.2),.5,[.75,.82,.88],{g:1200});
    if (it.t >= it.T) { items.splice(i,1); missed(it); } }
  for (let i = bits.length-1; i >= 0; i--) { const b = bits[i]; b.t += dt; const w = hypot(...b.w); if (w > .01) b.R = M3.fix(M3.mul(M3.axis(b.w.map(v => v/w),w*dt),b.R)); b.w = b.w.map(v => v*exp(-2.1*dt));
    if (b.goat !== undefined) { b.goat += dt*1.9; const m = goatMouth(), k = clamp(b.goat), a = b.gp, e = k*k*(3-2*k); b.p = [lerp(a[0],m[0],e),lerp(a[1],m[1],e)+sin(k*PI)*70,lerp(a[2],m[2],e)+sin(k*PI)*120]; b.sc = 1-.45*e; goat.want = 1-e; if (k > .55) goat.jawT = 1; if (k >= 1) { bits.splice(i,1); bite(b); } continue; }
    b.v = V.add(b.v,UP,-b.G*dt); b.p = V.add(b.p,b.v,dt); if (b.t < .5 && random() < dt*26) em(DROP,b.p,b.v.map(v => v*.3),rnd(1.5,4),.6,FR[b.f].j,{g:1300,wet:1});
    const l = local(b.p); if (l[1] < LQY) { bits.splice(i,1); if (hypot(l[0],l[2]) < 1.05) land(b,l); } }
  for (let i = floats.length-1; i >= 0; i--) { const f = floats[i]; f.t += dt; f.an += (.12+scene.swirl*2.6*(1.2-f.r))*dt*f.dr; f.r = max(.05,f.r-scene.swirl*.35*dt); if (f.sink) f.dp += dt*(.25+f.r*.2); f.bob = f.bob*exp(-3*dt); if (f.dp > .42) floats.splice(i,1); }
  if (cardQ) cardQ.t += rdt; if (tip) tip.t += rdt; needT(rdt);
  shown += (score-shown)*min(1,rdt*12); if (abs(score-shown) < .5) shown = score;
  for (let i = words.length-1; i >= 0; i--) { words[i].t += rdt; if (words[i].t > words[i].L) words.splice(i,1); } for (let i = lines.length-1; i >= 0; i--) { lines[i].t += rdt; if (lines[i].t > .22) lines.splice(i,1); }
  for (let i = coinsFly.length-1; i >= 0; i--) { const c = coinsFly[i]; c.t += rdt; if (c.t > .85) { coinsFly.splice(i,1); coinPop = 1.4; sfx.coinIn(); } }
  stepFx(dt); stepMood(rdt);
}
const orbit = it => { const a = rnd(0,TAU), sp = rnd(5,9)*any([-1,1]), r = it.s*rnd(.95,1.35), e = rnd(-.6,.6); return q => { const t = q.L-q.l, x = it.p[0]+cos(a+t*sp)*r, y = it.p[1]+sin(a+t*sp)*r*.6+e*30; q.r = atan2(-(y-q.p[1]),x-q.p[0])+PI; q.p = [x,y,it.p[2]+sin(a+t*sp)*r*.7]; q.back = sin(a+t*sp) < 0; }; };
function land(b, l){ splashAt(l[0],l[2],.75); plop(b,1); sfx.plop(b.f); scene.soup = mix3(scene.soup,FR[b.f].j,meal ? .02 : .05); const cap = b.c[b.c.length-1]; floats.push({f:b.f,c:b.c,pv:b.pv,seed:b.seed,s:b.s*.92,r:min(.70,hypot(l[0],l[2])),an:atan2(l[2],l[0]),dr:any([-1,1]),t:0,dp:0,bob:1,n:cap,rz:rnd(0,TAU),tl:rnd(-.16,.16),side:b.side}); if (floats.length > 11) { const o = floats.find(f => !f.sink); if (o) o.sink = 1; } }
function bite(b){ goat.jawT = 0; goat.chew = 1.4; goat.nod = 1; meter(b.f === 'nest' ? 0 : 11); sfx.munch(); task('feed',1); const m = goatMouth(); for (let i = 0; i < 12; i++) em(PULP,m,[rnd(-160,160),rnd(-60,220),rnd(40,260)],rnd(3,7),.7,FR[b.f].j,{g:1200}); goat.joy = max(goat.joy,.6); buzz(10); }

/* ---- настроение козы ---- */
function stepMood(dt){ const g = goat; let tx = sin(time*.31)*.5, ty = -.25; const f = items.find(i => i.t > .2 && !i.nest); if (ptr && ptr.on) { tx = (ptr.x-195)/195; ty = -(ptr.y-H*.14)/H*1.4; } else if (f) { const s = proj(f.p); tx = (s.x-195)/195; ty = -(s.y-H*.14)/H*1.4; } if (g.look2 && (g.look2[2] -= dt) > 0) { tx = (g.look2[0]-195)/195; ty = -(g.look2[1]-H*.14)/H*1.2; }
  g.look[0] += (clamp(tx,-1,1)*.55-g.look[0])*min(1,dt*10); g.look[1] += (clamp(ty,-.7,.4)-g.look[1])*min(1,dt*10); spring(g,'yaw',clamp(tx,-1,1)*.30+(g.shame > 0 ? sin(time*9)*.22 : 0),dt,60,10); spring(g,'pitch',(g.butt > 0 ? .9 : 0)+(g.nod > 0 ? .16 : 0)-(g.jawT ? .30 : 0)+ty*.10,dt,g.butt > 0 ? 300 : 120,13); spring(g,'roll',sin(time*.7)*.03+(g.chew > 0 ? sin(time*13)*.05 : 0)+(goatT > 0 ? sin(time*8)*.16 : 0),dt,90,10);
  if (g.butt > 0) g.butt -= dt*3.2; g.nod = max(0,(g.nod||0)-dt*3); g.shame = max(0,(g.shame||0)-dt); g.fear = max(0,(g.fear||0)-dt); g.joy = max(0,g.joy-dt*.6); g.chew = max(0,g.chew-dt); g.hopT = max(0,(g.hopT||0)-dt); spring(g,'hop',g.hopT > 0 ? .30 : goatT > 0 ? .12+.12*abs(sin(time*8)) : 0,dt,220,12);
  spring(g,'jaw',g.jawT ? 1 : g.chew > 0 ? .25+.25*sin(time*17) : g.fear > 0 ? .5 : 0,dt,300,20); if (g.jawT && !bits.some(b => b.goat !== undefined)) g.jawT = 0; spring(g,'hide',g.fear > 0 || boss && boss.scare ? .62 : 0,dt,130,13); g.glasses += ((g.gl ? 1 : 0)-g.glasses)*min(1,dt*6); g.mad += ((goatT > 0 ? .8 : 0)-g.mad)*min(1,dt*6);
  g.nb -= dt; if (g.nb < 0) g.nb = rnd(1.4,4.5); const bl = g.nb < .14 ? 1 : 0; g.blink = max(bl*sin(g.nb/.14*PI),idle > 9 && state !== 'play' ? .55 : 0,g.joy > 1.2 ? .55 : 0,g.shame > 0 ? .45 : 0); g.pu = lerp(g.pu,g.fear > 0 ? 3 : 1,min(1,dt*8)); for (let i = 0; i < 2; i++) { g.earT[i] = max(0,g.earT[i]-dt*2.4); spring(g.ear,i,(g.fear > 0 ? -.55 : .1)+g.earT[i]+(g.joy > .5 ? .3 : 0)+sin(time*1.1+i*2)*.05,dt,170,9); } }

/* ---- всё, что живёт само: пар, волны, камера, свет ---- */
let steamT = 0, wx = 0;
// фонарь в темноте: сам ведёт луч за следующим плодом
function stepLamp(dt){ const l = look.lamp; l[3] += ((dark && state === 'play' && !view ? 1 : 0)-l[3])*min(1,dt*4); if (l[3] < .01) return; const f = items.find(i => i.t > .1 && !i.nest && i.p), s = f && proj(f.p), k = min(1,dt*7); l[0] += ((s ? s.x : 195+sin(time*1.1)*90)-l[0])*k; l[1] += ((s ? s.y : H*.36+cos(time*.8)*50)-l[1])*k; l[2] = 118+6*sin(time*7)*sin(time*4.3); }
function stepFx(dt){ stepParts(dt); for (const r of scene.rip) r.t += dt; scene.rip = scene.rip.filter(r => r.t < 2.2); for (const w of waves) { w.r += w.v*dt; w.a *= exp(-3.4*dt); } while (waves.length && waves[waves.length-1].a < .4) waves.pop();
  const tf = scene.over ? 1.8 : miss/TUNE.foam*.66+(boss || !meal ? 0 : 0); scene.foam += (tf-scene.foam)*min(1,dt*(scene.over ? 1.5 : 2.6)); scene.boil = max(0,scene.boil-dt*.5); if (scene.swirlT > 0) { scene.swirlT -= dt*.6; scene.swirl = lerp(scene.swirl,1.6,min(1,dt*4)); } else scene.swirl *= exp(-2*dt); if (meal) { scene.soup = mix3(scene.soup,meal.a,min(1,dt*.9)); scene.soup2 = mix3(scene.soup2,meal.b,min(1,dt*.9)); }
  steamT -= dt; if (steamT <= 0 && parts.length < 260) { steamT = .16; steam(1); } const fx = TH[thm].fx; wx -= dt; if (wx <= 0 && fx) { if (fx === 'rain') { wx = .012; const x = rnd(-30,420); em(RAIN,unproj(x,-40,rnd(-300,100)),[-60,-1500,-300],rnd(14,26),.8,[.6,.7,.8],{g:0,d:0,w:0,r:.06,st:.05,a:.34}); if (random() < .2) splashAt(rnd(-.8,.8),rnd(-.8,.8),.12); } else if (fx === 'snow') { wx = .06; em(GLOW,unproj(rnd(-20,410),-20,rnd(-500,200)),[rnd(-40,40),rnd(-150,-90),0],rnd(3,7),6,[.8,.85,.95],{g:0,d:0,a:.8,fn:q => { q.p[0] += sin(q.l*2+q.sd*9)*.5; }}); } else { wx = .3; if (parts.length < 200) em(GLOW,unproj(rnd(20,370),rnd(60,H*.8),rnd(-300,100)),[rnd(-20,20),rnd(-10,20),0],rnd(4,8),rnd(2,4),[2.2,1.8,.5],{g:0,d:0,fade:1.5,in:1.2,fn:q => { q.a = .5+.5*sin(q.l*4+q.sd*9); q.p[0] += sin(q.l*1.3+q.sd*20)*.4; q.p[1] += cos(q.l*1.7+q.sd*9)*.4; }}); } }
  shake *= exp(-7*dt); shx = sin(time*61)*shake*.5; shy = cos(time*53)*shake*.5; look.sx = shx; look.sy = shy; aberr *= exp(-5*dt); look.ab = aberr+(goatT > 0 ? .002 : 0); for (const k of ['tint','flash']) look[k] = look[k].map(v => v*exp(-(k === 'tint' ? 2.6 : 6)*dt)); if (cool > 0) look.tint = mix3(look.tint,[-.35,.05,.45],.2); if (fire > 0) look.tint = mix3(look.tint,[.20,0,-.15],.1); if (goatT > 0) look.tint = mix3(look.tint,[.18,.12,-.15],.1); scene.dim += ((view ? .55 : 1)-scene.dim)*min(1,dt*5); stepLamp(dt); const zt = 1-(goatT > 0 ? .012 : 0)-min(.03,shake*.0012); look.zoom += (zt-look.zoom)*min(1,dt*9); look.blur += ((view || state === 'ask' || state === 'over' ? .8 : 0)-look.blur)*min(1,dt*7); if (look.blur < .02) look.blur = 0; stepFlip(dt); }
