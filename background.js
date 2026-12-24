// 中継用サービスワーカー: JSバンドル取得(CORS回避) / メディア保存
if (typeof importScripts === 'function') importScripts('docstore.js', 'docsync.js'); // ドキュメントへの自動保存(Firefox には無い機能なので読み込まない)
const safe = (s) => String(s).replace(/[\\:*?"<>|]/g, '_');
// シャドウバンの確認結果・X の回数制限・検索した時刻を、開いているタブの間で共有する(同じ人を何度も確認して、X の回数制限に掛からないように)。
// storage.session はメモリの中だけで、ブラウザを閉じると消える。確認結果は24時間・1000件まで、時刻は15分まで
let sbQ = Promise.resolve();
const sbShare = (put) => (sbQ = sbQ.then(async () => {
  const now = Date.now(), v = (await chrome.storage.session.get('sb')).sb || {}, o = { r: v.r || {}, p: v.p || {}, q: v.q || [], s: v.s || [] };
  Object.keys(o.r).forEach((k) => { if (!(now - o.r[k].ts < 24 * 60 * 60e3)) delete o.r[k]; });
  Object.keys(o.p).forEach((k) => { if (!(o.p[k] > now)) delete o.p[k]; });
  o.q = o.q.filter((t) => now - t < 15 * 60e3);
  o.s = o.s.filter((t) => now - t < 15 * 60e3);
  if (!put) return o;
  Object.assign(o.r, put.r || {}); Object.assign(o.p, put.p || {}); o.q = o.q.concat(put.q || []).slice(-200); o.s = o.s.concat(put.s || []).slice(-200);
  const ks = Object.keys(o.r);
  if (ks.length > 1000) ks.sort((a, b) => o.r[a].ts - o.r[b].ts).slice(0, ks.length - 1000).forEach((k) => delete o.r[k]);
  await chrome.storage.session.set({ sb: o });
  return o;
}).catch(() => null));
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg) return;
  if (msg.type === 'sbGet' || msg.type === 'sbPut') { sbShare(msg.type === 'sbPut' ? msg : null).then((o) => sendResponse(o)); return true; }
  if (msg.type === 'fetchText' && /^https:\/\/abs\.twimg\.com\//.test(msg.url || '')) {
    fetch(msg.url).then((r) => r.text()).then((text) => sendResponse({ ok: true, text })).catch((e) => sendResponse({ ok: false, error: String(e) }));
    return true;
  }
  if (msg.type === 'openPanel') {
    const tabId = sender.tab && sender.tab.id;
    const winId = sender.tab && sender.tab.windowId;
    const fallback = () => chrome.tabs.create({ url: chrome.runtime.getURL('popup.html') });
    try {
      if (chrome.sidePanel && chrome.sidePanel.open) {
        const p = chrome.sidePanel.open(winId != null ? { windowId: winId } : { tabId });
        if (p && p.catch) p.catch(fallback);
      } else fallback();
    } catch (e) { fallback(); }
    sendResponse && sendResponse({ ok: true });
    return;
  }
  if (msg.type === 'download') {
    const items = (msg.items || []).filter((i) => /^https:\/\/(pbs|video)\.twimg\.com\//.test(i.url || ''));
    items.forEach((it) => chrome.downloads.download({ url: it.url, filename: it.filename.split('/').map(safe).join('/'), conflictAction: 'uniquify' }, () => void chrome.runtime.lastError));
    sendResponse({ ok: true, count: items.length });
  }
});

// ---- 添付メディアのセンシティブ推定(外部AI)。APIキーは利用者が登録したものだけを使い、このブラウザ内(storage.local)にのみ保存 ----
const LIK = { VERY_UNLIKELY: 2, UNLIKELY: 12, POSSIBLE: 45, LIKELY: 78, VERY_LIKELY: 96 };
const pct = (x) => Math.max(0, Math.min(100, Math.round((Number(x) || 0) * 100)));
async function classify(provider, b64) {
  const st = await chrome.storage.local.get('apiKeys');
  const keys = (st && st.apiKeys) || {};
  if (provider === 'google') {
    if (!keys.google) return { ok: false, error: 'APIキー未設定' };
    const r = await fetch('https://vision.googleapis.com/v1/images:annotate?key=' + encodeURIComponent(keys.google), {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ requests: [{ image: { content: b64 }, features: [{ type: 'SAFE_SEARCH_DETECTION' }] }] }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, error: (j.error && j.error.message) || 'HTTP ' + r.status };
    const res = j.responses && j.responses[0], a = res && res.safeSearchAnnotation;
    if (!a) return { ok: false, error: (res && res.error && res.error.message) || '結果なし' };
    return { ok: true, adult: Math.max(LIK[a.adult] || 0, Math.round((LIK[a.racy] || 0) * 0.85)), gore: LIK[a.violence] || 0 };
  }
  if (provider === 'openai') {
    if (!keys.openai) return { ok: false, error: 'APIキー未設定' };
    const r = await fetch('https://api.openai.com/v1/moderations', {
      method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + keys.openai },
      body: JSON.stringify({ model: 'omni-moderation-latest', input: [{ type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + b64 } }] }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, error: (j.error && j.error.message) || 'HTTP ' + r.status };
    const c = j.results && j.results[0] && j.results[0].category_scores;
    if (!c) return { ok: false, error: '結果なし' };
    return { ok: true, adult: pct(c.sexual), gore: pct(Math.max(c['violence/graphic'] || 0, (c.violence || 0) * 0.7)) };
  }
  return { ok: false, error: '未対応の提供元' };
}
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'classify') {
    classify(msg.provider, msg.b64).then(sendResponse).catch((e) => sendResponse({ ok: false, error: String((e && e.message) || e) }));
    return true;
  }
});

