import { el, loadData, logo, t, lang, langButtons, tile, clip, url, text, feedbackLink, gameFrame, weight, calm, touch, icon, phoneDialog, morph } from './core.js';
import { background } from './bg.js';
import { particles, screenShape, nameShape, dustShape } from './fx.js';

document.documentElement.lang = lang;
const $ = s => document.querySelector(s);
const bg = background(), fx = calm ? null : particles();
const COUNT = innerWidth < 700 ? 9000 : 24000; // сколько частиц в картинке
const wait = ms => new Promise(r => setTimeout(r, ms));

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

/** Устройство с игрой: телефон для вертикальных игр, планшет для остальных. Игра запускается прямо в экране. */
function device(g) {
  const tall = g.orient === 'portrait';
  const pic = clip(tall ? g.phone || g.cover : g.cover, tall ? g.phoneVideo || g.video : g.video, true);
  const screen = el('button.screen', { type: 'button', 'aria-label': `${t.play}: ${g.title}` }, pic, el('span.gloss'), el('i'), el('i'), el('i'), el('i'));
  const close = el('button.close', { type: 'button', hidden: true, 'aria-label': t.stop, onclick: () => stop() }, '×');
  const box = el('div.device' + (tall ? '.phone' : '.tablet'), { style: { '--c': g.color } }, el('span.keys'), screen, close);
  let frame, ro;
  const start = () => {
    if (touch) { location.href = url(g.slug + '/'); return; }
    if (frame) return;
    fx?.stop(); box.classList.remove('forming');
    frame = gameFrame(g);
    const w = tall ? 400 : 1000; // игра думает, что экран такой ширины, а мы вписываем его в устройство
    ro = new ResizeObserver(() => { const k = screen.clientWidth / w; Object.assign(frame.style, { width: w + 'px', height: screen.clientHeight / k + 'px', transform: `scale(${k})` }); });
    ro.observe(screen); screen.append(frame);
    box.classList.add('live'); close.hidden = false; pic.stop(); bg.pause(true);
    box.dispatchEvent(new Event('live'));
  };
  const stop = () => {
    if (!frame) return;
    ro.disconnect(); frame.remove(); frame = null; close.hidden = true;
    box.classList.remove('live'); bg.pause(false); pic.play();
    box.dispatchEvent(new Event('stopped'));
  };
  screen.onclick = start;
  Object.assign(box, { pic, stop, screen, slug: g.slug });
  return box;
}

/** Картинка, которая сейчас видна на экране: кадр видео или афиша. */
const seen = pic => pic.querySelector('video.on') || pic.querySelector('img');

