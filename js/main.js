/**
 * 北伍作品集 — 交互脚本 v2
 * 物理惯性准星、流体滚动动效、stagger 入场、Archive 渐变切换、Lightbox、GitHub 同步
 */
document.addEventListener('DOMContentLoaded', () => {
  const root = document.documentElement;

  /* =========================================================================
     1. 主题 & 动效档位（本地存储记忆）
     ========================================================================= */
  const themeBtn  = document.getElementById('themeToggle');
  const motionBtn = document.getElementById('motionToggle');

  const previewVideos = document.querySelectorAll('main video');
  const visibleVideos = new Set();

  function updatePreviews() {
    previewVideos.forEach((video) => {
      if (root.dataset.motion === 'full' && visibleVideos.has(video)) {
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
    if (root.dataset.motion !== 'full' || !motionPreference.matches) {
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
      if (!target.closest('.case-panel.anim-in, .archive-preview.is-changing')) reconstructFrame(target);
    });
  }, { threshold: .42 });
  signalFrames.forEach((frame) => signalObserver.observe(frame));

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

  revealEls.forEach((el) => io1.observe(el));
  staggerEls.forEach((el) => io1.observe(el));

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
    const src = item.dataset.previewImg;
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
      openLightbox(el.dataset.lightbox, el.dataset.src, el.dataset.caption, el);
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
  syncGitHub();
});
