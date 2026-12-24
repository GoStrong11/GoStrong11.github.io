// Страница одной игры. Какая игра — написано в <body data-game="...">.
import { el, loadData, logo, t, lang, langButtons, tile, clip, url, text, feedbackLink, gameFrame, touch, icon, phoneDialog, morph, nums, share as send } from './core.js';
import { addPlay, clock } from './stats.js';
import { background } from './bg.js';

document.documentElement.lang = lang;
const app = document.querySelector('#app'), body = document.body;
if (!touch) body.classList.remove('playing');

/** Пауза для любой игры: пока открыто меню, придерживаем её кадры, часы и звук. */
function pausable(w) {
  const raf = w.requestAnimationFrame.bind(w), cancel = w.cancelAnimationFrame.bind(w), clock = w.performance.now.bind(w.performance), sounds = new Set();
  let held = [], lost = 0, since = 0, hushed = [];
  w.requestAnimationFrame = fn => since ? -held.push(fn) : raf(ts => since ? held.push(fn) : fn(ts - lost));
  w.cancelAnimationFrame = id => id < 0 ? delete held[-id - 1] : cancel(id);
  w.performance.now = () => (since || clock()) - lost;
  for (const k of ['AudioContext', 'webkitAudioContext']) if (w[k]) w[k] = new Proxy(w[k], { construct(C, args) { const a = new C(...args); sounds.add(a); return a; } });
  return {
    pause() { if (since) return; since = clock(); hushed = [...sounds].filter(a => a.state === 'running'); hushed.forEach(a => a.suspend()); },
    resume() {
      if (!since) return;
      lost += clock() - since; since = 0; hushed.forEach(a => a.resume());
      const go = held; held = []; go.forEach(fn => w.requestAnimationFrame(fn));
    },
  };
}

