const CACHE_VERSION = 'ramsa-pwa-v1';
const SHELL_CACHE = `${CACHE_VERSION}-shell`;
const ASSET_CACHE = `${CACHE_VERSION}-assets`;
const FONT_CACHE = `${CACHE_VERSION}-fonts`;
const AUDIO_CACHE = `${CACHE_VERSION}-audio`;

const CORE_SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico',
  '/assets/ramsa_logo.png',
  '/assets/ramsa_logo_square.png',
  '/assets/ramsa_scan.png',
  '/assets/pwa-192x192.png',
  '/assets/pwa-512x512.png',
];

const LOCAL_HERITAGE_IMAGES = [
  '/src/assets/images/hero_emirati_niqab_weaver_1796118886134.jpg',
  '/src/assets/images/craft_al_sadu_1796079464656.jpg',
  '/src/assets/images/craft_khoos_basket_1796079464991.jpg',
  '/src/assets/images/craft_liwa_dates_dallah_1796079465927.jpg',
  '/src/assets/images/craft_date_pots_kharas_1796080185566.jpg',
  '/src/assets/images/craft_tallie_embroidery_1796080186727.jpg',
  '/src/assets/images/craft_bukhoor_mabkhara_1796080186535.jpg',
  '/src/assets/images/craft_al_burqa_1796136613851.jpg',
  '/src/assets/images/craft_al_qirba_1796136614404.jpg',
  '/src/assets/images/craft_falconry_gear_1796136615650.jpg',
  '/src/assets/images/craft_mukhallat_oud_1796136616478.jpg',
  '/src/assets/images/craft_al_mandoos_1796136617035.jpg',
  '/src/assets/images/dest_fort_empty_1796657380113.jpg',
  '/src/assets/images/dest_souq_crafts_empty_1796657382072.jpg',
  '/src/assets/images/dest_liwa_empty_1796657380609.jpg',
  '/src/assets/images/dest_moreeb_empty_1796657382916.jpg',
  '/src/assets/images/dest_mugheirah_boardwalk_1796657382369.jpg',
  '/src/assets/images/dest_sir_bani_empty_1796657381156.jpg',
  '/src/assets/images/dest_dalma_island_1796656741681.jpg',
];

const CORE_AUDIO_URLS = ['/audio/default.mp3', '/audio/oasis_breeze.mp3'];

const GOOGLE_FONTS_STYLESHEET =
  'https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700&family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500;1,600;1,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Readex+Pro:wght@300;400;500;600;700&display=swap';

function isHtmlLike(response) {
  const ct = (response.headers.get('content-type') || '').toLowerCase();
  return ct.includes('text/html');
}

async function safeCacheAdd(cache, url) {
  try {
    const req = new Request(url, { cache: 'reload' });
    const res = await fetch(req);
    if (res && res.ok) {
      await cache.put(url, res);
      return res;
    }
  } catch {
    // Individual asset failures should not abort offline install
  }
  return null;
}

function extractEntryUrlsFromHtml(htmlText, origin) {
  const urls = new Set();
  const attrRegex = /(?:src|href)=["']([^"']+)["']/gi;
  let match;
  while ((match = attrRegex.exec(htmlText)) !== null) {
    const raw = match[1];
    if (!raw || raw.startsWith('data:') || raw.startsWith('http')) continue;
    if (
      raw.includes('/assets/') ||
      raw.endsWith('.js') ||
      raw.endsWith('.css') ||
      raw.endsWith('.tsx') ||
      raw.endsWith('.ts')
    ) {
      try {
        const resolved = new URL(raw, origin);
        if (resolved.origin === origin) {
          urls.add(resolved.pathname + resolved.search);
        }
      } catch {
        // Ignore malformed path
      }
    }
  }
  return Array.from(urls);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const shellCache = await caches.open(SHELL_CACHE);
      const assetCache = await caches.open(ASSET_CACHE);
      const fontCache = await caches.open(FONT_CACHE);
      const audioCache = await caches.open(AUDIO_CACHE);

      await Promise.allSettled(CORE_SHELL_URLS.map((url) => safeCacheAdd(shellCache, url)));

      // Discover bundled Vite JS/CSS links from the index document and precache them
      try {
        const indexRes = await shellCache.match('/');
        if (indexRes) {
          const html = await indexRes.clone().text();
          const entryAssets = extractEntryUrlsFromHtml(html, self.location.origin);
          await Promise.allSettled(entryAssets.map((url) => safeCacheAdd(assetCache, url)));
        }
      } catch {
        // Non-blocking
      }

      await Promise.allSettled(LOCAL_HERITAGE_IMAGES.map((url) => safeCacheAdd(assetCache, url)));
      await Promise.allSettled(CORE_AUDIO_URLS.map((url) => safeCacheAdd(audioCache, url)));

      // Cache Google Fonts CSS & font faces referenced inside
      try {
        const cssRes = await fetch(GOOGLE_FONTS_STYLESHEET);
        if (cssRes.ok) {
          await fontCache.put(GOOGLE_FONTS_STYLESHEET, cssRes.clone());
          const cssText = await cssRes.text();
          const fontUrls = Array.from(
            new Set(
              Array.from(cssText.matchAll(/url\((https:\/\/fonts\.gstatic\.com[^)]+)\)/g)).map(
                (m) => m[1]
              )
            )
          );
          await Promise.allSettled(
            fontUrls.map(async (fontUrl) => {
              try {
                const res = await fetch(fontUrl, { mode: 'cors' });
                if (res && res.ok) {
                  await fontCache.put(fontUrl, res);
                }
              } catch {
                // Ignore individual font failure
              }
            })
          );
        }
      } catch {
        // Non-blocking
      }

      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  const keepCaches = new Set([SHELL_CACHE, ASSET_CACHE, FONT_CACHE, AUDIO_CACHE]);
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.map((key) => {
          if (!keepCaches.has(key)) {
            return caches.delete(key);
          }
          return Promise.resolve(false);
        })
      );
      await self.clients.claim();
    })()
  );
});

