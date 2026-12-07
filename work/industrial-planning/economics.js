import { products, source } from './fixture.js?v=20261207.p2r2';

export const economicsBasis = Object.freeze({
  currency: 'USD', horizon: 5, discount: .10, timing: 'Five end-year periods; capital at year zero',
  sales: 'All incremental modeled good output is assumed sold up to forecast at the disclosed net contribution per product.',
  costs: 'Fictional incremental capital and annual operating costs. Excludes tax, financing, inflation, terminal value and depreciation.',
  additionalBenefits: 'Area and handling changes carry no cash credit.',
  precision: 'Integer-cent input rates; fractional modeled output retains precision through discounting and is rounded for display.'
});

const sum = (rows, field) => rows.reduce((value,row) => value + row[field],0);

export function compareCashFlow(scenario, current, baseline, { capitalFactor = 1, opexFactor = 1, delay = 0 } = {}) {
  if (![capitalFactor,opexFactor].every(value => Number.isFinite(value) && value >= 0 && value <= 3) ||
      ![0,1].includes(delay) || !Number.isSafeInteger(scenario.capitalCents) || scenario.capitalCents < 0 ||
      !Number.isSafeInteger(scenario.opexCents) || scenario.opexCents < 0 || baseline.scenario !== 'S00' ||
      current.scenario !== scenario.id || current.overlay.demandFactor !== baseline.overlay.demandFactor ||
      current.overlay.setupM4 !== baseline.overlay.setupM4 || current.source !== baseline.source || current.period !== baseline.period ||
      current.totalDemand !== baseline.totalDemand) throw Error('Invalid or mismatched economic comparison basis.');
  const capitalCents = scenario.capitalCents * capitalFactor;
  const annualOpexCents = scenario.opexCents * opexFactor;
  const contribution = products.map(product => {
    const previous = baseline.productOutput.find(row => row.id === product.id);
    const alternative = current.productOutput.find(row => row.id === product.id);
    if (!previous || !alternative || previous.demand !== alternative.demand ||
        ![previous,alternative].every(row => Number.isFinite(row.output) && row.output >= 0 && row.output <= row.demand)) {
      throw Error('The same-demand product output basis does not reconcile.');
    }
    const addedGood = alternative.output - previous.output;
    return { product:product.id, addedGood, unitCents:product.contributionCents,
      annualCents: addedGood * source.weeksPerYear * product.contributionCents };
  });
  const annualContributionCents = sum(contribution,'annualCents');
  const annualNetCents = annualContributionCents - annualOpexCents;
  let cumulativeCents = 0;
  const rows = Array.from({length:economicsBasis.horizon + 1}, (_,year) => {
    const timing = year === 0 ? 'Capital' : year <= delay ? 'Deferred' : 'Operations';
    const netCents = timing === 'Capital' ? -capitalCents : timing === 'Operations' ? annualNetCents : 0;
    const presentCents = netCents / (1 + economicsBasis.discount) ** year;
    cumulativeCents += presentCents;
    return { id:scenario.id + '-Y' + year, year, timing, netCents, presentCents, cumulativeCents };
  });
  const simplePayback = annualNetCents > 0 ? delay + capitalCents / annualNetCents : null;
  const recoveryYear = capitalCents > 0 ? rows.slice(1).find(row => row.cumulativeCents >= 0)?.year ?? null : null;
  return { basis:economicsBasis, capitalCents, annualOpexCents, annualContributionCents, annualNetCents, contribution,
    delay, rows, npvCents:cumulativeCents, simplePayback,
    paybackBeyondHorizon:simplePayback !== null && simplePayback > economicsBasis.horizon, recoveryYear };
}
