export const rates = [100, 250, 500];
export const maxHours = 120;
const horizon = 5;
const repair = { upfront: 15000, upkeep: 6000 };
const replacement = { upfront: 80000, upkeep: 2000, downtime: 6 };

export function compare(hours, rate) {
  if (!Number.isFinite(hours) || hours < 0 || hours > maxHours || !rates.includes(rate)) {
    throw new RangeError('Select a supported downtime and hourly contribution.');
  }
  const repairCost = repair.upfront + horizon * (repair.upkeep + hours * rate);
  const replacementCost = replacement.upfront + horizon * (replacement.upkeep + replacement.downtime * rate);
  const breakEven = replacement.downtime +
    ((replacement.upfront - repair.upfront) / horizon + replacement.upkeep - repair.upkeep) / rate;
  return { repairCost, replacementCost, breakEven, delta: repairCost - replacementCost };
}
