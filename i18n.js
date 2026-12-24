// 英語表示(English UI)。拡張機能が出す日本語の文言を、表示の直前に英語へ置き換える。
// 設定画面(popup.html)と、x.com に追加する表示(.xdt-* の要素)の両方で使う。X 自体の画面は X の言語設定のまま。
(() => {
  'use strict';
  if (window.XI18N) return;
  const JA = /[぀-ヿ㐀-鿿！-｠　-〿]/;
  /* eslint-disable quote-props */
  const D = {
    // ---- 判定・バッジ ----
    "センシティブ": "Sensitive", "シャドウバン": "Shadowban", "おすすめ": "For You", "あり": "Yes", "なし": "None", "正常": "OK", "疑い": "Suspected", "注意": "Caution", "不明": "Unknown", "要確認": "Check", "確認": "Check", "確認中": "Checking", "確認中…": "Checking…", "対象外": "N/A", "測定中": "Measuring", "減点注意": "Demotion risk", "出にくい": "Less visible", "設定影響": "Setting effect", "参考": "Reference",
    "スコア": "Score", "非公開": "Private", "自分": "You", "鍵": "Locked", "鍵未設定": "No key", "低": "Low", "中": "Mid", "高": "High", "暴": "Viol.", "暴力的": "Violent", "成人向け": "Adult", "画像": "Images", "動画": "Videos", "すべて": "All",
    "(NsfwAvatar/Banner相当: 非フォロワーのおすすめ除外)": "(like NsfwAvatar/Banner: excluded from For You for non-followers)",
    "(レート制限/仕様変更の可能性)": "(possibly rate-limited or X changed its API)",
    "Xから非表示": "Hidden by X",
    "あなたの「センシティブな内容を表示しない」設定の影響で出ていない可能性があります": "It may be hidden because of your \"hide sensitive content\" setting",
    "このポストは from: 検索にヒットしません(検索Ban・ゴーストBan・削除/非公開などの可能性)": "This post does not appear in from: search (possible search ban, ghost ban, deleted or private)",
    "このポストは from: 検索に表示されます": "This post appears in from: search",
    "でヒット(": " found (", "でヒットしません(検索Ban・投稿が古い場合も同じ結果になります)": " not found (same result for a search ban or an old post)",
    "アカウントにセンシティブフラグ(非フォロワーのおすすめ除外・検索に出にくい)": "Account has a sensitive flag (excluded from For You for non-followers, less visible in search)",
    "エラー:": "Error:", "セーフモード": "Safe mode", "確認の順番待ちです(1分に30回までにしています。少しあとで自動で確認します)": "Waiting for its turn (limited to 30 requests a minute; it will check again shortly)", "From検索の準備中です(少しあとで自動で確認します。押すとすぐ確認します)": "Preparing the From search (it will check again shortly; click to check now)", "X から「回数が多すぎる」と返されたため、15分ほど確認を止めています": "X said there were too many requests, so checks are paused for about 15 minutes", "セーフモード中は From検索などの自動の確認が止まっています(設定の「その他」でオフにできます)": "Automatic checks such as the From search are stopped in Safe mode (turn it off under \"Other\" in the settings)", "セーフモード中は取得できません(設定の「その他」でセーフモードをオフにしてください)": "Not available in Safe mode (turn Safe mode off under \"Other\" in the settings)", "セーフモードがオンです。シャドウバン判定・メディア一覧など、自動で行う通信が止まっています(下の「その他」でオフにできます)。": "Safe mode is on. Automatic requests such as the shadowban check and the media list are stopped (turn it off under \"Other\" below).", "セーフモード中は自動通信を停止しています": "Automatic requests are stopped in Safe mode",
    "ネガティブ感情(おすすめの順位付けに渡される)": "Negative sentiment (passed to For You ranking)",
    "\n参考(シャドウバンとは別の印): ": "\nFor reference (not a shadowban): ", "検索Banは検出されていません": "No search ban detected", "検索候補(サジェスト)に出ません": "Not in search suggestions",
    "検索に出ています。ただし、センシティブな内容を除く検索では出ません(未成年・年齢未設定・ログアウト中の人には見えにくい可能性があります)": "Appears in search, but not when sensitive content is excluded (may be less visible to minors, people with no age set and logged-out visitors)",
    "投稿から1時間以内で、まだ検索に載っていない可能性があります(少しあとで自動で確認し直します)": "Posted within the last hour and may not be in search yet (will be rechecked automatically)",
    "この名前のアカウントが見つかりません(IDの変更・凍結など)": "No account with this name was found (renamed, suspended, etc.)", "アカウントの情報を確かめられませんでした(少しあとで自動で確認し直します)": "Could not verify the account (will be rechecked automatically)",
    "アカウントが利用できない状態です(凍結・停止など)": "The account is unavailable (suspended, etc.)", "ブロック・ミュートの関係があると検索に出ないことがあるため、判定できません": "Cannot be judged: blocked or muted accounts may not appear in search",
    "X の検索が一時的に結果を返していません(5分ほどあとで自動で確認し直します)": "X search is temporarily returning no results (will be rechecked in about 5 minutes)",
    "前回確認した結果です(まもなく確認し直します)。": "Result of the previous check (will be rechecked soon). ", "今のところ疑いは見つかっていません。": "Nothing suspicious found so far. ", "確認の順番を待っています(画面に出たポストの投稿者を順に確認します)": "Waiting to be checked (authors of posts on screen are checked in turn)", "投稿直後で、まだ検索に載っていない可能性があります(10分ほどあとで自動で確認し直します)": "Just posted, so it may not be in search yet (it will check again in about 10 minutes)", "直近のFrom検索に出ています": "Shows up in a recent From search", "From検索に2回続けて出ませんでした(フォロー中のあなたにも出ないため、検索Banの可能性が高いです)": "Not found in two From searches in a row (hidden even from you as a follower, so a search ban is likely)",
    "フォロー中のためフォロワー視点です。ヒットしません(検索Banの可能性)": "You follow this account, so this is a follower's view. Not found (possible search ban)",
    "プロフィールからのみ閲覧可": "Viewable from profile only", "プロフィールのメディアがセンシティブ": "Profile media is sensitive", "プロフィール内容が不適切の可能性": "Profile content may be inappropriate",
    "ポストがセンシティブ判定で、あなたの表示設定により検索から除外された可能性があります": "The post may be marked sensitive and excluded from search by your display settings",
    "一時的な制限": "Temporary restriction", "不審/偽アカウント警告": "Suspicious/fake account warning", "乗っ取り疑い": "Possibly compromised",
    "件がセンシティブ(3/5でアカウントラベル化)": " sensitive (3 of 5 labels the account)", "件ヒット": " hits", "件中": " of ", "内部の検索確認がタイムアウトしました": "The internal search check timed out",
    "投稿・操作制限": "Posting/action limits", "投稿直後は検索インデックス未反映の可能性があります": "Right after posting, the search index may not be updated yet",
    "最近のポストが読み込まれていないため判定できません(ポストを表示してから再確認)": "Cannot judge because recent posts are not loaded (show posts, then check again)",
    "検索候補(サジェスト)に表示されます": "Appears in search suggestions",
    "検索候補に出ません(サジェストバン。新規/フォロワーが少ないアカウントでも出ない場合があります)": "Not in search suggestions (suggestion ban; new or small accounts may also not appear)",
    "段階的な利用制限(リーチ制限の可能性)": "Graduated access limits (possible reach limit)", "直近": "Recent ", "直近のFrom検索で ": "In the recent From search ",
    "確認がタイムアウトしました(クリックで再確認)": "The check timed out (click to retry)", "(クリックで再確認)": "(click to recheck)", "(From検索には出ています)": "(still shows up in From search)",
    "※公開コード(Under the Hood ラベル)に基づく推定で、100%正確ではありません。": "* An estimate based on the public code (Under the Hood labels); not 100% accurate.", "設定画面の「ポスト」タブでAPIキーを登録してください。": "Add an API key in the settings, \"Posts\" tab.",
    "自分のアカウントは検索候補に出ないため判定対象外です": "Your own account does not appear in suggestions, so it is not checked",
    "自分視点でヒットしません(自分の検索は不安定です)": "Not found from your view (searching yourself is unreliable)",
    "自分視点でヒットしません(自分の検索は不安定です。Under the Hood も確認してください)": "Not found from your view (searching yourself is unreliable; also check Under the Hood)",
    "X の検索の回数制限に達しました。": "X's search limit was reached. ", "自動の検索は15分に35回までにしています(X の回数制限に掛からないように)。": "Automatic searches are limited to 35 per 15 minutes (to stay under X's limit). ", "ごろに自動で確認し直します": " — it will check again automatically around then",
    "表示制限": "Visibility limit", "通信を抑制中です(Xの制限回避)": "Requests are throttled (to avoid X's limits)",
    "通常検索には出ますが、セーフサーチ視点(未成年/年齢未設定/ログアウト)では出ません(センシティブ関連ラベルの可能性)": "Appears in normal search but not with SafeSearch (minors, no age set, logged out) — possibly a sensitive label",
    "非フォロワーのおすすめ・未成年/年齢未設定/ログアウトから非表示": "Hidden from non-followers' For You and from minors, no-age and logged-out viewers",
    "非フォロワーへのおすすめ停止": "Not recommended to non-followers", "非公開アカウントです": "This is a private account", "非公開アカウントは検索候補に出ないのが通常です": "Private accounts normally do not appear in suggestions",
    "%(7%超で減点)": "% (demoted above 7%)", "(フォロワー以外へのおすすめから除外される場合があります)": "(may be excluded from For You for non-followers)",
    "(下書きはまだありません。下のボタンで今の入力を保存できます)": "(No drafts yet. Use the button below to save what you are typing.)",
    "(定型文はまだありません。下の欄から追加できます)": "(No snippets yet. Add one in the box below.)",
    "(有効な機能がありません。設定で「文字編集」の各有効化をオンにしてください)": "(Nothing is enabled. Turn on the options under \"Text tools\" in the settings.)",
    "(検索系は未確認)": "(search checks not done yet)", "(種類: ": "(type: ", ") / 暴力 ": ") / Violence ", ") 合計: フォロワー ": ") Total: followers ", "/ ぼかし ": "/ blur ",
    "/ クリックで異議申し立て画面を開きます": "/ Click to open the appeal page", "/ フォロー ": "/ following ", "/ 切替外 ": "/ not switched ", "/ 理由:": "/ Reason:", "/ 自分 ": "/ you ",
    "7%): フォロー外へのおすすめでスコアが×0.3になる可能性があります(2026年12月の公開コードで追加。Xが有効にしている場合のみ)": "7%): the score may be ×0.3 in For You for non-followers (added in the Dec 2026 public code; only if X enables it)",
    ": アダルト ": ": Adult ", "CSVを書き出す": "Export CSV", "ER一覧": "ER list", "ER一覧(最新": "ER list (latest ", "From検索": "From search", "From検索に出ません(検索Ban)": "Not in From search (search ban)",
    "Google Cloud Vision の SafeSearch(アダルト・きわどい・暴力の確からしさ)。画像をGoogleのサーバーへ送信して判定します。": "Google Cloud Vision SafeSearch (likelihood of adult, racy and violent content). The image is sent to Google's servers.",
    "OpenAI Moderation(omni)の sexual / violence スコア。画像をOpenAIのサーバーへ送信して判定します。": "OpenAI Moderation (omni) sexual / violence scores. The image is sent to OpenAI's servers.",
    "Xのメディアポリシーの区分(アダルト/過度な暴力)に沿った簡易推定。肌色・血色の画素から端末内で計算し、画像は外部に送信しません。": "A quick estimate based on X's media policy (adult / graphic violence), computed on your device from skin- and blood-colored pixels. The image is not sent anywhere.",
    "Xの通信設定を未取得です。プロフィールのメディア欄を一度開いてから、もう一度押してください": "X's request settings are not loaded yet. Open the profile's Media tab once, then press again",
    "X方針": "X policy", "← 戻る": "← Back", "↩️ 返信": "↩️ Replies", "⚠ センシティブ設定オン推奨": "⚠ Turn on the sensitive setting", "⛔被ブロック": "⛔Blocked you",
    "❤️ いいね": "❤️ Likes", "⭐ いいね": "⭐ Likes",
    "。この端末にだけ保存され、他の人には見えません。": ". Stored only on this device; nobody else can see it.",
    "「ポスト」タブを開くと計算されます": "Calculated when you open the Posts tab", "「ポスト」タブを開くと読み込まれます": "Loaded when you open the Posts tab",
    "あなたがフォローしています": "You follow them", "あなたがフォローしていますが、フォローされていません": "You follow them, but they don't follow you", "あなたがブロックしています": "You are blocking them",
    "いいねしたユーザー": "Liked by", "おすすめ(アルゴリズム配信)に表示されています": "Shown in For You (algorithmic)", "おすすめ/検索に出にくい要因:": "Factors that reduce For You / search reach:",
    "おすすめタブに出たフォロー中アカウントのポスト。": "A post from an account you follow, shown in the For You tab.",
    "おすすめ配信は確認されていません(ホームの「おすすめ」や検索を読み込むと更新されます)。": "Not seen in For You yet (updates when Home \"For you\" or search is loaded).",
    "お気に入りに追加": "Add to favorites", "このポストをX公式メニューの「興味がない」で非表示にします(おすすめの学習に反映されます)": "Hide this post with X's own \"Not interested\" (also trains For You)",
    "この端末での記録を表示(ひらくたびに記録)": "Show the history on this device (recorded each time you open)",
    "すべてのツイート": "All Tweets", "すべてのポスト": "All posts", "のポストをFrom検索": "'s posts in From search", "のポストをFrom検索(新しいタブ)": "'s posts in From search (new tab)", "のメディア": "'s media", "をFrom検索": " in From search",
    "アカウントが利用不可(凍結/停止など)": "Account unavailable (suspended, etc.)", "アカウントデータ未取得(読み込み後に判定されます)": "Account data not loaded (checked after loading)",
    "アダルト・暴力的なメディアは、投稿の「センシティブな内容を含む」設定をオンにしてください。": "For adult or violent media, turn on \"contains sensitive content\" for the post.",
    "インプレッション ": "Impressions ", "インプレッションが取得できないため算出できません": "Cannot calculate because impressions are unavailable", "インプレッションが取得できません": "Impressions unavailable", "エンゲージメント率 ": "Engagement rate ",
    "クリックでアカウントのリーチ指標グラフを表示": "Click to show the account's reach chart", "クリックで確認します": "Click to check", "クリックで詳細グラフを表示": "Click for a detailed chart",
    "コピーできませんでした": "Could not copy", "スクリーンネーム(@なし)をコピー": "Copy screen name (without @)",
    "センシティブを検出したポスト(": "Posts flagged sensitive (", "センシティブフラグ・プロフィール警告なし": "No sensitive flag or profile warning", "センシティブフラグ・警告なし": "No sensitive flag or warning", "センシティブ率": "Sensitive rate",
    "ツイート": "Tweet", "ツイートする": "Tweet", "データ未取得": "No data yet", "データ未取得(タイムライン読込後に判定されます)": "No data yet (checked after the timeline loads)",
    "ネガティブ減点": "Negativity demotion", "ネガティブ減点に該当したポスト(": "Posts hit by negativity demotion (", "ネガティブ減点の条件に該当(いいね": "Meets the negativity demotion rule (likes ",
    "フォロワーの増減": "Follower changes", "フォロワーの増減を表示": "Show follower changes", "フォロワー比": "Follower ratio", "フォロー中": "Following", "フォロー中タブの表示です": "This is the Following tab", "フォロー関係なし": "No follow relationship",
    "ブロックされています": "They block you", "ブロック中": "Blocking", "プロフィールデータ未取得": "Profile data not loaded", "プロフィール情報を未取得です。少し待ってから押してください": "Profile data is not loaded yet. Wait a moment and press again",
    "ホイール: 拡大縮小 / ドラッグ: 移動 / ダブルクリック: 戻す・拡大 / Esc: 閉じる": "Wheel: zoom / Drag: move / Double-click: reset or zoom / Esc: close",
    "ポストする": "Post", "ポストにセンシティブ判定(変更不可): 検索から非表示+年齢制限": "Post marked sensitive (locked): hidden from search + age-restricted",
    "ポストにセンシティブ判定: 「センシティブな内容を表示しない」設定の人の検索に出ない": "Post marked sensitive: hidden from search for people who hide sensitive content",
    "ポストのセンシティブ判定": "Post sensitivity", "ポストの文章をコピー": "Copy post text", "「リンクをコピー」のURLから追跡用の文字(?s=…&t=…)を取り除く": "Remove tracking parts (?s=…&t=…) from \"Copy link\" URLs","ポストの検索チェック": "Post search check", "ポストへの反応(リポスト・引用・いいね)": "Reactions (reposts, quotes, likes)",
    "ミュートするキーワードを追加": "Add a muted word", "ミュート中": "Muted", "メディアがありません": "No media", "メディアを保存する (": "Save media (", "メディア警告:": "Media warning:", "Xの表示に警告:": "Warning shown by X:",
    "(ブックマーク数が未取得のため含んでいません)": "(Bookmarks not loaded yet, so they are not included)",
    "ユーザー名(表示名)をコピー": "Copy display name", "ラベル・フラグ・検索Banは検出されていません": "No labels, flags or search ban detected", "リポスト÷いいね ": "Reposts ÷ likes ", "リーチ指標 ": "Reach ",
    "一部の国/地域で非表示:": "Hidden in some countries/regions:", "以上です": "That's all", "件あたり。公開カウントからの参考指標で、Xの実スコアは非公開です。": " posts. A reference based on public counts; X's real score is not public.",
    "件・リポスト÷いいね ": ", reposts ÷ likes ", "判定に失敗しました": "Check failed", "制限アクション:": "Limited actions:", "制限シグナル": "Restriction signals",
    "削除しないようにロック": "Lock against deletion", "削除ロックを解除": "Unlock deletion", "取得できませんでした:": "Could not load:", "取得元: ": "Source: ", "回 / 最終 ": " times / last ",
    "定型文を追加": "Add snippet", "平均ER": "Average ER", "年齢制限(メディアに警告オーバーレイ)": "Age-restricted (warning over media)", "投稿:": "Post:", "投稿一覧": "Posts", "投稿者": "Author",
    "投稿自体のフラグはありませんが、": "The post itself has no flag, but ", "文章をコピーしました": "Copied the text", "書き込み(定型文・下書き・返信相手の名前)": "Write (snippets, drafts, reply names)",
    "期間(": "Period (", "未フォロー": "Not following", "検索Ban・サジェストバンの両方に該当": "Both search ban and suggestion ban", "検索候補(サジェスト)に出ません(サジェストバン)": "Not in search suggestions (suggestion ban)",
    "片思い": "One-way (you)", "片思われ": "One-way (them)", "画像と動画を一緒に一覧表示します": "List images and videos together", "画像を読み取れませんでした": "Could not read the image",
    "相互フォロー": "Mutual", "相手があなたをフォローしています(あなたはフォローしていません)": "They follow you (you don't follow them)", "相手にブロックされています": "They block you",
    "編集 ": "Edited ", "自分のポストです": "This is your post", "行 ": "rows ",
    "表示中のタブで読み込まれたポストの最新10件(センシティブ率は最新5件)から計算します。Xの公開コード(2026-12-02 版)の考え方(エンゲージメント予測の重み付き和、ラベルによる配信抑制、直近5件中3件のセンシティブでラベル化、いいね50以上でリポスト÷いいねが7%超のポストのおすすめ減点)を参考にした推定値で、実スコアは非公開です。": "Calculated from the latest 10 posts loaded in this tab (sensitive rate: latest 5). An estimate modeled on X's public code (2026-12-02): weighted sum of predicted engagement, label-based limits, an account label when 3 of the latest 5 are sensitive, and the For You demotion for posts with 50+ likes and reposts ÷ likes above 7%. The real score is not public.",
    "表示制限:": "Visibility limit:", "記録はこの端末にだけ保存されます。プロフィールを開くたびに記録します。": "Records are stored only on this device, each time you open the profile.",
    "読み込み中…": "Loading…", "読み込み済みのポストのみ。インプレッションが取れない投稿は ER — になります。": "Loaded posts only. Posts without impressions show ER —.",
    "読み込み済みポストのエンゲージメント率の一覧とCSV書き出し": "Engagement rate list of loaded posts, with CSV export", "閉じる(Esc)": "Close (Esc)",
    "💬 反応": "💬 Reactions", "💬 引用": "💬 Quotes", "💬 引用したポスト": "💬 Quote posts", "💬 返信相手の名前を入れる": "💬 Insert reply names", "💾 今の入力を下書き保存": "💾 Save current text as draft", 
    "📄 下書き (": "📄 Drafts (", "📈 ER一覧": "📈 ER list", "📉 増減": "📉 Changes", "📥 保存": "📥 Save", "🔁 リポスト": "🔁 Reposts", "🔁 リポストしたユーザー": "🔁 Reposted by", "🔇ミュート": "🔇Muted", "🔖 ブックマーク": "🔖 Bookmarks",
    "🖼 メディア": "🖼 Media", "🚫 興味なし": "🚫 Not interested", "🚫ブロック": "🚫Blocking", "🤝 相互": "🤝 Mutual", "🤝相互": "🤝Mutual",
    "(文字なし)": "(no text)", "この内容で投稿しますか？": "Post this?", "として投稿": "posting as", "キャンセル": "Cancel",
    "表示する": "Show", "ファイルを選択": "Choose file", "選択されていません": "No file chosen", "午前": "AM", "午後": "PM",
    // ---- 2026-12 第2弾(画面) ----
    "投稿者の返信だけ表示": "Show only the author's replies", "すべての返信を表示": "Show all replies",
    "ポストが「おすすめ」の候補になれるのは、投稿から48時間までです(X の公開コードの MAX_POST_AGE)。": "A post can be a For You candidate only for 48 hours after posting (MAX_POST_AGE in X's open-source code).",
    "X の数え方での文字数(全角・絵文字は2、URLは23)。280を超える長文は Premium のみ投稿できます。": "Length as X counts it (full-width characters and emoji count 2, URLs 23). Posts over 280 need Premium.",
    "同じ人のポストが同じ「おすすめ」に並ぶと、2件目以降は評価が下がります(2件目 62.5%・3件目 43.75%…最低25%。X の公開コード)。間を空けると重なりにくくなります。前のポストの時刻は、このページで読み込んだ自分のポストから求めています。": "When several posts by the same person are in one For You feed, the later ones score lower (2nd 62.5%, 3rd 43.75% … down to 25%, per X's open-source code). Spacing posts out makes this less likely. The last post time comes from your own posts loaded on this page.",
    "⚠ おねだり表現": "⚠ Engagement bait ", "⚠ ハッシュタグ": "⚠ Hashtags",
    "「RTして」「返信して」「リンクを踏んで」のようなお願いは、X のラベル(PROMOTES_REPLIES / SHARES / CLICKS)の対象になり、付くと返信・共有・クリックの分の点数が0になります。": "Asking for reposts, replies or clicks can get X's labels (PROMOTES_REPLIES / SHARES / CLICKS), which set those parts of the score to 0.",
    "ハッシュタグは「おすすめ」の点数には加算されません。付けすぎるとスパムのように見えやすくなります。": "Hashtags add nothing to the For You score. Too many can look like spam.",
    "クリックで画像の説明(ALT)を開閉": "Click to open or close the image description (ALT)",
    // ---- 設定画面 ----
    "インプレッション数をタイムラインのポストに表示": "Show impression counts on timeline posts",
    "2026年12月15日の変更点(公開コード 2026-12-08 版 → 2026-12-15 版)": "Dec 15, 2026 changes (public code 2026-12-08 → 2026-12-15)",
    "・「性的にきわどい(SOFT_NSFW)」のポストを「おすすめ」から外す処理は、12月9日の版で既定が無効に戻りました。": "· Leaving \"sexually suggestive (SOFT_NSFW)\" posts out of For You went back to off by default in the Dec 9 version.",
    "・同じ画像・動画・引用元を使ったポストが「おすすめ」の候補に複数あるとき、点数がいちばん高い1件だけが残るようになりました(12月10日の版から既定で有効)。": "· When several For You candidates use the same image, video or quoted post, only the highest-scoring one is kept (on by default since the Dec 10 version).",
    "・おすすめのスコアの重みが変わりました(引用 5→7、「興味なし」 -55.72→-61.8、動画の投稿につながる予測 post_video 0→25)。post_video は公開コードに説明がなく、項目名からの推定です。": "· For You score weights changed (quote 5→7, \"not interested\" -55.72→-61.8, post_video, likely the chance of leading to a video post, 0→25). The public code does not explain post_video; its meaning is inferred from the name.",
    "・別の映像を重ねて中身を隠した動画を調べる処理が追加されました(いいね64以上の動画ポストのうち、まず1%が対象)。": "· A check for videos that hide their content under another overlaid video was added (for now 1% of video posts with 64 or more likes).",
    "・「おすすめ」の各ポストの下に、順位の決め手になった反応を表示する機能(Under the Hood)の準備が入りました(既定は無効)。": "· Groundwork was added for showing, under each For You post, the reactions that decided its rank (Under the Hood; off by default).",
    "・ネガティブ減点は、引き続き既定で無効です。": "· Negativity demotion is still off by default.",
    "画像のALT(代替テキスト)をポストの下に表示": "Show image ALT text under the post", "スレッドに「投稿者の返信だけ表示」ボタン": "\"Show only the author's replies\" button in threads",
    "判定の「おすすめ」の後ろに残り時間(投稿から48時間)を表示": "Show the time left in For You (48 hours after posting) after the \"For You\" check",
    "投稿画面に文字数(Xの数え方。全角・絵文字は2、URLは23)を表示": "Show the character count in the post editor (X's way: full-width and emoji count 2, URLs 23)",
    "投稿画面に「前の自分のポストから○分」を表示": "Show \"time since your last post\" in the post editor",
    "投稿画面で「RTして」などのおねだり表現・ハッシュタグの付けすぎを注意": "Warn about engagement bait (\"please RT\" etc.) and too many hashtags in the post editor",
    "「高度なミュートに追加」(x.com のページのみ)": "\"Add to Advanced mute\" (x.com pages only)",
    "x.com では項目が2つになるため、右クリックメニューの「X Customize Utility」の中にまとめて表示されます。": "On x.com there are two items, so they appear under \"X Customize Utility\" in the right-click menu.",
    "(いいね+リポスト+引用+返信+ブックマーク)÷インプレッション×100。3%以上=高め、1%未満=低め。": "(likes + reposts + quotes + replies + bookmarks) ÷ impressions × 100. 3% or more = high, under 1% = low.",
    "性的にきわどい(ソフトNSFW)": "Sexually suggestive (soft NSFW)", "性的にきわどい内容の可能性があると自動判定されたポストに付くラベル。成人向けをあまり見ない人の「おすすめ」(フォロー外)から外す処理が12月8日の版で有効になりましたが、12月9日の版で既定が無効に戻りました。新しいアカウント向けの同じ処理も、既定は無効です。": "A label for posts auto-detected as possibly sexually suggestive. Leaving them out of For You for non-followers who rarely view adult content was turned on in the Dec 8 version, but went back to off by default in the Dec 9 version. The same rule for new accounts is also off by default.",
    "返信稼ぎの疑い": "Possible reply bait", "返信を不自然に増やす狙いがあると自動判定されたポストに付くラベル(2026年12月追加)。ホームの順位付けで「返信されそうな度合い」が数えられなくなります。": "A label for posts auto-detected as trying to artificially drive replies (added Dec 2026). Predicted replies are not counted when ranking it in Home.", "共有稼ぎの疑い": "Possible share bait", "共有を不自然に増やす狙いがあると自動判定されたポストに付くラベル(2026年12月追加)。ホームの順位付けで「共有されそうな度合い」が数えられなくなります。": "A label for posts auto-detected as trying to artificially drive shares (added Dec 2026). Predicted shares are not counted when ranking it in Home.", "クリック稼ぎの疑い": "Possible click bait", "クリックを不自然に増やす狙いがあると自動判定されたポストに付くラベル(2026年12月追加)。ホームの順位付けで「ポストを開かれそうな度合い」と開いたあとの閲覧時間が数えられなくなります。": "A label for posts auto-detected as trying to artificially drive clicks (added Dec 2026). Predicted clicks into the post and time spent after clicking are not counted when ranking it in Home.",
    "おすすめ(フォロー外)からの除外は、今は既定で無効": "Removal from For You (non-followers) is currently off by default", "順位付けで該当する反応の予測を数えない": "That predicted reaction is not counted in ranking",
    "2026年12月8日の変更点(公開コード 2026-12-02 版 → 2026-12-08 版)": "Dec 8, 2026 changes (public code 2026-12-02 → 2026-12-08)",
    "・「性的にきわどい(SOFT_NSFW)」ラベルが付いたポストは、成人向けをあまり見ない人の「おすすめ」で、フォローしていない人には出なくなりました(フォロワーには表示。既定で有効)。これまでは新しいアカウントだけが対象でした。このラベルは画面からは分からないため、Under the Hood のレポートで確認してください。": "· Posts with the \"sexually suggestive (SOFT_NSFW)\" label are no longer shown in For You to non-followers who rarely view adult content (followers still see them; on by default). Before, only new accounts were affected. The label is not visible on screen, so check your Under the Hood report.",
    "・Under the Hood に新しいラベル「性的にきわどい(SOFT_NSFW)」「返信稼ぎ・共有稼ぎ・クリック稼ぎの疑い(PROMOTES_REPLIES / SHARES / CLICKS)」が追加されました。稼ぎの疑いが付くと、その反応の予測が順位付けで数えられなくなります。": "· Under the Hood has new labels: \"sexually suggestive (SOFT_NSFW)\" and \"possible reply / share / click bait (PROMOTES_REPLIES / SHARES / CLICKS)\". With a bait label, that predicted reaction is not counted in ranking.",
    "・おすすめのスコアの重みが変わりました(いいね 0.5→0.708、「興味なし」 -47.52→-55.72 など)。何にでも反応する人の反応を割り引く補正も有効になりました。": "· For You score weights changed (like 0.5→0.708, \"not interested\" -47.52→-55.72, etc.). A correction that discounts reactions from people who react to everything is now on too.",
    "・ネガティブ減点は、公開コードの既定値ではまだ無効です。": "· Negativity demotion is still off by default in the public code.",
    "1か月": "1 month", "1年": "1 year", "1日": "1 day", "2026年12月の変更点(公開コード 2026-11-21 版 → 2026-12-02 版)": "December 2026 changes (public code 2026-11-21 → 2026-12-02)",
    "24時間表記": "24-hour", "3日": "3 days", "4週": "4 weeks", "6か月": "6 months", "7日": "7 days", "14日": "14 days",
    "@スクリーンネーム または 数字ID": "@screen name or numeric ID", "@スクリーンネーム を入力して手動追加": "Enter an @screen name to add", "@スクリーンネーム を入力して追加": "Enter an @screen name to add", "@ユーザーID を入力して追加": "Enter an @user ID to add",
    "API=Xの内部APIをフックできた回数 / React=ポスト内部データを読めた回数 / ユーザー=取得したユーザー数 / ポスト=取得したポスト数 / エラー=処理中に出た例外の件数。数が増えていれば正常に動いています(エラーが多いときは拡張機能やXのタブを再読み込みしてください)。": "API = times X's internal API was captured / React = times post data was read / Users = users collected / Posts = posts collected / Errors = exceptions. Growing numbers mean it is working (if there are many errors, reload the extension or the X tab).",
    "ER(エンゲージメント率)": "ER (engagement rate)", "Google Cloud Vision の APIキー": "Google Cloud Vision API key", "Grokのボタン": "Grok buttons", "OpenAI の APIキー": "OpenAI API key", "Twitter風にする": "Make it look like Twitter",
    "URL(例: https://x.com/i/bookmarks)": "URL (e.g. https://x.com/i/bookmarks)", "URLのマーカー": "URL highlight", "URLの下線": "URL underline", "Under the Hood を開く": "Open Under the Hood", "Xのタブを再読み込み": "Reload the X tab",
    "zipから読み込んだ拡張機能は、Chromeが自動では更新しません。新しいバージョンが出たら、拡張機能のアイコンに「NEW」と表示し、この画面の上部で知らせます。確認ではGitHubの公開情報(最新のバージョン番号)を取得するだけで、あなたの情報は送信しません。セーフモード中は自動で確認しません。": "An extension loaded from a zip is not updated automatically by the browser. When a new version is out, the icon shows \"NEW\" and this page tells you at the top. The check only reads public info from GitHub (the latest version number); none of your data is sent. No automatic checks in Safe mode.",
    "zipをダウンロード": "Download zip", "① X方針の推定(端末内で計算。画像は外部に送信しません)": "① X policy estimate (on your device; images are not sent)",
    "②③は、添付した画像(動画は途中の1コマ)を各社のサーバーへ送信して判定します。APIキーはこのブラウザ内にだけ保存されます。": "② and ③ send the attached image (one frame for videos) to each company's servers. API keys are stored only in this browser.",
    "③ OpenAI Moderation(画像対応)": "③ OpenAI Moderation (images)", "「X で検索」": "\"Search X\"", "「○年○月からXを利用」を非表示": "Hide \"Joined month year\"", "「いま」を見つけよう": "What's happening", "「さらに表示」を最初から展開": "Expand \"Show more\" from the start", "「フォロー中」の並び順": "\"Following\" order",
    "「ポストする」を押したときに確認する(誤爆防止。Ctrl+Enter も対象)": "Confirm before posting (prevents accidents; Ctrl+Enter too)",
    "「削除しないようにロック」を…メニューに追加(削除の下)": "Add \"Lock against deletion\" to the … menu (below Delete)", "「新しいポストを表示」(タイムライン上部の新着の案内)": "\"Show new posts\" (new-post notice at the top of the timeline)",
    "「記録する期間」で選んだ日数以内に投稿されたポストでセンシティブを検知した場合だけ記録します。各記録に投稿者の@ID・投稿日時・検知からの残り時間(1日)・解除済みを表示し、アカウント(@ID)ごとに分けて表示します。": "Records only posts made within the chosen period that were detected as sensitive. Each record shows the author's @ID, post time, time left since detection (1 day) and whether it was lifted, grouped by account.",
    "「認証される」(非プレミアム時のボタン)": "\"Get verified\" (button for non-Premium)", "いいね": "Likes", "いいね(ピンク)・リポスト(緑)を左の縦線で強調": "Mark liked (pink) and reposted (green) posts with a left bar", "いいね/通知のハートを星(⭐)にする": "Use a star (⭐) for likes/notifications",
    "いいね50以上でリポスト÷いいねが7%を超えるポストは、フォロー外へのおすすめでスコアが×0.3になる可能性があります。ポストの「おすすめ」に「減点注意」と表示します。": "Posts with 50+ likes and reposts ÷ likes above 7% may get ×0.3 in For You for non-followers. The post's For You badge shows \"Demotion risk\".",
    "おすすめ(ホームのタブ)": "For you (Home tab)", "おすすめユーザー": "Who to follow", "お気に入り": "Favorites",
    "お気に入りに追加したユーザーは、X上で名前の横に★または❤️が付きます。各ユーザーの ★/❤️ は一覧のボタンで切り替えられます。一覧のアイコンや名前をクリックするとプロフィールを開きます。": "Favorite users get a ★ or ❤️ next to their name on X. Switch ★/❤️ per user with the button in the list. Click an icon or name to open the profile.",
    "お気に入りの名前の横に★or♥を表示": "Show ★ or ♥ next to favorites' names", "ここに異議申し立てURLが自動で表示されます": "The appeal URL appears here automatically", "このアカウントを統計から削除": "Remove this account from stats", "このツールについて": "About",
    "これまで表示したユーザーの対応表から変換します。未取得の場合は、そのプロフィールを一度開くと取得できます。": "Converts using the users you have seen. If missing, open that profile once.",
    "すべての設定を既定値に戻します(オン/オフ・色・書式など)。定型文・下書き・お気に入り・各記録・APIキーなどの保存データは消えません。押すと確認のため2回押しになります。": "Resets all settings to defaults (toggles, colors, formats). Saved data such as snippets, drafts, favorites, records and API keys is kept. Press twice to confirm.",
    "その他": "Other", "ぼかし(プライバシー)": "Blur (privacy)", "ぼかしの濃さ": "Blur strength", "アイコンを四角にする": "Square avatars", "アカウント": "Account",
    "次のどちらかに当てはまると「疑い」になります。(1) X がアカウントに印（センシティブ判定・プロフィールの警告・段階的な利用制限）を付けている。(2) From検索にポストが出ない（X の検索は一時的に空になることがあるため、時間をあけて2回確かめます）。どちらが理由かは、欄にカーソルを乗せると出ます。まだ確かめ終わっていない間は灰色の「なし」です。100%正確ではありません。": "\"Suspected\" is shown when either applies: (1) X has put a mark on the account (sensitive, profile warning, graduated access), or (2) its posts do not show up in From search (checked twice with a gap, because X's search is sometimes temporarily empty). Hover over the badge to see which one. A grey \"None\" means the checks are not finished yet. Not 100% accurate.", "センシティブなアカウントと判定されています": "Marked as a sensitive account", "シャドウバンの疑いがあります": "Shadowban suspected",
    "シャドウバンの疑いはありません": "No shadowban suspected", "今のところ疑いは見つかっていません": "Nothing suspicious found so far", "・アカウントの印: ありません": "- Account marks: none",
    "・アカウントの印: まだ取得できていません": "- Account marks: not loaded yet", "・アカウントの印: ": "- Account marks: ", "・From検索: 出ています": "- From search: shows up",
    "・From検索: 出ません(時間をあけて": "- From search: does not show up (checked ", "回確認。検索Banの可能性)": " times with a gap; possible search ban)", "・From検索: 1回出ませんでした。一時的なこともあるため、1分半ほどあとにもう一度確かめます": "- From search: did not show up once. This can be temporary, so it will be checked again in about 90 seconds",
    "・From検索: 決められません(": "- From search: cannot tell (", "・From検索: 印があるため確かめていません(押すと確かめます)": "- From search: not checked because of the marks (click to check)", "・From検索: セーフモード中は確認が止まっています": "- From search: checks are stopped in Safe mode",
    "・From検索: 非公開・ブロック・ミュートのため確かめていません": "- From search: not checked (protected, blocked or muted)", "・From検索: 確認の順番待ちです": "- From search: waiting for its turn", "・From検索: ": "- From search: ", "・検索候補(サジェスト): 出ません(参考)": "- Search suggestions: does not show up (for reference)",
    "※推定のため、100%正確ではありません。": "* An estimate; not 100% accurate.", "最近のポストがまだ読み込まれていません": "recent posts have not been loaded yet", "投稿してすぐは、まだ検索に載っていないことがあります": "posts may not be in search yet right after posting",
    "アカウントスコア": "Account score", "エンゲージメント率": "Engagement rate", "キーワード(TL・プロフィール・ポスト・DM)": "Keywords (timeline, profile, posts, DMs)", "キーワード強調を有効にする": "Enable keyword highlight",
    "クリエイタースタジオ": "Creator Studio", "コピー": "Copy", "コミュニティ": "Communities", "サイドメニュー": "Side menus", "シャドウバンの記録(7日・14日・1か月での解除)": "Shadowban records (lifted at 7 days, 14 days, 1 month)", "シャドウバンの記録をすべて消す": "Clear all shadowban records",
    "スクリーンネーム ↔ ID 変換": "Screen name ↔ ID", "スクリーンネームコピー": "Copy screen name", "スクリーンネーム追加・お気に入りリスト": "Add screen name / favorites list", "スクロール中に出るおすすめユーザー": "Who to follow while scrolling", "スペースを作成": "Create a Space",
    "センシティブなどの問題がある時のみ表示": "Show only when there is a problem", "センシティブのぼかしだけを解除": "Remove only the sensitive blur", "センシティブの記録(ログイン中のアカウント・ユーザーごと)": "Sensitive records (logged-in account, per user)", "センシティブラベルを初回に自動展開": "Open sensitive labels the first time",
    "センシティブ判定の解説": "About sensitivity checks", "センシティブ判定への異議申し立て": "Appeal a sensitive label", "センシティブ率(「直近」の範囲)": "Sensitive rate (\"recent\" range)", "センシ件数": "Sensitive count", "セーフモード(自動で行う通信をすべて停止)": "Safe mode (stop all automatic requests)",
    "チェックで表示/非表示、「もっと見る/左」で表示場所、↑↓で並び順を項目ごとに設定できます。自作項目はメニュー名とURLを入れて追加してください。": "Check to show/hide, choose \"More/Left\" for the place, and ↑↓ for the order. Add your own item with a name and URL.",
    "テーマ変更": "Theme", "データのバックアップ(拡張の入れ直し対策)": "Backup (in case you reinstall)", "ネガティブ減点(2026年12月追加)": "Negativity demotion (added Dec 2026)", "ハッシュタグのマーカー": "Hashtag highlight", "ハッシュタグの下線": "Hashtag underline", "バージョン": "Version", "ビジネス": "Business", "フォロワー": "Followers",
    "フォロワー÷フォロー比(40%)と直近ポストの平均ER(60%)からの参考値。センシティブ率や制限シグナルで下がります。Xの実際のスコアではありません。": "A reference from followers ÷ following (40%) and the average ER of recent posts (60%). Lowered by the sensitive rate and restriction signals. Not X's actual score.",
    "フォローする": "Follow", "フッター(利用規約・プライバシー・© X Corp. 等)": "Footer (Terms, Privacy, © X Corp. etc.)", "ブックマーク数の表示": "Show bookmark count", "ブラウザの右側にサイドパネルで表示(Xを再読み込みしても残ります)": "Show in the side panel on the right (stays when X reloads)", "ブラック": "Dark", "ブースト(ポスト)": "Boost (post)",
    "プレミアム": "Premium", "プレミアムにサブスクライブ": "Subscribe to Premium", "プロフィール: シャドウバン": "Profile: shadowban", "プロフィール: センシティブ": "Profile: sensitive", "プロフィールの「…」メニューに「お気に入りに追加/削除」を出す": "Add \"Add/remove favorite\" to the profile … menu",
    "プロフィールの表示(ボタン順: スコア・ER一覧・増減・From検索・メディア)": "Profile buttons (order: Score, ER list, Changes, From search, Media)", "プロフィールの関係表示(相互・片思い等)": "Relationship on profiles (mutual, one-way…)", "プロフィールへのリンクを常に新しいタブで開く": "Always open profile links in a new tab",
    "プロフィールやポストで「シャドウバン 疑い」を検知したアカウントを、スクリーンネーム付きで記録します。各記録に検知日時と、7日・14日・1か月での解除までの残り時間を表示します(過ぎた期間は非表示)。1か月以上検知が続く場合は「1か月以上シャドウバンされています」、検知されなくなった場合は「解除済み」と表示します。手動での追加・削除もできます。": "Records accounts detected as \"Shadowban suspected\" on profiles or posts, with screen names. Each record shows the detection time and time left until 7 days, 14 days and 1 month (past periods hidden). Shows \"Shadowbanned for over a month\" if it lasts longer, or \"Lifted\" once no longer detected. You can also add or remove records.",
    "プロフィール・判定": "Profile & checks", "ホワイト": "Light", "ホームを「フォロー中」で開く": "Open Home on \"Following\"", "ボタンの非表示": "Hide buttons", "ポスト": "Posts", "ポスト: おすすめ": "Post: For You", "ポスト: シャドウバン": "Post: shadowban", "ポスト: センシティブ": "Post: sensitive",
    "ポストIDまたはURLを入力して手動追加": "Enter a post ID or URL to add", "ポストのURL(例: https://x.com/user/status/123…)": "Post URL (e.g. https://x.com/user/status/123…)", "ポストのURL(貼り付けると自動でURLを作成)": "Post URL (paste it and the URL is built automatically)", "ポストの「削除」(…メニュー内)": "\"Delete\" in the post … menu", "ポストの文字を非表示": "Hide post text",
    "ポストへの反応": "Reactions", "ポスト下": "Below post", "ポスト詳細にアカウントの場所を表示": "Show the account's location on post pages", "マーカー": "Highlight", "マーカー・下線": "Highlights & underlines", "メディアを保存する": "Save media", "メディアを開いた初回を「画像」にする": "Open the Media tab on \"Images\" first",
    "メニュー": "Menu", "メニュー名": "Menu name", "ユーザーID(ポストのURLから自動入力。@名前も可)": "User ID (filled from the post URL; @name also works)", "ユーザー名コピー": "Copy display name", "ライブ放送": "Live", "リンク": "Links", "リーチ指数(スコア 0〜100)": "Reach index (score 0–100)", "リーチ指標・シャドウバンの解説": "About reach and shadowbans",
    "レポート(JSON)を取り込む": "Import report (JSON)", "レポートをリセット": "Reset report", "ロック追加": "Add lock", "ワンクリックで即ブロック": "Block in one click",
    "・フォロー外へのおすすめで、いいね50以上かつリポスト÷いいねが7%超のポスト(または、リンクを開く予測が高いポスト)のスコアを×0.3にする「ネガティブ減点」が追加されました(Xが有効にしている場合のみ)。": "· Added \"negativity demotion\": in For You for non-followers, posts with 50+ likes and reposts ÷ likes above 7% (or a high predicted link-open rate) get ×0.3 (only if X enables it).",
    "・ポストに「ネガティブ感情(NegativeSentiment)」ラベルが付くようになりました(Grokの安全確認で判定)。": "· Posts can now get a \"NegativeSentiment\" label (decided by Grok's safety check).",
    "・ミュートしたアカウントは、フォロー中でも通知に出なくなりました。": "· Muted accounts no longer appear in notifications, even if you follow them.",
    "・同じポスト・同じメディアの重複をおすすめから外す処理、30秒超の動画の「最後まで見られる予測」をスコアに加える項目が追加されました(どちらも既定は無効)。": "· Added removal of duplicate posts/media from For You, and a score term for predicted completion of videos over 30 seconds (both off by default).",
    "・自分を@メンションしたポストへの返信は、自動の取り締まり(スパム判定など)の対象外になりました。": "· Replies to posts that @mention you are no longer subject to automatic enforcement (spam checks, etc.).",
    "一致したポストをタイムライン上で非表示にします(ローカル)。/…/ で正規表現、/…/i で大文字小文字無視、@名前 で投稿者、#タグ も使えます。": "Hides matching posts on the timeline (locally). Use /…/ for regex, /…/i to ignore case, @name for an author and #tag for hashtags.",
    "上をオンにすると、ポストの…メニューの「削除」の下に「削除しないようにロック」が追加されます。ロックしたポストは…メニューの「削除」が非表示になります。下は現在ロック中のポスト一覧です(ポストページのURL／IDからも手動で追加できます)。": "When on, \"Lock against deletion\" is added below \"Delete\" in the post … menu. Locked posts have \"Delete\" hidden. Below is the list of locked posts (you can also add one by URL or ID).",
    "下の3つのどれかを有効にすると、投稿・返信画面に「📝 書き込み」ボタンが出ます(定型文・下書き・返信相手の名前)。": "Turn on any of the three below to get a \"📝 Write\" button in the post/reply box (snippets, drafts, reply names).",
    "下書き(ローカル保存・API不使用)": "Drafts (saved locally, no API)", "下書きの有効化": "Enable drafts", "下書きを入力して「保存」。投稿・返信画面の 📝 → 📄下書き から呼び出せます": "Type a draft and press \"Save\". Insert it from 📝 → 📄 Drafts in the post/reply box",
    "下線": "Underline", "人気": "Popular", "今すぐ確認": "Check now", "使っていないアカウントをぼかす(カーソルで解除)": "Blur inactive accounts (hover to reveal)", "保存": "Save", "全般": "General",
    "公式の説明(英語)": "Official description", "公開コード(xai-org/x-algorithm)を第三者が読み解いた内容に基づく説明で、本番と同じとは限りません。時刻は拡張機能が検知した時刻で、Xがラベルを付けた正確な時刻ではありません。": "Based on a third-party reading of the public code (xai-org/x-algorithm); production may differ. Times are when the extension detected it, not exactly when X applied the label.",
    "共有メニュー": "Share menu", "共有メニューに「ポストの文章をコピー」": "\"Copy post text\" in the share menu", "共有メニューに「ポストの検索チェック」": "\"Post search check\" in the share menu", "判定の表示": "Checks to show", "削除": "Delete", "削除ロック": "Delete lock", "取得状況": "Status",
    "右クリックメニュー(文字を選んで右クリック)": "Right-click menu (select text and right-click)", "右サイドメニュー・タイムライン": "Right sidebar & timeline", "変換": "Convert", "変更なし": "No change", "変更点を見る": "See what's new",
    "定型文(投稿・返信画面の 📝 から挿入)": "Snippets (insert from 📝 in the post/reply box)", "定型文の有効化": "Enable snippets", "定型文を入力して「追加」": "Type a snippet and press \"Add\"",
    "定型文・強調・高度なミュート・ER/増減の記録・センシティブの記録・お気に入り・APIキーを含め、1つのJSONに書き出し/読み込みできます。拡張を入れ直す前に書き出せば、あとから戻せます。": "Export/import snippets, highlights, Advanced mute, ER/follower records, sensitive records, favorites and API keys as one JSON. Export before reinstalling to restore later.",
    "左サイドメニューの非表示": "Hide in the left menu", "年のみ非表示": "Hide year only", "広告": "Ads", "強調したい言葉を入力して「追加」(複数登録できます)": "Type a word to highlight and press \"Add\" (you can add several)", "投稿・返信": "Posting & replies", "投稿・返信画面に「@○○として投稿」を表示": "Show \"posting as @name\" in the post/reply box",
    "折れ線": "Line", "拡張機能を再読み込み": "Reload extension", "括弧で追記": "Add in brackets", "指標": "Metric", "推定を表示する": "Show estimates", "推移グラフ(アカウントごと・この端末内)": "Trend charts (per account, this device)", "数値を詳細表示": "Show exact numbers", "数字": "Numbers",
    "文字のみのポストを非表示(画像・動画のみ表示)": "Hide text-only posts (show media posts only)", "文字編集": "Text tools", "新しいバージョンを自動で確認する(GitHub、12時間ごと)": "Check for new versions automatically (GitHub, every 12 hours)",
    "日付が先": "Date first", "日付ごと": "Per day", "日時の並び順": "Date/time order", "日時の表示": "Date/time display", "日時・数値": "Date, time & numbers", "日本語": "日本語", "時刻が先": "Time first", "時刻の書式": "Time format", "時間ごと": "Per hour",
    "更新のしかた: zipを展開し、中の「x-customize-utility」フォルダの中身で、今読み込んでいるフォルダを上書き → 下の「拡張機能を再読み込み」を押す → x.com を再読み込み。設定や記録はそのまま残ります。": "How to update: unzip, then overwrite the folder you loaded with the contents of the \"x-customize-utility\" folder inside → press \"Reload extension\" below → reload x.com. Settings and records are kept.",
    "更新の確認": "Updates", "最新": "Latest",
    "最新5件(件数。リポストも含み、リポストは元ポストの状態)で数えます。公開コード(safety-label-user-agg)では、ポストに新しく NSFW_HIGH_PRECISION が付いたとき、最新5ポストのうち60日以内の同ラベルが3件以上でアカウントにラベル(7日)。2026-12-15 版の公開コードでもこのルールは変わっていません。": "Counted over the latest 5 posts (including reposts, using the original post's state). In the public code (safety-label-user-agg), when a post newly gets NSFW_HIGH_PRECISION and 3 or more of the latest 5 posts have that label within 60 days, the account is labeled (7 days). The 2026-12-15 code keeps this rule.",
    "期間": "Period", "本日のニュース": "Today's News", "棒": "Bars", "検索バー": "Search bar", "添付メディアのセンシティブ推定(投稿画面)": "Sensitivity estimate for attached media (post box)", "画像の「画像を編集」(Grok)ボタン": "\"Edit image\" (Grok) button on images",
    "画像の詳細表示でズーム(ホイールで拡大)": "Zoom in the image view (scroll to zoom)", "画像を常に高画質で読み込む": "Always load high-quality images",
    "異議申し立てを表示(自分のポストの「センシティブ あり」バッジのクリック)": "Enable appeals (click the \"Sensitive Yes\" badge on your post)", "相互フォローのとき「フォロー中」ボタンを隠す": "Hide the \"Following\" button for mutuals", "短縮URL(t.co)を本来のURLで表示し、直接開く": "Show the real URL instead of t.co and open it directly",
    "統計に出すアカウントは「追加」で手動登録、「削除」で解除します(自動では増えません)。登録したアカウントは、X上で見かけるとフォロワー数を記録します(この端末内のみ)。点/棒にカーソルを合わせると詳細な数値が出ます。": "Add accounts to the stats with \"Add\" and remove them with \"Delete\" (nothing is added automatically). Follower counts are recorded when you see the account on X (this device only). Hover a point/bar for details.",
    "統計・情報": "Stats & info", "編集をやめる": "Stop editing", "編集済みのポストに編集回数を表示": "Show the edit count on edited posts", "自分のプロフィールでは誕生日を非表示(他人は表示)": "Hide the birthday on your own profile (others still shown)",
    "自動 / Auto": "自動 / Auto", "表示": "Display", "表示・並び順": "Display & order", "表示・外観": "Display & appearance", "複数メディアを横スクロールなしで一括表示": "Show multiple media at once without sideways scrolling", "見た目・メディア": "Look & media", "言語 / Language": "言語 / Language", "記事": "Articles",
    "記録する期間": "Recording period", "記録なし": "No records", "記録をすべて消す": "Clear all records", "設定": "Settings", "設定の初期化": "Reset settings", "設定をすべて初期化": "Reset all settings", "設定・データを書き出す": "Export settings & data", "設定・データを読み込む": "Import settings & data",
    "話題を検索": "Explore", "詳細のみ": "Exact only", "認証バッジ(プレミアム導線は対象外)": "Verified badges (not the Premium links)", "誕生日": "Birthday", "誕生日から年齢を表示": "Show age from the birthday", "語句 / /正規表現/ / @ユーザー / #タグ を入力して「追加」": "Enter a word, /regex/, @user or #tag and press \"Add\"",
    "読み込み時に自動で判定": "Check automatically when loaded", "返信": "Reply", "返信の並び順": "Reply order", "返信相手の名前を入れるの有効化": "Enable inserting reply names", "追加": "Add", "追加項目": "Extra items", "通知欄のプライバシー(カーソルで解除)": "Notification privacy (hover to reveal)", "通話": "Calls",
    "鍵垢のポストをぼかす(カーソルで解除)": "Blur private accounts' posts (hover to reveal)", "鍵垢の名前をマーカーで強調": "Highlight private accounts' names", "閉じる": "Close", "開く": "Open",
    "開くのはX公式の異議申し立て画面です。ラベルが付いている自分のポストでのみ使えます(付いていないポストでは空白やエラーの画面になります)。Xのアプリでは開けないのでブラウザで開き、「Appeal this label」から申し立ててください。申し立ては1ポストにつき1回です。スクリーンネームは対応表から、無ければ開いている x.com のタブ経由でIDに変換します。": "This opens X's official appeal page. It only works for your own posts that have the label (otherwise the page is blank or an error). It does not open in the X app, so use a browser and choose \"Appeal this label\". One appeal per post. Screen names are converted to IDs from the lookup table, or through an open x.com tab.",
    "関係をどの場面でも表示(ポスト・一覧・ホバー)": "Show relationships everywhere (posts, lists, hover cards)", "関連性": "Relevance", "隠された返信(攻撃的な内容・スパムの可能性)を自動で表示": "Automatically show hidden replies (offensive or probable spam)", "集計": "Group by", "非表示": "Hidden", "高度なミュート(Xの標準より細かい条件)": "Advanced mute (finer than X's own)",
    "📈 ER一覧・CSV書き出し": "📈 ER list & CSV export", "📉 フォロワー/フォローの増減を記録(この端末内のみ)": "📉 Record follower/following changes (this device only)", "📌 ピン止め": "📌 Pin", "🔍 From検索": "🔍 From search", "🖼 メディア(画像と動画を一覧表示)": "🖼 Media (images and videos together)", "🚫 「興味なし」ボタン": "🚫 \"Not interested\" button",
    "(アカウント未登録)": "(no accounts added)", "(ファイルの更新日)": "(file modified date)", "(ポストにラベルが残っていれば、ポストの「…」から申し立てできます)": "(if the post still has the label, you can appeal from the post's … menu)", "(不明)": "(unknown)", "(名前未取得)": "(name unknown)", "(当時 ": "(then ",
    "(更新があります)": "(update available)", "(最新です)": "(up to date)", "(最新の分だけ一覧に出ています)": "(only the latest are listed)", "(期間内のポストの5%を超えると一覧は出ません。3件以下なら常に出ます)": "(not listed above 5% of posts in the period; always listed if 3 or fewer)",
    "/ エラー ": "/ errors ", "/ ポスト ": "/ posts ", "/ ユーザー ": "/ users ", "/ ログイン中:": "/ logged in:", "/ ログイン中: 未取得": "/ logged in: unknown", "/ 取り込み: ": "/ imported: ", "/ 最新: v": "/ latest: v", "/ 検知 ": "/ detected ", "/ 確認: ": "/ checked: ", "/ 確認できませんでした(": "/ could not check (",
    "1か月以上シャドウバンされています": "Shadowbanned for over a month",
    "2026年12月に追加されたラベル。Grokによるポストの安全確認で、悲観(doom)・怒り(outrage)などの感情スコアからネガティブと判定されたポストに付きます。おすすめの順位付けに渡されます(公開コードでは、まだ順位を直接下げる処理には使われていません)。": "A label added in December 2026. Grok's post safety check applies it to posts judged negative from emotion scores such as doom and outrage. It is passed to For You ranking (the public code does not yet use it to lower rank directly).",
    ": 取得中…": ": loading…", ": 未取得(x.com を開いた状態でもう一度お試しください)": ": not found (try again with x.com open)", ": 未取得(そのプロフィールを一度開くと取得できます)": ": not found (open that profile once)",
    "Xのタブを開いて確認してください": "Open an X tab and check", "Xの可視性ラベル": "X visibility label", "Xの表示のされやすさに関するラベルです。このラベルの公式な詳細定義は公開されていません。": "A label about how visible content is on X. Its official detailed definition is not public.",
    "※ラベル名からの一般的な説明で、Xの公式な定義ではありません。この内容はプロフィールやポストの判定には反映されません(ここでの表示のみ)。": "* A general description from the label name, not X's official definition. This does not affect the profile/post checks (shown here only).",
    "ありません。": "none.", "いまのバージョン: v": "Current version: v", "おすすめやタイムラインでの拡散が抑えられます。投稿自体は残ります。": "Reach in For You and timelines is reduced. The post itself stays.", "お気に入りから削除": "Remove from favorites", "お気に入りはまだありません。@スクリーンネームを追加してください。": "No favorites yet. Add an @screen name.",
    "があります(いまは v": " is available (you have v", "このツールのバックアップではありません": "This is not a backup from this tool", "この期間の記録がありません": "No records in this period", "この記録を削除": "Delete this record", "すでにセンシティブ": "Already sensitive", "で解除まで あと": " — lifted in ",
    "もう一度押すと初期化します": "Press again to reset", "もっと見る": "More", "アカウントが第三者に操作されている可能性があるときのラベルです。": "A label for when the account may be controlled by someone else.", "アカウントのラベル(期間内)": "Account labels (in period)", "アカウントの投稿や操作が制限されている状態を示すラベルです。": "A label showing the account's posting or actions are limited.",
    "コピー済": "Copied", "サイドバーを開けませんでした:": "Could not open the sidebar:", "サイドパネルを開けませんでした:": "Could not open the side panel:", "スパム": "Spam", "スパムと判定されたラベル。表示が大きく制限される場合があります。": "A spam label. Visibility may be heavily limited.", "スパムに関するラベル。おすすめや検索での表示が抑えられます。": "A spam-related label. Less visible in For You and search.",
    "スパムの可能性を広めに拾うラベル。非フォロワーへのおすすめが抑えられます。": "A broad possible-spam label. Less recommended to non-followers.", "スパムの疑い(広め判定)": "Possible spam (broad)", "スパム関連": "Spam-related", "センシティブになった": "became sensitive", "タブ": "Tab", "タブなし": "No tab", "ネガティブ感情": "Negative sentiment", "ブランドセーフティ審査済み": "Brand-safety reviewed",
    "プロフィールがセンシティブ扱いになり、非フォロワーへのおすすめ・検索での表示が抑えられます。": "The profile is treated as sensitive; less visible to non-followers in For You and search.", "プロフィールを開く": "Open profile", "プロフィール画像/バナーが成人向け": "Profile image/banner is adult", "ヘイト的な内容に関するラベル。表示が制限される場合があります。": "A label for hateful content. Visibility may be limited.", "ヘイト関連の可能性": "Possibly hateful",
    "ポストが成人向けと高い確度で判定されたラベル。フォロワー以外へのおすすめや、未成年・年齢未設定・ログアウト時の表示から外れます。": "A high-confidence adult label. Excluded from For You for non-followers and hidden from minors, no-age and logged-out viewers.", "ポストの一覧なし:": "No post list:", "ポストを開く": "Open post", "マークを ★ / ❤️ で切り替え": "Switch the mark ★ / ❤️", "ミュートするキーワード": "Muted words", "ラベル ": "Labels ",
    "ラベルなし(クリーンなレポート)": "No labels (clean report)", "ラベル付きのポスト(重複なし)": "Labeled posts (unique)", "リスト": "Lists", "リリースを開く": "Open release", "レポート内の数値(": "Numbers in report (", "レポート未取り込み": "No report imported", "レポート生成日": "Report date", "ログイン中: ": "Logged in: ", "ログイン中のアカウント: 未取得(Xのタブを開いてください)": "Logged-in account: unknown (open an X tab)",
    "ロック中のポストはありません。": "No locked posts.", "ロック解除": "Unlock", "上へ": "Up", "下へ": "Down", "下書きはまだありません。": "No drafts yet.", "不明(下の「レポート内の数値」を参照)": "Unknown (see \"Numbers in report\" below)", "乗っ取りの疑い": "Possibly compromised",
    "件 — 3件以上でアカウント判定の条件に該当": " — 3 or more meets the account-label rule", "件(URLをクリックでポストを開く)": " (click a URL to open the post)", "低品質": "Low quality", "保存容量の上限です。不要な項目を削除してください": "Storage is full. Delete items you don't need", "初期化しました": "Reset done",
    "各記録に「投稿日時」「検知からの残り時間(1日)」「解除済み」を表示。右の✕で削除、下の欄で手動追加できます。時刻は拡張機能が検知した時刻で、Xがラベルを付けた正確な時刻ではありません。": "Each record shows the post time, time left since detection (1 day) and whether it was lifted. Delete with ✕ on the right, add manually below. Times are when the extension detected it, not exactly when X applied the label.",
    "品質が低いと判定されたラベル。おすすめでの表示が抑えられます。": "A low-quality label. Less visible in For You.", "増減:": "Change:", "対象期間": "Period", "左": "Left",
    "広告の掲載先としての安全性(GARM区分)を審査したラベル。2026年12月から最も厳しい区分がスコアとして扱われます。主に広告の表示先に関わります。": "A label from reviewing brand safety for ad placement (GARM tiers). Since December 2026 the strictest tier is used as a score. Mainly affects where ads appear.",
    "成人向け(センシティブ)関連": "Adult (sensitive)", "成人向け(高精度)": "Adult (high precision)", "成人向けの内容に関するラベル。非フォロワーへのおすすめや、年齢制限のある閲覧者への表示が抑えられます。": "A label for adult content. Less recommended to non-followers and less visible to age-restricted viewers.",
    "成人向けの可能性を広めに拾うラベル。非フォロワーへのおすすめや、年齢制限のある閲覧者への表示が抑えられます。": "A broad possible-adult label. Less recommended to non-followers and less visible to age-restricted viewers.", "成人向けの疑い(広め判定)": "Possibly adult (broad)", "手動で追加": "Added manually", "投稿 ": "Posted ",
    "投稿は残りますが、おすすめ・検索・返信欄などで目立たなくなります(プロフィールから見られる状態)。": "The post stays, but is less visible in For You, search and replies (viewable from the profile).", "拡散制限(FoSNR)": "Reach limit (FoSNR)", "拡散抑制": "Reach reduced",
    "攻撃的な内容に関するラベル。返信欄やおすすめでの表示が抑えられます。": "A label for abusive content. Less visible in replies and For You.", "攻撃的・嫌がらせの可能性": "Possibly abusive or harassing", "文章が成人向け": "Text is adult", "文章の内容が成人向けと判定されたラベル。おすすめや検索での表示が抑えられます。": "A label for adult text. Less visible in For You and search.",
    "暴力的な内容に関するラベル。センシティブ警告や表示制限の対象になります。": "A label for violent content. Can get sensitive warnings and visibility limits.", "暴力的・残虐な内容の可能性": "Possibly violent or graphic", "更新": "Update", "書き出しました": "Exported", "最新5ポスト(リポスト含む)のうち警告付き: ": "Warned among the latest 5 posts (incl. reposts): ", "最新:": "Latest:",
    "期間内のポスト数": "Posts in period", "検知 ": "Detected ", "異議申し立て:": "Appeal:", "経過": "elapsed", "編集": "Edit", "解除まで ": "Lifts in ", "解除まで 経過": "Period passed", "解除を検知": "Lift detected", "解除済み": "Lifted", "記録 ": "Records ", "記録: ": "Records: ", "該当ポスト ": "Matching posts ",
    "該当ポストのIDはレポートに含まれていません。現在の公開コードでは、ラベルが3件以下のポストなら常に一覧が出て、期間内のポストの5%を超えると出ません。その間なら最新50件までが出ます(この機能が有効な場合)。": "The report does not include the post IDs. In the current public code, posts are always listed if 3 or fewer are labeled, never above 5% of posts in the period, and otherwise up to the latest 50 (when this feature is on).",
    "読み込みに失敗:": "Load failed:", "読み込みに失敗しました:": "Load failed:", "読み込みました。Xのタブを再読み込みすると反映されます。": "Imported. Reload the X tab to apply.", "閲覧専用(操作制限)": "Read-only (actions limited)", "高度な検索": "Advanced search", "🆕 新しいバージョン v": "🆕 New version v",
    // 保存先の設定画面(data.html)
    "設定・記録の保存先": "Where settings and records are saved",
    "設定・記録の保存先 - X Customize Utility": "Where settings and records are saved - X Customize Utility",
    "設定・統計・情報を、ドキュメントの中のフォルダに自動で保存します。拡張機能を入れ直したときは、同じフォルダを選ぶと元に戻ります。": "Your settings, statistics and data are saved automatically to a folder inside Documents. If you reinstall the extension, choose the same folder to get everything back.",
    "このブラウザには、拡張機能がフォルダに保存する機能がありません。設定画面の「その他」にある「設定・データを書き出す」「読み込む」を使ってください。": "This browser does not let extensions save to a folder. Use the export and import buttons under \"Other\" in the settings instead.",
    "1. 保存するフォルダを選ぶ": "1. Choose a folder",
    "初めて使うとき: 開いた画面で「ドキュメント」の中に新しいフォルダ「X Customize Utility」を作り、そのフォルダを選びます。": "First time: in the window that opens, create a new folder named \"X Customize Utility\" inside Documents and select it.",
    "前に保存したことがあるとき: 前と同じフォルダを選びます。設定と記録が元に戻ります。": "Saved before: select the same folder as last time. Your settings and records will be restored.",
    "「ドキュメント」そのものは、ブラウザの決まりで選べません。中に作ったフォルダを選んでください。": "The browser does not allow choosing Documents itself. Choose a folder you created inside it.",
    "フォルダを選ぶ": "Choose folder",
    "このフォルダには、前に保存した設定・記録があります": "This folder already has saved settings and records",
    "保存した日時:": "Saved:",
    "保存したバージョン:": "Saved by version:",
    "フォルダの内容を読み込む": "Load from the folder",
    "今の設定・記録で上書きする": "Overwrite with the current data",
    "やめる": "Cancel",
    "どちらを選んでも、置き換わる前の内容は、フォルダの中の backup に残します。": "Either way, the replaced data is kept in \"backup\" inside the folder.",
    "2. 次からも保存できるように許可する": "2. Allow saving from now on",
    "「許可する」を押し、出てきた確認で「サイトアクセス時は常に許可」を選んでください。ほかを選ぶと、ブラウザを開き直したときに保存が止まります。": "Press \"Allow\", then choose \"Allow on every visit\" in the prompt. With any other choice, saving stops when you restart the browser.",
    "許可する": "Allow",
    "今の許可は、この画面を閉じると切れます。「次へ」を押すと、この画面が開き直ります。": "The current permission ends when you close this page. Press \"Next\" to reopen this page.",
    "次へ": "Next",
    "保存の状態": "Status",
    "フォルダ": "Folder",
    "状態": "State",
    "最後に保存した日時": "Last saved",
    "今すぐ保存": "Save now",
    "別のフォルダを選ぶ": "Choose another folder",
    "自動保存をやめる": "Stop automatic saving",
    "外部AIのAPIキーも保存する": "Also save the API keys for external AI",
    "オンにすると、APIキーが暗号化されずにファイル(apikeys.json)へ保存されます。フォルダを人に渡したり、クラウドで共有したりするときは注意してください。オフのときは、入れ直した後にAPIキーだけ入力し直します。": "When on, the API keys are saved unencrypted in a file (apikeys.json). Be careful if you share the folder or sync it to a cloud. When off, you only need to enter the API keys again after reinstalling.",
    "前の状態に戻す": "Go back to an earlier state",
    "この状態に戻す": "Restore this",
    "戻す内容": "State to restore",
    "バージョンが変わったときや、内容を置き換えたときに、前の内容を新しい順に5個まで残しています。": "When the version changes or data is replaced, the previous data is kept (the latest 5).",
    "保存されるもの": "What is saved",
    "settings.json: すべての設定・定型文・高度なミュート・強調・背景画像": "settings.json: all settings, snippets, advanced mute, highlights and background image",
    "stats.json: 反応率(ER)とフォロワー・フォローの増減の記録": "stats.json: engagement rate (ER) and follower/following history",
    "info.json: お気に入り・下書き・削除ロック・判定の記録・IDの対応表など": "info.json: favorites, drafts, delete locks, check records, ID table and more",
    "設定はすぐに、記録は3分ごとにまとめて保存します。この拡張機能が外部に送信することはありません(ドキュメントを OneDrive などと同期している場合は、そのクラウドにも保存されます)。": "Settings are saved right away and records every 3 minutes. The extension sends nothing out (if Documents is synced with OneDrive or similar, the files also go to that cloud).",
    "停止中(許可が必要です)": "Stopped (permission needed)",
    "停止中(フォルダが見つかりません)": "Stopped (folder not found)",
    "停止中(別の拡張機能がこのフォルダに保存しています)": "Stopped (another copy of the extension is saving to this folder)",
    "停止中(保存できませんでした)": "Stopped (could not save)",
    "自動で保存しています": "Saving automatically",
    "止まっています": "Stopped",
    "保存先は未設定です": "No folder chosen yet",
    "読み込みました。一部のファイルは壊れていて読めませんでした。「前の状態に戻す」で戻せることがあります。": "Loaded, but some files were broken and could not be read. You may be able to recover them under \"Go back to an earlier state\".",
    "設定・記録を読み込みました。": "Settings and records loaded.",
    "開いている X のページを再読み込みしてください。": "Please reload any open X pages.",
    "保存できませんでした。": "Could not save.",
    "フォルダに保存しました。": "Saved to the folder.",
    "フォルダが選ばれませんでした。「ドキュメント」そのものは選べないので、中に新しいフォルダを作って選んでください。": "No folder was chosen. Documents itself cannot be chosen, so create a new folder inside it and select that.",
    "フォルダへの保存が許可されませんでした。": "Saving to the folder was not allowed.",
    "これは拡張機能のフォルダです。更新のときに中身が消えることがあるので、ドキュメントの中の別のフォルダを選んでください。": "This is the extension's own folder, which may be replaced on update. Choose another folder inside Documents.",
    "許可されませんでした。もう一度「許可する」を押してください。": "Not allowed. Press \"Allow\" again.",
    "準備ができました。これからは自動で保存します。この画面は閉じて大丈夫です。": "All set. Data is now saved automatically. You can close this page.",
    "自動保存をやめました。フォルダの中のファイルは残っています。": "Automatic saving stopped. The files in the folder are kept.",
    "この控えは壊れていて読めませんでした。": "This backup is broken and could not be read.",
    "許可して再開": "Allow and resume",
    "ドキュメントへの自動保存": "Automatic saving to Documents",
    "保存先を設定": "Set folder",
    "設定する": "Set up",
    "確認する": "Check",
    "外部AIのAPIキーを除く設定・統計・情報を、選んだフォルダに自動で保存します。拡張機能を別の場所に入れ直したときは、同じフォルダを選ぶと元に戻ります。": "Saves your settings, statistics and data (except the external AI API keys) to the folder you choose. If you reinstall the extension in another place, choose the same folder to get everything back.",
    "ドキュメントへの自動保存が止まっています": "Automatic saving to Documents has stopped",
    "設定と記録を、ドキュメントのフォルダに自動で保存できます": "You can save settings and records to a Documents folder automatically",
    "APIキー未設定": "API key not set", "未対応の提供元": "Unsupported provider", "結果なし": "No result",
    "未確認": "Not checked", "確認中(From検索の結果を待っています)": "Checking (waiting for the From search)",
    "From検索で確認できませんでした: ": "Could not confirm with a From search: ",
    "From検索はまだ確認していません(「読み込み時に自動で判定」がオフか、セーフモードです)": "Not checked with a From search yet (\"Check automatically on load\" is off, or safe mode is on)",
    "From検索はまだ確認していません(自動の確認は15分に": "Not checked with a From search yet (automatic checks are limited to ", "人までです)": " accounts per 15 minutes)",
    "From検索はまだ確認していません(画面に出たポストの投稿者を順に確認します)": "Not checked with a From search yet (authors of posts on screen are checked in turn)",
    "(クリックで確認)": "(click to check)",
    "From検索に出ています(アカウントのセンシティブ設定はまだ取得できていません)": "Shows up in From search (the account's sensitive setting has not been loaded yet)",
    "このポストのセンシティブの印がまだ届いていません(X に問い合わせて、分かり次第表示します)": "The sensitive flag for this post has not arrived yet (asking X; it will show once known)",
    "アカウントのセンシティブ設定がまだ取得できていません(X に問い合わせて、分かり次第表示します)": "The account's sensitive setting has not been loaded yet (asking X; it will show once known)",
  };
  /* eslint-enable quote-props */
  const dict = new Map();
  for (const k in D) { const kk = k.replace(/\$$/, ''); if (kk.trim() && !dict.has(kk)) dict.set(kk, D[k]); }
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const subKeys = Array.from(dict.keys()).filter((k) => k.length >= 2 && JA.test(k)).sort((a, b) => b.length - a.length);
  const SUB = new RegExp(subKeys.map(escRe).join('|'), 'g');
  // 数字のあとの単位など(辞書で置き換えたあとに残ったもの)
  // 1.2万 → 12K のように、日本語の数の単位を計算し直して英語の書き方にする
  const fmtK = (v) => (v >= 1e9 ? +(v / 1e9).toFixed(1) + 'B' : v >= 1e6 ? +(v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? +(v / 1e3).toFixed(1) + 'K' : String(Math.round(v)));
  const PAT = [
    [/([\d.]+)\s*億/g, (m, n) => fmtK(parseFloat(n) * 1e8)], [/([\d.]+)\s*万/g, (m, n) => fmtK(parseFloat(n) * 1e4)], [/([\d.]+)\s*千/g, (m, n) => fmtK(parseFloat(n) * 1e3)],
    [/(\d{4})年(\d{1,2})月(\d{1,2})日/g, '$1-$2-$3'], [/(\d{1,2})月(\d{1,2})日/g, '$1/$2'],
    [/([\d,.]+)\s*件/g, '$1'], [/([\d.]+)\s*か月/g, '$1 mo'], [/([\d.]+)\s*時間/g, '$1h'], [/([\d.]+)\s*分/g, '$1m'], [/([\d.]+)\s*秒/g, '$1s'], [/([\d.]+)\s*日/g, '$1d'], [/([\d.]+)\s*週/g, '$1w'], [/([\d.]+)\s*年/g, '$1y'], [/([\d.]+)\s*歳/g, '$1 y/o'], [/([\d.]+)\s*回/g, '$1×'],
    [/「/g, '"'], [/」/g, '"'], [/『/g, '"'], [/』/g, '"'], [/。\s*/g, '. '], [/、/g, ', '], [/：/g, ': '], [/\s*・\s*/g, ' · '],
  ];
  function tr(s, exactOnly) {
    if (!s || !JA.test(s)) return s;
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), core = m[2];
    if (dict.has(core)) return m[1] + dict.get(core) + m[3];
    if (exactOnly) return s;
    let out = core.replace(SUB, (k) => dict.get(k));
    if (JA.test(out)) PAT.forEach(([r, f]) => { out = out.replace(r, f); });
    return m[1] + out.replace(/ {2,}/g, ' ') + m[3];
  }

  /* ---- 言語の決定 ---- */
  const resolve = (v) => (v === 'en' || v === 'ja' ? v : /^ja\b/i.test(navigator.language || '') ? 'ja' : 'en');
  const isExt = /^(chrome|moz)-extension:$/.test(location.protocol);
  let popupLang = 'ja';
  const curLang = () => (isExt ? popupLang : resolve(window.XDT && window.XDT.S ? window.XDT.S.lang : 'auto'));
  const on = () => curLang() === 'en';

  /* ---- 要素の中を訳す ---- */
  // SKIP: 利用者や X の文章(訳さない) / EXACT: 利用者の文章が混ざる一覧(見出しなど完全に一致する文言だけ訳す)
  const SKIP = '.xdt-full,.xdt-tcou,.xdt-confirm-p,.xdt-confirm-a,.xdt-toast,.xdt-as,[data-xdt-raw],[contenteditable="true"],textarea,script,style,[data-testid="tweetText"]';
  const EXACT = isExt ? '#favList,#lockList,#dfList,#snList,#hlList,#mtList,#sensList,#shadowList,#extraMgr,#statAcct,#appealOut,#uthBox,.snl,.favlist' : '.xdt-snrows,.xdt-erl,.xdt-mv-g';
  // 説明文(placeholder など)は、入力欄そのものでも訳す(中身の文章は訳さない)。入力欄の外側が SKIP のときだけ訳さない
  // EXACT の一覧の中でも、日時・残り時間の行(利用者の文字を含まない)は普通に訳す
  const FULL = '.senst,.sensleft';
  const exactAt = (el) => !!el.closest(EXACT) && !el.closest(FULL);
  const SKIP_ATTR = SKIP.replace(',[contenteditable="true"],textarea', '');
  const ATTRS = ['title', 'placeholder', 'aria-label'];
  function trText(n) {
    const p = n.parentElement;
    if (!p || p.closest(SKIP)) return;
    const v = tr(n.data, exactAt(p));
    if (v !== n.data) n.data = v;
  }
  function trAttrs(el) {
    if (el.closest(SKIP_ATTR)) return;
    const ex = exactAt(el);
    for (const a of ATTRS) { const v = el.getAttribute(a); if (v && JA.test(v)) { const nv = tr(v, ex); if (nv !== v) el.setAttribute(a, nv); } }
  }
  function translateTree(root) {
    if (!root || !on()) return;
    if (root.nodeType === 3) { trText(root); return; }
    if (root.nodeType !== 1) return;
    trAttrs(root);
    root.querySelectorAll('[title],[placeholder],[aria-label]').forEach(trAttrs);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const list = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) if (JA.test(n.data)) list.push(n);
    list.forEach(trText);
  }
  const t = (s) => (on() ? tr(s) : s);
  window.XI18N = { tr, t, on, translateTree, resolve };

  /* ---- 設定画面 ---- */
  if (isExt) {
    const start = (v) => {
      popupLang = resolve(v);
      document.documentElement.lang = popupLang;
      document.dispatchEvent(new Event('xdt-lang')); // 言語が決まったことを設定画面に知らせる(言語で作り分ける一覧の描き直し用)
      if (!on()) return;
      translateTree(document.body);
      new MutationObserver((recs) => {
        for (const r of recs) {
          if (r.type === 'characterData') trText(r.target);
          else if (r.type === 'attributes') trAttrs(r.target);
          else r.addedNodes.forEach((n) => translateTree(n));
        }
      }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    };
    const go = () => chrome.storage.sync.get({ lang: 'auto' }, (v) => start(v.lang));
    if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
    // 言語を切り替えたら、設定画面を開き直して反映する
    chrome.storage.onChanged.addListener((ch, area) => { if (area === 'sync' && ch.lang && resolve(ch.lang.newValue) !== popupLang) location.reload(); });
    return;
  }

  /* ---- x.com に追加した表示(.xdt-*) ---- */
  const OUR = '[class*="xdt-"]';
  const inOur = (el) => !!(el && el.closest && el.closest(OUR));
  const mo = new MutationObserver((recs) => {
    if (!on()) return;
    for (const r of recs) {
      if (r.type === 'characterData') { const p = r.target.parentElement; if (p && inOur(p) && JA.test(r.target.data)) trText(r.target); continue; }
      if (r.type === 'attributes') { if (inOur(r.target)) trAttrs(r.target); continue; }
      r.addedNodes.forEach((n) => {
        if (n.nodeType === 3) { if (JA.test(n.data) && inOur(n.parentElement)) trText(n); return; }
        if (n.nodeType !== 1) return;
        if (inOur(n)) translateTree(n);
        else if (n.querySelector && n.querySelector(OUR)) n.querySelectorAll(OUR).forEach((e) => { if (!inOur(e.parentElement)) translateTree(e); });
      });
    }
  });
  mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  // 言語を切り替えたとき: 英語なら今ある表示を訳し、日本語に戻したら作り直させる(sig を消して再描画)
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area !== 'sync' || !ch.lang) return;
    document.querySelectorAll('[data-sig]').forEach((e) => { delete e.dataset.sig; });
    document.querySelectorAll('.xdt-pop,.xdt-mi').forEach((e) => e.remove());
    setTimeout(() => { if (on()) document.querySelectorAll(OUR).forEach((e) => { if (!inOur(e.parentElement)) translateTree(e); }); }, 300);
  });
})();
