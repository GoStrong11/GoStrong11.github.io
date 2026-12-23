// Общее для всех страниц: данные, язык, логотип, плитка игры.
export const ROOT = new URL('../', import.meta.url);

const T = {
  en: {
    studio: 'Game studio', nth: (i, n) => `game ${i} of ${n}`, play: 'Play', free: 'Play free', all: 'All games', games: 'Games',
    size: 'the whole game', plats: 'phone and desktop', inst: 'installs', tap: 'Click the screen, the game runs right here', stop: 'Close the game',
    empty: 'Games are coming soon', search: 'Find a game', none: 'No such game', share: 'Share', copied: 'Link copied', full: 'Full screen',
    exit: 'Exit', restart: 'Restart', feedback: 'Send feedback', write: 'Write to us', how: 'Controls', more: 'More games',
    updated: 'updated', version: 'Version', gone: 'This game was not found', fail: 'Could not load the games. Refresh the page', kb: 'KB', mb: 'MB',
    msg: (g, v, d) => `Feedback on ${g} (version ${v})\n${d}\n\n`,
  },
  uk: {
    studio: 'Ігрова студія', nth: (i, n) => `гра ${i} з ${n}`, play: 'Грати', free: 'Грати безкоштовно', all: 'Усі ігри', games: 'Ігри',
    size: 'важить уся гра', plats: 'телефон і комп’ютер', inst: 'встановлень', tap: 'Натисни на екран, гра запуститься просто тут', stop: 'Закрити гру',
    empty: 'Ігри скоро з’являться', search: 'Знайти гру', none: 'Такої гри немає', share: 'Поділитися', copied: 'Посилання скопійовано', full: 'На весь екран',
    exit: 'Вийти', restart: 'Спочатку', feedback: 'Написати відгук', write: 'Написати нам', how: 'Керування', more: 'Ще ігри',
    updated: 'оновлено', version: 'Версія', gone: 'Цю гру не знайдено', fail: 'Не вдалося завантажити ігри. Онови сторінку', kb: 'КБ', mb: 'МБ',
    msg: (g, v, d) => `Відгук про гру ${g} (версія ${v})\n${d}\n\n`,
  },
  ru: {
    studio: 'Игровая студия', nth: (i, n) => `игра ${i} из ${n}`, play: 'Играть', free: 'Играть бесплатно', all: 'Все игры', games: 'Игры',
    size: 'весит вся игра', plats: 'телефон и компьютер', inst: 'установок', tap: 'Нажми на экран, игра запустится прямо здесь', stop: 'Закрыть игру',
    empty: 'Игры скоро появятся', search: 'Найти игру', none: 'Такой игры нет', share: 'Поделиться', copied: 'Ссылка скопирована', full: 'На весь экран',
    exit: 'Выйти', restart: 'Заново', feedback: 'Написать отзыв', write: 'Написать нам', how: 'Управление', more: 'Ещё игры',
    updated: 'обновлена', version: 'Версия', gone: 'Эта игра не нашлась', fail: 'Не получилось загрузить игры. Обнови страницу', kb: 'КБ', mb: 'МБ',
    msg: (g, v, d) => `Отзыв об игре ${g} (версия ${v})\n${d}\n\n`,
  },
};
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* хранилище закрыто, не страшно */ } },
};

// Сайт всегда открывается на английском, другой язык только по выбору посетителя
export const lang = store.get('site_lang') in T ? store.get('site_lang') : 'en';
export const t = T[lang];

/** Кнопки EN / UA / RU. */
export function langButtons() {
  return el('div.langs', { role: 'group', 'aria-label': 'Language' }, [['en', 'EN', 'English'], ['uk', 'UA', 'Українська'], ['ru', 'RU', 'Русский']].map(([id, label, full]) =>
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
export const text = (o, k) => { const v = o[k] || {}; return v[lang] || v.en || v.ru || v.uk || ''; };

/** Чёрный или белый текст поверх цвета. */
export function inkOn(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return c[0] * .2126 + c[1] * .7152 + c[2] * .0722 > .3 ? '#1b1320' : '#ffffff';
}

let uid = 0;
const STICK = i => `<svg viewBox="0 0 44 100" aria-hidden="true"><defs><linearGradient id="st${i}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff5a6e"/><stop offset=".5" stop-color="#a02bff"/><stop offset="1" stop-color="#12c4ff"/></linearGradient></defs><path d="M4 88h36v12H4zM10 78h24l4 10H6zM17 38h10v42H17z" fill="currentColor"/><circle cx="22" cy="21" r="21" fill="url(#st${i})"/><ellipse cx="14" cy="12.500" rx="6" ry="4" fill="#fff" opacity=".9" transform="rotate(-35 14 12.500)"/></svg>`;

/** Логотип: первая I в названии становится джойстиком. */
export function logo(name) {
  const box = el('span.logo', { role: 'img', 'aria-label': name });
  let used = false;
  for (const ch of name.toUpperCase()) {
    if (!used && /[IІ]/.test(ch)) { used = true; const s = el('span.stick'); s.innerHTML = STICK(uid++); box.append(s); }
    else box.append(ch === ' ' ? '\u00a0' : ch);
  }
  return box;
}

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;
export const touch = matchMedia('(pointer: coarse)').matches;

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

/** Афиша игры для сетки. */
export function tile(g) {
  const pic = clip(g.phone || g.cover, g.phone ? g.phoneVideo : g.video);
  const a = el('a.tile', { href: url(g.slug + '/'), style: { '--c': g.color, '--fy': g.phone ? Math.min(100, (g.focus ?? .4) * 125) + '%' : '50%' } }, pic,
    el('span.cap', {}, el('b', {}, g.title), text(g, 'tag') && el('span', {}, text(g, 'tag'))), el('i.go', { 'aria-hidden': 'true' }));
  if (!touch) {
    a.addEventListener('pointerenter', pic.play); a.addEventListener('pointerleave', () => { pic.stop(); a.style.removeProperty('--rx'); a.style.removeProperty('--ry'); });
    a.addEventListener('focus', pic.play); a.addEventListener('blur', pic.stop);
    if (!calm) a.addEventListener('pointermove', e => {
      const r = a.getBoundingClientRect(), x = (e.clientX - r.x) / r.width, y = (e.clientY - r.y) / r.height;
      a.style.setProperty('--ry', (x - .5) * 11 + 'deg'); a.style.setProperty('--rx', (.5 - y) * 9 + 'deg');
      a.style.setProperty('--mx', x * 100 + '%'); a.style.setProperty('--my', y * 100 + '%');
    });
  } else new IntersectionObserver(e => e[0].isIntersecting ? pic.play() : pic.stop(), { threshold: .75 }).observe(a);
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
