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
 *
 * حزمة مسند أحمد (6,293,510 بايت) مقسمة إلى ثمانية أجزاء نصية
 * متتابعة ahmad.json.gz.b64.part-01 … part-08 لأن دفع الملف الواحد
 * رُفض لضخامته. التطبيق يجمع الأجزاء بترتيبها ويتحقق من بصمة
 * SHA-256 لكل جزء ومن بصمة الملف الكامل المجموع قبل فكّه، فلا
 * يتغير محتوى الحزمة ولا لفظ أي حديث.
 */
import { gunzipSync } from 'fflate';
import {
  fetchRepoData,
  matchRepoDataCache,
  repoDataUrl,
} from './repoDataSource';
import { CANONICAL_BOOKS, HadithBookId } from '../data/canonicalHadiths';
import {
  cleanHadithDisplayText,
  normalizeArabicForSearch,
} from '../utils/arabicSearchNormalize';

export const LICENSED_HADITH_CACHE_NAME = 'rooh-licensed-hadith-v1';

export const LICENSED_HADITH_BASE_URL = repoDataUrl('data/hadith-licensed');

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

export interface LicensedHadithPackPart {
  fileName: string;
  sizeBytes: number;
  sha256: string;
}

/**
 * أجزاء الحزم المقسمة لضخامتها، بترتيب الجمع. مسند أحمد وحده مقسم:
 * ثمانية أجزاء مجموعها 6,293,510 بايت، وبصمة الملف الكامل بعد
 * الجمع في LICENSED_HADITH_ASSEMBLED_SHA256.
 */
export const LICENSED_HADITH_PACK_PARTS: Partial<
  Record<LicensedHadithBookId, LicensedHadithPackPart[]>
> = {
  ahmad: [
    { fileName: 'ahmad.json.gz.b64.part-01', sizeBytes: 786689, sha256: '7b95388ff96c562063db30a5b5567b389254a22d6a42bdf076bd60f4efad3311' },
    { fileName: 'ahmad.json.gz.b64.part-02', sizeBytes: 786689, sha256: 'dac9bf797f520a96e84afce5c136f17073d40d8e0bc4c3a7746118949e111b31' },
    { fileName: 'ahmad.json.gz.b64.part-03', sizeBytes: 786689, sha256: '6a766778b005d89ce79574637d895222112c323fed9f8a8038b8d8db8f52ff89' },
    { fileName: 'ahmad.json.gz.b64.part-04', sizeBytes: 786689, sha256: '393c99f785912ffa49400cf70e28f60260a0c6effd41a930e22f10f2390a8e5d' },
    { fileName: 'ahmad.json.gz.b64.part-05', sizeBytes: 786689, sha256: 'ba0a28040dc9ceca99e45675c630fca1020ddbd6610947bef3b885dd177da8d6' },
    { fileName: 'ahmad.json.gz.b64.part-06', sizeBytes: 786689, sha256: '7493387c560bb24ef119e6dab7ecdaeb533bd3066cdfe2397094212682d4d239' },
    { fileName: 'ahmad.json.gz.b64.part-07', sizeBytes: 786689, sha256: 'aeded191ddcfb7d1341a40b55a02b8262992bb9c4ea22e54764a7d5840c98df2' },
    { fileName: 'ahmad.json.gz.b64.part-08', sizeBytes: 786687, sha256: '9a85cacc51c619cddbc3c2b965c5d531b7aa9eae89e22041f89acb0ad317b352' },
  ],
};

/** بصمة SHA-256 للملف الكامل بعد جمع أجزائه، للحزم المقسمة. */
export const LICENSED_HADITH_ASSEMBLED_SHA256: Partial<
  Record<LicensedHadithBookId, string>
> = {
  ahmad: '9d83bcf771bd15307ed1ee7b02ad9da4d704df52ff5c19301b81d197d4922a6a',
};

