/* global chrome */
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
chrome.runtime.onMessage.addListener((message, sender) => {
  if (!sender.url?.startsWith("https://arviniox.github.io/focal/")) return;
  const count = message?.overdue;
  if (!Number.isSafeInteger(count) || count < 0) return;
  chrome.action.setBadgeBackgroundColor({ color: "#A72925" });
  chrome.action.setBadgeText({
    text: count > 99 ? "99+" : count ? String(count) : "",
  });
  chrome.action.setTitle({
    title: count ? `Focal · ${count} overdue` : "Open Focal",
  });
});
