/**
 * Service Worker: رَوْحٌ وَرَيْحَانٌ (Batch 4A-R4)
 * - عزل ذري للكاش مع التحقق الصارم بـ SHA-256 من سلامة المصحف الشريف وفهرس السور
 * - حماية الكاشات الموجودة مسبقاً واختيار أسماء بديلة (-rN) عند التعارض
 * - سجل التزام مختوم (VERIFIED_CACHE_SEAL) يمنع فقدان الاسم المختار بعد إعادة تشغيل العامل
 * - ذاكرة موثوقة متزامنة (Single-Flight In-Memory Cache) تمنع تكرار فحص SHA-256 وتحمي من التلاعب اللاحق
 */

// رفع الإصدار عند كل تغيير يمس الفتح أو القشرة حتى يصل
// التحديث إلى الهواتف ولا تبقى على بناء قديم (2026-12-16:
// إصلاح شاشة البداية في المسارات الفرعية)
const SW_VERSION = '52';
const CACHE_PREFIX = 'ruh-wa-rihan-v';
const FIRST_INSTALL_MARKER = '/__sw_meta__/first-install';
const VERIFIED_CACHE_SEAL = '/__sw_meta__/precache-verified';
const ADHAN_AUDIO_CACHE = 'rooh-adhan-audio-v1';
const OFFLINE_PACK_CACHE = 'rooh-offline-packs-v1';
// حزم تنزيل اختيارية (الخطوة 21): تُخدَّم من الكاش أولاً لتعمل دون إنترنت
const OFFLINE_PACK_PATHS = new Set(['/data/tafsir-by-page.json']);
// بصمة ملف الميسر المستخرج من قاعدة مركز تفسير المرخّصة CC BY 4.0؛
// أي نسخة منزّلة ببصمة غيرها هي الملف السابق غير الموثق ولا تُخدَّم
const MUYASSAR_PACK_SHA256 =
  '02f2691e82d316c0f5725e6d28663d36a2c440f339fa4e67c3fbe29691cedf89';
const ADHAN_SCHEDULE_CACHE = 'rooh-adhan-schedule-v1';
const GOOGLE_FONTS_CACHE = 'rooh-google-fonts-v1';
const CONNECTIVITY_MODE_KEY = '/__sw_meta__/connectivity-mode.json';
// خطوط Google نفسها المحملة في index.html: تُخزّن مسبقاً بجهد أفضل
// (فشلها لا يفشل التثبيت) فلا تختفي خطوط الواجهة دون إنترنت
const GOOGLE_FONTS_CSS_URL =
  'https://fonts.googleapis.com/css2?family=Amiri+Quran&family=Amiri:ital,wght@0,400;0,700;1,400;1,700&family=Cairo:wght@400;500;600;700;800;900&family=Scheherazade+New:wght@400;600;700&display=swap';
// مهلة الشبكة أولاً: بعدها يُخدَّم المخزن المحلي فلا يبدو التطبيق
// معلقاً على شبكة متعثرة رغم وجود نسخة محلية
const NETWORK_FIRST_TIMEOUT_MS = 4000;
const ADHAN_SCHEDULE_KEY = '/__sw_meta__/adhan-schedule.json';
const ADHAN_FIRED_KEY = '/__sw_meta__/adhan-fired.json';

const LEGACY_OWNED_CACHES = new Set([
  'ruh-wa-rihan-v9-green-frame'
]);

const OWNED_VERSIONED_CACHE_REGEX =
  /^ruh-wa-rihan-v\d+(?:\.\d+)*-[0-9a-f]{8}(?:[0-9a-f]{8})?(?:-r[1-9]\d*)?$/;

function isOwnedByAppServiceWorker(cacheName) {
  if (typeof cacheName !== 'string') return false;
  return (
    LEGACY_OWNED_CACHES.has(cacheName) ||
    OWNED_VERSIONED_CACHE_REGEX.test(cacheName)
  );
}

// القائمة الثابتة احتياطاً عند غياب قائمة البناء؛ القائمة الفعلية
// عند التثبيت هي اتحاد هذه مع /precache-manifest.json المولدة من
// البناء (تشمل JS وCSS المبصمة بأسمائها الفعلية)
const STATIC_PRECACHE = [
  '/',
  '/index.html',
  '/dedication/',
  '/dedication/index.html',
  '/listen/',
  '/listen/index.html',
  '/manifest.webmanifest',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png',
  '/brand/logo-256.png',
  '/assets/emblems/ruh-emblems-sprite.svg',
  '/data/surahs.json',
  '/data/quran.json',
  '/fonts/UthmanicHafs_V22.ttf'
];

const TRUSTED_ASSET_SHA256 = {
  '/data/quran.json': 'b14e2a13eee81499f32f6b878d1f12d7c8a49fdec1b0eb864684f1f932fd843a',
  '/data/surahs.json': '96223975e0df61975110d3d7a95eb2b998da332775448e5ffd61be02a10c8ab2',
  '/fonts/UthmanicHafs_V22.ttf': 'aa68bffce289b4c0ebac68e90502eb69e42356abcd1603cb2b8e99c2c723f145'
};

let swIdentityPromise = null;
let activeCommittedCacheName = null;
const trustedAssetPromiseMap = new Map();

