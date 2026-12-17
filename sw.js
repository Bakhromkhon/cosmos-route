// Release-pinned shell. Updating the server never mutates an installed generation.
const RELEASE_ID = '75';
const CACHE_VERSION = `cosmos-route-v${RELEASE_ID}`;
const SHELL_CACHE = `${CACHE_VERSION}-shell`;
const IMAGE_CACHE = `${CACHE_VERSION}-images`;
const MEDIA_CACHE = `${CACHE_VERSION}-media`;
const SHELL_ASSETS = [
  './', './index.html', './manifest.webmanifest.json',
  './css/app.css?v=75', './js/routes.js?v=75', './js/main.js?v=75',
  './data/route.js?v=75', './data/route.json',
  './icons/icon.svg', './icons/icon-maskable.svg', './icons/icon-192.png',
  './icons/icon-512.png', './icons/apple-touch-icon.png',
  './assets/fonts/manrope-normal-cyrillic.woff2',
  './assets/fonts/manrope-normal-latin.woff2',
  './assets/fonts/inter-normal-cyrillic.woff2',
  './assets/fonts/inter-normal-latin.woff2',
  './assets/brand/cosmos-color.svg', './assets/brand/cosmos-inverse.svg',
  './assets/brand/cosmos-white.svg', './assets/images/step-1-fasad-v2-1000.webp'
];
const absolute = path => new URL(path, self.registration.scope).href;
const shellURLs = new Set(SHELL_ASSETS.map(absolute));
const appURLs = new Set(['./','./index.html'].map(absolute));