/** رابط ملف الحزمة الواحد؛ للحزم المقسمة استخدم licensedHadithPackUrls. */
export function licensedHadithPackUrl(bookId: LicensedHadithBookId): string {
  return `${LICENSED_HADITH_BASE_URL}/${bookId}.json.gz.b64`;
}

/** روابط ملفات الحزمة بترتيب الجمع: ملف واحد، أو أجزاء مسند أحمد الثمانية. */
export function licensedHadithPackUrls(bookId: LicensedHadithBookId): string[] {
  const parts = LICENSED_HADITH_PACK_PARTS[bookId];
  if (!parts) return [licensedHadithPackUrl(bookId)];
  return parts.map((part) => `${LICENSED_HADITH_BASE_URL}/${part.fileName}`);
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

async function sha256HexText(text: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(text) as BufferSource
  );
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * جمع أجزاء الحزمة بترتيبها والتحقق من بصمة كل جزء ومن بصمة الملف
 * الكامل المجموع قبل فكّ base64/gzip، فلا تُقرأ حزمة ناقصة أو مبدلة
 * الأجزاء. للحزم غير المقسمة نص واحد كما كان.
 */
async function assembleAndDecodePack(
  bookId: LicensedHadithBookId,
  partTexts: string[]
): Promise<LicensedHadithPack> {
  const parts = LICENSED_HADITH_PACK_PARTS[bookId];
  if (parts) {
    if (partTexts.length !== parts.length) {
      throw new Error(`حزمة متون ناقصة الأجزاء: ${partTexts.length}/${parts.length}`);
    }
    for (let i = 0; i < parts.length; i++) {
      if ((await sha256HexText(partTexts[i])) !== parts[i].sha256) {
        throw new Error(`بصمة غير مطابقة لجزء الحزمة ${parts[i].fileName}`);
      }
    }
  }
  const assembled = partTexts.join('');
  const assembledSha256 = LICENSED_HADITH_ASSEMBLED_SHA256[bookId];
  if (assembledSha256 && (await sha256HexText(assembled)) !== assembledSha256) {
    throw new Error('بصمة الحزمة الكاملة بعد جمع أجزائها غير مطابقة');
  }
  return decodePack(assembled);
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

  const urls = licensedHadithPackUrls(bookId);
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const cache = await window.caches.open(LICENSED_HADITH_CACHE_NAME);
      const hits = await Promise.all(urls.map((url) => matchRepoDataCache(cache, url)));
      if (hits.every((hit) => hit && hit.ok)) {
        const pack = await assembleAndDecodePack(
          bookId,
          await Promise.all(hits.map((hit) => hit!.text()))
        );
        memoryCache.set(bookId, pack);
        return { pack, fromDeviceCache: true };
      }
    } catch {
      // يتعذر فحص الكاش أو التحقق منه: نكمل بالجلب إن توفرت الشبكة
    }
  }

  const partTexts = await Promise.all(
    urls.map((url) =>
      fetchRepoData(url, (response) => response.text(), {
        signal,
        label: 'حزمة متون الحديث المرخصة',
      })
    )
  );
  const pack = await assembleAndDecodePack(bookId, partTexts);
  memoryCache.set(bookId, pack);
  return { pack, fromDeviceCache: false };
}


/** ربط معرف كتاب التطبيق بمعرف حزمته المرخصة. */
export const CANONICAL_TO_LICENSED_BOOK: Record<HadithBookId, LicensedHadithBookId> = {
  bukhari: 'bukhari',
  muslim: 'muslim',
  abudawud: 'abu-dawud',
  tirmidhi: 'tirmidhi',
  nasai: 'nasai',
  ibnmajah: 'ibn-majah',
  malik: 'malik',
  ahmad: 'ahmad',
};

export interface LicensedHadithSearchResult {
  bookId: HadithBookId;
  bookNameAr: string;
  shortNameAr: string;
  /** رقم الحديث بترقيم مصدر الحزمة المرخصة. */
  hadithNumber: number;
  excerpt: string;
  score: number;
}

