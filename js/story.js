import { clampUnit, onViewportUpdate } from '@portfolio/viewport';
import { decodeText } from '@portfolio/typography';

export function initStory() {
  const storyRail = document.querySelector('.story-rail');
  const storyIndex = document.getElementById('storyIndex');
  const storyTitle = document.getElementById('storyTitle');
  const storyDetail = document.getElementById('storyDetail');
  let currentChapter = -1;

  function updateStory(navHeight, sections) {
    const readingLine = navHeight + innerHeight * .27;
    const index = Math.max(0, sections.findLastIndex(({ bounds }) => bounds.top <= readingLine));
    const { section, bounds } = sections[index];
    storyRail.style.setProperty('--story-top', navHeight + 'px');
    storyRail.style.setProperty('--story-progress', clampUnit((readingLine - bounds.top) / bounds.height));
    if (index === currentChapter) return;
    currentChapter = index;
    storyIndex.textContent = formatIndex(index, sections.length);
    storyTitle.textContent = section.dataset.storyTitle;
    storyDetail.textContent = section.dataset.storyDetail;
    decodeText(storyTitle);
  }

  const fieldStory = document.querySelector('.field-story');
  const fieldViewer = fieldStory.querySelector('.field-story__viewer');
  const fieldSteps = [...fieldStory.querySelectorAll('.field-story__step')];
  const fieldFrames = [...fieldStory.querySelectorAll('.field-story__screen img')];
  const sceneLinks = [...fieldStory.querySelectorAll('.field-story__scenes a')];
  const fieldStoryIndex = document.getElementById('fieldStoryIndex');
  let activeFieldStep = -1;

  function updateFieldStory(navHeight) {
    const bounds = fieldStory.getBoundingClientRect();
    if (bounds.bottom < navHeight || bounds.top > innerHeight) return;
    const viewer = fieldViewer.getBoundingClientRect();
    const readingLine = innerWidth <= 700
      ? viewer.bottom + (innerHeight - viewer.bottom) * .30
      : navHeight + (innerHeight - navHeight) * .49;
    const positions = fieldSteps.map((step) => step.getBoundingClientRect());
    const index = Math.max(0, positions.findLastIndex((position) => position.top <= readingLine));
    const current = positions[index];
    const progress = clampUnit((readingLine - current.top) / current.height);
    fieldStory.style.setProperty('--field-progress', progress.toFixed(3));
    fieldStory.style.setProperty('--field-top', navHeight + 'px');
    positions.forEach((position, i) => {
      const travel = (position.top + position.height / 2 - readingLine) / position.height;
      const distance = Math.min(1, Math.abs(travel));
      const shift = Math.sign(travel) * distance;
      fieldSteps[i].style.setProperty('--field-shift', shift.toFixed(3));
    });
    if (index === activeFieldStep) return;
    fieldStory.dataset.direction = index < activeFieldStep ? 'backward' : 'forward';
    activeFieldStep = index;
    fieldFrames.forEach((frame, i) => frame.classList.toggle('is-current', i === index));
    fieldSteps.forEach((step, i) => step.classList.toggle('is-current', i === index));
    sceneLinks.forEach((link, i) => {
      if (i === index) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
    fieldStoryIndex.textContent = formatIndex(index, fieldSteps.length);
  }

  const topBar = document.querySelector('.top-bar');
  onViewportUpdate(() => updateFieldStory(topBar.offsetHeight));

  return updateStory;
}

function formatIndex(index, total) {
  return String(index + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
}
