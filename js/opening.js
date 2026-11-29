import { motionEnabled } from '@portfolio/preferences';
import { decodeText } from '@portfolio/typography';

export function initOpening(media, { onReveal, onOpen }) {
  const root = document.documentElement;
  const screen = document.getElementById('bootScreen');
  const status = document.getElementById('bootStatus');
  const progressBar = document.getElementById('bootProgress');
  const count = document.getElementById('bootCount');
  const retry = document.getElementById('bootRetry');
  const files = document.getElementById('bootFiles');
  const bands = [...screen.querySelectorAll('.boot-screen__bands > i')];
  const content = document.querySelectorAll('body > :is(header, main, footer)');

  function updateProgress(done, total) {
    const progress = total ? Math.floor(done / total * 100) : 100;
    progressBar.value = progress;
    count.value = String(progress).padStart(2, '0') + '%';
    files.textContent = done + ' / ' + total;
  }

  async function enter() {
    retry.hidden = true;
    status.textContent = '正在加载作品素材';
    const started = performance.now();
    if (!await media.load(updateProgress)) {
      status.textContent = '部分素材加载失败';
      retry.hidden = false;
      return;
    }

    media.bind();
    await Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 2000))]);
    status.textContent = '素材已就绪';

    if (motionEnabled()) {
      const remaining = Math.max(150, 780 - (performance.now() - started));
      await new Promise((resolve) => setTimeout(resolve, remaining));
      root.dataset.boot = 'opening';
      onReveal();
      await new Promise(requestAnimationFrame);
      await Promise.allSettled(bands.flatMap((band) => band.getAnimations().map((animation) => animation.finished)));
    } else {
      onReveal();
    }

    delete root.dataset.boot;
    screen.remove();
    content.forEach((part) => { part.inert = false; });
    onOpen();
  }

  content.forEach((part) => { part.inert = true; });
  retry.addEventListener('click', enter);
  decodeText(document.getElementById('bootTitle'), true);
  enter();
}
