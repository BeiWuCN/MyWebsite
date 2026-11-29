import { initPreferences, motionEnabled } from '@portfolio/preferences';
import { createPageMedia } from '@portfolio/page-media';
import { initOpening } from '@portfolio/opening';
import { initPreviewVideos } from '@portfolio/preview-video';
import { initViewport, requestViewportUpdate } from '@portfolio/viewport';
import { initNavigation } from '@portfolio/navigation';
import { initStory } from '@portfolio/story';
import { initScrollMotion } from '@portfolio/scroll-motion';
import { clearMediaTransfers, observeMediaMotion } from '@portfolio/media-motion';
import { observeTypography } from '@portfolio/typography';
import { observeReveals } from '@portfolio/reveal';
import { initReticle } from '@portfolio/reticle';
import { initCaseTabs } from '@portfolio/case-tabs';
import { initArchive } from '@portfolio/archive';
import { initLightbox } from '@portfolio/lightbox';
import { syncGitHub } from '@portfolio/repo-metadata';

const media = createPageMedia();
const updatePreviews = initPreviewVideos();

initPreferences(() => {
  if (!motionEnabled()) clearMediaTransfers();
  updatePreviews();
  requestViewportUpdate();
});
initNavigation(initStory());
initScrollMotion();
initReticle();
initCaseTabs();
initArchive(media.resolve);
initLightbox(media.resolve);
initViewport();

const demo = document.querySelector('.wentian-video__poster');
demo.addEventListener('click', (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const player = document.createElement('iframe');
  player.title = '《问天求索》B站实机演示';
  player.allow = 'autoplay; fullscreen';
  player.src = demo.dataset.player;
  demo.replaceWith(player);
  player.focus();
});

initOpening(media, {
  onReveal() {
    observeReveals();
    observeTypography();
    observeMediaMotion();
    updatePreviews();
  },
  onOpen() {
    updatePreviews();
    requestViewportUpdate();
    syncGitHub();
  }
});
