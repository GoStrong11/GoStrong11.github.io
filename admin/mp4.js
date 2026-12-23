// Складывает кадры H.264 от VideoEncoder в файл MP4. Звука нет, кадры идут по порядку.
const u16 = n => [n >> 8 & 255, n & 255], u32 = n => [n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255];
const str = s => [...s].map(c => c.charCodeAt(0)), zero = n => new Array(n).fill(0);
const MATRIX = [65536, 0, 0, 0, 65536, 0, 0, 0, 1073741824].flatMap(u32), SCALE = 90000;

function box(type, ...parts) {
  const size = 8 + parts.reduce((n, p) => n + p.length, 0), out = new Uint8Array(size);
  out.set(u32(size)); out.set(str(type), 4);
  let at = 8;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}
const full = (type, flags, ...parts) => box(type, u32(flags), ...parts);

/** frames: [{ data: Uint8Array, key, ms }], где ms — сколько кадр держится на экране. avcC — описание от кодера. */
export function mp4({ width, height, avcC, frames }) {
  const ticks = frames.map(f => Math.max(1, Math.round(f.ms * SCALE / 1000))), total = ticks.reduce((a, b) => a + b, 0), n = frames.length;
  const keys = frames.flatMap((f, i) => f.key ? [i + 1] : []);
  const entry = box('avc1', zero(6), u16(1), zero(16), u16(width), u16(height), u32(0x480000), u32(0x480000), u32(0), u16(1), zero(32), u16(24), u16(65535), box('avcC', avcC),
    box('colr', str('nclx'), u16(1), u16(1), u16(1), [0]));
  const moov = offset => box('moov',
    full('mvhd', 0, u32(0), u32(0), u32(SCALE), u32(total), u32(65536), u16(256), zero(10), MATRIX, zero(24), u32(2)),
    box('trak',
      full('tkhd', 3, u32(0), u32(0), u32(1), u32(0), u32(total), zero(8), zero(8), MATRIX, u32(width * 65536), u32(height * 65536)),
      box('mdia',
        full('mdhd', 0, u32(0), u32(0), u32(SCALE), u32(total), u16(0x55c4), u16(0)),
        full('hdlr', 0, u32(0), str('vide'), zero(12), str('video'), [0]),
        box('minf', full('vmhd', 1, zero(8)), box('dinf', full('dref', 0, u32(1), full('url ', 1))),
          box('stbl',
            full('stsd', 0, u32(1), entry),
            full('stts', 0, u32(n), ticks.flatMap(t => [...u32(1), ...u32(t)])),
            full('stss', 0, u32(keys.length), keys.flatMap(u32)),
            full('stsc', 0, u32(1), u32(1), u32(n), u32(1)),
            full('stsz', 0, u32(0), u32(n), frames.flatMap(f => u32(f.data.length))),
            full('stco', 0, u32(1), u32(offset)))))));
  const head = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41'));
  const offset = head.length + moov(0).length + 8, size = frames.reduce((a, f) => a + f.data.length, 0);
  return new Blob([head, moov(offset), new Uint8Array([...u32(size + 8), ...str('mdat')]), ...frames.map(f => f.data)], { type: 'video/mp4' });
}
