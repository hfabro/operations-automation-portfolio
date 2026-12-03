(() => {
  const get = id => document.getElementById(id);
  const map = document.querySelector('.factory-map');
  const stages = Array.from(map.querySelectorAll('.factory-stages a'));
  const packets = Array.from(map.querySelectorAll('.factory-packet'));

  function selectStage() {
    if (location.hash === '#factory-window' && map.hasAttribute('data-stage')) return;
    const active = packets.find(packet => '#' + packet.id === location.hash) || get('factory-review');
    const index = packets.indexOf(active);
    map.dataset.stage = index;
    stages.forEach((stage, position) => {
      if (position === index) stage.setAttribute('aria-current', 'step');
      else stage.removeAttribute('aria-current');
    });
    packets.forEach(packet => { packet.hidden = packet !== active; });
  }

  map.querySelector('.factory-stages').addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    selectStage();
  });
  window.addEventListener('hashchange', selectStage);
  selectStage();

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
  get('factory-rule').textContent = baseline.policy.version + ' · ' + baseline.policy.description;
  const fragment = document.createDocumentFragment();
  for (const { observation, reason } of baseline.quarantine) {
    const item = document.createElement('li');
    item.textContent = observation.id + ' · ' + reason;
    fragment.append(item);
  }
  get('factory-exclusions').append(fragment);

  function render() {
    const model = Machines.analyze(snapshot, cutoff.valueAsNumber);
    const selected = readings(model);
    const condition = model.cases.find(item => item.asset === 'PUMP-04');
    const byId = new Map(model.visible.map(observation => [observation.id, observation]));
    const cited = (condition?.episodes || []).flatMap(episode => episode.sourceIds.map((id, index) => {
      const vibration = byId.get(id);
      const state = byId.get(episode.stateSourceIds[index]);
      const row = document.createElement('li');
      row.textContent = vibration.timestamp.slice(11, 16) + ' · ' + vibration.value + ' ' + vibration.unit +
        ' (' + vibration.id + ') · ' + state.value + ' (' + state.id + ')';
      return row;
    }));
    get('factory-qualified').replaceChildren(...cited);
    get('factory-no-qualified').hidden = cited.length > 0;
    get('factory-episode-value').textContent = before[3] + ' → ' + selected[3];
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
  document.querySelector('.factory-episode').hidden = false;
})();
