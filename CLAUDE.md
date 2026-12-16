# CLAUDE.md — X Customize Utility

x.com（旧 Twitter）向けの Chrome / Firefox 拡張機能（Manifest V3）。表示カスタマイズ・各種ショートカット・数値詳細表示・センシティブ/シャドウバン判定支援などをまとめたユーティリティ。

このファイルは Claude Code 用のプロジェクトメモリです。作業前に目を通し、ここのルール（特に「DEFAULTS のparity」「push 前の rebase」「検証はモックDOM」）を守ってください。

---

## 構成（ファイルの役割）

| ファイル | 役割 |
|---|---|
| `injected.js` | ページ側（MAIN world）。X のネットワークレスポンスと React props を読み取り、`window.postMessage` でコンテンツ側へ渡す。`run_at: document_start`。 |
| `newui.js` | ページ側（MAIN world）。X の新しいUI（`#react-root` が無く `data-testid` も無い画面）への対応。部品に今のUIと同じ `data-testid` を付け、Relay の保管庫から読んだデータを GraphQL と同じ形で c1 の `onRelay` へ渡す。今のUIでは何もしない。 |
| `c1_core.js` | コンテンツ側その1。設定(S)・データ保持・取り込み・**判定ロジック**（シャドウバン/センシティブ/検索ban 等）。`window.XDT` を定義。 |
| `c2_ui.js` | コンテンツ側その2。**UI の追加・非表示・メニュー・各種 processor**。`window.XDT` を共有して使う。 |
| `c3_extra.js` | コンテンツ側その3。短縮URLの展開・文章コピー・新着案内の非表示・投稿前の確認・プロフィールを新しいタブで開く・隠された返信・「@○○として投稿」・ALT表示・投稿画面の情報(文字数/前のポストからの時間/おねだり注意)・投稿者の返信だけ表示。processor は `XDT.extras` に足し、設定切り替え時の後片付けは `XDT.extraReset`。 |
| `i18n.js` | 英語表示。日本語→英語の辞書で `.xdt-*` の表示とポップアップを訳す。`window.XI18N`（`XDT` は作らない。c1 のガードに当たるため）。設定は `lang`（auto/ja/en）。 |
| `tips.js` | カーソルを乗せたときの説明文（`title`）を全角28文字ほどで改行する。x.com と設定画面の両方で読み込む。`title` を毎回比べて書き直す箇所は、`el.title = …` ではなく `window.XTIP.set(el, 文)` を使う（改行を入れた文と比べて書き直し続けるのを防ぐ）。 |
| `background.js` | サービスワーカー（Firefox では background scripts）。JSバンドル取得・メディア保存・外部AI判定(Vision/OpenAI)の中継・新しいバージョンの確認(GitHub Releases、12時間ごと。`chrome.storage.local.update` に保存)・右クリックメニュー（X で検索はどのページでも1項目で直接並ぶ。「高度なミュートに追加」は `documentUrlPatterns` で x.com だけに出すので、x.com では2項目になり拡張機能名のフォルダにまとまる）。 |
| `build.py` | 配布用 zip（Chrome 用 / Firefox 用）を作る。 |
| `popup.html` / `popup.js` / `popup.css` | 設定画面（ポップアップ／サイドパネル共通。`?dock=1` でサイドパネル）。 |
| `content.css` | 画面に適用するスタイル。拡張の追加要素は原則 `.xdt-*` クラス。 |
| `rules.json` | declarativeNetRequest。内部確認用の非表示iframeのヘッダ調整。 |
| `manifest.json` | MV3 マニフェスト。`version` はここで管理。 |

`i18n.js` → `tips.js` → `c1_core.js` → `c2_ui.js` → `c3_extra.js` の順で注入され、`window.XDT` という単一の名前空間を共有する（c1 が土台を作り、c2・c3 が UI を足す）。
英語表示で、表示中の文字と日本語の文字を比べて書き換える箇所は、比べる側も `T()`（c2）/ `t()`（c3）で訳すこと（訳した文字と日本語を比べると毎回書き換えて止まらなくなる）。

## アーキテクチャの要点

- **設定オブジェクト `S`**: 全機能のオン/オフ・値。`chrome.storage.sync` に保存。
- **DEFAULTS**: 既定値。**`c1_core.js` と `popup.js` の両方に同じ DEFAULTS を持つ**。→ 下記の parity ルール必須。
- **適用ループ**: 記事(article)ごとのループ + `[processors].forEach(f => run(f))`。各 processor は `processXxx(...)` 形式。
  - 全体再適用は `XDT.fullApply()`、デバウンス再適用は `XDT.schedule()`。SOFT 系の変更は `schedule` 経由。
  - 「再描画の途中は触らない（表示を消さない）」ガードが各所にある。DOM が揃っていないときは early return する。
