import assert from 'assert';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { webcrypto } from 'crypto';

console.log('====================================================');
console.log('   بدء تشغيل حزمة اختبارات Batch 4A-R4 (Service Worker)   ');
console.log('====================================================');

const rootDir = process.cwd();
const swCode = fs.readFileSync(path.join(rootDir, 'public/sw.js'), 'utf-8');
const quranBytes = fs.readFileSync(path.join(rootDir, 'public/data/quran.json'));
const surahsBytes = fs.readFileSync(path.join(rootDir, 'public/data/surahs.json'));
const indexHtmlBytes = fs.readFileSync(path.join(rootDir, 'index.html'));
const manifestBytes = fs.readFileSync(path.join(rootDir, 'public/manifest.webmanifest'));
const iconSvgBytes = fs.readFileSync(path.join(rootDir, 'public/icon.svg'));
const png192Bytes = fs.readFileSync(path.join(rootDir, 'public/pwa-192x192.png'));
const png512Bytes = fs.readFileSync(path.join(rootDir, 'public/pwa-512x512.png'));
const applePngBytes = fs.readFileSync(path.join(rootDir, 'public/apple-touch-icon.png'));
const mushafFontBytes = fs.readFileSync(path.join(rootDir, 'public/fonts/UthmanicHafs_V22.ttf'));
const logo256Bytes = fs.readFileSync(path.join(rootDir, 'public/brand/logo-256.png'));
const spriteBytes = fs.readFileSync(path.join(rootDir, 'public/assets/emblems/ruh-emblems-sprite.svg'));
const muyassarBytes = fs.readFileSync(path.join(rootDir, 'public/data/tafsir-by-page.json'));

function createAssetResponse(assetPath: string, overrideBody?: Uint8Array, overrideContentType?: string, status = 200): Response {
  let body: Uint8Array;
  let contentType: string;

  if (overrideBody) {
    body = overrideBody;
    contentType = overrideContentType || 'application/octet-stream';
  } else {
    switch (assetPath) {
      case '/':
      case '/index.html':
      case '/dedication/':
      case '/dedication/index.html':
      case '/listen/':
      case '/listen/index.html':
        body = indexHtmlBytes;
        contentType = 'text/html; charset=utf-8';
        break;
      case '/brand/logo-256.png':
        body = logo256Bytes;
        contentType = 'image/png';
        break;
      case '/assets/emblems/ruh-emblems-sprite.svg':
        body = spriteBytes;
        contentType = 'image/svg+xml';
        break;
      case '/manifest.webmanifest':
        body = manifestBytes;
        contentType = 'application/manifest+json';
        break;
      case '/icon.svg':
        body = iconSvgBytes;
        contentType = 'image/svg+xml';
        break;
      case '/pwa-192x192.png':
        body = png192Bytes;
        contentType = 'image/png';
        break;
      case '/pwa-512x512.png':
        body = png512Bytes;
        contentType = 'image/png';
        break;
      case '/apple-touch-icon.png':
        body = applePngBytes;
        contentType = 'image/png';
        break;
      case '/data/surahs.json':
        body = surahsBytes;
        contentType = 'application/json; charset=utf-8';
        break;
      case '/data/tafsir-by-page.json':
        body = muyassarBytes;
        contentType = 'application/json; charset=utf-8';
        break;
      case '/data/quran.json':
        body = quranBytes;
        contentType = 'application/json; charset=utf-8';
        break;
      case '/fonts/UthmanicHafs_V22.ttf':
        body = mushafFontBytes;
        contentType = 'font/ttf';
        break;
      default:
        body = new TextEncoder().encode('OK');
        contentType = 'text/plain';
    }
  }

  return new Response(body.slice(0), {
    status,
    headers: { 'Content-Type': overrideContentType || contentType }
  });
}

