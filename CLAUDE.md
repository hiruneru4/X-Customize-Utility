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
| `docstore.js` | ドキュメントのフォルダへの保存・読み込みの本体（`window.XDOC`）。background・offscreen・設定画面・data.html で共有。`chrome.storage` の中身を settings / stats / info / apikeys の JSON に分ける。新しい `storage.local` のキーは、`STATS`・`LOOK`・`SKIP` に入れなければ info.json に入る。 |
| `docsync.js` | background で動く自動保存。設定は1.5秒後、記録は3分ごと。ファイルに書けるのは画面のある所だけなので `offscreen.html` / `offscreen.js` を開いて書き、すぐ閉じる。Firefox では読み込まない。 |
| `data.html` / `data.js` | 保存先を選ぶ画面。新規インストール時に自動で開く。 |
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
- `newui.js` が付ける目印: 今のUIと同じ `data-testid`、`data-xdt-post="投稿者/ID"`（article。これが無い article は触らない）、`data-xdt-ui="time|view|postcount|post|side|nav|wrap|notif"`（post = 余白を含むポスト1件の枠。いいね・リポストの縦線はここに引く。詳細では一番外側が `display: contents` で大きさが無いので、その内側にする。枠が変わったら古い枠の目印は外す。詳細は返信欄も同じ枠に入るため、`data-xdt-cut` と `--xdt-cut` で線を手前で止める）、`data-xdt-dt`（日時。`<time>` が無いため）。
- 反映の速さ: `newui.js` → c1 は `CustomEvent('xdt-nu')`（`detail` は JSON 文字列。その場で届く）で知らせ、`XDT.now()` で画面に描かれる前に反映する。待つ（`settled()` の 0.4 秒）のは、ページを開いた直後と、React が引き継ぐ前の状態を見た要素だけ。`look()` / `XDT.schedule()` の間隔は、処理にかかった時間に合わせて自動で空く（固定の待ち時間を足さない）。
- 引用ポストは `article` の入れ子（`[data-slot="embedded-tweet-frame"]`）。内側の article は投稿ごとの処理から外す。
- **リポストも `article` の入れ子**: 外枠の article は「○○さんがリポストしました」（`[id$="-social"]`）と本体の article（引用の枠の外。外枠の直下）だけを持つ。外枠には `data-xdt-ui="wrap"` を付け、本体を一覧の1件として `data-testid="tweet"` と `data-xdt-post` を付ける。c2 は `data-testid="tweet"` の付いた article だけを処理する（引用の中の article にも `data-xdt-post` は付く）。
- 返信・リポスト・いいねが0件のポストは、ボタンの並びに `role="group"` が無い（数が付くと付く）。newui.js が並びの枠を探して `role="group"` を付ける（c2 の `getGroup` が使う）。
- 通知の「○○さんがいいねしました」などの行も `article`。ボタンの並びも `[id$="-author"]` も無いものはポストとして扱わず、`data-xdt-ui="notif"` とアイコンの目印だけ付ける。ハートは新しい形の図形（`svg[data-icon="icon-heart-fill"]`）なので、星は `.xdt-starp` を重ねて出す。
- センシティブ: c1 は、データに項目が無い（`undefined`）ときは前の値を残す（読み込み元によって項目が欠け、「あり」が「なし」に戻っていた）。X が出す「内容の警告」（`svg[data-icon="icon-eye-off"]` の横の文字）も c2 の `domSens` にポストごとに覚えて判定に使う。
- **シャドウバンの表示は必ず「なし」か「疑い」**（利用者の指定。「未確認」「不明」「…」「参考」「注意」は出さない）。`shadowOverall` が返す。印をまだ取得できていないものは状態 `unk`（灰色の「なし」。`recordShadow` には記録しない）、印が無いと分かったら `ok`（緑）。押して確認中は `xdt-busy`（薄く）。センシティブも「不明」の代わりに `unk` の「なし」。印が `undefined` のメディア付きポストは `ensureTweet` で補う。
- **シャドウバンの「疑い」は次の2つだけ**: (1) `XDT.shadowMarks`（`possibly_sensitive`・`profile_interstitial_type`・`has_graduated_access === false`。Shadowban Scanner・Shadowban Checker F と同じ）、(2) From検索に出ない（`XDT.searchState(名前).s === 'bad'`。shadowban.eu などの search ban と同じ）。**どちらか片方だけにしない**（検索だけにすると印のある人を、印だけにすると検索に出ない人を見逃し、どちらも利用者に指摘された）。サジェスト・直近のセンシティブ率は使わない。
- **1回の0件で「出ない」と決めない**: X の検索は、出ている人でも一時的に0件を返す（2026-12-24 に実物で確認。続けて2回調べても同じ0件になりうる）。c1 の `scZero` が `SC_GAP`（90秒）あけて2回とも0件のときだけ `bad` にし、5分後・以後1時間ごとに確かめ直す。一度でも出たら `searchHit` で `ok` に戻す（検索画面に並んでいる人も `ok`）。最近のポストが分からない・投稿から1時間以内・非公開・ブロック/ミュートは `na`（疑いにしない）。
- 自動の検索（`scPump`）は、5人を `OR` でまとめて検索 → 出なかった人だけ1人ずつ。15分に `SC_MAX`（30）回まで。`OR` の中に `since_id` / `max_id` を入れると常に0件になる（実物で確認）。結果はキー `sc:` で全部のタブで共有。c2 のポストの表示は `data-xdt-k` に検索結果も入れて描き直す。
- 分かった印は c1 の `keep`（sessionStorage `xdtKeep`。タブの間だけ）に覚え、再読み込みの後に欠けたデータを補う。アカウントのセンシティブ設定は UserByScreenName で分かった値を `psAuth` として30分優先する（一覧や検索のデータで上書きしない）。
- c2 の投稿ごとの処理は `each` で1つずつ囲み、失敗しても `autoChecks`（最初に呼ぶ）や他の処理を止めない。シャドウバンの欄は `data-act="psrun"` で押すと `runSearchBan(名前, true)`。
- newui.js の `sensFlag` / `warnOf` は、センシティブの印を項目名で探す（`possibly_sensitive` / `is_sensitive` など、`legacy` や `details` の中も）。
- `nuOps` は X が新しくなっても前の番号をまず試し（`nuStale`）、失敗したら捨てる。SearchByRawQuery の番号が分からないときは、自動の確認でも内部の検索 iframe を1回だけ開いて覚える（`nuLearnP`、5分に1回まで）。
- c1 冒頭の見張り（15秒後に `#placeholder` があればセーフモードにする）は、`#react-root` がある今までのUIだけで働かせる（新しいUIで誤って働き、セーフモードがオンのままになっていた）。セーフモードは From検索・`nuQuery`・メディア一覧・自動の確認をすべて止める。
- 投稿欄: ポストの詳細の返信欄には `data-truncated-list` が無い。`tagComposer`（newui.js）は `[data-composer]` からも探し、名前の付いたアイコンボタンの並びを `toolBar` にする（投稿ボタンは別の列）。
- newui.js の `harvest` は、そのページでまだ何も拾えていない間は0.25秒おきに探す（拾えたら3秒に1回）。内部の検索確認（c1 の `isHelper`）は、SearchByRawQuery の番号が拾えるまで最大5秒待ってから親に返す（以前は番号なしで返し、親が覚えられず判定が「不明」ばかりになっていた）。
- X の回数制限（429。検索は15分に50回ほどと推定。ヘッダーは見えない）は種類ごとに止める（c1 の `nuPause`。5分後に1件だけ試し、通ったら再開）。アカウントの問い合わせは X のプロフィール画面も使うので、自動では15分に `AC_MAX`（60）回まで。分かった印（キー `ac:`、`AC_TTL` 6時間）・制限・回数は background の `sbShare`（`chrome.storage.session`。メモリの中だけ。1000件・24時間まで）で全部のタブで共有し、`ensureUser` が問い合わせの前に必ず見る。`opt.force`（欄を押した）は取り直し、`opt.pri`（プロフィール）は回数の上限だけ無視する。
- **`UserByScreenName` は必ず `withIdentity: true` で問い合わせる**（実物で確認）。`false` だと `possibly_sensitive` も `profile_metadata` も無い簡易版（項目8個）が返る。正規の返事では、印の無い人に `false` と `""` がはっきり返る。**項目が無いのは「分からない」であって「設定なし」ではない**（以前は「X は false を省く」と思い込み、印のある人を全員「なし」にしていた）。`has_graduated_access` はこの問い合わせに入っておらず、新しいUIでは自分以外は分からない。
- 検索の結果から人を数えるときは、一覧に並ぶポスト（`nuQuery` の `tops`）だけを見る。`arr` には引用されたポストも入るので、引用されただけの人を「出ている」と誤る。
- 名前の行の幅（content.css）: 名前の欄と日時の枠は隣同士（`:has(> [data-testid="User-Name"]) + span`）。日時の枠は X の指定では縮まず、狭い欄（画像を開いた画面の右）で名前に重なる。日時の枠の `max-width: calc(100% - …)` で名前の分を残す（名前の欄に最小の幅を付けると、短い名前の後ろにすき間が空く）。名前の欄は左に48pxはみ出してアイコンを置いている。
- X のボタン（返信・いいねなど）は見た目より上下に広く反応する。`.xdt-tbadges .xdt-chip` は `z-index: 1` で上に出す。
- 開いた直後に待つ（`data-xdt-nu` を付ける前）のは、全体の引き継ぎ（`hydrating()` が false、`S:` の隠し要素なし、`main` が落ち着く）まで。X は画面を部分ごとに引き継ぎ、見えているポストや左右の欄でも3秒以上かかることがある。まだの部分には newui.js が `data-xdt-wait` を付け（`markWaits` / `checkWaits`。開いてから10秒まで）、引き継がれたら外す。c2 の `applyAll` は処理の間だけ `hideWaiting` で `querySelector(All)` を差し替え、その中の要素を「無いもの」として扱う（中に要素を足すと X が作り直すため）。例外は最初に動く `processHides`（クラスを付けて隠すだけ）。
- `tagUsers`: ボタンから上へたどるとき、`article` を含む所まで来たらユーザーの行ではない。@名前の照合は拡張機能が足した表示を除いた `ownTxt` で行う（プロフィールで投稿一覧全体を1人の行と間違え、目印の書き換えが止まらなくなっていた）。
- 名前の欄（`User-Name`）は名前の span が `shrink-0` で、日時などを足すと @ユーザー名 が幅0になる。content.css で名前と @ユーザー名 の両方を縮めて省略させている。
- メディア一覧（`XDT.loadMedia`）: 新しいUIでは、メディア欄で拾った `User*(Photo|Video|Media)*Timeline`（実物は `UserPhotoTimeline`。変数 `screenName` / `count` / `cursor`）を `nuQuery` で使う。続きの位置は newui.js が `cursor_type: 'Bottom'` の値を `cursor` として返す。
- Relay の保管庫でポストが `TweetResults:ID` / `Tweet:ID` で見つからないときは、保管庫の中を `rest_id` で探す（`tweetRaw`。1.5秒に1回、同じポストは6回まで）。
- メニュー・ダイアログ・ホバーカードは `#layers` ではなく `[data-base-ui-portal]` の中に出る。両方を見るときは c2 の `LAYERS` / `layerOf` を使う。左メニューは `NAV`、名前の要素は `nameHolder`、投稿の入力欄（`textarea`）は `EDITOR` / `edText`。
- タブは幅をそろえるために同じ文字を2回持つ（「おすすめおすすめ」）。文字の比較には `tabLabel` を使う。
- メニューの選択項目は `menuitemradio`（`aria-checked` が今の値）。メディア欄の「画像」・「フォロー中」の並び順は、選択中のタブをもう一度押すと出るメニューにある。
- 左メニューに足す項目は、X の項目を複製して作る（`navItemNu`。開閉に合わせて文字が出入りするため）。
- アイコンはすべて `.x-avatar`。四角にするのは CSS だけで行う。
- ボタンの並びの目印は `BTN_ACT`（返信・リポスト・いいね・ブックマーク・共有の `data-engagement-action`）。画像も `data-engagement-action="media"` を持つので、`[data-engagement-action]` だけで探すと本文の枠に `role="group"` を付けてしまい、判定の欄が名前・本文の横に入って崩れる。
- 画像を開いた画面（メディアビューアー）は `main` の外（`VIEWER` = ポータル内の `[role="dialog"][data-slot="xds-modal-surface"]`）。右のポスト一覧 `li[data-index] article` も `scan` で扱う。
- **X への問い合わせ**: 新しいUIは GraphQL を「番号(id)+名前」だけで送る（`/i/api/graphql/{id}/{name}?variables=…`、features なし。Relay の persisted query）。昔の `getTemplate`（client-web の JS から queryId を探す）は使えない。
  - newui.js が画面の props（`PreloadedQuery` / `__fragmentOwner.node.params`）から番号を拾い（`harvest`）、`{type:'ops'}` で c1 に知らせる。いつも読み込まれる `startup-*.js` からも探す（c1 の `nuScan`。UserByScreenName はここにある）。番号は `storage.local.nuOps`（entry-client の URL ごと。フォルダの控えには入れない）。
  - c1 の `XDT.nuQuery(名前, 変数)` → `xdt-nu-q` イベント → newui.js が `env.getNetwork().execute()`（X 自身の通信の仕組み。ヘッダーも X と同じ）で送り、生のデータを `tweetOf` / `userOf` で GraphQL の形にして `xdt-nu-a` で返す。`__relay_internal__pv__*` の値は画面の変数から覚えたもの（無ければ isloggedin だけ true）。
  - 使っているもの: `UserByScreenName`（アカウントのセンシティブ設定・profile_interstitial_type。タイムラインのデータには無いので、表示中の投稿者を問い合わせる）、`SearchByRawQuery`（From検索。番号は検索画面で拾う。初回は内部の検索 iframe の中で拾って親に渡す）、`CachedFocalTweetQuery` / `TweetResultByRestId`（ブックマーク数。タイムラインの counts は reply/retweet/favorite/quote だけ）。
