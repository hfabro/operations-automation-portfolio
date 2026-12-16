// Apply system appearance before paint; overrides live only in this document.
(function () {
  "use strict";
  var root = document.documentElement;
  var media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var shellOnly = document.currentScript && document.currentScript.dataset.themeScope === "brand";
  var attribute = shellOnly ? "brandTheme" : "theme";
  var chrome = document.querySelector('meta[name="theme-color"][data-dark]');
  var lightColor = chrome && chrome.content;
  var override = false;
  function systemAppearance() {
    var theme = media && media.matches ? "dark" : "light";
    root.dataset[attribute] = theme;
    if (chrome) chrome.content = theme === "dark" ? chrome.dataset.dark : lightColor;
    document.dispatchEvent(new Event("portfolio-theme-change"));
  }
  systemAppearance();
  document.addEventListener("portfolio-theme-override", function () { override = true; });
  if (media && media.addEventListener) media.addEventListener("change", function () {
    if (!override) systemAppearance();
  });
  // A restored document is a fresh visitor session, not saved progress.
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) { override = false; systemAppearance(); }
  });
})();
