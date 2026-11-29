const listeners = new Set();
let frame = 0;

export const clampUnit = (value) => Math.max(0, Math.min(1, value));

export function requestViewportUpdate() {
  if (!frame) frame = requestAnimationFrame(updateViewport);
}

export function onViewportUpdate(callback) {
  listeners.add(callback);
}

function updateViewport() {
  frame = 0;
  listeners.forEach((callback) => callback());
}

export function initViewport() {
  addEventListener('scroll', requestViewportUpdate, { passive: true });
  addEventListener('resize', requestViewportUpdate);
  addEventListener('load', requestViewportUpdate, { once: true });
  requestViewportUpdate();
}
