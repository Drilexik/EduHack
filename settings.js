// Sdílené nastavení pro popup.js a content.js (jediný zdroj výchozích hodnot).
const EH_DEFAULTS = {
  enabled: true,
  sites: { edupage: true, akademia: true },
  features: { focus: true, clipboard: true, paste: true, pause: true },
  speed: 'medium'
};

// Rychlost vkládání ve znacích za sekundu. Uvnitř rozsahu se rychlost náhodně mění
// a každá instalace má navíc vlastní posun rozsahu (osobní profil v content.js).
const EH_SPEEDS = {
  slow: { min: 1, max: 2.5 },
  medium: { min: 2, max: 4.5 },
  fast: { min: 3.5, max: 6.5 }
};

// Které stránky rozšíření zná (musí odpovídat "matches" v manifest.json).
const EH_SITES = {
  edupage: { test: (h) => h === 'edupage.org' || h.endsWith('.edupage.org') },
  akademia: { test: (h) => h === 'akademia.ocas.sk' }
};

const ehSiteKey = (hostname) =>
  Object.keys(EH_SITES).find((k) => EH_SITES[k].test((hostname || '').toLowerCase())) || null;

// Doplní chybějící klíče výchozími hodnotami (např. po aktualizaci rozšíření).
const ehMerge = (s = {}) => ({
  enabled: s.enabled ?? EH_DEFAULTS.enabled,
  sites: { ...EH_DEFAULTS.sites, ...s.sites },
  features: { ...EH_DEFAULTS.features, ...s.features },
  speed: EH_SPEEDS[s.speed] ? s.speed : EH_DEFAULTS.speed
});
