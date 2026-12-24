// 見えない画面。background(docsync.js)から頼まれた内容を、選んだフォルダに書く。書き終わると background が閉じる
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.type !== 'docWrite' || sender.tab) return;
  window.XDOC.save(msg).then(sendResponse);
  return true;
});
