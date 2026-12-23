/* ================= ПРАВИЛА: забег считается отдельно от картинки, поэтому боты могут сыграть его тысячу раз ================= */
// ---- главные числа баланса ----
const BAL = {
  sparks:60, // желудей на старте
  cost:8, up:1.4, // цена первого героя и прибавка за каждого следующего
  income:1.6, // желудей в секунду сами по себе
  speed:.8, // общая скорость врагов
  lives:3, // сколько раз враг может дойти до замка
  rank:2.8, // во сколько раз сильнее герой следующего ранга
  hp:150, grow:1.205, // здоровье первой волны и рост за волну
  bossHp:3.6, bossV:19, // во сколько раз босс крепче обычного врага и как быстро идёт
  hot:5, // сколько секунд герой бьёт вдвое чаще после слияния
  white:7, // сколько длится FURY
  heat:.105, // сколько ярости даёт одно слияние
  chain:2.4, // секунд на продолжение серии слияний
  back:5, combo:.5, // желудей возвращает слияние и насколько больше в серии
  wave:13, // длина волны в секундах
  many:8, more:1.1, // врагов в первой волне и прибавка за волну
  safe:150, // пока враг не отошёл от портала на столько, его не достать
  burn:.8, // сила выстрела пушки героем, в долях здоровья врага
  maxRank:7
};
// удар, пауза между ударами, дальность (клетка 59 на 62)
const UNIT = [
  {dmg:10, cd:.80, r:150}, {dmg:15, cd:1.7, r:165}, {dmg:8, cd:1.15, r:150}, {dmg:12, cd:1.5, r:190}, {dmg:5, cd:2.5, r:160}, {dmg:5.5, cd:1.25, r:128},
  {dmg:9, cd:3.4, r:140}, {dmg:6, cd:1.0, r:140}, {dmg:7, cd:1.2, r:145}, {dmg:12, cd:.85, r:155}, {dmg:6.5, cd:1.25, r:165}, {dmg:17, cd:.12, r:160}
];
const ABOUT = ['QUICK ARROWS, NEVER MISSES','CANNONBALLS THAT SPLASH','LIGHTNING JUMPS TO THREE','A SUN BEAM THROUGH ALL','POISON PUDDLES SLOW FOES','DAGGERS WITH HUGE CRITS','A WAVE THAT PUSHES BACK','FINDS EXTRA ACORNS','HER SONG SPEEDS UP FRIENDS','MERGES WITH ANYONE','FOUR ROCKETS AT ONCE','FIRE THAT KEEPS GROWING'];
// здоровье, скорость, желудейы, очки
const FOE = [{hp:1,v:46,s:5,p:10},{hp:.55,v:66,s:5,p:12},{hp:3.1,v:31,s:11,p:30},{hp:1.7,v:40,s:6,p:20},{hp:.75,v:54,s:6,p:16},{hp:1.5,v:38,s:9,p:28},{hp:1.6,v:35,s:9,p:26}];
const RECIPE = [
  ['SHARP STEEL','ALL HEROES HIT 25% HARDER',g => g.m.dmg *= 1.25], ['WAR DRUMS','ALL HEROES 18% FASTER',g => g.m.spd *= 1.18], ['GOOD DEAL','HEROES COST 25% LESS',g => g.m.cost *= .75,1], ['LUCKY CALL','1 IN 4 COMES AT RANK 2',g => g.m.luck += .25,1], ['BATTLE CRY','BOOST LASTS 3 SEC LONGER',g => g.m.hot += 3,1], ['BIG POWDER','CASTLE CANNON X2',g => g.m.blast *= 2,1], ['ACORN RAIN','40% MORE ACORNS',g => g.m.sparks *= 1.4], ['STRONG GATE','ONE MORE HEART',g => g.lives++], ['EAGLE EYE','ALL HEROES SEE FARTHER',g => g.m.range *= 1.2,1], ['SHOCK MERGE','EVERY MERGE HURTS FOES',g => g.m.shock += 1], ['TWIN CALL','EVERY 4TH CALL IS DOUBLE',g => g.m.twin = 1,1], ['HOT BLOOD','FURY FILLS 50% FASTER',g => g.m.heat *= 1.5,1], ['WARM CLOAKS','HEROES BREAK FREE FAST',g => g.m.thaw = 1,1], ['BOSS HUNTER','BOSSES TAKE 50% MORE',g => g.m.boss *= 1.5],
  ['TWIN BOW','PIP SHOOTS TWICE',0,1,0], ['BIG BOOM','BRUNO SPLASHES WIDER',0,1,1], ['LONG STORM','LIGHTNING JUMPS TO SIX',0,1,2], ['NOON SUN','SOLA BEAM HITS TWICE',0,1,3], ['THICK BREW','PUDDLES LAST TWICE AS LONG',0,1,4], ['SHADOW ART','NOX: TWICE AS MANY CRITS',0,1,5], ['HIGH TIDE','WAVE PUSHES MUCH FARTHER',0,1,6], ['DEEP POCKETS','GILDO FINDS DOUBLE ACORNS',0,1,7], ['LOUD SONG','LYRA HELPS EVEN MORE',0,1,8], ['LAST LAUGH','JINX HITS X2',0,1,9], ['FULL LOAD','KLANK FIRES EIGHT',0,1,10], ['OLD FIRE','CINDER HEATS UP TWICE AS FAST',0,1,11]
];
const EVENT = {6:'STAMPEDE',10:'NIGHTFALL',14:'BAT CLOUD',18:'ICE RAIN',22:'GOLD RUSH'}, EVN = ['STAMPEDE','GOLD RUSH','BAT CLOUD','NIGHTFALL','ICE RAIN'];
/* ---- дорога: от портала слева двумя рукавами вокруг поля к воротам справа. Счёт идёт в клетке 59 на 62, на экран переводит toY ---- */
const RY = 155, PP = [-1,1].map(s => { const q = [[-22,RY],[24,RY]], R = 26, X0 = 24, X1 = 313, Y = RY+s*182, arc = (cx, cy, a, b) => { for (let i = 0; i <= 5; i++) { const t = a+(b-a)*i/5; q.push([cx+Math.cos(t)*R,cy+Math.sin(t)*R*s]); } }; arc(X0+R,Y-s*R,Math.PI,Math.PI/2); arc(X1-R,Y-s*R,Math.PI/2,0); q.push([X1,RY],[352,RY]); return q; }), PL = [0];
for (let i = 1; i < PP[0].length; i++) PL.push(PL[i-1]+Math.hypot(PP[0][i][0]-PP[0][i-1][0],PP[0][i][1]-PP[0][i-1][1])); const PEND = PL[PL.length-1];
function pathAt(d, s=0){ let i = 1; while (i < PL.length-1 && d > PL[i]) i++; const k = clamp((d-PL[i-1])/(PL[i]-PL[i-1])), q = PP[s], a = q[i-1], b = q[i], dx = b[0]-a[0]; return {x:mix(a[0],b[0],k), y:mix(a[1],b[1],k), dir:Math.abs(dx) < 8 ? 0 : Math.sign(dx)}; }
const cellPos = c => [GX0+CW*(c%COLS+.5),62*(Math.floor(c/COLS)+.5)];
function newRun(team, lv){ return {t:0, team, lv, wave:0, wt:0, queue:[], cells:Array(COLS*ROWS).fill(null), side:0, foes:[], shots:[], pools:[], sparks:BAL.sparks, blown:0, lives:BAL.lives, heat:0, white:0, chain:0, chainT:0, best:0, score:0, beads:0, kills:0, fuses:0, burns:0, bosses:0, id:1, ev:[], ask:null, dead:false, revives:0, event:'', rest:1.2, got:{}, fast:0, gain:0,
  m:{dmg:1,spd:1,cost:1,luck:0,hot:0,blast:1,sparks:1,range:1,shock:0,twin:0,heat:1,thaw:0,boss:1}}; }