- **追加要素の識別**: すべて `.xdt-` プレフィックス。非表示は `.xdt-gone { display:none !important }` をトグル。適用パスの冒頭で一度 `.xdt-gone` を全解除してから付け直す箇所がある（`c2_ui.js` 内、`querySelectorAll('.xdt-gone')...remove`）。
- **判定バッジ**: `renderTweetBadges` が `.xdt-tbadges`（行= `.xdt-row`）を組み、アクショングループの直前に挿入。
  - 1行目: センシティブ / シャドウバン / ポストの検索。2行目: おすすめ / ER / 反応 / 保存 / 興味なし。
  - **高さは中身依存の自動**にすること（固定 px にしない）。潰れ対策は CSS の `flex:none; flex-shrink:0` で担保済み。過去に「行数×24px」固定で余白バグを出した経緯あり。
- **プロフィールパネル**: `.xdt-ppanel`（`processProfile` 内）。`UserProfileHeader_Items` の隣に挿入。

## x.com DOM の主なフック（壊れやすい）

- 投稿: `article[data-testid="tweet"]`、本文 `[data-testid="tweetText"]`、アクション群 `[role="group"]`（返信ボタン `[data-testid="reply"]` の最も近い `[role="group"]`）。
- インプレッション数: X は 2026-12 にタイムラインの表示（`a[href$="/analytics"]` の数字）をやめ、ポスト詳細だけに出すようになった。`processViewCount`（c2）が `.xdt-view` として「いいね」の右に補う（データは `rec.counts.view`。X 側の数字があれば出さない）。
- ユーザー名: `[data-testid="User-Name"]` / `[data-testid="UserName"]`、一覧の行 `[data-testid="UserCell"]`、ホバーカード `[data-testid="HoverCard"]`。
- フォロー系ボタン testid: `{id}-follow`（フォロー/フォローバック）、`{id}-unfollow`（フォロー中）、`{id}-unblock`、`userFollowIndicator`（相手があなたをフォロー）。
- **注意**: `primaryColumn` 配下には一覧(UserCell)・ホバーカード・ポストのボタンも混ざる。ヘッダーのボタンだけを対象にしたいときは `UserCell`・`article`・`HoverCard` を `closest` で除外して絞り込むこと（過去に一覧の他人のボタンを誤って非表示にするバグを出した）。

### 新しいUI（2026-12〜）
- 判定は `XDT.newUi()`（c1）。`<html data-xdt-nu="1">` が付くまで `apply()` は待つ（X が画面の準備（hydration）を終える前に手を加えると、画面が作り直されるため）。
- `newui.js` が付ける目印: 今のUIと同じ `data-testid`、`data-xdt-post="投稿者/ID"`（article。これが無い article は触らない）、`data-xdt-ui="time|view|postcount|post|side|nav"`（post = 余白を含むポスト1件の枠。いいね・リポストの縦線はここに引く）、`data-xdt-dt`（日時。`<time>` が無いため）。
- 反映の速さ: `newui.js` → c1 は `CustomEvent('xdt-nu')`（`detail` は JSON 文字列。その場で届く）で知らせ、`XDT.now()` で画面に描かれる前に反映する。待つ（`settled()` の 0.4 秒）のは、ページを開いた直後と、React が引き継ぐ前の状態を見た要素だけ。`look()` / `XDT.schedule()` の間隔は、処理にかかった時間に合わせて自動で空く（固定の待ち時間を足さない）。
- 引用ポストは `article` の入れ子（`[data-slot="embedded-tweet-frame"]`）。内側の article は投稿ごとの処理から外す。
- メニュー・ダイアログ・ホバーカードは `#layers` ではなく `[data-base-ui-portal]` の中に出る。両方を見るときは c2 の `LAYERS` / `layerOf` を使う。左メニューは `NAV`、名前の要素は `nameHolder`、投稿の入力欄（`textarea`）は `EDITOR` / `edText`。
- タブは幅をそろえるために同じ文字を2回持つ（「おすすめおすすめ」）。文字の比較には `tabLabel` を使う。
- メニューの選択項目は `menuitemradio`（`aria-checked` が今の値）。メディア欄の「画像」・「フォロー中」の並び順は、選択中のタブをもう一度押すと出るメニューにある。
- 左メニューに足す項目は、X の項目を複製して作る（`navItemNu`。開閉に合わせて文字が出入りするため）。
- アイコンはすべて `.x-avatar`。四角にするのは CSS だけで行う。
- ログイン中の保存画面（ホーム・プロフィール・投稿画面）で確認済み。通知・チャット・画像ビューア・アカウント切り替え・添付ありの投稿画面・ホバーカードは実物が無く、X のコードからの推測。列の幅は未対応。

