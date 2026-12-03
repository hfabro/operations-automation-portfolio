export const network = [
  { id: 'source', label: 'Chiller', at: [85, 155, 0] },
  { id: 'header', label: 'Central station', at: [225, 155, 66], upstream: 'source' },
  { id: 'machining', label: 'Machining', at: [350, 79, 66], upstream: 'header' },
  { id: 'packaging', label: 'Packaging', at: [350, 238, 42], upstream: 'header' },
  { id: 'cell', label: 'Cell A', at: [495, 36, 0], upstream: 'machining', demand: 32 },
  { id: 'wash', label: 'Wash skid', at: [495, 128, 0], upstream: 'machining', demand: 18 },
  { id: 'line', label: 'Line B', at: [495, 224, 0], upstream: 'packaging', demand: 24 }
];

export function simulate(isolation) {
  if (isolation && !['header', 'machining', 'packaging'].includes(isolation)) {
    throw new RangeError('Select a modeled isolation station.');
  }
  const byId = new Map(network.map(node => [node.id, node]));
  function pathTo(node) {
    return node.upstream ? [...pathTo(byId.get(node.upstream)), node] : [node];
  }
  return network.map(node => {
    const path = pathTo(node);
    return { ...node, path, supplied: path.every(part => part.id !== isolation) };
  });
}
