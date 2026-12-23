import { el, loadData, logo, t, lang, langButtons, tile, clip, url, text, feedbackLink, weight, calm, touch, icon, phoneDialog, morph, share } from './core.js';
import { background } from './bg.js';
import { melt } from './fx.js';

document.documentElement.lang = lang;
const $ = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms));
const bg = background();
const upright = matchMedia('(max-aspect-ratio: 1/1)'); // экран выше, чем шире: показываем вертикальные картинки

/** Где человек был на странице до перезагрузки или до игры. Плитки появляются не сразу, поэтому возвращаем его сами. */
let place = 0;
try {
  history.scrollRestoration = 'manual';
  if (['reload', 'back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type)) place = +sessionStorage.site_place || 0;
  addEventListener('pagehide', () => { sessionStorage.site_place = Math.round(scrollY); });
} catch { /* хранилище закрыто, страница откроется сверху */ }

/** Разбивает название на строки не длиннее max букв. */
function lines(s, max) {
  const out = [];
  for (const w of s.split(/\s+/)) {
    const last = out.length - 1;
    if (last >= 0 && (out[last] + ' ' + w).length <= max) out[last] += ' ' + w; else out.push(w);
  }
  return out;
}

/** Мир игры на весь экран. Если широкой картинки у игры нет, на компьютере стоит вертикальная, а вокруг неё размытое свечение. */
function scene(g) {
  const up = upright.matches, wide = g.cover && (g.orient !== 'portrait' || g.video), soft = !up && !wide;
  const img = up || soft ? g.phone || g.cover : g.cover, video = up || soft ? g.phoneVideo || g.video : g.video;
  const pic = clip(img, video, true);
  return Object.assign(el('div.scene' + (soft ? '.soft' : ''), { style: { '--c': g.color, '--up': up && g.phone ? (g.focus ?? .4) * 18 + '%' : '0%' } }, soft && img && el('img.haze', { src: url(img), alt: '' }), pic), { pic, soft, g });
}

/** Снимок мира для перехода: ровно то, что видно на экране. */
function shot(s, world) {
  const W = world.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, upright.matches ? 1.6 : 1.25), c = Object.assign(document.createElement('canvas'), { width: Math.round(W.width * k), height: Math.round(W.height * k) }), x = c.getContext('2d');
  const m = s.pic.querySelector('video.on') || s.pic.querySelector('img'), mw = m?.videoWidth || m?.naturalWidth, mh = m?.videoHeight || m?.naturalHeight;
  x.fillStyle = '#0a0a0f'; x.fillRect(0, 0, c.width, c.height);
  if (!mw) return c;
  const put = (src, w, h, r) => { const q = Math.max(r.width / w, r.height / h); x.drawImage(src, r.x + (r.width - w * q) / 2, r.y + (r.height - h * q) / 2, w * q, h * q); };
  x.imageSmoothingQuality = 'high'; x.scale(k, k); x.translate(-W.x, -W.y);
  const r = s.pic.getBoundingClientRect();
  if (s.soft) {
    const tiny = Object.assign(document.createElement('canvas'), { width: 20, height: 24 }); tiny.getContext('2d').drawImage(m, 0, 0, 20, 24);
    put(tiny, 20, 24, W); x.fillStyle = '#0a0a0f99'; x.fillRect(W.x, W.y, W.width, W.height);
    x.beginPath(); x.roundRect?.(r.x, r.y, r.width, r.height, 40); x.clip();
  }
  put(m, mw, mh, r);
  return c;
}

function hero(list) {
  const root = $('#hero'), world = $('#world'), copy = $('#copy'), rail = $('#rail');
  // Сначала игры с картинкой: пустой первый экран никому не нужен
  const top = [...list.filter(g => g.cover || g.phone), ...list.filter(g => !g.cover && !g.phone)].slice(0, 12), n = top.length;
  const fx = calm ? null : melt(world);
  let cur = -1, now = null, live = null, turn = 0, timer, locked = calm || touch; // live — переход, который идёт прямо сейчас

  const thumbs = top.map((g, i) => el('button.thumb', { type: 'button', 'aria-label': g.title, style: { '--c': g.color }, onclick: () => { locked = true; go(i, i > cur ? -1 : 1); } },
    (g.phone || g.cover) && el('img', { src: url(g.phone || g.cover), alt: '', draggable: false })));
  if (n > 1) rail.append(...thumbs); else rail.hidden = true;

  function fit() {
    const h = copy.querySelector('h1');
    if (!h) return;
    h.style.fontSize = '100px';
    const rows = h.children.length, widest = Math.max(...[...h.children].map(l => l.firstChild.getBoundingClientRect().width));
    const cap = upright.matches ? Math.min(150, innerHeight * .25 / rows) : Math.min(innerWidth * .1, innerHeight * .4 / rows);
    h.style.fontSize = Math.min(cap, copy.clientWidth / widest * 99) + 'px';
  }

  function words(g) {
    const tag = text(g, 'tag'), desc = text(g, 'desc'), kb = weight(g.size);
    const h = el('h1', { 'aria-label': g.title }, lines(g.title.toUpperCase(), 11).map((s, i) => el('span.ln', { 'aria-hidden': 'true', style: { '--i': i } }, el('span', {}, s))));
    copy.style.setProperty('--p', 0);
    copy.replaceChildren(...[h, tag && el('p.tag', {}, tag), desc && el('p.lead', {}, desc),
      el('div.cta', {}, el('a.btn.hot.play', { href: url(g.slug + '/') + (touch ? '' : '#play'), draggable: false }, t.play),
        !touch && el('button.btn', { type: 'button', onclick: () => phoneDialog(g) }, icon('phone'), t.onPhone),
        el('button.btn.round', { type: 'button', 'aria-label': t.share, title: t.share, onclick: () => share(g) }, icon('share'))),
      !touch && kb && el('p.light', {}, t.light(kb.join(' ')))].filter(Boolean));
    fit();
  }

  function mark(i) {
    cur = i; bg.tint(top[i].color);
    thumbs.forEach((b, k) => b.setAttribute('aria-current', k === i));
    const b = thumbs[i]; if (n > 1) rail.scrollTo({ left: b.offsetLeft - (rail.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
    clearTimeout(timer); root.classList.toggle('auto', !locked && n > 1);
    if (!locked && n > 1) timer = setTimeout(next, 9000);
    for (const d of [1, n - 1]) { const g = top[(i + d) % n]; if (g !== top[i]) setTimeout(() => { new Image().src = url(upright.matches ? g.phone || g.cover || '' : g.cover || g.phone || ''); }, 1500); } // соседние картинки заранее
  }

  /** Поставить новый мир на место старого. Вызывается всегда: и когда переход доиграл, и когда его прервали. */
  function settle() {
    if (!live) return;
    const { to } = live; live = null; fx?.hide(); now?.remove(); now = to; to.classList.remove('under');
    const id = turn; setTimeout(() => { if (id === turn && now === to && root.dataset.seen) to.pic.play(); }, touch ? 350 : 80);
  }
  const drop = () => { if (!live) return; live.to.remove(); live = null; fx?.hide(); now?.pic.play(); };

  async function ready(s) { const i = s.pic.querySelector('img'); if (i) await Promise.race([i.decode().catch(() => { }), wait(4000)]); }
  function lift(i, way) { const to = scene(top[i]); to.classList.add('under'); world.prepend(to); live = { to, i, way, p: 0 }; return to; }
  const start = () => { live.on = !!fx?.show(now && shot(now, world), shot(live.to, world), live.to.g.color, live.way); now?.pic.stop(); };

  function run(to, ms) {
    const l = live, from = l.p, t0 = performance.now();
    return new Promise(done => {
      const step = () => {
        if (live !== l) return done(false);
        const k = Math.min(1, (performance.now() - t0) / ms), e = 1 - (1 - k) ** 3;
        l.p = from + (to - from) * e; fx.draw(l.p);
        if (k < 1) requestAnimationFrame(step); else done(true);
      };
      step();
    });
  }

  /** way: -1 — новая игра приходит справа, 1 — слева. */
  async function go(i, way = -1) {
    if (i === cur) return;
    settle(); const id = ++turn, first = cur < 0; mark(i); words(top[i]);
    const to = lift(i, way); await ready(to);
    if (id !== turn) return;
    if (first && place > 40) { settle(); return; }
    start();
    if (live.on) { if (await run(1, first ? 1500 : 1150)) settle(); } else { now?.classList.add('fade'); await wait(calm ? 0 : 350); if (id === turn) settle(); }
  }
  const next = () => { if (document.hidden || scrollY > innerHeight * .4 || root.matches(':focus-within') || $('dialog')) { timer = setTimeout(next, 3000); return; } go((cur + 1) % n); };
  const step = d => { locked = true; go((cur + d + n) % n, -d); };

  /* Свайп: переход идёт прямо за пальцем. Отпустил на середине — доигрывает, передумал — возвращается */
  if (n > 1) {
    let x0 = null, y0, t0, moved = false, pull = null;
    root.addEventListener('pointerdown', e => { if (e.button || e.target.closest('#rail')) return; x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; moved = false; pull = null; });
    addEventListener('pointermove', e => {
      if (x0 === null) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (!pull) {
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
        moved = locked = true; settle(); clearTimeout(timer); root.classList.remove('auto');
        const d = dx < 0 ? 1 : -1, i = (cur + d + n) % n, id = ++turn; pull = { d, i, id };
        const to = lift(i, -d), img = to.pic.querySelector('img'); ready(to).then(() => { if (pull?.id === id && live && !live.on) start(); });
        if (img?.complete && img.naturalWidth) start();
      }
      const p = Math.min(1, Math.max(0, -dx * pull.d) / (innerWidth * (touch ? .95 : .5)));
      if (live?.on) { live.p = p * .85; fx.draw(live.p); }
      copy.style.setProperty('--p', Math.min(1, p * 2.4));
    });
    const end = async e => {
      if (x0 === null) return;
      const dx = e.clientX - x0, fast = Math.abs(dx) / Math.max(1, e.timeStamp - t0) > .35, l = pull; x0 = pull = null;
      if (!l || !live) return;
      if (e.type === 'pointerup' && -dx * l.d > 0 && (Math.abs(dx) > innerWidth * .22 || (fast && Math.abs(dx) > 30))) {
        mark(l.i); words(top[l.i]);
        if (live.on) { if (await run(1, 700)) settle(); } else { await ready(live.to); if (l.id === turn) settle(); }
      } else { copy.style.setProperty('--p', 0); if (live.on) { if (await run(0, 320)) drop(); } else drop(); }
    };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    root.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    addEventListener('keydown', e => { if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && scrollY < innerHeight * .5 && !e.target.closest('input') && !$('dialog')) step(e.key === 'ArrowLeft' ? -1 : 1); });
  }

  // Видео играет, только пока первый экран на виду
  new IntersectionObserver(e => { root.dataset.seen = e[0].isIntersecting ? '1' : ''; if (!live) e[0].isIntersecting ? now?.pic.play() : now?.pic.stop(); }, { threshold: .15 }).observe(root);
  addEventListener('resize', fit); document.fonts?.ready.then(fit);
  upright.addEventListener('change', () => { if (cur < 0) return; settle(); turn++; lift(cur, 1); settle(); }); // телефон повернули: берём другие картинки

  morph(href => {
    const g = list.find(x => url(x.slug + '/') === href);
    if (!g) return null;
    return now?.g.slug === g.slug && scrollY < innerHeight * .5 ? now : document.querySelector(`.tile[data-slug="${g.slug}"]`);
  });
  return go(0);
}

try {
  const { site, games } = await loadData(), list = games.filter(g => !g.hidden), fb = feedbackLink(site.contact);
  document.title = site.name;
  $('#logo').append(logo(site.name)); $('#logo').setAttribute('aria-label', site.name);
  $('#langs').append(langButtons());
  if (list.length) $('#langs').before(el('a.plain', { href: '#games' }, t.games));
  if (fb) $('#langs').before(el('a.plain', { href: fb, target: '_blank', rel: 'noopener' }, t.write));

  if (list.length) {
    const grid = $('#grid'), extra = fb && list.length % 2 === 1, all = list.length + (extra ? 1 : 0); // пустое место в последнем ряду занимает приглашение написать
    $('#games h2').append(t.all);
    grid.style.setProperty('--cols', all <= 3 ? 3 : [4, 3, 5].find(c => all % c === 0) || 4);
    grid.append(...list.map(tile), extra ? el('a.tile.ask', { href: fb, target: '_blank', rel: 'noopener' }, el('b', {}, t.idea), el('span', {}, t.write)) : '');
    $('#games').hidden = false;
  }

  const about = text(site, 'about');
  if (about) {
    $('#about').hidden = false;
    $('#about').append(el('p', {}, about.split(' ').flatMap((w, i) => [el('span', { style: { '--i': i } }, w), ' '])), fb ? el('a.btn.hot', { href: fb, target: '_blank', rel: 'noopener' }, t.write) : '');
  }
  const foot = $('#mark'), name = logo(site.name);
  foot.append(name);
  if (!touch) {
    foot.addEventListener('pointermove', e => { const r = name.getBoundingClientRect(); name.style.setProperty('--lx', (e.clientX - r.x) / r.width * 100 + '%'); name.style.setProperty('--ly', (e.clientY - r.y) / r.height * 100 + '%'); foot.classList.add('near'); });
    foot.addEventListener('pointerleave', () => foot.classList.remove('near'));
  }
  // Пока на экране игра, фон под ней не рисуется
  const under = () => bg.pause(list.length > 0 && scrollY < 60);
  addEventListener('scroll', under, { passive: true }); under();

  if (list.length) {
    const flow = document.documentElement.style; // без этого браузер сам плавно едет к #games и промахивается
    if (place > 40 || location.hash) { flow.scrollBehavior = 'auto'; setTimeout(() => { flow.scrollBehavior = ''; }, 600); }
    hero(list);
    if (place > 40) scrollTo({ top: place, behavior: 'instant' });
    else if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  } else $('#copy').append(el('h1', { style: { 'font-size': 'clamp(40px, 7vw, 96px)' } }, t.empty));
} catch (e) {
  console.error(e);
  $('#copy').append(el('h1', { style: { 'font-size': '44px' } }, t.fail));
}