const say = (g, k, ...a) => g.ev.push([k,...a]);
const costOf = g => Math.round((BAL.cost+BAL.up*g.blown)*g.m.cost), hpOf = w => BAL.hp*Math.pow(BAL.grow,w-1)*Math.min(1,.18+.165*w);
const power = (g, u) => UNIT[u.sp].dmg*Math.pow(BAL.rank,u.rank-1)*(1+.10*((g.lv[u.sp]||1)-1))*g.m.dmg*(u.sp === 9 && g.got[9] ? 2 : 1);
const freeCells = g => g.cells.map((u,i) => u ? -1 : i).filter(i => i >= 0);
function born(g, cell, sp, rank){ const [x,y] = cellPos(cell); return g.cells[cell] = {sp, rank, cell, x, y, cd:.7+Math.random()*.4, hot:0, ice:0, chip:0, web:0, id:g.id++, foc:0, ramp:0, bee:3}; }
// позвать нового героя
function blow(g){ if (g.dead || g.ask) return 'no'; const f = freeCells(g), c = costOf(g); if (!f.length) return 'full'; if (g.sparks < c) return 'poor'; g.sparks -= c; g.blown++; const one = () => { const q = freeCells(g); if (!q.length) return; const cell = q[Math.floor(Math.random()*q.length)]; let sp = pick(g.team); if (g.blown === 2) { const a = g.cells.find(u => u); if (a) sp = a.sp; } const r = Math.random() < g.m.luck ? 2 : 1; say(g,'blow',born(g,cell,sp,r)); }; one(); if (g.m.twin && g.blown%4 === 0) one(); return 'ok'; }
const mates = (g, u) => !u || u.ice > 0 || u.rank >= BAL.maxRank ? [] : g.cells.filter(v => v && v !== u && v.ice <= 0 && v.rank === u.rank && (v.sp === u.sp || v.sp === 9 || u.sp === 9));
const near = (a, l) => l.reduce((m,v) => { const d = Math.hypot(v.x-a.x,v.y-a.y); return !m || d < m.d ? {d,v} : m; },null);
// коснулись героя: к нему летит ближайший такой же
function tapCell(g, c, from){ const u = g.cells[c]; if (!u || g.dead || g.ask) return 'no'; if (u.ice > 0) { u.chip++; say(g,'chip',u); if (u.chip >= 3) { u.ice = 0; say(g,'free',u); } return 'chip'; } const m = mates(g,u); if (!m.length) return u.rank >= BAL.maxRank ? 'max' : 'alone'; const v = from !== undefined && m.includes(g.cells[from]) ? g.cells[from] : near(u,m).v; g.cells[v.cell] = null; if (u.sp === 9 && v.sp !== 9) u.sp = v.sp; u.rank++; u.hot = BAL.hot+g.m.hot; u.cd = .25; u.ramp = 0; g.fuses++; g.chain = g.chainT > 0 ? g.chain+1 : 1; g.chainT = BAL.chain; g.best = Math.max(g.best,u.rank); const pts = 15*u.rank*u.rank*g.chain*(g.white > 0 ? 2 : 1); g.score += pts; const back = Math.round((BAL.back+u.rank)*(1+BAL.combo*(Math.min(g.chain,6)-1))*g.m.sparks); g.sparks += back; say(g,'fuse',u,v,g.chain,pts,back); addHeat(g,BAL.heat*(1+.18*(g.chain-1))); if (g.m.shock) for (const f of [...g.foes]) if (Math.hypot(f.x-u.x,f.y-u.y) < 110) hurt(g,f,power(g,u)*1.5*g.m.shock,'shock'); return 'ok'; }
function addHeat(g, k){ if (g.white > 0 || g.heat >= 1) return; g.heat = Math.min(1,g.heat+k*g.m.heat); if (g.heat >= 1) say(g,'full'); }
// игрок сам решает, когда выпустить ярость
function fury(g){ if (g.dead || g.ask || g.white > 0 || g.heat < 1) return false; g.white = BAL.white; say(g,'white'); return true; }
// зарядить героя в пушку замка: он катится по обоим рукавам дороги навстречу врагам
// переставить героя в пустую клетку или поменять двух местами
function swap(g, a, b){ const u = g.cells[a], v = g.cells[b]; g.cells[a] = v; g.cells[b] = u; for (const c of [a,b]) { const q = g.cells[c]; if (q) { q.cell = c; [q.x,q.y] = cellPos(c); } } }
function burn(g, c){ const u = g.cells[c]; if (!u || g.dead || g.ask || u.ice > 0) return false; g.cells[c] = null; g.burns++; const reach = 230+95*u.rank, dmg = BAL.hp*BAL.burn*Math.pow(BAL.rank,u.rank-1)*(1+.06*g.wave)*g.m.blast*g.m.dmg*(1+.10*((g.lv[u.sp]||1)-1)); say(g,'burn',u,reach); g.fire = {sp:u.sp, rank:u.rank, d:PEND, end:Math.max(0,PEND-reach), dmg, wait:.45, hit:new Set()}; addHeat(g,.05*u.rank); return true; }
function hurt(g, f, d, how){ if (f.hp <= 0 || (f.d < BAL.safe && how !== 'fire')) return; const b = f.boss !== undefined; if (b) d *= g.m.boss; if (f.shield > 0 && how !== 'fire' && how !== 'shock') { f.shield--; say(g,'shield',f); if (!f.shield) say(g,'unshield',f); return; } if (b && f.boss === 6 && f.mirror > 0 && how !== 'fire') { d *= .12; if (Math.random() < .3) say(g,'mirror',f); } f.hp -= d; f.flash = how === 'ray' || how === 'pool' ? Math.max(f.flash,.35) : 1; say(g,'hit',f,d,how); if (b && !f.half && f.hp < f.max*.5 && f.hp > 0) { f.half = true; f.v *= 1.3; say(g,'half',f); if (f.boss === 2) f.dash = .8; } if (f.hp <= 0) die(g,f); }
function die(g, f){ f.hp = 0; const i = g.foes.indexOf(f); if (i < 0) return; g.foes.splice(i,1); g.kills++; const b = f.boss !== undefined, F = FOE[f.k]||{}, two = (g.white > 0 ? 2 : 1)*(g.event === 'NIGHTFALL' || g.event === 'STAMPEDE' ? 2 : 1), pts = Math.round((b ? 400+120*g.wave : F.p*(1+.12*g.wave))*two), sp = Math.round((b ? 40+g.wave*4 : F.s*(1+.035*g.wave))*g.m.sparks*(g.event === 'STAMPEDE' ? 1.6 : 1)); g.score += pts; g.sparks += sp; g.gain += sp; if (f.gold) { g.beads++; say(g,'bead',f.x,f.y,1); } addHeat(g,b ? .2 : .007); say(g,'die',f,pts,sp);
  if (f.k === 3 && !b) for (const o of [-9,9]) foe(g,0,{d:Math.max(0,f.d+o),hp:.45,mini:1,s:f.s});
  if (b) { g.bosses++; const n = 2+Math.min(4,g.bosses); g.beads += n; say(g,'bead',f.x,f.y,n); say(g,'bossdie',f); g.askIn = 1.5; } }
