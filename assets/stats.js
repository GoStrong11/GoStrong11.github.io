// Общая статистика: сколько раз игру запускали и сколько в неё наиграли.
// Своего сервера у сайта нет, поэтому числа хранит бесплатный счётчик Abacus. Если он не отвечает, сайт и игры работают как обычно, просто без чисел.
const API = 'https://abacus.jasoncameron.dev/', SPACE = 'p8k5t73zux04omys';
const TEST = ['localhost', '127.0.0.1'].includes(location.hostname); // запуски со своего компьютера не считаем
const FRESH = 3 * 60e3; // столько помним число, прежде чем спросить снова

/** Имя счётчика. Название игры наружу не отдаём, только короткий код из него. */
function key(kind, slug) {
  let h = 2166136261;
  for (const c of slug) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return `${kind}-${h.toString(36)}`;
}

let memory = {};
try { memory = JSON.parse(localStorage.site_stats) || {}; } catch { /* первый заход или хранилище закрыто */ }
const remember = (k, v) => { memory[k] = [v, Date.now()]; try { localStorage.site_stats = JSON.stringify(memory); } catch { /* не страшно */ } return v; };

async function call(what, k) {
  const r = await fetch(`${API}${what}/${SPACE}/${k}`, { referrerPolicy: 'no-referrer', keepalive: what === 'hit', signal: AbortSignal.timeout?.(9000) });
  if (r.status === 404) return 0; // счётчик появится после первого запуска
  if (!r.ok) throw new Error('stats ' + r.status);
  return (await r.json()).value;
}

// Счётчик разрешает 30 запросов за 10 секунд. Первые 14 уходят сразу, дальше по два в секунду
let spare = 14, since = Date.now();
async function turn() {
  for (; ;) {
    const now = Date.now(); spare = Math.min(14, spare + (now - since) / 500); since = now;
    if (spare >= 1) { spare--; return; }
    await new Promise(r => setTimeout(r, 250));
  }
}

const asked = new Map();
function read(k) {
  const m = memory[k];
  if (m && Date.now() - m[1] < FRESH) return Promise.resolve(m[0]);
  if (!asked.has(k)) asked.set(k, turn().then(() => call('get', k)).then(v => remember(k, v)).catch(() => m ? m[0] : null).finally(() => asked.delete(k)));
  return asked.get(k);
}

/** Сколько раз запускали. null — число узнать не вышло. */
export const plays = slug => read(key('run', slug));
/** Сколько минут наиграли все вместе. */
export const minutes = slug => read(key('min', slug));

async function add(kind, slug) {
  if (TEST) return;
  const k = key(kind, slug);
  for (const pause of [0, 4000]) try { await new Promise(r => setTimeout(r, pause)); remember(k, await call('hit', k)); return; } catch { /* пробуем ещё раз */ }
}

/** Игру запустили. */
export const addPlay = slug => add('run', slug);

/** Считает время в игре. active() говорит, играют ли прямо сейчас. Первую минуту засчитываем на 30-й секунде: так ошибка в среднем нулевая. */
export function clock(slug, active) {
  let sec = 0, next = 30;
  setInterval(() => { if (active() && ++sec >= next) { next += 60; add('min', slug); } }, 1000);
}
