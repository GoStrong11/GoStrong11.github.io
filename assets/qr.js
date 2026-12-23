// QR-код из текста: байтовый режим, уровень исправления ошибок M, до 213 символов.
const ECC = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLOCKS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
const EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x > 127 ? 285 : 0); }
const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;

/** Сколько байт помещается в код версии v вместе с исправлением ошибок. */
function raw(v) {
  let n = (16 * v + 128) * v + 64;
  if (v > 1) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36; }
  return n >> 3;
}
function rest(data, len) {
  let gen = [1];
  for (let i = 0; i < len; i++) { const next = new Array(gen.length + 1).fill(0); gen.forEach((g, j) => { next[j] ^= g; next[j + 1] ^= mul(g, EXP[i]); }); gen = next; }
  const r = [...data, ...new Array(len).fill(0)];
  for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) gen.forEach((g, j) => { r[i + j] ^= mul(g, f); }); }
  return r.slice(data.length);
}

/** Таблица модулей: true — чёрный. */
export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)];
  let v = 1;
  const room = v => raw(v) - ECC[v - 1] * BLOCKS[v - 1];
  while (v <= 10 && bytes.length > room(v) - (v < 10 ? 2 : 3)) v++;
  if (v > 10) throw new Error('Слишком длинная ссылка для QR-кода');
  const bits = [], put = (x, n) => { while (n--) bits.push(x >> n & 1); };
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
  const total = room(v) * 8;
  put(0, Math.min(4, total - bits.length)); while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 236; data.length < room(v); p ^= 236 ^ 17) data.push(p);

  const nb = BLOCKS[v - 1], ec = ECC[v - 1], short = nb - raw(v) % nb, len = Math.floor(raw(v) / nb) - ec, parts = [];
  for (let i = 0, at = 0; i < nb; i++) { const n = len + (i >= short ? 1 : 0), d = data.slice(at, at + n); at += n; parts.push({ d, e: rest(d, ec) }); }
  const out = [];
  for (let i = 0; i <= len; i++) for (const p of parts) if (i < p.d.length) out.push(p.d[i]);
  for (let i = 0; i < ec; i++) for (const p of parts) out.push(p.e[i]);

  const size = v * 4 + 17, m = Array.from({ length: size }, () => new Array(size).fill(false)), busy = m.map(r => r.map(() => false));
  const set = (x, y, on) => { if (x >= 0 && y >= 0 && x < size && y < size) { m[y][x] = !!on; busy[y][x] = true; } };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4); }
  if (v > 1) {
    const n = Math.floor(v / 7) + 2, step = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, pos = [6];
    for (let p = size - 7; pos.length < n; p -= step) pos.splice(1, 0, p);
    pos.forEach((x, i) => pos.forEach((y, j) => { if (!(i === 0 && j === 0 || i === 0 && j === n - 1 || i === n - 1 && j === 0)) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) set(x + a, y + b, Math.max(Math.abs(a), Math.abs(b)) !== 1); }));
  }
  const format = mask => {
    let r = mask; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537; // уровень M кодируется нулями
    const f = (mask << 10 | r) ^ 0x5412, bit = i => f >> i & 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  format(0);
  if (v > 6) {
    let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >> 11) * 0x1f25;
    const f = v << 12 | r;
    for (let i = 0; i < 18; i++) { const a = size - 11 + i % 3, b = Math.floor(i / 3); set(a, b, f >> i & 1); set(b, a, f >> i & 1); }
  }
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let k = 0; k < size; k++) for (let j = 0; j < 2; j++) {
      const x = right - j, y = (right + 1 & 2) === 0 ? size - 1 - k : k;
      if (!busy[y][x] && i < out.length * 8) { m[y][x] = !!(out[i >> 3] >> 7 - (i & 7) & 1); i++; }
    }
  }
  const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
    (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  const flip = k => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!busy[y][x] && MASKS[k](x, y) === 0) m[y][x] = !m[y][x]; };
  const score = () => { // чем меньше длинных полос и больших пятен, тем легче камере
    let s = 0, dark = 0;
    for (let a = 0; a < size; a++) for (const get of [b => m[a][b], b => m[b][a]]) for (let b = 1, n = 1; b <= size; b++) if (b < size && get(b) === get(b - 1)) n++; else { if (n > 4) s += n - 2; n = 1; }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { dark += m[y][x]; if (x && y && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x] && m[y][x] === m[y - 1][x - 1]) s += 3; }
    return s + Math.floor(Math.abs(dark / size / size * 20 - 10)) * 10;
  };
  let best = 0, low = 1e9;
  for (let k = 0; k < 8; k++) { flip(k); format(k); const s = score(); if (s < low) { low = s; best = k; } flip(k); }
  flip(best); format(best);
  return m;
}

/** Готовая картинка: круглые точки и скруглённые уголки. */
export function qrSvg(text) {
  const m = qr(text), n = m.length, eye = (x, y) => (x < 7 && y < 7) || (x > n - 8 && y < 7) || (x < 7 && y > n - 8);
  let d = '';
  m.forEach((row, y) => row.forEach((on, x) => { if (on && !eye(x, y)) d += `M${x + .04} ${y + .5}a.46.46 0 1 0 .92 0a.46.46 0 1 0-.92 0`; }));
  const eyes = [[0, 0], [n - 7, 0], [0, n - 7]].map(([x, y]) => `<rect x="${x + .5}" y="${y + .5}" width="6" height="6" rx="1.9" fill="none" stroke="#0a0a0f"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="1"/>`).join('');
  return `<svg viewBox="-3 -3 ${n + 6} ${n + 6}" role="img" aria-label="QR" fill="#0a0a0f"><path d="${d}"/>${eyes}</svg>`;
}
