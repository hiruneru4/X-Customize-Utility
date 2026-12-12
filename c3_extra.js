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
    // (本文の目印 tweetText が無い表示でも、ポストの中の「URLの形の文字のリンク」なら対象にする。カードのリンクは除く)
    document.querySelectorAll('a[data-xdt-exp]').forEach((a) => {
      const inText = a.closest('[data-testid="tweetText"],[data-testid="UserDescription"],[data-testid="UserUrl"]')
        || (a.closest('article') && !a.closest('[data-testid^="card."]') && !a.querySelector('img,video,[data-testid]'));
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

  /* ============================ 右クリックメニューからの通知 ============================ */
  try {
    chrome.runtime.onMessage.addListener((msg) => {
      if (msg && msg.type === 'xdtToast' && window === window.top && msg.text) XDT.toast(String(msg.text));
    });
  } catch (e) {}

  /* ============================ 画像を切り取らずに表示 ============================ */
  // 画像の枠の中に全体を収める(はみ出す部分を切らない)。画像が1枚のポストは、枠の縦横比も画像に合わせる(縦長は 4:5 まで)
  const NOCROP_MAX = 125; // 枠の高さの上限(幅に対する %)
  function processNoCrop() {
    const on = !!S.noCrop;
    if (document.body.classList.contains('xdt-nocrop') !== on) document.body.classList.toggle('xdt-nocrop', on);
    if (!on) return;
    document.querySelectorAll('article').forEach((a) => {
      // ポスト本体と引用それぞれで、画像が1枚だけのときに枠の比率を合わせる
      const groups = new Map();
      a.querySelectorAll('[data-testid="tweetPhoto"]').forEach((p) => {
        if (p.closest('article') !== a) return;
        const k = p.closest('[data-testid="quoteTweet"]') || a;
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(p);
      });
      groups.forEach((ps) => {
        if (ps.length !== 1) return;
        const img = ps[0].querySelector('img');
        if (!img || !img.naturalWidth || !img.naturalHeight) return;
        // 縦横比の枠(padding-bottom の % で高さを決めている要素)を、写真から数段上までの間で探す
        let box = null, e = ps[0];
        for (let i = 0; i < 6 && e && e !== a && !box; i++, e = e.parentElement) {
          box = e.parentElement && Array.from(e.parentElement.children).find((c) => c !== e && /%/.test(c.style.paddingBottom || '') && !c.children.length);
        }
        if (!box) return;
        if (!box.dataset.xdtPb) box.dataset.xdtPb = box.style.paddingBottom;
        const want = Math.min(NOCROP_MAX, (img.naturalHeight / img.naturalWidth) * 100);
        if (!(Math.abs((parseFloat(box.style.paddingBottom) || 0) - want) < 0.05)) box.style.paddingBottom = want.toFixed(3) + '%';
      });
    });
  }
  extras.push(processNoCrop);
  const resetNoCrop = () => {
    document.body.classList.remove('xdt-nocrop');
    document.querySelectorAll('[data-xdt-pb]').forEach((b) => { b.style.paddingBottom = b.dataset.xdtPb; delete b.dataset.xdtPb; });
  };

  /* ============================ 画像の ALT(代替テキスト)を表示 ============================ */
  // ALT が無い画像の alt は「画像」「Image」などの決まった文字なので、それ以外を ALT として表示する
  const ALT_GENERIC = /^(画像|写真|Image|Photo|埋め込み動画|Embedded video|GIF)$/i;
  function processAlt() {
    const on = !!S.showAlt;
    document.querySelectorAll('article').forEach((a) => {
      const groups = new Map();
      if (on) a.querySelectorAll('[data-testid="tweetPhoto"] img[alt]').forEach((img) => {
        const ph = img.closest('[data-testid="tweetPhoto"]');
        if (!ph || ph.closest('article') !== a || ph.closest('.xdt-mgrid')) return;
        const k = ph.closest('[data-testid="quoteTweet"]') || a;
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push({ ph, alt: (img.getAttribute('alt') || '').trim() });
      });
      const keep = new Set();
      groups.forEach((list, k) => {
        if (!list.some((x) => x.alt && !ALT_GENERIC.test(x.alt))) return;
        // 全部の写真を含み、本文や名前は含まない一番外側の要素(=メディアの枠)の直後に置く
        let e = list[0].ph;
        while (e && !list.every((x) => e.contains(x.ph))) e = e.parentElement;
        while (e && e.parentElement && e.parentElement !== k && !e.parentElement.querySelector('[data-testid="tweetText"],[data-testid="User-Name"]')) e = e.parentElement;
        if (!e || e === k) return;
        const txt = list.map((x, i) => (x.alt && !ALT_GENERIC.test(x.alt) ? (list.length > 1 ? `ALT ${i + 1}: ` : 'ALT: ') + x.alt : '')).filter(Boolean).join('\n');
        let box = e.nextElementSibling && e.nextElementSibling.classList.contains('xdt-alt') ? e.nextElementSibling : null;
        if (!box) { box = document.createElement('div'); box.className = 'xdt-alt'; box.dir = 'auto'; e.after(box); }
        if (box.textContent !== txt) box.textContent = txt;
        keep.add(box);
      });
      a.querySelectorAll('.xdt-alt').forEach((b) => { if (!keep.has(b)) b.remove(); });
    });
  }
  extras.push(processAlt);

  /* ============================ 自分のポストの「おすすめ」残り時間 ============================ */
  // 公開コード(home-mixer)の MAX_POST_AGE = 48時間。これを過ぎたポストは「おすすめ」の候補から外れる
  const FY_MAX = 48 * 3600e3;
  const fmtLeft = (ms) => {
    const en = window.XI18N && window.XI18N.on();
    if (ms < 3600e3) { const m = Math.max(1, Math.floor(ms / 60e3)); return en ? `For You: ${m}m left` : `おすすめ 残り${m}分`; }
    const h = Math.floor(ms / 3600e3); return en ? `For You: ${h}h left` : `おすすめ 残り${h}時間`;
  };
  function processFyLeft() {
    const on = !!S.fyLeft, me = on && XDT.myId && XDT.myId();
    document.querySelectorAll('article').forEach((a) => {
      let sp = a.querySelector('.xdt-fyl');
      const info = me && XDT.articleInfo && XDT.articleInfo(a);
      const rec = info && XDT.tweets.get(info.id);
      const left = rec && rec.authorId === me && !rec.rt ? FY_MAX - (Date.now() - XDT.snowTime(info.id)) : -1;
      if (!(left > 0)) { if (sp) sp.remove(); return; }
      const tl = Array.from(a.querySelectorAll('a[href*="/status/"] time')).map((t) => t.closest('a')).find((l) => l && (l.getAttribute('href') || '').indexOf('/status/' + info.id) !== -1 && !l.closest('[data-testid="quoteTweet"]'));
      if (!tl) { if (sp) sp.remove(); return; }
      if (!sp) { sp = document.createElement('span'); sp.className = 'xdt-fyl'; }
      if (sp.previousSibling !== tl) tl.after(sp);
      const txt = fmtLeft(left);
      if (sp.textContent !== txt) { sp.textContent = txt; sp.title = t('自分のポストが「おすすめ」に出る候補になれるのは、投稿から48時間までです(X の公開コードの MAX_POST_AGE)。'); }
    });
  }
  extras.push(processFyLeft);

  /* ============================ 投稿画面の情報(文字数・前のポストからの時間・注意) ============================ */
  // 文字数: X の数え方(twitter-text v3)。全角などは2、URL は長さに関係なく23、絵文字は2。上限は 280(Premium は長文可)
  const URL_RE = /(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s]*)?/gi;
  const w1 = (cp) => (cp <= 4351) || (cp >= 8192 && cp <= 8205) || (cp >= 8208 && cp <= 8223) || (cp >= 8242 && cp <= 8247);
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  function xLength(text) {
    let s = String(text || '').normalize('NFC'), n = 0;
    s = s.replace(URL_RE, (u) => { if (!/^https?:\/\//i.test(u) && !/\.(com|net|org|jp|io|co|me|ly|be|tv|gg|app|dev|info|xyz)(\/|$)/i.test(u)) return u; n += 23; return ' '.repeat(0); });
    const parts = seg ? Array.from(seg.segment(s), (x) => x.segment) : Array.from(s);
    for (const g of parts) {
      if (/\p{Extended_Pictographic}/u.test(g)) { n += 2; continue; }
      for (const ch of g) n += w1(ch.codePointAt(0)) ? 1 : 2;
    }
    return n;
  }
  XDT.xLength = xLength;
  // おねだり(返信・リポスト・いいね・クリックを頼む)の言い回し。X は PROMOTES_REPLIES / SHARES / CLICKS のラベルで、その分の点数を0にする
  const BAIT = [
    /(RT|ＲＴ|リツイート|リポスト|拡散)(して|お願い|希望|求む|よろしく|頼む|ください)/i, /(いいね|ふぁぼ|ファボ)(して|お願い|ください|ちょうだい|よろしく|押して)/,
    /(リプ|リプライ|返信|コメント)(して|お願い|ください|ちょうだい|待って|よろしく|で教えて)/, /(引用|シェア)(して|お願い|ください)/,
    /(リンク|URL)(を)?(踏んで|クリックして|タップして|見て)/, /(プロフ|固定)(を)?(見て|チェック)/,
    /\b(like|rt|retweet|repost|share)\s+(this\s+)?if\b/i, /\b(reply|comment)\s+(with|below|if)\b/i, /\b(retweet|repost|share)\s+(this|please)\b/i, /\b(click|tap)\s+(the\s+)?link\b/i, /\bcopy\s+(this|the)\s+link\b/i,
  ];
  const HASH_RE = /(^|[\s　])[#＃][^\s#＃　]+/g;
  // 自分の直近のポスト(このページで読み込んだ分。リポストは除く)の時刻
  function myLastPostTime() {
    const me = XDT.myId && XDT.myId();
    if (!me || !XDT.tweets) return 0;
    let best = 0;
    XDT.tweets.forEach((r) => { if (r && r.authorId === me && !r.rt && r.id) { const tm = XDT.snowTime(r.id); if (tm > best && tm <= Date.now() + 60e3) best = tm; } });
    return best;
  }
  const fmtAgo = (ms) => {
    const en = window.XI18N && window.XI18N.on(), m = Math.floor(ms / 60e3);
    if (m < 60) return en ? `${m}m` : `${m}分`;
    const h = Math.floor(m / 60); if (h < 48) return en ? `${h}h ${m % 60}m` : `${h}時間${m % 60 ? (m % 60) + '分' : ''}`;
    return en ? `${Math.floor(h / 24)}d` : `${Math.floor(h / 24)}日`;
  };
  function processComposeInfo() {
    const any = S.composeCount || S.composeGap || S.composeBait;
    document.querySelectorAll('[data-testid="toolBar"]').forEach((tb) => {
      const root = tb.parentElement;
      if (!root) return;
      let el = root.querySelector(':scope > .xdt-cinfo');
      const box = composeRoot(tb);
      const eds = any ? Array.from(box.querySelectorAll('[data-testid^="tweetTextarea_"][contenteditable="true"],[data-testid^="tweetTextarea_"] [contenteditable="true"]')).filter((e, i, arr) => !arr.some((o) => o !== e && o.contains(e))) : [];
      if (!eds.length) { if (el) el.remove(); return; }
      const texts = eds.map((e) => (e.innerText || e.textContent || '').replace(/​/g, '').trim());
      const items = [];
      if (S.composeCount) {
        texts.forEach((s, i) => {
          const n = xLength(s);
          items.push([n > 280 ? 'bad' : n > 260 ? 'warn' : 'ok', (eds.length > 1 ? `${i + 1}: ` : '') + `${n}/280`, t('X の数え方での文字数(全角・絵文字は2、URLは23)。280を超える長文は Premium のみ投稿できます。')]);
        });
      }
      if (S.composeGap) {
        const last = myLastPostTime();
        if (last) {
          const ago = Date.now() - last;
          const en = window.XI18N && window.XI18N.on();
          items.push([ago < 3600e3 ? 'warn' : 'ok', en ? `Last post: ${fmtAgo(ago)} ago` : `前の自分のポストから ${fmtAgo(ago)}`, t('同じ人のポストが同じ「おすすめ」に並ぶと、2件目以降は評価が下がります(2件目 62.5%・3件目 43.75%…最低25%。X の公開コード)。間を空けると重なりにくくなります。前のポストの時刻は、このページで読み込んだ自分のポストから求めています。')]);
        }
      }
      if (S.composeBait) {
        const all = texts.join('\n');
        const hit = BAIT.map((re) => (all.match(re) || [])[0]).filter(Boolean);
        if (hit.length) items.push(['bad', t('⚠ おねだり表現') + `「${hit[0]}」`, t('「RTして」「返信して」「リンクを踏んで」のようなお願いは、X のラベル(PROMOTES_REPLIES / SHARES / CLICKS)の対象になり、付くと返信・共有・クリックの分の点数が0になります。')]);
        const tags = (all.match(HASH_RE) || []).length;
        if (tags >= 3) items.push(['warn', t('⚠ ハッシュタグ') + ` ${tags}`, t('ハッシュタグは「おすすめ」の点数には加算されません。付けすぎるとスパムのように見えやすくなります。')]);
      }
      if (!items.length) { if (el) el.remove(); return; }
      if (!el) { el = document.createElement('div'); el.className = 'xdt-cinfo'; root.insertBefore(el, tb); }
      const sig = JSON.stringify(items);
      if (el.dataset.sig === sig) return;
      el.dataset.sig = sig;
      el.textContent = '';
      items.forEach(([lv, txt, tip]) => { const c = document.createElement('span'); c.className = 'xdt-ci xdt-ci-' + lv; c.textContent = txt; c.title = tip; el.appendChild(c); });
    });
    if (!any) document.querySelectorAll('.xdt-cinfo').forEach((e) => e.remove());
  }
  extras.push(processComposeInfo);
  // 入力のたびに表示を更新する(入力欄の文字の変化は、ふだんの再適用では拾いにくいため)
  document.addEventListener('input', (e) => {
    if (!(S.composeCount || S.composeBait) || !(e.target instanceof Element) || !e.target.closest('[data-testid^="tweetTextarea_"]')) return;
    try { processComposeInfo(); } catch (er) {}
  }, true);

  /* ============================ スレッドで「投稿者の返信だけ表示」 ============================ */
  let aoPath = '', aoOn = false;
  function processAuthorOnly() {
    const m = location.pathname.match(/^\/([A-Za-z0-9_]{1,15})\/status\/(\d+)\/?$/);
    if (location.pathname !== aoPath) { aoPath = location.pathname; aoOn = false; }
    const bars = document.querySelectorAll('.xdt-ao');
    if (!S.authorOnly || !m) {
      bars.forEach((b) => b.remove());
      document.querySelectorAll('.xdt-aoh').forEach((c) => c.classList.remove('xdt-aoh'));
      return;
    }
    const author = m[1].toLowerCase(), id = m[2];
    const col = document.querySelector('[data-testid="primaryColumn"]');
    if (!col) return;
    const focal = Array.from(col.querySelectorAll('article')).find((a) => { const i = XDT.articleInfo && XDT.articleInfo(a); return i && i.id === id && !a.closest('[data-testid="quoteTweet"]'); });
    const fcell = focal && focal.closest('[data-testid="cellInnerDiv"]');
    if (fcell) {
      let bar = fcell.querySelector('.xdt-ao');
      bars.forEach((b) => { if (b !== bar) b.remove(); });
      if (!bar) {
        bar = document.createElement('div'); bar.className = 'xdt-ao';
        const btn = document.createElement('button'); btn.type = 'button';
        btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); aoOn = !aoOn; processAuthorOnly(); });
        bar.appendChild(btn);
        fcell.appendChild(bar);
      }
      const b = bar.firstChild, label = aoOn ? t('すべての返信を表示') : t('投稿者の返信だけ表示');
      if (b.textContent !== label) b.textContent = label;
      b.classList.toggle('on', aoOn);
    }
    // 中心のポストより下の返信のうち、投稿者以外のものを隠す(返信の続きを読み込むボタンなど、ポストでない行は残す)
    let after = !fcell; // 中心のポストが画面外で読み込まれていないとき(下までスクロールしたとき)は、見えている行はすべて返信
    col.querySelectorAll('[data-testid="cellInnerDiv"]').forEach((c) => {
      if (c === fcell) { after = true; c.classList.remove('xdt-aoh'); return; }
      let hide = false;
      if (aoOn && after) {
        const art = c.querySelector('article');
        const i = art && XDT.articleInfo && XDT.articleInfo(art);
        hide = !!(art && (!i || i.author.toLowerCase() !== author));
      }
      if (c.classList.contains('xdt-aoh') !== hide) c.classList.toggle('xdt-aoh', hide);
    });
  }
  extras.push(processAuthorOnly);

  /* ============================ 設定の切り替え時の後片付け ============================ */
  XDT.extraReset = () => {
    document.querySelectorAll('.xdt-as').forEach((e) => e.remove());
    if (!S.noCrop) resetNoCrop();
    if (!S.showAlt) document.querySelectorAll('.xdt-alt').forEach((e) => e.remove());
    if (!S.fyLeft) document.querySelectorAll('.xdt-fyl').forEach((e) => e.remove());
    document.querySelectorAll('.xdt-cinfo').forEach((e) => e.remove());
    if (!S.linkExpand) document.querySelectorAll('a[data-xdt-exp]').forEach((a) => {
      if (a.dataset.xdtTco) a.setAttribute('href', a.dataset.xdtTco);
      a.querySelectorAll(':scope > .xdt-tcou').forEach((s) => s.remove());
      if (a.getAttribute('title') === a.dataset.xdtExp) a.removeAttribute('title');
      delete a.dataset.xdtExp; delete a.dataset.xdtTco; delete a.dataset.xdtFull; delete a.dataset.xdtFs;
    });
    if (!S.postConfirm) closeConfirm();
  };

})();
