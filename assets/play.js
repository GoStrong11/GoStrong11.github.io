// Страница одной игры. Какая игра — написано в <body data-game="...">.
import { el, loadData, logo, t, lang, langButtons, tile, clip, url, text, feedbackLink, toast, copy, gameFrame, touch } from './core.js';
import { background } from './bg.js';

document.documentElement.lang = lang;
const app = document.querySelector('#app'), bg = background(.5);
const icon = d => { const s = el('i.ico'); s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; return s; };
const I = {
  share: 'M12 15V3m0 0L7.500 7.500M12 3l4.500 4.500M5 12v7a1.500 1.500 0 0 0 1.500 1.500h11A1.500 1.500 0 0 0 19 19v-7',
  full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', back: 'M14.500 5 8 12l6.500 7', again: 'M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 3v4.500H15',
  chat: 'M4 5h16v11H10l-4.500 4V16H4z',
};

try {
  const { site, games } = await loadData();
  const g = games.find(x => x.slug === document.body.dataset.game);
  if (!g) { location.replace(url('')); throw new Error(t.gone); }
  document.title = g.title + ' | ' + site.name;
  document.body.style.setProperty('--c', g.color);
  document.body.dataset.orient = g.orient || 'landscape';
  bg.tint(g.color);

  const tall = g.orient === 'portrait', stage = el('div.stage');
  let frame = null;
  const pic = clip(tall ? g.phone || g.cover : g.cover, tall ? g.phoneVideo || g.video : g.video, true);
  const cover = el('button.cover', { type: 'button', 'aria-label': `${t.play}: ${g.title}`, onclick: () => play() }, pic, el('span.btn.hot', {}, t.play));

  let pushed = false;
  /** auto — игра открылась сама, без нажатия: тогда полный экран включится с первым касанием. */
  function play(auto) {
    frame = gameFrame(g);
    stage.replaceChildren(frame, el('button.exit', { type: 'button', 'aria-label': t.exit, onclick: () => pushed ? history.back() : stop() }, icon(I.back)));
    document.body.classList.add('playing'); bg.pause(true); pic.stop();
    if (!touch) return;
    // Браузер разрешает полный экран только в ответ на касание. Пробуем, пока один раз не получится
    let grown = false;
    const grow = () => {
      if (grown || !frame || document.fullscreenElement) return;
      stage.requestFullscreen?.({ navigationUI: 'hide' }).then(() => { grown = true; }, e => console.info('fullscreen:', e.message));
    };
    const f = frame; // игра лежит на том же сайте, поэтому касания внутри неё видны и здесь
    f.addEventListener('load', () => { try { f.contentWindow.addEventListener('pointerup', grow, true); f.contentWindow.addEventListener('touchend', grow, true); } catch { /* игра сама ушла на другой сайт */ } });
    if (!auto) { history.pushState({ play: 1 }, ''); pushed = true; grow(); }
  }
  function stop() {
    frame = null; pushed = false; stage.replaceChildren(cover); pic.play();
    document.body.classList.remove('playing'); bg.pause(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
  }
  addEventListener('popstate', () => { if (frame && pushed) stop(); });
  const share = async () => {
    const link = url(g.slug + '/');
    if (touch && navigator.share) { try { await navigator.share({ title: g.title, url: link }); } catch { /* закрыли окно */ } return; }
    await copy(link); toast(t.copied);
  };
  const full = () => { if (!frame) play(); stage.requestFullscreen?.().then(() => frame?.focus()).catch(() => { }); };
  const again = () => { frame?.remove(); play(); };

  stage.append(cover);
  const fb = feedbackLink(site.contact, g), tag = text(g, 'tag'), desc = text(g, 'desc'), how = text(g, 'how');
  const day = new Date(g.updated).toLocaleDateString({ en: 'en-GB', uk: 'uk-UA', ru: 'ru-RU' }[lang], { day: 'numeric', month: 'long', year: 'numeric' });
  const act = (d, label, fn) => el('button.btn', { type: 'button', onclick: fn }, icon(d), label);
  const info = el('section.info', {},
    el('h1', {}, g.title, tag && el('span', {}, tag)),
    desc && el('p.desc', {}, desc),
    el('div.acts', {}, act(I.share, t.share, share), !touch && act(I.full, t.full, full), !touch && act(I.again, t.restart, again),
      fb && el('a.btn', { href: fb, target: '_blank', rel: 'noopener' }, icon(I.chat), t.feedback)),
    how && el('div.how', {}, el('h2', {}, t.how), el('p', {}, how)),
    el('p.meta', {}, `${t.version} ${g.v}, ${t.updated} ${day}`));

  const rest = games.filter(x => !x.hidden && x.slug !== g.slug).sort(() => Math.random() - .5).slice(0, 4);
  app.append(
    el('header.bar', {}, el('a', { href: url(''), 'aria-label': `${site.name}, ${t.all}` }, logo(site.name)), el('a.plain', { href: url('') + '#games' }, t.all), langButtons()),
    el('main', {}, stage, info),
    rest.length ? el('section.rest', {}, el('h2', {}, t.more), el('div.grid', { style: { '--cols': Math.max(3, rest.length) } }, rest.map(tile))) : '');
  // С телефона ссылка на игру сразу открывает игру на весь экран
  if (touch) play(true); else pic.play();
} catch (e) {
  console.error(e);
  if (!app.childElementCount) app.append(el('p.err', {}, t.fail));
}
