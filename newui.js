// X の新しいUI(2026-12〜。data-testid が無く、データを Relay で持つ画面)への対応。ページ本体(MAINワールド)で動作。
//  (1) 画面の部品に、今のUIと同じ目印(data-testid)を付ける → c1〜c3 の処理がそのまま使える
//  (2) Relay の保管庫から、表示中のポスト・プロフィールのデータを読み、GraphQL と同じ形にして c1 へ渡す
// 今のUI(#react-root がある画面)では何もしない。
(() => {
  if (window.__xdtNewUi) return;
  window.__xdtNewUi = true;
  if (window.top !== window && !/[?&]xdt=1(&|$)/.test(location.search)) return;

  // c1 へ渡す。postMessage と違ってその場で届くので、画面に描かれる前に反映が終わる
  const send = (m) => { try { document.dispatchEvent(new CustomEvent('xdt-nu', { detail: JSON.stringify(m) })); } catch (e) {} };
  const html = () => document.documentElement;
  const txt = (el) => ((el && el.textContent) || '').trim();

  let isNew = false, isOld = false;
  function detect() {
    if (isNew || isOld) return isNew;
    if (document.getElementById('react-root')) { isOld = true; return false; }
    isNew = !!document.querySelector('[data-app-frame],link[href*="/x-web/"],script[src*="/x-web/"]');
    return isNew;
  }

  /* ---------------- React ---------------- */
  let fiberKey = null;
  function fiberOf(el) {
    if (!el) return null;
    if (!fiberKey || !(fiberKey in el)) { const k = Object.keys(el).find((x) => x.indexOf('__reactFiber$') === 0); if (!k) return null; fiberKey = k; }
    return el[fiberKey];
  }
  // React が画面全体の引き継ぎを終えたか(印が見つからないときは、終わったものとして時間だけで判断する)
  function hydrating() {
    try { const k = Object.keys(document).find((x) => x.indexOf('__reactContainer$') === 0), st = k && document[k].stateNode.current.memoizedState; return !!(st && st.isDehydrated === true); } catch (e) { return false; }
  }
  // サーバーが作った画面を React が引き継ぐ前に手を加えると画面が作り直されるので、引き継ぎから少し待ってから触る。
  // 待つのは、ページを開いた直後と、引き継がれる前の状態を一度でも見た要素だけ。後から React が作った要素は最初から触ってよい
  const seenAt = new WeakMap(), bareAt = new WeakMap(), WAIT = 400;
  let ready = false; // ページを開いたときの準備が終わった
  function settled(el) {
    if (!el) return false;
    const now = Date.now();
    if (!fiberOf(el)) {
      if (!bareAt.has(el)) bareAt.set(el, now);
      if (now - bareAt.get(el) < 15000) again(100); // 引き継がれても画面は変化しないので、自分で見に行く
      return false;
    }
    let t = seenAt.get(el);
    if (t === undefined) seenAt.set(el, (t = ready && !bareAt.has(el) ? 0 : now));
    if (now - t >= WAIT) return true;
    again(WAIT - (now - t) + 5);
    return false;
  }

  /* ---------------- (1) 目印 ---------------- */
  let changed = 0;
  const attr = (el, k, v) => { if (el && el.getAttribute(k) !== v) { el.setAttribute(k, v); changed++; } };
  const tag = (el, v) => attr(el, 'data-testid', v);
  const ui = (el, v) => attr(el, 'data-xdt-ui', v);
  const icon = (root, re) => Array.from(root.querySelectorAll('svg')).filter((s) => { const u = s.querySelector('use'); return re.test((u && u.getAttribute('href')) || '') || re.test('#' + (s.getAttribute('data-icon') || '')); });
  const snow = (id) => { try { const n = BigInt(id); return n > 30000000000n ? new Date(Number((n >> 22n) + 1288834974657n)).toISOString() : ''; } catch (e) { return ''; } };
  const POST = /^\/([A-Za-z0-9_]{1,15})\/status\/(\d+)\/?$/;
  const MINE = '.xdt-tbadges,.xdt-view,.xdt-mgrid,.xdt-full,.xdt-alt,.xdt-ppanel,.xdt-relb,.xdt-rel'; // 拡張機能が足した表示
  const isAvatar = (el) => !!el.querySelector('img[src*="profile_images"][alt^="@"]');
  // 引用(埋め込み)の枠の中の article か
  const inQuote = (art, up) => { const q = art.closest('[data-slot="embedded-tweet-frame"]'); return !!(q && up.contains(q)); };
  // リポストの外枠 = 「○○さんがリポストしました」の行と、本体のポスト(引用ではない article)をすぐ下に持つ article。
  // 本体のほうをポストとして扱う(外枠をポストにすると、ボタンや名前が入れ子の中にあって見つからない)
  const innerOf = (art) => Array.from(art.children).find((x) => x.tagName === 'ARTICLE' && !inQuote(x, art)) || null;
  // 前の版が付けた目印を外す(外枠・通知の行はポストではない)
  const untag = (el) => {
    if (el.hasAttribute('data-xdt-post')) { el.removeAttribute('data-xdt-post'); changed++; }
    if (el.getAttribute('data-testid') === 'tweet') { el.removeAttribute('data-testid'); changed++; }
  };

  // ポスト(または引用の中のポスト)が誰のどのポストか
  function postOf(art, own, top) {
    const outer = top ? null : art.parentElement && art.parentElement.closest('article');
    const w = art.closest('[data-href*="/status/"]');
    const m = w && (!outer || outer.contains(w)) && (w.getAttribute('data-href') || '').match(POST);
    if (m) return { author: m[1], id: m[2] };
    if (outer) return null;
    const ls = own('a[href*="/status/"]').map((a) => (a.getAttribute('href') || '').match(POST)).filter(Boolean);
    const pg = (location.pathname.match(/\/status\/(\d+)/) || [])[1];
    const l = ls.find((x) => x[2] === pg) || ls[ls.length - 1];
    return l ? { author: l[1], id: l[2] } : null;
  }
  // 名前と @ を含み、アイコン・本文・メニューは含まない一番外側の要素(=名前の行)
  function nameBox(art, own) {
    let e = own('span[dir="ltr"]').find((s) => /^@[A-Za-z0-9_]{1,15}$/.test(txt(s)));
    if (!e) return null;
    for (let i = 0; i < 12; i++) {
      const p = e.parentElement;
      if (!p || p === art || isAvatar(p) || p.querySelector('[data-post-avatar],[data-slot="xds-menu-trigger"],div[dir="auto"][lang],[role="group"],img[src*="/media/"]')) break;
      e = p;
    }
    return e;
  }
  const BTN_ACT = '[data-engagement-action="reply"],[data-engagement-action="retweet"],[data-engagement-action="like"],[data-engagement-action="bookmark"],[data-engagement-action="share"]';
  const ACT = { reply: ['reply', 'reply'], retweet: ['retweet', 'unretweet'], like: ['like', 'unlike'], bookmark: ['bookmark', 'removeBookmark'] };
  // ポストの詳細では、返信欄がポストと同じ枠に入っている。縦線が返信欄の横まで伸びないよう、枠の下から返信欄の上端までの高さを渡す(線は content.css)
  const cutRow = new WeakMap(); // 枠 → 返信欄の行
  const measureCut = (w) => {
    const row = cutRow.get(w);
    if (!row || !row.isConnected || !w.contains(row)) return;
    const b = w.getBoundingClientRect(), wide = [row, ...row.querySelectorAll('div,form')].filter((x) => { const r = x.getBoundingClientRect(); return r.height > 0 && r.left <= b.left + 2; });
    const edge = wide.find((x) => parseFloat(getComputedStyle(x).borderTopWidth) > 0) || wide[0] || row; // 返信欄の上の区切り線
    const v = Math.max(0, Math.round(b.bottom - edge.getBoundingClientRect().top)) + 'px';
    if (b.height && w.style.getPropertyValue('--xdt-cut') !== v) w.style.setProperty('--xdt-cut', v);
  };
  const cutRo = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver((es) => es.forEach((e) => { const w = e.target.closest('[data-xdt-cut]'); if (w) measureCut(w); }));
  function setCut(w, form, group) {
    let row = form && group && !form.contains(group) ? form : null;
    while (row && row.parentElement && row.parentElement !== w && !row.parentElement.contains(group)) row = row.parentElement;
    if (!row) { if (w.hasAttribute('data-xdt-cut')) { w.removeAttribute('data-xdt-cut'); w.style.removeProperty('--xdt-cut'); cutRow.delete(w); } return; }
    if (cutRow.get(w) !== row) { cutRow.set(w, row); if (cutRo) cutRo.observe(row); }
    attr(w, 'data-xdt-cut', '1');
    measureCut(w);
  }
  function tagPost(art) {
    if (!settled(art)) return null;
    const up = art.parentElement && art.parentElement.closest('article');
    if (!up && innerOf(art)) { untag(art); ui(art, 'wrap'); return null; } // リポストの外枠
    const top = !up || innerOf(up) === art; // 一覧の1件(リポストの本体を含む)。false = 引用の中
    const own = (sel) => Array.from(art.querySelectorAll(sel)).filter((e) => e.closest('article') === art);
    let group = own('[role="group"]').find((g) => g.querySelector(BTN_ACT) && !g.querySelector('[id$="-author"],[data-post-avatar],[id$="-attachments"]'));
    if (!group) { // 返信・リポスト・いいねがどれも0件のポストは、ボタンの並びに role="group" が付かない(=判定などが出なかった)。並びの枠を探して付ける
      const acts = own(BTN_ACT);
      let g = acts.length >= 2 ? acts[0].parentElement : null;
      while (g && g !== art && !acts.every((x) => g.contains(x))) g = g.parentElement;
      // 名前・アイコン・本文・画像を含む枠は、ボタンの並びではない(ここに判定を入れると表示が崩れる)
      if (g && g !== art && !g.querySelector('[id$="-author"],[data-post-avatar],[id$="-attachments"],[id$="-text"]')) { attr(g, 'role', 'group'); group = g; }
    }
    // 通知の「○○さんがいいねしました」などの行: ボタンも投稿者の行も無い。ポストとしては扱わず、アイコンにだけ目印を付ける
    if (top && !group && !own('[id$="-author"]').length) { tagNotif(art, own); return null; }
    const p = postOf(art, own, top);
    if (!p) return null;
    if (group && !settled(group)) return null;
    if (top) {
      tag(art, 'tweet');
      const cell = art.closest('li');
      if (cell) tag(cell, 'cellInnerDiv');
      // 左の縦線を引く枠 = 余白も含めてポスト1件だけを包む、一番外側の要素。
      // ポストの詳細・画像を開いた画面では、一番外側が大きさを持たない要素(display: contents)で線が描かれないので、その内側にする
      let w = art.closest('[data-href]') || art;
      while (cell && w.parentElement && w.parentElement !== cell && cell.contains(w.parentElement) && Array.from(w.parentElement.querySelectorAll('article')).every((x) => art.contains(x))) w = w.parentElement;
      while (w !== art && getComputedStyle(w).display === 'contents') w = Array.from(w.children).find((x) => x.contains(art));
      // 枠が変わったとき(あとから返信が同じ行に入ったなど)に、前の枠の目印を残さない(隣のポストまで線が伸びたり、線が2本になったりする)
      for (let e = art; e && cell && e !== cell; e = e.parentElement) if (e !== w && e.getAttribute('data-xdt-ui') === 'post') { e.removeAttribute('data-xdt-ui'); changed++; }
      if (w !== art) { ui(w, 'post'); setCut(w, own('form,textarea,[contenteditable="true"]')[0], group); }
    } else { const q = art.closest('[data-slot="embedded-tweet-frame"]'); if (q && up.contains(q)) tag(q, 'quoteTweet'); }
    // 本文
    const body = own('div[dir="auto"][lang]')[0] || (own('[id$="-text"]')[0] || {}).parentElement;
    tag(body, 'tweetText');
    if (body && body.parentElement) {
      const more = Array.from(body.parentElement.querySelectorAll('a,button')).find((b) => b.closest('article') === art && /^(さらに表示|もっと見る|続きを読む|Show more|Read more)$/i.test(txt(b)));
      tag(more, 'tweet-text-show-more-link');
    }
    // 名前・認証バッジ・鍵・アイコン
    const nb = nameBox(art, own);
    tag(nb, 'User-Name');
    if (nb) {
      badges(nb);
      icon(nb, /^#icon-(lock|protected)/).forEach((s) => tag(s, 'icon-lock'));
    }
    const av = own('.x-avatar')[0];
    if (av && av.parentElement && av.parentElement.children.length === 1) tag(av.parentElement, 'UserAvatar-Container-' + p.author);
    // 日時と、ポスト詳細の「○回表示」
    const links = own('a[href*="/status/"]').filter((a) => { const m = (a.getAttribute('href') || '').match(POST); return m && m[2] === p.id && !a.closest(MINE) && txt(a); });
    const views = links.find((a) => /表示回数|件の表示|\bviews?\b/i.test(txt(a)));
    const time = links.find((a) => /-time$/.test(a.id)) || links.find((a) => a !== views && a.getAttribute('tabindex') !== '-1');
    if (time) { ui(time, 'time'); const d = snow(p.id); if (d) attr(time, 'data-xdt-dt', d); }
    ui(views, 'view');
    // …メニュー
    own('button[data-slot="xds-menu-trigger"]').forEach((b) => { if (icon(b, /^#icon-more-dots/).length) tag(b, 'caret'); });
    // 画像・動画
    own('[role="group"]').forEach((g) => { if (g !== group && g.querySelector('video,img') && !g.querySelector(BTN_ACT)) tag(g, 'videoPlayer'); });
    own('[data-slot="xds-context-menu-trigger"]').forEach((t) => { if (t.querySelector('img') && !t.querySelector('video') && !t.closest('[data-testid="videoPlayer"]')) tag(t, 'tweetPhoto'); });
    // 返信・リポスト・いいね・表示回数・ブックマーク
    if (group) group.querySelectorAll('[data-engagement-action]').forEach((c) => {
      const k = c.getAttribute('data-engagement-action'), b = c.matches('button,a') ? c : c.querySelector('button,a');
      if (!b) return;
      if (ACT[k]) tag(b, ACT[k][b.getAttribute('aria-pressed') === 'true' ? 1 : 0]);
      else if (icon(b, /^#icon-bar-chart/).length) ui(b, 'view');
      else return;
      tag(b.querySelector('span[dir="ltr"]'), 'app-text-transition-container');
    });
    attr(art, 'data-xdt-post', p.author + '/' + p.id); // c2・c3 はこれを見て処理を始めるので、最後に付ける
    return p;
  }

  function tagNotif(art, own) {
    untag(art);
    ui(art, 'notif');
    const cell = art.closest('li');
    if (cell) tag(cell, 'cellInnerDiv');
    own('.x-avatar').forEach((av) => {
      const a = av.parentElement, m = a && a.tagName === 'A' && a.children.length === 1 && (a.getAttribute('href') || '').match(/^(?:https:\/\/(?:x|twitter)\.com)?\/([A-Za-z0-9_]{1,15})\/?$/);
      if (m) tag(a, 'UserAvatar-Container-' + m[1]);
    });
  }
  // 認証バッジ(「認証を受ける」ボタンの中の絵は除く)
  function badges(root) { icon(root, /^#icon-verified/).forEach((s) => { if (!s.closest('a[href*="premium"]')) tag(s.closest('[role="button"]') || s, 'icon-verified'); }); }

  /* ---- 左のメニュー・右の欄・一覧の行 ---- */
  const PORTAL = '[data-base-ui-portal]'; // メニュー・ダイアログ・ホバーカードが入る場所(今のUIの #layers にあたる)
  const VIEWER = PORTAL + ' [role="dialog"][data-slot="xds-modal-surface"]'; // 画像を開いた画面など(ポストの一覧 li[data-index] を持つものだけ扱う)
  function tagFrame(main) {
    const side = document.querySelector('[data-app-frame-nav]'), nav = side && side.querySelector('nav');
    if (nav && settled(nav)) {
      ui(side, 'side'); ui(nav, 'nav');
      Array.from(nav.querySelectorAll('a[aria-label]')).forEach((a) => { if (/^(プロフィール|Profile)$/i.test(a.getAttribute('aria-label'))) tag(a, 'AppTabBar_Profile_Link'); });
      tag(document.getElementById('sidebar-compose-post'), 'SideNav_NewTweet_Button');
      tag(Array.from(side.querySelectorAll('button[aria-haspopup="menu"]')).find((b) => /@[A-Za-z0-9_]{1,15}/.test(txt(b)) && !nav.contains(b)) || side.querySelector('button[aria-label="アカウントメニュー"],button[aria-label="Account menu"]'), 'SideNav_AccountSwitcher_Button');
    }
    const aside = document.querySelector('[data-app-frame] aside');
    if (aside && !main.contains(aside) && settled(aside)) tag(aside, 'sidebarColumn');
    main.querySelectorAll('ul > li[data-index]').forEach((li) => { if (settled(li)) tag(li, 'cellInnerDiv'); });
    // 上に浮かぶ「新しいポスト」
    main.querySelectorAll('[data-top-chrome-follow] button').forEach((b) => tag(b, 'pillLabel'));
  }
  // フォローのボタンの読み上げ文(「@○○さんをフォロー」など)から、相手と種類を調べる
  function followKind(l) {
    const m = l.match(/@([A-Za-z0-9_]{1,15})/);
    if (!m) return null;
    const k = /リクエスト|request/i.test(l) ? '-cancel' : /ブロック|block/i.test(l) ? (/解除|unblock/i.test(l) ? '-unblock' : '') : !/フォロー|follow/i.test(l) ? '' : /解除|しています|unfollow|following/i.test(l) ? '-unfollow' : '-follow';
    return k ? { name: m[1], kind: k } : null;
  }
  // 拡張機能が足した表示(関係など)を除いた文字。名前の照合に使う
  const ownTxt = (e) => { if (!e.querySelector('[class*="xdt-"]')) return txt(e); const c = e.cloneNode(true); c.querySelectorAll('[class*="xdt-"]').forEach((x) => x.remove()); return txt(c); };
  // 「おすすめユーザー」・フォロワー一覧などの行と、アイコンに乗せたときのカード
  function tagUsers(main) {
    const names = new Set();
    document.querySelectorAll('button[aria-label*="@"]').forEach((b) => {
      if (b.closest('article')) return;
      const f = followKind(b.getAttribute('aria-label') || '');
      if (!f || !settled(b)) return;
      let row = b.parentElement;
      for (let i = 0; i < 10 && row; i++, row = row.parentElement) {
        // ポストを含むところまで上がったら、ユーザーの行ではない(一覧全体を1人の行と間違えると、目印の書き換えが止まらなくなる)
        if (row === main || row === document.body || row.querySelector('article')) return;
        if (row.querySelector('.x-avatar') && Array.from(row.querySelectorAll('[dir="ltr"]')).some((s) => ownTxt(s).toLowerCase() === '@' + f.name.toLowerCase())) break;
      }
      if (!row || row.querySelector('h1')) return; // h1 があるのはプロフィールの上の部分
      const id = userIds.get(f.name.toLowerCase()) || '0';
      tag(b, id + f.kind);
      names.add(f.name.toLowerCase());
      const card = !b.closest('[role="menu"],[role="dialog"]') && b.closest(PORTAL) ? b.closest('[class*="w-[324px]"]') || row : null;
      tag(card || row, card ? 'HoverCard' : 'UserCell');
      const box = card || row, av = box.querySelector('.x-avatar');
      if (av && av.parentElement && av.parentElement.children.length === 1) tag(av.parentElement, 'UserAvatar-Container-' + f.name);
      badges(box);
      icon(box, /^#icon-(lock|protected)/).forEach((s) => tag(s, 'icon-lock'));
      box.querySelectorAll('span,div').forEach((e) => { if (!e.children.length && /^(フォローされています|Follows you)$/i.test(txt(e))) tag(e, 'userFollowIndicator'); });
    });
    return names;
  }
  /* ---- 投稿画面 ---- */
  function tagComposer() {
    const seenForms = new Set();
    document.querySelectorAll('[data-truncated-list],[data-composer]').forEach((el) => {
      const form = el.closest('form') || el.closest('[data-composer]');
      if (!form || seenForms.has(form) || !settled(el)) return;
      seenForms.add(form);
      const ta = form.querySelector('textarea,[contenteditable="true"]');
      if (!ta) return;
      let list = form.querySelector('[data-truncated-list]');
      const send = (r) => Array.from(r.querySelectorAll('button[data-slot="xds-button"]')).filter((b) => !(list && list.contains(b)) && !b.hasAttribute('aria-haspopup') && !b.getAttribute('aria-label') && txt(b)).pop();
      let tb = null;
      if (list) {
        // ツールバー = アイコンの並びと投稿ボタンの両方を含む一番内側の要素
        tb = list.parentElement;
        while (tb && tb !== form && !tb.contains(ta) && !send(tb)) tb = tb.parentElement;
      } else {
        // ポストの詳細の返信欄など: アイコン(メディア・GIF・絵文字など、名前の付いたボタン)が並ぶ要素をツールバーにする(投稿ボタンは別の列にある)
        const sb = send(form), icons = Array.from(form.querySelectorAll('button[aria-label]')).filter((b) => b !== sb && b.querySelector('svg') && !b.contains(ta));
        if (icons.length < 2) return;
        tb = icons[0].parentElement;
        while (tb && tb !== form && !icons.every((b) => tb.contains(b))) tb = tb.parentElement;
        if (tb && !tb.contains(ta)) tag(sb, form.closest('[role="dialog"]') ? 'tweetButton' : 'tweetButtonInline');
      }
      if (!tb || tb === form || tb.contains(ta)) return;
      tag(tb, 'toolBar');
      tag(send(tb), form.closest('[role="dialog"]') ? 'tweetButton' : 'tweetButtonInline');
      form.querySelectorAll('textarea,[contenteditable="true"]').forEach((t, i) => tag(t, 'tweetTextarea_' + i));
      // 添付した画像・動画のまとまり = 入力欄とツールバーを含まない一番外側の要素
      const tile = form.querySelector('[data-media-tile]:not([data-placeholder]),img[src^="blob:"],video[src^="blob:"]');
      if (tile) {
        let e = tile;
        while (e.parentElement && e.parentElement !== form && !e.parentElement.contains(ta) && !e.parentElement.contains(tb)) e = e.parentElement;
        tag(e, 'attachments');
      }
    });
  }

  function tagProfile(main) {
    const h1 = main.querySelector('h1');
    const seg = location.pathname.split('/').filter(Boolean);
    if (!h1 || !seg.length || seg.length > 2 || seg[1] === 'status' || !settled(h1)) return null;
    const out = (sel) => Array.from(main.querySelectorAll(sel)).filter((e) => !e.closest('article,li,[role="tablist"],' + MINE));
    const at = out('span[dir="ltr"]').find((s) => txt(s).toLowerCase() === '@' + seg[0].toLowerCase());
    if (!at) return null;
    const name = txt(at).slice(1);
    let box = h1;
    while (box && box !== main && !box.contains(at)) box = box.parentElement;
    if (!box || box === main) return null;
    const id = userIds.get(name.toLowerCase()) || '0';
    tag(main, 'primaryColumn');
    tag(box, 'UserName');
    badges(box);
    icon(box, /^#icon-(lock|protected)/).forEach((s) => tag(s, 'icon-lock'));
    const av = out('a[href$="/photo"] .x-avatar')[0];
    if (av) tag(av.parentElement, 'UserAvatar-Container-' + name);
    // 場所・リンク・誕生日・登録日の行
    const join = out('a[href$="/about"]').find((a) => a.getAttribute('href').toLowerCase() === '/' + name.toLowerCase() + '/about');
    const row = join && (join.closest('.flex-wrap') || (join.parentElement && join.parentElement.parentElement));
    if (row && !row.contains(h1)) {
      tag(row, 'UserProfileHeader_Items');
      Array.from(row.children).forEach((c) => {
        if (String(c.className).indexOf('xdt-') !== -1) return;
        if (c.contains(join)) tag(c, 'UserJoinDate');
        else if (/^(誕生日|Born\b|Birthday)/i.test(txt(c))) tag(c, 'UserBirthdate');
        else if (c.querySelector('a[href^="https://t.co/"]') || icon(c, /^#icon-link/).length) tag(c, 'UserUrl');
        else if (icon(c, /^#icon-location/).length) tag(c, 'UserLocation');
      });
    }
    // 自己紹介 = 名前より後、上の行より前にある文章
    const F = Node.DOCUMENT_POSITION_FOLLOWING;
    const end = row || out('a[href$="/following"]')[0];
    const bio = out('div[dir="auto"]').find((d) => !box.contains(d) && (box.compareDocumentPosition(d) & F) && (!end || (d.compareDocumentPosition(end) & F)) && (!row || !row.contains(d)));
    tag(bio, 'UserDescription');
    // フォロー・編集ボタン
    out('button,a[href^="/"]').forEach((b) => {
      const s = txt(b), al = (b.getAttribute('aria-label') || '').match(/@([A-Za-z0-9_]{1,15})/);
      if (b.closest('[data-testid="UserCell"]') || (al && al[1].toLowerCase() !== name.toLowerCase())) return; // ほかの人のボタン
      if (/^(プロフィールを編集|Edit profile)$/i.test(s)) tag(b, 'editProfileButton');
      else if (b.tagName !== 'BUTTON') return;
      else if (/^(フォロー|フォローする|フォローバック|Follow|Follow back)$/i.test(s)) tag(b, id + '-follow');
      else if (/^(フォロー中|Following)$/i.test(s)) tag(b, id + '-unfollow');
      else if (/^(ブロック中|Blocked)$/i.test(s)) tag(b, id + '-unblock');
    });
    out('span,div').forEach((e) => {
      if (e.children.length) return;
      const s = txt(e);
      if (/^(フォローされています|Follows you)$/i.test(s)) tag(e, 'userFollowIndicator');
      else if (/^[\d.,]+\s*(万|億|千|[KMB])?\s*(件のポスト|posts?)$/i.test(s)) ui(e, 'postcount');
    });
    return name;
  }

  /* ---------------- (2) Relay のデータ ---------------- */
  let env = null, envAt = 0;
  const isEnv = (x) => !!(x && typeof x === 'object' && typeof x.getStore === 'function');
  function findEnv(el) {
    if (Date.now() - envAt < 1000) return env;
    envAt = Date.now();
    let f = fiberOf(el);
    for (let i = 0; f && i < 1200; i++, f = f.return) {
      const p = f.memoizedProps;
      if (!p || typeof p !== 'object') continue;
      const v = p.value, c = [p.environment, v && typeof v === 'object' ? v.environment : null, v].find(isEnv);
      if (c) { env = c; break; }
    }
    return env;
  }
  let src = null;
  const de = (v) => (v && v.__ref ? (src ? src.get(v.__ref) : undefined) : v);
  // 引数付きの項目は「名前(引数)」という名前で入っている
  const fld = (r, k) => { if (!r || typeof r !== 'object') return undefined; if (k in r) return r[k]; const n = Object.keys(r).find((x) => x.indexOf(k + '(') === 0); return n ? r[n] : undefined; };
  const go = (r, ...path) => { for (const k of path) { r = de(fld(r, k)); if (r === undefined || r === null) return undefined; } return r; };
  const list = (r, k) => { const v = fld(r, k); return v && v.__refs ? (src ? v.__refs.map((i) => i && src.get(i)).filter(Boolean) : []) : Array.isArray(v) ? v.filter(Boolean) : []; };
  const first = (...a) => a.find((x) => x !== undefined && x !== null);
  const urls = (a) => a.map((u) => ({ url: u.url, expanded_url: u.expanded_url })).filter((u) => u.url && u.expanded_url);
  const urlsIn = (r) => (r ? urls(list(r, 'urls').concat(list(r, 'url_entities'))) : []);
  const utc = (ms) => { const d = new Date(Number(ms)); return ms && !isNaN(d) ? d.toUTCString() : undefined; };
  const userIds = new Map();
  // センシティブの印は、読み込み元によって項目名や置き場所が違うことがある。名前で探す(見つかった値をそのまま使う。無ければ undefined)
  const SENS_K = /^(is_)?(possibly_sensitive|sensitive|nsfw)(_content)?$/i;
  const SENS_IN = /^(legacy|details|safety\w*|visibility\w*|\w*sensitiv\w*|\w*nsfw\w*)$/i;
  function sensFlag(r, d) {
    if (!r || typeof r !== 'object' || d > 2) return undefined;
    let out;
    for (const k0 in r) {
      const k = k0.replace(/\(.*$/, ''), v = r[k0];
      if (typeof v === 'boolean' && SENS_K.test(k)) { if (v) return true; out = false; }
      else if (v && typeof v === 'object' && !Array.isArray(v) && SENS_IN.test(k)) { const x = sensFlag(de(v), d + 1); if (x) return true; if (x === false) out = false; }
    }
    return out;
  }
  // メディアの警告の種類(項目ごとの true でも、種類の名前の並びでも読む)
  function warnOf(w) {
    if (!w || typeof w !== 'object') return undefined;
    const ks = Array.isArray(w) ? w.map((x) => String(x && typeof x === 'object' ? x.type || x.name || '' : x)) : Object.keys(w).filter((k) => w[k] === true);
    const o = { adult_content: false, graphic_violence: false, other: false };
    ks.forEach((k) => { if (/adult|nsfw|nudity|sexual/i.test(k)) o.adult_content = true; else if (/violen|gore|graphic/i.test(k)) o.graphic_violence = true; else if (k && k !== '__typename') o.other = true; });
    return o.adult_content || o.graphic_violence || o.other ? o : undefined;
  }

  function userOf(u) {
    const name = u && first(go(u, 'core', 'screen_name'), go(u, 'legacy', 'screen_name'));
    if (!name || !u.rest_id) return null;
    userIds.set(String(name).toLowerCase(), String(u.rest_id));
    const l = go(u, 'legacy') || {}, rc = go(u, 'relationship_counts') || {}, rp = go(u, 'relationship_perspectives') || {}, en = go(u, 'profile_bio', 'entities');
    const rel = {};
    ['following', 'followed_by', 'blocking', 'blocked_by', 'muting'].forEach((k) => { const v = first(rp[k], l[k]); if (v !== undefined) rel[k] = v; });
    return {
      __typename: 'User', rest_id: String(u.rest_id),
      core: { screen_name: name, name: first(go(u, 'core', 'name'), l.name), created_at: first(utc(go(u, 'core', 'created_at_ms')), go(u, 'core', 'created_at'), l.created_at) },
      legacy: {
        followers_count: first(rc.followers, l.followers_count), friends_count: first(rc.following, l.friends_count), statuses_count: first(go(u, 'tweet_counts', 'tweets'), l.statuses_count),
        withheld_in_countries: Array.isArray(l.withheld_in_countries) ? l.withheld_in_countries : undefined,
        entities: { url: { urls: urlsIn(go(en, 'url')).concat(urlsIn(go(u, 'website'))) }, description: { urls: urlsIn(go(en, 'description')) } },
      },
      possibly_sensitive: sensFlag(u, 0), profile_interstitial_type: first(go(u, 'profile_metadata', 'profile_interstitial_type'), l.profile_interstitial_type),
      has_graduated_access: first(u.has_graduated_access, undefined), privacy: { protected: first(go(u, 'privacy', 'protected'), l.protected) },
      relationship_perspectives: rel, avatar: { image_url: go(u, 'avatar', 'image_url') },
    };
  }
  function tweetOf(t, depth) {
    if (!t) return null;
    if (t.__typename === 'TweetWithVisibilityResults') {
      const x = tweetOf(go(t, 'tweet'), depth);
      if (!x) return null;
      const ti = first(go(t, 'tweet_interstitial'), go(t, 'tweetInterstitial')), la = first(go(t, 'limited_action_results'), go(t, 'limitedActionResults'));
      return {
        __typename: 'TweetWithVisibilityResults', tweet: x,
        tweetInterstitial: ti ? { __typename: ti.__typename, text: { text: first(go(ti, 'text', 'text'), '') } } : undefined,
        limitedActionResults: la ? { limited_actions: list(la, 'limited_actions').map((a) => ({ action: first(a.action, a.limited_action_type) })).filter((a) => a.action) } : undefined,
      };
    }
    if (!t.rest_id) return null;
    const l = go(t, 'legacy') || {}, d = go(t, 'details') || {}, c = go(t, 'counts') || {};
    let mediaPs;
    const media = list(t, 'media_entities2').concat(list(t, 'media_entities')).map((m) => {
      const w = first(go(m, 'sensitive_media_warning'), go(m, 'sensitive_media_warnings'), go(m, 'media_warning'));
      const mp = sensFlag(m, 0);
      if (typeof mp === 'boolean') mediaPs = mediaPs || mp;
      return {
        type: m.type, media_url_https: m.media_url_https, url: m.url || undefined,
        video_info: { variants: list(go(m, 'video_info'), 'variants').map((v) => ({ bitrate: v.bitrate, content_type: v.content_type, url: v.url })) },
        sensitive_media_warning: warnOf(w),
      };
    });
    const nt = first(go(t, 'note_tweet', 'note_tweet_results', 'result'), go(t, 'note_tweet')), ntx = nt && first(go(nt, 'text'), go(nt, 'full_text'));
    const ec = first(go(t, 'edit_control', 'edit_control_initial'), go(t, 'edit_control'));
    const q = depth > 0 ? tweetOf(go(t, 'quoted_tweet_results', 'result'), 0) : null;
    const r = depth > 0 ? tweetOf(go(l, 'retweeted_status_results', 'result'), 1) : null;
    const isRt = !!first(fld(l, 'retweeted_status_results'), undefined);
    const au = userOf(go(t, 'core', 'user_results', 'result'));
    return {
      __typename: 'Tweet', rest_id: String(t.rest_id),
      core: au ? { user_results: { result: au } } : undefined,
      views: { count: go(t, 'views', 'count') },
      mediaVisibilityResults: first(go(t, 'media_visibility_results', 'blurred_image_interstitial'), go(t, 'mediaVisibilityResults', 'blurred_image_interstitial')) ? { blurred_image_interstitial: true } : undefined,
      edit_control: ec && Array.isArray(ec.edit_tweet_ids) ? { edit_tweet_ids: ec.edit_tweet_ids.slice(), editable_until_msecs: ec.editable_until_msecs } : undefined,
      note_tweet: typeof ntx === 'string' ? { note_tweet_results: { result: { text: ntx, entity_set: { urls: urlsIn(go(nt, 'entity_set')) } } } } : undefined,
      quoted_status_result: q ? { result: q } : undefined,
      legacy: {
        full_text: first(d.full_text, l.full_text), created_at: first(utc(d.created_at_ms), l.created_at),
        reply_count: first(c.reply_count, l.reply_count), retweet_count: first(c.retweet_count, l.retweet_count), quote_count: first(c.quote_count, l.quote_count),
        favorite_count: first(c.favorite_count, l.favorite_count), bookmark_count: first(c.bookmark_count, l.bookmark_count),
        possibly_sensitive: (() => { const s = sensFlag(t, 0); return s === true || mediaPs === true ? true : first(s, mediaPs); })(), possibly_sensitive_editable: first(l.possibly_sensitive_editable, t.possibly_sensitive_editable, undefined),
        entities: { urls: urls(list(t, 'url_entities')), media }, extended_entities: { media },
        retweeted_status_result: r ? { result: r } : isRt ? {} : undefined,
      },
    };
  }
  // どの一覧(ホーム・検索など)から読み込まれたか
  function opOf(art) {
    let f = fiberOf(art);
    for (let i = 0; f && i < 40; i++, f = f.return) {
      const p = f.memoizedProps;
      if (!p || typeof p !== 'object') continue;
      for (const k of ['tweet', 'tweetResults', 'timelineTweet', 'post']) {
        const o = p[k] && p[k].__fragmentOwner, n = o && o.node && o.node.params && o.node.params.name;
        if (n) return String(n);
      }
    }
    return '';
  }
  const sigs = new Map();
  const fresh = (k, v) => { const s = JSON.stringify(v); if (sigs.get(k) === s) return false; if (sigs.size > 3000) sigs.clear(); sigs.set(k, s); return true; };
  // 一覧やカードに出ているユーザーのデータ。保管庫を名前で引けないので、知らない名前が出たときだけ全体を調べる
  const recOf = new Map(), missN = new Map();
  let idxAt = 0;
  function userRecs(names) {
    const out = [];
    const miss = names.filter((n) => !recOf.has(n) && (missN.get(n) || 0) < 5);
    if (miss.length && Date.now() - idxAt <= 600) again(650);
    else if (miss.length && typeof src.getRecordIDs === 'function') {
      idxAt = Date.now();
      if (missN.size > 2000) missN.clear();
      miss.forEach((n) => missN.set(n, (missN.get(n) || 0) + 1));
      src.getRecordIDs().forEach((i) => { const r = src.get(i); if (r && r.__typename === 'User') { const n = first(go(r, 'core', 'screen_name'), go(r, 'legacy', 'screen_name')); if (n) recOf.set(String(n).toLowerCase(), i); } });
    }
    names.forEach((n) => { const r = recOf.has(n) && src.get(recOf.get(n)); if (r) out.push(r); });
    return out;
  }
  const tIdx = new Map(), tMiss = new Map();
  let tIdxAt = 0;
  function tweetRaw(id) {
    const r = first(go(src.get('TweetResults:' + id), 'result'), src.get(btoa('Tweet:' + id)));
    if (r) return r;
    const k = tIdx.get(id), x = k && src.get(k);
    if (x) return x;
    if ((tMiss.get(id) || 0) >= 6) return null; // 何度探しても無い(まだ読み込まれていない)ものは、名前で見つかるのを待つ
    if (Date.now() - tIdxAt < 1500 || typeof src.getRecordIDs !== 'function') { again(1600); return null; }
    tIdxAt = Date.now();
    if (tIdx.size > 20000) tIdx.clear();
    if (tMiss.size > 3000) tMiss.clear();
    tMiss.set(id, (tMiss.get(id) || 0) + 1);
    src.getRecordIDs().forEach((i) => { const y = src.get(i); if (y && y.__typename === 'Tweet' && y.rest_id) tIdx.set(String(y.rest_id), i); });
    return (tIdx.has(id) && src.get(tIdx.get(id))) || null;
  }
  function readPosts(list0, name, names) {
    const base = (list0[0] && list0[0].art) || document.querySelector('main');
    if (!base || !(env || findEnv(base))) return;
    const load = () => { try { src = env.getStore().getSource(); } catch (e) { src = null; } return src; };
    if (!load()) { env = null; return; }
    const items = [], users = [];
    let missed = false;
    list0.forEach(({ art, p }) => {
      try {
        const t = tweetOf(tweetRaw(p.id), 1);
        if (!t) { missed = true; return; }
        const wrap = art.parentElement && art.parentElement.closest('article[data-xdt-ui="wrap"]'); // リポストの「○○さんがリポストしました」は外枠にある
        const soc = (wrap || art).querySelector('[id$="-social"]');
        const it = { op: opOf(art) || 'NewUI', content: { itemContent: { tweet_results: { result: t }, socialContext: { text: soc ? txt(soc) : '' } } } };
        if (fresh(p.id, it)) items.push(it);
      } catch (e) {}
    });
    if (name) {
      try {
        const root = src.get('client:root') || {};
        Object.keys(root).filter((k) => /^user_result(s)?_by_(screen_name|rest_id)\(/.test(k)).forEach((k) => {
          const r = de(root[k]), u = userOf(r && r.__typename === 'User' ? r : go(r, 'result'));
          if (u && u.core.screen_name.toLowerCase() === name.toLowerCase() && fresh('u:' + u.rest_id, u)) users.push(u);
        });
      } catch (e) {}
    }
    if (names && names.size) try { userRecs(Array.from(names)).forEach((r) => { const u = userOf(r); if (u && fresh('u:' + u.rest_id, u)) users.push(u); }); } catch (e) {}
    if (missed) findEnv(base); // 保管庫が入れ替わったときのために探し直す(1秒に1回まで)
    if (items.length || users.length) { changed = 0; send({ type: 'relay', items, users }); }
  }

  /* ---------------- (3) X の問い合わせ ---------------- */
  // 判定に使うデータ(アカウントのセンシティブ設定・検索結果など)を、X 自身の通信の仕組み(Relay の network)で取り寄せる。
  // 新しいUIの問い合わせは「番号(id)+名前」だけで送る。番号は画面が使っているもの(React の props にある)を覚えて c1 へ知らせる
  const PV = '__relay_internal__pv__', pvSeen = {}, opsSent = {};
  function noteOp(name, id, vars) {
    if (!name || !id || typeof id !== 'string') return;
    const pv = vars && typeof vars === 'object' ? Object.keys(vars).filter((k) => k.indexOf(PV) === 0) : [];
    pv.forEach((k) => { if (typeof vars[k] === 'boolean') pvSeen[k] = vars[k]; });
    if (opsSent[name] === id) return;
    opsSent[name] = id;
    send({ type: 'ops', ops: { [name]: { id, pv } } });
  }
  let harvAt = 0, harvPath = '', harvGot = false;
  function harvest(els) {
    // 画面の問い合わせは、ポストが出たあと少しして props に入る。まだ1つも拾えていないページでは間を詰めて探す
    // (内部の検索確認では、拾えないまま結果を返すと、親が検索の番号を覚えられない)
    if (harvPath !== location.pathname + location.search) { harvPath = location.pathname + location.search; harvGot = false; }
    if (Date.now() - harvAt < (harvGot ? 3000 : 250)) return;
    harvAt = Date.now();
    els.forEach((el) => {
      let f = fiberOf(el);
      for (let i = 0; f && i < 300; i++, f = f.return) {
        const p = f.memoizedProps;
        if (!p || typeof p !== 'object') continue;
        for (const k in p) {
          const v = p[k];
          if (!v || typeof v !== 'object') continue;
          try {
            if (v.kind === 'PreloadedQuery' && v.name) { noteOp(String(v.name), v.id, v.variables); harvGot = true; }
            const o = v.__fragmentOwner, pr = o && o.node && o.node.params;
            if (pr && pr.operationKind === 'query') { noteOp(pr.name, pr.id, o.variables); harvGot = true; }
          } catch (e) {}
        }
      }
    });
  }
  // 返ってきた生のデータから、ポストとユーザーを取り出して GraphQL と同じ形にする
  function rawCollect(o, out, d) {
    if (!o || typeof o !== 'object' || d > 60) return;
    if (Array.isArray(o)) { o.forEach((x) => rawCollect(x, out, d + 1)); return; }
    const tn = o.__typename;
    if ((tn === 'Tweet' || tn === 'TweetWithVisibilityResults') && out.tweets.length < 200) { const t = tweetOf(o, 1); if (t) { out.tweets.push(t); return; } }
    if (tn === 'User' && out.users.length < 200) { const u = userOf(o); if (u) out.users.push(u); }
    for (const k in o) rawCollect(o[k], out, d + 1);
  }
  document.addEventListener('xdt-nu-q', (e) => {
    let q;
    try { q = JSON.parse(e.detail); } catch (err) { return; }
    let done = false;
    const reply = (m) => { if (done) return; done = true; try { document.dispatchEvent(new CustomEvent('xdt-nu-a', { detail: JSON.stringify(Object.assign({ rid: q.rid }, m)) })); } catch (err) {} };
    try {
      if (!detect()) return reply({ err: 'NO_ENV' });
      const en = env || findEnv(document.querySelector('main article') || document.querySelector('main') || document.body);
      if (!en || typeof en.getNetwork !== 'function') return reply({ err: 'NO_ENV' });
      const vars = {};
      (q.pv || []).forEach((k) => { vars[k] = k in pvSeen ? pvSeen[k] : /isloggedin/.test(k); });
      Object.assign(vars, q.vars || {});
      const params = { id: q.id, cacheID: q.id, name: q.name, operationKind: 'query', text: null, metadata: {}, providedVariables: {} };
      const got = [];
      const fin = () => {
        const out = { tweets: [], users: [] }, errs = [], keys = [];
        const saved = src; src = null; // 生のデータには参照(__ref)が無い
        try { got.forEach((r) => { if (r && Array.isArray(r.errors)) r.errors.forEach((x) => errs.push(String((x && x.message) || x).slice(0, 120))); if (r && r.data) { keys.push(...Object.keys(r.data)); rawCollect(r.data, out, 0); } }); } catch (err) { errs.push(String((err && err.message) || err).slice(0, 120)); } finally { src = saved; }
        // 一覧の続きの位置(下向き)
        let cursor = null;
        try { (function w(o, d) { if (cursor || !o || typeof o !== 'object' || d > 40) return; if ((o.cursor_type === 'Bottom' || o.cursorType === 'Bottom') && typeof o.value === 'string') { cursor = o.value; return; } for (const k in o) w(o[k], d + 1); })(got.map((r) => r && r.data), 0); } catch (err) {}
        reply({ tweets: out.tweets, users: out.users, errs: errs.slice(0, 3), keys, cursor });
      };
      const res = en.getNetwork().execute(params, vars, { force: true, metadata: {} });
      if (res && typeof res.subscribe === 'function') res.subscribe({ next: (r) => got.push(r), error: (err) => reply({ err: String((err && err.message) || err).slice(0, 200) }), complete: fin });
      else if (res && typeof res.then === 'function') res.then((r) => { got.push(r); fin(); }, (err) => reply({ err: String((err && err.message) || err).slice(0, 200) }));
      else reply({ err: 'NO_NETWORK' });
      setTimeout(() => reply({ err: 'TIMEOUT' }), 20000);
    } catch (err) { reply({ err: String((err && err.message) || err).slice(0, 200) }); }
  });

  /* ---------------- 見張り ---------------- */
  let startAt = 0;
  // X は画面を部分ごとに分けて引き継ぐ(ポストの一部・左メニュー・右の欄は、開いてから3秒以上かかることもある)。
  // まだ引き継がれていない部分に data-xdt-wait を付け、c2・c3 にはその中を触らせない(中に要素を足すと、X がその部分を作り直す)。
  // 引き継がれたら外して知らせる。React が作らない要素は印が残るので、10秒で打ち切る
  const waits = new Set(), WAIT_MAX = 10000;
  function markWaits(root) {
    if (!root || root.nodeType !== 1 || MYNODE(root) || /^(SCRIPT|STYLE|LINK|TEMPLATE|IFRAME|HEAD)$/.test(root.tagName)) return;
    if (root !== document.body && !fiberOf(root)) { if (!waits.has(root)) { waits.add(root); attr(root, 'data-xdt-wait', '1'); } return; }
    for (let c = root.firstElementChild; c; c = c.nextElementSibling) markWaits(c);
  }
  function checkWaits(over) {
    let left = false;
    waits.forEach((el) => {
      if (!over && el.isConnected && !settled(el)) { left = true; return; }
      waits.delete(el);
      if (el.hasAttribute('data-xdt-wait')) { el.removeAttribute('data-xdt-wait'); changed++; }
      if (!over && el.isConnected) markWaits(el); // 中にまだ引き継がれていない部分があれば、そこだけに付け直す
    });
    if (left) again(100);
  }
  function scan() {
    if (!detect()) return;
    if (!startAt) startAt = Date.now();
    if (Date.now() - startAt < WAIT_MAX) { markWaits(document.body); checkWaits(false); } else if (waits.size) checkWaits(true);
    const main = document.querySelector('main');
    if (html().getAttribute('data-xdt-nu') !== '1') {
      // 画面の引き継ぎが終わるまで、c2・c3 は待っている。10秒たっても分からなければ、目印なしで動かす
      // サーバーから順に届く部分は、隠した場所(id が S: で始まる div)に入ってから本来の場所へ移される。それも終わるまで待つ
      if (document.hidden) startAt = Date.now(); // 裏のタブでは X の準備も止まるので、時間を数えない
      // 待つのは全体の引き継ぎまで。その後に引き継がれる部分は data-xdt-wait で1つずつ待つ
      const ok = main && settled(main) && !hydrating() && !document.querySelector('div[hidden][id^="S:"]');
      // ほかの部分も、待ち時間をここから数え始めておく(後で1つずつ待たない)
      document.querySelectorAll('[data-app-frame-nav] nav,[data-app-frame] aside,[data-truncated-list],main [role="group"],main li[data-index],button[aria-label*="@"]').forEach(settled);
      if (!ok && Date.now() - startAt < 10000) { again(60); return; }
      attr(html(), 'data-xdt-nu', '1');
    }
    if (document.readyState === 'complete') ready = true;
    if (!main) { if (changed) { changed = 0; send({ type: 'nu' }); } return; }
    if (settled(main)) tag(main, 'primaryColumn');
    const posts = [];
    const arts = Array.from(main.querySelectorAll('article')).concat(Array.from(document.querySelectorAll(VIEWER + ' li[data-index] article')));
    arts.forEach((art) => { try { const p = tagPost(art); if (p) posts.push({ art, p }); } catch (e) {} });
    let name = null, names = null;
    try { tagFrame(main); } catch (e) {}
    try { names = tagUsers(main); } catch (e) {}
    try { tagComposer(); } catch (e) {}
    try { name = tagProfile(main); } catch (e) {}
    try { readPosts(posts, name, names); } catch (e) {}
    try { let leaf = main; for (let i = 0; i < 80 && leaf.lastElementChild; i++) leaf = leaf.lastElementChild; harvest([leaf].concat(posts.slice(0, 2).map((x) => x.art))); } catch (e) {} // 画面の問い合わせは main の中の部品の props にある(検索結果が0件でも見つかるように、末端からたどる)
    if (!harvGot && /^\/search/.test(location.pathname) && Date.now() - startAt < 15000) again(300); // 検索画面(内部の検索確認)では、画面が変わらなくても拾えるまで見に行く
    if (changed) { changed = 0; send({ type: 'nu' }); }
  }
  // 調べる間隔: 前回から間が空いていればその場で、続けて変化しているときは処理にかかった時間の5倍は空ける(重くならないように)
  let timer = 0, due = 0, lastEnd = 0, gap = 40;
  function look() {
    clearTimeout(timer); timer = 0;
    const t = performance.now();
    try { scan(); } finally { lastEnd = performance.now(); gap = Math.min(400, Math.max(40, (lastEnd - t) * 5)); }
  }
  function again(ms) {
    const at = performance.now() + (ms || 250);
    if (timer && due <= at) return;
    clearTimeout(timer); due = at;
    timer = setTimeout(look, ms || 250);
  }
  const MYNODE = (n) => n.nodeType !== 1 || /(^|\s)xdt-/.test(n.getAttribute('class') || '');
  const start = () => {
    const mo = new MutationObserver((recs) => {
      if (isOld) { mo.disconnect(); return; }
      // 後から届いた部分は、c2 が動く前にその場で印を付ける
      if (startAt && Date.now() - startAt < WAIT_MAX) recs.forEach((r) => r.addedNodes.forEach((n) => { if (n.isConnected && n.nodeType === 1 && !(n.parentElement && n.parentElement.closest('[data-xdt-wait],[class*="xdt-"]'))) markWaits(n); }));
      if (!recs.some((r) => r.type === 'attributes' || Array.from(r.addedNodes).some((n) => !MYNODE(n)))) { again(); return; } // 文字だけ・拡張機能の表示だけの変化は急がない
      const left = lastEnd + gap - performance.now();
      if (left <= 0) look(); else again(left);
    });
    mo.observe(html(), { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-label'] });
    const iv = setInterval(() => { if (isOld) clearInterval(iv); else look(); }, 2500);
    again(1);
  };
  if (html()) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
