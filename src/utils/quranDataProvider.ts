/**
 * مزوّد أحادي موحّد لقراءة وتخزين بيانات القرآن الكريم (quran.json)
 * يضمن عدم تحميل الملف أو تحليله في الذاكرة أكثر من مرة واحدة في كامل التطبيق
 *
 * الخطوة 8: حالات التحميل/النجاح/الخطأ مميزة صراحة؛ عند الفشل يُرفع خطأ
 * صريح ولا تُعاد قائمة فارغة كأنها مصحف صالح، وإعادة المحاولة ممكنة.
 * نص القرآن وبياناته لا تُمسّ هنا إطلاقاً.
 */

import { QuranSurah } from '../types/quran';

export type QuranLoadState = 'idle' | 'loading' | 'success' | 'error';

let quranLoadPromise: Promise<QuranSurah[]> | null = null;
let quranMemoryCache: QuranSurah[] | null = null;
let quranLoadState: QuranLoadState = 'idle';
let quranLoadError: Error | null = null;

/** حالة تحميل بيانات المصحف الحالية: خامل/جارٍ/نجاح/خطأ */
export function getQuranLoadState(): QuranLoadState {
  return quranLoadState;
}

/** آخر خطأ تحميل إن وجد، لعرض سببه صراحة بدل الصمت */
export function getQuranLoadError(): Error | null {
  return quranLoadError;
}

/**
 * جلب بيانات القرآن الكريم كاملة (114 سورة، 6236 آية)
 * عبر نمط Singleton Promise Cache الموحد.
 * عند الفشل يرفض الوعد بخطأ صريح (لا قائمة فارغة)،
 * ويُصفَّر الوعد لتكون إعادة المحاولة ممكنة بعد عودة الشبكة.
 */
export function getUnifiedQuranData(): Promise<QuranSurah[]> {
  if (quranMemoryCache) {
    return Promise.resolve(quranMemoryCache);
  }

  if (!quranLoadPromise) {
    quranLoadState = 'loading';
    quranLoadError = null;
    quranLoadPromise = fetch('/data/quran.json')
      .then((res) => {
        if (!res.ok) {
          throw new Error('تعذّر تحميل بيانات المصحف');
        }
        return res.json() as Promise<QuranSurah[]>;
      })
      .then((data) => {
        if (!Array.isArray(data) || data.length === 0) {
          throw new Error('تعذّر تحميل بيانات المصحف');
        }
        quranMemoryCache = data;
        quranLoadState = 'success';
        quranLoadError = null;
        return data;
      })
      .catch((err) => {
        // إعادة تهيئة الوعد للسماح بإعادة المحاولة عند حدوث خطأ شبكة
        quranLoadPromise = null;
        quranLoadState = 'error';
        quranLoadError = new Error('تعذّر تحميل بيانات المصحف');
        console.error('[QuranDataProvider] خطأ في تحميل بيانات القرآن:', err);
        throw quranLoadError;
      });
  }

  return quranLoadPromise;
}

/**
 * فحص ما إذا كانت بيانات القرآن محملة مسبقاً في الذاكرة
 */
export function isQuranDataLoaded(): boolean {
  return quranMemoryCache !== null && quranMemoryCache.length > 0;
}

/**
 * قراءة البيانات المتوفرة في الكاش فورياً دون انتظار غير متزامن
 */
export function getQuranDataSync(): QuranSurah[] | null {
  return quranMemoryCache;
}
