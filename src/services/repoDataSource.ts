/**
 * مصدر بيانات المستودع المثبّت (الخطوة 3 من إصلاح موانع الدمج،
 * 2026-12-15).
 *
 * كل بيانات التطبيق البعيدة المخزنة في مستودع «روح وريحان» نفسه
 * (كتب الحديث، بيانات مركز تفسير، حزم الحديث المرخصة، ملفات
 * الأذان) تُجلب من التزام ثابت لا يتغير، لا من فرع عمل متحرك،
 * حتى لا تنكسر الروابط عند حذف فرع العمل أو تغييره بعد الدمج،
 * وحتى تكون البيانات المقروءة هي نفسها الموثقة ببصماتها في
 * سجل المصادر data/manifest.json.
 *
 * الالتزام المثبّت هو رأس فرع العمل عند اكتمال خط الأساس
 * والاختبارات 6/6 وCI الأخضر والشعار الشفاف ونسخة الأصل
 * التاريخية (2026-12-15). عند تغيير أي ملف بيانات مستقبلاً
 * يُحدَّث هذا الالتزام وبصمات السجل معاً في خطوة واحدة موثقة،
 * ولا يُغيَّر أحدهما دون الآخر.
 *
 * رابط فرع العمل القديم باقٍ هنا لغرض واحد فقط: قراءة مفاتيح
 * Cache Storage التي نُزّلت قبل التثبيت وترحيلها إلى المفتاح
 * المثبّت، فلا يفقد المستخدم حزماً منزلة على جهازه. لا يُجلب
 * من رابط الفرع شيء أبداً بعد التثبيت.
 */
export const REPO_DATA_COMMIT =
  '3dfc06df265fea894500ff38f360439d6d485fb5';

export const REPO_DATA_BASE_URL =
  `https://raw.githubusercontent.com/nawafalchaddad-hash/rawh-wa-rayhan-quran/${REPO_DATA_COMMIT}`;

/** لمفاتيح الكاش القديمة فقط؛ لا يُجلب منه أبداً. */
const LEGACY_REPO_DATA_BASE_URL =
  'https://raw.githubusercontent.com/nawafalchaddad-hash/rawh-wa-rayhan-quran/cleanup/public-release';

/** مهلة جلب ملف بيانات واحد؛ سخية لأكبر الملفات على اتصال ضعيف. */
export const REPO_DATA_FETCH_TIMEOUT_MS = 60_000;

export function repoDataUrl(path: string): string {
  return `${REPO_DATA_BASE_URL}/${path.replace(/^\/+/, '')}`;
}

/** مفتاح الكاش القديم المقابل لرابط مثبّت، أو null لغير روابط المستودع. */
export function legacyRepoDataCacheUrl(url: string): string | null {
  if (!url.startsWith(`${REPO_DATA_BASE_URL}/`)) return null;
  return LEGACY_REPO_DATA_BASE_URL + url.slice(REPO_DATA_BASE_URL.length);
}

/**
 * قراءة من الكاش بالمفتاح المثبّت، فإن غاب فبالمفتاح القديم
 * (رابط فرع العمل) مع ترحيل النسخة إلى المفتاح المثبّت، فتبقى
 * الحزم المنزلة قبل التثبيت مقروءة دون إنترنت ولا تُعاد تنزيلاً.
 */
export async function matchRepoDataCache(
  cache: Cache,
  url: string
): Promise<Response | undefined> {
  const hit = await cache.match(url);
  if (hit && hit.ok) return hit;
  const legacyUrl = legacyRepoDataCacheUrl(url);
  if (!legacyUrl) return hit;
  const legacyHit = await cache.match(legacyUrl);
  if (!legacyHit || !legacyHit.ok) return hit;
  try {
    await cache.put(url, legacyHit.clone());
  } catch {
    // الترحيل تحسين؛ النسخة القديمة نفسها تُقرأ كما هي
  }
  return legacyHit;
}

/** حذف مفتاحي الكاش المثبّت والقديم معاً حتى لا تبقى نسخة يتيمة. */
export async function deleteRepoDataCache(
  cache: Cache,
  url: string
): Promise<void> {
  await cache.delete(url);
  const legacyUrl = legacyRepoDataCacheUrl(url);
  if (legacyUrl) await cache.delete(legacyUrl);
}

export interface RepoDataFetchOptions {
  signal?: AbortSignal;
  mode?: RequestMode;
  cache?: RequestCache;
  timeoutMs?: number;
  /** اسم المحتوى لرسالة الخطأ العربية، مثل «بيانات التفسير». */
  label?: string;
}

/**
 * جلب ملف بيانات بمهلة محددة تشمل قراءة جسم الرد، مع إلغاء
 * خارجي محترم كما هو. عند فشل الشبكة أو انتهاء المهلة أو رد
 * غير ناجح تُرمى رسالة عربية واضحة تقول إنه لا نسخة محلية
 * متاحة لهذا المحتوى؛ فالمستدعي يفحص الكاش المحلي أولاً
 * دائماً، ولا يصل إلى هنا إلا عند غيابه.
 */
export async function fetchRepoData<T>(
  url: string,
  read: (response: Response) => Promise<T>,
  options: RepoDataFetchOptions = {}
): Promise<T> {
  const label = options.label ?? 'البيانات';
  const timeoutMs = options.timeoutMs ?? REPO_DATA_FETCH_TIMEOUT_MS;
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onExternalAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) controller.abort();
    else options.signal.addEventListener('abort', onExternalAbort, { once: true });
  }
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      mode: options.mode,
      cache: options.cache,
    });
    if (!response.ok) {
      throw new Error(
        `تعذّر تحميل ${label} حالياً (${response.status})، ولا نسخة محلية متاحة لهذا المحتوى على جهازك. تحقق من الاتصال ثم أعد المحاولة.`
      );
    }
    return await read(response);
  } catch (err) {
    if (options.signal?.aborted) throw err;
    if (timedOut) {
      throw new Error(
        `انتهت مهلة تحميل ${label} حالياً، ولا نسخة محلية متاحة لهذا المحتوى على جهازك. تحقق من الاتصال ثم أعد المحاولة.`
      );
    }
    if (err instanceof Error && err.message.startsWith('تعذّر تحميل')) throw err;
    throw new Error(
      `تعذّر تحميل ${label} حالياً، ولا نسخة محلية متاحة لهذا المحتوى على جهازك. تحقق من الاتصال ثم أعد المحاولة.`
    );
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', onExternalAbort);
  }
}
