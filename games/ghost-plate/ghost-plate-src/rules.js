/* ================= НАСТРОЙКИ БАЛАНСА ================= */
const SPEED_START = 22, SPEED_MAX = 34;  // скорость машины (метров в секунду): в начале и к 14-му этапу
const SIDE = .37;                        // как сильно палец уводит машину вбок (угол хода, радианы)
const FOLLOW = 7;                        // как быстро машина слушается пальца: больше — резче
const PUSH = .22;                        // как сильно поворот выносит наружу: без руления уедешь к бортику
const ANGLE = .56, ANGLE_IN = .36;       // угол заноса на прямой и прибавка, если рулишь внутрь поворота
const SPRING = 8.5, DAMP = .60;          // занос как пружина: скорость и упругость (меньше DAMP — больше качает)
const BOOST = 4.5;                       // рывок скорости после длинного заноса (метров в секунду)
const DRIFT_ON = .17;                    // с какого угла (радианы) занос начинает приносить очки
const POINTS = 40;                       // очков в секунду за крупный занос на x1
const MULT_STEP = 2.6, MULT_MAX = 8;     // секунд заноса до следующего множителя (дальше чуть дольше) и его потолок
const MULT_HOLD = 1.8;                   // сколько секунд множитель ждёт без заноса
const GOAL = [420,800,1300,1400,1900,2400,3000,3200,3900,4500,5200,5600], GOAL_UP = 600; // очков на этап и прибавка за каждый следующий
const SCAN = .40;                        // сколько цифр номера в секунду открывает один патруль вблизи
const SCAN_FAR = 27;                     // с какого расстояния (метры) он видит номер
const BLIND = .80;                       // секунд в густом дыму, чтобы патрульный потерял дорогу
const REDLINE_T = 6, REDLINE_GAIN = .125; // секунды режима силы и как быстро копится
const REVIVES = 2;                       // NEW PLATE за рекламу: раз за заезд
const COP_MAX = [1,1,2,2,2,2,3,3,2,3,4,4]; // сколько патрулей одновременно по этапам
const COIN_STAGE = 3, GOLD_T = 7, GOLD_COINS = 7, BOSS_COINS = [3,4,5,6]; // монеты
const EVENTS = {rain:['DOWNPOUR','SLIPPERY · DOUBLE POINTS'], snow:['FIRST SNOW','VERY SLIPPERY · DOUBLE POINTS'], black:['BLACKOUT','THE CITY GOES DARK · DOUBLE POINTS'], cones:['ROAD WORKS','SMASH THE CONES'], ramps:['BIG AIR','HIT THE RAMPS'], taxi:['TAXI HOUR','PASS THEM CLOSE']};
const BOSS = [ // вершины: каждый полицейский босс проверяет своё умение
  {id:'bull', n:'THE BULL', tip:'DODGE WHEN THE ROAD TURNS RED', hp:3300}, {id:'spikes', n:'SPIKE VAN', tip:'STEER AROUND THE SPIKES', hp:2900}, {id:'twins', n:'THE TWINS', tip:'SLAP THEM WITH YOUR TAIL', hp:4400},
  {id:'block', n:'BLOCKADE', tip:'FIND THE GAP', hp:2900}, {id:'veteran', n:'THE VETERAN', tip:'HE READS PLATES FROM FAR AWAY', hp:2700}, {id:'search', n:'SEARCHLIGHT', tip:'STAY OUT OF THE LIGHT', hp:2300}];
const NEED_BOSS = [0,1,3,6,10,15];       // сколько боссов победить, чтобы открыть трассу
const SMOKES = [ // цвет дыма: цена в монетах
  {n:'WHITE', c:['#e8e6e2','#cfccc8'], pr:0},{n:'CHARCOAL', c:['#5c5a5c','#3a383a'], pr:40},{n:'PEACH', c:['#f2b48c','#e88c6c'], pr:90},{n:'MATCHA', c:['#a9c27a','#7fa35c'], pr:160},{n:'INK BLUE', c:['#6f8fd0','#3f5ea8'], pr:260},{n:'SAKURA', c:['#f3b6c8','#e58aa8'], pr:400},{n:'VERMILION', c:['#f0603c','#b8301c'], pr:620},{n:'GOLD DUST', c:['#f0cf78','#c8963a'], pr:950}];
const GLOWS = [ // неон под днищем: цена в монетах
  {n:'HOT PINK', c:'#ff2f7e', pr:0},{n:'ICE', c:'#1fd8ff', pr:30},{n:'AMBER', c:'#ff9a1e', pr:70},{n:'LIME', c:'#5dff5a', pr:120},{n:'VIOLET', c:'#8a45ff', pr:200},{n:'BLOOD', c:'#ff2414', pr:320},{n:'MOON', c:'#dfe9ff', pr:500},{n:'ALL COLORS', c:'#ffffff', pr:900, rb:1}];
const RANKS = [['LEARNER',0],['SIDE STREET',5000],['NIGHT OWL',20000],['SLIDER',50000],['SMOKE MAKER',110000],['ROOF CAT',220000],['HARD TO READ',420000],['NO NUMBER',750000],['GHOST',1400000]];
const JOBS = [ // задания на день: ключ, текст, сколько, награда
  ['drift','DRIFT % SECONDS',[60,120,200],[6,9,13]],['wreck','LOSE % COPS IN SMOKE',[5,10,18],[6,9,13]],['boss','BEAT % BOSSES',[1,2,3],[8,12,16]],['coin','PICK UP % COINS',[10,18,28],[5,8,12]],['red','GO REDLINE % TIMES',[2,4,6],[6,9,13]],['close','% CLOSE CALLS',[5,9,15],[6,9,12]],['stage','REACH STAGE %',[4,6,9],[7,11,15]],['maps','RACE ON % ROADS',[1,2,3],[4,8,12]]];
const SHARE_URL = '';                    // адрес игры в магазине, когда он появится
