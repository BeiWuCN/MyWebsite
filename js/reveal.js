import { motionEnabled } from '@portfolio/preferences';

export function observeReveals() {
  const revealEls  = document.querySelectorAll('[data-reveal]');
  const staggerEls = document.querySelectorAll('[data-stagger]');

  function animateMetrics(grid) {
    if (!motionEnabled()) return;
    grid.querySelectorAll('.metric-card__number').forEach((value, index) => {
      const final = value.textContent;
      const spoken = document.createElement('span');
      spoken.className = 'metric-card__spoken';
      spoken.textContent = final;
      value.before(spoken);
      value.setAttribute('aria-hidden', 'true');
      const decimals = final.split('.')[1]?.length || 0;
      const start = performance.now() + index * 75;

      function count(now) {
        if (!motionEnabled()) {
          value.textContent = final;
          return;
        }
        const phase = Math.min(1, Math.max(0, (now - start) / 660));
        value.textContent = phase === 1 ? final : (Number(final) * (1 - (1 - phase) ** 3)).toFixed(decimals);
        if (phase < 1) requestAnimationFrame(count);
      }
      requestAnimationFrame(count);
    });
  }

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-visible');
        if (e.target.classList.contains('metrics-grid')) animateMetrics(e.target);
        revealObserver.unobserve(e.target);
      }
    });
  }, { threshold: 0.05, rootMargin: '0px 0px -20px 0px' });

  revealEls.forEach((el) => revealObserver.observe(el));
  staggerEls.forEach((el) => revealObserver.observe(el));
}