async function computeSha256Hex(input) {
  const bytes =
    typeof input === 'string'
      ? new TextEncoder().encode(input)
      : new Uint8Array(input);
  const hashBuffer = await self.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function safeCachePut(cache, requestKey, response) {
  try {
    await cache.put(requestKey, response);
    return true;
  } catch (err) {
    if (err && (err.name === 'QuotaExceededError' || err.code === 22)) {
      console.warn('[SW] QuotaExceededError while writing to cache:', requestKey);
      return false;
    }
    throw err;
  }
}

async function validateAssetResponse(assetPath, response) {
  if (!response || response.status !== 200) {
    throw new Error(`HTTP status invalid for ${assetPath}: ${response ? response.status : 'null'}`);
  }

  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const isHtmlAsset =
    assetPath === '/' || assetPath.endsWith('/') || assetPath.endsWith('.html');
  if (!isHtmlAsset && contentType.includes('text/html')) {
    throw new Error(`Rejected HTML fallback response for non-HTML asset: ${assetPath}`);
  }

  const clone = response.clone();
  const buffer = await clone.arrayBuffer();
  if (buffer.byteLength === 0) {
    throw new Error(`Empty response body for ${assetPath}`);
  }

  if (assetPath in TRUSTED_ASSET_SHA256) {
    const actualHash = await computeSha256Hex(buffer);
    const expectedHash = TRUSTED_ASSET_SHA256[assetPath];
    if (actualHash !== expectedHash) {
      throw new Error(`SHA-256 mismatch for ${assetPath}: expected ${expectedHash}, got ${actualHash}`);
    }

    if (assetPath === '/fonts/UthmanicHafs_V22.ttf') {
      return true;
    }

    const data = JSON.parse(new TextDecoder('utf-8').decode(buffer));
    if (!Array.isArray(data) || data.length !== 114) {
      throw new Error(`Invalid surah count in ${assetPath}`);
    }
    if (assetPath === '/data/quran.json') {
      const totalAyahs = data.reduce(
        (sum, s) => sum + (Array.isArray(s.ayahs) ? s.ayahs.length : 0),
        0
      );
      if (totalAyahs !== 6236) {
        throw new Error(`Invalid ayah count in quran.json: ${totalAyahs}`);
      }
    }
    if (assetPath === '/data/surahs.json') {
      const totalAyahs = data.reduce(
        (sum, s) => sum + (typeof s.numberOfAyahs === 'number' ? s.numberOfAyahs : 0),
        0
      );
      if (totalAyahs !== 6236) {
        throw new Error(`Invalid numberOfAyahs sum in surahs.json: ${totalAyahs}`);
      }
    }
    return true;
  }

  if (assetPath === '/manifest.webmanifest') {
    const manifest = JSON.parse(new TextDecoder('utf-8').decode(buffer));
    if (!manifest || typeof manifest !== 'object' || !manifest.name) {
      throw new Error('Invalid manifest.webmanifest structure');
    }
    return true;
  }

  if (assetPath.endsWith('.svg')) {
    const text = new TextDecoder('utf-8').decode(buffer);
    if (!text.includes('<svg')) {
      throw new Error(`Invalid SVG content for ${assetPath}`);
    }
    return true;
  }

  if (assetPath.endsWith('.png')) {
    const bytes = new Uint8Array(buffer);
    if (
      bytes.length < 8 ||
      bytes[0] !== 0x89 ||
      bytes[1] !== 0x50 ||
      bytes[2] !== 0x4e ||
      bytes[3] !== 0x47
    ) {
      throw new Error(`Invalid PNG signature for ${assetPath}`);
    }
    return true;
  }

  if (isHtmlAsset) {
    const text = new TextDecoder('utf-8').decode(buffer);
    if (!text.includes('<div id="root">')) {
      throw new Error(`Invalid HTML shell for ${assetPath}`);
    }
    return true;
  }

  return true;
}

async function verifyPrecacheComplete(cache, assets) {
  for (const asset of assets || STATIC_PRECACHE) {
    const matched = await cache.match(asset);
    if (!matched) return false;
    try {
      await validateAssetResponse(asset, matched);
    } catch {
      return false;
    }
  }
  return true;
}

function parseCandidateRetryIndex(candidateKey, baseCacheName) {
  if (typeof candidateKey !== 'string' || typeof baseCacheName !== 'string') {
    return null;
  }
  if (candidateKey === baseCacheName) {
    return 0;
  }
  const prefix = `${baseCacheName}-r`;
  if (!candidateKey.startsWith(prefix)) {
    return null;
  }
  const suffix = candidateKey.slice(prefix.length);
  if (!/^[1-9]\d*$/.test(suffix)) {
    return null;
  }
  const parsed = Number.parseInt(suffix, 10);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : null;
}

async function verifySealedCacheCandidate(cache, candidateKey, expectedIdentity) {
  const parsedRetryIndex = parseCandidateRetryIndex(
    candidateKey,
    expectedIdentity.baseCacheName
  );
  if (parsedRetryIndex === null) {
    return false;
  }

  const sealRes = await cache.match(VERIFIED_CACHE_SEAL);
  if (!sealRes) {
    return false;
  }

  let seal;
  try {
    seal = await sealRes.json();
  } catch {
    return false;
  }

  if (
    !seal ||
    typeof seal !== 'object' ||
    seal.swVersion !== expectedIdentity.swVersion ||
    seal.codeHash !== expectedIdentity.codeHash ||
    seal.baseCacheName !== expectedIdentity.baseCacheName ||
    seal.installCacheName !== candidateKey ||
    typeof seal.retryIndex !== 'number' ||
    !Number.isInteger(seal.retryIndex) ||
    seal.retryIndex !== parsedRetryIndex
  ) {
    return false;
  }

  // قائمة التخزين المختومة هي ما ثُبّت فعلاً (قائمة البناء متحدة
  // مع الثابتة)؛ ختم بلا قائمة أو ناقص الثابتة مرفوض
  const sealedAssets =
    Array.isArray(seal.assets) && seal.assets.length > 0
      ? seal.assets
      : STATIC_PRECACHE;
  if (!STATIC_PRECACHE.every((asset) => sealedAssets.includes(asset))) {
    return false;
  }
  return await verifyPrecacheComplete(cache, sealedAssets);
}

async function getSwIdentity() {
  if (!swIdentityPromise) {
    swIdentityPromise = (async () => {
      const identitySource = [
        `v=${SW_VERSION}`,
        `prefix=${CACHE_PREFIX}`,
        `assets=${STATIC_PRECACHE.join(',')}`,
        `hashes=${JSON.stringify(TRUSTED_ASSET_SHA256)}`,
        `owned=${isOwnedByAppServiceWorker.toString()}`,
        `retryParser=${parseCandidateRetryIndex.toString()}`,
        `validate=${validateAssetResponse.toString()}`,
        `verify=${verifyPrecacheComplete.toString()}`,
        `seal=${verifySealedCacheCandidate.toString()}`,
        `resolve=${resolveCommittedCacheName.toString()}`,
        `trusted=${serveTrustedDataAsset.toString()}`,
        `install=${handleInstall.toString()}`,
        `activate=${handleActivate.toString()}`,
        `mushafMigration=${migrateCachedMushafPages.toString()}`,
        `fetch=${handleFetch.toString()}`,
        `onlineFetch=${handleOnlineFetch.toString()}`,
        `precacheList=${loadPrecacheAssets.toString()}`,
        `fonts=${precacheGoogleFonts.toString()}`,
        `timeout=${fetchWithTimeout.toString()}`,
        `connectivity=${readConnectivityMode.toString()}`,
        `muyassarPack=${replaceStaleMuyassarPack.toString()}`
      ].join('|');

      const fullHex = await computeSha256Hex(identitySource);
      const codeHash = fullHex.slice(0, 16);
      const baseCacheName = `${CACHE_PREFIX}${SW_VERSION}-${codeHash}`;

      return Object.freeze({
        swVersion: SW_VERSION,
        codeHash,
        baseCacheName
      });
    })();
  }
  return swIdentityPromise;
}

async function resolveCommittedCacheName() {
  const identity = await getSwIdentity();

  if (activeCommittedCacheName) {
    const existingKeys = await caches.keys();
    if (existingKeys.includes(activeCommittedCacheName)) {
      const cache = await caches.open(activeCommittedCacheName);
      if (await verifySealedCacheCandidate(cache, activeCommittedCacheName, identity)) {
        return activeCommittedCacheName;
      }
    }
    activeCommittedCacheName = null;
  }

  const allKeys = await caches.keys();
  const candidates = allKeys.filter(
    (k) => parseCandidateRetryIndex(k, identity.baseCacheName) !== null
  );

  const validCandidates = [];
  for (const candidateKey of candidates) {
    const cache = await caches.open(candidateKey);
    if (await verifySealedCacheCandidate(cache, candidateKey, identity)) {
      validCandidates.push(candidateKey);
    }
  }

  if (validCandidates.length !== 1) {
    return null;
  }

  activeCommittedCacheName = validCandidates[0];
  return activeCommittedCacheName;
}

function buildJsonResponseFromBytes(bytes) {
  return new Response(bytes.slice(0), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-SW-Integrity': 'sha256-verified'
    }
  });
}

