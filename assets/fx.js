// Частицы. Картинка рассыпается на тысячи светящихся кусочков, они вихрем летят и собираются в другую картинку.
// Работает для любой игры: цвета берутся с её афиши. Пока ничего не летит, холст пуст и видеокарту не занимает.
const VERT = `precision highp float;
attribute vec4 uv,s;attribute vec3 ca,cb;
uniform mat3 A,B;uniform vec2 r,oa,ob,sz;uniform float t,d,wild,rise,shine,gone;
varying vec4 c;varying float m;
vec3 pal(float x){vec3 a=vec3(1.,.24,.37),b=vec3(.54,.17,1.),e=vec3(.07,.77,1.);return x<.5?mix(a,b,x*2.):mix(b,e,x*2.-1.);}
void main(){
  float p=clamp(t*1.45-s.x*.45,0.,1.),e=p*p*p*(p*(p*6.-15.)+10.);
  m=sin(3.14159265*p);
  vec3 a=A*vec3(uv.xy,1.),b=B*vec3(uv.zw,1.);
  vec2 o=mix(oa,ob,e),q=mix(a.xy/a.z,b.xy/b.z,e)-o;
  float g=m*wild*(.5+s.y*1.6),k=cos(g),n=sin(g);
  q=mat2(k,n,-n,k)*q*(1.+m*wild*(.2+s.z*1.15));
  q+=m*wild*r.y*.075*vec2(sin(s.w*43.+t*5.),cos(s.y*37.+t*4.));
  float z=m*min(wild,1.)*s.w*s.w*s.w;
  vec2 w=r*.5+(o+q-r*.5)*(1.+z*1.3);
  gl_Position=vec4(w.x/r.x*2.-1.,1.-w.y/r.y*2.,0.,1.);
  gl_PointSize=d*mix(sz.x,sz.y,e)*mix(1.2,1.05+s.z*1.3,m)*(1.+z*6.);
  float x=w.x/r.x,l=max(0.,1.-abs(x-w.y/r.y*.15-shine)*7.);
  c.rgb=mix(ca,cb,e)*(1.+m*.55)+pal(fract(x*.8+s.y*.3))*m*.5+l*l*.8;
  c.a=mix(1.,min(1.,p*3.),rise)*(1.-gone)/(1.+z*4.);
}`;
const FRAG = `precision mediump float;varying vec4 c;varying float m;
void main(){vec2 q=gl_PointCoord*2.-1.;float a=mix(1.,clamp(exp(-dot(q,q)*2.8)*1.5-.09,0.,1.),smoothstep(0.,.22,m))*c.a;
  gl_FragColor=vec4(c.rgb*a,a*(1.-m*.75));}`;
const STEP = 64; // байт на частицу: 16 чисел

/** Матрица, которая кладёт единичный квадрат на четырёхугольник экрана с учётом перспективы. */
function quad([a, b, c, d]) {
  const x1 = b[0] - c[0], x2 = d[0] - c[0], x3 = a[0] - b[0] + c[0] - d[0], y1 = b[1] - c[1], y2 = d[1] - c[1], y3 = a[1] - b[1] + c[1] - d[1];
  const q = x1 * y2 - x2 * y1 || 1, g = (x3 * y2 - x2 * y3) / q, h = (x1 * y3 - x3 * y1) / q;
  return [b[0] - a[0] + g * b[0], b[1] - a[1] + g * b[1], g, d[0] - a[0] + h * d[0], d[1] - a[1] + h * d[1], h, a[0], a[1], 1];
}
const flat = (x, y, w, h) => [w, 0, 0, 0, h, 0, x, y, 1];
const middle = (m, u = .5, v = .5) => { const z = m[2] * u + m[5] * v + 1; return [(m[0] * u + m[3] * v + m[6]) / z, (m[1] * u + m[4] * v + m[7]) / z]; };
const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true });