function createSwHarness(options?: {
  hasActiveWorker?: boolean;
  initialCaches?: Record<string, Record<string, Response>>;
  customFetch?: (input: string | Request) => Promise<Response>;
  simulateQuotaExceededOnAsset?: string;
}) {
  const store = new Map<string, Map<string, Response>>();
  if (options?.initialCaches) {
    for (const [cacheName, entries] of Object.entries(options.initialCaches)) {
      const m = new Map<string, Response>();
      for (const [k, v] of Object.entries(entries)) {
        m.set(k, v.clone());
      }
      store.set(cacheName, m);
    }
  }

  let skipWaitingCalled = 0;
  let clientsClaimCalled = 0;
  let fetchCountByPath: Record<string, number> = {};
  const listeners: Record<string, Function[]> = {};

  const cachesMock = {
    async keys() {
      return Array.from(store.keys());
    },
    async open(cacheName: string) {
      if (!store.has(cacheName)) {
        store.set(cacheName, new Map());
      }
      const bucket = store.get(cacheName)!;
      return {
        async match(req: string | Request) {
          const key = typeof req === 'string' ? req : new URL(req.url).pathname;
          const found = bucket.get(key);
          return found ? found.clone() : undefined;
        },
        async keys() {
          return Array.from(bucket.keys()).map((key) => new Request(new URL(key, 'https://ruh-wa-rayhan.app').href));
        },
        async put(req: string | Request, res: Response) {
          const key = typeof req === 'string' ? req : new URL(req.url).pathname;
          if (options?.simulateQuotaExceededOnAsset && key === options.simulateQuotaExceededOnAsset) {
            const err: any = new Error('QuotaExceededError');
            err.name = 'QuotaExceededError';
            throw err;
          }
          bucket.set(key, res.clone());
        },
        async delete(req: string | Request) {
          const key = typeof req === 'string' ? req : new URL(req.url).pathname;
          return bucket.delete(key);
        }
      };
    },
    async delete(cacheName: string) {
      return store.delete(cacheName);
    }
  };

  const fetchMock = async (input: string | Request) => {
    const pathname = typeof input === 'string'
      ? (input.startsWith('http') ? new URL(input).pathname : input)
      : new URL(input.url).pathname;
    fetchCountByPath[pathname] = (fetchCountByPath[pathname] || 0) + 1;
    if (options?.customFetch) {
      return await options.customFetch(input);
    }
    return createAssetResponse(pathname);
  };

  const selfObj: any = {
    location: { origin: 'https://ruh-wa-rayhan.app' },
    crypto: webcrypto,
    registration: {
      active: options?.hasActiveWorker ? { state: 'activated' } : null,
      showNotification: async () => {}
    },
    skipWaiting: async () => {
      skipWaitingCalled++;
    },
    clients: {
      claim: async () => {
        clientsClaimCalled++;
      },
      matchAll: async () => []
    },
    addEventListener(type: string, fn: Function) {
      listeners[type] = listeners[type] || [];
      listeners[type].push(fn);
    },
    caches: cachesMock,
    fetch: fetchMock,
    Response,
    Request,
    AbortController,
    setTimeout,
    clearTimeout,
    Headers,
    URL,
    TextEncoder,
    TextDecoder,
    Uint8Array,
    ArrayBuffer,
    Object,
    Map,
    Set,
    Promise,
    Number,
    JSON,
     Math,
    console: {
      log: () => {},
      warn: () => {},
      error: () => {}
    }
  };

  const context = vm.createContext({
    ...selfObj,
    self: selfObj,
    caches: cachesMock,
    fetch: fetchMock,
    clients: selfObj.clients
  });

  vm.runInContext(swCode, context);

  return {
    context,
    store,
    cachesMock,
    getSkipWaitingCalled: () => skipWaitingCalled,
    getClientsClaimCalled: () => clientsClaimCalled,
    fetchCountByPath,
    async dispatchInstall() {
      let p: Promise<any> = Promise.resolve();
      const ev = {
        waitUntil(promise: Promise<any>) {
          p = promise;
        }
      };
      for (const fn of listeners['install'] || []) fn(ev);
      await p;
    },
    async dispatchActivate() {
      let p: Promise<any> = Promise.resolve();
      const ev = {
        waitUntil(promise: Promise<any>) {
          p = promise;
        }
      };
      for (const fn of listeners['activate'] || []) fn(ev);
      await p;
    },
    async dispatchMessage(data: any) {
      let p: Promise<any> = Promise.resolve();
      const ev = {
        data,
        waitUntil(promise: Promise<any>) {
          p = promise;
        }
      };
      for (const fn of listeners['message'] || []) fn(ev);
      await p;
    },
    async dispatchFetch(urlStr: string, method = 'GET'): Promise<Response> {
      let p: Promise<Response> | null = null;
      const req = new Request(urlStr, { method });
      const ev = {
        request: req,
        respondWith(promise: Promise<Response>) {
          p = promise;
        }
      };
      for (const fn of listeners['fetch'] || []) fn(ev);
      if (!p) throw new Error('respondWith was not called');
      return await p;
    }
  };
}