function loadAndVerifyTrustedAssetBytes(assetPath, request, targetCacheName) {
  const existingPromise = trustedAssetPromiseMap.get(assetPath);
  if (existingPromise) {
    return existingPromise;
  }

  const verificationPromise = (async () => {
    const cache = await caches.open(targetCacheName);
    const cachedRes = await cache.match(assetPath);

    if (cachedRes) {
      try {
        await validateAssetResponse(assetPath, cachedRes.clone());
        const buf = await cachedRes.arrayBuffer();
        return new Uint8Array(buf);
      } catch (cacheErr) {
        console.warn(`[SW] Corrupted cached copy detected for ${assetPath}, attempting network repair:`, cacheErr);
        await cache.delete(assetPath);
      }
    }

    const netRes = await fetch(request, { cache: 'no-store' });
    await validateAssetResponse(assetPath, netRes.clone());
    await safeCachePut(cache, assetPath, netRes.clone());
    const buf = await netRes.arrayBuffer();
    return new Uint8Array(buf);
  })().catch((err) => {
    trustedAssetPromiseMap.delete(assetPath);
    throw err;
  });

  trustedAssetPromiseMap.set(assetPath, verificationPromise);
  return verificationPromise;
}

async function serveTrustedDataAsset(request, assetPath, targetCacheName) {
  try {
    const verifiedBytes = await loadAndVerifyTrustedAssetBytes(
      assetPath,
      request,
      targetCacheName
    );
    return buildJsonResponseFromBytes(verifiedBytes);
  } catch (err) {
    console.error(`[SW] Failed to serve trusted asset ${assetPath}:`, err);
    return new Response(
      JSON.stringify({ error: 'Trusted data asset unavailable or failed integrity check' }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      }
    );
  }
}


/** جلب بمهلة حتى وصول رأس الرد؛ جسم الرد بعدها لا يُقطع. */
async function fetchWithTimeout(input, init, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...(init || {}), signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * قائمة التخزين المسبق الفعلية: قائمة البناء المولدة
 * (/precache-manifest.json) متحدة مع القائمة الثابتة، فتشمل
 * JS وCSS المبصمة لهذا البناء. غيابها أو فسادها يرجع للثابتة
 * وحدها ولا يفشل التثبيت.
 */
async function loadPrecacheAssets() {
  try {
    const res = await fetchWithTimeout(
      '/precache-manifest.json',
      { cache: 'no-store' },
      5000
    );
    if (!res || res.status !== 200) return STATIC_PRECACHE;
    const data = await res.json();
    const fromBuild = Array.isArray(data && data.assets)
      ? data.assets.filter(
          (a) => typeof a === 'string' && a.startsWith('/') && !a.includes('..')
        )
      : [];
    return Array.from(new Set([...STATIC_PRECACHE, ...fromBuild]));
  } catch {
    return STATIC_PRECACHE;
  }
}

/**
 * تخزين خطوط Google مسبقاً بجهد أفضل: ورقة الأنماط وملفات
 * الخطوط التي تشير إليها. فشل أي جزء لا يفشل التثبيت؛ خط
 * المصحف المحلي المبصم هو الأساس وخطوط الواجهة تحسين.
 */
async function precacheGoogleFonts() {
  try {
    const cache = await caches.open(GOOGLE_FONTS_CACHE);
    const cssRes = await fetchWithTimeout(GOOGLE_FONTS_CSS_URL, {}, 8000);
    if (!cssRes || cssRes.status !== 200) return;
    const cssText = await cssRes.clone().text();
    await safeCachePut(cache, GOOGLE_FONTS_CSS_URL, cssRes.clone());
    const fontUrls = Array.from(
      new Set(
        Array.from(cssText.matchAll(/url\((https:[^)]+)\)/g)).map((m) => m[1])
      )
    );
    await Promise.all(
      fontUrls.map(async (fontUrl) => {
        try {
          if (await cache.match(fontUrl)) return;
          const fontRes = await fetchWithTimeout(fontUrl, {}, 8000);
          if (fontRes && fontRes.status === 200) {
            await safeCachePut(cache, fontUrl, fontRes.clone());
          }
        } catch {
          // خط واحد متعذر لا يمنع بقية الخطوط
        }
      })
    );
  } catch {
    // جهد أفضل فقط
  }
}

