// Админка: вход по ключу GitHub, добавление и обновление игр, настройки сайта.
import { el, logo, copy, toast } from '../assets/core.js';
import { GitHub } from './gh.js';
import { readFiles, slugify } from './files.js';
import { Preview, fromImage } from './capture.js';

const KEY_URL = 'https://github.com/settings/tokens/new?scopes=public_repo&description=' + encodeURIComponent('Сайт с играми');
const CORE = ['index.html', '404.html', 'README.md', 'assets/site.css', 'assets/core.js', 'assets/bg.js', 'assets/home.js', 'assets/play.js', 'assets/fx.js', 'assets/qr.js', 'assets/stats.js', 'assets/icon.svg',
  'admin/index.html', 'admin/admin.css', 'admin/admin.js', 'admin/gh.js', 'admin/files.js', 'admin/capture.js', 'admin/mp4.js'];
const RESERVED = new Set(['assets', 'admin', 'games', 'covers']);
const ART = ['cover', 'phone', 'video', 'phoneVideo'];
const LANGS = [['en', 'английский'], ['uk', 'украинский']];
const ABOUT = {
  en: 'We make games that open right in the browser. Graphics, light, sound and music are written in code, so a whole game weighs less than a single photo.',
  uk: 'Ми робимо ігри, які відкриваються просто в браузері. Графіка, світло, звук і музика в них написані кодом, тому ціла гра важить менше за одну фотографію.',
};
const EXT = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png', 'video/mp4': 'mp4', 'video/webm': 'webm' };
/** Когда снята обложка: время записано в имени файла. */
const shotAt = g => parseInt(g.cover?.match(/-([0-9a-z]+)\.\w+$/)?.[1] || '0', 36);
const main_ = v => v?.en || v?.uk || '';
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);

const app = document.querySelector('#app');
let gh, data, preview;
let code = LOCAL ? null : new URL(import.meta.url).searchParams.get('v'); // версия сайта, с которой работает эта вкладка

const show = (...kids) => { preview?.stop(); preview = null; clearInterval(show.timer); app.replaceChildren(...kids.filter(Boolean)); scrollTo(0, 0); };
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const mb = n => n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' МБ' : Math.max(1, Math.round(n / 1024)) + ' КБ';
const local = async p => { const r = await fetch('../' + p, { cache: 'no-store' }); if (!r.ok) throw new Error('Не нашёл файл ' + p); return r.blob(); };
const field = (label, input, hint) => el('label.field', {}, el('span', {}, label), input, hint && el('small', {}, hint));

/** Одно поле на двух языках. Пустой перевод сайт заменит английским. */
function texts(id, value = {}, rows = 1) {
  const inputs = LANGS.map(([k, name]) => el(rows > 1 ? 'textarea' : 'input', { id: id + k, value: value?.[k] || '', rows: rows > 1 ? rows : null, 'aria-label': name }));
  const box = el('div.tri', {}, LANGS.map(([k], i) => el('label', {}, el('b', {}, k === 'uk' ? 'UA' : k.toUpperCase()), inputs[i])));
  box.read = () => Object.fromEntries(LANGS.map(([k], i) => [k, inputs[i].value.trim()]).filter(x => x[1]));
  return box;
}
const field3 = (label, box, hint) => el('div.field', {}, el('span', {}, label), box, hint && el('small', {}, hint));

/** Кнопка с работой: пока идёт — неактивна, ошибка показывается под ней. */
function job(btn, note, fn) {
  btn.addEventListener('click', async e => {
    e.preventDefault();
    if (btn.disabled) return;
    btn.disabled = true; note.className = 'note'; note.textContent = '';
    try { await fn(msg => { note.textContent = msg; }); } catch (err) { console.error(err); note.className = 'note bad'; note.textContent = err.message; }
    btn.disabled = false;
  });
  return btn;
}

/* ---------- страницы, которые собирает админка ---------- */

const FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geologica:wght@400;600;800;900&family=JetBrains+Mono:wght@700&family=Outfit:wght@400;600;800;900&family=Space+Mono:wght@700&display=swap">';

function og(title, desc, image, link) {
  return [`<meta property="og:type" content="website">`, `<meta property="og:title" content="${esc(title)}">`, desc && `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${esc(link)}">`, image && `<meta property="og:image" content="${esc(gh.live + image)}">`,
    `<meta name="twitter:card" content="summary_large_image">`].filter(Boolean).join('\n');
}