// ---- 新しいバージョンの確認(GitHub の Releases)。zip から読み込んだ拡張機能は Chrome が自動更新できないため、
// 新しい版が出たらアイコンのバッジとポップアップで知らせる。送るのは公開APIへのリクエストだけで、利用者の情報は送らない。
const UPDATE_REPO = 'hiruneru4/X-Customize-Utility';
const IS_FIREFOX = /^moz-extension:/.test(chrome.runtime.getURL(''));
const UPDATE_EVERY_MIN = 720; // 12時間ごと
const verParts = (v) => String(v || '').replace(/^v/i, '').split('.').map((x) => parseInt(x, 10) || 0);
const isNewer = (a, b) => { const x = verParts(a), y = verParts(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
async function setUpdateBadge(info) {
  const show = !!(info && info.available && info.latest !== info.dismissed);
  try {
    const d = (await chrome.storage.local.get('docState')).docState || {}, stop = !!(d.on && d.need); // 自動保存が止まっているときは「!」を優先する
    await chrome.action.setBadgeText({ text: stop ? '!' : show ? 'NEW' : '' });
    if (stop || show) await chrome.action.setBadgeBackgroundColor({ color: stop ? '#f4212e' : '#1d9bf0' });
  } catch (e) {}
}
self.xdtBadge = async () => {
  const s = await chrome.storage.sync.get({ updateCheck: true, safeMode: false });
  await setUpdateBadge(s.updateCheck && !s.safeMode ? (await chrome.storage.local.get('update')).update : null);
};
async function checkUpdate(manual) {
  const s = await chrome.storage.sync.get({ updateCheck: true, safeMode: false });
  const prev = (await chrome.storage.local.get('update')).update || {};
  const current = chrome.runtime.getManifest().version;
  // 自動の確認は設定でオフにでき、セーフモード中は行わない(手動の「今すぐ確認」は行う)
  if (!manual && (!s.updateCheck || s.safeMode)) { await setUpdateBadge(null); return Object.assign({ ok: false, skipped: true }, prev, { current }); }
  try {
    const r = await fetch(`https://api.github.com/repos/${UPDATE_REPO}/releases/latest`, { headers: { accept: 'application/vnd.github+json' }, cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    const latest = String(j.tag_name || '').replace(/^v/i, '');
    // 配布 zip はブラウザごと(…-chrome.zip / …-firefox.zip)。自分のブラウザ用を優先し、無ければ最初の zip
    const zips = (j.assets || []).filter((a) => /\.zip$/i.test(a.name || ''));
    const asset = zips.find((a) => new RegExp(IS_FIREFOX ? 'firefox' : 'chrome', 'i').test(a.name)) || zips.find((a) => !/firefox|chrome/i.test(a.name)) || zips[0];
    const info = {
      current, latest, available: !!latest && isNewer(latest, current),
      url: j.html_url || `https://github.com/${UPDATE_REPO}/releases/latest`, zip: asset ? asset.browser_download_url : '',
      notes: String(j.body || '').slice(0, 4000), published: j.published_at || '', checked: Date.now(), dismissed: prev.dismissed || '',
    };
    await chrome.storage.local.set({ update: info });
    await setUpdateBadge(info);
    return Object.assign({ ok: true }, info);
  } catch (e) {
    const info = Object.assign({}, prev, { current, checked: Date.now(), error: String((e && e.message) || e) });
    if (prev.latest) info.available = isNewer(prev.latest, current); // 更新後に古い通知が残らないよう、手元の版と比べ直す
    await chrome.storage.local.set({ update: info });
    await setUpdateBadge(info);
    return Object.assign({ ok: false }, info);
  }
}
const scheduleUpdateCheck = () => { chrome.alarms.create('xdt-update', { delayInMinutes: 1, periodInMinutes: UPDATE_EVERY_MIN }); checkUpdate(false); };
chrome.runtime.onInstalled.addListener(scheduleUpdateCheck); // インストール・拡張機能の再読み込み時
chrome.runtime.onStartup.addListener(scheduleUpdateCheck); // ブラウザの起動時
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'xdt-update') checkUpdate(false); }); // 12時間ごと
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'checkUpdate') { checkUpdate(true).then(sendResponse); return true; }
  if (msg && msg.type === 'dismissUpdate') {
    chrome.storage.local.get('update', async (v) => {
      const u = Object.assign({}, v && v.update, { dismissed: msg.version || '' });
      await chrome.storage.local.set({ update: u });
      await setUpdateBadge(u);
      sendResponse({ ok: true });
    });
    return true;
  }
});

