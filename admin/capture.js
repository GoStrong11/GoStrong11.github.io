// Запускает игру в окошке и снимает с неё обложку и короткое живое превью в высоком качестве.
import { mp4 } from './mp4.js';

export const W = 1920, H = 1200;
// Окно игры, во сколько раз чётче её рисовать, размер картинки и размер видео
const WIDE = { win: [1280, 800], dpr: 1.5, pic: [W, H], clip: [1280, 800] };
const TALL = { win: [480, 960], dpr: 2.25, pic: [1080, 2160], clip: [720, 1440] };
const SEAM = .4; // секунды, за которые конец видео перетекает в начало

const FPS = 60;
/** Вставка в страницу игры. Кадр WebGL остаётся доступен для снимка, картинка рисуется чётче,
 *  а на время записи часы игры идут по кадрам видео: film.step(мс) показывает следующий кадр. Поэтому видео ровное даже на слабом компьютере. */
function inside(dpr) {
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, o) { return get.call(this, type, /webgl/.test(type) ? { ...o, preserveDrawingBuffer: true } : o); };
  Object.defineProperty(window, 'devicePixelRatio', { get: () => dpr, configurable: true });
  const raf = requestAnimationFrame.bind(window), clock = performance.now.bind(performance);
  let queue = new Map(), id = 0, asked = false, film = null, lost = 0;
  const flush = now => { const q = queue; queue = new Map(); for (const f of q.values()) f(now); };
  const ask = () => { if (!asked && film === null && queue.size) { asked = true; raf(ts => { asked = false; if (film === null) flush(ts - lost); }); } };
  window.requestAnimationFrame = f => { queue.set(++id, f); ask(); return id; };
  window.cancelAnimationFrame = i => { queue.delete(i); };
  performance.now = () => film === null ? clock() - lost : film;
  window.film = {
    start() { film = clock() - lost; },
    step(ms) { film += ms; flush(film); },
    stop() { lost = clock() - film; film = null; ask(); },
  };
}
const inject = dpr => `<script>(${inside})(${dpr})<\/script>`;

export class Preview {
  constructor(box) { this.box = box; this.zoom = 1; this.y = .5; this.tiny = Object.assign(document.createElement('canvas'), { width: 16, height: 10 }); }