/** Дописывает к стилям и скриптам номер версии, чтобы после обновления браузер не смешал старые файлы с новыми. up — путь к корню сайта. */
function fresh(html, up = './') {
  const v = data.code;
  if (!v) return html;
  const map = Object.fromEntries(CORE.filter(p => p.endsWith('.js')).map(p => [up + p, `${up + p}?v=${v}`]));
  html = html.replace(/<!--v-->.*?<!--\/v-->\n?/s, '').replace(/((?:href|src)="(?!https?:)[^"?]+\.(?:css|js))(?:\?v=\w*)?"/g, `$1?v=${v}"`);
  return html.replace('<link rel="icon"', () => `<!--v--><script type="importmap">${JSON.stringify({ imports: map })}</script><!--/v-->\n<link rel="icon"`);
}

/** Страница игры с карточкой для Telegram и других мессенджеров. Афиша стоит в ней сразу, до загрузки скриптов. */
function gamePage(g) {
  const tall = g.orient === 'portrait', poster = tall ? g.phone || g.cover : g.cover;
  return fresh(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(g.title)} | ${esc(data.site.name)}</title>
<meta name="description" content="${esc(main_(g.desc) || g.title)}">
<meta name="theme-color" content="#0a0a0f">${g.hidden ? '\n<meta name="robots" content="noindex">' : ''}
${og(g.title, main_(g.desc) || 'Play right in the browser', g.cover, gh.live + g.slug + '/')}
<link rel="icon" href="../assets/icon.svg">
${FONTS}
<link rel="stylesheet" href="../assets/site.css">
</head>
<body class="game playing" data-game="${esc(g.slug)}" data-orient="${tall ? 'portrait' : 'landscape'}" style="--c:${esc(g.color)}">
<div id="app"><header class="bar"></header><main><div class="stage">${poster ? `<picture>${g.phone && !tall ? `<source media="(max-aspect-ratio: 1/1)" srcset="../${esc(g.phone)}">` : ''}<img class="poster" src="../${esc(poster)}" alt=""></picture>` : ''}</div></main></div>
<script type="module" src="../assets/play.js"></script>
</body>
</html>
`, '../');
}

function homePage(html) {
  const first = data.games.find(g => !g.hidden && g.cover);
  const block = `<!--og-->\n${og(data.site.name, 'Game studio. Our games open right in the browser, nothing to download.', first?.cover, gh.live)}\n<!--/og-->`;
  html = html.replace(/<title>.*?<\/title>/s, () => `<title>${esc(data.site.name)}</title>`);
  return fresh(/<!--og-->/.test(html) ? html.replace(/<!--og-->.*<!--\/og-->/s, () => block) : html.replace('</head>', () => block + '\n</head>'));
}

/* ---------- публикация ---------- */

/** Свежий список игр. Вкладку, открытую до обновления сайта, дальше не пускает: она записала бы страницы старого вида. */
async function load(read) {
  const now = JSON.parse(await read('games.json'));
  if (now.code !== code) throw new Error('Сайт обновили, пока эта вкладка была открыта. Перезагрузи её (F5) и повтори. Если не помогло, подожди минуту.');
  return now;
}

/** Оставляет в текстах сайта только его языки. Остальные при любой записи уходят и из games.json. */
function speak(d) {
  const keep = LANGS.map(l => l[0]);
  for (const box of [d.site.about, ...d.games.flatMap(g => [g.tag, g.desc, g.how])]) for (const k of Object.keys(box || {})) if (!keep.includes(k)) delete box[k];
  return d;
}

/** Записи на сайт идут по одной: следующая ждёт предыдущую. */
let line = Promise.resolve();
const inLine = fn => (...a) => { const p = line.then(() => fn(...a)); line = p.catch(() => { }); return p; };

/* Порядок игр. На экране меняется сразу, на сайт уходит одной записью, когда перестали нажимать. order — нужный порядок, который ещё не записан */
let order = null, orderTimer, orderNote;
const inOrder = games => {
  if (!order) return games;
  const at = g => order.indexOf(g.slug);
  return [...games.filter(g => at(g) < 0), ...games.filter(g => at(g) >= 0).sort((a, b) => at(a) - at(b))];
};
const orderSay = (msg, cls = '') => { if (orderNote) { orderNote.className = 'note order ' + cls; orderNote.textContent = msg; } };
async function saveOrder() {
  const want = order;
  if (!want) return;
  try {
    await publish('Порядок игр', [], () => { }, () => { });
    if (order === want) { order = null; orderSay('Порядок сохранён. На сайте он поменяется примерно через минуту.', 'good'); }
  } catch (e) { console.error(e); orderSay(`Порядок пока не сохранился. ${e.message}`, 'bad'); }
}
function setOrder() {
  order = data.games.map(g => g.slug); orderSay('Сохраняю порядок…');
  clearTimeout(orderTimer); orderTimer = setTimeout(saveOrder, 800);
}
addEventListener('beforeunload', e => { if (order) e.preventDefault(); }); // порядок ещё не записан

