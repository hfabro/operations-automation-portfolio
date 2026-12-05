import { walkCommand, walkLocation } from './walkthrough.js';

const get = id => document.getElementById(id);
const svgNS = 'http://www.w3.org/2000/svg';
const headings = ['North', 'Northeast', 'East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest'];
const keys = new Map(Object.entries({
  w: 'forward', ArrowUp: 'forward', s: 'back', ArrowDown: 'back',
  a: 'left', d: 'right', ArrowLeft: 'turn-left', ArrowRight: 'turn-right'
}));
const feedback = { wall: 'Stopped at a modeled wall.', furniture: 'Stopped at furniture clearance.',
  scope: 'This is the edge of the walkthrough area.' };

function svg(tag, attributes) {
  const element = document.createElementNS(svgNS, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

function rectangle(box, className) {
  return svg('rect', { x: box.left / 1000, y: box.top / 1000, width: (box.right - box.left) / 1000,
    height: (box.bottom - box.top) / 1000, class: className });
}

export function createWalkthroughView({ renderPose, onExit }) {
  const panel = get('walk-controls');
  const map = get('walk-map');
  const marker = get('walk-marker');
  const status = get('walk-location');
  let geometry, pose;

  function draw(contact) {
    renderPose(pose);
    const { x, y, heading } = pose;
    marker.setAttribute('transform', 'translate(' + x / 1000 + ' ' + y / 1000 + ') rotate(' + heading + ')');
    const direction = headings[Math.round(heading / 45) % headings.length];
    status.textContent = walkLocation(geometry, pose) + ' · Facing ' + direction + ' (' + heading + '°)' +
      (contact ? ' · ' + feedback[contact.kind] : '');
    Object.assign(status.dataset, { xMm: Math.round(x), yMm: Math.round(y), heading });
  }

  function command(action) {
    if (!pose || document.hidden) return;
    const next = walkCommand(geometry, pose, action);
    pose = next.pose;
    draw(next.contact);
  }

  panel.addEventListener('click', event => {
    const action = event.target.closest('[data-walk]')?.dataset.walk;
    if (action) command(action);
  });
  panel.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    const action = keys.get(event.key.length === 1 ? event.key.toLowerCase() : event.key);
    if (!action) return;
    event.preventDefault();
    if (!event.repeat) command(action);
  });
  get('walk-exit').onclick = onExit;

  return {
    open(layout, nextGeometry, nextPose) {
      geometry = nextGeometry;
      pose = nextPose;
      const [spine, band] = geometry.scope;
      map.setAttribute('viewBox', [
        spine.left / 1000 - 1, spine.top / 1000 - 1, (spine.right - spine.left) / 1000 + 2,
        (band.bottom - spine.top) / 1000 + 2
      ].join(' '));
      get('walk-map-geometry').replaceChildren(
        ...geometry.scope.map(box => rectangle(box, 'walk-map-region')),
        ...layout.architecture.partitionSolids.map(box => rectangle(box, 'walk-map-wall'))
      );
      panel.hidden = false;
      draw();
      panel.focus({ preventScroll: true });
    },
    close() {
      pose = geometry = undefined;
      panel.hidden = true;
    }
  };
}