## ビルド

拡張は素の JS/CSS（ビルド工程なし）。配布用 zip は `python build.py [出力フォルダ]`（既定 `dist/`）で2つ作る:

- `x-customize-utility-chrome.zip` … Chrome / Edge 用（manifest.json そのまま）
- `x-customize-utility-firefox.zip` … Firefox 128 以降用（`background.scripts`、`sidePanel` → `sidebar_action`、`browser_specific_settings.gecko` に書き換え）

同梱するファイルは `build.py` の `FILES` で管理（新しいファイルを足したらここにも足す）。更新の確認は、ブラウザに合わせて名前に chrome / firefox を含む zip を選ぶ。

インストール確認: `chrome://extensions` → デベロッパーモード → 「パッケージ化されていない拡張機能を読み込む」でこのフォルダを選択 → x.com をリロード。
Firefox: `about:debugging#/runtime/this-firefox` → 「一時的なアドオンを読み込む」で firefox 用 zip（または展開した manifest.json）を選ぶ。署名のないアドオンは一時的な読み込みのみ（Firefox を閉じると消える）。

## テスト（重要: 実機ではなくモックDOMでの検証）

実機の x.com へはログインできないため、**puppeteer + モックDOM** で挙動を確認している。
- `window.chrome.storage` をモックし、`XDT.usersById` / `XDT.tweets` に投入 → `XDT.ready=true; XDT.fullApply()` を叩く。
- セレクタ単体の確認や、`.xdt-tbadges` の実寸(`getBoundingClientRect`)と中身の一致チェック、スクリーンショットで崩れ/余白を目視。
- **検証はあくまでモック**。ユーザーに渡すときは必ず「実機確認はお願いします」と添える。
- （Claude Code 側で継続する場合、`puppeteer`(npm) を入れた軽量ハーネスを `tests/` に用意すると再現しやすい。現状リポジトリには未同梱。）

### チェック項目の定番
```bash
for f in i18n.js tips.js c1_core.js c2_ui.js c3_extra.js popup.js background.js injected.js newui.js; do node --check "$f"; done   # 構文
# DEFAULTS parity: c1_core.js と popup.js の DEFAULTS キー集合が完全一致すること
```

## DEFAULTS parity ルール（必須）

`c1_core.js` と `popup.js` の `DEFAULTS` は**キー集合が完全一致**していなければならない。片方だけにキーを足さない。popup 側は（特別扱いの一部を除き）各キーに対応する `data-k` / `data-sel` のコントロールも必要。変更したら必ず両ファイルを揃え、parity を確認する。

## GitHub 運用

- リポジトリ: `hiruneru4/X-Customize-Utility`（リモートは小文字 `x-customize-utility` にリダイレクトされるが問題なし）。
- **push 前に必ず `git fetch --depth=50 origin main` → `git rebase origin/main`**。README は GitHub 上で直接編集されることがあるため、取りこぼすと conflict する。
- コミットは機能/修正のまとまりごと。コミットメッセージは日本語でよい。
- リリースはタグ + GitHub UI で手動作成（運用上の取り決め）。
- バージョンは `manifest.json` の `version`。バグ修正のみのときは勝手に上げず、指示を待つ。README の「更新履歴」も合わせて更新する。

## コーディング規約・慣習

- コメント・UI 文言は日本語。
- 既存のコードスタイル（1行密度高め、`const`/アロー多用）に合わせる。
- 追加 DOM は `.xdt-` クラスで、既存ページの要素をできるだけ書き換えない（CSS Custom Highlight API を使う箇所もある）。
- プライバシー: 外部AI判定(Vision/OpenAI)はユーザーのAPIキーで、使用時のみ画像を外部送信。既定オフ。それ以外は端末内で完結。

## これまでの主な修正（文脈）

markers/下線の適用漏れ、削除ロックは「無効化」でなく「非表示」、ぼかしはアカウント切替メニュー内に限定、onlyProblem の高さ崩れ、シャドウバン 7/14/30日表示、相互フォローのフォロー中ボタン誤爆の限定、判定バッジの余白（固定高さ→自動高さ）など。
