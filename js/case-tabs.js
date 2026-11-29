import { captureFrame, transferFrame } from '@portfolio/media-motion';
import { requestViewportUpdate } from '@portfolio/viewport';

export function initCaseTabs() {
  const caseTabs   = document.querySelectorAll('.case-tab');
  const casePanels = document.querySelectorAll('.case-panel');

  const caseNav = document.querySelector('.case-tabs__nav');
  let selectedCase = [...caseTabs].findIndex((tab) => tab.classList.contains('is-active'));

  function updateCaseMarker() {
    const tab = caseTabs[selectedCase];
    caseNav.style.setProperty('--case-marker-x', tab.offsetLeft + 'px');
    caseNav.style.setProperty('--case-marker-y', (tab.offsetTop + tab.offsetHeight - 3) + 'px');
    caseNav.style.setProperty('--case-marker-width', tab.offsetWidth + 'px');
  }
  caseTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      if (selectedCase === index) return;
      const mediaSelector = '.case-panel__media > .media-box:first-child';
      const oldFrame = document.querySelector('.case-panel.is-active')?.querySelector(mediaSelector);
      const outgoing = captureFrame(oldFrame);
      oldFrame?.querySelector('.media-transfer')?.remove();
      const id = 'case-' + tab.dataset.case;
      const direction = index > selectedCase ? 'forward' : 'backward';
      selectedCase = index;

      caseTabs.forEach((t) => { t.classList.remove('is-active'); t.setAttribute('aria-selected','false'); });
      casePanels.forEach((p) => { p.classList.remove('is-active','anim-in'); });

      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');
      const target = document.getElementById(id);
      if (target) {
        target.dataset.direction = direction;
        target.classList.add('is-active', 'anim-in');
        document.querySelector('.case-panel .frame-reconstruction')?.remove();
        transferFrame(target.querySelector(mediaSelector), outgoing, direction);
        updateCaseMarker();
        requestViewportUpdate();
      }
    });
  });

  new ResizeObserver(updateCaseMarker).observe(caseNav);
}
