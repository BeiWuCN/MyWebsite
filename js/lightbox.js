import { motionEnabled } from '@portfolio/preferences';

export function initLightbox(resolveMedia) {
  const lightbox      = document.getElementById('lightbox');
  const lightboxStage = document.getElementById('lightboxStage');
  const lbCaption     = document.getElementById('lightboxCaption');

  let lightboxTrigger;
  let lightboxCleanup;

  function openLightbox(type, src, caption, trigger) {
    if (!lightbox || !lightboxStage) return;
    clearTimeout(lightboxCleanup);
    lightbox.classList.remove('is-closing');
    lightboxStage.innerHTML = '';
    lightboxTrigger = trigger;
    const triggerBounds = trigger.getBoundingClientRect();
    lightbox.style.setProperty('--lightbox-x', ((triggerBounds.left + triggerBounds.width / 2) / innerWidth * 100) + '%');
    lightbox.style.setProperty('--lightbox-y', (Math.max(0, Math.min(innerHeight, triggerBounds.top + triggerBounds.height / 2)) / innerHeight * 100) + '%');

    if (type === 'video') {
      const v = document.createElement('video');
      v.src = src; v.controls = true; v.autoplay = true; v.loop = true; v.playsInline = true;
      lightboxStage.appendChild(v);
    } else {
      const img = document.createElement('img');
      img.src = src; img.alt = caption || '';
      lightboxStage.appendChild(img);
    }

    if (lbCaption) lbCaption.textContent = caption || 'INSPECTOR';
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    document.getElementById('lightboxClose').focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (!lightbox.classList.contains('is-open')) return;
    lightboxStage.querySelector('video')?.pause();
    lightboxTrigger?.focus({ preventScroll: true });
    if (lightbox.contains(document.activeElement)) document.activeElement.blur();
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    if (motionEnabled()) {
      lightbox.classList.add('is-closing');
      lightboxCleanup = setTimeout(() => {
        lightbox.classList.remove('is-closing');
        lightboxStage.replaceChildren();
      }, 330);
    } else {
      lightboxStage.replaceChildren();
    }
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-lightbox]').forEach((el) => {
    el.addEventListener('click', (e) => {
      // Don't trigger if the click was on a link inside
      if (e.target.closest('a')) return;
      openLightbox(el.dataset.lightbox, resolveMedia(el.dataset.src), el.dataset.caption, el);
    });
  });

  document.getElementById('lightboxClose')?.addEventListener('click', closeLightbox);
  document.getElementById('lightboxCloseBg')?.addEventListener('click', closeLightbox);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox?.classList.contains('is-open')) closeLightbox();
  });
}
