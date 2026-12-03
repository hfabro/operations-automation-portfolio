export const rates = [100, 250, 500];
export const maxHours = 120;
const horizon = 5;
const repair = { upfront: 15000, upkeep: 6000 };
const replacement = { upfront: 80000, upkeep: 2000, downtime: 6 };

export function costComponents(hours, rate) {
  if (!Number.isFinite(hours) || hours < 0 || hours > maxHours || !rates.includes(rate)) {
    throw new RangeError('Select a supported downtime and hourly contribution.');
  }
  return {
    repair: [repair.upfront, horizon * repair.upkeep, horizon * hours * rate],
    replacement: [replacement.upfront, horizon * replacement.upkeep, horizon * replacement.downtime * rate]
  };
}

export function compare(hours, rate) {
  const components = costComponents(hours, rate);
  const total = values => values.reduce((sum, value) => sum + value, 0);
  const repairCost = total(components.repair);
  const replacementCost = total(components.replacement);
  const breakEven = replacement.downtime +
    ((replacement.upfront - repair.upfront) / horizon + replacement.upkeep - repair.upkeep) / rate;
  return { repairCost, replacementCost, breakEven, delta: repairCost - replacementCost };
}