function foe(g, k, o={}){ const F = FOE[k], s = o.s === undefined ? g.side = 1-g.side : o.s, h = hpOf(g.wave)*F.hp*(o.hp||1), f = {k, s, id:g.id++, d:o.d||0, max:h, hp:h, v:F.v*BAL.speed*(.94+Math.random()*.12)*(g.event === 'STAMPEDE' ? 1.22 : 1), slow:0, push:0, ph:Math.random()*9, flash:0, shield:k === 6 ? 3+Math.floor(g.wave/5) : 0, gold:o.gold, mini:o.mini, cast:2+Math.random()*2, x:-22, y:RY}; g.foes.push(f); say(g,'foe',f); return f; }
function bossOf(w){ return (w/4-1)%8; }
function startWave(g){ const w = ++g.wave, q = g.queue = []; g.wt = 0; g.event = ''; g.leak = 0;
  if (w%4 === 0) { const b = bossOf(w), h = hpOf(w)*BAL.bossHp*(w === 4 ? .62 : w === 8 ? .74 : 1); q.push([1.6,'boss',b,h]); for (let i = 0; i < 2+w/4; i++) q.push([5+i*4.2,w > 8 && i%2 ? 1 : 0]); say(g,'wave',w,'boss',b); return; }
  const ev = w > 4 && w%4 === 2 ? EVENT[w]||EVN[Math.floor(w/4)%5] : ''; g.event = ev; say(g,'wave',w,ev);
  const pool = [0]; if (w > 1) pool.push(1); if (w > 2) pool.push(0,2); if (w > 4) pool.push(3); if (w > 6) pool.push(4,1); if (w > 8) pool.push(5); if (w > 10) pool.push(6,2); let n = Math.round(BAL.many+w*BAL.more); const T = BAL.wave;
  if (ev === 'GOLD RUSH') { for (let i = 0; i < 9; i++) q.push([.3+i*.65,0,{gold:1,hp:.5}]); n = Math.round(n*.6); } if (ev === 'BAT CLOUD') { n = Math.round(n*.85); for (let i = 0; i < n; i++) q.push([.4+i*T*.75/n,4]); return; } if (ev === 'ICE RAIN') g.hail = 2;
  const fresh = {2:1,3:2,5:3,7:4,9:5,11:6}[w]; for (let i = 0; i < n; i++) { const k = fresh !== undefined && (i === 2 || i === n-2) ? fresh : pick(pool); q.push([.3+i*T*.78/n+(i%3 ? .0 : .25),k]); } q.sort((a,b) => a[0]-b[0]); }
