// Общее для всех страниц: данные, язык, логотип, плитка игры.
import { qrSvg } from './qr.js';
import { plays, minutes } from './stats.js';

export const ROOT = new URL('../', import.meta.url);

const T = {
  en: {
    play: 'Play', all: 'All games', games: 'Games', light: s => `Nothing to install. The whole game is ${s}`, idea: 'Got an idea for a game?',
    empty: 'Games are coming soon', share: 'Share', copied: 'Link copied', full: 'Full screen',
    exit: 'Exit', restart: 'Restart', feedback: 'Send feedback', write: 'Write to us', how: 'Controls', more: 'More games',
    updated: 'updated', version: 'Version', gone: 'This game was not found', fail: 'Could not load the games. Refresh the page', kb: 'KB', mb: 'MB',
    leave: 'Back to the site', resume: 'Keep playing', about: 'About the game', window: 'Exit full screen', loading: 'Loading',
    onPhone: 'Play on phone', scan: 'Point your phone camera at the code', copyLink: 'Copy link', close: 'Close', menu: 'Game menu',
    whole: 'the whole game', runs: { one: 'play', other: 'plays' }, hours: { one: 'hour played', other: 'hours played' },
    msg: (g, v, d) => `Feedback on ${g} (version ${v})\n${d}\n\n`,
  },
  uk: {
    play: 'Грати', all: 'Усі ігри', games: 'Ігри', light: s => `Нічого не треба встановлювати. Уся гра важить ${s}`, idea: 'Маєш ідею для гри?',
    empty: 'Ігри скоро з’являться', share: 'Поділитися', copied: 'Посилання скопійовано', full: 'На весь екран',
    exit: 'Вийти', restart: 'Спочатку', feedback: 'Написати відгук', write: 'Написати нам', how: 'Керування', more: 'Ще ігри',
    updated: 'оновлено', version: 'Версія', gone: 'Цю гру не знайдено', fail: 'Не вдалося завантажити ігри. Онови сторінку', kb: 'КБ', mb: 'МБ',
    leave: 'Повернутися на сайт', resume: 'Грати далі', about: 'Про гру', window: 'Вийти з повного екрана', loading: 'Завантаження',
    onPhone: 'Грати на телефоні', scan: 'Наведи камеру телефона на код', copyLink: 'Скопіювати посилання', close: 'Закрити', menu: 'Меню гри',
    whole: 'важить уся гра', runs: { one: 'запуск', few: 'запуски', other: 'запусків' }, hours: { one: 'година гри', few: 'години гри', many: 'годин гри', other: 'години гри' },
    msg: (g, v, d) => `Відгук про гру ${g} (версія ${v})\n${d}\n\n`,
  },
};
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* хранилище закрыто, не страшно */ } },
};

// Сайт всегда открывается на английском, другой язык только по выбору посетителя
export const lang = store.get('site_lang') in T ? store.get('site_lang') : 'en';
export const t = T[lang];

/** Кнопки EN / UA. */
export function langButtons() {
  return el('div.langs', { role: 'group', 'aria-label': 'Language' }, [['en', 'EN', 'English'], ['uk', 'UA', 'Українська']].map(([id, label, full]) =>
    el('button', { type: 'button', title: full, 'aria-label': full, 'aria-pressed': String(id === lang), onclick: () => { store.set('site_lang', id); location.reload(); } }, label)));
}
/** Создать элемент: el('a.tile', {href}, ...дети). Текст всегда вставляется как текст, не как разметка. */
export function el(sel, props = {}, ...kids) {
  const [tag, ...cls] = sel.split('.');
  const n = document.createElement(tag || 'div');
  if (cls.length) n.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [p, x] of Object.entries(v)) n.style.setProperty(p, x);
    else if (k in n && k !== 'list') n[k] = v;
    else n.setAttribute(k, v);
  }
  n.append(...kids.flat().filter(k => k != null && k !== false));
  return n;
}

export async function loadData() {
  const r = await fetch(new URL('games.json', ROOT), { cache: 'no-cache' });
  if (!r.ok) throw new Error('games.json ' + r.status);
  return r.json();
}

export const url = p => new URL(p, ROOT).href;
/** Текст на языке посетителя, а если перевода нет, то на английском или любом другом. */
export const text = (o, k) => { const v = o[k] || {}; return v[lang] || v.en || v.uk || ''; };

/** Чёрный или белый текст поверх цвета. */
export function inkOn(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return c[0] * .2126 + c[1] * .7152 + c[2] * .0722 > .3 ? '#1b1320' : '#ffffff';
}

let uid = 0;
const STICK = i => `<svg viewBox="0 0 44 100" aria-hidden="true"><defs><linearGradient id="st${i}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff5a6e"/><stop offset=".5" stop-color="#a02bff"/><stop offset="1" stop-color="#12c4ff"/></linearGradient></defs><path d="M4 88h36v12H4zM10 78h24l4 10H6zM17 38h10v42H17z" fill="currentColor"/><circle cx="22" cy="21" r="21" fill="url(#st${i})"/><ellipse cx="14" cy="12.500" rx="6" ry="4" fill="#fff" opacity=".9" transform="rotate(-35 14 12.500)"/></svg>`;

