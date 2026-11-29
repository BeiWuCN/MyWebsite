import { captureFrame, transferFrame } from '@portfolio/media-motion';
import { requestViewportUpdate } from '@portfolio/viewport';
import { decodeText } from '@portfolio/typography';
import { motionEnabled } from '@portfolio/preferences';

export function initArchive(resolveMedia) {
  const archiveItems = [...document.querySelectorAll('.archive-item')];
  const archiveList = document.getElementById('archiveList');
  const archivePreview = document.getElementById('archivePreview');
  const previewFrame = document.getElementById('previewFrame');
  const previewImg = document.getElementById('previewImg');
  const previewTitle = document.getElementById('previewTitle');
  const previewDesc = document.getElementById('previewDesc');
  const previewTag = document.getElementById('previewTag');
  const previewIndex = document.getElementById('previewIndex');
  const compactArchive = window.matchMedia('(max-width: 880px)');

  let archiveSelection = 0;

  function updateArchiveMarker() {
    const item = archiveList.querySelector('.is-active');
    archiveList.style.setProperty('--archive-marker-y', item.offsetTop + 'px');
    archiveList.style.setProperty('--archive-marker-height', item.offsetHeight + 'px');
  }

  async function activateArchive(item) {
    const selection = ++archiveSelection;
    if (item.classList.contains('is-active')) return;
    const src = resolveMedia(item.dataset.previewImg);
    if (src && motionEnabled()) {
      const nextImage = new Image();
      nextImage.src = src;
      await nextImage.decode().catch(() => {});
      if (selection !== archiveSelection) return;
    }
    const direction = archiveItems.indexOf(item) > archiveItems.findIndex((entry) => entry.classList.contains('is-active')) ? 'forward' : 'backward';
    const outgoing = src && captureFrame(previewFrame);
    previewFrame.querySelector('.media-transfer')?.remove();
    archivePreview.dataset.direction = direction;
    archiveList.dataset.direction = direction;
    archiveItems.forEach((entry) => {
      const selected = entry === item;
      entry.classList.toggle('is-active', selected);
      entry.querySelector('.archive-item__select').setAttribute('aria-pressed', String(selected));
    });
    const { previewTitle: title, previewDesc: description, previewTag: tag } = item.dataset;
    previewTitle.textContent = title;
    decodeText(previewTitle);
    previewDesc.textContent = description;
    previewTag.textContent = tag;
    previewIndex.textContent = item.querySelector('.archive-item__idx').textContent;
    previewFrame.hidden = !src;
    if (src) {
      previewImg.src = src;
      previewImg.alt = title + ' 项目预览';
    }
    archivePreview.classList.remove('is-changing');
    void archivePreview.offsetWidth;
    archivePreview.classList.add('is-changing');
    updateArchiveMarker();
    requestViewportUpdate();
    previewFrame.querySelector('.frame-reconstruction')?.remove();
    if (src) transferFrame(previewFrame, outgoing, direction);
  }

  archiveItems.forEach((item) => {
    item.querySelector('.archive-item__select').addEventListener('click', () => {
      activateArchive(item);
      if (compactArchive.matches) {
        archivePreview.scrollIntoView({ block: 'nearest', behavior: motionEnabled() ? 'smooth' : 'instant' });
      }
    });
  });

  new ResizeObserver(updateArchiveMarker).observe(archiveList);
}
