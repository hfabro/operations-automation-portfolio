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
  function setIndex() { index.open = !small.matches; }
  setIndex();
  small.addEventListener('change', setIndex);
  index.addEventListener('click', event => {
    if (small.matches && event.target.closest('a')) index.open = false;
  });
})();