- ログイン中の保存画面（ホーム・プロフィール・投稿画面・プロフィールの「リポスト」欄・通知・画像を開いた画面）で確認済み。チャット・アカウント切り替え・添付ありの投稿画面・ホバーカードは実物が無く、X のコードからの推測。X への問い合わせは X のコードとモックでの確認のみ。列の幅は未対応。

## ドキュメントへの自動保存

- 動作に使うのは `chrome.storage` で、フォルダの中身は控え。状態は `storage.local.docState`（`on` / `writer` / `need` / `keys` / `step` / `hide`）、フォルダの情報は IndexedDB `xdt-doc`。
- 許可: フォルダを選んだ直後の許可は、拡張機能のタブをすべて閉じると切れる。「サイトアクセス時は常に許可」の確認は、タブをすべて閉じて開き直した後の `requestPermission` でだけ出るので、`docReopen` で開き直す。切れたら `need: 'prompt'` になり、ポップアップの「許可して再開」で戻せる。
- `version.json` の `writer` が自分でないフォルダには自動で書かない（`conflict`）。置き換え・破損・急な減少・版の変更の前には `backup` に残す（5個まで）。
- 読み込み直しのときは、開いている X のページに `xdtFreeze` を送り、古い記録で上書きしないようにする（c1 の `lset`）。
- 確認は、使い捨てプロファイルの Chrome に CDP の `Extensions.loadUnpacked` で読み込み、`showDirectoryPicker` を OPFS のフォルダに差し替えて行える（読み込むと `_metadata` が作られるので、コピーを読み込む）。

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
for f in i18n.js tips.js c1_core.js c2_ui.js c3_extra.js popup.js background.js injected.js newui.js docstore.js docsync.js offscreen.js data.js; do node --check "$f"; done   # 構文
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
