// Apply the preference before styles render to avoid an incorrect-theme flash.
(function () {
  "use strict";
  var stored = null;
  try { stored = window.localStorage.getItem("portfolio-theme"); } catch (error) { /* Storage is optional. */ }
  var preferred = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  var theme = stored === "light" || stored === "dark" ? stored : preferred;
  var shellOnly = document.currentScript && document.currentScript.dataset.themeScope === "brand";
  document.documentElement.dataset[shellOnly ? "brandTheme" : "theme"] = theme;
  var chrome = document.querySelector('meta[name="theme-color"][data-dark]');
  if (chrome && theme === "dark") chrome.content = chrome.dataset.dark;
})();
