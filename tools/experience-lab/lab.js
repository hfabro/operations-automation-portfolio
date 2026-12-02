'use strict';
const find = id => document.getElementById(id);
const stages = {
  meter: ['Utility observations', 'A separate fictional electrical dataset supplies interval meter readings and weather context.', 'Interval energy and demand', 'Engineering owns the interpretation of metering scope. This dataset has no shared pump journal.', '../demos/electrical-analytics/'],
  energy: ['Investigate peak demand', 'Filter meter and date, then inspect the interval demand and applicable cost assumptions.', 'Demand interval and modeled cost boundary', 'The analyst separates measured quantities from estimates. Open the report to change the slice.', '../demos/electrical-analytics/'],
  source: ['Physical observation', 'A pump supplies state and vibration at minute intervals. The temperature and vibration tags carry their own units.', 'Timestamp, asset and quality flag', 'Operations supplies context. The equipment and acquisition feed are simulated.', 'machine-intelligence.html'],
  quality: ['Capture and contextualization', 'The analyzer curates event time, identity and units before it counts intervals. The exclusion ledger below preserves reasons.', 'Accepted observation or quarantine reason', 'The model owns validation. No gateway, PLC or live IT/OT connection is claimed.', 'data-and-methods.html'],
  review: ['Review the condition', 'Good vibration samples must exceed the fictional threshold for three consecutive minutes during a fresh RUN state.', 'Condition episode and cited observation IDs', 'Maintenance reviewer releases the condition. A planner separately stages purchasing.', 'machine-intelligence.html'],
  purchase: ['Authorize and receive', 'The staged request carries the reviewed asset and work package. Purchasing applies coding and records order and receipt.', 'Coded request, purchase line and receipt', 'The purchasing journal owns authorization and receipt. Review in the native workspace.', 'connected-journey.html'],
  finance: ['Trace the financial measure', 'A receipt can support matching. Finance can trace posted and paid amounts to the underlying purchasing journal.', 'Paid measure and source invoice', 'Finance owns posting and payment. The current-journal view can be empty in a new session.', 'business-report.html?source=current&measure=paid'],
  work: ['Verify the completed work', 'A released package can lead to execution evidence. A separate verifier decides whether the record supports closure.', 'Completion packet and verification decision', 'Execution and verification use the work journal. Payment alone cannot establish completion.', 'work-execution.html']
};
function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
function renderStage() {
  const key = Object.hasOwn(stages, location.hash.slice(1)) ? location.hash.slice(1) : 'source';
  const [title, story, evidence, owner, route] = stages[key];
  for (const link of find('layers').querySelectorAll('a')) {
    if (link.hash === '#' + key) link.setAttribute('aria-current', 'step');
    else link.removeAttribute('aria-current');
  }
  const upstream = {source:[], quality:['quality'], review:['quality','review'], purchase:['quality','review','purchase'], finance:['quality','review','purchase','finance'], work:['quality','review','work'], meter:[], energy:['energy']};
  for (const path of find('layers').querySelectorAll('path')) path.classList.toggle('active', upstream[key].includes(path.dataset.to));
  const launch = element('a', 'Inspect this workflow ↗');
  launch.href = new URL(route, 'https://hfabro.github.io/operations-automation-portfolio/business-intelligence/').href;
  find('node').replaceChildren(element('h2',title), element('p',story), element('strong',evidence), element('p',owner), launch);
}
function tableRow(values) {
  const row = document.createElement('tr');
  values.forEach((value,i) => {
    const cell = element(i ? 'td' : 'th', value);
    if (!i) cell.scope = 'row';
    row.append(cell);
  });
  return row;
}
const snapshot = MachineSamples.snapshot();
const baseline = Machines.analyze(snapshot,9);
function readings(model) {
  const data = model.measures.find(item => item.asset === 'PUMP-04');
  const episodes = model.cases.find(item => item.asset === data.asset)?.episodes.length || 0;
  return [data.runMs/60000, data.stopMs/60000, data.unknownMs/60000, episodes];
}
function replay() {
  const minute = Number(find('minute').value);
  const current = readings(Machines.analyze(snapshot,minute));
  const before = readings(baseline);
  find('cutoff').textContent = minute;
  find('metrics').replaceChildren(...['Run · min','Stop · min','Unknown · min','Condition episodes'].map((label,i)=>tableRow([label,before[i],current[i]])));
  find('interpret').textContent = current[3] ? 'The reviewer has evidence of a condition in this interval. Open the native workflow to inspect the observations before releasing work.' : 'No qualifying episode has appeared by this cutoff.';
}
for (const item of baseline.quarantine) find('excluded').append(element('li',item.observation.id + ' · ' + item.reason));
const money = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
function compareCosts() {
  const hours = Number(find('hours').value);
  find('annual-hours').textContent = hours;
  const rate = Number(find('rate').value);
  const repairRecurring = 5*(6000 + hours*rate);
  const replaceRecurring = 5*(2000 + 6*rate);
  const repair = 15000 + repairRecurring;
  const replace = 80000 + replaceRecurring;
  find('costs').replaceChildren(tableRow(['Repair',15000,repairRecurring,repair].map((v,i)=>i?money.format(v):v)),tableRow(['Replace',80000,replaceRecurring,replace].map((v,i)=>i?money.format(v):v)));
  const largest = Math.max(repair, replace);
  find('repair-bar').style.width = 100 * repair / largest + '%';
  find('replace-bar').style.width = 100 * replace / largest + '%';
  const difference = Math.abs(repair-replace);
  find('result').textContent = 'At ' + hours + ' hours/year, ' + (difference ? (repair<replace?'repair':'replacement')+' costs '+money.format(difference)+' less.' : 'both options cost the same.');
  find('breakEven').textContent = 'Break-even repair downtime: ' + (6+((80000-15000)/5+2000-6000)/rate).toFixed(1) + ' h/year. Above this point replacement costs less under these assumptions.';
}
find('minute').addEventListener('input',replay);
find('hours').addEventListener('input',compareCosts);
find('rate').addEventListener('change',compareCosts);
addEventListener('hashchange',renderStage);
document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
find('theme').onclick = () => {document.documentElement.dataset.theme = document.documentElement.dataset.theme==='dark'?'light':'dark';};
renderStage(); replay(); compareCosts();
