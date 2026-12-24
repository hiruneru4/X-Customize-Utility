// 設定・統計・情報が変わったら、選んだフォルダ(ドキュメントの中)へ自動で保存する(background で動作。Firefox はフォルダに書き込む機能が無いので読み込まない)
(() => {
  const D = self.XDOC;
  if (!D || !chrome.offscreen) return;
  const VER = chrome.runtime.getManifest().version, ALARM = 'xdt-doc';
  const getState = async () => (await chrome.storage.local.get('docState')).docState || {};
  const setState = async (p) => { const s = Object.assign(await getState(), p); await chrome.storage.local.set({ docState: s }); return s; };

  // ファイルに書けるのは画面のある所だけなので、見えない画面(offscreen)を開いて書き、終わったら閉じる
  let opening = null;
  const openOff = () => (opening = opening || (async () => {
    const c = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
    if (!c.length) await chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['BLOBS'], justification: '設定と記録を、選んだフォルダのファイルに保存するため' });
  })().finally(() => { opening = null; }));
  const ask = (m) => new Promise((res) => {
    const t = setTimeout(() => res({ state: 'error', error: 'TIMEOUT' }), 60000);
    chrome.runtime.sendMessage(m, (r) => { const e = chrome.runtime.lastError; clearTimeout(t); res(r || { state: 'error', error: (e && e.message) || '応答なし' }); });
  });

  let busy = null, again = null;
  function save(opt) {
    if (busy) { again = Object.assign(again || {}, opt); return busy; }
    busy = (async () => {
      const s = await getState();
      if (!s.on) return { state: 'off' };
      await chrome.alarms.clear(ALARM);
      let r;
      try {
        const [sync, local] = await Promise.all([chrome.storage.sync.get(null), chrome.storage.local.get(null)]);
        await openOff();
        r = await ask(Object.assign({ type: 'docWrite', parts: D.split(sync, local, s.keys), writer: s.writer, ver: VER }, opt));
      } catch (e) { r = { state: 'error', error: String((e && e.message) || e) }; }
      try { await chrome.offscreen.closeDocument(); } catch (e) {}
      if (!(await getState()).on) return r; // 待っている間に「保存をやめる」が押された
      await setState(r.state === 'saved' ? { need: '', err: '', at: Date.now() } : { need: r.state, err: r.error || '' });
      return r;
    })().finally(() => { busy = null; if (again) { const o = again; again = null; save(o); } });
    return busy;
  }

  // 設定はすぐ、記録(見ている間ずっと増える)は3分に1回までまとめて保存する
  let soon = 0;
  chrome.storage.onChanged.addListener(async (ch, area) => {
    if (area === 'local' && ch.docState && self.xdtBadge) self.xdtBadge(); // 止まった・直ったをアイコンの「!」に反映する
    const keys = Object.keys(ch).filter((k) => area === 'sync' || !D.SKIP.includes(k) || k === 'apiKeys');
    if ((area !== 'sync' && area !== 'local') || !keys.length || !(await getState()).on) return;
    if (area === 'sync') { clearTimeout(soon); soon = setTimeout(() => save(), 1500); }
    if (!(await chrome.alarms.get(ALARM))) chrome.alarms.create(ALARM, { delayInMinutes: 3 }); // 途中で止められても、3分後には必ず保存する
  });
  chrome.alarms.onAlarm.addListener((a) => { if (a.name === ALARM) save(); });
  chrome.runtime.onStartup.addListener(() => save());
  chrome.runtime.onInstalled.addListener((d) => {
    if (d.reason === 'install') chrome.tabs.create({ url: chrome.runtime.getURL('data.html?first=1') }); // 入れ直したとき: 前のデータを引き継ぐ画面
    else if (d.reason === 'update') save(d.previousVersion && d.previousVersion !== VER ? { backup: 'v' + d.previousVersion } : {}); // 更新前の内容を残してから保存
  });
  chrome.runtime.onMessage.addListener((msg, sender) => {
    if (!msg || (sender.tab && !String(sender.url || '').startsWith(chrome.runtime.getURL('')))) return; // x.com のページからは受け付けない
    if (msg.type === 'docNow') save();
    if (msg.type === 'docReopen' && sender.tab) { // 許可の確認は、画面をすべて閉じて開き直したときに出る
      const { index, windowId } = sender.tab;
      (async () => {
        const mine = (await chrome.runtime.getContexts({ contextTypes: ['TAB'] })).map((c) => c.tabId).filter((id) => id >= 0);
        // 最後のタブを閉じるとウィンドウごと閉じるので、その間だけ空のタブを置く
        const keep = (await chrome.tabs.query({ windowId })).every((t) => mine.includes(t.id)) ? await chrome.tabs.create({ url: 'about:blank', windowId }) : null;
        await chrome.tabs.remove(mine);
        await new Promise((r) => setTimeout(r, 1500));
        await chrome.tabs.create({ url: chrome.runtime.getURL('data.html?step=2'), index, windowId });
        if (keep) await chrome.tabs.remove(keep.id);
      })().catch(() => chrome.tabs.create({ url: chrome.runtime.getURL('data.html?step=2') }));
    }
  });
})();
