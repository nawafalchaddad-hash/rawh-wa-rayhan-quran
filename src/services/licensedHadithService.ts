/**
 * حزم متون الحديث المرخصة القابلة للتنزيل إلى جهاز المستخدم.
 *
 * المصدر: Sanadset 650K بترخيص CC BY 4.0 لسبعة كتب، وسنن النسائي
 * الصغرى من Open-Hadith-Data بترخيص ODbL 1.0 + DbCL 1.0 بحزمة منفصلة.
 * الحزمة متون بترقيم مصدرها بلا أبواب ولا درجات؛ الدرجات والأبواب
 * بانتظار إذن أصحابها أو مصدر مرخّص. كتب التطبيق الحالية باقية كما هي
 * دون حذف، وهذه الحزم إضافة لا بديل مطابق لها.
 *
 * قابلية الإضافة والتطوير: كل حزمة ملف مستقل بصيغة schemaVersion 1
 * فيه طبقات معلنة (layers): matn متاحة الآن، وchapters وgrades
 * بحالة pending-permission. عند وصول إذن أو مصدر مرخّص تضاف الطبقة
 * الجديدة ملفاً مستقلاً مربوطاً برقم المصدر (n) أو داخل الحزمة
 * بإصدار schema أعلى، دون تغيير المتون ودون إعادة بناء الواجهة:
 * القارئ يعرض ما في الطبقات المتاحة ويعلن ما هو بانتظار الإذن.
 * كذلك يمكن إضافة كتاب أو مصدر جديد بسجل في LICENSED_HADITH_BOOKS
 * وحزمة في مدير التنزيل، دون لمس بقية الحزم.
 */
import { gunzipSync } from 'fflate';

export const LICENSED_HADITH_CACHE_NAME = 'rooh-licensed-hadith-v1';

export const LICENSED_HADITH_BASE_URL =
  'https://raw.githubusercontent.com/nawafalchaddad-hash/rawh-wa-rayhan-quran/cleanup/public-release/data/hadith-licensed';

export type LicensedHadithBookId =
  | 'bukhari'
  | 'muslim'
  | 'abu-dawud'
  | 'tirmidhi'
  | 'nasai'
  | 'ibn-majah'
  | 'malik'
  | 'ahmad';

export interface LicensedHadithSource {
  id: string;
  name: string;
  authors: string;
  doi: string | null;
  version: string;
  url: string;
  license: string;
  licenseUrl: string;
  attribution: string;
  changes: string;
  sourceFileSha256: string | null;
}

export interface LicensedHadithLayer {
  status: 'available' | 'pending-permission';
  sourceId?: string;
  note?: string;
}

export interface LicensedHadithRecord {
  /** رقم الحديث في مصدر الحزمة، لا يطابق ترقيم كتب التطبيق الحالية */
  n: number;
  /** النص الكامل (السند والمتن) كما في المصدر بعد حذف وسومه */
  text: string;
  /** المتن كما قسمه المصدر آلياً إن وجد، وقد يبدأ أحياناً من وسط الجملة */
  matn?: string;
  /** طبقة مستقبلية: الباب عند وصول إذن أو مصدر مرخّص */
  chapter?: string;
  /** طبقة مستقبلية: الدرجة عند وصول إذن أو مصدر مرخّص */
  grade?: string;
}

export interface LicensedHadithPack {
  schemaVersion: number;
  book: { id: string; titleAr: string; sourceBookName: string; recordCount: number };
  source: LicensedHadithSource;
  layers: Record<string, LicensedHadithLayer>;
  numbering: string;
  records: LicensedHadithRecord[];
}

export const LICENSED_HADITH_BOOKS: { id: LicensedHadithBookId; titleAr: string }[] = [
  { id: 'bukhari', titleAr: 'صحيح البخاري' },
  { id: 'muslim', titleAr: 'صحيح مسلم' },
  { id: 'abu-dawud', titleAr: 'سنن أبي داود' },
  { id: 'tirmidhi', titleAr: 'جامع الترمذي' },
  { id: 'nasai', titleAr: 'سنن النسائي الصغرى' },
  { id: 'ibn-majah', titleAr: 'سنن ابن ماجه' },
  { id: 'malik', titleAr: 'موطأ مالك' },
  { id: 'ahmad', titleAr: 'مسند أحمد' },
];

export function licensedHadithPackUrl(bookId: LicensedHadithBookId): string {
  return `${LICENSED_HADITH_BASE_URL}/${bookId}.json.gz.b64`;
}

const memoryCache = new Map<LicensedHadithBookId, LicensedHadithPack>();

function decodePack(base64Text: string): LicensedHadithPack {
  const binary = atob(base64Text.replace(/\s+/g, ''));
  const gz = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) gz[i] = binary.charCodeAt(i);
  const pack = JSON.parse(new TextDecoder().decode(gunzipSync(gz))) as LicensedHadithPack;
  if (!pack || !Array.isArray(pack.records) || pack.records.length === 0) {
    throw new Error('حزمة متون فارغة أو غير سليمة');
  }
  return pack;
}

/**
 * قراءة حزمة منزّلة من كاش الجهاز أولاً (تعمل دون إنترنت بعد التنزيل)،
 * ولا تُجلب من الشبكة إلا إن لم تكن منزّلة. لا تنزيل تلقائياً هنا:
 * التنزيل بموافقة المستخدم من مدير التنزيل بعد بيان الحجم.
 */
export async function loadLicensedHadithPack(
  bookId: LicensedHadithBookId,
  signal?: AbortSignal
): Promise<{ pack: LicensedHadithPack; fromDeviceCache: boolean }> {
  const cached = memoryCache.get(bookId);
  if (cached) return { pack: cached, fromDeviceCache: true };

  const url = licensedHadithPackUrl(bookId);
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const hit = await (await window.caches.open(LICENSED_HADITH_CACHE_NAME)).match(url);
      if (hit && hit.ok) {
        const pack = decodePack(await hit.text());
        memoryCache.set(bookId, pack);
        return { pack, fromDeviceCache: true };
      }
    } catch {
      // يتعذر فحص الكاش: نكمل بالجلب إن توفرت الشبكة
    }
  }

  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const pack = decodePack(await response.text());
  memoryCache.set(bookId, pack);
  return { pack, fromDeviceCache: false };
}

export async function isLicensedHadithPackDownloaded(
  bookId: LicensedHadithBookId
): Promise<boolean> {
  if (typeof window === 'undefined' || !('caches' in window)) return false;
  try {
    const hit = await (await window.caches.open(LICENSED_HADITH_CACHE_NAME)).match(
      licensedHadithPackUrl(bookId)
    );
    return Boolean(hit && hit.ok);
  } catch {
    return false;
  }
}