/** files — тяжёлые файлы. change меняет data прямо перед записью и возвращает { puts, drop }, если нужны ещё страницы или удаление. */
const publish = inLine(async (message, files, change, say) => {
  say('Готовлю файлы…');
  await load(p => gh.read(p));
  await gh.commit(message, files, async read => {
    data = speak(await load(read)); data.games = inOrder(data.games);
    const { puts = [], drop = [] } = change() || {};
    data.stamp = Date.now();
    return { puts: [...puts, { path: 'index.html', data: homePage(await read('index.html')) }, { path: 'games.json', data: JSON.stringify(data, null, 1) }], drop };
  }, p => say(`Загружаю… ${Math.round(p * 100)}%`));
  return data.stamp;
});

/** Экран «готово»: ссылка сразу, статус обновляется, когда сайт пересоберётся. */
function done(title, link, stamp) {
  const state = el('p.note', {}, 'GitHub собирает сайт, обычно это занимает около минуты. Пока он не закончит, по ссылке будет ошибка 404. Кнопка «Открыть» появится здесь сама.');
  const open = el('a.btn', { href: link, target: '_blank', rel: 'noopener', hidden: true }, 'Открыть'); // раньше времени там 404
  show(head(), el('section.card.done', {}, el('h1', {}, title), el('div.link', {}, el('code', {}, link), el('button.btn.red', { type: 'button', onclick: async () => { await copy(link); toast('Ссылка скопирована'); } }, 'Скопировать ссылку')),
    state, el('div.row', {}, open, el('button.btn', { type: 'button', onclick: main }, 'К списку игр'))));
  gh.waitLive(stamp).then(ok => {
    state.textContent = ok ? 'Готово, на сайте уже новая версия.' : 'GitHub публикует дольше обычного. Проверь ссылку через несколько минут.';
    state.className = ok ? 'note good' : 'note';
    open.hidden = false;
  });
}

/* ---------- экраны ---------- */

function head() {
  return el('header', {}, el('a', { href: '#', onclick: e => { e.preventDefault(); if (data) main(); }, 'aria-label': 'К списку игр' }, logo(data?.site.name || 'NONSTOP STUDIO')),
    data && gh.live && el('nav', {}, el('button.btn', { type: 'button', onclick: settings }, 'Настройки'), el('a.btn', { href: gh.live, target: '_blank', rel: 'noopener' }, 'Открыть сайт')));
}

function login() {
  const key = el('input', { type: 'password', name: 'password', id: 'key', autocomplete: 'current-password', required: true, placeholder: 'ghp_…' });
  const note = el('p.note'), btn = el('button.btn.red', { type: 'submit' }, 'Войти');
  const form = el('form', {}, el('input', { type: 'text', name: 'username', autocomplete: 'username', value: 'Админ сайта', hidden: true }), field('Ключ от сайта', key), btn, note);
  job(btn, note, async say => {
    if (!key.value.trim()) throw new Error('Вставь ключ. Где его взять, написано ниже.');
    say('Вхожу…');
    gh = new GitHub(key.value.trim());
    const ready = await gh.connect();
    try { // браузер предложит запомнить ключ, как обычный пароль
      if (window.PasswordCredential) navigator.credentials.store(new PasswordCredential({ id: 'Админ сайта', password: gh.token })).then(() => navigator.credentials.preventSilentAccess()).catch(() => { });
    } catch { /* не поддерживается */ }
    if (ready) { data = JSON.parse(await gh.read('games.json')); code ??= data.code; main(); } else first();
  });
  show(head(), el('section.card.login', {}, el('h1', {}, 'Вход в админку'), form,
    el('details', { open: !key.value }, el('summary', {}, 'Где взять ключ'),
      el('ol', {},
        el('li', {}, 'Открой ', el('a', { href: KEY_URL, target: '_blank', rel: 'noopener' }, 'страницу создания ключа'), '. Если аккаунта GitHub нет, он предложит зарегистрироваться, это бесплатно.'),
        el('li', {}, 'В поле Expiration выбери No expiration, чтобы ключ не закончился. Ниже должна стоять одна галочка, public_repo.'),
        el('li', {}, 'Нажми зелёную кнопку Generate token внизу и скопируй ключ. Он начинается с ghp_.'),
        el('li', {}, 'Вставь его сюда и разреши браузеру запомнить пароль.')),
      el('p', {}, 'Ключ даёт доступ к сайту. Никому его не показывай.'))));
}

