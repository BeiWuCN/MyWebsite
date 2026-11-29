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
