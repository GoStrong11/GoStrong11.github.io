// Разбор того, что перетащили: один HTML, ZIP-архив, папка или несколько файлов сразу.
const JUNK = /(^|\/)(__MACOSX\/|\.DS_Store$|Thumbs\.db$|desktop\.ini$|\.git\/)/i;
const LIMIT = 95 * 1024 * 1024;

async function unzip(file) {
  const buf = new Uint8Array(await file.arrayBuffer()), v = new DataView(buf.buffer);
  let e = buf.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Архив повреждён или это не ZIP.');
  const count = v.getUint16(e + 10, true), out = [];
  let p = v.getUint32(e + 16, true);
  if (p === 0xffffffff || count === 0xffff) throw new Error('Слишком большой архив. Перетащи папку с игрой вместо него.');
  for (let i = 0; i < count; i++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('Архив повреждён.');
    const flags = v.getUint16(p + 8, true), method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true);
    const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), at = v.getUint32(p + 42, true);
    const raw = buf.subarray(p + 46, p + 46 + nl);
    const path = new TextDecoder(flags & 0x800 ? 'utf-8' : 'ibm866').decode(raw).replace(/\\/g, '/');
    p += 46 + nl + xl + cl;
    if (path.endsWith('/')) continue;
    if (flags & 1) throw new Error('Архив с паролем. Сделай обычный, без пароля.');
    const start = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), body = buf.subarray(start, start + size);
    if (method === 0) out.push({ path, data: new Blob([body]) });
    else if (method === 8) out.push({ path, data: await new Response(new Blob([body]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob() });
    else throw new Error('Необычное сжатие в архиве. Сделай обычный ZIP.');
  }
  return out;
}

async function walk(entry, prefix, out) {
  if (entry.isFile) { out.push({ path: prefix + entry.name, data: await new Promise((ok, bad) => entry.file(ok, bad)) }); return; }
  const reader = entry.createReader();
  for (let batch; (batch = await new Promise((ok, bad) => reader.readEntries(ok, bad))).length;) for (const e of batch) await walk(e, prefix + entry.name + '/', out);
}

/** Из события drop или из <input type=file>. */
export async function readFiles(source) {
  let list = [];
  if (source instanceof DataTransfer) {
    const entries = [...source.items].filter(i => i.kind === 'file').map(i => i.webkitGetAsEntry());
    for (const e of entries) if (e) await walk(e, '', list);
  } else list = [...source].map(f => ({ path: f.webkitRelativePath || f.name, data: f }));

  if (list.length === 1 && /\.zip$/i.test(list[0].path)) list = await unzip(list[0].data);
  list = list.filter(f => !JUNK.test(f.path));
  if (list.length === 1 && /\.(rar|7z)$/i.test(list[0].path)) throw new Error('RAR и 7z не подходят. Упакуй игру в ZIP или перетащи папку.');

  // Главный файл: index.html ближе всего к корню, а если его нет — самый большой html там же
  const depth = f => f.path.split('/').length;
  const html = list.filter(f => /\.html?$/i.test(f.path)).sort((a, b) =>
    /(^|\/)index\.html?$/i.test(b.path) - /(^|\/)index\.html?$/i.test(a.path) || depth(a) - depth(b) || b.data.size - a.data.size);
  if (!html.length) throw new Error('Не нашёл HTML-файл игры. Нужен .html, .zip или папка с игрой.');
  const main = html[0], dir = main.path.slice(0, main.path.lastIndexOf('/') + 1);
  const text = await main.data.text();
  // Исходники и заметки рядом с готовой игрой (папка «что-то-src», файлы .md) игроку не нужны. Оставляем их, только если игра сама на них ссылается
  const named = p => ['"', "'", '`', '/', '('].some(q => ['"', "'", '`', ')', '?'].some(z => text.includes(q + p.split('/').pop() + z)));
  const spare = f => f !== main && /(^|\/)([^/]*[-_])?(src|source|promo)\/|\.md$/i.test(f.path.slice(dir.length)) && !named(f.path);
  const files = list.filter(f => f.path.startsWith(dir) && !spare(f)).map(f => ({ path: f.path.slice(dir.length), data: f.data }));
  let entry = main.path.slice(dir.length);
  if (files.length === 1) entry = files[0].path = 'index.html';

  const big = files.find(f => f.data.size > LIMIT);
  if (big) throw new Error(`Файл ${big.path} больше 95 МБ, GitHub такие не принимает.`);

  const doc = new DOMParser().parseFromString(text, 'text/html');
  return {
    files, entry, html: text,
    size: files.reduce((s, f) => s + f.data.size, 0),
    title: doc.title.trim() || main.path.split('/').pop().replace(/\.html?$/i, ''),
    desc: doc.querySelector('meta[name=description]')?.content || '',
    packed: files.some(f => /\.(br|gz)$/i.test(f.path)),
  };
}

const RU = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
export const slugify = s => s.toLowerCase().replace(/[а-яё]/g, c => RU[c]).normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
