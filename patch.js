"use strict";

const patch = document.querySelector('.instrument');
const cables = patch.querySelector('.patch-cables');
const { width: canvasWidth, height: canvasHeight } = cables.viewBox.baseVal;
const desktopPatch = matchMedia('(width > 900px)');
const patchNodes = new Map(
  Array.from(patch.querySelectorAll('[data-node]'), (element) => [
    element.dataset.node,
    { element, x: 0, y: 0, wires: [] },
  ]),
);

for (const connection of cables.querySelectorAll('[data-from][data-to]')) {
  const from = patchNodes.get(connection.dataset.from);
  const to = patchNodes.get(connection.dataset.to);
  const path = connection.querySelector('path');
  const [startPort, endPort] = connection.querySelectorAll('circle');
  // Each wire has one cubic curve: endpoint, two handles, endpoint.
  const points = path.getAttribute('d').match(/-?\d+(?:\.\d+)?/g).map(Number);
  const wire = { from, to, path, startPort, endPort, points };
  from.wires.push(wire);
  to.wires.push(wire);
}

function paintWire({ from, to, path, startPort, endPort, points }) {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = points;
  path.setAttribute('d', [
    `M${x0 + from.x} ${y0 + from.y}`,
    `C${x1 + from.x} ${y1 + from.y} ${x2 + to.x} ${y2 + to.y} ${x3 + to.x} ${y3 + to.y}`,
  ].join(' '));
  startPort.setAttribute('transform', `translate(${from.x} ${from.y})`);
  endPort.setAttribute('transform', `translate(${to.x} ${to.y})`);
}

function moveNode(node, x, y) {
  node.x = x;
  node.y = y;
  // A cqw is one percent of the canvas width, so offsets scale with the layout.
  node.element.style.setProperty('--node-x', `${x / canvasWidth * 100}cqw`);
  node.element.style.setProperty('--node-y', `${y / canvasWidth * 100}cqw`);
  for (const wire of node.wires) paintWire(wire);
}

function canvasScale() {
  const rect = patch.getBoundingClientRect();
  return { x: rect.width / canvasWidth, y: rect.height / canvasHeight };
}

function nodeLimits(node, scale) {
  const rect = node.element.getBoundingClientRect();
  const root = document.documentElement;
  return {
    left: node.x - rect.left / scale.x,
    right: node.x + (root.clientWidth - rect.right) / scale.x,
    top: node.y - rect.top / scale.y,
    bottom: node.y + (root.clientHeight - rect.bottom) / scale.y,
  };
}

function keepInBounds(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

let activeDrag = null;
let frontNode = null;

patch.addEventListener('pointerdown', (event) => {
  if (!desktopPatch.matches || activeDrag || event.button !== 0 || !event.isPrimary) return;
  if (event.target.closest('button, input, label')) return;
  const card = event.target.closest('[data-node]');
  if (!card) return;

  const node = patchNodes.get(card.dataset.node);
  const scale = canvasScale();
  activeDrag = {
    node, scale, limits: nodeLimits(node, scale), pointer: event.pointerId,
    startX: event.clientX, startY: event.clientY, nodeX: node.x, nodeY: node.y,
  };
  frontNode?.classList.remove('is-front');
  frontNode = card;
  card.classList.add('is-front', 'is-dragging');
  patch.classList.add('is-dragging');
  patch.setPointerCapture(event.pointerId);
  event.preventDefault();
});

patch.addEventListener('pointermove', (event) => {
  if (activeDrag?.pointer !== event.pointerId) return;
  const { node, scale, limits, startX, startY, nodeX, nodeY } = activeDrag;
  const x = nodeX + (event.clientX - startX) / scale.x;
  const y = nodeY + (event.clientY - startY) / scale.y;
  moveNode(node, keepInBounds(x, limits.left, limits.right), keepInBounds(y, limits.top, limits.bottom));
});

function endDrag(pointer) {
  if (activeDrag?.pointer !== pointer) return;
  activeDrag.node.element.classList.remove('is-dragging');
  patch.classList.remove('is-dragging');
  activeDrag = null;
  if (patch.hasPointerCapture(pointer)) patch.releasePointerCapture(pointer);
}

for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  patch.addEventListener(type, (event) => endDrag(event.pointerId));
}

window.addEventListener('resize', () => {
  if (activeDrag) endDrag(activeDrag.pointer);
  if (!desktopPatch.matches) return;
  const scale = canvasScale();
  for (const node of patchNodes.values()) {
    const limits = nodeLimits(node, scale);
    moveNode(node, keepInBounds(node.x, limits.left, limits.right), keepInBounds(node.y, limits.top, limits.bottom));
  }
});
