// Popup: přepínače jsou svázané s nastavením přes data-key="sekce.klíč".
const inputs = [...document.querySelectorAll('input[data-key]')];
document.getElementById('version').textContent = 'v' + chrome.runtime.getManifest().version;

let settings = ehMerge();

const getPath = (obj, path) => path.split('.').reduce((o, k) => o[k], obj);
const setPath = (obj, path, val) => {
  const keys = path.split('.');
  const last = keys.pop();
  keys.reduce((o, k) => o[k], obj)[last] = val;
};

const render = () => {
  for (const el of inputs) {
    const v = getPath(settings, el.dataset.key);
    el.checked = el.type === 'radio' ? v === el.value : Boolean(v);
  }
  document.body.classList.toggle('disabled', !settings.enabled);
};

for (const el of inputs) {
  el.addEventListener('change', () => {
    setPath(settings, el.dataset.key, el.type === 'radio' ? el.value : el.checked);
    chrome.storage.sync.set({ settings });
    render();
  });
}

// Rozbalení podnastavení u Paste
const expand = document.getElementById('pasteExpand');
expand.addEventListener('click', () => {
  const open = expand.getAttribute('aria-expanded') !== 'true';
  expand.setAttribute('aria-expanded', open);
  document.getElementById('pasteSub').hidden = !open;
});

// Kontrola nové verze: porovná verzi s manifest.json ve výchozí větvi na GitHubu.
const REMOTE_MANIFEST = 'https://raw.githubusercontent.com/Drilexik/EduHack/drilex/manifest.json';
const isNewer = (remote, local) => {
  const r = remote.split('.').map(Number);
  const l = local.split('.').map(Number);
  for (let i = 0; i < Math.max(r.length, l.length); i++) {
    if ((r[i] || 0) !== (l[i] || 0)) return (r[i] || 0) > (l[i] || 0);
  }
  return false;
};
fetch(REMOTE_MANIFEST, { cache: 'no-store' })
  .then((r) => (r.ok ? r.json() : null))
  .then((m) => {
    if (m?.version && isNewer(m.version, chrome.runtime.getManifest().version)) {
      document.getElementById('update').hidden = false;
    }
  })
  .catch(() => {}); // offline / GitHub nedostupný -> nic nezobrazovat

chrome.storage.sync.get('settings').then(({ settings: stored }) => {
  settings = ehMerge(stored);
  render();
});
