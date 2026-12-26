'use strict';
/* ---------- HUD, sheets, title screen, onboarding ---------- */
const $ = id => document.getElementById(id);
const UI = (() => {
  const url = new Proxy({}, { get: (o, k) => o[k] || (ICON[k] ? o[k] = ICON[k].toDataURL() : undefined) }); let open = null, tab = 'me', at = null, shownCash = 0, shownGems = 0, toastT = 0, slowSaid = 0, letGo = () => { }, again = () => { }, was = null, press = false;
  const ic = (n, cls = '') => `<span class="ic ${cls}" style="background-image:url(${url[n] || url.star})"></span>`;
  const HANDSVG = '<svg viewBox="0 0 74 86"><path d="M27 6c5-4 13-1 13 7v22c3-3 9-2 11 2 4-3 9-1 11 3 5-2 10 1 10 8v14c0 14-9 22-23 22-11 0-17-4-22-13L10 52c-3-6 3-12 9-8l6 5V12c0-3 0-4 2-6z" fill="#fff" stroke="#2a1c26" stroke-width="5" stroke-linejoin="round"/></svg>';
  const DOWN = '<svg viewBox="0 0 30 34"><path d="M10 3h10v13h8L15 31 2 16h8z" fill="#fff" stroke="#2a1c26" stroke-width="3.400" stroke-linejoin="round"/></svg>';
  const canBuy = k => upVisible(k) && lvl(k) < UPG[k].max && S.cash >= upCost(k);
  /* every window is a little market stall: striped awning, header with a picture, content */
  const shell = (id, cls = '') => `<div class="sheet ${cls}" id="s_${id}"><div class="awn"></div><button class="x" aria-label="close"></button><div class="hd"></div><div class="in">${id === 'up' ? '<div class="tabs"></div>' : ''}<div class="body"></div></div></div>`;
  const head = (id, icon, title, extra = '') => { $('s_' + id).querySelector('.hd').innerHTML = `${ic(icon)}<h2>${title}</h2>${extra}`; };
  const body = id => $('s_' + id).querySelector('.body');
  const rb = (id, icon, label, cls = '') => `<button class="rb ${cls} hide" id="${id}">${icon}<em data-l="${label}"></em><span class="dot hide"></span></button>`;

  function init() {
    $('ui').innerHTML = `
      <div class="touch" id="touch"></div>
      <div id="joy"><i></i></div>
      <div id="top"><div class="money"><div class="coin" id="cash">${ic('cash')}<span>0</span></div><div class="coin gem hide" id="gems">${ic('gem')}<span>0</span></div></div>
        <div id="quest"><div class="qi"><span class="ic"></span></div><div class="qb"><div class="ql"></div><div class="qt"></div><div class="barr"><i></i><b></b></div><div class="qp"></div></div><div class="qr"></div></div>
        <button id="low"></button><div id="boost" class="hide">${ic('bee')}<b>x2</b><span></span></div><div id="hype" class="hide">${ic('coin')}<b>+50%</b><span></span></div></div>
      <div id="right">${rb('bset', ic('cog'), 'sets', 'sm')}${rb('bchest', ic('chest'), 'chests', 'md')}${rb('bgift', ic('gift'), 'gift', 'sm')}${rb('bhat', ic('dog'), 'pets', 'sm')}${rb('bmed', ic('cup'), 'medals', 'sm')}${rb('btown', ic('van'), 'b_town', 'sm')}</div>
      <div id="br"><button class="rb off" id="btrash">${ic('bin')}<em data-l="trash"></em></button>${rb('bdeal', ic('contract'), 'orders')}${rb('bup', ic('upg'), 'upsheet', 'big')}</div>
      <div id="hand"><div class="ring">${HANDSVG}</div><div class="keys"><i>W</i><i>A</i><i>S</i><i>D</i></div></div>${[0, 1, 2, 3].map(() => '<div class="edge hide"><i></i><span class="ic"></span></div>').join('')}<div id="toast"></div><div class="scrim" id="scrim"></div>
      ${shell('up', 'wide')}${shell('deal', 'ord')}${shell('hat', 'mid')}${shell('daily')}${shell('chest', 'pop')}${shell('town')}${shell('med', 'mid')}${shell('off', 'pop')}${shell('chap', 'pop')}${shell('set', 'pop')}
      <div id="point" class="hide">${HANDSVG}</div><div id="trip"></div>`;
    document.querySelectorAll('.x').forEach(b => b.onclick = close); $('scrim').onclick = () => { if (open !== 'off' && open !== 'chap') close(); };
    $('bup').onclick = openUp; $('btrash').onclick = () => { if (emptyHands()) vib(20); }; $('bchest').onclick = openChests; for (const [b, n] of [['bdeal', 'deal'], ['bhat', 'hat'], ['bgift', 'daily'], ['bset', 'set'], ['btown', 'town'], ['bmed', 'med']]) $(b).onclick = () => show(n);
    $('quest').onclick = questClick; $('low').onclick = () => { const c = crossOne(); sfx('click'); if (c && !W.hold) focusOn(c.x, c.z, 1.2); }; labels(); controls(); holdBuy(); questCard(false); shownCash = S.cash; shownGems = S.gems;
  }
  function labels() { document.querySelectorAll('#ui [data-l]').forEach(e => { e.textContent = tr(e.dataset.l); }); }
  /* the window opens on the part of the map you are standing in, or on what the task asks for */
  const here = () => { const z = player.z, t = has('sort') && inYard(player.x, z) ? 'ship' : z > Z.gh0 ? 'gh' : z > 6.2 ? 'line' : 'shop'; return inTab(t).length ? t : 'me'; };
  function openUp() { const q = curQuest(), h = here(); if (open !== 'up') { if (q[0] === 'up' && upVisible(q[1]) && lvl(q[1]) < q[2]) tab = UPG[q[1]].tab; else if (h !== at) tab = h; at = h; } show('up'); }

  /* ---- input ---- */
  function controls() {
    const t = $('touch'), j = $('joy'), n = j.firstElementChild; let id = null, ox = 0, oy = 0; const keys = {};
    const set = (x, y) => { const m = Math.hypot(x, y), r = 46, k = m > r ? r / m : 1; n.style.transform = `translate(${x * k}px,${y * k}px)`; input.x = x * k / r; input.y = y * k / r; if (m > r * 1.7) { const e = 1 - r * 1.7 / m; ox += x * e; oy += y * e; j.style.left = ox + 'px'; j.style.top = oy + 'px'; } };
    t.addEventListener('pointerdown', e => { if (id !== null || W.title) return; Sound.init(); id = e.pointerId; try { t.setPointerCapture(id); } catch (_) { } ox = e.clientX; oy = e.clientY; j.style.left = ox + 'px'; j.style.top = oy + 'px'; n.style.transform = ''; j.classList.add('on'); });
    t.addEventListener('pointermove', e => { if (e.pointerId === id) set(e.clientX - ox, e.clientY - oy); });
    const up = e => { if (e.pointerId !== id) return; id = null; input.x = input.y = 0; j.classList.remove('on'); }; t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up);
    const K = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
    const upd = () => { if (id !== null) return; if (open) { input.x = input.y = 0; return; } input.x = (keys.r ? 1 : 0) - (keys.l ? 1 : 0); input.y = (keys.d ? 1 : 0) - (keys.u ? 1 : 0); };
    letGo = () => { id = null; input.x = input.y = 0; j.classList.remove('on'); }; again = upd; for (const [n, v] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) addEventListener(n, () => { press = v; }, true);
    addEventListener('keydown', e => {
      if (W.title) { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); const p = document.querySelector('#title .play'); if (p) p.click(); } return; }
      if (K[e.code]) { Sound.init(); keys[K[e.code]] = 1; upd(); e.preventDefault(); } if (e.code === 'Escape') close(); if ((e.code === 'KeyE' || e.code === 'KeyU') && !e.repeat && (!open || open === 'up') && !$('bup').classList.contains('hide')) openUp(); if (e.code === 'KeyQ' && !e.repeat && !open) $('btrash').click();
    }); addEventListener('keyup', e => { if (K[e.code]) { keys[K[e.code]] = 0; upd(); } });
    addEventListener('blur', () => { for (const k in keys) keys[k] = 0; id = null; input.x = input.y = 0; j.classList.remove('on'); }); for (const n of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(n, () => Sound.init(), true); // phones unlock audio on release, not on press
    document.addEventListener('contextmenu', e => e.preventDefault());
  }

  /* ---- sheets ---- */
  function show(n) { if (W.trip || W.title) return; if (open === n) return close(); if (open) $('s_' + open).classList.remove('on'); open = n; W.hold = n === 'set' ? 1 : 0; letGo(); render(); $('s_' + n).classList.add('on'); $('scrim').classList.add('on'); sfx('swoosh'); if (n === 'up') showBest(); }
  function close() { if (!open) return; $('s_' + open).classList.remove('on'); $('scrim').classList.remove('on'); open = null; W.hold = 0; sfx('click'); save(); }
  function render() { if (!open) return; ({ up: rUp, deal: rDeal, hat: rHat, daily: rDaily, chest: rChest, set: rSet, town: rTown, med: rMed, chap: rChap, off: () => { } })[open](); }

  /* ---- upgrades: who gets better, what exactly, by how much ---- */
  const TABS = { me: 'face_me', get gh() { return 'gh_' + COLCROP[0]; }, line: 'train', shop: 'shop', ship: 'truck' };
  const inTab = t => SECT[t].flatMap(g => g[1]).filter(upVisible);
  const best = () => S.q > 19 ? bottleneck() : null;
  const num = v => v < 100 ? '' + Math.round(v * 10) / 10 : fmt(Math.round(v));
  function worth(k, l) { const u = UPG[k]; return u.pct ? '+' + u.pct(l) + '%' : u.money ? ic('cash') + num(u.val(l) * townK()) : num(u.val(l)); }
  function cardIn(k, bn) {
    const u = UPG[k], l = lvl(k), mx = l >= u.max, n = upName(k), c = upCost(k); let why = n.why;
    if (k === 'ccap' && l < 8) why = `${tr('wagon')} ${(l < 3 ? 3 : 8) - l} ${tr('lvls')}`;
    const pips = u.max <= 20 ? Array.from({ length: u.max }, (_, i) => `<i class="${i < l ? 'on' : ''}${k === 'ccap' && (i === 2 || i === 7) ? ' big' : ''}"></i>`).join('') : `<u style="width:${l / u.max * 100}%"></u>`;
    return `<div class="tile">${ic(u.icon)}${u.bdg ? ic(u.bdg, 'bdg') : ''}</div><div class="inf"><div class="who"><b>${n.who}</b>${k === bn ? `<b class="star">${tr('best')}</b>` : ''}<small>${tr('lvl')} ${l}</small></div><div class="what">${n.what}</div><div class="why">${why}</div><div class="pips">${pips}</div></div>
      <div class="foot"><div class="gain">${mx ? `<em>${worth(k, l)}</em>` : `<span>${worth(k, l)}</span><i></i><em>${worth(k, l + 1)}</em>`}${n.unit ? `<small>${n.unit}</small>` : ''}</div>${mx ? `<div class="btn max">${tr('max')}</div>` : `<button class="btn ${canBuy(k) ? '' : 'no'}" style="--p:${clamp(S.cash / c * 100, 0, 100)}%">${ic('cash')}<span>${fmt(c)}</span></button>`}</div>`;
  }
  function rTabs(bn) {
    const s = $('s_up'), ts = Object.keys(TABS).filter(t => inTab(t).length); if (!ts.includes(tab)) tab = ts[0];
    s.querySelector('.tabs').innerHTML = ts.map(t => { const n = inTab(t).filter(canBuy).length; return `<button data-t="${t}" class="${t === tab ? 'on' : ''}">${ic(TABS[t])}<span>${tr('t_' + t)}<small>${tr('s_' + t)}</small></span>${bn && UPG[bn].tab === t ? `<b class="st">${ic('star')}</b>` : n ? `<b class="dot">${n}</b>` : ''}</button>`; }).join('');
    s.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; sfx('click'); rUp(); body('up').scrollTop = 0; }); s.dataset.c = tab;
  }
  function rUp() {
    const bn = best(); rTabs(bn); head('up', 'upg', tr('upsheet'), `<div class="coin" id="upcash">${ic('cash')}<span>${fmt(S.cash)}</span></div>`);
    let i = 0; const box = (t, l) => `<section><h3>${tr(t)}</h3>${l}</section>`, hat = HATS.find(h => h.id === S.hat);
    body('up').innerHTML = '<div class="groups">' + SECT[tab].map(([t, l]) => { l = l.filter(upVisible); return l.length ? box(t, l.map(k => `<div class="card ln ${k === bn ? 'best' : ''}" data-k="${k}" style="--i:${i++}">${cardIn(k, bn)}</div>`).join('')) : ''; }).join('')
      + (tab === 'me' && !$('bhat').classList.contains('hide') ? box('g_hat', `<div class="card ln" style="--i:2"><div class="tile">${ic('hat_' + S.hat)}</div><div class="inf"><div class="what">${perks(hat, ', ') || tr('hatno')}</div><div class="why">${tr('petshop')}</div></div><div class="foot"><button class="btn flat" id="tohat"><span>${tr('hatgo')}</span></button></div></div>`) : '') + '</div>';
    if ($('tohat')) $('tohat').onclick = () => show('hat');
  }
  /* money keeps coming in while the shop window is open */
  let upN = ''; function upLive() {
    body('up').querySelectorAll('.card[data-k]').forEach(q => { const t = q.querySelector('button'), k = q.dataset.k; if (t && lvl(k) < UPG[k].max) { t.classList.toggle('no', !canBuy(k)); t.style.setProperty('--p', clamp(S.cash / upCost(k) * 100, 0, 100) + '%'); } }); const c = $('upcash').lastElementChild, v = fmt(S.cash); if (c.textContent !== v) c.textContent = v;
    const n = tab + Object.keys(UPG).filter(canBuy).join(); if (n !== upN && !press) { upN = n; rTabs(best()); }
  }
  let gemN = -1; const gemLive = () => { if (gemN === S.gems || press) return; gemN = S.gems; const b = body('hat'), y = b.scrollTop; rHat(); b.scrollTop = y; };
  function showBest() { const c = body('up').querySelector('.card.best'), b = body('up'); b.scrollTop = 0; if (c && c.offsetTop + c.offsetHeight > b.clientHeight) b.scrollTop = c.offsetTop - 60; }
  /* one tap buys one level, holding the button keeps buying */
  function holdBuy() {
    const b = body('up'); let k = null, tm = 0, held = false; const stop = () => { clearTimeout(tm); k = null; };
    const buy = key => {
      const c = b.querySelector(`[data-k="${key}"]`); if (!c) return false; if (!buyUp(key)) { if (lvl(key) < UPG[key].max) { sfx('error'); shake(c); poor(); } return false; }
      const bn = best(); c.innerHTML = cardIn(key, bn); b.querySelectorAll('.card[data-k]').forEach(q => q.classList.toggle('best', q.dataset.k === bn)); c.classList.remove('up'); void c.offsetWidth; c.classList.add('up'); stars(c.querySelector('.tile')); vib(12);
      b.querySelectorAll('.card[data-k]').forEach(q => { if (q !== c) { const bt = q.querySelector('button'), kk = q.dataset.k; if (bt) { bt.classList.toggle('no', !canBuy(kk)); bt.style.setProperty('--p', clamp(S.cash / upCost(kk) * 100, 0, 100) + '%'); } } }); $('upcash').lastElementChild.textContent = fmt(S.cash); rTabs(bn); return true;
    };
    b.addEventListener('pointerdown', e => { const t = e.target.closest('.card[data-k] button'); if (!t) return; k = t.closest('.card').dataset.k; held = false; clearTimeout(tm); const go = () => { if (!k) return; held = true; if (buy(k)) tm = setTimeout(go, 130); }; tm = setTimeout(go, 420); });
    addEventListener('pointerup', stop); addEventListener('pointercancel', stop); b.addEventListener('scroll', stop);
    b.addEventListener('click', e => { const t = e.target.closest('.card[data-k] button'); if (!t) return; if (held) { held = false; return; } buy(t.closest('.card').dataset.k); });
  }
  function stars(el) { const r = el.getBoundingClientRect(), u = parseFloat(getComputedStyle(document.documentElement).fontSize); for (let i = 0; i < 9; i++) { const d = document.createElement('span'), a = i / 9 * TAU + rnd(-.2, .2), q = u * rnd(3, 5.4); d.className = 'ic flyer'; d.style.cssText = `background-image:url(${url.star});left:${r.left + r.width / 2 - u * .8}px;top:${r.top + r.height / 2 - u * .8}px`; $('ui').appendChild(d); d.animate([{ transform: 'scale(.3)' }, { transform: `translate(${Math.cos(a) * q}px,${Math.sin(a) * q}px) scale(1) rotate(${rnd(-90, 90)}deg)`, offset: .55 }, { transform: `translate(${Math.cos(a) * q * 1.15}px,${Math.sin(a) * q * 1.15 + u}px) scale(0) rotate(${rnd(-160, 160)}deg)` }], { duration: rnd(480, 700), easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => d.remove(); } }
  function shake(e) { e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); }

  const HEART = on => `<svg class="ht" viewBox="0 0 24 22"><path d="M12 20C5 15 2 11 2 7a5 5 0 0 1 10-1.500A5 5 0 0 1 22 7c0 4-3 8-10 13z" fill="${on ? '#ff4f6d' : '#e6dccb'}" stroke="#2a1c26" stroke-width="2.600" stroke-linejoin="round"/></svg>`;
  /* ---- a finished chapter: the present and what comes next ---- */
  const chIcon = c => c.icon === 'crop0' ? COLCROP[0] : c.icon === 'press0' ? 'press_' + COLCROP[0] : c.icon === 'shelf0' ? 'shelf_' + COLCROP[0] : /^gh\d/.test(c.icon) ? 'gh_' + COLCROP[+c.icon[2]] : c.icon;
  function rChap() {
    const i = W.chapN || 0, c = CHAPS[i], n = CHAPS[i + 1], hat = W.chapHat; head('chap', 'star', `${tr('chap')} ${i + 1} ${tr('chdone')}`);
    body('chap').innerHTML = `<div class="rays sml">${ic('chest')}</div><div class="gets"><div class="get">${ic('gem')}<b>+${c.r.g}</b></div>${hat ? `<div class="get">${ic('hat_' + hat)}<b>${tr('newhat')}</b></div>` : ''}</div>
      <div class="next">${ic(n ? chIcon(n) : 'cup')}<div><small>${tr('chnext')}</small><b>${n ? tr(n.id) : tr('all')}</b>${n ? `<p>${tr('e' + (i + 2))}</p>` : ''}</div></div><button class="btn large"><span>${tr('chgo')}</span></button>`;
    body('chap').querySelector('.btn').onclick = () => { close(); kick('gems'); };
  }
  /* ---- orders for the trucks ---- */
  function rDeal() {
    const free = W.trucks.some(t => t && t.st === 'idle'); head('deal', 'contract', tr('orders'));
    body('deal').innerHTML = `<div class="tip">${tr('pickord')}</div>` + '<div class="fr">' + [0, 1, 2].map(i => { const t = W.trucks[i]; return `<div class="tk ${t ? '' : 'off'}">${ic('truck')}<b class="out">${t ? t.st === 'load' ? t.got + '/' + t.job.n : t.st === 'idle' ? '' : '...' : ''}</b></div>`; }).join('') + '</div>' + [0, 1, 2].map(i => {
      const o = S.offers[i]; if (!o) return !S.st.deals && i ? '' : `<div class="offer empty">${ic('clock')}</div>`; const st = STORES[o.s], cr = COLCROP[o.c], h = hearts(o.s), rd = clamp(S.boxes[o.c] - needBoxes(o.c), 0, o.n);
      return `<div class="offer ${o.u ? 'rush' : ''}" style="--c:${st[0]}"><div class="sh"><i></i><b>${st[1]}</b><div class="hts">${[0, 1, 2, 3, 4].map(k => HEART(k < h)).join('')}</div></div>
        <div class="goods"><div>${ic('boxes')}${ic(cr, 'mini')}<span>×${o.n}</span></div><small>${o.u ? `<b class="urg">${ic('clock')}<i>${tr('urgent')} · </i>${fmtTime(o.u)} · x2</b>` : `${tr('ready')} ${rd}/${o.n}`}</small></div>
        <button class="btn ${free ? '' : 'no'}" data-i="${i}">${ic('cash')}<span>${fmt(offerPay(o) * (o.u ? 2 : 1))}</span></button></div>`;
    }).join('') + (S.st.shipped ? `<div class="tip low2">${HEART(1)}${tr('trusts')}</div>` : ''); body('deal').querySelectorAll('.offer button').forEach(b => b.onclick = () => { if (acceptOffer(+b.dataset.i)) { if (W.trucks.some(t => t && t.st === 'idle')) rDeal(); else setTimeout(close, 260); } else { sfx('error'); toast('truck', tr('busy')); } });
  }
  /* ---- chests for playing time: pick one of three, a golden one gives everything. Below them the way: where the player is, how long they played and what comes next ---- */
  let chP = null, chN = -1, chGot = -1, chRd = false; const WAY = 9;                                                          // chests on the slider: from the start to the 38th minute
  const PRIZE = { gem: v => ['gem', '+' + v], cash: v => ['cash', '+' + fmt(v)], up: v => [UPG[v].icon, tr('chup3')], boost: v => ['bee', 'x2 ' + fmtTime(v)], sale: v => ['price_' + COLCROP[0], '+50% ' + fmtTime(v)], vip: () => ['hat_crown', 'VIP x4'], hat: v => ['hat_' + v, tr('newhat')] };
  const SAY = { up: v => `${upName(v).who}: ${upName(v).what.toLowerCase()}`, boost: () => tr('boost'), sale: () => tr('chsale'), vip: () => tr('chvip'), hat: v => perks(HATS.find(h => h.id === v), ', ') };
  const inChest = p => { const [i, t] = PRIZE[p.k](p.v); return `${ic(i)}<b>${t}</b>`; }, chPic = n => ic(chestGold(n) ? 'chest_g' : 'chest'), chMin = n => chestAt(n) / 60;
  const openChests = () => { chGot = -1; show('chest'); }, chNext = () => chestAt(chestHit(S.chest.m)) - S.chest.m, clock = s => fmtTime(Math.ceil(s));
  function rChest() {
    const got = chGot >= 0, n = got ? chN : S.chest.n, gold = chestGold(n), rd = got || chestReady(), done = got && n >= S.chest.n ? n + 1 : S.chest.n, from = (WAY - 1) * Math.floor(Math.max(0, n - 1) / (WAY - 1)); chRd = rd; if (!got && rd && (chN !== n || !chP || chP.day !== S.chest.d)) { chN = n; chP = chestPrizes(); chP.day = S.chest.d; }
    const best = got && (gold ? chP[1] : chP[chGot]), say = best && SAY[best.k] && SAY[best.k](best.v), more = got && chestReady(); head('chest', gold ? 'chest_g' : 'chest', tr('chests'));
    const top = rd ? `<div class="tip mid big">${say ? `<b>${say}</b>` : got ? '&nbsp;' : tr(gold ? 'chall' : 'chpick')}</div><div class="ch3 ${gold ? 'au' : ''}">${[0, 1, 2].map(i => `<button class="cht ${got ? gold || i === chGot ? 'win' : 'lose' : ''}" style="--i:${i}">${got ? inChest(chP[i]) : chPic(n)}</button>`).join('')}</div>${got ? `<button class="btn large ${more ? 'more' : ''}">${more ? chPic(S.chest.n) : ''}<span>${tr(more ? 'chmore' : 'chtake')}</span></button>` : ''}`
      : `<div class="chw">${chPic(n)}<div><small>${tr('chnextin')}</small><b data-t="next"></b></div></div>${gold ? `<div class="chi"><small>${tr('chall2')}</small>${ic(PRIZE[chestStar(n).k](chestStar(n).v)[0], 'st')}<i>+</i>${ic('gem')}<b>${chestGems(n)}</b><i>+</i>${ic('upg')}</div>` : ''}`;
    const stop = k => { const q = from + k, au = chestGold(q), st = q < done ? 'got' : S.chest.m >= chestAt(q) ? 'now' : ''; return `<div class="ws ${st} ${au ? 'au' : ''}" style="left:${k / (WAY - 1) * 100}%">${au && st !== 'got' ? `<span class="wb">${ic(PRIZE[chestStar(q).k](chestStar(q).v)[0])}</span>` : ''}${chPic(q)}<b>${q ? chMin(q) + (k === WAY - 1 ? ' ' + tr('chmin') : '') : tr('chin')}</b></div>`; };
    body('chest').innerHTML = `<div class="cha">${top}</div><div class="way"><div class="wt"><div>${ic('clock')}<span><small>${tr('chplay')}</small><b data-t="play"></b></span></div><div>${ic('chest')}<span><small>${tr('chleft')}</small><b data-t="left"></b></span></div></div><div class="wl"><div class="wx">${[...Array(WAY).keys()].map(stop).join('')}<div class="wr"><i></i></div><span class="wf">${ic('hat_' + S.hat)}</span></div></div></div><div class="tip mid">${tr('chday')}</div>`;
    const b = body('chest'), bt = b.querySelector('.btn'); b.dataset.from = from; chLive(); if (bt) bt.onclick = () => { if (chestReady()) { chGot = -1; sfx('swoosh'); rChest(); } else close(); }; if (got || !rd) return;
    b.querySelectorAll('.cht').forEach((e, i) => e.onclick = () => { if (!openChest(chP, i)) return; chGot = i; sfx('gift'); vib([20, 40, 60]); confetti(player.x, player.z, 60); if (chestGold(chN)) sfx('fanfare'); rChest(); const l = body('chest').querySelectorAll('.cht'); l.forEach((q, k) => { if (!gold && k !== i) return; stars(q); if (chP[k].k === 'gem') flyGems(chP[k].v, q.getBoundingClientRect()); }); });
  }
  /* numbers and the slider move while the window is open; the chests are drawn again only when something is really new */
  function chLive() {
    if (chGot < 0 && chestReady() !== chRd) return rChest(); const b = body('chest'), m = S.chest.m, from = +b.dataset.from, set = (k, t) => { const e = b.querySelector(`[data-t="${k}"]`); if (e && e.textContent !== t) e.textContent = t; }; set('play', fmtTime(m)); set('left', clock(chNext())); set('next', clock(chestAt(S.chest.n) - m));
    let p = 1; for (let k = 0; k < WAY - 1; k++) { const x = chestAt(from + k), y = chestAt(from + k + 1); if (m < y) { p = (k + clamp((m - x) / (y - x), 0, 1)) / (WAY - 1); break; } } b.querySelector('.wr i').style.width = b.querySelector('.wf').style.left = p * 100 + '%';
  }
  /* coming into the game: the chests are the first thing to see */
  function hello() { if (chestReady() || W.away > 600) openChests(); else toast('chest', tr('chnextin') + ' ' + clock(chNext()), tr('chplay') + ': ' + fmtTime(S.chest.m)); }
  const perks = (h, sep) => h.p.map(([k, v]) => `+${v}${k === 'cap' ? '' : '%'} ${tr('perk_' + k)}`).join(sep);
  /* ---- friends and hats, paid in gems ---- */
  function rHat() {
    const dc = dogCost(), dm = S.dog >= DOGCOST.length, gem = n => n ? ic('gem') + `<span>${n}</span>` : `<span>${tr('free')}</span>`; head('hat', 'hatbox', tr('petshop'), `<div class="coin gem">${ic('gem')}<span>${fmt(S.gems)}</span></div>`);
    const top = `<h3>${tr('pets')}</h3><div class="cards"><div class="card pet" data-dog><div class="tile">${ic('dog')}</div><div class="inf"><div class="what">${tr('dogname')}${S.dog ? ` <small>${tr('lv')} ${S.dog}</small>` : ''}</div><div class="why">${tr('dogperk')}</div></div><div class="pips">${DOGCOST.map((_, i) => `<i class="${i < S.dog ? 'on' : ''}"></i>`).join('')}</div>${dm ? `<div class="btn max">${tr('max')}</div>` : `<button class="btn gem ${S.gems >= dc ? '' : 'no'}">${gem(dc)}</button>`}</div>
      <div class="card pet" data-bee><div class="tile">${ic('bee')}</div><div class="inf"><div class="what">${tr('beename')}</div><div class="why">${tr('boost')} · ${fmtTime(BEETIME)}</div></div><button class="btn gem ${S.gems >= BEECOST ? '' : 'no'}">${gem(BEECOST)}</button></div></div><h3>${tr('hats')}</h3><div class="tip">${tr('hatwear')}. ${tr('hatset')}: <b>+${hatSet()}%</b></div>`;
    body('hat').innerHTML = top + '<div class="hats">' + HATS.map(h => { const own = S.hats[h.id], on = S.hat === h.id, far = !own && h.town > S.town; return `<div class="hat ${on ? 'on' : ''}">${ic('hat_' + h.id)}<div class="perk">${perks(h, '<br>')}</div>${on ? `<div class="btn max">${tr('on')}</div>` : own ? `<button class="btn" data-h="${h.id}">${tr('wear')}</button>` : h.chest ? `<button class="btn flat" data-c>${ic('chest_g')}<span>${chestAt(h.chest) / 60} ${tr('chmin')}</span></button>` : far ? `<div class="btn no" title="${tr(townOf(h.town).id)}">${ic('town_' + townOf(h.town).id)}</div>` : `<button class="btn gem ${S.gems >= h.cost ? '' : 'no'}" data-h="${h.id}">${gem(h.cost)}</button>`}</div>`; }).join('') + '</div>';
    const b = body('hat'), db = b.querySelector('[data-dog] button'), again = () => { const y = b.scrollTop; rHat(); b.scrollTop = y; }, no = () => { sfx('error'); kick('gems', 'poor'); }; if (db) db.onclick = () => { if (buyDog()) { again(); stars(b.querySelector('[data-dog] .tile')); vib(25); } else no(); };
    b.querySelector('[data-bee] button').onclick = () => { if (buyBee()) { again(); stars(b.querySelector('[data-bee] .tile')); } else no(); };
    b.querySelectorAll('button[data-c]').forEach(q => q.onclick = openChests); b.querySelectorAll('button[data-h]').forEach(q => q.onclick = () => { const h = HATS.find(w => w.id === q.dataset.h); if (!S.hats[h.id]) { if (S.gems < h.cost) return no(); S.gems -= h.cost; S.hats[h.id] = 1; sfx('gift'); confetti(player.x, player.z, 40); } else sfx('hire'); S.hat = h.id; player.hop = 1; again(); save(); });
  }
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); };
  const giftCash = m => nice(Math.max(100, (S.rate || 1) * 60 * m));
  function rDaily() {
    const can = S.daily.last !== today(), i = S.daily.n % 7; head('daily', 'gift', tr('daily'));
    body('daily').innerHTML = `<div class="days">` + DAILY.map((d, k) => `<div class="day ${k < i ? 'got' : k === i && can ? 'now' : ''}"><small>${tr('day')} ${k + 1}</small>${ic(k === 6 ? 'chest' : d.g ? 'gem' : d.m ? 'cash' : 'bee')}<b>${d.g ? d.g : d.m ? fmt(giftCash(d.m)) : fmtTime(d.b)}</b></div>`).join('') + `</div><button class="btn large ${can ? '' : 'no'}">${tr('collectbtn')}</button>`;
    body('daily').querySelector('.btn').onclick = () => { if (S.daily.last === today()) return close(); const d = DAILY[i]; if (d.g) S.gems += d.g; if (d.m) addCash(giftCash(d.m)); if (d.b) W.boost = d.b; S.daily.n++; S.daily.last = today(); sfx('gift'); confetti(player.x, player.z, 60); close(); };
  }
  function rSet() {
    const b = body('set'), t = (k, l) => `<div class="row"><span>${tr(l)}</span><button class="tg ${S.set[k] ? 'on' : ''}" data-s="${k}" aria-label="${tr(l)}"></button></div>`; head('set', 'cog', tr('sets'));
    b.innerHTML = t('snd', 'sound') + t('mus', 'music') + (navigator.vibrate && navigator.maxTouchPoints ? t('vib', 'vibr') : '') + `<div class="row"><span>${tr('lang')}</span><button class="lg">${LANG === 'uk' ? 'ua' : LANG}</button></div><div class="gfx"><b>${tr('gfx')}</b><div class="seg">${[2, 1, 0].map(q => `<button data-q="${q}" class="${R.quality === q ? 'on' : ''}">${tr('gfx' + q)}</button>`).join('')}</div><small>${tr('gfxtip')}</small></div><button class="btn red" id="rst">${tr('reset')}</button><div class="ver">My Little Greenhouse · ${tr('ver')} ${VERSION}</div>`;
    b.querySelectorAll('.tg').forEach(q => q.onclick = () => { S.set[q.dataset.s] ^= 1; Sound.apply(); sfx('click'); rSet(); }); b.querySelector('.lg').onclick = () => { setLang(); rSet(); };
    b.querySelectorAll('.seg button').forEach(q => q.onclick = () => { const k = +q.dataset.q; sfx('click'); if (k === R.quality) return; S.set.gfx = k; b.querySelectorAll('.seg button').forEach(e => e.classList.toggle('on', e === q)); setTimeout(() => { R.setQuality(k); buildModels(); if (!window.__noSave) save(); }, 40); });
    $('rst').onclick = () => { b.innerHTML = `<div class="ask">${tr('sure')}</div><div class="two"><button class="btn flat" id="rn">${tr('no')}</button><button class="btn red" id="ry">${tr('yes')}</button></div>`; $('rn').onclick = rSet; $('ry').onclick = () => { window.__noSave = true; try { localStorage.removeItem(SAVE_KEY); } catch (e) { } location.reload(); }; };
  }
  function setLang() { LANG = S.set.lang = LANGS[(LANGS.indexOf(LANG) + 1) % LANGS.length]; sfx('click'); labels(); plotNames(); questCard(false); }
  function rTown() {
    const t = townOf(S.town + 1), hats = Object.keys(S.hats).length; head('town', 'van', tr(t.id));
    body('town').innerHTML = `<div class="view" style="--g:${t.pal.grass}">${ic('town_' + t.id)}<div class="crops">${t.crops.map(c => ic(c)).join('')}</div></div>
      <div class="gainbig"><s>x${townK()}</s>→<em>x${townK(S.town + 1)}</em>${ic('cash')}<small>${tr('tx')}</small></div>
      <div class="keep"><span>${tr('tkeep')}</span>${S.dog ? ic('dog') : ''}${ic('hat_' + S.hat)}<b>${hats > 1 ? '×' + hats : ''}</b>${ic('gem')}<b>${fmt(S.gems)}</b></div><div class="leave">${tr('tleave')}</div>
      <button class="btn large">${ic('van')}<span>${tr('tgo')}</span></button>`;
    body('town').querySelector('.btn').onclick = () => { close(); if (startTrip()) $('ui').classList.add('away'); };
  }
  /* medals: lifetime goals over all towns */
  function rMed() {
    const n = MEDALS.reduce((a, m) => a + medalTier(m), 0), b = body('med'), rows = MEDALS.filter(m => m.k !== 'towns' || has('town') || S.town).sort((a, b) => medalReady(b) - medalReady(a)); head('med', 'cup', tr('medals'), `<div class="coin">${ic('medal2')}<span>${n}/${MEDALS.length * MEDALGEMS.length}</span></div>`);
    b.innerHTML = '<div class="meds">' + rows.map(m => {
      const t = medalTier(m), mx = t >= m.t.length, v = lifeOf(m.k), need = m.t[Math.min(t, m.t.length - 1)], ok = medalReady(m);
      return `<div class="med ${ok ? 'ok' : ''}"><div class="mi">${ic(t ? 'medal' + (t - 1) : 'lock')}${ic(cropIcon(m.icon))}</div><div class="mb"><div class="nm">${tr('m_' + m.k)}</div><div class="barr"><i style="width:${mx ? 100 : clamp(v / need * 100, 0, 100)}%"></i><b>${mx ? fmt(v) : fmt(Math.min(v, need)) + '/' + fmt(need)}</b></div><div class="st">${m.t.map((_, i) => `<i style="${i < t ? 'background:' + MEDALC[i] : ''}"></i>`).join('')}</div></div>${mx ? `<div class="btn max">${tr('max')}</div>` : ok ? `<button class="btn gem" data-m="${m.k}">${ic('gem')}<span>+${MEDALGEMS[t]}</span></button>` : `<div class="btn no">${ic('gem')}<span>${MEDALGEMS[t]}</span></div>`}</div>`;
    }).join('') + '</div>';
    b.querySelectorAll('button[data-m]').forEach(q => q.onclick = () => { const r = q.getBoundingClientRect(), g = claimMedal(q.dataset.m); if (!g) return; vib(25); flyGems(g, r); const y = b.scrollTop; rMed(); b.scrollTop = y; });
  }
  /* the screen closes over the van and opens in the next town */
  function trip() {
    const t = townOf(S.town + 1), e = $('trip'); e.style.setProperty('--g', t.pal.grass); e.innerHTML = `<div class="road"><i></i></div>${ic('van', 'v')}<div class="name out">${tr(t.id)}</div>${ic('town_' + t.id, 'pic')}`; e.className = 'in'; sfx('swoosh');
    setTimeout(() => { travel(); shownCash = 0; }, 900); setTimeout(() => { e.className = 'out'; $('ui').classList.remove('away'); sfx('fanfare'); confetti(player.x, player.z, 80); toast('town_' + t.id, tr(t.id), tr('tx') + ' x' + townK()); }, 2900); setTimeout(() => { e.className = ''; e.innerHTML = ''; }, 3500);
  }
  function offline(v) { head('off', 'chest', tr('offline')); body('off').innerHTML = `<div class="rays">${ic('chest')}</div><div class="sum">${ic('cash')}+${fmt(v)}</div><button class="btn large">${tr('collectbtn')}</button>`; show('off'); body('off').querySelector('.btn').onclick = () => { addCash(v); sfx('kaching'); confetti(player.x, player.z, 50); close(); }; }

  /* ---- title screen over the living greenhouse ---- */
  function title(fresh, go) {
    const e = document.createElement('div'); e.id = 'title'; const row = (w, c) => [...w].map((ch, i) => `<span style="--i:${i}">${ch === 'o' ? ic('tomato') : ch === ' ' ? '&nbsp;' : ch}</span>`).join(''), line = (w, c) => `<div class="${c}"><div class="bk">${row(w)}</div><div class="fr2">${row(w)}</div></div>`;
    e.innerHTML = `<div class="logo2">${line('My Little', 'l1')}${line('Greenhouse', 'l2')}</div><div class="low"><button class="play">${fresh ? tr('play') : tr('cont')}</button><div class="opts"><button data-o="snd"></button><button data-o="lang"></button></div></div><div class="tver">${VERSION}</div><div id="iris"></div>`;
    $('ui').classList.add('away'); document.body.appendChild(e); const opt = () => { e.querySelector('[data-o=snd]').textContent = tr('sound') + ': ' + (S.set.snd || S.set.mus ? '♪' : '—'); e.querySelector('[data-o=lang]').textContent = LANGNAME[LANG]; e.querySelector('.play').textContent = fresh ? tr('play') : tr('cont'); }; opt();
    e.querySelector('[data-o=lang]').onclick = () => { setLang(); opt(); }; e.querySelector('[data-o=snd]').onclick = () => { S.set.snd = S.set.mus = S.set.snd || S.set.mus ? 0 : 1; Sound.apply(); sfx('click'); opt(); };
    e.querySelector('.play').onclick = () => { if (e.classList.contains('go')) return; e.classList.add('go'); Sound.init(); sfx('start'); const end = () => { $('ui').classList.remove('away'); questCard(false); shownCash = S.cash; }; if (fresh) { e.classList.add('iris'); setTimeout(() => { go(); end(); e.classList.add('open'); }, 620); setTimeout(() => e.remove(), 1350); } else { go(); end(); setTimeout(() => e.remove(), 600); } };
  }

  /* ---- quest card ---- */
  const cropIcon = (n, e) => n === 'giant' || n === 'gold' ? n + '_' + ((e || hereCol() || W.cols[0] || {}).crop || COLCROP[0]) : n;      // the picture shows what really grows here
  const QI = { load: 'hbin', stock: 'ccrate', serve: 'cashier', collect: 'cash', deal: 'contract', pack: 'boxes', ship: 'truck', rush: 'clock', get gold() { return cropIcon('gold', W.gold && W.gold.col); }, bee: 'bee', dog: 'dog', cafe: 'cafe', rac: 'rac', get giant() { return cropIcon('giant', W.giant && W.giant.col); }, star: 'guest', mole: 'mole', get pick() { return COLCROP[0]; }, get cook() { return 'press_' + COLCROP[0]; }, get sellj() { return 'jar_' + COLCROP[0]; }, sellany: 'basket' };
  const qIcon = q => q[0] === 'buy' ? BY[goalId(q)].icon : q[0] === 'up' ? UPG[q[1]].icon : q[0] === 'sell' ? COLCROP[q[1]] : QI[q[0]];
  const qText = q => { if (q[0] === 'up') { const n = upName(q[1]); return `${n.who}: ${n.what.toLowerCase()}`; } return q[0] === 'buy' ? tr('b_' + BY[goalId(q)].kind) : q[0] === 'sell' ? tr('sell') + ': ' + tr(COLCROP[q[1]]).toLowerCase() : tr(q[0]); };
  function questCard(anim) { const q = curQuest(), e = $('quest'); e.querySelector('.qi .ic').style.backgroundImage = `url(${url[qIcon(q)]})`; const ch = chapOf(S.q), C = CHAPS[ch]; e.querySelector('.ql').textContent = C ? `${tr('chap')} ${ch + 1}: ${tr(C.id)}` : `${tr('task')} ${S.q + S.qe + 1}`; e.querySelector('.qp').innerHTML = C ? C.q.map((_, i) => `<i class="${CHAP0[ch] + i < S.q ? 'on' : CHAP0[ch] + i === S.q ? 'now' : ''}"></i>`).join('') : ''; e.querySelector('.qt').textContent = qText(q); e.querySelector('.qr').innerHTML = q[3] ? ic('gem') + `<b>+${q[3]}</b>` : ''; e.classList.remove('done', 'in'); if (anim) { void e.offsetWidth; e.classList.add('in'); } questBar(); }
  function questBar() { const [a, b] = questNow(), e = $('quest'), q = curQuest(); if (q[0] === 'gold' || q[0] === 'giant') { const n = qIcon(q); if (e.dataset.n !== n) { e.dataset.n = n; e.querySelector('.qi .ic').style.backgroundImage = `url(${url[n]})`; } } else e.dataset.n = ''; e.querySelector('.barr i').style.width = clamp(a / b * 100, 0, 100) + '%'; e.querySelector('.barr b').textContent = fmt(a) + ' / ' + fmt(b); }
  /* the price fell: a red card under the task says of what, by how much, why and for how long; it turns green when the price is back */
  const crossOne = () => W.cust.filter(grump).sort((a, b) => dist2(a.x, a.z, player.x, player.z) - dist2(b.x, b.z, player.x, player.z))[0]; let lowN = '';
  /* the picture and the number say what fell; the line above the clock first names the price, then the reason */
  function lowCard() {
    const l = W.low, e = $('low'), n = l ? l.crop + l.cut + l.ok + l.why + LANG : '';
    if (n !== lowN) {
      lowN = n; $('ui').classList.toggle('sale', !!l); e.classList.toggle('on', !!l); e.classList.toggle('ok', !!l && !!l.ok);
      if (l) e.innerHTML = `<span class="lt">${ic(l.crop)}${l.ok ? ic('smile', 'fc') : DOWN + `<b>-${l.cut}%</b>`}</span><span class="lb"><b>${tr('pr_' + l.crop)}</b><small>${tr(l.ok ? 'lowok' : l.why === 'q' ? 'lowq' : 'lowe')}</small>${l.ok ? '' : `<span class="lr">${ic('mad')}<span class="barr"><i></i><b></b></span></span>`}</span>`;
    }
    if (l) e.classList.toggle('told', !!l.ok || LOWTIME - l.t > 4); if (l && !l.ok) { e.querySelector('.barr i').style.width = clamp(l.t / LOWTIME * 100, 0, 100) + '%'; e.querySelector('.barr b').textContent = fmtTime(Math.ceil(l.t)); }
  }
  function questClick() { const q = curQuest(), h = hintTarget(); sfx('click'); if (q[0] === 'up' && upVisible(q[1])) { tab = UPG[q[1]].tab; show('up'); } else if (q[0] === 'dog') show('hat'); else if (q[0] === 'deal' || (h && h.ui === 'deal')) show('deal'); else if (q[0] === 'buy') { const p = padFor(q[1]); if (p) { const o = p.b.pos(); focusOn(o.x, o.z, 1.2); } } else if (h && !h.ui) focusOn(h.x, h.z, 1); }
  function flyGems(n, from) { const a = from || $('quest').querySelector('.qr').getBoundingClientRect(), b = $('gems').getBoundingClientRect(); for (let i = 0; i < Math.min(8, n); i++) { const d = document.createElement('span'); d.className = 'ic flyer'; d.style.cssText = `background-image:url(${url.gem});left:${a.left}px;top:${a.top}px`; $('ui').appendChild(d); d.animate([{ transform: 'translate(0,0) scale(.4)' }, { transform: `translate(${rnd(-30, 50)}px,${rnd(-10, 50)}px) scale(1.2)`, offset: .4 }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(.8)` }], { duration: 620 + i * 60, easing: 'ease-in-out' }).onfinish = () => { d.remove(); if (i === 0) kick('gems'); }; } }
  function kick(id, c = 'bump') { const e = $(id); e.classList.remove('bump', 'poor'); void e.offsetWidth; e.classList.add(c); }
  const poor = () => { kick('cash', 'poor'); if (open === 'up') kick('upcash', 'poor'); };
  /* the first few times an event says what it is, later its marker is enough */
  const once = (k, n = 3) => (S.seen[k] = (S.seen[k] || 0) + 1) <= n;
  function toast(icon, txt, sub) { const t = $('toast'); t.innerHTML = ic(icon) + `<div><b>${txt}</b>${sub ? `<small>${sub}</small>` : ''}</div>`; t.classList.add('on'); toastT = sub ? 3.6 : 2.4; toastY(); }
  /* on a phone the message stands under everything that is in the top left corner */
  const toastY = () => { $('toast').style.top = innerWidth < 900 && innerHeight > 559 ? $('top').getBoundingClientRect().bottom + 12 + 'px' : ''; };
  const vib = n => { if (S.set.vib && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) try { navigator.vibrate(n); } catch (e) { } };

  uiEvent = (n, a) => {
    if (n === 'cash') { if (!W.kc || W.kc < W.t) { W.kc = W.t + .12; kick('cash'); } } else if (n === 'poor') poor(); else if (n === 'questdone') { $('quest').classList.add('done'); if (a[3]) flyGems(a[3]); vib(25); } else if (n === 'quest') questCard(true);
    else if (n === 'build') { vib([20, 40, 30]); const w = tr('w_' + a.kind); if (w !== 'w_' + a.kind && once(a.kind, 1)) toast(a.icon, tr('p_' + a.kind), w); if (curQuest()[0] === 'buy') questCard(false); } else if (n === 'boost') { if (once('bee')) toast('bee', tr('boost')); } else if (n === 'rac') { if (once('rac')) toast('rac', tr('racup')); vib([30, 60, 30]); } else if (n === 'giant') { if (once('gi_' + a, 2)) toast('giant_' + a, tr('gi_' + a), tr('giant2')); } else if (n === 'bus') { if (once('bus', 2)) toast('bus', tr('busup'), tr('busup2')); }
    else if (n === 'gold') { if (once('go_' + a, 2)) toast('gold_' + a, tr('go_' + a), tr('goldup2')); } else if (n === 'mad') { if (once('mad', 2)) { toast('mad', tr('mad'), tr(a === 'q' ? 'mad3' : 'mad2')); toastT = 5; } } else if (n === 'low') vib([40, 40, 40]); else if (n === 'star') { toast('guest', tr('starup'), tr('starup2')); vib([30, 60, 30]); } else if (n === 'starok') toast('guest', tr('starok'), tr('starok2')); else if (n === 'starno') toast('guest', tr('starno'), tr('starno2')); else if (n === 'mole') { toast('mole', tr('moleup'), once('mole') ? tr('moleup2') : ''); vib([30, 60, 30]); } else if (n === 'moleok') toast('mole', tr('moleok')); else if (n === 'busok') toast('bus', tr('busok')); else if (n === 'chest') { vib([20, 40, 20]); if (open !== 'chest') toast(chestGold(a) ? 'chest_g' : 'chest', tr('chup'), once('chest') ? tr('chup2') : ''); } else if (n === 'vipbus') toast('hat_crown', tr('vipup'), tr('vipup2')); else if (n === 'guest') toast('truck', tr('guest'), tr('guest2')); else if (n === 'late') toast('clock', tr('late')); else if (n === 'intime') { toast('clock', tr('intime')); vib([20, 40, 60]); } else if (n === 'heart') toast('heart', tr('heart'), STORES[a][1] + ' ' + tr('heart2')); else if (n === 'caught') vib([20, 30, 60]); else if (n === 'town') { if (!open) show('town'); } else if (n === 'trip') trip(); else if (n === 'offers' && open === 'deal') rDeal();
  };

  /* ---- each frame ---- */
  /* small round markers on the edge of the screen for things that happen out of sight; they step aside for cards and buttons */
  let walls = []; const aside = (x, y) => { for (const [i, r] of walls.entries()) if (x > r.left - 36 && x < r.right + 36 && y > r.top - 36 && y < r.bottom + 36) { if (i) x = r.left - 38; else y = r.bottom + 38; } return [x, y]; };
  function edges() {
    const L = []; if (!open && !W.trip && !W.focus && !W.title) { const r = racLoose(), g = W.giant; if (r) L.push(['rac', r.x, r.z, '#ff8a7a']); if (W.star && W.star.state !== 'out') L.push(['guest', W.star.x, W.star.z, '#ff8fc4']); if (W.moles) { const q = W.moles.l.find(q => q.st === 'up'); if (q) L.push(['mole', q.x, q.z, '#ffb35c']); } if (g) L.push(['giant_' + g.col.crop, g.r.x, g.r.z, '#ffd44d']); if (W.gold) L.push(['gold_' + W.gold.col.crop, W.gold.f.x, W.gold.f.z, '#ffe14a']); if (W.guest && W.guest.st === 'idle') L.push(['truck', W.guest.x, W.guest.z, '#8fd6ff']); const m = W.low && !W.low.ok && crossOne(); if (m) L.unshift(['mad', m.x, m.z, '#ff6250']); }
    const w = innerWidth, h = innerHeight; document.querySelectorAll('.edge').forEach((e, i) => {
      const q = L[i]; let on = false; if (q) { const dx = q[1] - R.cam.x, dz = q[2] - R.cam.z, x = dx * R.cam.rx - dz * R.cam.rz, y = dx * R.cam.rz + dz * R.cam.rx; if (!R.visible(q[1], q[2], -2.2)) { on = true; const px = x, py = y * .8, m = Math.min((w / 2 - 44) / Math.max(Math.abs(px), .01), (h / 2 - 150) / Math.max(Math.abs(py), .01)); const [ex, ey] = aside(w / 2 + px * m, h / 2 + py * m); e.style.transform = `translate(${ex - 29}px,${ey - 29}px)`; e.firstElementChild.style.transform = `rotate(${Math.atan2(py, px)}rad)`; e.style.setProperty('--c', q[3]); if (e.dataset.i !== q[0]) { e.dataset.i = q[0]; e.lastElementChild.style.backgroundImage = `url(${url[q[0]]})`; } } } e.classList.toggle('hide', !on);
    });
  }
  let acc = 0;
  function update(dt) {
    edges(); if (W.title) return; if (was && !open) again(); was = open; if (W.hello > 0 && !open && !W.focus && !W.trip && (W.hello -= dt) <= 0) { W.hello = 0; hello(); } if (W.chap !== undefined && !open && !W.focus && !W.trip) { W.chapN = W.chap; W.chap = undefined; show('chap'); sfx('gift'); confetti(player.x, player.z, 70); vib([20, 50, 20, 50, 60]); }
    shownCash = Math.abs(S.cash - shownCash) < 1 ? S.cash : damp(shownCash, S.cash, 14, dt); const c = fmt(shownCash), ce = $('cash').lastElementChild; if (ce.textContent !== c) ce.textContent = c; const g = fmt(S.gems), ge = $('gems').lastElementChild; if (ge.textContent !== g) ge.textContent = g;
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); } acc += dt; if (acc < .15) return; acc = 0; if (open === 'chest') chLive(); else if (open === 'up') upLive(); else if (open === 'hat') gemLive(); questBar(); lowCard(); if (toastT > 0) toastY(); walls = ['top', 'right', 'br'].map(k => $(k).getBoundingClientRect());
    if (W.moved) { const h = $('hand'); if (h && h.style.opacity !== '0') { h.style.opacity = '0'; } }
    const early = S.q > 6, n = Object.keys(UPG).filter(canBuy).length, tg = (id, on) => $(id).classList.toggle('hide', !on), dot = (id, t) => { const d = $(id).querySelector('.dot'); d.classList.toggle('hide', !t); d.textContent = t; }; tg('bup', early); dot('bup', n);
    const fr = W.trucks.filter(t => t && t.st === 'idle').length, of = S.offers.filter(Boolean).length, md = MEDALS.filter(medalReady).length; tg('bdeal', has('sort')); dot('bdeal', has('lm') ? 0 : Math.min(fr, of)); tg('bhat', S.q >= CHAP0[2] || S.dog || S.town); dot('bhat', curQuest()[0] === 'dog' || HATS.some(h => !h.chest && !S.hats[h.id] && S.gems >= h.cost && !(h.town > S.town)) ? '!' : 0);
    $('btrash').classList.toggle('off', !player.stack.length || !!W.trip); { const n = S.chest.n, rd = chestReady(), e = $('bchest'), t = rd ? tr('chopen') : clock(chestAt(n) - S.chest.m), l = e.querySelector('em'), g = chestGold(n) ? 'chest_g' : 'chest', w = chestHit(S.chest.m) - n, p = rd ? 100 : clamp(100 - (chestAt(n) - S.chest.m) / (chestAt(n) - chestAt(n - 1)) * 100, 0, 100); tg('bchest', true); dot('bchest', rd ? w > 1 ? w : '!' : 0); e.classList.toggle('now', rd); e.style.setProperty('--p', p.toFixed(1) + '%'); if (l.textContent !== t) l.textContent = t; if (e.dataset.c !== g) { e.dataset.c = g; e.firstElementChild.style.backgroundImage = `url(${url[g]})`; } } tg('bgift', (S.q >= CHAP0[3] || S.town) && S.daily.last !== today()); dot('bgift', '!'); tg('btown', has('town') && !W.trip); dot('btown', '!'); tg('bmed', S.q >= CHAP0[4] || S.town > 0); dot('bmed', md); tg('bset', S.q > 1); tg('gems', S.gems > 0); tg('boost', W.boost > 0); $('boost').lastElementChild.textContent = fmtTime(W.boost); tg('hype', W.hype > 0); $('hype').lastElementChild.textContent = fmtTime(W.hype || 0);
    const p = $('point'); let t = null; if (hint && hint.ui === 'up') t = open === 'up' ? (tab !== UPG[hint.key].tab ? $('s_up').querySelector(`[data-t="${UPG[hint.key].tab}"]`) : $('s_up').querySelector(`[data-k="${hint.key}"] .btn`)) : open ? null : $('bup'); else if (hint && hint.ui === 'deal') t = open === 'deal' ? $('s_deal').querySelector(curQuest()[0] === 'rush' && $('s_deal').querySelector('.offer.rush') ? '.offer.rush button' : '.offer button') : open ? null : $('bdeal'); else if (hint && hint.ui === 'hat') t = open === 'hat' ? $('s_hat').querySelector('[data-dog] button') : open ? null : $('bhat');
    if (!t && !open && S.st.chest < 3 && S.q > 4 && chestReady()) t = $('bchest');      // the first chests: a finger shows where they are
    if (open) hint = hintTarget(); if (t && S.q < 45) { const r = t.getBoundingClientRect(), dn = t.classList.contains('rb') && t.id !== 'bchest'; p.style.left = r.left + r.width / 2 - (dn ? 46 : 20) + 'px'; p.style.top = (dn ? r.top - 70 : r.top + r.height / 2 - 2) + 'px'; p.classList.toggle('dn', dn); p.classList.remove('hide'); } else p.classList.add('hide');
    if (openCols().some(tired) && W.t - slowSaid > 45) { slowSaid = W.t; toast('foreman', tr('slow')); }
  }
  return { init, update, show, close, toast, offline, title, get open() { return open; } };
})();
