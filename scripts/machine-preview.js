// Render one read-only view of the same fictional observations as the full demo.
(() => {
  const preview = document.querySelector('.machine-preview');
  if (!preview || !window.Machines || !window.MachineSamples) return;
  const snapshot = MachineSamples.snapshot();
  const asset = 'PUMP-04';
  const minute = preview.querySelector('input');
  const timeline = preview.querySelector('.machine-timeline');
  const legend = preview.querySelector('.machine-legend');
  const duration = Date.parse(snapshot.end) - Date.parse(snapshot.start);
  const clock = timestamp => timestamp.slice(11, 16) + ' UTC';
  const signal = preview.querySelector('svg');
  const preset = preview.querySelector('.machine-preset');
  const firstCase = Machines.analyze(snapshot, Number(minute.max)).cases.find(row => row.asset === asset);
  const start = Date.parse(snapshot.start);
  // The analyzer includes observations strictly before the replay cutoff.
  const detectionMinute = firstCase && Math.floor((Date.parse(firstCase.firstDetectedAt) - start) / 60000) + 1;
  preset.hidden = !firstCase;
  function drawSignal(model) {
    const readings = model.visible.filter(row => row.asset === asset && row.tag === 'vibration');
    const good = readings.filter(row => row.quality === 'Good');
    const bars = readings.map(row => {
      const bar = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      const height = row.value * 10; // The plot spans 0–8 mm/s RMS.
      bar.setAttribute('x', 300 * (Date.parse(row.timestamp) - start) / duration + 1);
      bar.setAttribute('width', '7');
      bar.setAttribute('height', height);
      bar.setAttribute('y', 80 - height);
      bar.setAttribute('class', row.quality === 'Good' ? 'signal-good' : 'signal-excluded');
      return bar;
    });
    signal.replaceChildren(...bars);
    const peak = good.length ? ' Peak good reading ' + Math.max(...good.map(row => row.value)) + ' mm/s RMS.' : '';
    signal.setAttribute('aria-label', good.length + ' good vibration readings through ' + clock(model.cutoff) +
      '. Outlined readings have excluded quality.' + peak);
  }
  function draw() {
    const model = Machines.analyze(snapshot, Number(minute.value));
    drawSignal(model);
    const measures = model.measures.find(row => row.asset === asset);
    const episodes = model.cases.find(row => row.asset === asset)?.episodes.length || 0;
    const segments = model.intervals.filter(row => row.asset === asset).map(interval => {
      const bar = document.createElement('span');
      bar.dataset.state = interval.state;
      bar.style.width = (100 * interval.durationMs / duration) + '%';
      return bar;
    });
    timeline.replaceChildren(...segments);
    legend.replaceChildren(...[['RUN', 'Run', measures.runMs], ['STOP', 'Stop', measures.stopMs], ['UNKNOWN', 'Unknown', measures.unknownMs]].map(([state, label, ms]) => {
      const item = document.createElement('span');
      item.dataset.state = state;
      item.textContent = label + ' ' + ms / 60000 + ' min';
      return item;
    }));
    preview.querySelector('[data-run-minutes]').textContent = measures.runMs / 60000;
    preview.querySelector('[data-cutoff]').textContent = clock(model.cutoff);
    minute.setAttribute('aria-valuetext', minute.value + ' minutes, ' + clock(model.cutoff) + ', ' + episodes + ' condition episodes');
    preview.querySelector('[data-episodes]').textContent = episodes + (episodes === 1 ? ' condition episode' : ' condition episodes') + ' in the first ' + minute.value + ' minutes.';
  }
  draw();
  preview.hidden = false;
  preview.nextElementSibling.hidden = true;
  minute.addEventListener('input', draw);
  preset.addEventListener('click', () => {
    minute.value = detectionMinute;
    draw();
    minute.focus();
  });
})();