const inRange = (g, u) => { const r = UNIT[u.sp].r*g.m.range, l = []; for (const f of g.foes) if (f.d > BAL.safe && Math.hypot(f.x-u.x,f.y-u.y) < r) l.push(f); return l.sort((a,b) => b.d-a.d); };
const crit = (g, u) => u.sp === 5 && Math.random() < (g.got[5] ? .5 : .25) ? 3 : 1;
function fireUnit(g, u, dt){ const l = inRange(g,u); u.foc = l[0] ? l[0].id : 0; const sp = u.sp, P = power(g,u);
  if (sp === 7) { u.bee -= dt*(u.hot > 0 || g.white > 0 ? 2 : 1); if (u.bee <= 0) { u.bee = 4; const s = Math.round((4+2.6*u.rank)*(g.got[7] ? 2 : 1)*g.m.sparks); g.sparks += s; say(g,'honey',u,s); } }
  if (u.cd > 0 || !l.length) { if (!l.length) u.ramp = 0; return; } const T = l[0]; u.cd += UNIT[sp].cd;
  if (sp === 11) { if (u.last !== T.id) { u.ramp = 0; u.last = T.id; } u.ramp = Math.min(1,u.ramp+UNIT[sp].cd/(g.got[11] ? 2 : 4)); say(g,'ray',u,T); hurt(g,T,P*UNIT[sp].cd*(1+4*u.ramp),'ray'); return; }
  say(g,'shoot',u,T);
  if (sp === 1) g.shots.push({sp, x:u.x, y:u.y-10, T, tx:T.x+Math.sign(T.dir||0)*T.v*.4, ty:T.y-6, t:0, L:.52, dmg:P, r:g.got[1] ? 72 : 48, rank:u.rank});
  else if (sp === 2) { let c = T, k = 1; const seen = [], n = g.got[2] ? 6 : 3, line = [[u.x,u.y-18]]; while (c && seen.length < n) { seen.push(c); line.push([c.x,c.y-14]); const p = c; c = near(p,g.foes.filter(f => f.d > BAL.safe && !seen.includes(f) && Math.hypot(f.x-p.x,f.y-p.y) < 95)); c = c && c.v; } say(g,'bolt',line,u.rank); for (const f of seen) { hurt(g,f,P*k,'bolt'); k *= .85; } }
  else if (sp === 3) { const dx = T.x-u.x, dy = T.y-14-(u.y-12), L = Math.hypot(dx,dy)||1, ex = u.x+dx/L*270, ey = u.y-12+dy/L*270; say(g,'beam',u,ex,ey); for (let n = g.got[3] ? 2 : 1; n--;) for (const f of [...g.foes]) { const px = f.x-u.x, py = f.y-14-(u.y-12), t = clamp((px*dx+py*dy)/L/270); if (Math.hypot(px-dx/L*270*t,py-dy/L*270*t) < 21) hurt(g,f,P,'beam'); } }
  else if (sp === 4) g.shots.push({sp, x:u.x, y:u.y-10, T, tx:T.x, ty:T.y-4, t:0, L:.45, dmg:P, d:T.d, rank:u.rank});
  else if (sp === 6) { say(g,'tide',u); for (const f of l) { hurt(g,f,P,'tide'); if (f.k !== 4) f.push += (f.boss !== undefined ? 4 : 17)*(g.got[6] ? 1.9 : 1)*(1+.08*u.rank); } }
  else if (sp === 10) { const n = g.got[10] ? 8 : 4; for (let i = 0; i < n; i++) g.shots.push({sp, x:u.x+(i%4-1.5)*9, y:u.y-6, T:l[i%l.length], v:430, t:0, dmg:P, rank:u.rank, k:i}); }
  else { const n = sp === 5 ? 3 : sp === 0 && g.got[0] ? 2 : 1; for (let i = 0; i < n; i++) { const c = crit(g,u); g.shots.push({sp, x:u.x, y:u.y-14, T, v:sp === 5 ? 640 : 520, t:-i*.07, dmg:P*c, crit:c > 1, rank:u.rank, k:i}); } } }
