import { motionEnabled } from '@portfolio/preferences';
import { clampUnit, onViewportUpdate, requestViewportUpdate } from '@portfolio/viewport';
import { collectMotionFrames } from '@portfolio/media-motion';

export function initScrollMotion() {
  const root = document.documentElement;
  const topBar = document.querySelector('.top-bar');
  const motionFrames = collectMotionFrames();
  const motionSections = [...document.querySelectorAll('main .section, .footer')];
  const chapterHeaders = [...document.querySelectorAll('main .section-header')];
  const ticker = document.querySelector('.signal-ticker');
  const motionTextRows = [...document.querySelectorAll('.hero__stack, .case-panel .tag-row, .module-card__meta, .archive-item__main')];
  const motionTitles = [...document.querySelectorAll('.chapter-type, .hero__role, .module-card__top, .footer__headline')];
  motionTitles.forEach((title) => {
    const layers = title.matches('.chapter-type') ? [...title.children] : [title];
    layers.forEach((layer, index) => {
      const echo = document.createElement('span');
      echo.className = 'type-echo';
      echo.setAttribute('aria-hidden', 'true');
      const content = title.matches('.module-card__top') ? title.querySelector('h3') : layer;
      echo.textContent = content.textContent;
      echo.style.setProperty('--echo-offset', index * 16 + '%');
      content.classList.add('type-surface');
      content.append(echo);
    });
  });
  const hero = document.getElementById('hero');
  let lastScrollY = window.scrollY;
  let scrollEnergy = 0;

  function updateMotionLayers() {
    if (root.dataset.boot === 'loading' || !motionEnabled()) {
      lastScrollY = window.scrollY;
      scrollEnergy = 0;
      return;
    }
    const height = window.innerHeight;
    const delta = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    scrollEnergy = Math.max(-1, Math.min(1, scrollEnergy * .82 + delta * .014));
    if (Math.abs(scrollEnergy) < .012) scrollEnergy = 0;
    if (scrollEnergy) requestViewportUpdate();
    const heroBounds = hero.getBoundingClientRect();
    const heroTravel = Math.max(0, Math.min(1, (topBar.offsetHeight - heroBounds.top) / (heroBounds.height * .82)));
    hero.style.setProperty('--hero-travel', heroTravel.toFixed(3));
    const visibleFrames = motionFrames.map((frame) => [frame, frame.getBoundingClientRect()])
      .filter(([, box]) => box.height && box.bottom > 0 && box.top < height);
    const sectionPositions = motionSections.map((section) => [section, section.getBoundingClientRect()]);
    const chapterPositions = chapterHeaders.map((header) => [header, header.getBoundingClientRect()]);
    const textPositions = motionTextRows.map((row) => [row, row.getBoundingClientRect()]).filter(([, box]) => box.height);
    const navHeight = topBar.offsetHeight;
    const readingHeight = height - navHeight;
    const tickerTop = ticker.getBoundingClientRect().top;
    ticker.style.setProperty('--ticker-visibility', clampUnit((height - tickerTop) / 140).toFixed(2));
    motionTitles.forEach((title) => {
      const box = title.getBoundingClientRect();
      if (box.bottom < navHeight - 100 || box.top > height + 100) return;
      const pass = clampUnit((height - (box.top + box.height * .46)) / readingHeight);
      const edge = Math.sin(Math.PI * clampUnit((pass - .06) / .67));
      title.style.setProperty('--type-pass', pass.toFixed(3));
      title.style.setProperty('--type-echo', (edge * (.42 + Math.abs(scrollEnergy) * .42)).toFixed(3));
      title.style.setProperty('--type-kick', (scrollEnergy * 6).toFixed(2) + 'px');
    });
    chapterPositions.forEach(([header, box]) => {
      const focus = navHeight + (height - navHeight) * .42;
      const travel = Math.max(-1, Math.min(1, (box.top + box.height * .5 - focus) / ((height - navHeight) * .48)));
      header.style.setProperty('--chapter-travel', travel.toFixed(3));
      header.style.setProperty('--chapter-edge', Math.abs(travel).toFixed(3));
      header.style.setProperty('--chapter-inertia', scrollEnergy.toFixed(3));
      const entrance = clampUnit((height * .93 - box.top) / (height * .32));
      header.style.setProperty('--story-reveal', (1 - (1 - entrance) ** 3).toFixed(3));
    });
    textPositions.forEach(([row, box]) => {
      const travel = Math.max(-1, Math.min(1, (box.top + box.height * .5 - height * .57) / (height * .44)));
      row.style.setProperty('--row-travel', travel.toFixed(3));
    });
    visibleFrames.forEach(([frame, box]) => {
      const travel = Math.max(-1, Math.min(1, (box.top + box.height / 2 - height / 2) / (height * .62)));
      const drift = travel * Math.min(29, box.height * .052) - scrollEnergy * 11;
      frame.style.setProperty('--frame-depth', drift.toFixed(1) + 'px');
      frame.style.setProperty('--scroll-signal', Math.abs(scrollEnergy).toFixed(3));
      frame.style.setProperty('--signal-position', (50 + travel * 39 + scrollEnergy * 7).toFixed(1) + '%');
      const sweep = clampUnit((1 - travel) * .5);
      frame.style.setProperty('--frame-sweep', (sweep * 100).toFixed(1) + '%');
      frame.style.setProperty('--sweep-strength', (Math.sin(sweep * Math.PI) * (.22 + Math.abs(scrollEnergy) * .38)).toFixed(3));
    });
    sectionPositions.forEach(([section, box]) => {
      const progress = Math.max(0, Math.min(1, (height * .68 - box.top) / Math.max(1, box.height - height * .28)));
      section.style.setProperty('--section-travel', progress.toFixed(3));
      if (box.bottom > 0 && box.top < height) {
        const entry = clampUnit((height - box.top) / height);
        section.style.setProperty('--print-travel', entry.toFixed(3));
      }
    });
  }
  onViewportUpdate(updateMotionLayers);
}
