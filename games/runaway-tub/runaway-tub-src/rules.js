/* ================= НАСТРОЙКИ БАЛАНСА ================= */
const SPEED0 = 25, SPEED_ZONE = 1.4, SPEED_MAX = 44; // скорость (метров в секунду): на старте, прибавка за каждое место, потолок
const GAP = [25,11.5], HARD_RISE = 7;      // метров между рядами препятствий: в начале и на полной сложности; через сколько мест сложность полная
const LAUNCH_BEST = 13, LAUNCH_OK = 6;    // рывок со старта: стрелка в зелёном и просто нажал
const STEER = 17;                         // сколько метров вбок проходит ванна, если провести палец через весь экран
const HIT_WATER = .42, SPILL_TIME = 1.5, DRY = .009; // сколько воды уносит удар, сколько секунд после него нельзя удариться снова, сколько испаряется за секунду
const HIT_DUCKS = 5;                      // сколько уток улетает от удара
const DUCKS_MAX = 14, DUCKS_STEP = 3;     // длина клина и сколько уток нужно на следующий множитель
const HEAT_DUCK = .013, HEAT_NEAR = .05, HEAT_SPIN = .09, HEAT_SMASH = .02, HEAT_SPRING = .10; // чем греем воду до кипения
const BOIL_T = 6;                         // секунд в режиме BOIL
const SPRING_WATER = .13, GATE_WATER = .03; // сколько воды даёт источник и ворота нового места
const REVIVES = 2;                        // HOT REFILL за рекламу: раз за спуск
const PTS_METER = .5, PTS_DUCK = 4, PTS_NEAR = 15, PTS_SMASH = 8, PTS_SPIN = 40, PTS_LAND = 15, PTS_GATE = 60; // очки, умножаются на клин
const GRAV = 21;                          // сила тяжести в прыжке
const TOKENS_RUN = [2,3];                 // жетонов в одном месте: от и до
const GOLD_DUCK = .10;                    // вероятность золотой утки в новом месте (даёт 5 жетонов)
const TUBS = [ // ванны: цена в жетонах и умение; sea — только за спуск до моря
  {id:'copper', n:'OLD COPPER',  d:'FAITHFUL AND WARM',            pr:0},
  {id:'barrel', n:'SAUNA BARREL',d:'SPILLS 20% LESS WATER',        pr:40,  spill:.8},
  {id:'zinc',   n:'WASH DAY',    d:'DUCKS COME FROM FAR AWAY',     pr:75,  magnet:1.9},
  {id:'claw',   n:'LION FEET',   d:'STEERS FASTER',                pr:130, steer:1.22},
  {id:'cup',    n:'TEA FOR ONE', d:'SPINS PAY DOUBLE',             pr:210, spin:2},
  {id:'melon',  n:'HALF MELON',  d:'SMASHING HEATS THE WATER',     pr:320, smash:3},
  {id:'shell',  n:'PEARL SHELL', d:'SPRINGS REFILL TWICE AS MUCH', pr:480, spring:2},
  {id:'kettle', n:'BIG KETTLE',  d:'BOILS 3 SECONDS LONGER',       pr:680, boil:3},
  {id:'marble', n:'EMPEROR',     d:'LOSES ONLY 2 DUCKS WHEN HIT',  pr:920, keep:2},
  {id:'boot',   n:'GIANT BOOT',  d:'STARTS WITH 6 DUCKS',          pr:1250,ducks:6},
  {id:'rocket', n:'STEAM ROCKET',d:'STARTS ALREADY BOILING',       pr:1700,start:1},
  {id:'gold',   n:'SEA KING',    d:'EVERYTHING PAYS 30% MORE',     pr:-1,  sea:1, pts:1.3}];
const RANKS = [ // звания за сумму очков; каждое открывает шапку
  ['TOWEL BOY',0,'towel'],['BATHER',4000,'cap'],['SPLASHER',14000,'orange'],['SOAP KNIGHT',35000,'alpine'],['STEAM CAPTAIN',75000,'captain'],['DUCK GENERAL',150000,'diver'],['LORD OF FOAM',280000,'top'],['KING OF THE HILL',500000,'crown']];
const JOBS = [ // задания на день: ключ, текст, сколько, награда жетонами
  ['duck','COLLECT % DUCKS',[40,80,140],[5,8,12]],['smash','SMASH % THINGS',[12,25,45],[5,8,12]],['near','% CLOSE CALLS',[8,16,28],[5,8,12]],['spin','SPIN % TIMES IN THE AIR',[4,9,16],[6,9,13]],['boil','BOIL % TIMES',[2,4,7],[5,8,12]],['gate','PASS % GATES',[5,10,18],[6,9,13]],['fleet','FLY WITH % DUCKS',[8,11,14],[5,8,12]],['tok','PICK UP % TOKENS',[8,16,28],[5,8,11]]];
const GIFTS = [6,8,10,12,15,18,30];       // подарок из крана по дням подряд
const SHARE_URL = '';                     // адрес игры в магазине, когда он появится

/* ---------- мелкая математика ---------- */
const TAU = Math.PI*2, sin = Math.sin, cos = Math.cos, abs = Math.abs, W = 390;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a+(b-a)*t, sm = (a, b, x) => { x = clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); }, rnd = (a=1, b=0) => b+Math.random()*(a-b), pick = a => a[Math.random()*a.length|0], ease = (dt, k) => 1-Math.exp(-dt*k), out3 = t => 1-Math.pow(1-clamp(t,0,1),3), backO = t => { t = clamp(t,0,1)-1; return 1+2.7*t*t*t+1.7*t*t; };
const fmt = n => Math.round(n).toLocaleString('en-US'), hx = c => [1,3,5].map(i => parseInt(c.substr(i,2),16)), h1 = n => { n = Math.sin(n*127.1)*43758.5453; return n-Math.floor(n); };
let seed_ = 7; const sr = () => { seed_ = (seed_*16807)%2147483647; return seed_/2147483647; }; // повторяемая случайность для моделей
/* ---------- сохранение ---------- */
const KEY = 'runaway_tub_1', save = Object.assign({best:0, low:0, coins:0, tub:'copper', own:['copper'], hat:'towel', sum:0, runs:0, cards:[], sfx:1, mus:1, q:2, qf:[0,0,0,0], day:'', streak:0, gift:0, jobs:[], sea:0, tut:0}, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
const store = () => { try { localStorage.setItem(KEY,JSON.stringify(save)); } catch (e) {} };
