(() => {
  const gallery = document.querySelector('[data-showcase-gallery]');
  const controls = gallery.querySelector('[data-showcase-filters]');
  const buttons = [...controls.querySelectorAll('[data-showcase-filter]')];
  const track = gallery.querySelector('.showcase-projects');
  const projects = [...track.querySelectorAll('[data-showcase-kind]')];
  const status = controls.querySelector('[data-showcase-count]');
  const [previous, next] = controls.querySelectorAll('[data-direction]');
  let visible = projects;
  let filter = 'all';
  let frame = 0;
  const offset = card => card.offsetLeft - visible[0].offsetLeft;
  const maximum = () => track.scrollWidth - track.clientWidth;
  function position() {
    const left = track.scrollLeft;
    const right = left + track.clientWidth;
    const first = visible.findIndex(card => offset(card) + card.offsetWidth > left + card.offsetWidth / 2);
    let last = visible.findLastIndex(card => offset(card) + card.offsetWidth / 2 <= right);
    const start = Math.max(0, first);
    last = Math.max(start, last);
    return {start, last};
  }
  function sync() {
    frame = 0;
    const {start, last} = position();
    const range = start === last ? String(start + 1) : (start + 1) + '–' + (last + 1);
    const text = range + ' of ' + visible.length + ' systems';
    if (status.textContent !== text) status.textContent = text;
    previous.setAttribute('aria-disabled', String(track.scrollLeft <= 1));
    next.setAttribute('aria-disabled', String(track.scrollLeft >= maximum() - 1));
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(sync);
  }
  function move(direction) {
    const x = track.scrollLeft;
    const stops = visible.map(card => Math.min(offset(card), maximum()));
    const left = direction > 0 ? stops.find(stop => stop > x + 2) : stops.findLast(stop => stop < x - 2);
    if (left !== undefined) track.scrollTo({left, behavior: 'auto'});
  }
  function save() {
    history.replaceState({...history.state, showcaseFilter: filter, showcasePosition: maximum() > 1 && track.scrollLeft >= maximum() - 1 ? visible.length - 1 : position().start}, '');
  }
  function show(newFilter, index = 0) {
    filter = newFilter;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.showcaseFilter === filter)));
    visible = projects.filter(card => {
      card.hidden = filter !== 'all' && !card.dataset.showcaseKind.split(' ').includes(filter);
      return !card.hidden;
    });
    track.scrollTo({left: offset(visible[index] || visible[0]), behavior: 'instant'});
    sync();
  }
  function restore() {
    const saved = buttons.find(button => button.dataset.showcaseFilter === history.state?.showcaseFilter);
    show(saved?.dataset.showcaseFilter || 'all', history.state?.showcasePosition);
  }
  buttons.forEach(button => button.addEventListener('click', () => {
    show(button.dataset.showcaseFilter);
    save();
  }));
  for (const button of [previous, next]) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-disabled') !== 'true') move(Number(button.dataset.direction));
    });
  }
  track.addEventListener('keydown', event => {
    if (event.target !== track || event.altKey || event.metaKey || event.ctrlKey) return;
    switch (event.key) {
      case 'ArrowRight': move(1); break;
      case 'ArrowLeft': move(-1); break;
      case 'Home': track.scrollTo({left: 0}); break;
      case 'End': track.scrollTo({left: maximum()}); break;
      default: return;
    }
    event.preventDefault();
  });
  track.addEventListener('scroll', schedule, {passive: true});
  // Save synchronously before following any native link, including fragment links.
  document.addEventListener('click', event => { if (event.target.closest('a[href]')) save(); }, true);
  addEventListener('pagehide', save);
  addEventListener('popstate', restore);
  addEventListener('resize', schedule);
  controls.hidden = false;
  restore();

  if ('ResizeObserver' in window) {
    const header = document.querySelector('[data-header]');
    new ResizeObserver(() => document.body.style.setProperty('--portfolio-header-height', header.offsetHeight + 'px')).observe(header);
  }
  const index = document.querySelector('.home-index');
  const small = matchMedia('(max-width: 700px)');
  const summary = index.querySelector('summary');
  const links = [...index.querySelectorAll('a')];
  const sections = links.map(link => document.querySelector(link.hash));

  // Keep a single keyboard Methods jump in memory. Do not write history or replace
  // native navigation, and do not move focus to a control that is offscreen.
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let methodsJump = null;
  addEventListener('pagehide', () => { methodsJump = null; });
  addEventListener('hashchange', event => {
    const jump = methodsJump;
    if (!jump) return;
    const outbound = event.oldURL === jump.from && event.newURL === jump.to;
    const returning = event.oldURL === jump.to && event.newURL === jump.from;
    if (jump.phase === 'departing' && outbound) {
      jump.phase = 'at-methods';
      return;
    }
    methodsJump = null;
    if (!reducedMotion.matches || document.hidden || !document.hasFocus() || location.href !== event.newURL) return;
    const active = document.activeElement;
    if (jump.phase === 'returned' && outbound && index.contains(active)) {
      jump.section.setAttribute('tabindex', '-1');
      jump.section.focus({preventScroll: true});
      return;
    }
    if (jump.phase !== 'at-methods' || !returning || (active !== document.body && active !== jump.section)) return;
    const target = index.open ? jump.link : summary;
    const rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height || !target.contains(document.elementFromPoint(
      rect.left + rect.width / 2, rect.top + rect.height / 2
    ))) return;
    target.focus({preventScroll: true});
    if (document.activeElement === target) {
      jump.phase = 'returned';
      methodsJump = jump;
    }
  });
  let sectionFrame = 0;
  function updateSection() {
    sectionFrame = 0;
    const edge = index.getBoundingClientRect().top + summary.offsetHeight + 88;
    let current = -1;
    for (const [i, section] of sections.entries()) {
      const box = section.getBoundingClientRect();
      if (box.top <= edge && box.bottom > edge) current = i;
    }
    for (const [i, link] of links.entries()) {
      if (i === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    summary.textContent = current < 0 ? 'Jump to a section' : 'On this page · ' + links[current].textContent;
  }
  function setIndex() { index.open = !small.matches; updateSection(); }
  setIndex();
  small.addEventListener('change', setIndex);
  addEventListener('scroll', () => {
    if (!sectionFrame) sectionFrame = requestAnimationFrame(updateSection);
  }, {passive: true});
  index.addEventListener('keydown', event => {
    if (event.key === 'Escape' && small.matches && index.open) {
      index.open = false;
      summary.focus();
    }
  });
  index.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (reducedMotion.matches && !location.hash && link?.hash === '#operating-model' && links.includes(link) &&
        event.detail === 0 && event.button === 0 && !event.defaultPrevented &&
        !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && link.href !== location.href) {
      methodsJump = {from: location.href, to: link.href, link, section: sections[links.indexOf(link)], phase: 'departing'};
    }
    if (!small.matches || !link) return;
    index.open = false;
    const target = document.querySelector(link.hash);
    target.setAttribute('tabindex', '-1');
    target.focus({preventScroll: true});
  });
})();

