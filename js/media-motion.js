import { motionEnabled } from '@portfolio/preferences';

export function collectMotionFrames() {
  return [...document.querySelectorAll('.viewport-frame__screen, .case-panel__media > .media-box, .module-card__media, .archive-preview__frame')];
}

export function captureFrame(frame) {
  if (!frame || !motionEnabled()) return;
  const source = frame.querySelector('video, img');
  if (!source || !(source.videoWidth || source.naturalWidth) || !frame.clientWidth || !frame.clientHeight) return;
  if (source instanceof HTMLVideoElement && source.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'media-handoff';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = Math.min(frame.clientWidth, 960);
  canvas.height = Math.max(1, Math.round(frame.clientHeight / frame.clientWidth * canvas.width));
  const bounds = source.getBoundingClientRect();
  const frameBounds = frame.getBoundingClientRect();
  const factor = canvas.width / frame.clientWidth;
  const width = source.videoWidth || source.naturalWidth;
  const height = source.videoHeight || source.naturalHeight;
  const fit = getComputedStyle(source).objectFit === 'contain' ? Math.min : Math.max;
  const scale = fit(bounds.width / width, bounds.height / height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = getComputedStyle(frame).backgroundColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source,
    (bounds.left - frameBounds.left + (bounds.width - width * scale) / 2) * factor,
    (bounds.top - frameBounds.top + (bounds.height - height * scale) / 2) * factor,
    width * scale * factor, height * scale * factor);
  return canvas;
}

export function transferFrame(frame, outgoing, direction) {
  if (!frame || !motionEnabled()) return;
  frame.querySelector('.media-transfer')?.remove();
  const transfer = document.createElement('span');
  transfer.className = 'media-transfer';
  transfer.dataset.direction = direction;
  transfer.setAttribute('aria-hidden', 'true');
  if (outgoing) transfer.append(outgoing);
  const finish = (event) => {
    if (event.target === transfer) transfer.remove();
  };
  transfer.addEventListener('animationend', finish);
  transfer.addEventListener('animationcancel', finish);
  frame.append(transfer);
}

async function reconstructFrame(frame) {
  if (!frame || !motionEnabled()) return;
  const playback = frame.querySelector('video, img');
  if (!playback) return;
  frame.querySelector('.frame-reconstruction')?.remove();
  const canvas = document.createElement('canvas');
  canvas.className = 'frame-reconstruction';
  canvas.setAttribute('aria-hidden', 'true');
  frame.append(canvas);

  let source = playback;
  if (playback instanceof HTMLVideoElement && playback.readyState < 2) {
    if (!playback.poster) return canvas.remove();
    source = new Image();
    source.src = playback.poster;
  }
  if (source instanceof HTMLImageElement) {
    try { await source.decode(); } catch { return canvas.remove(); }
  }
  if (!canvas.isConnected || !motionEnabled()) return canvas.remove();
  const sourceWidth = source.videoWidth || source.naturalWidth;
  const sourceHeight = source.videoHeight || source.naturalHeight;
  const width = Math.min(768, frame.clientWidth);
  const height = Math.round(frame.clientHeight * width / frame.clientWidth);
  if (!width || !height || !sourceWidth || !sourceHeight) return canvas.remove();
  canvas.width = width;
  canvas.height = height;

  const sample = document.createElement('canvas');
  sample.width = 144;
  sample.height = Math.max(1, Math.round(height * sample.width / width));
  const sampleContext = sample.getContext('2d');
  const context = canvas.getContext('2d');
  const fit = getComputedStyle(playback).objectFit === 'contain' ? Math.min : Math.max;
  const ratio = fit(sample.width / sourceWidth, sample.height / sourceHeight);
  const sampledWidth = sourceWidth * ratio;
  const sampledHeight = sourceHeight * ratio;
  sampleContext.fillStyle = '#101115';
  sampleContext.fillRect(0, 0, sample.width, sample.height);
  sampleContext.drawImage(source, (sample.width - sampledWidth) / 2, (sample.height - sampledHeight) / 2, sampledWidth, sampledHeight);
  context.imageSmoothingEnabled = false;

  const seed = Math.random();
  const packets = [
    [.02, .12, .53, .12, .35], [.47, .29, .49, .18, .63], [.08, .42, .27, .09, .40],
    [.31, .56, .64, .09, .52], [.64, .74, .34, .11, .69], [.01, .81, .44, .07, .35],
    [.22, .22, .23, .04, .48], [.04, .62, .24, .06, .44], [.70, .12, .19, .035, .27]
  ];
  const reverse = frame.closest('[data-direction]')?.dataset.direction === 'backward';
  const start = performance.now();

  function restore(now) {
    if (!canvas.isConnected || !motionEnabled()) return canvas.remove();
    const time = (now - start) / 710;
    if (time >= 1) return canvas.remove();
    context.clearRect(0, 0, width, height);
    packets.forEach(([left, top, span, thickness, hold], index) => {
      const repair = (time - hold - Math.sin((index + 1) * 13.7 + seed * 5) * .10) / .22;
      if (repair >= 1) return;
      const x = (reverse ? 1 - left - span : left) * width;
      const y = top * height;
      const w = span * width;
      const h = thickness * height;
      const offset = ((index % 3) - 1) * (repair < 0 ? 16 : 5);
      context.globalAlpha = .60 * (1 - Math.max(0, repair));
      context.fillStyle = index % 4 === 0 ? '#612e28' : '#191b20';
      context.fillRect(x, y, w, h);
      if (index % 4 === 0 && repair < -.35) return;
      const sampleX = Math.min(sample.width - 2, Math.max(0, Math.floor((reverse ? 1 - left - span : left) * sample.width + offset)));
      const sampleY = Math.min(sample.height - 1, Math.max(0, Math.floor(top * sample.height + (index % 3 - 1) * 4)));
      const sw = Math.min(sample.width - sampleX, Math.ceil(span * sample.width));
      const sh = Math.min(sample.height - sampleY, Math.max(1, Math.ceil(thickness * sample.height)));
      context.drawImage(sample, sampleX, sampleY, sw, sh, x, y, w, h);
    });
    requestAnimationFrame(restore);
  }
  requestAnimationFrame(restore);
}

export function observeMediaMotion() {
  const motionFrames = collectMotionFrames();
  motionFrames.forEach((frame) => {
    frame.classList.add('motion-frame');
    const scope = document.createElement('span');
    scope.className = 'frame-scope';
    scope.setAttribute('aria-hidden', 'true');
    frame.append(scope);

    frame.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || !motionEnabled()) return;
      const box = frame.getBoundingClientRect();
      frame.style.setProperty('--scope-x', (event.clientX - box.left) + 'px');
      frame.style.setProperty('--scope-y', (event.clientY - box.top) + 'px');
    });
  });

  const signalFrames = motionFrames.filter((frame) => frame.matches(
    '.viewport-frame__screen, .case-panel__media:first-child > .media-box:first-child, .module-card__media, .archive-preview__frame'
  ));
  const signalObserver = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      signalObserver.unobserve(target);
      if (document.documentElement.dataset.boot === 'opening' && target.closest('#hero')) return;
      if (!target.closest('.case-panel.anim-in, .archive-preview.is-changing')) reconstructFrame(target);
    });
  }, { threshold: .42 });
  signalFrames.forEach((frame) => signalObserver.observe(frame));
}

export function clearMediaTransfers() {
  document.querySelectorAll('.media-transfer').forEach((layer) => layer.remove());
}