let connectivityModeMemory = null;

/** وضع الاتصال الذي اختاره المستخدم، محفوظاً ليصمد بعد إعادة تشغيل العامل. */
async function readConnectivityMode() {
  if (connectivityModeMemory) return connectivityModeMemory;
  try {
    const cache = await caches.open(ADHAN_SCHEDULE_CACHE);
    const res = await cache.match(CONNECTIVITY_MODE_KEY);
    if (res) {
      const data = await res.json();
      if (data && ['online', 'offline', 'auto'].includes(data.mode)) {
        connectivityModeMemory = data.mode;
        return connectivityModeMemory;
      }
    }
  } catch {
    // الافتراضي تلقائي
  }
  connectivityModeMemory = 'auto';
  return connectivityModeMemory;
}

async function saveConnectivityMode(mode) {
  if (!['online', 'offline', 'auto'].includes(mode)) return;
  connectivityModeMemory = mode;
  try {
    const cache = await caches.open(ADHAN_SCHEDULE_CACHE);
    await safeCachePut(
      cache,
      CONNECTIVITY_MODE_KEY,
      new Response(JSON.stringify({ mode }), {
        headers: { 'Content-Type': 'application/json' }
      })
    );
  } catch {
    // الذاكرة الحالية تكفي هذه الجلسة
  }
}

/** بحث في كل كاشات التطبيق بمفاتيح الطلب والرابط والمسار. */
async function matchAnyCache(req, url) {
  const keys = await caches.keys();
  for (const key of keys) {
    const cache = await caches.open(key);
    const hit =
      (await cache.match(req)) ||
      (await cache.match(url.href)) ||
      (url.origin === self.location.origin
        ? await cache.match(url.pathname)
        : undefined);
    if (hit) return hit;
  }
  return undefined;
}

const handleInstall = (event) => {
  const isFirstInstall = !self.registration.active;

  event.waitUntil(
    (async () => {
      const identity = await getSwIdentity();
      const { baseCacheName } = identity;

      const preExistingKeys = await caches.keys();
      const preExistingKeySet = new Set(preExistingKeys);

      let installCacheName = baseCacheName;
      let createdStrictlyByThisAttempt = false;
      let retryIndex = 0;

      if (preExistingKeySet.has(baseCacheName)) {
        const existingBaseCache = await caches.open(baseCacheName);
        const isBaseValidAndSealed = await verifySealedCacheCandidate(
          existingBaseCache,
          baseCacheName,
          identity
        );

        if (!isFirstInstall && isBaseValidAndSealed) {
          installCacheName = baseCacheName;
          createdStrictlyByThisAttempt = false;
          retryIndex = 0;
        } else {
          retryIndex = 1;
          while (preExistingKeySet.has(`${baseCacheName}-r${retryIndex}`)) {
            retryIndex++;
          }
          installCacheName = `${baseCacheName}-r${retryIndex}`;
          createdStrictlyByThisAttempt = true;
        }
      } else {
        installCacheName = baseCacheName;
        createdStrictlyByThisAttempt = true;
        retryIndex = 0;
      }

      const cache = await caches.open(installCacheName);
      const precacheAssets = await loadPrecacheAssets();

      try {
        console.log(`[SW v${SW_VERSION}] تثبيت الإصدار في الكاش (${installCacheName})...`);
        for (const asset of precacheAssets) {
          if (!createdStrictlyByThisAttempt) {
            const existingMatch = await cache.match(asset);
            if (existingMatch) {
              try {
                await validateAssetResponse(asset, existingMatch);
                continue;
              } catch {
                await cache.delete(asset);
              }
            }
          }

          const response = await fetch(asset, { cache: 'no-store' });
          await validateAssetResponse(asset, response);
          const putOk = await safeCachePut(cache, asset, response.clone());
          if (!putOk) {
            throw new Error(`Quota exceeded while caching mandatory precache asset: ${asset}`);
          }

          const verified = await cache.match(asset);
          await validateAssetResponse(asset, verified);
        }

        const sealPayload = JSON.stringify({
          swVersion: identity.swVersion,
          codeHash: identity.codeHash,
          baseCacheName: identity.baseCacheName,
          installCacheName,
          retryIndex,
          assets: precacheAssets
        });

        const sealOk = await safeCachePut(
          cache,
          VERIFIED_CACHE_SEAL,
          new Response(sealPayload, {
            headers: { 'Content-Type': 'application/json' }
          })
        );
        if (!sealOk) {
          throw new Error('Failed to write VERIFIED_CACHE_SEAL');
        }

        // إبطال أي أختام قديمة في الكاشات الشقيقة لنفس الإصدار لضمان وجود مرشح مختوم وحيد فقط
        const allCurrentKeys = await caches.keys();
        for (const key of allCurrentKeys) {
          if (
            key !== installCacheName &&
            parseCandidateRetryIndex(key, baseCacheName) !== null
          ) {
            const siblingCache = await caches.open(key);
            await siblingCache.delete(VERIFIED_CACHE_SEAL);
            await siblingCache.delete(FIRST_INSTALL_MARKER);
          }
        }

        activeCommittedCacheName = installCacheName;
        await precacheGoogleFonts();

        if (isFirstInstall) {
          await safeCachePut(
            cache,
            FIRST_INSTALL_MARKER,
            new Response(installCacheName)
          );
          await self.skipWaiting();
        } else {
          await cache.delete(FIRST_INSTALL_MARKER);
        }
      } catch (error) {
        if (
          createdStrictlyByThisAttempt &&
          !preExistingKeySet.has(installCacheName)
        ) {
          await caches.delete(installCacheName);
        }
        throw error;
      }
    })()
  );
};