async function installShell() {
  const cache = await caches.open(SHELL_CACHE);
  await cache.addAll(SHELL_ASSETS.map(url => new Request(absolute(url), { cache: 'reload' })));
  const catalog = await (await cache.match(absolute('./data/route.json'))).json();
  if (catalog.releaseId !== RELEASE_ID) {
    // Install fails; the previous active worker and its shell remain intact.
    await caches.delete(SHELL_CACHE);
    throw new Error('Shell/catalog release mismatch');
  }
}
async function routeAssets() {
  const shell = await caches.open(SHELL_CACHE);
  const catalog = await (await shell.match(absolute('./data/route.json'))).json();
  const entries = Object.values(catalog.stepLibrary);
  for (const route of catalog.routes) {
    for (const entry of route.steps) if (typeof entry === 'object') entries.push(entry.overrides);
  }
  const assets = Object.values(catalog.screenAudio || {});
  for (const step of entries) {
    if (step.image) {
      const base = step.image.replace(/\.jpg$/i, '');
      assets.push(step.image, `${base}-1000.webp`, `${base}-1400.webp`);
    }
    if (step.detailImage) assets.push(step.detailImage);
    // Only owner-provided recordings; no speech synthesis.
    if (step.audio) assets.push(step.audio);
  }
  return [...new Set(assets)];
}
async function notifyStatus(ready, total, failed) {
  const clients = await self.clients.matchAll({ includeUncontrolled: true });
  clients.forEach(client => client.postMessage({
    type: 'OFFLINE_STATUS', ready, total, failed, releaseId: RELEASE_ID,
    audioStatus: 'stanislav-ready'
  }));
}
function generation(key) {
  const match = /^(?:green-route|cosmos-route)-v(\d+)-(?:shell|images|media)$/.exec(key);
  return match ? Number(match[1]) : null;
}
async function removeOldCaches() {
  // An old, already-open tab can still need its own immutable audio URLs offline.
  if ((await self.clients.matchAll({ includeUncontrolled: true })).length > 1) return;
  const keys = await caches.keys();
  // NEVER remove a future/waiting generation or an unrelated application's cache.
  await Promise.all(keys.filter(key => {
    const number = generation(key);
    return number !== null && number < Number(RELEASE_ID);
  }).map(key => caches.delete(key)));
}
async function warmUp(assets) {
  const cache = await caches.open(SHELL_CACHE);
  const pending = [...assets];
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (pending.length) {
      const url = absolute(pending.shift());
      try {
        if (await cache.match(url)) continue;
        const response = await fetch(url, { cache: 'reload' });
        if (response.ok && response.status === 200) await cache.put(url, response);
      } catch (_) { /* Missing resources will be retried on request/online. */ }
    }
  }));
  const required = [...SHELL_ASSETS, ...assets];
  const missing = (await Promise.all(required.map(asset => cache.match(absolute(asset))))).filter(item => !item).length;
  if (!missing) await removeOldCaches();
  await notifyStatus(!missing, required.length, missing);
}
let warmUpPromise = null;
function startWarmUp() {
  if (!warmUpPromise) {
    warmUpPromise = routeAssets().then(warmUp)
      .catch(() => notifyStatus(false, 0, 1))
      .finally(() => { warmUpPromise = null; });
  }
  return warmUpPromise;
}
self.addEventListener('install', event => event.waitUntil(installShell()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
  // An old single surviving tab must not warm/clean the new generation.
  if (event.data?.type === 'WARM_UP' && event.data.releaseId === RELEASE_ID) {
    event.waitUntil(startWarmUp());
  }
});
async function currentMatch(request) {
  for (const name of [SHELL_CACHE, IMAGE_CACHE, MEDIA_CACHE]) {
    const result = await (await caches.open(name)).match(request, { ignoreVary: true });
    if (result) return result;
  }
  return null;
}
async function olderMediaMatch(request) {
  const keys = (await caches.keys()).filter(key => {
    const number = generation(key);
    return number !== null && number < Number(RELEASE_ID);
  }).sort((a,b) => generation(b)-generation(a));
  for (const name of keys) {
    const result = await (await caches.open(name)).match(request, { ignoreVary: true });
    if (result) return result;
  }
  return null;
}
function offline() {
  return new Response('Ресурс не сохранён. Подключитесь к сети и повторите загрузку.', { status: 503 });
}
async function pinnedShell(request) {
  const shell = await caches.open(SHELL_CACHE);
  const key = appURLs.has(request.url.split('#')[0]) ? absolute('./index.html') : request.url;
  const cached = await shell.match(key);
  if (!cached) return offline();
  // Static hosting redirects /index.html to /. A cached redirected Response
  // cannot always satisfy an offline navigation (Chromium ERR_FAILED).
  // Return the same decoded HTML bytes as a non-redirected synthetic response.
  if (appURLs.has(key)) {
    const headers = new Headers(cached.headers);
    headers.delete('Content-Encoding');
    headers.delete('Content-Length');
    headers.delete('Transfer-Encoding');
    return new Response(await cached.arrayBuffer(), { status: 200, headers });
  }
  return cached;
}
async function media(request, cacheName) {
  const current = await currentMatch(request);
  if (current) return current;
  try {
    const response = await fetch(request);
    if (response.ok && response.status === 200) {
      await (await caches.open(cacheName)).put(request, response.clone());
    }
    return response;
  } catch (_) {
    // Previous media is a fallback only; shell never falls back across releases.
    return (await olderMediaMatch(request)) || offline();
  }
}
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const url = new URL(request.url);
  const appNavigation = request.mode === 'navigate' &&
    [absolute('./'), absolute('./index.html')].includes(url.origin + url.pathname);
  if (appNavigation) {
    const shellRequest = new Request(absolute('./index.html'));
    event.respondWith(pinnedShell(shellRequest));
  } else if (shellURLs.has(request.url)) {
    event.respondWith(pinnedShell(request));
  } else if (request.destination === 'audio' || url.pathname.includes('/assets/audio/')) {
    event.respondWith(serveAudio(request));
  } else if (request.destination === 'image' || request.destination === 'font') {
    event.respondWith(media(request, request.destination === 'image' ? IMAGE_CACHE : SHELL_CACHE));
  }
  // Reports/documents and unknown requests use the network without mutating shell.
});
async function serveAudio(request) {
  let full = await currentMatch(request.url);
  if (!full) {
    try {
      const result = await fetch(new Request(request.url));
      if (!result.ok || result.status !== 200) return result;
      await (await caches.open(MEDIA_CACHE)).put(request.url, result.clone());
      full = result;
    } catch (_) { full = await olderMediaMatch(request.url); }
  }
  if (!full) return offline();
  const range = request.headers.get('Range');
  if (!range) return full;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!match || (!match[1] && !match[2])) return full;
  const bytes = await full.arrayBuffer();
  const size = bytes.byteLength;
  const start = match[1] ? Number(match[1]) : Math.max(0, size-Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size-1) : size-1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }
  return new Response(bytes.slice(start,end+1), { status: 206, headers: {
    'Content-Type': 'audio/mpeg', 'Content-Length': String(end-start+1),
    'Content-Range': `bytes ${start}-${end}/${size}`, 'Accept-Ranges': 'bytes'
  } });
}