/** Самая первая публикация: только с компьютера, где лежит папка сайта. */
function first() {
  const note = el('p.note'), btn = el('button.btn.red', { type: 'button' }, 'Опубликовать сайт');
  if (!LOCAL) { show(head(), el('section.card', {}, el('h1', {}, 'Сайт не найден'), el('p', {}, `В аккаунте ${gh.owner} нет сайта с играми. Проверь, что ключ создан в том же аккаунте.`), el('button.btn', { type: 'button', onclick: login }, 'Назад'))); return; }
  job(btn, note, async say => {
    say('Создаю место для сайта…');
    await gh.prepare();
    try { data = JSON.parse(await (await local('games.json')).text()); } catch { data = { site: { name: 'NONSTOP STUDIO', contact: '', about: ABOUT }, games: [] }; }
    data.stamp = Date.now(); data.code = data.stamp.toString(36);
    const puts = [{ path: '.nojekyll', data: '' }, ...await codeFiles()];
    for (const g of data.games) {
      for (const f of g.files) puts.push({ path: `games/${g.slug}/${f}`, data: await local(`games/${g.slug}/${f}`) });
      for (const f of ART.map(k => g[k])) if (f) puts.push({ path: f, data: await local(f) });
      puts.push({ path: g.slug + '/index.html', data: gamePage(g) });
    }
    puts.push({ path: 'games.json', data: JSON.stringify(data, null, 1) });
    await gh.commit('Первая публикация сайта', puts, undefined, p => say(`Загружаю… ${Math.round(p * 100)}%`));
    say('Включаю сайт…');
    const on = await gh.enablePages(), stamp = data.stamp;
    code = data.code;
    done('Сайт опубликован', gh.live, stamp);
    if (!on) app.querySelector('.done').append(el('p', {}, 'Если через пару минут сайт не откроется, зайди в ',
      el('a', { href: `https://github.com/${gh.owner}/${gh.repo}/settings/pages`, target: '_blank', rel: 'noopener' }, 'настройки Pages'), `, выбери ветку ${gh.branch} и нажми Save.`));
  });
  show(head(), el('section.card', {}, el('h1', {}, 'Осталось опубликовать'), el('p', {}, `Вошёл как ${gh.owner}. Сайт появится по адресу ${gh.owner.toLowerCase()}.github.io, его увидят все, у кого есть ссылка.`), btn, note));
}

/** Страницы и скрипты сайта из папки на компьютере. */
async function codeFiles() {
  const out = [];
  for (const p of CORE) {
    const file = await local(p);
    out.push({ path: p, data: p === 'index.html' ? homePage(await file.text()) : p === 'admin/index.html' ? fresh(await file.text(), '../') : file });
  }
  return out;
}

/** На сайте одна обложка, на компьютере другая: показываем обе и спрашиваем, какую оставить. true — взять с компьютера. */
const choose = (g, m) => new Promise(ok => {
  const pick = (mine, src, label) => el('button.btn', { type: 'button', onclick: () => { box.returnValue = mine; box.close(); } }, el('img', { src, alt: '' }), label);
  const box = el('dialog.choose', { onclose: () => { box.remove(); ok(box.returnValue === 'new'); } }, el('h2', {}, `${g.title}: какую картинку оставить?`),
    el('div', {}, pick('old', gh.live + g.cover, 'Ту, что сейчас на сайте'), pick('new', '../' + m.cover, 'Новую, с компьютера')));
  document.body.append(box); box.showModal();
});

