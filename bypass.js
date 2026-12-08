(() => {
  'use strict';

  const forceGet = (obj, prop, value) => {
    try { Object.defineProperty(obj, prop, { get: () => value, configurable: true }); }
    catch (_) { }
  };
  forceGet(document, 'visibilityState', 'visible');
  forceGet(document, 'hidden', false);
  forceGet(document, 'webkitVisibilityState', 'visible');
  forceGet(document, 'webkitHidden', false);
  document.hasFocus = () => true;

  const stop = (e) => e.stopImmediatePropagation();

  window.addEventListener('blur', stop, true);
  window.addEventListener('focus', stop, true);
  document.addEventListener('blur', stop, true);
  document.addEventListener('focus', stop, true);

  for (const type of ['visibilitychange', 'webkitvisibilitychange',
                      'pagehide', 'freeze', 'resume', 'mouseleave']) {
    document.addEventListener(type, stop, true);
    window.addEventListener(type, stop, true);
  }
  for (const type of ['copy', 'cut', 'contextmenu']) {
    document.addEventListener(type, stop, true);
    window.addEventListener(type, stop, true);
  }

  let isPaused = false;
  let resumeResolver = null;

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      isPaused = true;
    } else if (e.key === ' ' && isPaused) {
      isPaused = false;
      if (resumeResolver) {
        resumeResolver();
        resumeResolver = null;
      }
      e.preventDefault();
    }
  }, true);

  const MIN_CPS = 1;
  const MAX_CPS = 4.5;
  const SPEED_CHANGE_INTERVAL_MS = 2000;

  const randomDelayFromCps = (cps) => Math.round(1000 / cps);
  const pickSpeed = () => MIN_CPS + Math.random() * (MAX_CPS - MIN_CPS);

  document.addEventListener('paste', async (e) => {
    e.stopImmediatePropagation();
    e.preventDefault();

    const text = e.clipboardData.getData('text');
    if (!text) return;

    const target = document.activeElement;
    if (!target) return;

    let currentCps = pickSpeed();
    let lastSpeedChange = performance.now();

    for (let i = 0; i < text.length; i++) {
      while (isPaused) {
        await new Promise(r => { resumeResolver = r; });
        lastSpeedChange = performance.now();
      }

      const now = performance.now();
      if (now - lastSpeedChange >= SPEED_CHANGE_INTERVAL_MS) {
        currentCps = pickSpeed();
        lastSpeedChange = now;
      }

      const char = text[i];

      if (typeof target.value === 'string') {
        const start = target.selectionStart;
        const end = target.selectionEnd;
        target.value = target.value.substring(0, start) + char + target.value.substring(end);
        target.selectionStart = target.selectionEnd = start + 1;
        target.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (target.isContentEditable) {
        document.execCommand('insertText', false, char);
      }

      if (/[\s\n\r\t]/.test(char)) {
        currentCps = pickSpeed();
        lastSpeedChange = performance.now();
      }

      if (i < text.length - 1) {
        const jitteredCps = Math.min(
          MAX_CPS,
          Math.max(MIN_CPS, currentCps * (0.85 + Math.random() * 0.3))
        );
        await new Promise(r => setTimeout(r, randomDelayFromCps(jitteredCps)));
      }
    }
  }, true);

  for (const p of ['onvisibilitychange', 'onwebkitvisibilitychange',
                   'onblur', 'onpagehide', 'onfreeze']) {
    try { Object.defineProperty(document, p, { get: () => null, set: () => {}, configurable: true }); } catch (_) {}
    try { Object.defineProperty(window, p, { get: () => null, set: () => {}, configurable: true }); } catch (_) {}
  }
})();
