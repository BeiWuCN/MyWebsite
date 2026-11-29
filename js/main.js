/**
 * 北伍作品集 — 交互脚本 v2
 * 物理惯性准星、流体滚动动效、stagger 入场、Archive 渐变切换、Lightbox、GitHub 同步
 */
document.addEventListener('DOMContentLoaded', () => {
  const root = document.documentElement;
  const bootScreen = document.getElementById('bootScreen');
  const bootStatus = document.getElementById('bootStatus');
  const bootProgress = document.getElementById('bootProgress');
  const bootCount = document.getElementById('bootCount');
  const bootRetry = document.getElementById('bootRetry');
  const bootCapture = bootScreen.querySelector('.boot-screen__capture');
  const bootBands = [...bootScreen.querySelectorAll('.boot-screen__bands > i')];
  const coverPoster = document.querySelector('#hero video').getAttribute('poster');
  const loadedMedia = new Map();
  const resolveMedia = (path) => loadedMedia.get(path) ?? path;
  const bootBackgrounds = ['cover', 'chapter', 'archive'].map((name) => [
    '--print-' + name, 'assets/images/background-' + name + '-print.webp'
  ]);

  /* =========================================================================
     1. 主题 & 动效档位（本地存储记忆）
     ========================================================================= */
  const themeBtn  = document.getElementById('themeToggle');
  const motionBtn = document.getElementById('motionToggle');

  const previewVideos = document.querySelectorAll('main video');
  const visibleVideos = new Set();

  function updatePreviews() {
    previewVideos.forEach((video) => {
      if (root.dataset.boot !== 'loading' && root.dataset.motion === 'full' && visibleVideos.has(video)) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }

  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    if (themeBtn) {
      themeBtn.textContent = t === 'paper' ? 'THEME: PAPER' : 'THEME: SPACE';
      themeBtn.dataset.shortLabel = t === 'paper' ? '纸白' : '深空';
      themeBtn.setAttribute('aria-pressed', String(t === 'paper'));
    }
    localStorage.setItem('bw_theme', t);
  }
  function applyMotion(m) {
    root.setAttribute('data-motion', m);
    if (motionBtn) {
      motionBtn.textContent = m === 'reduced' ? 'MOTION: OFF' : 'MOTION: FULL';
      motionBtn.dataset.shortLabel = m === 'reduced' ? '动效关' : '动效开';
      motionBtn.setAttribute('aria-pressed', String(m === 'full'));
    }
    localStorage.setItem('bw_motion', m);
    updatePreviews();
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  applyTheme(localStorage.getItem('bw_theme') || 'space');
  applyMotion(localStorage.getItem('bw_motion') || (prefersReduced ? 'reduced' : 'full'));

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

  themeBtn?.addEventListener('click', () => {
    const nextTheme = root.dataset.theme === 'space' ? 'paper' : 'space';
    if (root.dataset.motion === 'full' && motionPreference.matches && document.startViewTransition) {
      document.startViewTransition(() => applyTheme(nextTheme));
    } else {
      applyTheme(nextTheme);
    }
  });
  motionBtn?.addEventListener('click', () => {
    applyMotion(root.dataset.motion === 'full' ? 'reduced' : 'full');
    if (root.dataset.motion === 'reduced') document.querySelectorAll('.media-transfer').forEach((layer) => layer.remove());
    scheduleScrollUpdate();
  });

  /* =========================================================================
     2. 滚动进度条
     ========================================================================= */
  const scrollBar = document.getElementById('scrollProgress');
  const topBar = document.querySelector('.top-bar');
  const mainNav = document.querySelector('.main-nav');
  const sectionLinks = [...mainNav.querySelectorAll('a')].map((link) => ({
    link,
    section: document.querySelector(link.hash)
  }));
  let currentSection = sectionLinks.find(({ link }) => link.hash === window.location.hash)?.link;
  currentSection?.setAttribute('aria-current', 'location');
  let scrollFrame = 0;
  let pendingSection;

  function updateScrollState() {
    scrollFrame = 0;
    const max = root.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    scrollBar.style.transform = 'scaleX(' + progress + ')';

    const navHeight = topBar.offsetHeight;
    updateStory(navHeight, sectionLinks.map(({ section }) => section.getBoundingClientRect()));
    updateFieldStory(navHeight);
    updateMotionLayers();
    updateCaseMarker();
    updateArchiveMarker();

    const marker = topBar.offsetHeight + 48;
    if (pendingSection) {
      const bounds = pendingSection.getBoundingClientRect();
      if (bounds.top <= marker + 65 && bounds.bottom >= marker) {
        const header = pendingSection.querySelector('.section-header');
        if (root.dataset.motion === 'full' && motionPreference.matches) {
          header.classList.remove('is-located');
          void header.offsetWidth;
          header.classList.add('is-located');
        }
        pendingSection = null;
      }
    }
    const active = sectionLinks.findLast(({ section }) => section.getBoundingClientRect().top <= marker)?.link;
    const indicator = active || (!window.scrollY ? currentSection : null);
    mainNav.style.setProperty('--nav-marker-x', (indicator?.offsetLeft || 0) + 'px');
    mainNav.style.setProperty('--nav-marker-width', (indicator?.offsetWidth || 0) + 'px');
    if (active === currentSection) return;
    currentSection?.removeAttribute('aria-current');
    active?.setAttribute('aria-current', 'location');
    currentSection = active;
  }

  function scheduleScrollUpdate() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScrollState);
  }

  const storyRail = document.querySelector('.story-rail');
  const storyIndex = document.getElementById('storyIndex');
  const storyTitle = document.getElementById('storyTitle');
  const storyDetail = document.getElementById('storyDetail');
  const storyChapters = [
    ['问天求索', '实机与技术拆解'],
    ['开源组件', '从毕设到Unity组件'],
    ['其他项目', '模组、比赛和社团'],
    ['技术栈', '开发工具与技术']
  ];
  let currentChapter = -1;

  function updateStory(navHeight, sections) {
    const readingLine = navHeight + innerHeight * .27;
    const index = Math.max(0, sections.findLastIndex((box) => box.top <= readingLine));
    const box = sections[index];
    storyRail.style.setProperty('--story-top', navHeight + 'px');
    storyRail.style.setProperty('--story-progress', clampUnit((readingLine - box.top) / box.height));
    if (index === currentChapter) return;
    currentChapter = index;
    storyIndex.textContent = '0' + (index + 1) + ' / 04';
    storyTitle.textContent = storyChapters[index][0];
    storyDetail.textContent = storyChapters[index][1];
    decodeText(storyTitle);
  }

  const fieldStory = document.querySelector('.field-story');
  const fieldViewer = fieldStory.querySelector('.field-story__viewer');
  const fieldSteps = [...fieldStory.querySelectorAll('.field-story__step')];
  const fieldFrames = [...fieldStory.querySelectorAll('.field-story__screen img')];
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
      fieldSteps[i].style.setProperty('--field-focus', (1 - distance).toFixed(3));
      fieldSteps[i].style.setProperty('--field-shift', shift.toFixed(3));
    });
    if (index === activeFieldStep) return;
    fieldStory.dataset.direction = index < activeFieldStep ? 'backward' : 'forward';
    activeFieldStep = index;
    fieldFrames.forEach((frame, i) => frame.classList.toggle('is-current', i === index));
    fieldStoryIndex.textContent = '0' + (index + 1) + ' / 03';
  }

  document.querySelectorAll('.main-nav a, .hero__actions a[href="#flagship"]').forEach((link) => {
    link.addEventListener('click', () => {
      pendingSection = document.querySelector(link.hash);
      scheduleScrollUpdate();
    });
  });

  window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
  window.addEventListener('resize', scheduleScrollUpdate);
  window.addEventListener('load', scheduleScrollUpdate, { once: true });
  scheduleScrollUpdate();

  /* =========================================================================
     3. 滚动视差（Hero 视频）
     ========================================================================= */
  const motionPreference = window.matchMedia('(prefers-reduced-motion: no-preference)');
  motionPreference.addEventListener('change', scheduleScrollUpdate);
  const motionFrames = [...document.querySelectorAll('.viewport-frame__screen, .case-panel__media > .media-box, .module-card__media, .archive-preview__frame')];
  const motionSections = [...document.querySelectorAll('main .section, .footer')];
  const chapterHeaders = [...document.querySelectorAll('main .section-header')];
  const ticker = document.querySelector('.signal-ticker');
  const motionTextRows = [...document.querySelectorAll('.hero__stack, .case-panel .tag-row, .module-card__meta, .archive-item__main')];
  const motionTitles = [...document.querySelectorAll('.chapter-type, .hero__role, .module-card__top, .footer__headline')];
  motionTitles.forEach((title) => {
    const layers = title.matches('.chapter-type') ? [...title.children] : [title];
    layers.forEach((layer, index) => {
      const echo = document.createElement('span');
      echo.className = 'type-echo';
      echo.setAttribute('aria-hidden', 'true');
      const content = title.matches('.module-card__top') ? title.querySelector('h3') : layer;
      echo.textContent = content.textContent;
      echo.style.setProperty('--echo-offset', index * 16 + '%');
      content.classList.add('type-surface');
      content.append(echo);
    });
  });
  const clampUnit = (value) => Math.max(0, Math.min(1, value));
  const hero = document.getElementById('hero');
  let lastScrollY = window.scrollY;
  let scrollEnergy = 0;

  function updateMotionLayers() {
    if (root.dataset.boot === 'loading' || root.dataset.motion !== 'full' || !motionPreference.matches) {
      lastScrollY = window.scrollY;
      scrollEnergy = 0;
      return;
    }
    const height = window.innerHeight;
    const delta = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    scrollEnergy = Math.max(-1, Math.min(1, scrollEnergy * .82 + delta * .014));
    if (Math.abs(scrollEnergy) < .012) scrollEnergy = 0;
    if (scrollEnergy) scheduleScrollUpdate();
    const heroBounds = hero.getBoundingClientRect();
    const heroTravel = Math.max(0, Math.min(1, (topBar.offsetHeight - heroBounds.top) / (heroBounds.height * .82)));
    hero.style.setProperty('--hero-travel', heroTravel.toFixed(3));
    const visibleFrames = motionFrames.map((frame) => [frame, frame.getBoundingClientRect()])
      .filter(([, box]) => box.height && box.bottom > 0 && box.top < height);
    const sectionPositions = motionSections.map((section) => [section, section.getBoundingClientRect()]);
    const chapterPositions = chapterHeaders.map((header) => [header, header.getBoundingClientRect()]);
    const textPositions = motionTextRows.map((row) => [row, row.getBoundingClientRect()]).filter(([, box]) => box.height);
    const navHeight = topBar.offsetHeight;
    const readingHeight = height - navHeight;
    const tickerTop = ticker.getBoundingClientRect().top;
    ticker.style.setProperty('--ticker-visibility', clampUnit((height - tickerTop) / 140).toFixed(2));
    motionTitles.forEach((title) => {
      const box = title.getBoundingClientRect();
      if (box.bottom < navHeight - 100 || box.top > height + 100) return;
      const pass = clampUnit((height - (box.top + box.height * .46)) / readingHeight);
      const edge = Math.sin(Math.PI * clampUnit((pass - .06) / .67));
      title.style.setProperty('--type-pass', pass.toFixed(3));
      title.style.setProperty('--type-echo', (edge * (.42 + Math.abs(scrollEnergy) * .42)).toFixed(3));
      title.style.setProperty('--type-kick', (scrollEnergy * 6).toFixed(2) + 'px');
    });
    chapterPositions.forEach(([header, box]) => {
      const focus = navHeight + (height - navHeight) * .42;
      const travel = Math.max(-1, Math.min(1, (box.top + box.height * .5 - focus) / ((height - navHeight) * .48)));
      header.style.setProperty('--chapter-travel', travel.toFixed(3));
      header.style.setProperty('--chapter-edge', Math.abs(travel).toFixed(3));
      header.style.setProperty('--chapter-inertia', scrollEnergy.toFixed(3));
      const entrance = clampUnit((height * .93 - box.top) / (height * .32));
      header.style.setProperty('--story-reveal', (1 - (1 - entrance) ** 3).toFixed(3));
    });
    textPositions.forEach(([row, box]) => {
      const travel = Math.max(-1, Math.min(1, (box.top + box.height * .5 - height * .57) / (height * .44)));
      row.style.setProperty('--row-travel', travel.toFixed(3));
    });
    visibleFrames.forEach(([frame, box]) => {
      const travel = Math.max(-1, Math.min(1, (box.top + box.height / 2 - height / 2) / (height * .62)));
      const drift = travel * Math.min(29, box.height * .052) - scrollEnergy * 11;
      frame.style.setProperty('--frame-depth', drift.toFixed(1) + 'px');
      frame.style.setProperty('--scroll-signal', Math.abs(scrollEnergy).toFixed(3));
      frame.style.setProperty('--signal-position', (50 + travel * 39 + scrollEnergy * 7).toFixed(1) + '%');
      const sweep = clampUnit((1 - travel) * .5);
      frame.style.setProperty('--frame-sweep', (sweep * 100).toFixed(1) + '%');
      frame.style.setProperty('--sweep-strength', (Math.sin(sweep * Math.PI) * (.22 + Math.abs(scrollEnergy) * .38)).toFixed(3));
    });
    sectionPositions.forEach(([section, box]) => {
      const progress = Math.max(0, Math.min(1, (height * .68 - box.top) / Math.max(1, box.height - height * .28)));
      section.style.setProperty('--section-travel', progress.toFixed(3));
      if (box.bottom > 0 && box.top < height) {
        const entry = clampUnit((height - box.top) / height);
        section.style.setProperty('--print-travel', entry.toFixed(3));
      }
    });
  }

  const decodeGlyphs = '7A2X0+/%測界線月位回';
  const decodeSegments = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  function decodeText(target, duringBoot = false) {
    if (root.dataset.motion !== 'full' || !motionPreference.matches || (root.dataset.boot === 'loading' && !duringBoot)) return;
    target.querySelectorAll(':scope > .decode-overlay').forEach((layer) => layer.remove());
    const overlay = document.createElement('span');
    overlay.className = 'decode-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    target.classList.remove('is-decoding');
    overlay.style.setProperty('--decode-ink', getComputedStyle(target).color);
    const label = [...target.childNodes]
      .filter((node) => !node.classList?.contains('type-echo'))
      .map((node) => node.textContent).join('');
    const glyphs = [];
    label.split(/(\s+)/).forEach((word) => {
      if (!word.trim()) return overlay.append(word);
      const run = document.createElement('span');
      run.className = 'decode-word';
      for (const { segment } of decodeSegments.segment(word)) {
        const cell = document.createElement('span');
        const packet = document.createElement('span');
        cell.className = 'decode-cell';
        cell.textContent = segment;
        packet.className = 'decode-packet';
        cell.append(packet);
        run.append(cell);
        glyphs.push({ packet, delay: glyphs.length * 23 + Math.random() * 75 });
      }
      overlay.append(run);
    });
    target.classList.add('decode-target', 'is-decoding');
    target.append(overlay);
    const start = performance.now();
    let lastFrame = -1;
    function render(now) {
      if (!overlay.isConnected) return;
      const elapsed = now - start;
      if (elapsed > Math.min(glyphs.length, 22) * 23 + 490 || root.dataset.motion !== 'full' || !motionPreference.matches) {
        overlay.remove();
        target.classList.remove('is-decoding');
        return;
      }
      const tick = Math.floor(elapsed / 76);
      if (tick !== lastFrame) {
        lastFrame = tick;
        glyphs.forEach(({ packet, delay }) => {
          const time = elapsed - Math.min(delay, 525);
          packet.dataset.phase = time < 100 ? 'block' : time < 350 ? 'scramble' : 'clear';
          if (packet.dataset.phase === 'scramble') packet.textContent = decodeGlyphs[Math.floor(Math.random() * decodeGlyphs.length)];
          else packet.textContent = '';
        });
      }
      requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
  }

  const typeObserver = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) decodeText(target);
    });
  }, { threshold: .45, rootMargin: '-12% 0px -3% 0px' });

  function observePageMotion() {
    revealEls.forEach((el) => io1.observe(el));
    staggerEls.forEach((el) => io1.observe(el));
    signalFrames.forEach((frame) => signalObserver.observe(frame));
    document.querySelectorAll(
      '.hero__name > span, .hero__role, .chapter-type > span, .section-header__index, .field-story__step h3, .case-panel h3, .module-card__top h3, .archive-item__select > span, .matrix-col h3, .footer__headline'
    ).forEach((target) => typeObserver.observe(target));
  }

  motionFrames.forEach((frame) => {
    frame.classList.add('motion-frame');
    frame.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || root.dataset.motion !== 'full' || !motionPreference.matches) return;
      const box = frame.getBoundingClientRect();
      frame.style.setProperty('--scope-x', (event.clientX - box.left) + 'px');
      frame.style.setProperty('--scope-y', (event.clientY - box.top) + 'px');
    });
  });

  /* =========================================================================
     4. IntersectionObserver — 几何揭示 & data-stagger 错位入场
     ========================================================================= */
  motionFrames.forEach((frame) => {
    const scope = document.createElement('span');
    scope.className = 'frame-scope';
    scope.setAttribute('aria-hidden', 'true');
    frame.append(scope);

  });

  const signalFrames = motionFrames.filter((frame) => frame.matches(
    '.viewport-frame__screen, .case-panel__media:first-child > .media-box:first-child, .module-card__media, .archive-preview__frame'
  ));

  function captureFrame(frame) {
    if (!frame || root.dataset.motion !== 'full' || !motionPreference.matches) return;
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

  function transferFrame(frame, outgoing, direction) {
    if (!frame || root.dataset.motion !== 'full' || !motionPreference.matches) return;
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
    if (!frame || root.dataset.motion !== 'full' || !motionPreference.matches) return;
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
    if (!canvas.isConnected || root.dataset.motion !== 'full' || !motionPreference.matches) return canvas.remove();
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
      if (!canvas.isConnected || root.dataset.motion !== 'full' || !motionPreference.matches) return canvas.remove();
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

  const signalObserver = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      signalObserver.unobserve(target);
      if (root.dataset.boot === 'opening' && target.closest('#hero')) return;
      if (!target.closest('.case-panel.anim-in, .archive-preview.is-changing')) reconstructFrame(target);
    });
  }, { threshold: .42 });

  const revealEls  = document.querySelectorAll('[data-reveal]');
  const staggerEls = document.querySelectorAll('[data-stagger]');

  function animateMetrics(grid) {
    if (root.dataset.motion !== 'full' || !motionPreference.matches) return;
    grid.querySelectorAll('.metric-card__number').forEach((value, index) => {
      const final = value.textContent;
      const spoken = document.createElement('span');
      spoken.className = 'metric-card__spoken';
      spoken.textContent = final;
      value.before(spoken);
      value.setAttribute('aria-hidden', 'true');
      const decimals = final.split('.')[1]?.length || 0;
      const start = performance.now() + index * 75;

      function count(now) {
        if (root.dataset.motion !== 'full' || !motionPreference.matches) {
          value.textContent = final;
          return;
        }
        const phase = Math.min(1, Math.max(0, (now - start) / 660));
        value.textContent = phase === 1 ? final : (Number(final) * (1 - (1 - phase) ** 3)).toFixed(decimals);
        if (phase < 1) requestAnimationFrame(count);
      }
      requestAnimationFrame(count);
    });
  }

  const io1 = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-visible');
        if (e.target.classList.contains('metrics-grid')) animateMetrics(e.target);
        io1.unobserve(e.target);
      }
    });
  }, { threshold: 0.05, rootMargin: '0px 0px -20px 0px' });


  /* =========================================================================
     5. TargetUI 准星光标 — 物理弹簧惯性 (lerp + spring)
     ========================================================================= */
  const reticle      = document.getElementById('reticleCursor');
  const reticleLabel = document.getElementById('reticleLabel');

  let tx = window.innerWidth / 2, ty = window.innerHeight / 2;
  let cx = tx, cy = ty;
  let vx = 0, vy = 0;
  const SPRING = 0.18, DAMPING = 0.78; // spring params

  window.addEventListener('mousemove', (e) => {
    tx = e.clientX; ty = e.clientY;

    // Target label
    const hit = e.target.closest('[data-target]');
    if (reticle && reticleLabel) {
      if (hit) {
        reticle.classList.add('is-focused');
        reticleLabel.textContent = hit.getAttribute('data-target') || 'TARGET';
      } else {
        reticle.classList.remove('is-focused');
      }
    }
  });

  function animReticle() {
    if (reticle && root.dataset.motion === 'full') {
      // Spring physics
      const ax = (tx - cx) * SPRING;
      const ay = (ty - cy) * SPRING;
      vx = (vx + ax) * DAMPING;
      vy = (vy + ay) * DAMPING;
      cx += vx; cy += vy;
      reticle.style.transform = `translate(${cx}px, ${cy}px)`;
    }
    requestAnimationFrame(animReticle);
  }
  animReticle();

  /* =========================================================================
     6. 《问天求索》工程拆解 Tabs
     ========================================================================= */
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
        scheduleScrollUpdate();
      }
    });
  });

  /* =========================================================================
     7. Archive 预览监视器 — 淡出淡入切换
     ========================================================================= */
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
    if (src && root.dataset.motion === 'full' && motionPreference.matches) {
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
    scheduleScrollUpdate();
    previewFrame.querySelector('.frame-reconstruction')?.remove();
    if (src) transferFrame(previewFrame, outgoing, direction);
  }

  archiveItems.forEach((item) => {
    item.querySelector('.archive-item__select').addEventListener('click', () => {
      activateArchive(item);
      if (compactArchive.matches) {
        archivePreview.scrollIntoView({ block: 'nearest', behavior: root.dataset.motion === 'full' ? 'smooth' : 'instant' });
      }
    });
  });

  /* =========================================================================
     8. Lightbox 检视弹窗 — 过渡动画
     ========================================================================= */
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
    if (root.dataset.motion === 'full' && motionPreference.matches) {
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

  /* =========================================================================
     9. GitHub 仓库数据
     ========================================================================= */
  async function syncGitHub() {
    try {
      const res = await fetch('https://api.github.com/users/BeiWuCN/repos?per_page=30');
      if (!res.ok) return;
      const repos = await res.json();
      repos.forEach((repo) => {
        const metaEl = document.querySelector(`[data-repo-meta="${repo.name}"]`);
        if (metaEl) {
          const date = repo.updated_at?.slice(0,10) ?? '2026';
          metaEl.textContent = `${repo.language || 'C#'} · ★${repo.stargazers_count} · ${date}`;
        }
        const starEl = document.querySelector(`[data-repo-stars="${repo.name}"]`);
        if (starEl) {
          starEl.textContent = `★ ${repo.stargazers_count} · ${(repo.language || 'JAVA').toUpperCase()}`;
        }
      });
    } catch { /* silent */ }
  }
  const pageMedia = [...document.querySelectorAll('img[src], video[poster], video source[src], [data-src], [data-preview-img], a[href^="assets/"]')]
    .flatMap((element) => ['src', 'poster', 'data-src', 'data-preview-img', 'href']
      .map((attr) => [element, attr, element.getAttribute(attr)]).filter(([, , path]) => path?.startsWith('assets/')));
  const mediaPaths = [...new Set([...pageMedia.map(([, , path]) => path), ...bootBackgrounds.map(([, path]) => path)])];

  async function preloadMedia(path) {
    const response = await fetch(path, { signal: AbortSignal.timeout(60000) });
    if (!response.ok) throw new Error(path + ': ' + response.status);
    const url = URL.createObjectURL(await response.blob());
    if (!path.endsWith('.mp4')) {
      const image = new Image();
      image.src = url;
      try { await image.decode(); } catch (error) {
        URL.revokeObjectURL(url);
        throw error;
      }
    }
    loadedMedia.set(path, url);
    if (path === coverPoster) {
      bootCapture.style.setProperty('--boot-poster', 'url("' + url + '")');
      bootCapture.classList.add('is-ready');
    }
  }

  function updateBootProgress() {
    const progress = Math.floor(loadedMedia.size / mediaPaths.length * 100);
    bootProgress.value = progress;
    bootCount.value = String(progress).padStart(2, '0') + '%';
    bootScreen.style.setProperty('--boot-completion', progress + '%');
  }

  async function enterPortfolio() {
    bootRetry.hidden = true;
    bootStatus.textContent = '正在加载作品素材';
    const started = performance.now();
    const pending = mediaPaths.filter((path) => !loadedMedia.has(path));
    let cursor = 0;
    await Promise.all(Array.from({ length: Math.min(5, pending.length) }, async () => {
      while (cursor < pending.length) {
        const path = pending[cursor++];
        try { await preloadMedia(path); } catch { continue; }
        updateBootProgress();
      }
    }));
    if (loadedMedia.size !== mediaPaths.length) {
      bootStatus.textContent = '部分素材加载失败';
      bootRetry.hidden = false;
      return;
    }

    pageMedia.forEach(([element, attr, path]) => {
      if (attr === 'src' || attr === 'poster') element.setAttribute(attr, resolveMedia(path));
    });
    bootBackgrounds.forEach(([property, path]) => root.style.setProperty(property, 'url("' + resolveMedia(path) + '")'));
    previewVideos.forEach((video) => {
      video.preload = 'none';
      video.load();
    });
    await Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 2000))]);
    bootStatus.textContent = '素材已就绪';
    if (root.dataset.motion === 'full' && motionPreference.matches) {
      await new Promise((resolve) => setTimeout(resolve, Math.max(150, 780 - (performance.now() - started))));
      root.dataset.boot = 'opening';
      observePageMotion();
      updatePreviews();
      await new Promise(requestAnimationFrame);
      await Promise.allSettled(bootBands.flatMap((band) => band.getAnimations().map((animation) => animation.finished)));
    } else {
      observePageMotion();
    }
    delete root.dataset.boot;
    bootScreen.remove();
    document.querySelectorAll('body > :is(header, main, footer)').forEach((part) => { part.inert = false; });
    updatePreviews();
    scheduleScrollUpdate();
    syncGitHub();
  }

  document.querySelectorAll('body > :is(header, main, footer)').forEach((part) => { part.inert = true; });
  previewVideos.forEach((video) => { video.preload = 'none'; });
  bootRetry.addEventListener('click', enterPortfolio);
  decodeText(document.getElementById('bootTitle'), true);
  enterPortfolio();
});
