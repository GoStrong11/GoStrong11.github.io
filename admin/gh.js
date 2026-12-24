// Работа с GitHub: сайт хранится в репозитории, каждая публикация — один коммит.
const API = 'https://api.github.com';
const PAGES = 'https://{owner}.github.io/';

async function b64(data) {
  const blob = data instanceof Blob ? data : new Blob([data]);
  return new Promise((ok, bad) => {
    const r = new FileReader();
    r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1));
    r.onerror = () => bad(r.error);
    r.readAsDataURL(blob);
  });
}
const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));

export class GitHub {
  constructor(token) { this.token = token; }

  async call(method, path, body) {
    let r;
    for (let tries = 0; !r; tries++) try { // обрыв связи — не повод бросать всю загрузку: пробуем ещё пару раз
      r = await fetch(API + path, {
        method, cache: 'no-store', body: body && JSON.stringify(body),
        headers: { Authorization: 'Bearer ' + this.token, Accept: 'application/vnd.github+json', ...(body && { 'Content-Type': 'application/json' }) },
      });
    } catch {
      if (tries > 2) throw new Error('Нет связи с GitHub. Проверь интернет и попробуй ещё раз.');
      await new Promise(ok => setTimeout(ok, 700 * (tries + 1)));
    }
    if (r.ok) return r.status === 204 ? null : r.json();
    const msg = (await r.json().catch(() => ({}))).message || '';
    const e = new Error(
      r.status === 401 ? 'Ключ не подошёл или закончился. Создай новый по ссылке ниже.' :
      r.status === 403 && /rate limit/i.test(msg) ? 'GitHub просит подождать: слишком много запросов. Попробуй через несколько минут.' :
      r.status === 403 ? 'У ключа нет прав. Создай новый по ссылке ниже и проверь галочку public_repo.' :
      `GitHub ответил ошибкой ${r.status}. ${msg}`);
    e.status = r.status;
    throw e;
  }

  get at() { return `/repos/${this.owner}/${this.repo}`; }

  use(repo, branch) {
    this.repo = repo; this.branch = branch;
    const base = new URL(PAGES.replace('{owner}', this.owner.toLowerCase()), location.href).href;
    this.live = repo.toLowerCase() === this.owner.toLowerCase() + '.github.io' ? base : base + repo + '/';
  }

  /** Находит репозиторий сайта. Возвращает false, если сайт ещё не опубликован. */
  async connect() {
    this.owner = (await this.call('GET', '/user')).login;
    this.free = null;
    for (const name of [this.owner + '.github.io', 'pico-games']) {
      let repo;
      try { repo = await this.call('GET', `/repos/${this.owner}/${name}`); } catch (e) {
        if (e.status !== 404) throw e;
        this.free ??= { name, create: true };
        continue;
      }
      this.use(name, repo.default_branch);
      if (await this.read('games.json') != null) return true;
      if (await this.read('index.html') == null) this.free ??= { name, create: false, branch: repo.default_branch };
    }
    return false;
  }

  /** Создаёт репозиторий, если его ещё нет. Чужой или занятый другим сайтом не трогает. */
  async prepare() {
    if (!this.free) throw new Error('Оба имени для сайта в твоём GitHub уже заняты другими сайтами.');
    const { name, create } = this.free;
    let branch = this.free.branch;
    if (create) {
      const r = await this.call('POST', '/user/repos', { name, description: 'Мои браузерные игры', auto_init: true, has_wiki: false, has_projects: false });
      branch = r.default_branch || 'main';
    }
    this.use(name, branch);
    // GitHub готовит новый репозиторий не мгновенно
    for (let i = 0; ; i++) {
      try { await this.call('GET', `${this.at}/git/ref/heads/${branch}`); break; } catch (e) { if (i > 8) throw e; await new Promise(r => setTimeout(r, 1500)); }
    }
  }

  /** Включает показ сайта. false — нужно включить вручную в настройках. */
  async enablePages() {
    const on = () => this.call('GET', this.at + '/pages').then(() => true, () => false);
    if (await on()) return true;
    try { await this.call('POST', this.at + '/pages', { build_type: 'legacy', source: { branch: this.branch, path: '/' } }); return true; } catch (e) { if (e.status === 409) return true; }
    // Сайт вида логин.github.io GitHub обычно включает сам, но не сразу
    for (let i = 0; i < 4; i++) { await new Promise(r => setTimeout(r, 2500)); if (await on()) return true; }
    return false;
  }

  async read(path, ref = this.branch) {
    try { return unb64((await this.call('GET', `${this.at}/contents/${path}?ref=${ref}`)).content); } catch (e) {
      if (e.status === 404 || e.status === 409) return null;
      throw e;
    }
  }

  /** Последняя запись сайта и дерево её файлов. */
  async tip() {
    const head = (await this.call('GET', `${this.at}/git/ref/heads/${this.branch}`)).object.sha;
    return { head, base: (await this.call('GET', `${this.at}/git/commits/${head}`)).tree.sha };
  }

  async files(base) { return (await this.call('GET', `${this.at}/git/trees/${base}?recursive=1`)).tree.filter(f => f.type === 'blob'); }

  async upload(puts, onStep = () => { }) {
    const items = [], queue = [...puts];
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let p; (p = queue.shift());) {
        const { sha } = await this.call('POST', this.at + '/git/blobs', { content: await b64(p.data), encoding: 'base64' });
        items.push({ path: p.path, mode: '100644', type: 'blob', sha });
        onStep(items.length / puts.length);
      }
    }));
    return items;
  }

  /**
   * puts: [{path, data}], тяжёлые файлы, загружаются заранее.
   * make(read): вызывается перед самой записью, read читает последнюю версию сайта. Возвращает { puts, drop }, где drop — пути или папки со слешем на конце.
   * Если за это время сайт изменили из другой вкладки, make вызывается заново, и чужие изменения не теряются.
   */
  async commit(message, puts, make = () => ({}), onStep = () => { }) {
    const heavy = await this.upload(puts, onStep);
    for (let attempt = 0; ; attempt++) {
      const { head, base } = await this.tip();
      const { puts: light = [], drop = [] } = await make(p => this.read(p, head)) || {};
      const items = [...heavy, ...await this.upload(light)], tree = [...items];
      if (drop.length) {
        const kept = new Set(items.map(i => i.path));
        for (const f of await this.files(base)) if ( !kept.has(f.path) && drop.some(d => d.endsWith('/') ? f.path.startsWith(d) : f.path === d)) tree.push({ path: f.path, mode: '100644', type: 'blob', sha: null });
      }
      const next = await this.call('POST', this.at + '/git/trees', { base_tree: base, tree });
      const c = await this.call('POST', this.at + '/git/commits', { message, tree: next.sha, parents: [head] });
      try { await this.call('PATCH', `${this.at}/git/refs/heads/${this.branch}`, { sha: c.sha }); return; } catch (e) { if (attempt > 3 || e.status !== 422) throw e; }
    }
  }

  /** Ждёт, пока новая версия появится на самом сайте. */
  async waitLive(stamp, ms = 300000) {
    for (const end = Date.now() + ms; Date.now() < end; await new Promise(r => setTimeout(r, 4000))) {
      try {
        const r = await fetch(`${this.live}games.json?t=${Date.now()}`, { cache: 'no-store' });
        if (r.ok && (await r.json()).stamp >= stamp) return true;
      } catch { /* сайт ещё не поднялся */ }
    }
    return false;
  }
}