/** Обновление сайта из папки на компьютере: код, а ещё игры и обложки, если здесь они новее. Пустые описания берёт отсюда же. Остальные игры и настройки не трогает. */
async function pushDesign(say, picked = new Map()) {
  say('Готовлю файлы…');
  data = speak(JSON.parse(await gh.read('games.json'))); data.games = inOrder(data.games);
  const seen = data.stamp, have = new Set((await gh.files((await gh.tip()).base)).map(f => f.path));
  data.stamp = Date.now(); data.code = data.stamp.toString(36);
  const mine = JSON.parse(await (await local('games.json')).text()).games, art = [], drop = [];
  for (const g of data.games) {
    for (const k of ART) if (g[k] && !have.has(g[k])) g[k] = null; // в списке есть, а самого файла на сайте уже нет
    const m = mine.find(x => x.slug === g.slug), key = g.slug + g.cover;
    if (!m) continue;
    for (const k of ['tag', 'desc', 'how']) if (!main_(g[k]) && main_(m[k])) g[k] = m[k];
    if (m.updated > g.updated) { // сама игра на компьютере новее, чем на сайте
      for (const f of m.files) art.push({ path: `games/${g.slug}/${f}`, data: await local(`games/${g.slug}/${f}`) });
      drop.push(`games/${g.slug}/`);
      Object.assign(g, { files: m.files, entry: m.entry, size: m.size, updated: m.updated, v: (g.v || 0) + 1 });
    }
    const at = shotAt(m), other = at && at < shotAt(g) && g.asked !== at; // на сайте обложка новее: спрашиваем один раз и запоминаем ответ
    if (other) g.asked = at;
    if (other && !picked.has(key)) picked.set(key, await choose(g, m));
    if (at <= shotAt(g) && !(other && picked.get(key))) { // оставляем ту, что на сайте, и только добавляем вертикальную для телефона, если такой нет
      if (!g.phone && m.phone) for (const k of ['phone', 'phoneVideo']) { g[k] = m[k] || null; g.focus = m.focus; if (g[k]) art.push({ path: g[k], data: await local(g[k]) }); }
      continue;
    }
    for (const k of ART) {
      if (g[k]) drop.push(g[k]);
      g[k] = m[k] || null;
      if (g[k]) art.push({ path: g[k], data: await local(g[k]) });
    }
    Object.assign(g, { focus: m.focus, color: m.color, orient: m.orient });
  }
  let moved = false;
  try {
    await gh.commit('Обновление сайта', [...await codeFiles(), ...art, ...data.games.map(g => ({ path: g.slug + '/index.html', data: gamePage(g) })),
      { path: 'games.json', data: JSON.stringify(data, null, 1) }], async read => {
      moved = JSON.parse(await read('games.json')).stamp !== seen;
      if (moved) throw new Error('Сайт меняют прямо сейчас из другой вкладки. Попробуй ещё раз.');
      return { drop };
    }, p => say(`Загружаю… ${Math.round(p * 100)}%`));
  } catch (e) {
    if (moved && (picked.tries = (picked.tries || 0) + 1) < 4) return pushDesign(say, picked); // собираем заново уже с чужими изменениями
    throw e;
  }
  code = data.code;
  done('Сайт обновлён', gh.live, data.stamp);
}

function dropzone(onFiles, label, small) {
  const note = el('p.note'), pick = el('input', { type: 'file', multiple: true, accept: '.html,.htm,.zip', id: 'pick' });
  const take = async src => {
    note.className = 'note'; note.textContent = 'Читаю игру…';
    try { const pack = await readFiles(src); note.textContent = ''; onFiles(pack); } catch (e) { console.error(e); note.className = 'note bad'; note.textContent = e.message; }
    pick.value = '';
  };
  pick.onchange = () => pick.files.length && take(pick.files);
  const z = el('label.drop' + (small ? '.small' : ''), {}, pick, el('b', {}, label), !small && el('span', {}, 'HTML-файл, ZIP или папка. Можно нажать и выбрать'), note);
  window.ondragover = e => { e.preventDefault(); z.classList.add('over'); };
  window.ondragleave = e => { if (!e.relatedTarget) z.classList.remove('over'); };
  window.ondrop = e => { e.preventDefault(); z.classList.remove('over'); if (e.dataTransfer.items.length) take(e.dataTransfer); };
  return z;
}