// ---- 右クリックメニュー: 選んだ文字を X で検索 / ミュートに追加 ----
// 項目が1つだけなら拡張機能名のフォルダにまとめられず直接並ぶ。「ミュートに追加」は x.com のページだけに出すので、
// x.com 以外では検索の1項目だけ(直接並ぶ)、x.com では2項目(拡張機能名のフォルダの中)になる。
const uiLang = (v) => (v === 'ja' || v === 'en' ? v : /^ja\b/i.test((chrome.i18n && chrome.i18n.getUILanguage && chrome.i18n.getUILanguage()) || '') ? 'ja' : 'en');
const X_PAGES = ['https://x.com/*', 'https://twitter.com/*'];
let ctxBusy = Promise.resolve();
function buildContextMenus() {
  if (!chrome.contextMenus) return;
  ctxBusy = ctxBusy.then(async () => {
    const s = await chrome.storage.sync.get({ ctxSearch: true, ctxMute: true, lang: 'auto' });
    const en = uiLang(s.lang) === 'en';
    await new Promise((r) => chrome.contextMenus.removeAll(() => { void chrome.runtime.lastError; r(); }));
    if (s.ctxSearch) chrome.contextMenus.create({ id: 'xdt-search', title: en ? 'Search X for "%s"' : '「%s」を X で検索', contexts: ['selection'] }, () => void chrome.runtime.lastError);
    if (s.ctxMute) chrome.contextMenus.create({ id: 'xdt-mute', title: en ? 'Add "%s" to Advanced mute' : '「%s」を高度なミュートに追加', contexts: ['selection'], documentUrlPatterns: X_PAGES }, () => void chrome.runtime.lastError);
  }).catch(() => {});
}
chrome.runtime.onInstalled.addListener(buildContextMenus);
chrome.runtime.onStartup.addListener(buildContextMenus);
chrome.storage.onChanged.addListener((ch, area) => { if (area === 'sync' && (ch.ctxSearch || ch.ctxMute || ch.lang)) buildContextMenus(); });
if (chrome.contextMenus) chrome.contextMenus.onClicked.addListener((info, tab) => {
  const text = String(info.selectionText || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  if (!text) return;
  if (info.menuItemId === 'xdt-search') {
    const url = 'https://x.com/search?q=' + encodeURIComponent(text) + '&src=typed_query';
    chrome.tabs.create(tab && tab.index != null ? { url, index: tab.index + 1, openerTabId: tab.id } : { url });
    return;
  }
  if (info.menuItemId === 'xdt-mute') {
    // ツールの「高度なミュート」(muteRules)に追加。正規表現や @ で始まる語として解釈されないよう、そのままの語句で足す
    const word = text.slice(0, 100);
    chrome.storage.sync.get({ muteRules: [], lang: 'auto' }, (v) => {
      const en = uiLang(v.lang) === 'en';
      const list = Array.isArray(v.muteRules) ? v.muteRules.slice() : [];
      const has = list.some((r) => String(typeof r === 'string' ? r : (r && r.t) || '').trim().toLowerCase() === word.toLowerCase());
      const toast = (m) => { if (tab && tab.id != null) chrome.tabs.sendMessage(tab.id, { type: 'xdtToast', text: m }, { frameId: 0 }, () => void chrome.runtime.lastError); };
      if (has) { toast(en ? `"${word}" is already muted` : `「${word}」はミュート済みです`); return; }
      list.push(word);
      if (JSON.stringify(list).length > 7000) { toast(en ? 'Mute list is full. Remove unused words in the settings.' : 'ミュートの保存容量の上限です。設定画面で不要な語句を削除してください'); return; }
      chrome.storage.sync.set({ muteRules: list }, () => toast(chrome.runtime.lastError ? (en ? 'Could not add to mute' : 'ミュートに追加できませんでした') : (en ? `Muted "${word}"` : `「${word}」をミュートに追加しました`)));
    });
  }
});