// 設定・統計・情報を、利用者が選んだフォルダ(ドキュメントの中)に保存する処理。background / offscreen / 設定画面 / data.html で共有する。
// 拡張機能が動くときに使うのは今までどおり chrome.storage で、フォルダの中身はその控え。入れ直したときは、ここから戻す。
(function (g) {
  if (g.XDOC) return;
  const APP = 'x-customize-utility', SUB = 'X Customize Utility', FORMAT = 1, KEEP = 5;
  const FILES = { settings: 'settings.json', stats: 'stats.json', info: 'info.json', keys: 'apikeys.json' }, MARK = 'version.json';
  const STATS = ['folHist', 'erHist', 'statList'], LOOK = ['bgImage', 'uiOpen', 'uiTab'];
  const SKIP = ['update', 'apiKeys', 'docState', 'nuOps']; // フォルダの控えに入れないもの(APIキーは選んだときだけ別ファイルに入れる)
  const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const pick = (o, f) => { const r = {}; Object.keys(o || {}).forEach((k) => { if (f(k)) r[k] = o[k]; }); return r; };

  // chrome.storage の中身を、ファイルごとに分ける
  function split(sync, local, withKeys) {
    const p = {
      settings: { sync: Object.assign({}, sync), local: pick(local, (k) => LOOK.includes(k)) },
      stats: { local: pick(local, (k) => STATS.includes(k)) },
      info: { local: pick(local, (k) => !LOOK.includes(k) && !STATS.includes(k) && !SKIP.includes(k)) },
    };
    if (withKeys && isObj(local.apiKeys) && Object.values(local.apiKeys).some(Boolean)) p.keys = { local: { apiKeys: local.apiKeys } };
    return p;
  }
  const filled = (v) => (Array.isArray(v) ? v.length > 0 : isObj(v) ? Object.keys(v).length > 0 : !!v);
  // まだ何も設定・記録していない状態か(入れ直した直後)
  const isFresh = (sync, local) => !Object.keys(sync || {}).length && !['folHist', 'erHist', 'statList', 'favs', 'drafts', 'delLock', 'sensLog', 'shadowLog', 'apiKeys', 'uth', 'bgImage'].some((k) => filled((local || {})[k]));

  /* ---- ファイル ---- */
  async function readText(dir, name) {
    try { return await (await (await dir.getFileHandle(name)).getFile()).text(); } catch (e) { if (e && e.name === 'NotFoundError') return null; throw e; }
  }
  // createWritable は閉じたときに初めて置き換わるので、途中で止まっても元のファイルは壊れない
  async function writeText(dir, name, text) {
    const w = await (await dir.getFileHandle(name, { create: true })).createWritable();
    try { await w.write(text); } catch (e) { try { await w.abort(); } catch (x) {} throw e; }
    await w.close();
  }
  const parse = (t) => { try { const d = JSON.parse(t); return isObj(d) && d._app === APP ? d : null; } catch (e) { return null; } };
  const stamp = (d) => { const z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`; };

  // 前の内容を backup フォルダに残す(新しい5個まで)
  async function backup(dir, why, files) {
    if (!Object.keys(files).length) return;
    const b = await dir.getDirectoryHandle('backup', { create: true });
    await writeText(b, `${stamp(new Date())}_${String(why).replace(/[^\w.-]/g, '')}.json`, JSON.stringify({ _app: APP, _at: new Date().toISOString(), why, files }));
    for (const n of (await listBackups(dir)).slice(KEEP)) await b.removeEntry(n);
  }
  const BODY = ['settings', 'stats', 'info'];
  async function currentFiles(dir) { const o = {}; for (const k of BODY) { const t = await readText(dir, FILES[k]); if (t) o[FILES[k]] = t; } return o; }

  // 保存した内容を読む。読めないファイルは errors に入れ、ほかは使う。kinds = 読めた種類
  async function readFrom(get) {
    const r = { found: false, kinds: [], sync: {}, local: {}, errors: [], writer: '', ver: '', at: '' };
    for (const k of Object.keys(FILES)) {
      const t = await get(FILES[k]);
      if (t === null || t === undefined) continue;
      r.found = true;
      const d = parse(t);
      if (!d || !isObj(d.data)) { r.errors.push(FILES[k]); continue; }
      if (isObj(d.data.sync)) Object.assign(r.sync, d.data.sync);
      if (isObj(d.data.local)) Object.assign(r.local, pick(d.data.local, (x) => x !== 'docState' && x !== 'update'));
      r.kinds.push(k);
      if (!r.at || d._at > r.at) { r.at = d._at || ''; r.ver = d._ver || ''; }
    }
    const m = parse((await get(MARK)) || '');
    if (m) r.writer = m.writer || '';
    return r;
  }
  const read = (dir) => readFrom((n) => readText(dir, n));
  // backup フォルダの一覧(新しい順)と、その1つの読み込み
  const BNAME = /^\d{8}-\d{6}_[\w.-]*\.json$/;
  async function listBackups(dir) {
    const names = [];
    try { for await (const [n, h] of (await dir.getDirectoryHandle('backup')).entries()) if (h.kind === 'file' && BNAME.test(n)) names.push(n); } catch (e) { if (!e || e.name !== 'NotFoundError') throw e; }
    return names.sort().reverse();
  }
  async function readBackup(dir, name) {
    const d = parse((await readText(await dir.getDirectoryHandle('backup'), name)) || '');
    return readFrom(async (n) => (d && isObj(d.files) ? d.files[n] : null));
  }

  // 読んだ内容をブラウザ側に戻す。先に書いてから余分を消すので、途中で失敗しても今の内容は残る。読めなかった種類には触らない
  const kindOf = (k) => (LOOK.includes(k) ? 'settings' : STATS.includes(k) ? 'stats' : k === 'apiKeys' ? 'keys' : SKIP.includes(k) ? '' : 'info');
  async function apply(r) {
    const local = pick(r.local, (k) => r.kinds.includes(kindOf(k)));
    if (r.kinds.includes('settings')) {
      const now = await chrome.storage.sync.get(null);
      await chrome.storage.sync.set(r.sync);
      const extra = Object.keys(now).filter((k) => !(k in r.sync));
      if (extra.length) await chrome.storage.sync.remove(extra);
    }
    const cur = await chrome.storage.local.get(null);
    await chrome.storage.local.set(local);
    const gone = Object.keys(cur).filter((k) => kindOf(k) !== 'keys' && r.kinds.includes(kindOf(k)) && !(k in local));
    if (gone.length) await chrome.storage.local.remove(gone);
  }

  // 保存する。ほかの拡張機能(別の場所に入れたものなど)が書いたフォルダなら、force のとき以外は上書きしない
  async function write(dir, o) {
    const m = parse((await readText(dir, MARK)) || ''), before = await currentFiles(dir);
    if (!o.force && Object.keys(before).length && (!m || m.writer !== o.writer)) return { state: 'conflict' };
    const changed = []; let why = o.backup || '';
    const at = new Date().toISOString();
    for (const k of Object.keys(o.parts)) {
      const old = k === 'keys' ? await readText(dir, FILES[k]) : before[FILES[k]] || null, data = JSON.stringify(o.parts[k]);
      const d = old && parse(old);
      if (d && JSON.stringify(d.data) === data) continue;
      // 壊れているファイルや、中身が急に半分以下になるときは、念のため前の内容を残す
      if (old && k !== 'keys' && !why) { if (!d) why = 'broken'; else if (old.length > 2000 && data.length < JSON.stringify(d.data).length / 2) why = 'shrink'; }
      changed.push([FILES[k], JSON.stringify({ _app: APP, _kind: k, _format: FORMAT, _ver: o.ver, _at: at, data: o.parts[k] }, null, 1)]);
    }
    if (why) await backup(dir, why, before);
    for (const [n, t] of changed) await writeText(dir, n, t);
    if (changed.length || !m || m.writer !== o.writer || m.ver !== o.ver) await writeText(dir, MARK, JSON.stringify({ _app: APP, writer: o.writer, ver: o.ver, at }, null, 1));
    return { state: 'saved', files: changed.map((x) => x[0]) };
  }
  const removeKeys = async (dir) => { try { await dir.removeEntry(FILES.keys); } catch (e) { if (!e || e.name !== 'NotFoundError') throw e; } };

  /* ---- 選んだフォルダを覚える(IndexedDB。フォルダの情報は chrome.storage に入れられないため) ---- */
  const db = () => new Promise((res, rej) => { const r = indexedDB.open('xdt-doc', 1); r.onupgradeneeded = () => r.result.createObjectStore('h'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  async function idb(mode, f) {
    const d = await db();
    try { return await new Promise((res, rej) => { const t = d.transaction('h', mode), q = f(t.objectStore('h')); t.oncomplete = () => res(q.result); t.onerror = t.onabort = () => rej(t.error); }); } finally { d.close(); }
  }
  const loadRoot = () => idb('readonly', (s) => s.get('root'));
  const saveRoot = (v) => idb('readwrite', (s) => (v ? s.put(v, 'root') : s.delete('root')));

  // 選ばれたフォルダの中で、実際に使う場所を決める
  async function locate(root) {
    const has = async (d, n) => { try { await d.getFileHandle(n); return true; } catch (e) { return false; } };
    const used = async (d) => (await has(d, MARK)) || ((await has(d, FILES.settings)) && !!parse((await readText(d, FILES.settings)) || ''));
    if (await has(root, 'manifest.json')) return { error: 'extension' }; // 拡張機能のフォルダ。入れ替えのときに消えるので使わない
    if (await used(root)) return { sub: false };
    try { if (await used(await root.getDirectoryHandle(SUB))) return { sub: true }; } catch (e) {}
    let empty = true;
    for await (const [n] of root.entries()) if (!/^(desktop\.ini|thumbs\.db|\.ds_store)$/i.test(n)) { empty = false; break; }
    return { sub: !empty && root.name.toLowerCase() !== SUB.toLowerCase() }; // ほかのファイルがある場所では、専用のフォルダを中に作る
  }
  const openDir = (v) => (v.sub ? v.root.getDirectoryHandle(SUB, { create: true }) : v.root);

  // 許可を確かめてから保存する(画面のある所=offscreen・設定画面から呼ぶ)
  async function save(o) {
    const run = async () => {
      const v = await loadRoot();
      if (!v || !v.root) return { state: 'missing' };
      if ((await v.root.queryPermission({ mode: 'readwrite' })) !== 'granted') return { state: 'prompt' };
      const dir = await openDir(v);
      if (o.dropKeys) await removeKeys(dir);
      return write(dir, o);
    };
    try { return await (g.navigator && navigator.locks ? navigator.locks.request('xdt-doc', run) : run()); } catch (e) {
      return { state: e && e.name === 'NotFoundError' ? 'missing' : e && e.name === 'NotAllowedError' ? 'prompt' : 'error', error: String((e && e.message) || e) };
    }
  }
  // ブラウザ側の今の内容を、ファイルと同じ形にする(読み込む前の控え用)
  const asFiles = (parts, ver) => { const o = {}; BODY.forEach((k) => { o[FILES[k]] = JSON.stringify({ _app: APP, _kind: k, _format: FORMAT, _ver: ver, _at: new Date().toISOString(), data: parts[k] }); }); return o; };
  const supported = () => typeof g.showDirectoryPicker === 'function' && !!chrome.offscreen;
  g.XDOC = { SUB, SKIP, split, isFresh, read, readBackup, listBackups, apply, asFiles, write, backup, loadRoot, saveRoot, locate, openDir, save, supported };
})(typeof self !== 'undefined' ? self : window);