/**
 * استبدال حزمة الميسر المنزّلة قبل استبدال مصدره: إن كانت النسخة
 * المخزنة ببصمة الملف المرخّص بقيت، وإن كانت غيرها جُلب الملف
 * الجديد وتحقق من بصمته وخُزّن مكانها، فإن تعذر الجلب حُذفت
 * القديمة حتى لا يُخدَّم نص غير موثق المصدر دون إنترنت.
 */
async function replaceStaleMuyassarPack() {
  const packCache = await caches.open(OFFLINE_PACK_CACHE);
  const cached = await packCache.match('/data/tafsir-by-page.json');
  if (!cached) return;
  try {
    const cachedHash = await computeSha256Hex(await cached.clone().arrayBuffer());
    if (cachedHash === MUYASSAR_PACK_SHA256) return;
  } catch {
    // نسخة تالفة تعامل كقديمة وتستبدل أو تحذف
  }
  try {
    const res = await fetch('/data/tafsir-by-page.json', { cache: 'no-store' });
    if (!res || res.status !== 200) throw new Error('Muyassar pack fetch failed');
    const buffer = await res.clone().arrayBuffer();
    const hash = await computeSha256Hex(buffer);
    if (hash !== MUYASSAR_PACK_SHA256) throw new Error('Muyassar pack hash mismatch');
    await safeCachePut(packCache, '/data/tafsir-by-page.json', res);
  } catch {
    await packCache.delete('/data/tafsir-by-page.json');
  }
}

/**
 * Migrate locally cached Mushaf pages before old application caches are removed.
 * Only pageNNN.webp entries are copied; any failure aborts cache cleanup.
 */
async function migrateCachedMushafPages(targetCacheName) {
  const keys = await caches.keys();
  const targetCache = await caches.open(targetCacheName);
  for (const sourceName of keys) {
    if (sourceName === targetCacheName || !isOwnedByAppServiceWorker(sourceName)) continue;
    const sourceCache = await caches.open(sourceName);
    const requests = await sourceCache.keys();
    for (const request of requests) {
      const requestUrl = new URL(request.url);
      if (requestUrl.origin !== self.location.origin || !/^\\/mushaf-pages\\/page\\d{3}\\.webp$/.test(requestUrl.pathname)) continue;
      const existing = await targetCache.match(request);
      if (existing && existing.status === 200) continue;
      const response = await sourceCache.match(request);
      if (!response || response.status !== 200) throw new Error('Mushaf cache entry is missing or invalid: ' + requestUrl.pathname);
      const copied = await safeCachePut(targetCache, request, response.clone());
      if (!copied) throw new Error('Mushaf cache migration failed: ' + requestUrl.pathname);
      const verified = await targetCache.match(request);
      if (!verified || verified.status !== 200) throw new Error('Mushaf cache migration verification failed: ' + requestUrl.pathname);
    }
  }
  return true;
}
const handleActivate = (event) => {
  event.waitUntil(
    (async () => {
      const committedCacheName = await resolveCommittedCacheName();
      if (!committedCacheName) {
        console.warn(
          `[SW v${SW_VERSION}] لم يتم العثور على كاش مختوم ومكتمل؛ تم إلغاء حذف الكاشات القديمة حفاظاً على الأمان.`
        );
        return;
      }

      const currentCache = await caches.open(committedCacheName);
      const isCurrentReady = await verifyPrecacheComplete(currentCache);
      if (!isCurrentReady) {
        return;
      }

      try {
        await migrateCachedMushafPages(committedCacheName);
      } catch (migrationError) {
        console.error('[SW] Mushaf image migration failed; preserving old caches:', migrationError);
        return;
      }
      const keys = await caches.keys();
      await Promise.all(
        keys.map((key) => {
          if (isOwnedByAppServiceWorker(key) && key !== committedCacheName) {
            console.log(`[SW v${SW_VERSION}] حذف كاش قديم تابع للتطبيق:`, key);
            return caches.delete(key);
          }
          return Promise.resolve(false);
        })
      );

      // فصل المعلّق عن التوزيع: كاشا الأذان الأصلي وكتب الحديث
      // القديمة من نسخ سابقة يُحذفان فلا يُخدَّم معلّق من جهاز
      // المستخدم؛ المرخّص يعيد تخزين نفسه عند أول استعمال.
      await caches.delete(ADHAN_AUDIO_CACHE);
      await caches.delete('rooh-wa-rayhan-hadith-v1');

      await replaceStaleMuyassarPack();

      const marker = await currentCache.match(FIRST_INSTALL_MARKER);
      if (marker) {
        const markerValue = (await marker.text()).trim();
        await currentCache.delete(FIRST_INSTALL_MARKER);
        if (markerValue === committedCacheName) {
          await self.clients.claim();
        }
      }
    })()
  );
};

