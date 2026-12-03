# CLAUDE.md — X Customize Utility

x.com（旧 Twitter）向けの Chrome 拡張機能（Manifest V3）。表示カスタマイズ・各種ショートカット・数値詳細表示・センシティブ/シャドウバン判定支援などをまとめたユーティリティ。

このファイルは Claude Code 用のプロジェクトメモリです。作業前に目を通し、ここのルール（特に「DEFAULTS のparity」「push 前の rebase」「検証はモックDOM」）を守ってください。

---

## 構成（ファイルの役割）

| ファイル | 役割 |
|---|---|
| `injected.js` | ページ側（MAIN world）。X のネットワークレスポンスと React props を読み取り、`window.postMessage` でコンテンツ側へ渡す。`run_at: document_start`。 |
| `c1_core.js` | コンテンツ側その1。設定(S)・データ保持・取り込み・**判定ロジック**（シャドウバン/センシティブ/検索ban 等）。`window.XDT` を定義。 |
| `c2_ui.js` | コンテンツ側その2。**UI の追加・非表示・メニュー・各種 processor**。`window.XDT` を共有して使う。 |
| `background.js` | サービスワーカー。JSバンドル取得・メディア保存・外部AI判定(Vision/OpenAI)の中継・新しいバージョンの確認(GitHub Releases、6時間ごと。`chrome.storage.local.update` に保存)。 |
| `popup.html` / `popup.js` / `popup.css` | 設定画面（ポップアップ／サイドパネル共通。`?dock=1` でサイドパネル）。 |
| `content.css` | 画面に適用するスタイル。拡張の追加要素は原則 `.xdt-*` クラス。 |
| `rules.json` | declarativeNetRequest。内部確認用の非表示iframeのヘッダ調整。 |
| `manifest.json` | MV3 マニフェスト。`version` はここで管理。 |

`c1_core.js` と `c2_ui.js` はこの順で注入され、`window.XDT` という単一の名前空間を共有する（c1 が土台を作り、c2 が UI を足す）。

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
- ユーザー名: `[data-testid="User-Name"]` / `[data-testid="UserName"]`、一覧の行 `[data-testid="UserCell"]`、ホバーカード `[data-testid="HoverCard"]`。
- フォロー系ボタン testid: `{id}-follow`（フォロー/フォローバック）、`{id}-unfollow`（フォロー中）、`{id}-unblock`、`userFollowIndicator`（相手があなたをフォロー）。
- **注意**: `primaryColumn` 配下には一覧(UserCell)・ホバーカード・ポストのボタンも混ざる。ヘッダーのボタンだけを対象にしたいときは `UserCell`・`article`・`HoverCard` を `closest` で除外して絞り込むこと（過去に一覧の他人のボタンを誤って非表示にするバグを出した）。

## ビルド

拡張は素の JS/CSS（ビルド工程なし）。配布用 zip を作るだけ:

```bash
rm -f x-customize-utility.zip
zip -rq x-customize-utility.zip . -x '*.DS_Store' '*/.*' '*.git*' 'CLAUDE.md' 'tests/*' 'node_modules/*'
```

インストール確認: `chrome://extensions` → デベロッパーモード → 「パッケージ化されていない拡張機能を読み込む」でこのフォルダを選択 → x.com をリロード。

## テスト（重要: 実機ではなくモックDOMでの検証）

実機の x.com へはログインできないため、**puppeteer + モックDOM** で挙動を確認している。
- `window.chrome.storage` をモックし、`XDT.usersById` / `XDT.tweets` に投入 → `XDT.ready=true; XDT.fullApply()` を叩く。
- セレクタ単体の確認や、`.xdt-tbadges` の実寸(`getBoundingClientRect`)と中身の一致チェック、スクリーンショットで崩れ/余白を目視。
- **検証はあくまでモック**。ユーザーに渡すときは必ず「実機確認はお願いします」と添える。
- （Claude Code 側で継続する場合、`puppeteer`(npm) を入れた軽量ハーネスを `tests/` に用意すると再現しやすい。現状リポジトリには未同梱。）

### チェック項目の定番
```bash
for f in c1_core.js c2_ui.js popup.js background.js injected.js; do node --check "$f"; done   # 構文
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
