// Běží ve světě stránky (MAIN). Nastavení dostává z content.js přes událost 'eduhack:config'.
// Všechny zásahy jsou vratné: každý se při každém volání ptá na aktuální `cfg`,
// takže vypnutí v popupu platí okamžitě bez obnovení stránky.
(() => {
  'use strict';

  // Než dorazí nastavení, je vše zapnuto, aby stránka nic nezachytila už při načítání.
  // minCps/maxCps/changeMs přepíše content.js podle zvolené rychlosti a osobního profilu.
  const cfg = { focus: true, clipboard: true, paste: true, pause: true, minCps: 2, maxCps: 4.5, changeMs: 2500 };

  // ---------- Focus / visibility (Alt+Tab, přepnutí tabu) ----------
  const spoof = (prop, fake) => {
    const real = Object.getOwnPropertyDescriptor(Document.prototype, prop);
    if (!real?.get) return;
    try {
      Object.defineProperty(document, prop, {
        get() { return cfg.focus ? fake : real.get.call(this); },
        configurable: true
      });
    } catch (_) {}
  };
  spoof('visibilityState', 'visible');
  spoof('hidden', false);
  spoof('webkitVisibilityState', 'visible');
  spoof('webkitHidden', false);

  const realHasFocus = Document.prototype.hasFocus;
  document.hasFocus = function () { return cfg.focus || realHasFocus.call(this); };

  const blockIf = (key) => (e) => { if (cfg[key]) e.stopImmediatePropagation(); };

  for (const type of ['blur', 'focus', 'visibilitychange', 'webkitvisibilitychange',
                      'pagehide', 'freeze', 'resume', 'mouseleave']) {
    window.addEventListener(type, blockIf('focus'), true);
    document.addEventListener(type, blockIf('focus'), true);
  }

  // onblur = fn apod.: handler uložíme, ale zavoláme ho jen když je ochrana vypnutá.
  for (const target of [window, document]) {
    for (const p of ['onvisibilitychange', 'onwebkitvisibilitychange', 'onblur', 'onpagehide', 'onfreeze']) {
      let real;
      for (let o = target; o && !real; o = Object.getPrototypeOf(o)) real = Object.getOwnPropertyDescriptor(o, p);
      if (!real?.set) continue;
      let handler = null;
      try {
        Object.defineProperty(target, p, {
          get: () => handler,
          set(fn) {
            handler = fn;
            real.set.call(target, typeof fn === 'function'
              ? function (e) { if (!cfg.focus) return fn.call(this, e); }
              : fn);
          },
          configurable: true
        });
      } catch (_) {}
    }
  }

  // ---------- Copy / cut / pravé tlačítko ----------
  for (const type of ['copy', 'cut', 'contextmenu']) {
    window.addEventListener(type, blockIf('clipboard'), true);
    document.addEventListener(type, blockIf('clipboard'), true);
  }

  // ---------- Pauza psaní (Esc = pauza, Mezerník = pokračovat) ----------
  let typing = 0;
  let isPaused = false;
  let resumeResolver = null;

  const resume = () => {
    isPaused = false;
    if (resumeResolver) resumeResolver();
    resumeResolver = null;
  };

  window.addEventListener('keydown', (e) => {
    if (!cfg.pause || !typing) return; // mimo vkládání se klávesy nechávají být
    if (e.key === 'Escape') {
      isPaused = true;
    } else if (e.key === ' ' && isPaused) {
      resume();
      e.preventDefault();
    }
  }, true);

  // ---------- Human paste (vkládání po znacích náhodnou rychlostí v rozsahu) ----------
  const pickSpeed = () => cfg.minCps + Math.random() * (cfg.maxCps - cfg.minCps);
  // Interval do další změny rychlosti: 50–150 % osobního průměru, pokaždé jiný.
  const pickInterval = () => cfg.changeMs * (0.5 + Math.random());
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const insert = (target, str) => {
    if (typeof target.value === 'string') {
      const start = target.selectionStart;
      const end = target.selectionEnd;
      target.value = target.value.substring(0, start) + str + target.value.substring(end);
      target.selectionStart = target.selectionEnd = start + str.length;
      target.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (target.isContentEditable) {
      document.execCommand('insertText', false, str);
    }
  };

  document.addEventListener('paste', async (e) => {
    if (!cfg.paste) return; // vypnuto -> běžné vložení

    e.stopImmediatePropagation();
    e.preventDefault();

    const text = e.clipboardData?.getData('text');
    const target = document.activeElement;
    if (!text || !target) return;

    typing++;
    try {
      let currentCps = pickSpeed();
      let lastSpeedChange = performance.now();
      let interval = pickInterval();

      for (let i = 0; i < text.length; i++) {
        if (!cfg.paste) { // vypnuto během psaní -> zbytek vložit najednou
          insert(target, text.slice(i));
          break;
        }

        while (isPaused && cfg.pause) {
          await new Promise((r) => { resumeResolver = r; });
          lastSpeedChange = performance.now();
        }

        const now = performance.now();
        if (now - lastSpeedChange >= interval) {
          currentCps = pickSpeed();
          lastSpeedChange = now;
          interval = pickInterval();
        }

        const char = text[i];
        insert(target, char);

        if (/\s/.test(char)) {
          currentCps = pickSpeed();
          lastSpeedChange = performance.now();
        }

        if (i < text.length - 1) {
          const jittered = Math.min(cfg.maxCps, Math.max(cfg.minCps, currentCps * (0.85 + Math.random() * 0.3)));
          await sleep(Math.round(1000 / jittered));
        }
      }
    } finally {
      typing--;
      if (!typing) resume();
    }
  }, true);

  // ---------- Nastavení z popupu ----------
  window.addEventListener('eduhack:config', (e) => {
    try { Object.assign(cfg, JSON.parse(e.detail)); } catch (_) { return; }
    if (!cfg.pause) resume();
  });
  window.dispatchEvent(new Event('eduhack:request'));
})();