  /** html — текст страницы игры, base — адрес её папки (для игр из нескольких файлов). */
  run(html, base, orient) {
    this.stop();
    this.tall = orient === 'portrait'; this.size = this.tall ? TALL : WIDE;
    const add = (base ? `<base href="${base}">` : '') + inject(this.size.dpr);
    const page = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, m => m + add) : add + html;
    this.src = URL.createObjectURL(new Blob([page], { type: 'text/html' }));
    const [w, h] = this.size.win;
    const f = this.frame = document.createElement('iframe');
    f.allow = 'autoplay; gamepad'; f.title = 'Игра'; f.src = this.src;
    Object.assign(f.style, { width: w + 'px', height: h + 'px', border: 0, transformOrigin: '0 0', position: 'absolute', left: 0, top: 0 });
    this.box.style.aspectRatio = `${w} / ${h}`; this.box.classList.toggle('tall', this.tall);
    this.box.replaceChildren(f);
    this.ro = new ResizeObserver(() => { f.style.transform = `scale(${this.box.clientWidth / w})`; });
    this.ro.observe(this.box);
    this.zoom = this.tall ? .8 : 1; this.y = this.tall ? .25 : .5;
  }

  stop() { this.ro?.disconnect(); this.frame?.remove(); this.frame = null; if (this.src) URL.revokeObjectURL(this.src); this.src = null; }

  layers() {
    const d = this.frame?.contentDocument;
    if (!d) return [];
    return [...d.querySelectorAll('canvas')].map(c => ({ c, r: c.getBoundingClientRect() }))
      .filter(({ c, r }) => r.width > 80 && r.height > 80 && c.width && c.height && this.frame.contentWindow.getComputedStyle(c).visibility !== 'hidden');
  }

  /** Рисует текущий кадр игры в ctx. false — на странице нет canvas. full — кадр целиком, без настроек обрезки. */
  draw(ctx, w, h, full) {
    const ls = this.layers();
    if (!ls.length) return false;
    const R = ls.reduce((a, b) => b.r.width * b.r.height > a.r.width * a.r.height ? b : a).r;
    const s = Math.max(w / R.width, h / R.height) * (full ? 1 : this.zoom), x = (w - R.width * s) / 2, y = (h - R.height * s) * (full ? .5 : this.y);
    ctx.imageSmoothingQuality = 'high';
    if (R.width * s < w - 1 || R.height * s < h - 1) { // по бокам — размытое продолжение кадра
      const t = this.tiny.getContext('2d'), k = Math.max(16 / R.width, 10 / R.height);
      for (const { c, r } of ls) t.drawImage(c, (16 - R.width * k) / 2 + (r.x - R.x) * k, (10 - R.height * k) / 2 + (r.y - R.y) * k, r.width * k, r.height * k);
      ctx.drawImage(this.tiny, 0, 0, w, h);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, w, h);
    }
    for (const { c, r } of ls) ctx.drawImage(c, x + (r.x - R.x) * s, y + (r.y - R.y) * s, r.width * s, r.height * s);
    return true;
  }

  async shot() {
    // Обложка вертикальной игры нужна только для карточек в мессенджерах, на сайте стоит афиша во весь экран телефона
    const c = canvas(...(this.tall ? [1280, 800] : this.size.pic));
    if (!this.draw(c.getContext('2d'), c.width, c.height)) throw new Error('Эту игру снять не получается. Загрузи картинку кнопкой рядом.');
    const p = this.tall && canvas(...this.size.pic);
    if (p) this.draw(p.getContext('2d'), p.width, p.height, true);
    return { cover: await blob(c, 'image/jpeg', .92), phone: p ? await blob(p, 'image/webp', .92) : null, color: mainColor(c), focus: this.y };
  }

  /** Пишет живое превью: для вертикальной игры под телефон, для остальных обычное. onTick(доля) вызывается перед каждым кадром. */
  async record(sec, onTick) {
    const [w, h] = this.size.clip, ctx = canvas(w, h).getContext('2d', { alpha: false });
    const out = await encoder(w, h) || recorder(ctx.canvas), film = this.frame.contentWindow.film;
    if (!out || !film) return {};
    const head = [], seam = Math.round(SEAM * FPS), total = Math.round(sec * FPS) + seam, t0 = performance.now(); // head — первые кадры: ими закончится видео, чтобы повтор был незаметным
    film.start();
    try {
      for (let i = 0; i < total && this.frame; i++) {
        onTick(i / total);
        film.step(1000 / FPS); this.draw(ctx, w, h, this.tall);
        if (i < seam) { const c = canvas(w, h); c.getContext('2d', { alpha: false }).drawImage(ctx.canvas, 0, 0); head.push(c); }
        else {
          const tail = i - (total - seam);
          if (tail >= 0) { ctx.globalAlpha = (tail + 1) / seam; ctx.drawImage(head[tail], 0, 0); ctx.globalAlpha = 1; }
          await out.add(ctx.canvas, (i - seam) * 1000 / FPS);
        }
        // быстрее настоящего времени не бежим, иначе играть будет неудобно
        await new Promise(r => setTimeout(r, Math.max(0, t0 + (i + 1) * 1000 / FPS - performance.now())));
      }
    } finally { film.stop(); }
    const clip = await out.end();
    return this.tall ? { video: null, phoneVideo: clip } : { video: clip, phoneVideo: null };
  }
}

/** Прямая работа с видеокодером: ровное высокое качество без пропуска кадров. null — браузер так не умеет. */
async function encoder(width, height) {
  if (!window.VideoEncoder) return null;
  const base = { codec: 'avc1.640033', width, height, framerate: FPS, latencyMode: 'quality', avc: { format: 'avc' } };
  const tries = [{ ...base, bitrateMode: 'quantizer', hardwareAcceleration: 'prefer-hardware' }, { ...base, bitrate: 1e7, bitrateMode: 'variable' }, { ...base, codec: 'avc1.42e033', bitrate: 1.2e7 }];
  let cfg;
  for (const c of tries) if ((await VideoEncoder.isConfigSupported(c).catch(() => ({}))).supported) { cfg = c; break; }
  if (!cfg) return null;
  const frames = []; let avcC, broken, n = 0, bytes = 0;
  // Чем меньше число, тем чётче. Начинаем с высокого качества и сбавляем, только если видео выходит тяжелее 4 МБ
  const quantizer = () => Math.round(Math.min(37, Math.max(26, 21 + 9 * bytes / (3e5 + frames.length * 12000))));
  const enc = new VideoEncoder({
    output(chunk, meta) {
      if (meta?.decoderConfig?.description) avcC = new Uint8Array(meta.decoderConfig.description.slice(0));
      const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data); bytes += data.length;
      frames.push({ data, key: chunk.type === 'key', at: chunk.timestamp / 1000 });
    },
    error(e) { broken = e; },
  });
  enc.configure(cfg);
  return {
    async add(src, ms) {
      while (!broken && enc.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 4));
      if (broken) return;
      const f = new VideoFrame(src, { timestamp: Math.round(ms * 1000), duration: Math.round(1e6 / FPS) });
      enc.encode(f, { keyFrame: n++ === 0, avc: cfg.bitrateMode === 'quantizer' ? { quantizer: quantizer() } : undefined });
      f.close();
    },
    async end() {
      if (!broken) await enc.flush();
      if (broken || !avcC || !frames.length) throw new Error('Видео не записалось. Обложка снята, попробуй ещё раз.');
      enc.close();
      frames.sort((a, b) => a.at - b.at);
      frames.forEach((f, i) => { f.ms = (frames[i + 1]?.at ?? f.at + 1000 / FPS) - f.at; });
      return mp4({ width, height, avcC, frames });
    },
  };
}

