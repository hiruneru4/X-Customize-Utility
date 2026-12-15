// カーソルを乗せたときの説明文(title)を、ほどよい位置で改行してコンパクトにする。x.com の画面と設定画面の両方で使う
(function () {
  'use strict';
  if (window.XTIP) return;
  const MAX = 56; // 1行の長さ(全角は2、半角は1と数える。全角で28文字)
  const cw = (c) => (c.codePointAt(0) > 0xff ? 2 : 1);
  const width = (a) => a.reduce((n, c) => n + cw(c), 0);
  const NO_START = /[。、，．.,!?！？)）」』】〕\]%％:：;ー…]/, NO_END = /[(（「『【〔[]/, WORD = /[A-Za-z0-9_@#]/, HIRA = /[ぁ-ん]/;
  function wrapLine(s) {
    const out = [];
    let a = Array.from(s);
    while (width(a) > MAX) {
      let w = 0, strong = 0, mid = 0, any = 0, lim = 0;
      for (let i = 1; i < a.length; i++) { // i 文字目のあとで切れるかを調べる
        w += cw(a[i - 1]);
        if (w > MAX) break;
        lim = i;
        const p = a[i - 1], n = a[i];
        if (NO_START.test(n) || NO_END.test(p) || (WORD.test(p) && WORD.test(n))) continue;
        any = i;
        if (w >= MAX * 0.4 && (p === '。' || (p === ' ' && a[i - 2] === '/' && a[i - 3] === ' '))) strong = i; // 文の終わりと「 / 」を優先する
        // 読点・かっこのあとや、「内容を|表示」のような言葉の切れ目(ひらがなの次がひらがな以外)
        if (w >= MAX * 0.6 && n !== '/' && (/[、 )）」:：]/.test(p) || (HIRA.test(p) && !HIRA.test(n)))) mid = i;
      }
      const cut = strong || mid || any || lim;
      out.push(a.slice(0, cut).join('').trimEnd());
      a = Array.from(a.slice(cut).join('').trimStart());
    }
    out.push(a.join(''));
    return out.join('\n');
  }
  const wrap = (s) => String(s).split('\n').map(wrapLine).join('\n');
  // 説明文を設定する。改行を入れたあとの文と比べて毎回書き直さないように、元の文を覚えておく
  const set = (el, s) => { if (el.xdtTip !== s) { el.xdtTip = s; el.title = s; } };
  window.XTIP = { wrap, set };

  const isExt = /^(chrome|moz)-extension:$/.test(location.protocol);
  document.addEventListener('pointerover', (e) => {
    const el = e.target && e.target.closest && e.target.closest('[title]');
    if (!el || !(isExt || el.closest('[class*="xdt-"]') || el.hasAttribute('data-xdt-exp'))) return; // X 自身の説明文には触らない
    const s = el.getAttribute('title'), v = wrap(s);
    if (v === s) return;
    if (el.xdtTip === undefined) el.xdtTip = s;
    el.setAttribute('title', v);
  }, { capture: true, passive: true });
})();