// Reveal only an obscured, still-current homepage method or About link reached by native Tab.
(() => {
  if (!document.body.classList.contains('home-page')) return;
  let pending = false, frame = 0;
  const cancelFrame = () => { if (frame) cancelAnimationFrame(frame); frame = 0; };
  const cancel = () => { pending = false; cancelFrame(); };
  document.addEventListener('keydown', event => {
    cancel();
    if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    pending = true;
    frame = requestAnimationFrame(cancel);
  }, true);
  document.addEventListener('focusout', () => { if (!pending) cancel(); }, true);
  document.addEventListener('focusin', event => {
    const target = event.target, keyboard = pending;
    cancel();
    if (!keyboard || !target.matches?.('.home-method-links a, .home-background a[href="about/"]')) return;
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (document.activeElement !== target || !document.hasFocus() || document.hidden || !target.matches(':focus-visible')) return;
        const outline = getComputedStyle(target);
        const ring = Math.max(6, Math.ceil((parseFloat(outline.outlineWidth) || 0) + Math.max(0, parseFloat(outline.outlineOffset) || 0)) + 1);
        const rect = target.getBoundingClientRect();
        let upper = 0;
        for (const bar of document.querySelectorAll('[data-header], .home-contents')) {
          const box = bar.getBoundingClientRect(), position = getComputedStyle(bar).position;
          if ((position === 'sticky' || position === 'fixed') && box.bottom > 0 && box.top <= upper + 1) upper = Math.max(upper, box.bottom);
        }
        const top = upper + ring, bottom = innerHeight - ring;
        if (rect.height > bottom - top) return;
        const delta = rect.top < top ? rect.top - top : rect.bottom > bottom ? rect.bottom - bottom : 0;
        if (delta) window.scrollBy({top: delta, left: 0, behavior: 'instant'});
      });
    });
  }, true);
  for (const type of ['pointerdown', 'touchstart', 'wheel']) document.addEventListener(type, cancel, {capture:true, passive:true});
  for (const type of ['pagehide', 'blur', 'resize']) window.addEventListener(type, cancel);
  document.addEventListener('visibilitychange', cancel);
})();