/** Экран устройства с картинкой. box — элемент с метками i в углах, media — img или video. frozen — запомнить место, если элемент сейчас уберут. */
export function screenShape(box, media, count, frozen) {
  const w = box.clientWidth, h = box.clientHeight, mw = media.videoWidth || media.naturalWidth, mh = media.videoHeight || media.naturalHeight;
  if (!w || !h || !mw) return null;
  const cell = Math.sqrt(w * h / count), cols = Math.round(w / cell), rows = Math.round(h / cell), x = sheet(cols, rows);
  const k = Math.max(cols / mw, rows / mh);
  x.imageSmoothingQuality = 'high'; x.drawImage(media, (cols - mw * k) / 2, (rows - mh * k) / 2, mw * k, mh * k);
  const px = x.getImageData(0, 0, cols, rows).data, uv = [], rgb = [], rad = parseFloat(getComputedStyle(box).borderRadius) || 0;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const X = (i + .5) * cell, Y = (j + .5) * cell, dx = Math.max(rad - X, X - w + rad, 0), dy = Math.max(rad - Y, Y - h + rad, 0);
    if (dx * dx + dy * dy > rad * rad) continue; // скруглённые углы
    const o = (j * cols + i) * 4;
    uv.push((i + .5) / cols, (j + .5) / rows); rgb.push(px[o] / 255, px[o + 1] / 255, px[o + 2] / 255);
  }
  const at = () => quad([...box.querySelectorAll(':scope > i')].map(p => { const r = p.getBoundingClientRect(); return [r.x, r.y]; }));
  const still = frozen && at();
  return { n: uv.length / 2, uv, rgb, size: cell, matrix: still ? () => still : at };
}

/** Название студии во весь экран. Буква I становится джойстиком, как в логотипе. */
export function nameShape(name, count) {
  const words = name.toUpperCase().split(/\s+/), lines = innerWidth < 760 ? words : [words.join(' ')], F = 200;
  const x = sheet(10, 10), font = `900 ${F}px Outfit, Geologica, sans-serif`;
  x.font = font;
  const width = s => [...s].reduce((a, c) => a + (/[IІ]/.test(c) ? F * .5 : x.measureText(c).width - F * .012), 0);
  const W = Math.ceil(Math.max(...lines.map(width))) + 40, H = Math.ceil(lines.length * F * .98 + F * .3);
  x.canvas.width = W; x.canvas.height = H; x.font = font; x.textBaseline = 'alphabetic';
  let stick = false, word = 0;
  lines.forEach((line, j) => {
    let at = (W - width(line)) / 2; const y = F * 1.05 + j * F * .98;
    for (const ch of line) {
      if (ch === ' ') word++;
      const last = lines.length > 1 ? j === lines.length - 1 : word === words.length - 1;
      const g = x.createLinearGradient(W * (lines.length > 1 ? .1 : .5), 0, W * .95, 0);
      [['#ff3d5e', 0], ['#8a2bff', .45], ['#4a6bff', .7], ['#12c4ff', 1]].forEach(([c, p]) => g.addColorStop(p, c));
      x.fillStyle = words.length > 1 && last ? g : '#fff';
      if (/[IІ]/.test(ch) && !stick) {
        stick = true; x.save(); x.translate(at + F * .02, y - F * 1.02); x.scale(F * .0102, F * .0102);
        x.fill(new Path2D('M4 88h36v12H4zM10 78h24l4 10H6zM17 38h10v42H17z'));
        const b = x.createLinearGradient(0, 0, 44, 42); b.addColorStop(0, '#ff5a6e'); b.addColorStop(.5, '#a02bff'); b.addColorStop(1, '#12c4ff');
        x.fillStyle = b; x.beginPath(); x.arc(22, 21, 21, 0, 7); x.fill(); x.restore(); at += F * .5;
      } else { x.fillText(ch, at, y); at += (/[IІ]/.test(ch) ? F * .5 : x.measureText(ch).width - F * .012); }
    }
  });
  const px = x.getImageData(0, 0, W, H).data, hit = [];
  for (let i = 0; i < W * H; i += 2) if (px[i * 4 + 3] > 128) hit.push(i);
  if (!hit.length) return null;
  const k = Math.min(innerWidth * .84 / W, innerHeight * .5 / H), n = count, uv = [], rgb = [];
  for (let i = 0; i < n; i++) {
    const p = hit[Math.random() * hit.length | 0];
    uv.push((p % W + Math.random()) / W, ((p / W | 0) + Math.random()) / H); rgb.push(px[p * 4] / 255, px[p * 4 + 1] / 255, px[p * 4 + 2] / 255);
  }
  const m = flat((innerWidth - W * k) / 2, (innerHeight - H * k) / 2, W * k, H * k);
  return { n, uv, rgb, size: Math.max(1.6, Math.sqrt(hit.length * 2 * k * k / n) * 1.35), matrix: () => m };
}