/** Логотип: первая I в названии становится джойстиком. */
export function logo(name) {
  const box = el('span.logo', { role: 'img', 'aria-label': name, style: { '--em': name.length * .74 } });
  let used = false;
  for (const ch of name.toUpperCase()) {
    if (!used && /[IІ]/.test(ch)) { used = true; const s = el('span.stick'); s.innerHTML = STICK(uid++); box.append(s); }
    else box.append(ch === ' ' ? '\u00a0' : ch);
  }
  // Ширина названия в долях размера букв: по ней стили подбирают размер, чтобы оно влезло в своё место целиком
  const measure = () => { const size = parseFloat(getComputedStyle(box).fontSize); if (box.offsetWidth && size) box.style.setProperty('--em', (box.offsetWidth + 1) / size); };
  document.fonts?.load('900 40px Outfit', name).then(() => requestAnimationFrame(measure)).catch(() => { });
  return box;
}

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;
export const touch = matchMedia('(pointer: coarse)').matches;

const icons = {
  share: 'M12 15V3m0 0L7.500 7.500M12 3l4.500 4.500M5 12v7a1.500 1.500 0 0 0 1.500 1.500h11A1.500 1.500 0 0 0 19 19v-7',
  full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', small: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5', back: 'M14.500 5 8 12l6.500 7', again: 'M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 3v4.500H15',
  chat: 'M4 5h16v11H10l-4.500 4V16H4z', info: 'M12 11v6M12 7.200v.1M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', phone: 'M8 3h8a1.500 1.500 0 0 1 1.500 1.500v15A1.500 1.500 0 0 1 16 21H8a1.500 1.500 0 0 1-1.500-1.500v-15A1.500 1.500 0 0 1 8 3zM11 18h2',
  cross: 'M6 6l12 12M18 6 6 18',
};
export function icon(name) { const s = el('i.ico'); s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}"/></svg>`; return s; }

/** Окно с QR-кодом: навёл камеру телефона, и игра открылась на нём. */
export function phoneDialog(g) {
  const link = url(g.slug + '/'), code = el('div.qr'), box = el('dialog.phonebox', { 'aria-label': t.onPhone, onclick: e => { if (e.target === box) box.close(); }, onclose: () => box.remove() },
    el('div', {}, el('button.x', { type: 'button', 'aria-label': t.close, onclick: () => box.close() }, icon('cross')), code, el('h2', {}, g.title), el('p', {}, t.scan),
      el('button.btn', { type: 'button', onclick: async () => { await copy(link); box.close(); toast(t.copied); } }, t.copyLink)));
  code.innerHTML = qrSvg(link);
  document.body.append(box); box.showModal();
}

/** Поделиться ссылкой на игру: на телефоне открывается обычное окно «Поделиться», на компьютере ссылка копируется. */
export async function share(g) {
  const link = url(g.slug + '/');
  if (touch && navigator.share) { try { await navigator.share({ title: g.title, url: link }); } catch { /* закрыли окно */ } return; }
  await copy(link); toast(t.copied);
}