function hero(list) {
  const root = $('#hero'), copy = $('#copy'), show = $('#show'), top = list.slice(0, 5);
  let cur = -1, timer, dev, locked = calm;

  const pills = top.map((g, i) => el('button.pick', { type: 'button', 'aria-label': g.title, style: { '--c': g.color }, onclick: () => { locked = true; go(i); } },
    g.cover && el('img', { src: url(g.phone || g.cover), alt: '' })));

  function fit() {
    const h = copy.querySelector('h1');
    if (!h) return;
    h.style.fontSize = '100px';
    const n = h.children.length, wide = Math.max(...[...h.children].map(l => l.firstChild.getBoundingClientRect().width));
    const side = innerWidth > 960, cap = side ? Math.min(128, innerHeight * (n > 2 ? .4 : .34) / n) : 92;
    h.style.fontSize = Math.min(cap, copy.clientWidth / wide * 99) + 'px';
  }

  /** from — откуда лететь частицам, если до этого на экране было название студии. */
  async function go(i, from) {
    if (i === cur) return;
    const first = cur < 0, inView = scrollY < innerHeight * .6;
    cur = i;
    if (dev) fx?.stop();
    if (fx && dev && inView && !from) { const m = seen(dev.pic); from = m && screenShape(dev.screen, m, COUNT, true); }
    const g = top[i], tag = text(g, 'tag'), kb = weight(g.size);
    const h = el('h1', { 'aria-label': g.title + (tag ? '. ' + tag : '') },
      lines(g.title, 11).map(s => el('span.ln', { 'aria-hidden': 'true' }, el('span', {}, s))),
      tag && lines(tag, 14).map(s => el('span.ln.grad', { 'aria-hidden': 'true' }, el('span', {}, s))));
    [...h.children].forEach((l, k) => l.style.setProperty('--i', k));
    const stat = (n, unit, label) => el('div', {}, el('dt', {}, label), el('dd', {}, String(n), unit && el('small', {}, unit)));
    copy.replaceChildren(
      el('p.eyebrow', {}, el('span.badge', {}, t.studio), top.length > 1 && el('span.mono', {}, t.nth(i + 1, top.length))),
      h, text(g, 'desc') && el('p.lead', {}, text(g, 'desc')),
      el('div.cta', {}, el('a.btn.hot', { href: url(g.slug + '/') }, t.free),
        touch ? el('a.btn', { href: '#games' }, t.all) : el('button.btn', { type: 'button', onclick: () => phoneDialog(g) }, icon('phone'), t.onPhone)),
      el('dl.stats', {}, kb && stat(kb[0], kb[1], t.size), stat(2, null, t.plats), stat(0, null, t.inst)));

    dev?.stop();
    const next = device(g), hint = el('p.hint', {}, t.tap);
    next.addEventListener('live', () => {
      locked = true; clearTimeout(timer); root.classList.remove('auto');
      hint.replaceChildren(el('button.btn', { type: 'button', onclick: () => next.stop() }, icon('cross'), t.stop), el('a.btn', { href: url(g.slug + '/') }, icon('full'), t.big));
    });
    next.addEventListener('stopped', () => hint.replaceChildren(t.tap));
    show.replaceChildren(el('div.float', {}, next), touch ? '' : hint);
    dev = next; dev.pic.play(); tilt();
    pills.forEach((p, k) => p.setAttribute('aria-current', k === i));
    bg.tint(g.color); fit();
    clearTimeout(timer); root.classList.toggle('auto', !locked && top.length > 1);
    if (!locked && top.length > 1) timer = setTimeout(next_, 9000);

    if (!fx || !from || (first && !inView)) return;
    next.classList.add('forming');
    const img = next.pic.querySelector('img');
    if (img) await Promise.race([img.decode().catch(() => { }), wait(2500)]);
    const to = dev === next && next.classList.contains('forming') && img && screenShape(next.screen, img, COUNT);
    const land = () => { if (next.classList.contains('forming')) { next.classList.remove('forming'); next.classList.add('landed'); bg.pulse(); } };
    if (to) await fx.play(from, to, { time: 1500, land });
    next.classList.remove('forming');
  }
  // Листаем сами, только пока человек смотрит на первый экран
  const next_ = () => { if (document.hidden || scrollY > innerHeight * .5 || root.matches(':focus-within') || $('dialog')) { timer = setTimeout(next_, 3000); return; } go((cur + 1) % top.length); };
  const step = d => { locked = true; go((cur + d + top.length) % top.length); };

  let mx = 0, my = 0;
  const tilt = () => { dev?.style.setProperty('--ry', -15 + mx * 11 + 'deg'); dev?.style.setProperty('--rx', 5 - my * 8 + 'deg'); };
  if (!touch && !calm) root.addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; tilt(); });

  if (top.length > 1) {
    $('#picks').append(...pills);
    // стрелки на клавиатуре и свайп на телефоне листают игры
    addEventListener('keydown', e => { if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && scrollY < innerHeight * .5 && !e.target.closest('input') && !$('dialog') && !show.querySelector('.live')) step(e.key === 'ArrowLeft' ? -1 : 1); });
    let x0, y0;
    show.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    show.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx > 0 ? -1 : 1); }, { passive: true });
  }
  addEventListener('resize', fit); document.fonts?.ready.then(fit);
  $('#down').append(icon('down')); $('#down').setAttribute('aria-label', t.down); $('#down').hidden = false;

  morph(href => {
    const g = list.find(x => url(x.slug + '/') === href), r = dev?.screen.getBoundingClientRect();
    if (!g) return null;
    return dev.slug === g.slug && r.bottom > 120 && r.top < innerHeight - 120 ? dev.screen : document.querySelector(`.tile[data-slug="${g.slug}"]`);
  });
  return go;
}