const someUnit = (g, f, r) => { const l = g.cells.filter(u => u && u.ice <= 0 && Math.hypot(u.x-f.x,u.y-f.y) < r); return l.length ? pick(l) : null; };
function freeze(g, u, t, f){ if (!u || u.ice > 0) return; u.web = f && f.boss === 1 ? 1 : 0; u.ice = g.m.thaw ? 1.2 : t; u.chip = 0; u.hot = 0; say(g,'freeze',u,f); }
// умения боссов
function bossSkill(g, f){ f.cast = [5,4.2,4.5,6,7,5,5,5.5][f.boss]*(f.half ? .75 : 1); say(g,'skill',f); if (f.boss === 0) { const l = g.cells.map((u,i) => i).sort(() => Math.random()-.5).slice(0,4), us = l.map(i => g.cells[i]); l.forEach((c,i) => { const u = us[(i+1)%4]; g.cells[c] = u; if (u) { u.cell = c; [u.x,u.y] = cellPos(c); } }); say(g,'shuffle'); }
  else if (f.boss === 1) for (let i = 0; i < 2; i++) freeze(g,someUnit(g,f,230),6,f); else if (f.boss === 2) f.dash = .7; else if (f.boss === 3) { const u = someUnit(g,f,150); if (u) { u.rank--; say(g,'gulp',f,u); if (!u.rank) g.cells[u.cell] = null; } } else if (f.boss === 4) { const r = clamp(Math.floor(f.y/62),0,ROWS-1); for (let c = r*COLS; c < r*COLS+COLS; c++) freeze(g,g.cells[c],4.5,f); }
  else if (f.boss === 5) { g.heat *= .5; g.white = 0; for (const u of g.cells) if (u) u.hot = 0; say(g,'gust',f); for (const e of g.foes) if (e !== f) e.fast = 1.6; } else if (f.boss === 6) { f.mirror = 2.4; } else if (f.boss === 7) for (let i = 0; i < 3; i++) foe(g,pick([0,1,3]),{d:Math.max(0,f.d-16-i*18),hp:.8,s:f.s}); }