function main() {
  const note = el('p.note');
  const act = (label, title, fn, cls = '') => job(el('button.btn' + cls, { type: 'button', title }, label), note, fn);
  const label = (g, i) => `Версия ${g.v}` + (g.hidden ? ', видна только по ссылке' : '') + (i === 0 && !g.hidden ? ', главная на сайте' : '');
  /** Меняет местами с соседом. Двигаем соседа, а не саму строку: так кнопка остаётся нажатой и под курсором. */
  const shift = (li, g, d) => {
    const near = d < 0 ? li.previousElementSibling : li.nextElementSibling;
    if (!near) return;
    const was = [li, near].map(n => n.getBoundingClientRect().top);
    li[d < 0 ? 'after' : 'before'](near);
    const i = data.games.findIndex(x => x.slug === g.slug); data.games.splice(i + d, 0, ...data.games.splice(i, 1));
    scrollBy({ top: li.getBoundingClientRect().top - was[0], behavior: 'instant' });
    [li, near].forEach((n, k) => n.animate([{ transform: `translateY(${was[k] - n.getBoundingClientRect().top}px)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' }));
    rows.forEach(r => { const k = data.games.findIndex(x => x.slug === r.dataset.slug); r.querySelector('.what small').textContent = label(data.games[k], k); });
    setOrder();
  };
  const arrow = (g, d, name, sign) => el('button.btn.arrow', { type: 'button', title: name, 'aria-label': `${name}: ${g.title}`, onclick: e => shift(e.currentTarget.closest('li'), g, d) }, sign);
  const rows = data.games.map((g, i) => el('li', { 'data-slug': g.slug, style: { '--c': g.color } },
    el('div.arrows', {}, arrow(g, -1, 'Выше', '▲'), arrow(g, 1, 'Ниже', '▼')),
    g.cover ? el('img', { src: gh.live + g.cover, alt: '', loading: 'lazy' }) : el('span.noimg'),
    el('div.what', {}, el('b', {}, g.title), el('small', {}, label(g, i)), !g.cover && el('small.miss', {}, 'Нет картинки. Нажми «Изменить» и сними обложку')),
    el('div.row', {},
      el('button.btn', { type: 'button', onclick: async () => { await copy(gh.live + g.slug + '/'); toast('Ссылка скопирована'); } }, 'Ссылка'),
      el('button.btn', { type: 'button', onclick: () => editor(data.games.find(x => x.slug === g.slug) || g) }, 'Изменить'))));
  orderNote = el('p.note.order', { role: 'status' });
  const design = LOCAL && act('Обновить сайт с этого компьютера', 'Заливает из папки дизайн, страницы, новые обложки и игры, которые здесь новее. Остальное не трогает', inLine(pushDesign));
  show(head(), dropzone(p => editor(null, p), 'Перетащи сюда игру'),
    note, orderNote, el('ul.games', {}, rows), !rows.length && el('p', {}, 'Игр пока нет. Перетащи первую в поле выше.'), design && el('div.row', {}, design));
}

function settings() {
  const name = el('input', { id: 'sname', value: data.site.name, maxLength: 24 }), contact = el('input', { id: 'scontact', value: data.site.contact || '', placeholder: '@имя_в_telegram' });
  const about = texts('sabout', data.site.about, 3);
  const note = el('p.note'), btn = el('button.btn.red', { type: 'button' }, 'Сохранить');
  job(btn, note, async say => {
    if (!name.value.trim()) throw new Error('Напиши название сайта.');
    const site = { name: name.value.trim(), contact: contact.value.trim(), about: about.read() };
    const stamp = await publish('Настройки сайта', [], () => { data.site = site; return { puts: data.games.map(g => ({ path: g.slug + '/index.html', data: gamePage(g) })) }; }, say);
    done('Настройки сохранены', gh.live, stamp);
  });
  show(head(), el('section.card', {}, el('h1', {}, 'Настройки сайта'), field('Название', name, 'Буква I в логотипе станет джойстиком'),
    field('Куда слать отзывы', contact, 'Твой @имя в Telegram, почта или ссылка. У игр появится кнопка «Написать отзыв». Адрес увидят все'), field3('О студии', about, 'Крупный текст внизу главной. Можно оставить пустым'), el('div.row', {}, btn, el('button.btn', { type: 'button', onclick: main }, 'Назад')), note));
}

function editor(g, pack) {
  const isNew = !g;
  g = structuredClone(g || { slug: '', title: pack.title, desc: !/[а-яё]/i.test(pack.desc) ? { en: pack.desc } : /[іїєґ]/i.test(pack.desc) ? { uk: pack.desc } : {}, color: '#57405f', orient: 'portrait', v: 0 });
  let art = null, touched = false;

  const title = el('input', { id: 'gtitle', value: g.title, maxLength: 60 });
  const slug = el('input', { id: 'gslug', value: g.slug || slugify(g.title), disabled: !isNew, maxLength: 50, spellcheck: false });
  const tag = texts('gtag', g.tag), desc = texts('gdesc', g.desc, 3), how = texts('ghow', g.how, 2);
  const color = el('input', { type: 'color', id: 'gcolor', value: g.color }), hidden = el('input', { type: 'checkbox', id: 'ghidden', checked: !!g.hidden });
  const orient = el('select', { id: 'gorient' }, el('option', { value: 'portrait' }, 'Вертикальная, как телефон'), el('option', { value: 'landscape' }, 'Горизонтальная'));
  orient.value = g.orient;
  title.oninput = () => { if (isNew && !touched) slug.value = slugify(title.value); };
  slug.oninput = () => { touched = true; };

  /* обложка */
  const box = el('div.play'), canvas = el('canvas', { width: 640, height: 400 }), ctx = canvas.getContext('2d'), vid = el('video', { muted: true, loop: true, playsInline: true, hidden: true });
  const sample = el('div.sample', {}, el('div.screen', {}, canvas, vid), el('b'));
  const zoom = el('input', { type: 'range', id: 'gzoom', min: .5, max: 2, step: .02, value: 1 }), pos = el('input', { type: 'range', id: 'gpos', min: 0, max: 1, step: .01, value: .5 });
  const cnote = el('p.note'), snap = el('button.btn.red', { type: 'button' }, 'Снять обложку'), again = el('button.btn', { type: 'button', hidden: true }, 'Переснять');
  const img = el('input', { type: 'file', accept: 'image/*', id: 'gimg' });
  const paint = () => { sample.style.setProperty('--c', color.value); sample.querySelector('b').textContent = title.value; };
  color.addEventListener('input', paint); title.addEventListener('input', paint);

  const still = async src => {
    const b = await createImageBitmap(src).catch(() => null);
    if (b) ctx.drawImage(b, 0, 0, 640, 400);
  };
  const live = () => { art = null; vid.hidden = true; vid.pause(); again.hidden = true; snap.hidden = false; };
  const setArt = a => {
    art = a; color.value = a.color; paint(); still(a.cover);
    const clip = a.phoneVideo || a.video;
    if (clip) { vid.src = URL.createObjectURL(clip); vid.style.objectPosition = `50% ${a.phoneVideo ? a.focus * 100 : 50}%`; vid.hidden = false; vid.play().catch(() => { }); } else vid.hidden = true;
    snap.hidden = true; again.hidden = false;
  };
  again.onclick = live;
  const film = async say => {
    const a = await preview.shot();
    say('Записываю живое превью, играй дальше…');
    Object.assign(a, await preview.record(5, p => { snap.style.setProperty('--p', p); }));
    say(''); snap.style.removeProperty('--p'); setArt(a);
  };
  job(snap, cnote, film);
  img.onchange = async () => { try { cnote.textContent = ''; if (img.files[0]) setArt(await fromImage(img.files[0])); } catch (e) { cnote.className = 'note bad'; cnote.textContent = e.message; } img.value = ''; };
  zoom.oninput = () => { preview.zoom = +zoom.value; }; pos.oninput = () => { preview.y = +pos.value; };

  /* запуск игры в окошке */
  let running = false, source = null;
  const start = () => {
    if (!source) return;
    running = true; preview.run(source.html, source.base, orient.value);
    zoom.value = preview.zoom; pos.value = preview.y;
  };
  orient.onchange = start;
  const setPack = p => {
    pack = p;
    source = p.files.length === 1 ? { html: p.html } : null;
    info.textContent = `${p.files.length === 1 ? 'Один файл' : 'Файлов: ' + p.files.length}, ${mb(p.size)}`;
    if (p.packed) { warn.hidden = false; warn.textContent = 'Похоже на сборку Unity со сжатием. Если игра не запустится, включи в Unity: Player Settings, Publishing Settings, Decompression Fallback.'; } else warn.hidden = true;
    if (source) start(); else { running = false; preview.stop(); box.replaceChildren(el('p', {}, 'Игру из нескольких файлов можно снять после публикации: открой её здесь через «Изменить». Пока можно загрузить картинку.')); }
  };
  const info = el('small'), warn = el('p.note.bad', { hidden: true });

  const note = el('p.note'), save = el('button.btn.red.wide', { type: 'button' }, isNew ? 'Опубликовать игру' : 'Сохранить');
  job(save, note, async say => {
    const s = slugify(slug.value);
    if (!title.value.trim()) throw new Error('Напиши название игры.');
    if (!s || RESERVED.has(s)) throw new Error('Придумай другой адрес: латинские буквы, цифры и дефис.');
    if (isNew && data.games.some(x => x.slug === s)) throw new Error(`Адрес ${s} уже занят. Чтобы обновить ту игру, открой её через «Изменить».`);
    if (snap.disabled) throw new Error('Подожди пару секунд, превью ещё записывается.');
    // Забыли снять обложку: снимаем сами, чтобы на сайте не было пустой плитки
    if (!art && !g.cover && running) try { await film(() => say('Обложки нет, снимаю её сам…')); } catch (e) { console.warn(e); }
    // Только то, что поменяли здесь: остальное возьмётся с сайта в момент записи
    const set = { slug: s, title: title.value.trim(), tag: tag.read(), desc: desc.read(), how: how.read(), color: color.value, orient: orient.value, hidden: hidden.checked };
    const files = [], id = Date.now().toString(36);
    if (pack) {
      for (const f of pack.files) files.push({ path: `games/${s}/${f.path}`, data: f.data });
      Object.assign(set, { files: pack.files.map(f => f.path), entry: pack.entry, size: pack.size, updated: new Date().toISOString() });
    }
    if (art) {
      set.focus = art.focus; // какая часть кадра важнее, для афиши
      for (const k of ART) {
        set[k] = art[k] ? `covers/${s}-${id}${k.startsWith('phone') ? '-phone' : ''}.${EXT[art[k].type.split(';')[0]] || 'bin'}` : null;
        if (set[k]) files.push({ path: set[k], data: art[k] });
      }
    }
    const stamp = await publish(`${isNew ? 'Новая игра' : 'Обновление'}: ${set.title}`, files, () => {
      const i = data.games.findIndex(x => x.slug === s), old = data.games[i];
      if (isNew && old) throw new Error(`Адрес ${s} уже занят. Чтобы обновить ту игру, открой её через «Изменить».`);
      if (!isNew && !old) throw new Error('Эту игру уже удалили с сайта из другой вкладки.');
      const next = { ...(old || g), ...set, v: (old?.v || 0) + (pack ? 1 : 0) };
      if (old) data.games[i] = next; else data.games.unshift(next);
      return { puts: [{ path: s + '/index.html', data: gamePage(next) }], drop: [pack && `games/${s}/`, ...(art && old ? ART.map(k => old[k]) : [])].filter(Boolean) };
    }, say);
    done(isNew ? `${set.title} на сайте` : `${set.title}: сохранено`, gh.live + s + '/', stamp);
  });

  const del = !isNew && el('button.btn.ghost', { type: 'button' }, 'Удалить игру');
  if (del) job(del, note, async say => {
    if (!confirm(`Удалить «${g.title}» с сайта? Ссылка на игру перестанет работать.`)) return;
    await publish(`Удалена игра: ${g.title}`, [], () => {
      const old = data.games.find(x => x.slug === g.slug);
      data.games = data.games.filter(x => x !== old);
      return { drop: [`games/${g.slug}/`, g.slug + '/', ...ART.map(k => old?.[k])].filter(Boolean) };
    }, say);
    main(); toast('Игра удалена');
  });

  const swap = !isNew && dropzone(setPack, 'Перетащи сюда новую версию игры', true);
  show(head(), el('div.editor', {},
    el('section', {}, el('h1', {}, isNew ? 'Новая игра' : g.title), swap, info, warn, el('div.playbox', {}, box),
      el('p.tip', {}, 'Поиграй до красивого момента и нажми «Снять обложку». Получится картинка и живое превью на 5 секунд.')),
    el('form', { onsubmit: e => e.preventDefault() },
      sample, el('div.sliders', {}, field('Масштаб', zoom), field('Выше или ниже', pos)),
      el('div.row', {}, snap, again, el('label.btn', {}, img, 'Загрузить картинку')), cnote,
      field('Название', title), field('Адрес страницы', slug, isNew ? 'Так будет выглядеть ссылка. Потом поменять нельзя' : 'Не меняется, чтобы старые ссылки работали'),
      field3('Короткая фраза', tag, 'Два-три слова, на главной горят градиентом под названием'),
      field3('Описание', desc, 'Сначала сайт показывает английский. Чего нет, то заменит другим языком'), field3('Управление', how),
      field('Экран', orient), field('Цвет свечения', color),
      el('label.check', {}, hidden, el('span', {}, 'Показывать только по ссылке', el('small', {}, 'Игры не будет на главной, удобно для тестов'))),
      save, note, el('div.row', {}, el('button.btn', { type: 'button', onclick: main }, 'Назад'), del))));

  preview = new Preview(box);
  paint();
  if (g.cover) { snap.textContent = 'Снять новую обложку'; const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => { if (!running || !art) ctx.drawImage(i, 0, 0, 640, 400); }; i.src = gh.live + g.cover; }
  if (pack) setPack(pack);
  else {
    const base = `${gh.live}games/${g.slug}/`, file = base + (g.entry || 'index.html');
    fetch(file, { cache: 'no-cache' }).then(r => r.ok ? r.text() : Promise.reject()).then(html => { if (!pack && preview) { source = { html, base: new URL('.', file).href }; start(); } })
      .catch(() => { box.replaceChildren(el('p', {}, 'Игра ещё публикуется. Зайди сюда через минуту.')); });
  }
  // Живой образец плитки: показывает, что попадёт на обложку прямо сейчас
  show.timer = setInterval(() => { if (running && !art && preview) preview.draw(ctx, 640, 400); }, 120);
}

login();
