/* global chrome, document, MutationObserver */
// The website exposes only the aggregate count to the extension.
const root = document.documentElement;
const observer = new MutationObserver(syncBadge);
function syncBadge() {
  if (!chrome.runtime.id) return observer.disconnect();
  const count = Number(root.dataset.focalOverdue);
  if (Number.isSafeInteger(count) && count >= 0)
    chrome.runtime.sendMessage({ overdue: count }).catch(() => {});
}
observer.observe(root, { attributeFilter: ["data-focal-overdue"] });
syncBadge();
