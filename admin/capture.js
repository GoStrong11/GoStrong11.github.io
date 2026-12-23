// Запускает игру в окошке и снимает с неё обложку и короткое живое превью.
export const W = 1280, H = 800;
const VW = 640, VH = 400;   // живое превью для плитки и планшета
const PW = 480, PH = 960;   // и для телефона на главной, если игра вертикальная

// Без этого WebGL отдаёт на снимке чёрный кадр
const INJECT = `<script>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){return g.call(this,t,/webgl/.test(t)?{...o,preserveDrawingBuffer:true}:o)}}<\/script>`;

export class Preview {
  constructor(box) { this.box = box; this.zoom = 1; this.y = .5; this.tiny = Object.assign(document.createElement('canvas'), { width: 16, height: 10 }); }

  /** html — текст страницы игры, base — адрес её папки (для игр из нескольких файлов). */
  run(html, base, orient) {
    this.stop();
    const add = (base ? `<base href="${base}">` : '') + INJECT;
    const page = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, m => m + add) : add + html;
    this.src = URL.createObjectURL(new Blob([page], { type: 'text/html' }));
    const [w, h] = orient === 'portrait' ? [720, 1440] : [W, H];
    const f = this.frame = document.createElement('iframe');
    f.allow = 'autoplay; gamepad'; f.title = 'Игра'; f.src = this.src;
    Object.assign(f.style, { width: w + 'px', height: h + 'px', border: 0, transformOrigin: '0 0', position: 'absolute', left: 0, top: 0 });
    this.box.style.aspectRatio = `${w} / ${h}`;
    this.box.replaceChildren(f);
    this.ro = new ResizeObserver(() => { f.style.transform = `scale(${this.box.clientWidth / w})`; });
    this.ro.observe(this.box);
    this.tall = orient === 'portrait'; this.zoom = this.tall ? .8 : 1; this.y = orient === 'portrait' ? .25 : .5;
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
    if (R.width * s < w - 1 || R.height * s < h - 1) { // по бокам — размытое продолжение кадра
      const t = this.tiny.getContext('2d'), k = Math.max(16 / R.width, 10 / R.height);
      for (const { c, r } of ls) t.drawImage(c, (16 - R.width * k) / 2 + (r.x - R.x) * k, (10 - R.height * k) / 2 + (r.y - R.y) * k, r.width * k, r.height * k);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(this.tiny, 0, 0, w, h);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, w, h);
    }
    for (const { c, r } of ls) ctx.drawImage(c, x + (r.x - R.x) * s, y + (r.y - R.y) * s, r.width * s, r.height * s);
    return true;
  }

  async shot() {
    const c = canvas(W, H), jpg = c => new Promise(r => c.toBlob(r, 'image/jpeg', .87));
    if (!this.draw(c.getContext('2d'), W, H)) throw new Error('Эту игру снять не получается. Загрузи картинку кнопкой рядом.');
    const p = this.tall && canvas(720, 1440);
    if (p) this.draw(p.getContext('2d'), 720, 1440, true);
    return { cover: await jpg(c), phone: p ? await jpg(p) : null, color: mainColor(c), focus: this.y };
  }

  /** Пишет живое превью: обычное и, для вертикальной игры, ещё одно под телефон. */
  async record(sec, onTick) {
    const type = ['video/mp4;codecs=avc1.42E01F', 'video/mp4;codecs=avc1.42E01E', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(t => window.MediaRecorder?.isTypeSupported(t));
    if (!type) return {};
    const track = (w, h, bits, full) => {
      const ctx = canvas(w, h).getContext('2d', { alpha: false }), draw = () => this.draw(ctx, w, h, full), parts = [];
      draw();
      const rec = new MediaRecorder(ctx.canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: bits });
      rec.ondataavailable = e => e.data.size && parts.push(e.data);
      const end = new Promise(r => { rec.onstop = () => r(parts.length ? new Blob(parts, { type: type.split(';')[0] }) : null); });
      rec.start();
      return { draw, finish: () => { rec.stop(); return end; } };
    };
    const tracks = [track(VW, VH, 1800000)];
    if (this.tall) tracks.push(track(PW, PH, 2600000, true));
    const t0 = performance.now();
    await new Promise(done => {
      const step = () => {
        const t = (performance.now() - t0) / 1000;
        if (t >= sec || !this.frame) return done();
        tracks.forEach(x => x.draw()); onTick(t / sec); requestAnimationFrame(step);
      };
      step();
    });
    const [video, phoneVideo = null] = await Promise.all(tracks.map(x => x.finish()));
    return { video, phoneVideo };
  }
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
  return { cover: await new Promise(r => c.toBlob(r, 'image/jpeg', .87)), phone: null, video: null, phoneVideo: null, color: mainColor(c), focus: .5 };
}
