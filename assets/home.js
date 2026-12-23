import { el, loadData, logo, t, lang, langButtons, tile, clip, url, text, feedbackLink, gameFrame, weight, calm, touch } from './core.js';
import { background } from './bg.js';

document.documentElement.lang = lang;
const $ = s => document.querySelector(s);
const bg = background();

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
  const screen = el('button.screen', { type: 'button', 'aria-label': `${t.play}: ${g.title}` }, pic, el('span.gloss'));
  const close = el('button.close', { type: 'button', hidden: true, 'aria-label': t.stop, onclick: () => stop() }, '×');
  const box = el('div.device' + (tall ? '.phone' : '.tablet'), { style: { '--c': g.color } }, el('span.keys'), screen, close);
  let frame, ro;
  const start = () => {
    if (touch) { location.href = url(g.slug + '/'); return; }
    if (frame) return;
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
  };
  screen.onclick = start;
  box.pic = pic; box.stop = stop;
  return box;
}

function hero(list) {
  const root = $('#hero'), copy = $('#copy'), show = $('#show'), top = list.slice(0, 5);
  let cur = -1, timer, dev, locked = calm;

  const pills = top.map((g, i) => el('button.pick', { type: 'button', 'aria-label': g.title, style: { '--c': g.color }, onclick: () => { locked = true; go(i); } },
    g.cover && el('img', { src: url(g.cover), alt: '' })));

  function fit() {
    const h = copy.querySelector('h1');
    if (!h) return;
    h.style.fontSize = '100px';
    const n = h.children.length, wide = Math.max(...[...h.children].map(l => l.firstChild.getBoundingClientRect().width));
    const side = innerWidth > 960, cap = side ? Math.min(128, innerHeight * (n > 2 ? .4 : .34) / n) : 92;
    h.style.fontSize = Math.min(cap, copy.clientWidth / wide * 99) + 'px';
  }

  function go(i) {
    if (i === cur) return;
    cur = i;
    const g = top[i], tag = text(g, 'tag'), kb = weight(g.size);
    const h = el('h1', { 'aria-label': g.title + (tag ? '. ' + tag : '') },
      lines(g.title, 11).map(s => el('span.ln', { 'aria-hidden': 'true' }, el('span', {}, s))),
      tag && lines(tag, 14).map(s => el('span.ln.grad', { 'aria-hidden': 'true' }, el('span', {}, s))));
    [...h.children].forEach((l, k) => l.style.setProperty('--i', k));
    const stat = (n, unit, label) => el('div', {}, el('dt', {}, label), el('dd', {}, String(n), unit && el('small', {}, unit)));
    copy.replaceChildren(
      el('p.eyebrow', {}, el('span.badge', {}, t.studio), top.length > 1 && el('span.mono', {}, t.nth(i + 1, top.length))),
      h, text(g, 'desc') && el('p.lead', {}, text(g, 'desc')),
      el('div.cta', {}, el('a.btn.hot', { href: url(g.slug + '/') }, t.free), el('a.btn', { href: '#games' }, t.all)),
      el('dl.stats', {}, kb && stat(kb[0], kb[1], t.size), stat(2, null, t.plats), stat(0, null, t.inst)));
    dev?.stop();
    const next = device(g);
    next.addEventListener('live', () => { locked = true; clearTimeout(timer); root.classList.remove('auto'); });
    show.replaceChildren(el('div.float', {}, next), touch ? '' : el('p.hint', {}, t.tap));
    dev = next; dev.pic.play(); tilt();
    pills.forEach((p, k) => p.setAttribute('aria-current', k === i));
    bg.tint(g.color); fit();
    clearTimeout(timer); root.classList.toggle('auto', !locked && top.length > 1);
    if (!locked && top.length > 1) timer = setTimeout(next_, 9000);
  }
  // Листаем сами, только пока человек смотрит на первый экран
  const next_ = () => { if (document.hidden || scrollY > innerHeight * .5 || root.matches(':focus-within')) { timer = setTimeout(next_, 3000); return; } go((cur + 1) % top.length); };

  let mx = 0, my = 0;
  const tilt = () => { dev.style.setProperty('--ry', -15 + mx * 11 + 'deg'); dev.style.setProperty('--rx', 5 - my * 8 + 'deg'); };
  if (!touch && !calm) root.addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; tilt(); });

  if (top.length > 1) $('#picks').append(...pills);
  addEventListener('resize', fit); document.fonts?.ready.then(fit);
  go(0);
}

try {
  const { site, games } = await loadData();
  const list = games.filter(g => !g.hidden);
  document.title = site.name;
  $('#logo').append(logo(site.name));
  $('#langs').append(langButtons());
  const fb = feedbackLink(site.contact);
  if (list.length) $('#langs').before(el('a.plain', { href: '#games' }, t.games));
  if (fb) $('#langs').before(el('a.plain', { href: fb, target: '_blank', rel: 'noopener' }, t.write));

  if (list.length) hero(list); else $('#copy').append(el('p.eyebrow', {}, el('span.badge', {}, t.studio)), el('h1', { style: { 'font-size': 'clamp(40px, 7vw, 96px)' } }, t.empty));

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
  $('#mark').append(logo(site.name));
} catch (e) {
  console.error(e);
  $('#copy').append(el('h1', { style: { 'font-size': '44px' } }, t.fail));
}