/** Заставка при первом заходе: из пыли собирается название студии. Нажатие или прокрутка её ускоряет. */
async function intro(name) {
  let seenBefore = true;
  try { seenBefore = !!sessionStorage.site_intro; sessionStorage.site_intro = 1; } catch { /* хранилище закрыто, обойдёмся без заставки */ }
  if (!fx || seenBefore || document.hidden || place > 40 || scrollY > 40 || location.hash) return null;
  const skip = () => fx.hurry(), on = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
  document.body.classList.add('intro');
  on.forEach(k => addEventListener(k, skip, { passive: true }));
  try {
    await Promise.race([Promise.all([document.fonts.load('900 100px Outfit', name), document.fonts.load('900 100px Geologica', name)]), wait(1500)]).catch(() => { });
    const shape = nameShape(name, COUNT);
    if (shape) { bg.pulse(); await Promise.race([fx.play(dustShape(COUNT), shape, { time: 1500, wild: 1.5, rise: 1, hold: 620, keep: true }), wait(5000)]); }
    return shape;
  } finally {
    on.forEach(k => removeEventListener(k, skip));
    document.body.classList.remove('intro');
  }
}

try {
  const { site, games } = await loadData();
  const list = games.filter(g => !g.hidden);
  document.title = site.name;
  $('#logo').append(logo(site.name)); $('#logo').setAttribute('aria-label', site.name);
  $('#langs').append(langButtons());
  const fb = feedbackLink(site.contact);
  if (list.length) $('#langs').before(el('a.plain', { href: '#games' }, t.games));
  if (fb) $('#langs').before(el('a.plain', { href: fb, target: '_blank', rel: 'noopener' }, t.write));
  const stuck = () => $('#nav').classList.toggle('stuck', scrollY > 30);
  addEventListener('scroll', stuck, { passive: true }); stuck();

  if (list.length) {
    const grid = $('#grid');
    $('#games h2').append(t.games, el('sup', {}, String(list.length)));
    const draw = q => {
      const found = list.filter(g => JSON.stringify([g.title, g.tag, g.desc]).toLowerCase().includes(q));
      grid.style.setProperty('--cols', list.length <= 3 ? 3 : list.length === 4 || list.length > 6 ? 4 : 3);
      grid.replaceChildren(...found.map(tile), !found.length ? el('p', {}, t.none) : '');
    };
    draw('');
    if (list.length > 7) { const s = el('input', { type: 'search', id: 'q', placeholder: t.search, 'aria-label': t.search, oninput: () => draw(s.value.trim().toLowerCase()) }); $('#games header').append(s); }
    $('#games').hidden = false;
  }

  const about = text(site, 'about');
  if (about) {
    $('#about').hidden = false;
    $('#about').append(el('p', {}, about.split(' ').flatMap((w, i) => [el('span', { style: { '--i': i } }, w), ' '])), fb ? el('a.btn.hot', { href: fb, target: '_blank', rel: 'noopener' }, t.write) : '');
  }
  const mark = $('#mark'), name = logo(site.name);
  mark.append(name);
  mark.addEventListener('pointermove', e => {
    if (touch) return;
    const r = name.getBoundingClientRect();
    name.style.setProperty('--lx', (e.clientX - r.x) / r.width * 100 + '%'); name.style.setProperty('--ly', (e.clientY - r.y) / r.height * 100 + '%'); mark.classList.add('near');
  });
  mark.addEventListener('pointerleave', () => mark.classList.remove('near'));

  if (list.length) {
    // Пока страница собирается, браузер сам плавно едет к #games и промахивается: первый экран ещё пустой
    const flow = document.documentElement.style;
    if (place > 40 || location.hash) { flow.scrollBehavior = 'auto'; setTimeout(() => { flow.scrollBehavior = ''; }, 600); }
    const go = hero(list); go(0, await intro(site.name));
    if (place > 40) scrollTo({ top: place, behavior: 'instant' });
    else if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  }
  else $('#copy').append(el('p.eyebrow', {}, el('span.badge', {}, t.studio)), el('h1', { style: { 'font-size': 'clamp(40px, 7vw, 96px)' } }, t.empty));
} catch (e) {
  console.error(e);
  document.body.classList.remove('intro');
  $('#copy').append(el('h1', { style: { 'font-size': '44px' } }, t.fail));
}