async function handleNavigateRequest(request) {
  const shellCache = await caches.open(SHELL_CACHE);
  try {
    const networkResponse = await fetch(request);
    if (networkResponse && networkResponse.ok && isHtmlLike(networkResponse)) {
      await shellCache.put('/', networkResponse.clone());
    }
    return networkResponse;
  } catch {
    const cachedRoot =
      (await shellCache.match(request, { ignoreSearch: true })) ||
      (await shellCache.match('/')) ||
      (await shellCache.match('/index.html'));
    if (cachedRoot) {
      return cachedRoot;
    }
    return new Response('Offline', {
      status: 503,
      statusText: 'Offline',
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

async function handleFontRequest(request) {
  const fontCache = await caches.open(FONT_CACHE);
  const cached = await fontCache.match(request);
  const networkPromise = fetch(request)
    .then((response) => {
      if (response && (response.ok || response.type === 'opaque')) {
        void fontCache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    return cached;
  }
  const networkResponse = await networkPromise;
  return (
    networkResponse ||
    new Response('', { status: 504, statusText: 'Font unavailable offline' })
  );
}

async function handleAudioRequest(request, url) {
  const audioCache = await caches.open(AUDIO_CACHE);
  const canonicalKey = url.pathname;
  const rangeHeader = request.headers.get('range');

  let fullResponse = await audioCache.match(canonicalKey);
  if (!fullResponse) {
    try {
      const networkResponse = await fetch(canonicalKey);
      if (networkResponse && networkResponse.status === 200) {
        await audioCache.put(canonicalKey, networkResponse.clone());
        fullResponse = networkResponse;
      } else if (networkResponse) {
        return networkResponse;
      }
    } catch {
      return new Response('', { status: 504, statusText: 'Audio unavailable offline' });
    }
  }

  if (!fullResponse) {
    return new Response('', { status: 404, statusText: 'Audio not found' });
  }

  if (!rangeHeader) {
    return fullResponse;
  }

  try {
    const buffer = await fullResponse.arrayBuffer();
    const total = buffer.byteLength;
    const match = /bytes=(\d+)-(\d*)/i.exec(rangeHeader);
    if (!match) {
      return new Response(buffer, {
        status: 200,
        headers: fullResponse.headers,
      });
    }
    const start = Math.min(Number(match[1]) || 0, Math.max(0, total - 1));
    const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
    const sliced = buffer.slice(start, end + 1);
    return new Response(sliced, {
      status: 206,
      statusText: 'Partial Content',
      headers: {
        'Content-Type': fullResponse.headers.get('Content-Type') || 'audio/mpeg',
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Content-Length': String(sliced.byteLength),
        'Accept-Ranges': 'bytes',
      },
    });
  } catch {
    return fullResponse;
  }
}

async function handleAssetNetworkFirst(request) {
  const assetCache = await caches.open(ASSET_CACHE);
  try {
    const networkResponse = await fetch(request);
    if (networkResponse && networkResponse.ok && !isHtmlLike(networkResponse)) {
      await assetCache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch {
    const cached =
      (await assetCache.match(request)) ||
      (await assetCache.match(request, { ignoreSearch: true }));
    if (cached) return cached;
    return new Response('', { status: 504, statusText: 'Asset unavailable offline' });
  }
}

async function handleAssetCacheFirst(request) {
  const assetCache = await caches.open(ASSET_CACHE);
  const cached =
    (await assetCache.match(request)) ||
    (await assetCache.match(request, { ignoreSearch: true }));
  if (cached) {
    return cached;
  }
  try {
    const networkResponse = await fetch(request);
    if (networkResponse && networkResponse.ok && !isHtmlLike(networkResponse)) {
      await assetCache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch {
    return new Response('', { status: 504, statusText: 'Asset unavailable offline' });
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') {
    return;
  }

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return;
  }

  // Google Fonts: cache CSS & binaries for offline Playfair Display & Readex Pro
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(handleFontRequest(request));
    return;
  }

  // Never intercept cross-origin APIs (Firestore, Firebase Auth, Apps Script, WhatsApp, etc.)
  if (url.origin !== self.location.origin) {
    return;
  }

  // Never intercept live server API routes
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // HTML Document / SPA navigation
  if (request.mode === 'navigate') {
    event.respondWith(handleNavigateRequest(request));
    return;
  }

  // Audio files with Range support
  if (url.pathname.startsWith('/audio/')) {
    event.respondWith(handleAudioRequest(request, url));
    return;
  }

  // Manifest and static brand/craft/bundled assets
  if (
    url.pathname === '/manifest.json' ||
    url.pathname === '/favicon.ico' ||
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/src/assets/')
  ) {
    event.respondWith(handleAssetCacheFirst(request));
    return;
  }

  // Dev module scripts/styles or any other same-origin static files
  if (
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/') ||
    /\.(?:js|mjs|css|png|jpe?g|webp|svg|woff2?|ttf|json)$/i.test(url.pathname)
  ) {
    event.respondWith(handleAssetNetworkFirst(request));
  }
});
