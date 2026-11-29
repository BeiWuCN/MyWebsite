import { motionEnabled } from '@portfolio/preferences';

export function initPreviewVideos() {
  const root = document.documentElement;
  const previewVideos = document.querySelectorAll('main video');
  const visibleVideos = new Set();

  function updatePreviews() {
    previewVideos.forEach((video) => {
      if (root.dataset.boot !== 'loading' && motionEnabled() && visibleVideos.has(video)) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }

  const previewObserver = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) visibleVideos.add(target);
      else visibleVideos.delete(target);
    });
    updatePreviews();
  }, { threshold: 0.25 });
  previewVideos.forEach((video) => {
    previewObserver.observe(video);
    const frame = video.closest('.media-box, .module-card__media');
    if (!frame) return;
    frame.classList.add('has-video');
    video.addEventListener('timeupdate', () => {
      frame.style.setProperty('--clip-progress', video.currentTime / video.duration);
    });
  });

  return updatePreviews;
}
