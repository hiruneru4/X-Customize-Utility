// 保存先の設定画面(data.html)。フォルダを選ぶ・許可する・前の内容を読み込む
(() => {
  const D = window.XDOC, $ = (s) => document.querySelector(s), VER = chrome.runtime.getManifest().version;
  const X = ['https://x.com/*', 'https://twitter.com/*'];
  let pending = null, busy = false;
  const show = (id, on) => { $(id).hidden = !on; };
  const say = (t, bad) => { const m = $('#msg'); m.textContent = t || ''; m.hidden = !t; m.classList.toggle('bad', !!bad); };
  const getState = async () => (await chrome.storage.local.get('docState')).docState || {};
  const setState = async (p) => { const s = Object.assign(await getState(), p); await chrome.storage.local.set({ docState: s }); return s; };
  const data = async () => { const [sync, local] = await Promise.all([chrome.storage.sync.get(null), chrome.storage.local.get(null)]); return { sync, local }; };
  const when = (t) => { const d = new Date(t); return isNaN(d) || !t ? '-' : d.toLocaleString(document.documentElement.lang || 'ja'); };
  const NEED = { prompt: '停止中(許可が必要です)', missing: '停止中(フォルダが見つかりません)', conflict: '停止中(別の拡張機能がこのフォルダに保存しています)', error: '停止中(保存できませんでした)' };

  async function save(opt) {
    const s = await getState(), { sync, local } = await data();
    const r = await D.save(Object.assign({ parts: D.split(sync, local, s.keys), writer: s.writer, ver: VER }, opt));
    await setState(r.state === 'saved' ? { need: '', err: '', at: Date.now() } : { need: r.state, err: r.error || '' });
    return r;
  }
  // 開いたままの X のページは、持っている古い記録で上書きしないように止めてから、再読み込みを案内する
  async function freezeTabs() {
    const tabs = await chrome.tabs.query({ url: X }); let n = 0;
    for (const t of tabs) { try { await chrome.tabs.sendMessage(t.id, { type: 'xdtFreeze' }); } catch (e) {} n++; }
    return n;
  }
  async function load(r, dir) {
    const { sync, local } = await data();
    if (!D.isFresh(sync, local)) await D.backup(dir, 'before-load', D.asFiles(D.split(sync, local, false), VER));
    const n = await freezeTabs();
    await D.apply(r);
    return n;
  }
  const loaded = (r, n) => [r.errors.length ? '読み込みました。一部のファイルは壊れていて読めませんでした。「前の状態に戻す」で戻せることがあります。' : '設定・記録を読み込みました。', n ? '開いている X のページを再読み込みしてください。' : ''].filter(Boolean);
  const sayAll = (list, bad) => { say(''); const m = $('#msg'); list.forEach((t) => { const p = document.createElement('div'); p.textContent = t; m.appendChild(p); }); m.hidden = !list.length; m.classList.toggle('bad', !!bad); };

  // 選んだフォルダを使い始める。mode: load=フォルダの内容を読み込む / over=今の内容で上書き / new=初めて
  async function start(p, mode) {
    let notes = [];
    if (mode === 'load') notes = loaded(p.r, await load(p.r, p.dir));
    const old = await getState();
    await D.saveRoot(p.v);
    await setState({ on: true, writer: old.writer || crypto.randomUUID(), name: p.v.root.name + (p.v.sub ? ' \\ ' + D.SUB : ''), keys: p.r.kinds.includes('keys') || !!old.keys, need: '', err: '', step: 1 });
    pending = null;
    const r = await save({ force: true, backup: mode === 'over' ? 'before-overwrite' : '' });
    if (r.state !== 'saved') sayAll(['保存できませんでした。', r.error || ''], true);
    else sayAll(notes.concat('フォルダに保存しました。'), p.r.errors.length > 0);
    await paint();
  }
  async function pick() {
    let root;
    try { root = await window.showDirectoryPicker({ id: 'xdt-doc', mode: 'readwrite', startIn: 'documents' }); } catch (e) {
      if (e && e.name === 'AbortError') say('フォルダが選ばれませんでした。「ドキュメント」そのものは選べないので、中に新しいフォルダを作って選んでください。', true);
      else say(String((e && e.message) || e), true);
      return;
    }
    if ((await root.requestPermission({ mode: 'readwrite' })) !== 'granted') { say('フォルダへの保存が許可されませんでした。', true); return; }
    await use(root);
  }
  async function use(root) {
    const at = await D.locate(root);
    if (at.error === 'extension') { say('これは拡張機能のフォルダです。更新のときに中身が消えることがあるので、ドキュメントの中の別のフォルダを選んでください。', true); return; }
    const v = { root, sub: at.sub }, dir = await D.openDir(v), r = await D.read(dir), { sync, local } = await data(), s = await getState();
    const p = { v, dir, r };
    if (!r.found) return start(p, 'new');
    if (D.isFresh(sync, local)) return start(p, 'load'); // 入れ直した直後: そのまま引き継ぐ
    if (s.writer && r.writer === s.writer && !r.errors.length) return start(p, 'new'); // 今まで使っていたフォルダを選び直しただけ
    pending = p; say(''); await paint();
  }

  async function paint() {
    const ok = D.supported(), s = await getState();
    show('#cNo', !ok);
    show('#cAsk', ok && !!pending);
    if (pending) { const a = $('#askInfo'); a.textContent = ''; [['保存した日時: ', when(pending.r.at)], ['保存したバージョン: ', pending.r.ver ? 'v' + pending.r.ver : '-']].forEach(([l, v]) => { const d = document.createElement('div'), b = document.createElement('b'), t = document.createElement('span'); t.textContent = l; b.textContent = v; d.append(t, b); a.appendChild(d); }); }
    let perm = '', dir = null;
    if (ok && s.on) { try { const v = await D.loadRoot(); perm = v ? await v.root.queryPermission({ mode: 'readwrite' }) : ''; if (perm === 'granted') dir = await D.openDir(v); } catch (e) {} }
    const main = ok && !pending;
    show('#cPick', main && (!s.on || s.need === 'missing' || s.need === 'conflict' || (s.on && !perm)));
    show('#cAllow', main && s.on && !!perm && perm !== 'granted');
    show('#cNext', main && s.on && perm === 'granted' && s.step === 1 && !s.need);
    show('#cState', main && !!s.on);
    $('#stDir').textContent = s.name || '';
    $('#stNow').textContent = s.need ? NEED[s.need] || NEED.error : perm && perm !== 'granted' ? NEED.prompt : '自動で保存しています';
    $('#stNow').title = s.err || '';
    $('#stAt').textContent = when(s.at);
    $('#cKeys').checked = !!s.keys;
    const list = main && dir ? await D.listBackups(dir).catch(() => []) : [];
    show('#cBack', list.length > 0);
    const sel = $('#bkList'), keep = sel.value; sel.textContent = '';
    list.forEach((n) => {
      const m = n.match(/^(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)(\d\d)_(.*)\.json$/), o = document.createElement('option');
      o.value = n; o.textContent = `${m[1]}/${m[2]}/${m[3]} ${m[4]}:${m[5]}:${m[6]}` + (/^v/.test(m[7]) ? ` (${m[7]})` : ''); sel.appendChild(o);
    });
    if (list.includes(keep)) sel.value = keep;
  }
  const act = (id, f) => $(id).addEventListener('click', async () => {
    if (busy) return;
    busy = true; document.body.classList.add('busy');
    try { await f(); } catch (e) { say(String((e && e.message) || e), true); }
    busy = false; document.body.classList.remove('busy');
  });
  act('#bPick', pick); act('#bOther', pick);
  act('#bLoad', () => start(pending, 'load'));
  act('#bOver', () => start(pending, 'over'));
  act('#bCancel', async () => { pending = null; say(''); await paint(); });
  act('#bNext', async () => { await setState({ step: 2 }); await chrome.runtime.sendMessage({ type: 'docReopen' }); });
  act('#bAllow', async () => {
    const v = await D.loadRoot();
    if (!v || (await v.root.requestPermission({ mode: 'readwrite' })) !== 'granted') { say('許可されませんでした。もう一度「許可する」を押してください。', true); await paint(); return; }
    await setState({ step: 0 });
    const r = await save();
    if (r.state === 'saved') say('準備ができました。これからは自動で保存します。この画面は閉じて大丈夫です。'); else say(NEED[r.state] || NEED.error, true);
    await paint();
  });
  act('#bSave', async () => { const r = await save(); say(r.state === 'saved' ? 'フォルダに保存しました。' : NEED[r.state] || NEED.error, r.state !== 'saved'); await paint(); });
  act('#bStop', async () => { await chrome.storage.local.set({ docState: { writer: (await getState()).writer, hide: true } }); await D.saveRoot(null); say('自動保存をやめました。フォルダの中のファイルは残っています。'); await paint(); });
  act('#bBack', async () => {
    const dir = await D.openDir(await D.loadRoot()), r = await D.readBackup(dir, $('#bkList').value);
    if (!r.kinds.length) { say('この控えは壊れていて読めませんでした。', true); return; }
    const n = await load(r, dir);
    await save({ force: true });
    sayAll(loaded(r, n)); await paint();
  });
  $('#cKeys').addEventListener('change', async (e) => { const on = e.target.checked; await setState({ keys: on }); await save({ dropKeys: !on }); await paint(); });
  chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.docState && !busy) paint(); });
  document.addEventListener('xdt-lang', () => { document.title = window.XI18N.t(document.title); paint(); });
  chrome.storage.sync.get({ theme: 'light' }, (v) => { document.documentElement.dataset.theme = v.theme === 'dark' ? 'dark' : 'light'; });
  paint();
})();