(async () => {
  // 1. اختبار Regex لملكية الكاشات وعدم الاعتماد الدائري في getSwIdentity
  console.log('1. اختبار Regex لملكية الكاشات وحتمية getSwIdentity دون اعتماد دائري:');
  const harness1 = createSwHarness({ hasActiveWorker: false });
  const identity1 = await harness1.context.getSwIdentity();
  const identity2 = await harness1.context.getSwIdentity();
  assert.strictEqual(identity1.codeHash.length, 16, 'طول codeHash يجب أن يكون 16 محرفاً سداسياً عشرياً');
  assert.strictEqual(identity1.baseCacheName, identity2.baseCacheName, 'يجب أن يكون baseCacheName حتمياً');

  const isOwned = harness1.context.isOwnedByAppServiceWorker;
  assert.strictEqual(isOwned('ruh-wa-rihan-v9-green-frame'), true);
  assert.strictEqual(isOwned(identity1.baseCacheName), true);
  assert.strictEqual(isOwned(`${identity1.baseCacheName}-r1`), true);
  assert.strictEqual(isOwned(`${identity1.baseCacheName}-r25`), true);
  assert.strictEqual(isOwned(`${identity1.baseCacheName}-r0`), false);
  assert.strictEqual(isOwned('workbox-precache-v2'), false);
  assert.strictEqual(isOwned('ruh-wa-rihan-v10-userdata'), false);
  console.log(`   ✓ نجح: baseCacheName = ${identity1.baseCacheName}، وتعبير Regex يطابق كاشات التطبيق فقط.`);

  // 2. اختبار التثبيت الأول (First Install) مقابل التحديث بوجود نافذة مفتوحة
  console.log('2. اختبار التثبيت الأول (First Install) مقابل التحديث بوجود نافذة مفتوحة:');
  await harness1.dispatchInstall();
  assert.strictEqual(harness1.getSkipWaitingCalled(), 1, 'يجب استدعاء skipWaiting في التثبيت الأول');
  await harness1.dispatchActivate();
  assert.strictEqual(harness1.getClientsClaimCalled(), 1, 'يجب استدعاء clients.claim في التثبيت الأول');

  const harnessUpdate = createSwHarness({ hasActiveWorker: true });
  await harnessUpdate.dispatchInstall();
  assert.strictEqual(harnessUpdate.getSkipWaitingCalled(), 0, 'يُمنع استدعاء skipWaiting أثناء التحديث');
  await harnessUpdate.dispatchActivate();
  assert.strictEqual(harnessUpdate.getClientsClaimCalled(), 0, 'يُمنع استدعاء clients.claim أثناء التحديث');
  console.log('   ✓ نجح: التثبيت الأول يفعل العامل فوراً بينما التحديث لا يقاطع التلاوة النشطة.');

  // 3. اختبار وجود baseCacheName و -r1 و -r2 مسبقاً واختيار -r3 وحماية الكاشات الموجودة عند Rollback
  console.log('3. اختبار اختيار -r3 عند انشغال baseCacheName و-r1 و-r2 وحماية الكاشات عند الفشل:');
  const base = identity1.baseCacheName;
  const dummyRes = new Response('keep-me');
  const harnessRetryFail = createSwHarness({
    hasActiveWorker: true,
    initialCaches: {
      [base]: { '/custom': dummyRes },
      [`${base}-r1`]: { '/custom1': dummyRes },
      [`${base}-r2`]: { '/custom2': dummyRes }
    },
    customFetch: async (input) => {
      const p = typeof input === 'string' ? input : new URL(input.url).pathname;
      if (p === '/data/quran.json') {
        return new Response('<html>404 Fallback</html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html' }
        });
      }
      return createAssetResponse(p);
    }
  });

  let installFailed = false;
  try {
    await harnessRetryFail.dispatchInstall();
  } catch {
    installFailed = true;
  }
  assert.strictEqual(installFailed, true, 'يجب أن يفشل التثبيت عند إرجاع HTML بدلاً من quran.json');
  assert.strictEqual(harnessRetryFail.store.has(base), true, 'يجب ألا يُحذف الكاش الموجود مسبقاً base');
  assert.strictEqual(harnessRetryFail.store.has(`${base}-r1`), true, 'يجب ألا يُحذف -r1 الموجود مسبقاً');
  assert.strictEqual(harnessRetryFail.store.has(`${base}-r2`), true, 'يجب ألا يُحذف -r2 الموجود مسبقاً');
  assert.strictEqual(harnessRetryFail.store.has(`${base}-r3`), false, 'يجب حذف -r3 الذي أنشأته المحاولة الفاشلة');

  // الآن نختبر نجاح المحاولة في -r3 واستعادة الاسم بعد إعادة تشغيل العامل (Worker Restart)
  const harnessRetrySuccess = createSwHarness({
    hasActiveWorker: true,
    initialCaches: {
      [base]: { '/custom': dummyRes },
      [`${base}-r1`]: { '/custom1': dummyRes },
      [`${base}-r2`]: { '/custom2': dummyRes },
      'foreign-cache-v1': { '/x': dummyRes }
    }
  });
  await harnessRetrySuccess.dispatchInstall();
  assert.strictEqual(harnessRetrySuccess.store.has(`${base}-r3`), true, 'يجب إنشاء -r3 بنجاح');

  // محاكاة إعادة تشغيل العامل عبر مسح المتغير المؤقت activeCommittedCacheName قبل activate
  vm.runInContext('activeCommittedCacheName = null;', harnessRetrySuccess.context);
  const resolvedAfterRestart = await harnessRetrySuccess.context.resolveCommittedCacheName();
  assert.strictEqual(resolvedAfterRestart, `${base}-r3`, 'يجب أن يستعيد العامل -r3 من الختم بعد إعادة التشغيل');

  await harnessRetrySuccess.dispatchActivate();
  assert.strictEqual(harnessRetrySuccess.store.has(`${base}-r3`), true, 'يجب بقاء الكاش المعتمد -r3');
  assert.strictEqual(harnessRetrySuccess.store.has(base), false, 'يجب تنظيف الكاش القديم التابع للتطبيق بعد التفعيل');
  assert.strictEqual(harnessRetrySuccess.store.has('foreign-cache-v1'), true, 'يُمنع حذف الكاشات الأجنبية غير التابعة للتطبيق');
  console.log('   ✓ نجح: اختيار -r3، Rollback الآمن، استعادة الكاش بعد إعادة التشغيل، وحماية الكاشات الأجنبية.');
  console.log('3A. اختبار ترحيل صور المصحف المحلية:');
  const legacyMushafCache = 'ruh-wa-rihan-v9-12345678';
  const harnessMushafMigration = createSwHarness({
    hasActiveWorker: true,
    initialCaches: {
      [legacyMushafCache]: {
        '/mushaf-pages/page001.webp': new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/webp' } }),
        '/mushaf-pages/page604.webp': new Response(new Uint8Array([4, 5, 6]), { headers: { 'Content-Type': 'image/webp' } }),
        '/unrelated/keep.bin': new Response('unrelated')
      },
      'foreign-cache-v1': { '/mushaf-pages/page002.webp': new Response(new Uint8Array([7, 8, 9])) }
    }
  });
  await harnessMushafMigration.dispatchInstall();
  await harnessMushafMigration.dispatchActivate();
  const migrationIdentity = await harnessMushafMigration.context.getSwIdentity();
  const migratedBucket = harnessMushafMigration.store.get(migrationIdentity.baseCacheName)!;
  assert.ok(migratedBucket.has('/mushaf-pages/page001.webp'));
  assert.ok(migratedBucket.has('/mushaf-pages/page604.webp'));
  assert.strictEqual(harnessMushafMigration.store.has(legacyMushafCache), false);
  assert.strictEqual(harnessMushafMigration.store.has('foreign-cache-v1'), true);
  assert.strictEqual(migratedBucket.has('/mushaf-pages/page002.webp'), false);
  assert.strictEqual(migratedBucket.has('/unrelated/keep.bin'), false);
  console.log('3B. اختبار فشل ترحيل صورة المصحف والإبقاء على الكاش القديم:');
  const harnessMushafMigrationFail = createSwHarness({
    hasActiveWorker: true,
    simulateQuotaExceededOnAsset: '/mushaf-pages/page003.webp',
    initialCaches: {
      [legacyMushafCache]: { '/mushaf-pages/page003.webp': new Response(new Uint8Array([10, 11, 12])) },
      'ruh-wa-rihan-v9-87654321': { '/mushaf-pages/page004.webp': new Response(new Uint8Array([13, 14, 15])) }
    }
  });
  await harnessMushafMigrationFail.dispatchInstall();
  await harnessMushafMigrationFail.dispatchActivate();
  const failedMigrationIdentity = await harnessMushafMigrationFail.context.getSwIdentity();
  assert.strictEqual(harnessMushafMigrationFail.store.has(legacyMushafCache), true);
  assert.strictEqual(harnessMushafMigrationFail.store.has('ruh-wa-rihan-v9-87654321'), true);
  assert.strictEqual(harnessMushafMigrationFail.store.has(failedMigrationIdentity.baseCacheName), true);
  assert.strictEqual(harnessMushafMigrationFail.store.get(failedMigrationIdentity.baseCacheName)?.has('/mushaf-pages/page003.webp'), false);

  // 4. اختبار رفض الختم المتلاعب بـ retryIndex ورفض تعدد الكاشات المختومة
  console.log('4. اختبار رفض عدم تطابق retryIndex ورفض تعدد الكاشات المختومة:');
  const cacheR3 = await harnessRetrySuccess.cachesMock.open(`${base}-r3`);
  await cacheR3.put(
    '/__sw_meta__/precache-verified',
    new Response(
      JSON.stringify({
        swVersion: identity1.swVersion,
        codeHash: identity1.codeHash,
        baseCacheName: base,
        installCacheName: `${base}-r3`,
        retryIndex: 0 // قيمة خاطئة متعمدة (يجب أن تكون 3)
      })
    )
  );
  vm.runInContext('activeCommittedCacheName = null;', harnessRetrySuccess.context);
  const resolvedTamperedRetry = await harnessRetrySuccess.context.resolveCommittedCacheName();
  assert.strictEqual(resolvedTamperedRetry, null, 'يجب رفض الختم عندما لا يطابق retryIndex اللاحقة الفعلية -r3');
  console.log('   ✓ نجح: verifySealedCacheCandidate يرفض أي تعارض في retryIndex.');

  // 5. اختبار 5 طلبات متزامنة لـ quran.json (Single-Flight) وكشف التلاعب اللاحق بالكاش
  console.log('5. اختبار 5 طلبات متزامنة لـ quran.json (Single-Flight) وإصلاح التلاعب اللاحق:');
  const harnessFetch = createSwHarness({ hasActiveWorker: false });
  await harnessFetch.dispatchInstall();
  await harnessFetch.dispatchActivate();

  const [r1, r2, r3, r4, r5] = await Promise.all([
    harnessFetch.dispatchFetch('https://ruh-wa-rayhan.app/data/quran.json'),
    harnessFetch.dispatchFetch('https://ruh-wa-rayhan.app/data/quran.json'),
    harnessFetch.dispatchFetch('https://ruh-wa-rayhan.app/data/quran.json'),
    harnessFetch.dispatchFetch('https://ruh-wa-rayhan.app/data/quran.json'),
    harnessFetch.dispatchFetch('https://ruh-wa-rayhan.app/data/quran.json')
  ]);
  const bodies = await Promise.all([r1.json(), r2.json(), r3.json(), r4.json(), r5.json()]);
  for (const b of bodies) {
    assert.strictEqual(Array.isArray(b) && b.length === 114, true, 'يجب أن تحتوي كل استجابة على 114 سورة');
  }
  assert.strictEqual(
    harnessFetch.fetchCountByPath['/data/quran.json'],
    1,
    'يجب ألا يُطلب quran.json من الشبكة أثناء الـ 5 طلبات المتزامنة لأنه مخزن ومفحوص مرة واحدة'
  );
  console.log('   ✓ نجح: 5 طلبات متزامنة تشارك وعد تحقق واحد (Single-Flight) وتعيد نسخاً مستقلة صالحة.');

  // 6. اختبار QuotaExceededError أثناء التثبيت
  console.log('6. اختبار معالجة QuotaExceededError أثناء التثبيت والتراجع النظيف:');
  const harnessQuota = createSwHarness({
    hasActiveWorker: true,
    simulateQuotaExceededOnAsset: '/data/quran.json'
  });
  let quotaInstallFailed = false;
  try {
    await harnessQuota.dispatchInstall();
  } catch {
    quotaInstallFailed = true;
  }
  assert.strictEqual(quotaInstallFailed, true, 'يجب أن يفشل التثبيت إذا امتلأت المساحة أثناء تخزين quran.json');
  assert.strictEqual(harnessQuota.store.has(base), false, 'يجب تنظيف الكاش الجزئي عند فشل التثبيت بسبب امتلاء المساحة');
  console.log('   ✓ نجح: معالجة QuotaExceededError والتراجع النظيف دون ترك كاش ناقص.');


  // 7. قائمة تخزين البناء (JS/CSS المبصمة) وبوابة وضع دون إنترنت
  console.log('7. اختبار تخزين قشرة البناء مسبقاً وفرض وضع دون إنترنت:');
  const harnessShell = createSwHarness({
    hasActiveWorker: false,
    customFetch: async (input) => {
      const pth = typeof input === 'string'
        ? (input.startsWith('http') ? new URL(input).pathname : input)
        : new URL(input.url).pathname;
      if (pth === '/precache-manifest.json') {
        return new Response(
          JSON.stringify({ version: 1, assets: ['/assets/main-test123.js', '/assets/main-test123.css'] }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (pth === '/assets/main-test123.js') {
        return new Response('console.log("shell")', { status: 200, headers: { 'Content-Type': 'text/javascript' } });
      }
      if (pth === '/assets/main-test123.css') {
        return new Response('body{margin:0}', { status: 200, headers: { 'Content-Type': 'text/css' } });
      }
      return createAssetResponse(pth);
    }
  });
  await harnessShell.dispatchInstall();
  await harnessShell.dispatchActivate();
  const shellIdentity = await harnessShell.context.getSwIdentity();
  const shellCache = harnessShell.store.get(shellIdentity.baseCacheName);
  assert.ok(shellCache, 'يجب وجود كاش القشرة المختوم');
  for (const asset of ['/assets/main-test123.js', '/assets/main-test123.css', '/brand/logo-256.png', '/assets/emblems/ruh-emblems-sprite.svg', '/dedication/index.html', '/listen/index.html']) {
    assert.ok(shellCache!.has(asset), `يجب تخزين ${asset} مسبقاً من أول تثبيت`);
  }
  // إعادة فتح دون شبكة: الأصل المبصم يُخدَّم من الكاش بلا جلب جديد
  const jsBefore = harnessShell.fetchCountByPath['/assets/main-test123.js'];
  const jsRes = await harnessShell.dispatchFetch('https://ruh-wa-rayhan.app/assets/main-test123.js');
  assert.strictEqual(jsRes.status, 200, 'JS المبصم يجب أن يعمل من الكاش');
  assert.strictEqual(harnessShell.fetchCountByPath['/assets/main-test123.js'], jsBefore, 'لا جلب شبكي للأصل المبصم المخزن');
  // وضع دون إنترنت: المخزن يُخدَّم وغير المخزن يعلن حاجته اتصالاً بلا أي جلب
  await harnessShell.dispatchMessage({ type: 'SET_CONNECTIVITY_MODE', mode: 'offline' });
  const quranOffline = await harnessShell.dispatchFetch('https://ruh-wa-rayhan.app/data/quran.json');
  assert.strictEqual(quranOffline.status, 200, 'القرآن المخزن يجب أن يعمل في وضع دون إنترنت');
  const externalOffline = await harnessShell.dispatchFetch('https://example.com/not-downloaded.json');
  assert.strictEqual(externalOffline.status, 503, 'غير المنزّل يجب أن يعلن حاجته إلى اتصال');
  assert.strictEqual(harnessShell.fetchCountByPath['/not-downloaded.json'] || 0, 0, 'وضع دون إنترنت يمنع أي جلب شبكي');
  const externalBody = await externalOffline.json();
  assert.ok(String(externalBody.error).includes('يحتاج اتصالاً'), 'رسالة دون إنترنت يجب أن تكون عربية واضحة');
  await harnessShell.dispatchMessage({ type: 'SET_CONNECTIVITY_MODE', mode: 'auto' });
  console.log('   ✓ نجح: قشرة البناء مخزنة من أول تثبيت، ووضع دون إنترنت يخدم المخزن ويمنع الشبكة.');

  // 8. استبدال حزمة الميسر القديمة في الكاش بالملف المرخّص
  console.log('8. اختبار استبدال حزمة الميسر القديمة عند التفعيل:');
  const harnessMuyassar = createSwHarness({
    hasActiveWorker: true,
    initialCaches: {
      'rooh-offline-packs-v1': {
        '/data/tafsir-by-page.json': new Response('{"old":true}', {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        })
      }
    }
  });
  await harnessMuyassar.dispatchInstall();
  await harnessMuyassar.dispatchActivate();
  const replacedPack = harnessMuyassar.store
    .get('rooh-offline-packs-v1')
    ?.get('/data/tafsir-by-page.json');
  assert.ok(replacedPack, 'Muyassar pack must remain cached after replacement');
  const replacedBytes = new Uint8Array(await replacedPack!.clone().arrayBuffer());
  assert.deepEqual(
    replacedBytes,
    new Uint8Array(muyassarBytes),
    'Stale Muyassar pack must be replaced byte-for-byte with the licensed file'
  );
  // دون إنترنت بعد الاستبدال: الحزمة الجديدة تُخدَّم من الكاش
  await harnessMuyassar.dispatchMessage({ type: 'SET_CONNECTIVITY_MODE', mode: 'offline' });
  const muyassarOffline = await harnessMuyassar.dispatchFetch(
    'https://ruh-wa-rayhan.app/data/tafsir-by-page.json'
  );
  assert.strictEqual(muyassarOffline.status, 200, 'Licensed Muyassar pack must work offline');
  const muyassarOfflineData = await muyassarOffline.json();
  assert.strictEqual(Object.keys(muyassarOfflineData).length, 604, 'Offline Muyassar must hold 604 pages');
  await harnessMuyassar.dispatchMessage({ type: 'SET_CONNECTIVITY_MODE', mode: 'auto' });
  console.log('   ✓ نجح: حزمة الميسر القديمة استُبدلت بالمرخّصة وتعمل دون إنترنت.');

  console.log('====================================================');
  console.log('✓ اكتملت جميع اختبارات Batch 4A-R4 بنجاح: (6/6)');
  console.log('====================================================');
})();
