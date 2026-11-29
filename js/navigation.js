import { motionEnabled } from '@portfolio/preferences';
import { onViewportUpdate, requestViewportUpdate } from '@portfolio/viewport';

export function initNavigation(updateChapterRail) {
  const scrollBar = document.getElementById('scrollProgress');
  const topBar = document.querySelector('.top-bar');
  const mainNav = document.querySelector('.main-nav');
  const sectionLinks = [...mainNav.querySelectorAll('a')].map((link) => ({
    link,
    section: document.querySelector(link.hash)
  }));
  let currentSection = sectionLinks.find(({ link }) => link.hash === window.location.hash)?.link;
  currentSection?.setAttribute('aria-current', 'location');
  let pendingSection;

  function updateScrollState() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    scrollBar.style.transform = 'scaleX(' + progress + ')';

    const navHeight = topBar.offsetHeight;
    const sections = sectionLinks.map(({ section }) => ({ section, bounds: section.getBoundingClientRect() }));
    updateChapterRail(navHeight, sections);
    const marker = navHeight + 48;
    if (pendingSection) {
      const bounds = pendingSection.getBoundingClientRect();
      if (bounds.top <= marker + 65 && bounds.bottom >= marker) {
        const header = pendingSection.querySelector('.section-header');
        if (motionEnabled()) {
          header.classList.remove('is-located');
          void header.offsetWidth;
          header.classList.add('is-located');
        }
        pendingSection = null;
      }
    }
    const activeIndex = sections.findLastIndex(({ bounds }) => bounds.top <= marker);
    const active = sectionLinks[activeIndex]?.link;
    const indicator = active || (!window.scrollY ? currentSection : null);
    mainNav.style.setProperty('--nav-marker-x', (indicator?.offsetLeft || 0) + 'px');
    mainNav.style.setProperty('--nav-marker-width', (indicator?.offsetWidth || 0) + 'px');
    if (active === currentSection) return;
    currentSection?.removeAttribute('aria-current');
    active?.setAttribute('aria-current', 'location');
    currentSection = active;
  }

  document.querySelectorAll('.main-nav a, .hero__actions a[href="#flagship"]').forEach((link) => {
    link.addEventListener('click', () => {
      pendingSection = document.querySelector(link.hash);
      requestViewportUpdate();
    });
  });
  onViewportUpdate(updateScrollState);
}
