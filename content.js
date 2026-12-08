// Běží v izolovaném světě: má přístup k chrome.storage, ale ne k JS stránky.
// Nastavení předává do bypass.js (svět MAIN) přes DOM událost.
(() => {
  'use strict';

  // about:blank iframy nemají hostname -> vezmeme ho z rodičovského dokumentu.
  const host = location.hostname ||
    (location.ancestorOrigins?.length ? new URL(location.ancestorOrigins[0]).hostname : '');
  const site = ehSiteKey(host);

  // Osobní profil psaní, vytvoří se jednou na instalaci (storage.local = jen toto zařízení).
  // Díky němu nemají dva uživatelé se stejnou rychlostí stejný rozsah ani stejné tempo změn.
  const profile = chrome.storage.local.get('profile').then(async ({ profile: p }) => {
    if (p) return p;
    p = {
      factor: 0.8 + Math.random() * 0.4,         // posun rozsahu rychlosti ±20 %
      changeMs: 1500 + Math.random() * 2500      // průměrná doba mezi změnami rychlosti
    };
    await chrome.storage.local.set({ profile: p });
    return p;
  });

  const send = async (raw) => {
    const s = ehMerge(raw);
    const p = await profile;
    const on = s.enabled && site !== null && s.sites[site];
    const cfg = {};
    for (const k of Object.keys(s.features)) cfg[k] = Boolean(on && s.features[k]);
    const speed = EH_SPEEDS[s.speed];
    cfg.minCps = speed.min * p.factor;
    cfg.maxCps = speed.max * p.factor;
    cfg.changeMs = p.changeMs;
    // detail jako string: objekty mezi světy (isolated -> MAIN) neprojdou.
    window.dispatchEvent(new CustomEvent('eduhack:config', { detail: JSON.stringify(cfg) }));
  };

  const load = () => chrome.storage.sync.get('settings', (r) => send(r.settings));

  window.addEventListener('eduhack:request', load);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes.settings) send(changes.settings.newValue);
  });
  load();
})();
