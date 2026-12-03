(function () {
  "use strict";

  var root = document.documentElement;
  var toggle = document.querySelector("[data-theme-toggle]");
  var header = document.querySelector("[data-header]");
  var nav = document.querySelector("[data-nav]");
  var navToggle = document.querySelector("[data-nav-toggle]");
  var navLabel = document.querySelector("[data-nav-label]");
  var backToTop = document.querySelector("[data-back-to-top]");
  var quickNav = document.querySelector("[data-quick-nav]");
  var themeColor = document.querySelectorAll('meta[name="theme-color"]');
  // Initial preference is applied by theme.js before the stylesheet renders.

  function syncThemeControl() {
    if (!toggle) return;
    var isDark = root.dataset.theme === "dark";
    toggle.setAttribute("aria-pressed", String(isDark));
    toggle.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
    if (themeColor.length) {
      var palette = getComputedStyle(document.body).getPropertyValue("--bg").trim();
      if (palette) themeColor.forEach(function (entry) { entry.content = palette; });
    }
  }

  if (toggle) {
    syncThemeControl();
    toggle.addEventListener("click", function () {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      try { window.localStorage.setItem("portfolio-theme", root.dataset.theme); } catch (error) { /* Preference remains session-only. */ }
      syncThemeControl();
    });
  }

  function syncHeader() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
    if (backToTop) backToTop.classList.toggle("is-visible", window.scrollY > 680);
    if (quickNav) quickNav.classList.toggle("is-visible", window.scrollY > 520);
  }
  syncHeader();
  window.addEventListener("scroll", syncHeader, { passive: true });

  function closeNavigation() {
    if (!nav || !navToggle) return;
    nav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open navigation menu");
    if (navLabel) navLabel.textContent = "Menu";
    document.body.classList.remove("nav-open");
  }

  if (nav && navToggle) {
    navToggle.addEventListener("click", function () {
      var willOpen = !nav.classList.contains("is-open");
      nav.classList.toggle("is-open", willOpen);
      navToggle.setAttribute("aria-expanded", String(willOpen));
      navToggle.setAttribute("aria-label", willOpen ? "Close navigation menu" : "Open navigation menu");
      if (navLabel) navLabel.textContent = willOpen ? "Close" : "Menu";
      document.body.classList.toggle("nav-open", willOpen);
      if (willOpen) nav.querySelector("a").focus();
    });
    nav.querySelectorAll("a").forEach(function (link) { link.addEventListener("click", closeNavigation); });
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape" || !nav.classList.contains("is-open")) return;
      closeNavigation();
      navToggle.focus();
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 1180) closeNavigation(); });
    document.addEventListener("click", function (event) {
      if (!nav.contains(event.target) && !navToggle.contains(event.target)) closeNavigation();
    });
    document.addEventListener("focusin", function (event) {
      if (header && !header.contains(event.target)) closeNavigation();
    });
  }

  var pageTocs = Array.from(document.querySelectorAll("details.page-toc"));
  var compactNavigation = window.matchMedia && window.matchMedia("(max-width: 900px)");
  function syncPageTocs() {
    pageTocs.forEach(function (toc) { toc.open = !compactNavigation.matches; });
  }
  if (compactNavigation) {
    syncPageTocs();
    compactNavigation.addEventListener("change", syncPageTocs);
  }
  pageTocs.forEach(function (toc) {
    toc.querySelectorAll('a[href^="#"]').forEach(function (link) {
      link.addEventListener("click", function () {
        if (compactNavigation && compactNavigation.matches) toc.open = false;
      });
    });
  });

  var demoFilterButtons = Array.from(document.querySelectorAll("[data-demo-filter]"));
  var demoCards = Array.from(document.querySelectorAll("[data-demo-category]"));
  var demoCount = document.querySelector("[data-demo-count]");

  function filterDemos(filter) {
    var visibleCount = 0;
    demoFilterButtons.forEach(function (button) {
      var isActive = button.dataset.demoFilter === filter;
      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
    demoCards.forEach(function (card) {
      var categories = (card.dataset.demoCategory || "").split(/\s+/);
      var isVisible = filter === "all" || categories.indexOf(filter) !== -1;
      card.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    });
    if (demoCount) {
      demoCount.textContent = filter === "all"
        ? "Showing all " + visibleCount + " demonstrations"
        : "Showing " + visibleCount + " " + filter + " demonstrations";
    }
  }

  demoFilterButtons.forEach(function (button) {
    button.addEventListener("click", function () { filterDemos(button.dataset.demoFilter); });
  });

  document.querySelectorAll("details.project-card").forEach(function (card) {
    card.addEventListener("toggle", function () {
      if (!card.open) return;
      document.querySelectorAll("details.project-card[open]").forEach(function (otherCard) {
        if (otherCard !== card) otherCard.open = false;
      });
    });
  });

  function openProjectTarget(target) {
    if (target && target.tagName === "DETAILS" && target.classList.contains("project-card")) target.open = true;
  }

  function openProjectFromHash() {
    if (!window.location.hash) return;
    var id;
    try { id = decodeURIComponent(window.location.hash.slice(1)); }
    catch (error) { return; } // Malformed incoming fragments must not stop shared controls.
    openProjectTarget(document.getElementById(id));
  }

  document.querySelectorAll('.project-directory a[href^="#"], .proof-link[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function () {
      openProjectTarget(document.getElementById(link.getAttribute("href").slice(1)));
    });
  });
  window.addEventListener("hashchange", openProjectFromHash);
  openProjectFromHash();

  function isPlaceholder(value) {
    return !value || /YOUR_|example\.com|YOUR_PROFILE|YOUR_LOCATION/i.test(value);
  }

  var config = window.PORTFOLIO_CONFIG || {};
  var contact = config.contact || {};
  var contactMap = {
    email: { value: contact.email, href: contact.email ? "mailto:" + contact.email : "" },
    linkedin: { value: contact.linkedInUrl, href: contact.linkedInUrl || "" }
  };
  var hasPlaceholder = false;
  var placeholderLabels = [];

  Object.keys(contactMap).forEach(function (key) {
    var definition = contactMap[key];
    var link = document.querySelector('[data-contact-link="' + key + '"]');
    if (!link) return;
    if (isPlaceholder(definition.value)) {
      hasPlaceholder = true;
      placeholderLabels.push(key === "linkedin" ? "LinkedIn" : "Email");
      link.removeAttribute("href");
      link.setAttribute("aria-disabled", "true");
      link.setAttribute("tabindex", "-1");
      link.classList.add("is-placeholder");
    } else {
      link.setAttribute("href", definition.href);
      if (key !== "email") {
        link.setAttribute("target", "_blank");
        link.setAttribute("rel", "noreferrer");
      }
      if (key === "email") {
        var emailValue = document.querySelector('[data-contact-value="email"]');
        if (emailValue) emailValue.textContent = definition.value;
      }
    }
  });

  var contactNote = document.querySelector("[data-contact-note]");
  if (contactNote) {
    if (!isPlaceholder(contact.location)) {
      var placeholderNote = placeholderLabels.length
        ? " · " + placeholderLabels.join(" and ") + (placeholderLabels.length === 1 ? " link remains" : " links remain") + " configurable."
        : "";
      contactNote.textContent = contact.location + placeholderNote;
    } else if (!hasPlaceholder) {
      contactNote.hidden = true;
    }
  }

  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var revealTargets = document.querySelectorAll(".section-heading, .portfolio-map, .showcase-framing, .demo-proof-index, .project-directory, .feature-card, .case-detail, .project-card, .sf-hero-panel, .transformation-flow, .strategy-grid, .solutions-grid > article, .capability-grid > article, .metrics-grid > article");
  if (!reducedMotion && "IntersectionObserver" in window) {
    root.classList.add("reveal-ready");
    revealTargets.forEach(function (target) { target.setAttribute("data-reveal", ""); });
    var revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: .08 });
    revealTargets.forEach(function (target) { revealObserver.observe(target); });
  }

  var navSectionLinks = Array.from(document.querySelectorAll('[data-section-nav] a[href^="#"]')).map(function (link) {
    return { link: link, section: document.querySelector(link.getAttribute("href")) };
  }).filter(function (item) { return item.section; });
  var activeNavFrame = null;
  function syncActiveNavigation() {
    activeNavFrame = null;
    if (!navSectionLinks.length) return;
    var currentSection = null;
    var currentTop = -Infinity;
    var activationLine = Math.min(240, window.innerHeight * .3);
    navSectionLinks.forEach(function (item) {
      var sectionTop = item.section.getBoundingClientRect().top;
      if (sectionTop <= activationLine && sectionTop > currentTop) {
        currentSection = item.section;
        currentTop = sectionTop;
      }
    });
    navSectionLinks.forEach(function (item) {
      if (item.section === currentSection) item.link.setAttribute("aria-current", "true");
      else item.link.removeAttribute("aria-current");
    });
  }
  window.addEventListener("scroll", function () {
    if (activeNavFrame) return;
    activeNavFrame = window.requestAnimationFrame(syncActiveNavigation);
  }, { passive: true });
  syncActiveNavigation();

  document.querySelectorAll("[data-current-year]").forEach(function (node) { node.textContent = String(new Date().getFullYear()); });
})();
