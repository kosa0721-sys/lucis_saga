const CACHE_NAME = 'lucis-saga-v32';
const V = '?v=32';
const ASSETS = ['./', './index.html', './style.css' + V, './manifest.json',
  ...['font', 'sprites', 'gfx_approved', 'gfx_n2', 'data', 'cheats', 'affix', 'ch1_maps', 'chapter1', 'cg', 'audio', 'core', 'ui', 'game', 'battle', 'main'].map(n => `./js/${n}.js${V}`),
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-192.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-48.png', './assets/ui_top.webp' + V, './assets/ui_bottom.webp' + V, './assets/ui_corners.png' + V, './assets/title_320.png' + V, './assets/opening/01_overtime_320.png' + V, './assets/opening/02_truck_accident_320.png' + V, './assets/opening/03_goddess_320.png' + V, './assets/opening/04_reincarnation_320.png' + V, './assets/scenes/chapter1_ending_320.png' + V,
  ...['house', 'guild', 'inn', 'item_shop', 'weapon_shop', 'armor_shop', 'smithy', 'elder_house'].map(n => `./assets/buildings/${n}.png${V}`),
  ...['tree', 'well', 'sign', 'chest', 'chestOpen', 'chestCave', 'chestOpenCave', 'herbspot', 'herbspotDone', 'bed', 'table', 'shelf', 'rug', 'anvil', 'boardIn', 'orevein', 'oreveinDone', 'rubble', 'spring'].map(n => `./assets/objects/${n}.png`),
  ...['2', '3', '4'].map(n => `./assets/counters/counter-${n}x1.png`)];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith('lucis-saga-') && k !== CACHE_NAME).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone(); caches.open(CACHE_NAME).then(c => c.put('./index.html', copy)); return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then(c => c.put(req, copy)); }
    return res;
  })));
});
