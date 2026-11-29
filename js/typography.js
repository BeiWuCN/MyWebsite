import { motionEnabled } from '@portfolio/preferences';

const decodeGlyphs = '7A2X0+/%測界線月位回';
const decodeSegments = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
export function decodeText(target, duringBoot = false) {
  if (!motionEnabled() || (document.documentElement.dataset.boot === 'loading' && !duringBoot)) return;
  target.querySelectorAll(':scope > .decode-overlay').forEach((layer) => layer.remove());
  const overlay = document.createElement('span');
  overlay.className = 'decode-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  target.classList.remove('is-decoding');
  overlay.style.setProperty('--decode-ink', getComputedStyle(target).color);
  const label = [...target.childNodes]
    .filter((node) => !node.classList?.contains('type-echo'))
    .map((node) => node.textContent).join('');
  const glyphs = [];
  label.split(/(\s+)/).forEach((word) => {
    if (!word.trim()) return overlay.append(word);
    const run = document.createElement('span');
    run.className = 'decode-word';
    for (const { segment } of decodeSegments.segment(word)) {
      const cell = document.createElement('span');
      const packet = document.createElement('span');
      cell.className = 'decode-cell';
      cell.textContent = segment;
      packet.className = 'decode-packet';
      cell.append(packet);
      run.append(cell);
      glyphs.push({ packet, delay: glyphs.length * 23 + Math.random() * 75 });
    }
    overlay.append(run);
  });
  target.classList.add('decode-target', 'is-decoding');
  target.append(overlay);
  const start = performance.now();
  let lastFrame = -1;
  function render(now) {
    if (!overlay.isConnected) return;
    const elapsed = now - start;
    if (elapsed > Math.min(glyphs.length, 22) * 23 + 490 || !motionEnabled()) {
      overlay.remove();
      target.classList.remove('is-decoding');
      return;
    }
    const tick = Math.floor(elapsed / 76);
    if (tick !== lastFrame) {
      lastFrame = tick;
      glyphs.forEach(({ packet, delay }) => {
        const time = elapsed - Math.min(delay, 525);
        packet.dataset.phase = time < 100 ? 'block' : time < 350 ? 'scramble' : 'clear';
        if (packet.dataset.phase === 'scramble') packet.textContent = decodeGlyphs[Math.floor(Math.random() * decodeGlyphs.length)];
        else packet.textContent = '';
      });
    }
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
}

export function observeTypography() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) decodeText(target);
    });
  }, { threshold: .45, rootMargin: '-12% 0px -3% 0px' });
  document.querySelectorAll(
    '.hero__name > span, .hero__role, .chapter-type > span, .section-header__index, .field-story__step h3, .case-panel h3, .module-card__top h3, .archive-item__select > span, .matrix-col h3, .footer__headline'
  ).forEach((target) => observer.observe(target));
}
