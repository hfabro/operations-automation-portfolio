/* Same-path recovery for superseded fictional workflows. No historical business logic. */
(function () {
  'use strict';
  const routes = {
    'service-intake': null, 'facility-leaks': 'admin', 'ehs-control': 'report',
    'toolbox-talks': 'admin', 'electrical-analytics': null, 'forklift-fleet': null,
    'ladder-inspection': 'demo', 'digital-kanban': 'kanban-console'
  };
  const match = location.pathname.match(/\/demos\/([a-z-]+)(?:\/(?:index\.html)?)?$/);
  if (!match || !Object.prototype.hasOwnProperty.call(routes, match[1])) return;
  const slug = match[1];
  // Never take over a maintained native document, including accidental old script inclusion.
  if (document.querySelector('script[src*="annex-entry.js"],script[src*="environmental-entry.js"],script[src*="learning-entry.js"],script[src*="electrical-entry.js"],script[src*="fleet-entry.js"],script[src*="ladder-entry.js"],script[src*="kanban-entry.js"]')) return;
  if (document.getElementById('legacy-recovery-notice')) return;
  const previous = document.querySelector('main');
  if (!previous) return;
  const legacyRoot = previous.querySelector('#system');
  const standalone = slug === 'ladder-inspection' || slug === 'digital-kanban';
  if (standalone ? !previous.querySelector('[data-canvas-app]') : !legacyRoot || document.body.dataset.system !== slug) return;
  // A cached data script must not initialize a cached standalone engine after recovery.
  if (slug === 'ladder-inspection') window.LADDER_DEMO_DATA = undefined;
  if (slug === 'digital-kanban') window.DIGITAL_KANBAN_DATA = undefined;
  // Cached shared engine exits when its original root is absent. Keep the old DOM
  // inert and hidden rather than erase its input values or touch any saved journal.
  if (legacyRoot) legacyRoot.id = 'legacy-retired-system';
  if (previous.id === 'main') previous.id = 'legacy-retired-main';
  const fragment = routes[slug];
  if (fragment) {
    const oldAnchor = previous.querySelector('#' + fragment);
    if (oldAnchor) oldAnchor.id = 'legacy-retired-' + fragment;
  }
  previous.inert = true;
  previous.hidden = true;
  previous.style.setProperty('display', 'none', 'important');
  const main = document.createElement('main');
  main.id = 'main';
  const notice = document.createElement('section');
  notice.id = 'legacy-recovery-notice';
  notice.setAttribute('aria-labelledby', 'legacy-recovery-title');
  notice.style.cssText = 'max-width:48rem;margin:2rem auto;padding:1.25rem;line-height:1.6';
  const heading = document.createElement('h1');
  heading.id = 'legacy-recovery-title';
  heading.textContent = 'This demonstration has been updated';
  const explanation = document.createElement('p');
  explanation.textContent = 'This older page is no longer supported. Its obsolete controls are inactive. Open the current independent teaching example to continue.';
  const boundary = document.createElement('p');
  boundary.textContent = 'Nothing has been submitted or transferred by this recovery notice. Reloading starts a new fictional session; any unsubmitted entries on this older page will not carry forward.';
  const link = document.createElement('a');
  if (fragment) link.id = fragment;
  const target = new URL(location.href);
  target.searchParams.set('portfolio-current', String(Date.now()));
  link.href = target.href;
  link.textContent = 'Open the current demonstration';
  notice.append(heading, explanation, boundary, link);
  main.append(notice);
  previous.before(main);
})();