/** Плавный переход между страницами: плитка или экран устройства вырастает в игру и обратно. find(адрес) возвращает элемент, который превращается. */
export function morph(find) {
  const grow = (vt, href) => {
    const n = vt && href && find(new URL(href).href.split(/[?#]/)[0]);
    if (!n) return;
    n.style.viewTransitionName = 'game';
    vt.finished.catch(() => { }).finally(() => { n.style.viewTransitionName = ''; });
  };
  addEventListener('pageswap', e => grow(e.viewTransition, e.activation?.entry?.url));
  addEventListener('pagereveal', e => grow(e.viewTransition, window.navigation?.activation?.from?.url));
}

/** Картинка игры, поверх которой по команде play() проявляется живое превью. */
export function clip(img, video, eager) {
  const box = el('span.clip', {}, img && el('img', { src: url(img), alt: '', loading: eager ? 'eager' : 'lazy', decoding: 'async' }));
  let v;
  box.play = () => {
    if (!video || calm) return;
    if (!v) {
      v = el('video', { muted: true, loop: true, playsInline: true, preload: 'auto', src: url(video) });
      v.addEventListener('playing', () => v.classList.add('on'));
      box.append(v);
    }
    v.play().catch(() => { });
  };
  box.stop = () => { if (v) { v.pause(); v.classList.remove('on'); } };
  return box;
}

/** Число для глаз: 950, 1 234, 12,3 тыс. */
const big = n => new Intl.NumberFormat(lang, n >= 10000 ? { notation: 'compact', maximumFractionDigits: 1 } : { maximumFractionDigits: n < 10 ? 1 : 0 }).format(n);
const word = (forms, n) => forms[n >= 10000 ? 'many' : new Intl.PluralRules(lang).select(n)] || forms.other;
const inHours = min => { const h = min / 60; return h < 10 ? Math.ceil(h * 10) / 10 : Math.round(h); };

/** Статистика игры: вес, запуски и часы. Она общая, её видят все. Числа приходят чуть позже, место под них занято сразу. */
export function nums(g) {
  const kb = weight(g.size), item = (v, label) => el('div', {}, el('dt', {}, label), el('dd', {}, v));
  const runs = item('\u00a0', t.runs.other), hours = item('\u00a0', t.hours.other), box = el('dl.nums', {}, runs, hours, kb && item(kb.join(' '), t.whole));
  const fill = (n, forms, ask, turn = x => x) => ask(g.slug).then(v => {
    if (v == null) return n.remove(); // счётчик закрыт блокировщиком или не отвечает
    n.firstChild.textContent = word(forms, turn(v)); n.lastChild.textContent = big(turn(v)); n.classList.add('on');
  });
  fill(runs, t.runs, plays); fill(hours, t.hours, minutes, inHours);
  return box;
}

/** Плитки спрашивают число запусков, только когда до них долистали. */
const seen = 'IntersectionObserver' in window && new IntersectionObserver(list => {
  for (const { isIntersecting, target } of list) if (isIntersecting) { seen.unobserve(target); plays(target.dataset.slug).then(v => { if (v) target.append(el('span.runs', {}, `${big(v)} ${word(t.runs, v)}`)); }); }
}, { rootMargin: '200px' });

/** Афиша игры для сетки. Если картинки ещё нет, вместо неё крупно стоит название на цвете игры. */
export function tile(g) {
  const art = g.phone || g.cover, pic = clip(art, g.phone ? g.phoneVideo : g.video), tag = text(g, 'tag');
  const a = el('a.tile' + (art ? '' : '.bare'), { href: url(g.slug + '/'), 'data-slug': g.slug, style: { '--c': g.color } }, pic, el('span.cap', {}, el('b', {}, g.title), tag && el('span', {}, tag), el('span.go', {}, t.play)));
  if (seen) seen.observe(a);
  if (touch) return a; // на телефоне в сетке только картинки: видео съели бы трафик
  a.addEventListener('pointerenter', pic.play); a.addEventListener('focus', pic.play); a.addEventListener('blur', pic.stop);
  a.addEventListener('pointerleave', () => { pic.stop(); a.style.removeProperty('--rx'); a.style.removeProperty('--ry'); });
  if (!calm) a.addEventListener('pointermove', e => {
    const r = a.getBoundingClientRect(), x = (e.clientX - r.x) / r.width, y = (e.clientY - r.y) / r.height;
    a.style.setProperty('--ry', (x - .5) * 10 + 'deg'); a.style.setProperty('--rx', (.5 - y) * 8 + 'deg');
    a.style.setProperty('--mx', x * 100 + '%'); a.style.setProperty('--my', y * 100 + '%');
  });
  return a;
}

/** Адрес самой игры. Параметры страницы (например ?stage=6) передаются ей, v обновляет кэш после новой версии. */
export function gameUrl(g) {
  const q = new URLSearchParams(location.search); q.set('v', g.v);
  return url(`games/${g.slug}/${g.entry || 'index.html'}`) + '?' + q;
}
export function gameFrame(g) {
  const f = el('iframe', {
    src: gameUrl(g), title: g.title, allowFullscreen: true,
    allow: 'autoplay; fullscreen; gamepad; xr-spatial-tracking; accelerometer; gyroscope; magnetometer; screen-wake-lock; web-share; clipboard-write; pointer-lock',
  });
  f.addEventListener('load', () => f.focus());
  return f;
}

export function weight(n) {
  if (!n) return null;
  const mb = n / 1048576;
  return mb < 1 ? [Math.round(n / 1024), t.kb] : [(mb < 10 ? mb.toFixed(1) : Math.round(mb)).toString().replace('.', lang === 'en' ? '.' : ','), t.mb];
}
/** Ссылка для отзывов: @имя или t.me — Telegram с готовым текстом, почта — письмо, остальное как есть. */
export function feedbackLink(contact, g) {
  if (!contact) return null;
  const dev = `${navigator.userAgent.match(/(Edg|OPR|YaBrowser|SamsungBrowser|Firefox|Chrome|Version)\/[\d]+/)?.[0] || 'browser'}, ${navigator.userAgentData?.platform || navigator.platform}, ${screen.width}x${screen.height}@${devicePixelRatio}`;
  const m = g ? encodeURIComponent(t.msg(g.title, g.v, dev)) : '';
  const c = contact.trim(), tg = c.match(/^(?:@|(?:https?:\/\/)?t\.me\/)([\w]{4,})\/?$/i);
  if (tg) return `https://t.me/${tg[1]}${m && '?text=' + m}`;
  if (/^[^\s@/]+@[^\s@/]+\.\w+$/.test(c)) return `mailto:${c}${m && '?body=' + m}`;
  return /^https?:\/\//i.test(c) ? c : null;
}

export function toast(msg) {
  document.querySelector('.toast')?.remove();
  const n = el('div.toast', { role: 'status' }, msg);
  document.body.append(n);
  setTimeout(() => n.remove(), 2400);
}

export async function copy(s) {
  try { await navigator.clipboard.writeText(s); } catch {
    const a = el('textarea', { value: s }); document.body.append(a); a.select(); document.execCommand('copy'); a.remove();
  }
}