function step(g, dt){ if (g.dead || g.ask) return; g.t += dt; g.sparks += BAL.income*g.m.sparks*dt; g.chainT -= dt; if (g.chainT <= 0) g.chain = 0; if (g.white > 0) { g.white -= dt; g.heat = Math.max(0,g.white/BAL.white); if (g.white <= 0) { g.white = 0; g.heat = 0; say(g,'cool'); } }
  if (g.askIn > 0) { g.askIn -= dt; if (g.askIn <= 0) { offer(g); return; } }
  // волны
  if (!g.wave) { g.rest -= dt; if (g.rest <= 0) startWave(g); } else { g.wt += dt; while (g.queue.length && g.queue[0][0] <= g.wt) { const q = g.queue.shift(); if (q[1] === 'boss') { const h = q[3], f = {boss:q[2], k:-1, s:g.wave%8 ? 0 : 1, id:g.id++, d:0, max:h, hp:h, v:BAL.bossV, slow:0, push:0, ph:0, flash:0, shield:0, cast:4, x:-22, y:RY}; g.foes.push(f); say(g,'foe',f); } else foe(g,q[1],q[2]); } const boss = g.foes.some(f => f.boss !== undefined); if (!g.queue.length && !boss && !(g.askIn > 0) && (g.wt > BAL.wave || !g.foes.length)) { if (!g.leak) { const b = 40*g.wave; g.score += b; say(g,'clear',g.wave,b); } startWave(g); } }
  if (g.event === 'ICE RAIN' && (g.hail -= dt) <= 0) { g.hail = 2.6; const l = g.cells.filter(u => u && u.ice <= 0); if (l.length) { const u = pick(l); say(g,'hail',u); freeze(g,u,5); } }
  // враги идут
  for (const f of [...g.foes]) { if (f.hp <= 0) continue; if (f.flash > 0) f.flash = Math.max(0,f.flash-dt*7); f.slow = 0; if (f.k !== 4) for (const p of g.pools) if (Math.hypot(p.x-f.x,p.y-f.y) < p.r+(f.boss !== undefined ? 14 : 6)) { f.slow = Math.max(f.slow,f.boss !== undefined ? .22 : .5); p.acc = (p.acc||0); hurt(g,f,p.dmg*dt*2.2,'pool'); if (f.hp <= 0) break; } if (f.hp <= 0) continue;
    let v = f.v*(1-f.slow)*(f.fast > 0 ? 1.5 : 1); if (f.fast > 0) f.fast -= dt; if (f.dash > 0) { f.dash -= dt; v *= 5.5; } if (f.boss !== undefined && f.wind > 0) { f.wind -= dt; v = 0; if (f.wind <= 0) bossSkill(g,f); } if (f.push > .5) { const p = Math.min(f.push,110*dt); f.push -= p; f.d = Math.max(0,f.d-p); } else f.d += v*dt; f.mv = v; f.ph += v*dt; const b = pathAt(f.d,f.s); f.x = b.x; f.y = b.y; f.dir = b.dir; if (f.mirror > 0) f.mirror -= dt;
    if (f.boss !== undefined && f.d > 50 && !(f.wind > 0)) { f.cast -= dt; if (f.cast <= 0) { f.wind = .6; say(g,'wind',f); } } if (f.k === 5) { f.cast -= dt; if (f.cast <= 0) { f.cast = 5; const u = someUnit(g,f,120); if (u) freeze(g,u,4.5,f); } }
    if (f.d >= PEND) { g.foes.splice(g.foes.indexOf(f),1); g.leak = 1; if (f.gold) { say(g,'slip',f); continue; } const n = f.boss !== undefined ? 2 : 1; g.lives = Math.max(0,g.lives-n); say(g,'leak',f,n); if (f.boss !== undefined) g.askIn = 0; if (g.lives <= 0) { g.dead = true; say(g,'dead'); return; } } }
  // герои
  for (const u of g.cells) { if (!u) continue; if (u.ice > 0) { u.ice -= dt; if (u.ice <= 0) say(g,'free',u); continue; } if (u.hot > 0) u.hot -= dt; let s = g.m.spd*(u.hot > 0 || g.white > 0 ? 2 : 1), wake = 0; for (const v of g.cells) if (v && v.sp === 8 && v !== u && v.ice <= 0 && Math.abs(v.cell%COLS-u.cell%COLS) < 2 && Math.abs(Math.floor(v.cell/COLS)-Math.floor(u.cell/COLS)) < 2) wake = Math.max(wake,(.22+.07*v.rank)*(g.got[8] ? 1.6 : 1)); u.wake = wake; u.cd -= dt*s*(1+wake); if (u.cd < -.3) u.cd = -.3; fireUnit(g,u,dt); if (g.dead) return; }
  // снаряды
  for (let i = g.shots.length-1; i >= 0; i--) { const s = g.shots[i]; s.t += dt; if (s.t < 0) continue; if (s.L) { if (s.t >= s.L) { g.shots.splice(i,1); if (s.sp === 1) { say(g,'splash',s); for (const f of [...g.foes]) if (Math.hypot(f.x-s.tx,f.y-6-s.ty) < s.r) hurt(g,f,s.dmg,'splash'); } else { const p = {d:s.d, r:30, dmg:s.dmg*1.5, t:0, L:g.got[4] ? 8 : 4, x:s.tx, y:s.ty+4, rank:s.rank}; g.pools.push(p); say(g,'pool',p); } } continue; }
    if (s.T.hp <= 0 || !g.foes.includes(s.T)) { const n = near(s,g.foes.filter(f => f.d > BAL.safe && Math.hypot(f.x-s.x,f.y-s.y) < 120)); if (!n) { g.shots.splice(i,1); say(g,'fizz',s); continue; } s.T = n.v; } const dx = s.T.x-s.x, dy = s.T.y-14-s.y, L = Math.hypot(dx,dy), m = s.v*dt; if (L <= m+6) { g.shots.splice(i,1); hurt(g,s.T,s.dmg,s.crit ? 'crit' : 'shot'); } else { s.x += dx/L*m; s.y += dy/L*m; s.a = Math.atan2(dy,dx); } }
  for (let i = g.pools.length-1; i >= 0; i--) if ((g.pools[i].t += dt) > g.pools[i].L) g.pools.splice(i,1);
  // волна огня из замку
  if (g.fire) { const f = g.fire; if (f.wait > 0) f.wait -= dt; else { f.d -= 560*dt; for (const e of [...g.foes]) if (!f.hit.has(e) && e.d >= f.d) { f.hit.add(e); if (e.d > f.end) { e.push += e.boss !== undefined ? 10 : 34; hurt(g,e,f.dmg*(e.boss !== undefined ? 2.2 : 1),'fire'); } } if (f.d <= f.end) g.fire = null; } } }
function offer(g){ const l = RECIPE.map((r,i) => i).filter(i => { const r = RECIPE[i]; return !(r[3] && g.taken && g.taken.includes(i)) && (r[4] === undefined || g.team.includes(r[4])) && !(i === 7 && g.lives >= 5); }).sort(() => Math.random()-.5); g.ask = l.slice(0,3); say(g,'ask'); }
function choose(g, k){ const i = g.ask[k], r = RECIPE[i]; g.ask = null; (g.taken = g.taken||[]).push(i); if (r[2]) r[2](g); else g.got[r[4]] = 1; say(g,'chosen',i); }
function revive(g){ g.dead = false; g.revives++; g.lives = 2; const n = g.foes.length; for (const f of [...g.foes]) { if (f.boss !== undefined) { f.d = Math.max(0,f.d-330); f.push = 0; } else { f.hp = 0; g.foes.splice(g.foes.indexOf(f),1); say(g,'die',f,0,3); g.sparks += 3; } } g.sparks += 60+g.wave*8; g.white = BAL.white; g.heat = 1; say(g,'revive',n); }