try {
  const { site, games } = await loadData();
  const g = games.find(x => x.slug === body.dataset.game), home = url('');
  if (!g) { location.replace(home); throw new Error(t.gone); }
  document.title = g.title + ' | ' + site.name;
  body.style.setProperty('--c', g.color);
  body.dataset.orient = g.orient || 'landscape';
  // за страницей светится картинка самой игры, а если её нет, то обычный фон сайта
  const glow = g.video && g.cover || g.phone || g.cover, bg = glow ? { pause() { } } : background(.5);
  if (glow) body.prepend(el('img.glow', { src: url(glow), alt: '' })); else bg.tint(g.color);

  const tall = g.orient === 'portrait' || (g.phone && matchMedia('(max-aspect-ratio: 1/1)').matches), art = tall ? g.phone || g.cover : g.cover;
  const stage = document.querySelector('.stage') || el('div.stage');
  if (!stage.querySelector('.poster') && art) stage.append(el('img.poster', { src: url(art), alt: '' }));
  const pic = clip(null, tall ? g.phoneVideo || g.video : g.video, true);
  const cover = el('button.cover', { type: 'button', 'aria-label': `${t.play}: ${g.title}`, onclick: () => play() }, pic, el('span.btn.hot', {}, t.play));
  const fb = feedbackLink(site.contact, g), rest = games.filter(x => !x.hidden && x.slug !== g.slug).sort(() => Math.random() - .5).slice(0, 4);

  let frame = null, extra = [], hold = null, sheet = null, pushed = false, alive = 0;
  // Время идёт, только пока в игру правда играют: вкладка открыта, меню закрыто и последние две минуты что-то нажимали
  const stir = () => { alive = Date.now(); };
  clock(g.slug, () => frame && !sheet && !document.hidden && Date.now() - alive < 120e3);

  /** На главную. Если пришли оттуда, возвращаемся на то же место страницы. */
  const leave = () => {
    const from = document.referrer.split(/[?#]/)[0];
    if (!pushed && from === home && history.length > 1) history.back(); else location.href = home;
  };
  const share = () => send(g);
  const full = () => { if (!frame) play(); stage.requestFullscreen?.().then(() => frame?.focus()).catch(() => { }); };
  const again = () => { clear(); play(true, true); };
  const act = (name, label, fn, cls = '') => el('button.btn' + cls, { type: 'button', onclick: fn }, icon(name), label);

  /** Кнопка поверх игры. Её можно перетащить вверх или вниз, если она закрывает что-то в игре. */
  function knob() {
    const b = el('button.knob', { type: 'button', 'aria-label': `${t.menu}: ${t.leave}` }, icon('back'), el('span', {}, t.exit));
    let y0 = null, top, moved, timer;
    try { const y = +localStorage.site_knob; if (y) b.style.setProperty('--ky', y + '%'); } catch { /* хранилище закрыто */ }
    if (touch) setTimeout(() => b.classList.add('calm'), 5000);
    b.onpointerdown = e => { y0 = e.clientY; top = b.offsetTop; moved = false; b.setPointerCapture(e.pointerId); };
    b.onpointermove = e => {
      if (y0 === null || (!moved && Math.abs(e.clientY - y0) < 10)) return;
      moved = true;
      b.style.setProperty('--ky', Math.max(2, Math.min(88, (top + e.clientY - y0) / stage.clientHeight * 100)) + '%');
    };
    b.onpointerup = () => { if (moved) try { localStorage.site_knob = parseFloat(b.style.getPropertyValue('--ky')); } catch { /* не страшно */ } y0 = null; };
    b.onpointercancel = () => { y0 = null; };
    b.onclick = () => { if (!moved) menu(); };
    b.wake = () => { b.classList.add('awake'); clearTimeout(timer); timer = setTimeout(() => b.classList.remove('awake'), 2200); };
    return b;
  }

  function menu() {
    if (sheet) return;
    hold?.pause();
    const close = () => { sheet?.remove(); sheet = null; removeEventListener('keydown', esc); hold?.resume(); frame?.focus(); };
    const esc = e => { if (e.key === 'Escape') close(); };
    const go = fn => () => { close(); fn(); };
    const out = el('button.btn.hot', { type: 'button', onclick: leave }, icon('back'), t.leave);
    sheet = el('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': t.menu, onclick: e => { if (e.target === sheet) close(); } }, el('div.panel', {},
      el('h2', {}, g.title), out, el('button.btn', { type: 'button', onclick: close }, t.resume),
      el('div.two', {}, act('again', t.restart, go(again)), act('share', t.share, share),
        fb && el('a.btn', { href: fb, target: '_blank', rel: 'noopener' }, icon('chat'), t.feedback),
        touch ? act('info', t.about, go(() => pushed ? history.back() : stop())) : act('small', t.window, go(() => document.exitFullscreen().catch(() => { })))),
      rest.length > 0 && el('div.more', {}, rest.slice(0, 3).map(x => el('a', { href: url(x.slug + '/') }, el('img', { src: url(x.phone || x.cover), alt: '' }), x.title)))));
    stage.append(sheet); addEventListener('keydown', esc); out.focus({ preventScroll: true });
  }

  /** auto — игра открылась сама, без нажатия: тогда полный экран включится с первым касанием. */
  function play(auto, same) {
    if (frame) return;
    if (!same) addPlay(g.slug); // «Заново» новым запуском не считаем
    stir();
    frame = gameFrame(g); frame.classList.add('wait');
    const f = frame, loader = el('div.loader', { role: 'progressbar', 'aria-label': t.loading }), b = knob();
    let grown = false; // браузер разрешает полный экран только в ответ на касание: пробуем, пока один раз не получится
    const grow = () => {
      if (!touch || grown || frame !== f || document.fullscreenElement) return;
      stage.requestFullscreen?.({ navigationUI: 'hide' }).then(() => { grown = true; }, e => console.info('fullscreen:', e.message));
    };
    f.addEventListener('load', () => {
      f.classList.remove('wait'); loader.remove();
      try { // игра лежит на том же сайте, поэтому её касания, кадры и звук видны и здесь
        const w = f.contentWindow;
        for (const k of ['pointerup', 'touchend']) w.addEventListener(k, grow, true);
        w.addEventListener('pointermove', b.wake, true); hold = pausable(w);
        for (const k of ['pointerdown', 'pointermove', 'touchmove', 'keydown', 'wheel']) w.addEventListener(k, stir, { capture: true, passive: true });
      } catch { /* игра сама ушла на другой сайт */ }
    });
    stage.addEventListener('pointermove', b.wake);
    extra = [f, loader, b]; cover.remove(); pic.stop(); stage.append(...extra);
    body.classList.add('playing'); bg.pause(true); b.wake();
    if (touch && !auto) { history.pushState({ play: 1 }, ''); pushed = true; grow(); }
  }
  const clear = () => { extra.forEach(n => n.remove()); extra = []; sheet?.remove(); sheet = null; frame = null; hold = null; };
  function stop() {
    clear(); pushed = false; stage.append(cover); pic.play();
    body.classList.remove('playing'); bg.pause(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
  }
  addEventListener('popstate', () => { if (frame && pushed) stop(); });

  const tag = text(g, 'tag'), desc = text(g, 'desc'), how = text(g, 'how');
  const day = new Date(g.updated).toLocaleDateString({ en: 'en-GB', uk: 'uk-UA' }[lang], { day: 'numeric', month: 'long', year: 'numeric' });
  const info = el('section.info', {},
    el('h1', {}, g.title.toUpperCase()), tag && el('p.tag', {}, tag),
    desc && el('p.desc', {}, desc), nums(g),
    el('div.acts', {}, !touch && act('full', t.full, full), !touch && act('again', t.restart, again), !touch && act('phone', t.onPhone, () => phoneDialog(g)), act('share', t.share, share),
      fb && el('a.btn', { href: fb, target: '_blank', rel: 'noopener' }, icon('chat'), t.feedback)),
    how && el('div.how', {}, el('h2', {}, t.how), el('p', {}, how)),
    el('p.meta', {}, `${t.version} ${g.v}, ${t.updated} ${day}`));

  const back = el('a.btn.back', { href: home, 'aria-label': t.leave, onclick: e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); leave(); } }, icon('back'), t.leave);
  const bar = document.querySelector('header.bar') || el('header.bar'), main = stage.closest('main') || el('main', {}, stage);
  bar.append(back, el('span.fit', {}, el('a', { href: home, 'aria-label': site.name }, logo(site.name))), el('a.plain', { href: home + '#games' }, t.all), langButtons());
  main.append(info);
  if (!bar.isConnected) app.prepend(bar);
  if (!main.isConnected) app.append(main);
  if (rest.length) app.append(el('section.rest', {}, el('h2', {}, t.more), el('div.grid', { style: { '--cols': 4 } }, rest.map(tile))));
  stage.append(cover);
  morph(href => { // уходим в другую игру: вырастает её плитка, а не этот экран
    const n = href !== location.href.split(/[?#]/)[0] && document.querySelector(`.rest .tile[href="${href}"]`);
    if (n) stage.style.viewTransitionName = 'none';
    return n;
  });
  addEventListener('pageshow', e => { if (e.persisted) stage.style.viewTransitionName = ''; });

  // С телефона ссылка на игру сразу открывает игру на весь экран. На компьютере сразу запускает кнопка «Играть» с главной
  if (touch || location.hash === '#play') play(true); else pic.play();
} catch (e) {
  console.error(e);
  body.classList.remove('playing');
  if (!app.querySelector('.info')) app.append(el('p.err', {}, t.fail));
}
