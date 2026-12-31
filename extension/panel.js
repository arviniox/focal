/* global document, window, location, navigator */
const frame = document.querySelector("iframe");
const statusBox = document.querySelector("section");
const heading = document.querySelector("h1");
const detail = document.querySelector("p");
const retry = document.querySelector("#retry");
function failed() {
  heading.textContent = navigator.onLine
    ? "Focal couldn't load"
    : "You're offline";
  detail.textContent =
    "Check your connection and site access, then try again. Your saved projects stay in this browser.";
  retry.hidden = false;
}
const timer = window.setTimeout(failed, 15000);
window.addEventListener("message", (event) => {
  if (
    event.source !== frame.contentWindow ||
    event.origin !== "https://arviniox.github.io" ||
    event.data !== "focal:ready"
  )
    return;
  window.clearTimeout(timer);
  statusBox.hidden = true;
  frame.hidden = false;
});
if (navigator.onLine) frame.src = "https://arviniox.github.io/focal/?panel=1";
else failed();
for (const button of document.querySelectorAll("button")) {
  button.addEventListener("click", () => location.reload());
}
