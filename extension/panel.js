/* global chrome, document, window, location, navigator */
const frame = document.querySelector("iframe");
const statusBox = document.querySelector("section");
const heading = document.querySelector("h1");
const detail = document.querySelector("p");
const retry = document.querySelector("#retry");
function failed() {
  statusBox.classList.remove("startup");
  statusBox.removeAttribute("aria-label");
  heading.textContent = navigator.onLine
    ? "Focal couldn't load"
    : "You're offline";
  detail.textContent =
    "Check your connection and site access, then try again. Your saved projects stay in this browser.";
  retry.hidden = false;
}
if (navigator.onLine) {
  // A content script may be unavailable even when the app loads normally.
  // Keep the frame rendered and let the browser show its own network errors.
  const timer = window.setTimeout(failed, 15000);
  frame.addEventListener(
    "load",
    () => {
      window.clearTimeout(timer);
      statusBox.hidden = true;
    },
    { once: true },
  );
  // A newly installed panel should not reuse the previous release's HTML.
  frame.src =
    "https://arviniox.github.io/focal/?panel=1&v=" +
    chrome.runtime.getManifest().version;
  frame.hidden = false;
} else failed();
for (const button of document.querySelectorAll("button")) {
  button.addEventListener("click", () => location.reload());
}
