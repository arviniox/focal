/* global window, document, MutationObserver */
// Signal a rendered app without passing project data to the extension.
const root = document.getElementById("root");
if (root && window.parent !== window) {
  const observer = new MutationObserver(ready);
  function ready() {
    if (!root.querySelector(".shell, [role=alert]")) return;
    observer.disconnect();
    window.parent.postMessage("focal:ready", "*");
  }
  observer.observe(root, { childList: true, subtree: true });
  ready();
}