/**
 * بحث عبر متون الحزم المرخصة الثمانية وحدها، بعد فصل طبقات
 * الحديث القديمة المعلّقة عن التوزيع. لا درجة ولا باب في
 * النتيجة لأن الحزم متون بترقيم مصدرها. الحزم تُقرأ من كاش
 * الجهاز إن نُزّلت، وتُجلب عند أول بحث صريح من المستخدم مع
 * إعلان التقدم، ثم تبقى في ذاكرة الجلسة.
 */
export async function searchLicensedHadithBooks(
  rawQuery: string,
  options?: {
    signal?: AbortSignal;
    maxResults?: number;
    onProgress?: (loadedBooks: number, totalBooks: number) => void;
    loadPack?: (
      bookId: LicensedHadithBookId,
      signal?: AbortSignal
    ) => Promise<{ pack: LicensedHadithPack }>;
  }
): Promise<{
  results: LicensedHadithSearchResult[];
  totalMatches: number;
  failedBooks: HadithBookId[];
}> {
  const normQuery = normalizeArabicForSearch(rawQuery);
  if (!normQuery) return { results: [], totalMatches: 0, failedBooks: [] };
  const tokens = normQuery.split(' ').filter(Boolean);
  const isPureNumber = /^\d+$/.test(normQuery);
  const maxResults = options?.maxResults ?? 150;
  const loadPack = options?.loadPack ?? loadLicensedHadithPack;
  const allMatches: LicensedHadithSearchResult[] = [];
  const failedBooks: HadithBookId[] = [];
  let loadedCount = 0;

  for (let start = 0; start < CANONICAL_BOOKS.length; start += 2) {
    if (options?.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    const batch = CANONICAL_BOOKS.slice(start, start + 2);
    const batchResults = await Promise.all(
      batch.map(async (bookMeta, idxInBatch) => {
        const bookOrder = start + idxInBatch;
        try {
          const { pack } = await loadPack(
            CANONICAL_TO_LICENSED_BOOK[bookMeta.id],
            options?.signal
          );
          loadedCount += 1;
          options?.onProgress?.(loadedCount, CANONICAL_BOOKS.length);
          return { bookMeta, bookOrder, pack };
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') throw err;
          failedBooks.push(bookMeta.id);
          loadedCount += 1;
          options?.onProgress?.(loadedCount, CANONICAL_BOOKS.length);
          return { bookMeta, bookOrder, pack: null };
        }
      })
    );

    for (const { bookMeta, bookOrder, pack } of batchResults) {
      if (!pack) continue;
      const normBookName = normalizeArabicForSearch(
        `${bookMeta.nameAr} ${bookMeta.shortNameAr}`
      );
      for (const rec of pack.records) {
        const numStr = String(rec.n);
        let score = 0;
        if (isPureNumber) {
          if (numStr === normQuery) score = 1000 - bookOrder * 5;
          else if (numStr.startsWith(normQuery)) score = 600 - bookOrder * 5;
          else continue;
        } else {
          const normText = normalizeArabicForSearch(rec.text);
          const combined = `${normText} ${normBookName} ${numStr}`;
          if (!tokens.every((tk) => combined.includes(tk))) continue;
          score = normText.includes(normQuery) ? 500 : 280;
          score -= bookOrder * 4;
        }
        allMatches.push({
          bookId: bookMeta.id,
          bookNameAr: bookMeta.nameAr,
          shortNameAr: bookMeta.shortNameAr,
          hadithNumber: rec.n,
          excerpt: cleanHadithDisplayText(rec.text).slice(0, 220),
          score,
        });
      }
    }
  }

  allMatches.sort((a, b) => b.score - a.score);
  return {
    results: allMatches.slice(0, maxResults),
    totalMatches: allMatches.length,
    failedBooks,
  };
}
