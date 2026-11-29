import { motionEnabled } from '@portfolio/preferences';

export function initReticle() {
  const reticle = document.getElementById('reticleCursor');
  const reticleLabel = document.getElementById('reticleLabel');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');

  let tx = window.innerWidth / 2, ty = window.innerHeight / 2;
  let cx = tx, cy = ty;
  let vx = 0, vy = 0;
  let frame = 0;
  const spring = 0.18;
  const damping = 0.78;
  reticle.style.transform = `translate(${cx}px, ${cy}px)`;

  window.addEventListener('mousemove', (event) => {
    if (!pointer.matches || !motionEnabled()) return;
    tx = event.clientX;
    ty = event.clientY;
    const target = event.target.closest('[data-target]');
    reticle.classList.toggle('is-focused', Boolean(target));
    if (target) reticleLabel.textContent = target.dataset.target || 'TARGET';
    if (!frame) frame = requestAnimationFrame(animate);
  }, { passive: true });

  function animate() {
    frame = 0;
    if (!motionEnabled() || !pointer.matches) return;
    vx = (vx + (tx - cx) * spring) * damping;
    vy = (vy + (ty - cy) * spring) * damping;
    cx += vx;
    cy += vy;
    reticle.style.transform = `translate(${cx}px, ${cy}px)`;
    if (Math.hypot(tx - cx, ty - cy, vx, vy) > .2) frame = requestAnimationFrame(animate);
  }
}
