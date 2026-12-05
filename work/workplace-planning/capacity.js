const sum = values => values.reduce((total, value) => total + value, 0);

// A department subset can use the union of its eligible pools. Divide once after summing the peak.
export function sharedPoolCapacity(departments, pools, ratio) {
  if (new Set(pools.map(pool => pool.id)).size !== pools.length) throw new Error('Duplicate shared desk pool.');
  const rows = [];
  let worst = { deficit: 0, departments: [] };
  for (let mask = 1; mask < 2 ** departments.length; mask++) {
    const group = departments.filter((_, index) => mask & 1 << index);
    const required = Math.ceil(sum(group.map(department => department.peak)) / ratio - 1e-9);
    const eligible = pools.filter(pool => group.some(department => pool.access.includes(department.id)));
    const available = sum(eligible.map(pool => pool.capacity));
    const deficit = Math.max(0, required - available);
    const labels = group.map(department => department.label);
    rows.push({ ids: group.map(department => department.id), departments: labels,
      eligiblePools: eligible.map(pool => pool.id), required, available, deficit });
    if (deficit > worst.deficit) worst = { deficit, departments: labels };
  }
  return { rows, worst };
}

export function dedicatedCapacity(departments, assigned) {
  const allocations = departments.map(department => ({
    id: department.id, label: department.label, required: department.dedicated,
    supply: sum(assigned.filter(pool => pool.access[0] === department.id).map(pool => pool.capacity))
  }));
  return { allocations, deficit: sum(allocations.map(row => Math.max(0, row.required - row.supply))) };
}
