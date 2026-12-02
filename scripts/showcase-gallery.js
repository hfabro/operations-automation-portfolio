(() => {
  for (const gallery of document.querySelectorAll('[data-showcase-gallery]')) {
    const controls = gallery.querySelector('[data-showcase-filters]');
    const buttons = [...controls.querySelectorAll('[data-showcase-filter]')];
    const projects = [...gallery.querySelectorAll('[data-showcase-kind]')];
    const status = controls.querySelector('[data-showcase-count]');

    function show(button) {
      const filter = button.dataset.showcaseFilter;
      for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
      let shown = 0;
      for (const project of projects) {
        const matches = filter === 'all' || project.dataset.showcaseKind.split(' ').includes(filter);
        project.hidden = !matches;
        if (matches) shown++;
      }
      status.textContent = `${shown} ${shown === 1 ? 'system' : 'systems'}`;
    }

    for (const button of buttons) {
      button.addEventListener('click', () => {
        show(button);
        history.replaceState({...history.state, showcaseFilter: button.dataset.showcaseFilter}, '');
      });
    }
    function restore() {
      const saved = buttons.find(button => button.dataset.showcaseFilter === history.state?.showcaseFilter);
      show(saved || buttons[0]);
    }
    restore();
    controls.hidden = false;
    addEventListener('popstate', restore);
  }
})();