/** Запасной путь для браузеров без VideoEncoder. */
function recorder(cv) {
  const type = ['video/mp4;codecs=avc1.640033', 'video/mp4;codecs=avc1.42E01F', 'video/webm;codecs=vp9', 'video/webm'].find(t => window.MediaRecorder?.isTypeSupported(t));
  if (!type) return null;
  const parts = [], rec = new MediaRecorder(cv.captureStream(FPS), { mimeType: type, videoBitsPerSecond: 1.4e7 });
  rec.ondataavailable = e => e.data.size && parts.push(e.data);
  const end = new Promise(r => { rec.onstop = () => r(parts.length ? new Blob(parts, { type: type.split(';')[0] }) : null); });
  return { add() { if (rec.state === 'inactive') rec.start(); }, end() { if (rec.state !== 'inactive') rec.stop(); else return null; return end; } };
}

/** Картинка из canvas. Если браузер не умеет WebP, получится JPEG. */
async function blob(c, type, q) {
  const get = t => new Promise(r => c.toBlob(r, t, q)), b = await get(type);
  return b.type === type ? b : get('image/jpeg');
}
const canvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
/** Самый заметный цвет кадра: им красится плитка и страница игры. */
export function mainColor(src) {
  const c = Object.assign(document.createElement('canvas'), { width: 48, height: 30 }), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(src, 0, 0, 48, 30);
  const d = x.getImageData(0, 0, 48, 30).data, bins = Array.from({ length: 18 }, () => [0, 0, 0, 0]);
  for (let i = 0; i < d.length; i += 4) {
    const [r, g, b] = [d[i], d[i + 1], d[i + 2]], mx = Math.max(r, g, b), mn = Math.min(r, g, b), df = mx - mn;
    if (df < 24) continue;
    const hue = ((mx === r ? (g - b) / df : mx === g ? 2 + (b - r) / df : 4 + (r - g) / df) * 60 + 360) % 360;
    const w = (df / mx) ** 4 * (mx / 255), n = bins[hue / 20 | 0]; // яркие пиксели важнее бурых и серых
    n[0] += w; n[1] += r * w; n[2] += g * w; n[3] += b * w;
  }
  const top = bins.reduce((a, b) => b[0] > a[0] ? b : a);
  if (!top[0]) return '#57405f';
  let rgb = top.slice(1).map(v => v / top[0]);
  const mx = Math.max(...rgb); // тёмные цвета поднимаем, чтобы плитка не была чёрной
  if (mx < 165) rgb = rgb.map(v => v * 165 / mx);
  const hi = Math.max(...rgb), lo = Math.min(...rgb); // бледным добавляем насыщенности
  if ((hi - lo) / hi < .62) rgb = rgb.map(v => hi - (hi - v) * .62 * hi / (hi - lo));
  return '#' + rgb.map(v => Math.round(Math.min(255, v)).toString(16).padStart(2, '0')).join('');
}

/** Картинка пользователя, обрезанная под плитку. */
export async function fromImage(file) {
  const b = await createImageBitmap(file).catch(() => { throw new Error('Не получилось открыть картинку. Подойдут JPG, PNG и WebP.'); });
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), s = Math.max(W / b.width, H / b.height);
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  x.drawImage(b, (W - b.width * s) / 2, (H - b.height * s) / 2, b.width * s, b.height * s);
  let tall = null; // вертикальная картинка годится и для первого экрана на телефоне
  if (b.height > b.width) {
    tall = canvas(1080, 2160); const k = Math.max(1080 / b.width, 2160 / b.height), z = tall.getContext('2d'); z.imageSmoothingQuality = 'high';
    z.drawImage(b, (1080 - b.width * k) / 2, (2160 - b.height * k) / 2, b.width * k, b.height * k);
  }
  return { cover: await blob(c, 'image/jpeg', .92), phone: tall && await blob(tall, 'image/webp', .92), video: null, phoneVideo: null, color: mainColor(c), focus: .5 };
}
