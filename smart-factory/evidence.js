(() => {
  const get = id => document.getElementById(id);
  if (!window.MachineSamples || !window.Machines) return;

  const snapshot = MachineSamples.snapshot();
  const cutoff = get('factory-cutoff');
  const labels = ['Run minutes', 'Stop minutes', 'Unknown minutes', 'Qualifying episodes'];

  function readings(model) {
    const measure = model.measures.find(item => item.asset === 'PUMP-04');
    const condition = model.cases.find(item => item.asset === measure.asset);
    return [measure.runMs / 60000, measure.stopMs / 60000, measure.unknownMs / 60000,
      condition?.episodes.length ?? 0];
  }

  const baseline = Machines.analyze(snapshot, 9);
  const before = readings(baseline);
  const fragment = document.createDocumentFragment();
  for (const { observation, reason } of baseline.quarantine) {
    const item = document.createElement('li');
    item.textContent = observation.id + ' · ' + reason;
    fragment.append(item);
  }
  get('factory-exclusions').append(fragment);

  function render() {
    const selected = readings(Machines.analyze(snapshot, cutoff.valueAsNumber));
    get('factory-minute').value = 'Minute ' + cutoff.value;
    cutoff.setAttribute('aria-valuetext', 'Minute ' + cutoff.value);
    get('factory-interpretation').textContent = selected[3]
      ? 'A qualifying episode is available for maintenance review.'
      : 'No qualifying episode has appeared by this cutoff.';
    const rows = labels.map((label, index) => {
      const row = document.createElement('tr');
      const heading = document.createElement('th');
      heading.scope = 'row';
      heading.textContent = label;
      row.append(heading);
      row.insertCell().textContent = before[index];
      row.insertCell().textContent = selected[index];
      return row;
    });
    get('factory-readings').replaceChildren(...rows);
  }

  cutoff.addEventListener('input', render);
  get('factory-detection').addEventListener('click', () => {
    const last = Number(cutoff.max);
    for (let minute = 0; minute <= last; minute += 1) {
      if (readings(Machines.analyze(snapshot, minute))[3]) {
        cutoff.value = minute;
        render();
        return;
      }
    }
  });
  render();
  document.querySelector('.factory-replay-data').hidden = false;
})();