const handleFetch = (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Never intercept non-GET, non-HTTP(S), or Vite dev/source module requests
  if (
    req.method !== 'GET' ||
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.startsWith('/@') ||
    /\.(?:tsx?|jsx)$/.test(url.pathname)
  ) {
    return;
  }

  // فصل المعلّق عن التوزيع: صور مزوّد المصحف وملفات الأذان
  // الأصلية وكتب الحديث القديمة لا تُجلب ولا تُخزَّن ولا
  // تُخدَّم من كاش قديم، حتى لو طلبها بناء أقدم على الجهاز.
  const isPendingDistributionRequest =
    url.hostname === 'files.quran.app' ||
    url.pathname.includes('/public/audio/adhan/') ||
    url.pathname.startsWith('/audio/adhan/') ||
    url.pathname.includes('/data/hadith/book-');
  if (isPendingDistributionRequest) {
    event.respondWith(
      new Response(
        JSON.stringify({
          error: 'هذا المحتوى بانتظار إذن أصحابه ولا يُوزَّع في هذه النسخة',
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      )
    );
    return;
  }

  // خطوط Google: الكاش أولاً (خُزّنت مسبقاً عند التثبيت)،
  // والشبكة عند الغياب مع التخزين
  if (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  ) {
    event.respondWith(
      (async () => {
        const fontsCache = await caches.open(GOOGLE_FONTS_CACHE);
        const cached = await fontsCache.match(req.url);
        if (cached) return cached;
        if ((await readConnectivityMode()) === 'offline') {
          return new Response('Offline', { status: 503 });
        }
        try {
          const res = await fetchWithTimeout(req, {}, NETWORK_FIRST_TIMEOUT_MS);
          if (res && res.status === 200) {
            await safeCachePut(fontsCache, req.url, res.clone());
          }
          return res;
        } catch {
          return new Response('Offline', { status: 503 });
        }
      })()
    );
    return;
  }

  // وضع دون إنترنت الذي اختاره المستخدم يُفرض هنا فعلياً: لا جلب
  // من الشبكة لأي محتوى، والمخزن المحلي والمنزّل وحده يُخدَّم،
  // وما ليس مخزناً يعلن حاجته إلى اتصال بدل محاولة صامتة
  event.respondWith(
    (async () => {
      if ((await readConnectivityMode()) === 'offline') {
        const cached = await matchAnyCache(req, url);
        if (cached) return cached;
        if (req.mode === 'navigate') {
          const shell = await matchAnyCache(
            new Request(new URL('/index.html', self.location.origin).href),
            new URL('/index.html', self.location.origin)
          );
          if (shell) return shell;
        }
        return new Response(
          JSON.stringify({
            error:
              'وضع دون إنترنت مفعّل وهذا المحتوى غير منزّل على جهازك؛ يحتاج اتصالاً أو تنزيل حزمته أولاً'
          }),
          {
            status: 503,
            headers: { 'Content-Type': 'application/json; charset=utf-8' }
          }
        );
      }
      return null;
    })().then((offlineResponse) => {
      if (offlineResponse) return offlineResponse;
      return handleOnlineFetch(event, req, url);
    })
  );
};

const handleOnlineFetch = (event, req, url) => {
  // ملفات الأذان الرسمية من مستودع التطبيق: تُخزّن محلياً لتعمل فوراً حتى في وضع السكون
  const isAdhanAudioRequest =
    url.pathname.endsWith('.mp3') &&
    (url.pathname.includes('/public/audio/adhan/') || url.pathname.startsWith('/audio/adhan/'));

  if (isAdhanAudioRequest) {
    return (async () => {
        const audioCache = await caches.open(ADHAN_AUDIO_CACHE);
        let cached = await audioCache.match(req.url);
        if (!cached && url.hostname === 'raw.githubusercontent.com') {
          // ترحيل مفتاح ما قبل تثبيت روابط البيانات على التزام ثابت:
          // النسخة المنزلة برابط فرع العمل القديم تُقرأ وتُنسخ للمفتاح الجديد
          const legacyUrl = req.url.replace(
            /\/rawh-wa-rayhan-quran\/[0-9a-f]{40}\//,
            '/rawh-wa-rayhan-quran/cleanup/public-release/'
          );
          if (legacyUrl !== req.url) {
            cached = await audioCache.match(legacyUrl);
            if (cached) {
              await safeCachePut(audioCache, req.url, cached.clone());
            }
          }
        }
        if (cached) return cached;
        try {
          const netRes = await fetch(req);
          if (netRes && netRes.status === 200) {
            await safeCachePut(audioCache, req.url, netRes.clone());
          }
          return netRes;
        } catch {
          return new Response(JSON.stringify({ error: 'Adhan audio unavailable offline' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      })();
  }

  // بيانات مركز تفسير: كاشها تديره خدمة التفسير نفسها، فلا اعتراض ولا نسخ مكرر
  if (
    url.hostname === 'raw.githubusercontent.com' &&
    url.pathname.includes('/data/tafsir/')
  ) {
    return fetch(req);
  }

  // حزمة التفسير الميسر المنزّلة: الكاش أولاً، والشبكة عند الغياب مع التخزين
  if (url.origin === self.location.origin && OFFLINE_PACK_PATHS.has(url.pathname)) {
    return (async () => {
        const cached = await matchAnyCache(req, url);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (res && res.status === 200) {
            const packCache = await caches.open(OFFLINE_PACK_CACHE);
            await safeCachePut(packCache, url.pathname, res.clone());
          }
          return res;
        } catch {
          return new Response(
            JSON.stringify({ error: 'Offline pack not downloaded' }),
            { status: 503, headers: { 'Content-Type': 'application/json' } }
          );
        }
      })();
  }

  if (
    url.pathname.endsWith('.mp3') ||
    url.hostname.includes('everyayah.com') ||
    url.hostname.includes('mp3quran.net') ||
    url.hostname.includes('cdn.mp3quran.net')
  ) {
    return fetch(req).catch(() => {
      return new Response(JSON.stringify({ error: 'Audio requires internet' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      });
    });
  }

  if (
    req.method === 'GET' &&
    url.origin === self.location.origin &&
    url.pathname in TRUSTED_ASSET_SHA256
  ) {
    return (async () => {
        const identity = await getSwIdentity();
        const targetCacheName =
          (await resolveCommittedCacheName()) || identity.baseCacheName;
        return await serveTrustedDataAsset(req, url.pathname, targetCacheName);
      })();
  }

  if (url.hostname.includes('quran.app') || url.hostname.includes('quran.com')) {
    return (async () => {
        const identity = await getSwIdentity();
        const targetCacheName =
          (await resolveCommittedCacheName()) || identity.baseCacheName;
        const cache = await caches.open(targetCacheName);
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const res = await fetchWithTimeout(req, {}, NETWORK_FIRST_TIMEOUT_MS);
          if (res && res.status === 200) {
            const ct = (res.headers.get('content-type') || '').toLowerCase();
            if (!ct.includes('text/html')) {
              await safeCachePut(cache, req, res.clone());
            }
          }
          return res;
        } catch {
          return cached || new Response('Offline', { status: 503 });
        }
      })();
  }

  // أصول البناء المبصمة (JS وCSS) لا تتغير باسمها أبداً:
  // الكاش أولاً فلا انتظار شبكة عند كل فتح
  if (
    url.origin === self.location.origin &&
    url.pathname.startsWith('/assets/') &&
    /\.(?:js|css)$/.test(url.pathname)
  ) {
    return (async () => {
      const identity = await getSwIdentity();
      const targetCacheName =
        (await resolveCommittedCacheName()) || identity.baseCacheName;
      const cache = await caches.open(targetCacheName);
      const cached = await cache.match(url.pathname);
      if (cached) return cached;
      const res = await fetchWithTimeout(req, {}, NETWORK_FIRST_TIMEOUT_MS);
      if (res && res.status === 200) {
        await safeCachePut(cache, url.pathname, res.clone());
      }
      return res;
    })();
  }

  // أصول القشرة الثابتة غير الصفحات (شعار، رمز، أيقونات،
  // بيان): الكاش أولاً، فهي مخزنة مسبقاً ولا تتغير إلا بإصدار
  if (
    url.origin === self.location.origin &&
    STATIC_PRECACHE.includes(url.pathname) &&
    !url.pathname.endsWith('.html') &&
    url.pathname !== '/'
  ) {
    return (async () => {
      const cached = await matchAnyCache(req, url);
      if (cached) return cached;
      return fetchWithTimeout(req, {}, NETWORK_FIRST_TIMEOUT_MS);
    })();
  }

  return (async () => {
      const identity = await getSwIdentity();
      const targetCacheName =
        (await resolveCommittedCacheName()) || identity.baseCacheName;
      const cache = await caches.open(targetCacheName);

      try {
        const networkRes = await fetchWithTimeout(
          req,
          {},
          NETWORK_FIRST_TIMEOUT_MS
        );
        if (networkRes && networkRes.status === 200 && req.method === 'GET') {
          let canCache = true;
          if (
            url.origin === self.location.origin &&
            STATIC_PRECACHE.includes(url.pathname)
          ) {
            try {
              await validateAssetResponse(url.pathname, networkRes.clone());
            } catch {
              canCache = false;
            }
          }
          if (canCache) {
            await safeCachePut(cache, req, networkRes.clone());
          }
        }
        return networkRes;
      } catch {
        const cached = await cache.match(req);
        if (cached) return cached;
        if (req.mode === 'navigate') {
          return (await cache.match('/index.html')) || (await cache.match('/'));
        }
        return new Response('Offline', { status: 503 });
      }
    })();
};

self.addEventListener('install', handleInstall);
self.addEventListener('activate', handleActivate);
self.addEventListener('fetch', handleFetch);

// ─── جدولة تنبيه الأذان في الخلفية وإشعار شاشة القفل ─────────────────────────
let scheduledAdhanTimer = null;
let cachedAdhanSchedule = null;

async function readSavedAdhanSchedule() {
  if (cachedAdhanSchedule) return cachedAdhanSchedule;
  try {
    const cache = await caches.open(ADHAN_SCHEDULE_CACHE);
    const res = await cache.match(ADHAN_SCHEDULE_KEY);
    if (!res) return null;
    cachedAdhanSchedule = await res.json();
    return cachedAdhanSchedule;
  } catch {
    return null;
  }
}

async function saveAdhanSchedule(payload) {
  cachedAdhanSchedule = payload;
  try {
    const cache = await caches.open(ADHAN_SCHEDULE_CACHE);
    await safeCachePut(
      cache,
      ADHAN_SCHEDULE_KEY,
      new Response(JSON.stringify(payload), {
        headers: { 'Content-Type': 'application/json' }
      })
    );
  } catch {
    // ignore storage errors
  }
}

async function hasPrayerAlreadyFired(fireId) {
  try {
    const cache = await caches.open(ADHAN_SCHEDULE_CACHE);
    const res = await cache.match(ADHAN_FIRED_KEY);
    if (!res) return false;
    const list = await res.json();
    return Array.isArray(list) && list.includes(fireId);
  } catch {
    return false;
  }
}

async function markPrayerFired(fireId) {
  try {
    const cache = await caches.open(ADHAN_SCHEDULE_CACHE);
    const res = await cache.match(ADHAN_FIRED_KEY);
    let list = [];
    if (res) {
      const parsed = await res.json();
      if (Array.isArray(parsed)) list = parsed;
    }
    if (!list.includes(fireId)) {
      list.push(fireId);
      if (list.length > 30) list = list.slice(-30);
      await safeCachePut(
        cache,
        ADHAN_FIRED_KEY,
        new Response(JSON.stringify(list), {
          headers: { 'Content-Type': 'application/json' }
        })
      );
    }
  } catch {
    // ignore
  }
}

async function showAdhanLockScreenNotification(prayer, cityName) {
  const fireId = `${prayer.key}_${prayer.timestamp}`;
  if (await hasPrayerAlreadyFired(fireId)) return;
  await markPrayerFired(fireId);

  const query = `?adhan_prayer=${encodeURIComponent(prayer.key)}&adhan_time=${encodeURIComponent(prayer.time12Ar || '')}`;

  const options = {
    body: `وقت الصلاة: ${prayer.time12Ar || ''} · ${cityName || ''}${prayer.voiceName ? ` — ${prayer.voiceName}` : ''}`,
    icon: '/brand/logo-256.png',
    badge: '/pwa-192x192.png',
    dir: 'rtl',
    lang: 'ar',
    tag: `rooh-adhan-${prayer.key}`,
    renotify: true,
    requireInteraction: true,
    silent: prayer.mode === 'silent',
    vibrate: [400, 200, 400, 200, 400],
    actions: [
      { action: 'stop-adhan', title: 'إيقاف الأذان' },
      { action: 'open-adhan', title: 'فتح شاشة الأذان' }
    ],
    data: {
      url: `/${query}`,
      prayerKey: prayer.key,
      prayerName: prayer.nameAr,
      time12Ar: prayer.time12Ar || ''
    }
  };

  await self.registration.showNotification(`حان الآن موعد أذان ${prayer.nameAr}`, options);

  // إشعار أي نافذة مفتوحة أو في الخلفية لفتح شاشة الأذان الكاملة وتشغيل الصوت فوراً
  try {
    const windowClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windowClients) {
      client.postMessage({
        type: 'ADHAN_TIME_ENTERED',
        prayerKey: prayer.key,
        prayerName: prayer.nameAr,
        time12Ar: prayer.time12Ar || ''
      });
    }
  } catch {
    // ignore client messaging errors
  }
}

async function showPreAdhanReminder(prayer, cityName) {
  const fireId = `pre_${prayer.key}_${prayer.timestamp}`;
  if (await hasPrayerAlreadyFired(fireId)) return;
  await markPrayerFired(fireId);
  await self.registration.showNotification(`الاستعداد لصلاة ${prayer.nameAr}`, {
    body: `بقي ${prayer.preReminderMinutes} دقائق على أذان ${prayer.nameAr} (${prayer.time12Ar || ''}) · ${cityName || ''}`,
    icon: '/brand/logo-256.png',
    badge: '/pwa-192x192.png',
    dir: 'rtl',
    lang: 'ar',
    tag: `rooh-adhan-pre-${prayer.key}`,
    vibrate: [200, 100, 200],
    data: { url: '/', prayerKey: prayer.key }
  });
}

async function evaluateAndScheduleNextAdhan(schedule) {
  if (scheduledAdhanTimer) {
    clearTimeout(scheduledAdhanTimer);
    scheduledAdhanTimer = null;
  }

  if (!schedule || !schedule.masterEnabled || !Array.isArray(schedule.prayers)) {
    return;
  }

  const now = Date.now();
  const enabledPrayers = schedule.prayers
    .filter((p) => p && p.enabled && typeof p.timestamp === 'number')
    .sort((a, b) => a.timestamp - b.timestamp);

  // إذا دخل وقت صلاة خلال آخر 90 ثانية ولم يُطلق تنبيهها بعد، أطلقه فوراً
  for (const prayer of enabledPrayers) {
    const diff = now - prayer.timestamp;
    if (diff >= 0 && diff <= 90 * 1000) {
      await showAdhanLockScreenNotification(prayer, schedule.cityName);
    }
    // تنبيه الاستعداد المسبق (إصلاح بقايا 18)
    if (prayer.preReminderMinutes > 0) {
      const preDiff = now - (prayer.timestamp - prayer.preReminderMinutes * 60000);
      if (preDiff >= 0 && preDiff <= 90 * 1000) {
        await showPreAdhanReminder(prayer, schedule.cityName);
      }
    }
  }

  // جدولة أقرب صلاة قادمة خلال الـ 24 ساعة المقبلة
  const nextPrayer = enabledPrayers.find((p) => p.timestamp > now);
  if (!nextPrayer) return;

  const preAt = nextPrayer.preReminderMinutes > 0
    ? nextPrayer.timestamp - nextPrayer.preReminderMinutes * 60000
    : Infinity;
  const delayMs = Math.min(nextPrayer.timestamp, preAt > now ? preAt : Infinity) - now;
  // تجنب تخطي الحد الأقصى الآمن لـ setTimeout
  const safeDelay = Math.min(delayMs, 6 * 60 * 60 * 1000);
  scheduledAdhanTimer = setTimeout(() => {
    void (async () => {
      const latest = await readSavedAdhanSchedule();
      await evaluateAndScheduleNextAdhan(latest);
    })();
  }, safeDelay + 250);
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'SCHEDULE_ADHAN' && data.payload) {
    event.waitUntil(
      (async () => {
        await saveAdhanSchedule(data.payload);
        await evaluateAndScheduleNextAdhan(data.payload);
      })()
    );
  } else if (data.type === 'SKIP_WAITING') {
    // إشعار التحديث في الواجهة: المستخدم وحده يقرر التفعيل الآن
    event.waitUntil(self.skipWaiting());
  } else if (data.type === 'SET_CONNECTIVITY_MODE') {
    event.waitUntil(saveConnectivityMode(data.mode));
  } else if (data.type === 'CLEAR_ADHAN_NOTIFICATIONS') {
    event.waitUntil(
      self.registration.getNotifications().then((notifications) => {
        for (const n of notifications) {
          if (n.tag && n.tag.startsWith('rooh-adhan-')) {
            n.close();
          }
        }
      })
    );
  }
});

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'rooh-adhan-check') {
    event.waitUntil(
      (async () => {
        const schedule = await readSavedAdhanSchedule();
        await evaluateAndScheduleNextAdhan(schedule);
      })()
    );
  }
});

self.addEventListener('push', (event) => {
  let data = {
    title: 'روح وريحان: تذكير الأذكار 🔔',
    body: 'حان الآن موعد الأذكار المباركة',
    url: '/'
  };

  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: '/brand/logo-256.png',
    badge: '/pwa-192x192.png',
    dir: 'rtl',
    lang: 'ar',
    tag: 'azkar-push-notification',
    vibrate: [200, 100, 200, 100, 200],
    data: { url: data.url || '/' }
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener('notificationclick', (event) => {
  const action = event.action;
  const notifData = event.notification.data || {};
  event.notification.close();

  if (action === 'stop-adhan') {
    event.waitUntil(
      clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
        for (const client of windowClients) {
          client.postMessage({ type: 'STOP_ADHAN' });
        }
      })
    );
    return;
  }

  const targetUrl = notifData.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          if (notifData.prayerKey) {
            client.postMessage({
              type: 'OPEN_ADHAN_SCREEN',
              prayerKey: notifData.prayerKey,
              prayerName: notifData.prayerName,
              time12Ar: notifData.time12Ar || ''
            });
          }
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
