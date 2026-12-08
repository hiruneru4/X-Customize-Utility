// 追加機能(2026-12): 短縮URLの展開 / 文章のコピー / 新しいポストの案内を隠す / 投稿前の確認 / リンクを新しいタブで開く /
// 隠された返信を自動で開く / 「@○○として投稿」
(() => {
  'use strict';
  const XDT = window.XDT;
  if (!XDT || XDT.isHelper || XDT.c3) return;
  XDT.c3 = true;
  const S = XDT.S;
  const extras = (XDT.extras = XDT.extras || []);
  const t = (s) => (window.XI18N ? window.XI18N.t(s) : s);

  /* ---- 小さな通知(トースト) ---- */
  let toastEl = null, toastTimer = 0;
  XDT.toast = (msg) => {
    if (!document.body) return;
    if (!toastEl || !toastEl.isConnected) { toastEl = document.createElement('div'); toastEl.className = 'xdt-toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = msg; // 訳は呼び出し側で済ませる(ミュートした語句などを訳さないため)
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl && toastEl.classList.remove('on'), 1800);
  };

  /* ============================ ポストの文章 ============================ */
  const unesc = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  // 本文(長文ポストは全文)を、短縮URLを本来のURLに戻し、末尾のメディアのURLを除いて返す
  XDT.postText = (id, article) => {
    const rec = XDT.tweets.get(id);
    let s = rec && (rec.fullText || rec.text);
    if (s != null) {
      s = unesc(s);
      (rec.mediaLinks || []).forEach((u) => { s = s.split(u).join(''); });
      (rec.textUrls || []).forEach(([u, x]) => { s = s.split(u).join(x); });
      s = s.replace(/https:\/\/t\.co\/\w+/g, (u) => XDT.tco.get(u) || u).replace(/[ \t]+$/gm, '').trim();
      if (s) return s;
    }
    // データが無いときは画面の本文から(引用元の本文は含めない)
    const tt = article && Array.from(article.querySelectorAll('[data-testid="tweetText"]')).find((e) => !e.closest('[data-testid="quoteTweet"]'));
    if (!tt) return '';
    const parts = [];
    (function walk(n) {
      if (n.nodeType === 3) { parts.push(n.data); return; }
      if (n.nodeType !== 1) return;
      if (n.tagName === 'IMG') { parts.push(n.getAttribute('alt') || ''); return; } // 絵文字
      if (n.classList && n.classList.contains('xdt-tcou')) return;
      if (n.tagName === 'A' && n.dataset && n.dataset.xdtExp) { parts.push(n.dataset.xdtExp); return; }
      if (n.tagName === 'BR') { parts.push('\n'); return; }
      n.childNodes.forEach(walk);
    })(tt);
    return parts.join('').replace(/…$/, '').trim();
  };

  /* ============================ 短縮URL(t.co)の展開 ============================ */
  // X の本文のリンクは、画面に出ない部分も含めて本来のURLを文字として持っている(先頭の https:// と末尾の省略部分は非表示)
  const fromText = (a) => { const s = (a.textContent || '').trim().replace(/…$/, ''); return /^https?:\/\/[^\s…]+$/.test(s) ? s : ''; };
  const shortDisp = (u) => { let s = u.replace(/^https?:\/\//, '').replace(/^www\./, ''); try { s = decodeURI(s); } catch (e) {} return s; };
  function processLinks() {
    if (!S.linkExpand) return;
    document.querySelectorAll('a[href^="https://t.co/"],a[href^="http://t.co/"]').forEach((a) => {
      if (a.closest('.xdt-pop,.xdt-ppanel')) return;
      const href = a.getAttribute('href').replace(/^http:/, 'https:').replace(/[?#].*$/, '');
      const exp = XDT.tco.get(href) || fromText(a);
      if (!exp || /^https?:\/\/t\.co\//.test(exp)) return;
      a.dataset.xdtExp = exp;
      a.dataset.xdtTco = href;
      a.setAttribute('href', exp);
      if (!a.getAttribute('title')) a.setAttribute('title', exp);
    });
    // 本文・自己紹介・プロフィールのリンクは、省略せず本来のURLで表示する
    document.querySelectorAll('a[data-xdt-exp]').forEach((a) => {
      const inText = a.closest('[data-testid="tweetText"],[data-testid="UserDescription"],[data-testid="UserUrl"]');
      if (!inText) return;
      const disp = shortDisp(a.dataset.xdtExp);
      let sp = a.querySelector(':scope > .xdt-tcou');
      if (sp && sp.textContent === disp && a.dataset.xdtFull === '1') return;
      // 見た目の文字が URL でない(例: 文字に付いたリンク)ときは、表示はそのまま
      const raw = Array.from(a.childNodes).filter((n) => !(n.classList && n.classList.contains('xdt-tcou'))).map((n) => n.textContent).join('').trim();
      if (!/^(https?:\/\/)?[\w.-]+\.[a-z]{2,}([/?#]|…|$)/i.test(raw)) return;
      // 元の文字は font-size:0 で隠すので、文字の大きさは隠す前に測って覚えておく
      if (!a.dataset.xdtFs) a.dataset.xdtFs = getComputedStyle(a).fontSize;
      if (!sp) { sp = document.createElement('span'); sp.className = 'xdt-tcou'; a.appendChild(sp); }
      sp.style.fontSize = a.dataset.xdtFs;
      sp.textContent = disp;
      a.dataset.xdtFull = '1';
    });
  }
  extras.push(processLinks);
  // クリックしたとき、t.co を通さずに本来のURLを直接開く(X 側の処理より先に受け取る)
  window.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target instanceof Element && e.target.closest('a[data-xdt-exp]');
    if (!a || !S.linkExpand) return;
    e.preventDefault(); e.stopImmediatePropagation();
    window.open(a.dataset.xdtExp, '_blank', 'noopener,noreferrer');
  }, true);

  /* ============================ プロフィールへのリンクを新しいタブで開く ============================ */
  const RESERVED = /^(home|explore|notifications|messages|i|settings|search|compose|login|logout|signup|tos|privacy|jobs|about|account|bookmarks|lists|communities|premium|premium_sign_up|verified-choose|jf|hashtag|intent|share|download|following|followers|grok|topics|keyboard_shortcuts)$/i;
  window.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (!S.newTabProfile) return;
    const a = e.target instanceof Element && e.target.closest('a[href]');
    if (!a || a.closest('[class*="xdt-"]') || a.closest('nav,header[role="banner"],[data-testid="SideNav_AccountSwitcher_Button"],[role="tablist"]')) return;
    let u;
    try { u = new URL(a.getAttribute('href'), location.href); } catch (er) { return; }
    if (!/^https?:$/.test(u.protocol)) return;
    if (!/(^|\.)(x|twitter)\.com$/i.test(u.hostname) && u.origin !== location.origin) return;
    const m = u.pathname.match(/^\/([A-Za-z0-9_]{1,15})\/?$/);
    if (!m || RESERVED.test(m[1])) return;
    e.preventDefault(); e.stopImmediatePropagation();
    window.open(u.href, '_blank', 'noopener');
  }, true);

  /* ============================ 「新しいポストを表示」を出さない ============================ */
  const NEWPOSTS = /^([\d,.\s]+件の(新しい)?ポストを表示|新しいポストを表示|新しいポスト|Show [\d,.]+ (new )?posts?|New posts?)$/i;
  function processNewPosts() {
    const on = !!S.hideNewPosts;
    // タイムライン上部の「○件のポストを表示」(行) と、上に浮かぶ「新しいポスト」(アイコン付きの丸いボタン)
    document.querySelectorAll('[data-testid="primaryColumn"] [data-testid="cellInnerDiv"] [role="button"], [data-testid="primaryColumn"] [data-testid="cellInnerDiv"] button').forEach((b) => {
      if (!NEWPOSTS.test((b.textContent || '').replace(/\s+/g, ' ').trim())) return;
      const cell = b.closest('[data-testid="cellInnerDiv"]');
      if (cell && !cell.querySelector('article')) cell.classList.toggle('xdt-gone', on);
    });
    document.querySelectorAll('[data-testid="pillLabel"]').forEach((p) => {
      const host = p.closest('[role="button"],button') || p;
      host.classList.toggle('xdt-gone', on);
    });
    document.querySelectorAll('[data-testid="primaryColumn"] [role="button"][aria-label]').forEach((b) => {
      if (/^(新しいポスト|New posts?)/i.test(b.getAttribute('aria-label') || '') && !b.closest('article')) b.classList.toggle('xdt-gone', on);
    });
  }
  extras.push(processNewPosts);

  /* ============================ 隠された返信を自動で開く ============================ */
  const HIDDEN = /攻撃的な内容|スパムの可能性|offensive content|probable spam/i;
  let hidLast = 0;
  function processHiddenReplies() {
    if (!S.showHiddenReplies || !/\/status\/\d+/.test(location.pathname) || Date.now() - hidLast < 1200) return;
    const b = Array.from(document.querySelectorAll('[data-testid="primaryColumn"] [data-testid="cellInnerDiv"] [role="button"], [data-testid="primaryColumn"] [data-testid="cellInnerDiv"] button'))
      .find((x) => !x.dataset.xdtHid && !x.closest('article') && HIDDEN.test(x.textContent || ''));
    if (!b) return;
    b.dataset.xdtHid = '1'; hidLast = Date.now();
    b.click();
  }
  extras.push(processHiddenReplies);

  /* ============================ 投稿画面に「@○○として投稿」 ============================ */
  const myName = () => {
    const u = XDT.usersById && XDT.usersById.get(XDT.myId && XDT.myId());
    if (u && u.name) return u.name;
    const sw = document.querySelector('[data-testid="SideNav_AccountSwitcher_Button"]');
    const m = sw && (sw.textContent || '').match(/@([A-Za-z0-9_]{1,15})/);
    return m ? m[1] : '';
  };
  function processComposeAs() {
    const name = S.composeAs ? myName() : '';
    document.querySelectorAll('[data-testid="toolBar"]').forEach((tb) => {
      const root = tb.parentElement;
      if (!root) return;
      let el = root.querySelector(':scope > .xdt-as');
      if (!name) { if (el) el.remove(); return; }
      const txt = window.XI18N && window.XI18N.on() ? `Posting as @${name}` : `@${name} として投稿`;
      if (!el) { el = document.createElement('div'); el.className = 'xdt-as'; root.insertBefore(el, tb); }
      if (el.textContent !== txt) el.textContent = txt;
    });
    if (!name) document.querySelectorAll('.xdt-as').forEach((e) => e.remove());
  }
  extras.push(processComposeAs);

  /* ============================ 投稿前の確認 ============================ */
  let confirmEl = null;
  const SENDBTN = '[data-testid="tweetButton"],[data-testid="tweetButtonInline"]';
  const composeRoot = (el) => el.closest('[role="dialog"],[aria-modal="true"]') || el.closest('[data-testid="primaryColumn"]') || document;
  function closeConfirm() { if (confirmEl) { confirmEl.remove(); confirmEl = null; } }
  function askPost(btn) {
    closeConfirm();
    const root = composeRoot(btn);
    const eds = Array.from(root.querySelectorAll('[data-testid^="tweetTextarea_"][contenteditable="true"],[data-testid^="tweetTextarea_"] [contenteditable="true"]'));
    const text = eds.map((e) => (e.textContent || '').trim()).filter(Boolean).join('\n\n');
    const label = (btn.textContent || '').trim() || t('ポストする');
    const ov = document.createElement('div');
    ov.className = 'xdt-confirm';
    ov.innerHTML = `<div class="xdt-confirm-b" role="dialog" aria-modal="true"><b></b><div class="xdt-confirm-a"></div><div class="xdt-confirm-p"></div><div class="xdt-confirm-r"><button type="button" class="xdt-confirm-no"></button><button type="button" class="xdt-confirm-ok"></button></div></div>`;
    ov.querySelector('b').textContent = t('この内容で投稿しますか？');
    const nm = myName();
    ov.querySelector('.xdt-confirm-a').textContent = nm ? `@${nm}` : '';
    ov.querySelector('.xdt-confirm-p').textContent = text ? (text.length > 280 ? text.slice(0, 280) + '…' : text) : t('(文字なし)');
    ov.querySelector('.xdt-confirm-no').textContent = t('キャンセル');
    ov.querySelector('.xdt-confirm-ok').textContent = label;
    const stop = (e) => e.stopPropagation();
    ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); closeConfirm(); } stop(e); }, true);
    ov.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === ov || e.target.closest('.xdt-confirm-no')) { closeConfirm(); return; }
      if (e.target.closest('.xdt-confirm-ok')) {
        closeConfirm();
        if (!btn.isConnected) return;
        btn.dataset.xdtOk = '1';
        btn.click();
        setTimeout(() => { delete btn.dataset.xdtOk; }, 0);
      }
    });
    document.body.appendChild(ov);
    confirmEl = ov;
    ov.querySelector('.xdt-confirm-ok').focus();
  }
  window.addEventListener('click', (e) => {
    if (!S.postConfirm) return;
    const btn = e.target instanceof Element && e.target.closest(SENDBTN);
    if (!btn || btn.dataset.xdtOk === '1' || btn.getAttribute('aria-disabled') === 'true' || btn.disabled) return;
    e.preventDefault(); e.stopImmediatePropagation();
    askPost(btn);
  }, true);
  // Ctrl+Enter / ⌘+Enter での投稿にも確認を挟む
  window.addEventListener('keydown', (e) => {
    if (!S.postConfirm || e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || confirmEl) return;
    const ed = e.target instanceof Element && e.target.closest('[contenteditable="true"]');
    if (!ed || !ed.closest('[data-testid^="tweetTextarea_"]')) return;
    const btn = composeRoot(ed).querySelector(SENDBTN);
    if (!btn || btn.getAttribute('aria-disabled') === 'true') return;
    e.preventDefault(); e.stopImmediatePropagation();
    askPost(btn);
  }, true);

  /* ============================ 設定の切り替え時の後片付け ============================ */
  XDT.extraReset = () => {
    document.querySelectorAll('.xdt-as').forEach((e) => e.remove());
    if (!S.linkExpand) document.querySelectorAll('a[data-xdt-exp]').forEach((a) => {
      if (a.dataset.xdtTco) a.setAttribute('href', a.dataset.xdtTco);
      a.querySelectorAll(':scope > .xdt-tcou').forEach((s) => s.remove());
      if (a.getAttribute('title') === a.dataset.xdtExp) a.removeAttribute('title');
      delete a.dataset.xdtExp; delete a.dataset.xdtTco; delete a.dataset.xdtFull; delete a.dataset.xdtFs;
    });
    if (!S.postConfirm) closeConfirm();
  };

})();