/** Звёздная пыль вокруг экрана, из неё всё собирается в начале. */
export function dustShape(n) {
  const uv = [], rgb = [], C = [[1, .24, .37], [.54, .17, 1], [.29, .42, 1], [.07, .77, 1]];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, d = .35 + Math.random() * .9;
    uv.push(.5 + Math.cos(a) * d, .5 + Math.sin(a) * d); rgb.push(...C[Math.random() * 4 | 0]);
  }
  const m = flat(0, 0, innerWidth, innerHeight);
  return { n, uv, rgb, size: 2.2, matrix: () => m };
}

export function particles() {
  const cv = document.createElement('canvas');
  cv.id = 'fx'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, depth: false });
  if (!gl) return null;
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(p)); return null; }
  gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  [['uv', 4, 0], ['s', 4, 16], ['ca', 3, 32], ['cb', 3, 48]].forEach(([name, n, at]) => { const l = gl.getAttribLocation(p, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, STEP, at); });
  const U = Object.fromEntries(['A', 'B', 'r', 'oa', 'ob', 'sz', 't', 'd', 'wild', 'rise', 'shine', 'gone'].map(k => [k, gl.getUniformLocation(p, k)]));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  document.body.append(cv);
  let run = 0, speed = 1;

  return {
    /** Ускорить то, что летит: человек нажал и не хочет ждать. */
    hurry() { speed = 5; },
    stop() { run++; cv.style.display = 'none'; },
    /** time — полёт в мс, hold — сколько потом показывать собранное, land — вызвать, когда почти всё долетело. Обещание вернёт false, если полёт прервали. */
    play(from, to, { time = 1500, wild = 1, rise = 0, hold = 0, land, keep } = {}) {
      const id = ++run, n = Math.max(from.n, to.n), a = new Float32Array(n * STEP / 4), d = Math.min(devicePixelRatio || 1, 1.5);
      for (let i = 0; i < n; i++) {
        const f = Math.floor(i * from.n / n), g = Math.floor(i * to.n / n), o = i * STEP / 4;
        a[o] = from.uv[f * 2]; a[o + 1] = from.uv[f * 2 + 1]; a[o + 2] = to.uv[g * 2]; a[o + 3] = to.uv[g * 2 + 1];
        for (let k = 0; k < 4; k++) a[o + 4 + k] = Math.random();
        for (let k = 0; k < 3; k++) { a[o + 8 + k] = from.rgb[f * 3 + k]; a[o + 12 + k] = to.rgb[g * 3 + k]; }
      }
      gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW);
      cv.style.display = 'block'; speed = 1;
      let t = 0, last = 0, landed = false;
      return new Promise(done => {
        const step = now => {
          if (id !== run) return done(false);
          t += Math.min(50, last ? now - last : 16) * speed; last = now;
          const w = Math.round(innerWidth * d), h = Math.round(innerHeight * d);
          if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
          const A = from.matrix(), B = to.matrix(), fade = keep ? 0 : Math.max(0, (t - time - hold) / 260);
          gl.uniformMatrix3fv(U.A, false, A); gl.uniformMatrix3fv(U.B, false, B);
          gl.uniform2f(U.r, innerWidth, innerHeight); gl.uniform2f(U.oa, ...middle(A)); gl.uniform2f(U.ob, ...middle(B)); gl.uniform2f(U.sz, from.size, to.size);
          gl.uniform1f(U.t, Math.min(1, t / time)); gl.uniform1f(U.d, d); gl.uniform1f(U.wild, wild); gl.uniform1f(U.rise, rise); gl.uniform1f(U.gone, Math.min(1, fade));
          gl.uniform1f(U.shine, hold && t > time * .8 ? -.2 + (t - time * .8) / (hold + time * .2) * 1.5 : -9);
          gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, n);
          if (!landed && t > time * .86) { landed = true; land?.(); }
          if (keep ? t >= time + hold : fade >= 1) { if (!keep) cv.style.display = 'none'; return done(true); }
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    },
  };
}
