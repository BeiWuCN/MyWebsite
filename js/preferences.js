const root = document.documentElement;
const motionPreference = matchMedia('(prefers-reduced-motion: no-preference)');

export function motionEnabled() {
  return root.dataset.motion === 'full' && motionPreference.matches;
}

export function initPreferences(onMotionChange) {
  const themeBtn  = document.getElementById('themeToggle');
  const motionBtn = document.getElementById('motionToggle');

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
  }

  applyTheme(localStorage.getItem('bw_theme') || 'space');
  applyMotion(localStorage.getItem('bw_motion') || (motionPreference.matches ? 'full' : 'reduced'));

  themeBtn?.addEventListener('click', () => {
    const nextTheme = root.dataset.theme === 'space' ? 'paper' : 'space';
    if (motionEnabled() && document.startViewTransition) {
      document.startViewTransition(() => applyTheme(nextTheme));
    } else {
      applyTheme(nextTheme);
    }
  });
  motionBtn?.addEventListener('click', () => {
    applyMotion(root.dataset.motion === 'full' ? 'reduced' : 'full');
    onMotionChange();
  });
  motionPreference.addEventListener('change', onMotionChange);
}
