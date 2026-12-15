/**
 * محرك البحث الإسلامي الموحد (Unified Islamic Search Service)
 * يدعم:
 * 1. التطبيع المحافظ الافتراضي (Conservative Normalization)
 * 2. التطبيع المرن التقريبي الاختياري (Flexible Normalization)
 * 3. المعالجة المجزأة بميزانية زمنية (8-12ms) وآلية التخلي Yielding
 * 4. إلغاء الاستعلامات القديمة المتأخرة عبر Active Query Sequence ID
 * 5. كاش ذاكرة LRU لآخر 25 استعلاماً
 * 6. مخرجات نمطية صارمة متوافقة مع Strongly Typed Navigation
 */

import { SearchDomain, UnifiedSearchResultItem } from '../types/searchNavigation';
import { getUnifiedQuranData } from '../utils/quranDataProvider';
import { CANONICAL_HADITHS } from '../data/canonicalHadiths';
import { QURAN_LEXICON_DATABASE } from '../utils/quranLexicon';
import { AZKAR_DATA } from '../data/azkar';
import { SEERAH_DATA } from '../data/seerah';

/**
 * 1. التطبيع المحافظ الافتراضي (Conservative Normalization)
 * - يزيل التشكيل وعلامات الضبط القرآني
 * - يزيل التطويل (الكشيدة)
 * - يوحد أشكال الألف فقط ([إأآٱ] -> ا)
 * - يحفظ التاء المربوطة (ة) ولا يحولها إلى هاء
 * - يحفظ الألف المقصورة (ى) ولا يحولها إلى ياء
 * - يحفظ الهمزات المتنوعة دون دمج
 */
export function normalizeArabicConservative(text: string): string {
  if (!text) return '';
  return text
    // إزالة التشكيل القرآني وعلامات الوقف والتجويد
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    // إزالة التطويل (الكشيدة)
    .replace(/\u0640/g, '')
    // توحيد الألفات فقط
    .replace(/[إأآٱ]/g, 'ا')
    // تنظيف المسافات الزائدة
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 2. التطبيع المرن التقريبي (Flexible Normalization)
 * يُفعل فقط عند طلب المستخدم الصريح للمطابقة التقريبية
 */
export function normalizeArabicFlexible(text: string): string {
  if (!text) return '';
  return normalizeArabicConservative(text)
    // تقريب التاء المربوطة إلى الهاء
    .replace(/ة/g, 'ه')
    // تقريب الألف المقصورة إلى الياء
    .replace(/ى/g, 'ي')
    // تقريب الهمزات المركبة
    .replace(/[ؤئ]/g, 'ء');
}

/**
 * الخطوة 19: الألف الخنجرية (ٰ) في الرسم العثماني تقوم مقام الألف
 * (ٱلْعَٰلَمِينَ = العالمين) لكنها في مواضع أخرى زائدة رسماً
 * (ٱلرَّحْمَٰنِ = الرحمن). لذلك تُطابَق الصيغتان معاً: حذفها
 * وتحويلها ألفاً، فلا يفوت البحث لفظٌ بسببهما.
 */
export function normalizeArabicDaggerAlif(text: string): string {
  if (!text) return '';
  // وٰ في الرسم العثماني تقابل الألف (ٱلصَّلَوٰة = الصلاة)
  return normalizeArabicConservative(
    text.replace(/و\u0670/g, 'ا').replace(/\u0670/g, 'ا')
  );
}

function matchesConservative(text: string, queryNorm: string, queryDaggerNorm: string): boolean {
  return (
    normalizeArabicConservative(text).includes(queryNorm) ||
    normalizeArabicDaggerAlif(text).includes(queryDaggerNorm)
  );
}

function matchesFlexible(text: string, queryFlexNorm: string, queryDaggerFlexNorm: string): boolean {
  return (
    normalizeArabicFlexible(text).includes(queryFlexNorm) ||
    normalizeArabicFlexible(normalizeArabicDaggerAlif(text)).includes(queryDaggerFlexNorm)
  );
}

/**
 * آلية التخلي عن المعالج الرئيسي (Yielding)
 * تسمح للواجهة بالاستجابة للأحداث والرسم بين دفعات المعالجة
 */
function yieldToMainThread(): Promise<void> {
  if (typeof window !== 'undefined' && 'scheduler' in window && 'yield' in (window as any).scheduler) {
    return (window as any).scheduler.yield();
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}

// ذاكرة تخزين مؤقتة LRU لآخر 25 استعلاماً
interface CacheEntry {
  readonly results: UnifiedSearchResultItem[];
  readonly timestamp: number;
}
const searchLruCache = new Map<string, CacheEntry>();
const MAX_CACHE_ENTRIES = 25;

// معرّف تسلسلي تصاعدي للتحكم في إلغاء الاستعلامات المتأخرة
let currentSequenceId = 0;

// كاش التفسير الميسر في الذاكرة لمنع تكرار القراءة
let tafsirPagesCache: Record<string, any[]> | null = null;
async function getTafsirPages(): Promise<Record<string, any[]>> {
  if (tafsirPagesCache) return tafsirPagesCache;
  try {
    const res = await fetch('/data/tafsir-by-page.json');
    if (res.ok) {
      const data = await res.json();
      tafsirPagesCache = data;
      return data;
    }
  } catch (err) {
    console.error('[UnifiedSearch] فشل قراءة التفسير الميسر:', err);
  }
  return {};
}

export interface SearchOptions {
  domain?: SearchDomain | 'all';
  allowFlexible?: boolean;
  maxResults?: number;
}

/**
 * دالة البحث الإسلامي الموحد الرئيسية
 */
export async function searchUnifiedIslamicContent(
  query: string,
  options: SearchOptions = {}
): Promise<{ results: UnifiedSearchResultItem[]; executionTimeMs: number; isCancelled: boolean; quranLoadError?: string }> {
  const startTime = performance.now();
  const trimmed = query.trim();

  if (!trimmed || trimmed.length < 2) {
    return { results: [], executionTimeMs: 0, isCancelled: false };
  }

  const activeDomain = options.domain || 'all';
  const allowFlexible = !!options.allowFlexible;
  const maxResults = options.maxResults || 40;

  const cacheKey = `${trimmed}::${activeDomain}::${allowFlexible}::${maxResults}`;
  if (searchLruCache.has(cacheKey)) {
    const cached = searchLruCache.get(cacheKey)!;
    return {
      results: cached.results,
      executionTimeMs: Math.round((performance.now() - startTime) * 100) / 100,
      isCancelled: false
    };
  }

  // زيادة معرف التسلسل للاستعلام الجديد
  const thisQuerySequenceId = ++currentSequenceId;

  const normConservativeQuery = normalizeArabicConservative(trimmed);
  const normDaggerQuery = normalizeArabicDaggerAlif(trimmed);
  const normFlexibleQuery = allowFlexible ? normalizeArabicFlexible(trimmed) : '';
  const normDaggerFlexibleQuery = allowFlexible
    ? normalizeArabicFlexible(normDaggerQuery)
    : '';

  // الخطوة 19: حصص نطاقات عند البحث الشامل حتى لا يملأ القرآن
  // وحده سقف النتائج فيحرم التفسير والحديث وبقية النطاقات.
  const domainQuotas: Record<string, number> =
    activeDomain === 'all'
      ? {
          quran: Math.max(1, Math.round(maxResults * 0.35)),
          tafsir: Math.max(1, Math.round(maxResults * 0.2)),
          hadith: Math.max(1, Math.round(maxResults * 0.15)),
          lexicon: Math.max(1, Math.round(maxResults * 0.1)),
          azkar: Math.max(1, Math.round(maxResults * 0.1)),
          seerah: Math.max(1, Math.round(maxResults * 0.1))
        }
      : {};
  const reachedQuota = (domain: string): boolean =>
    activeDomain === 'all'
      ? conservativeResults.filter((r) => r.domain === domain).length >=
        (domainQuotas[domain] ?? maxResults)
      : conservativeResults.length >= maxResults;

  const conservativeResults: UnifiedSearchResultItem[] = [];
  const flexibleResults: UnifiedSearchResultItem[] = [];

  // ميزانية زمنية للدفعة: 10 ملي ثانية كحد أقصى
  const CHUNK_BUDGET_MS = 10;
  let chunkStartTime = performance.now();

  // 1. البحث في القرآن الكريم
  let quranLoadError: string | undefined;
  if (activeDomain === 'all' || activeDomain === 'quran') {
   try {
    const surahs = await getUnifiedQuranData();
    if (thisQuerySequenceId !== currentSequenceId) {
      return { results: [], executionTimeMs: 0, isCancelled: true };
    }

    for (const surah of surahs) {
      if (!surah.ayahs) continue;

      for (const ayah of surah.ayahs) {
        // فحص ميزانية الوقت والتخلي عن المعالج
        if (performance.now() - chunkStartTime > CHUNK_BUDGET_MS) {
          await yieldToMainThread();
          chunkStartTime = performance.now();
          if (thisQuerySequenceId !== currentSequenceId) {
            return { results: [], executionTimeMs: 0, isCancelled: true };
          }
        }

        if (matchesConservative(ayah.text, normConservativeQuery, normDaggerQuery)) {
          conservativeResults.push({
            id: `quran_${surah.number}_${ayah.number}`,
            domain: 'quran',
            title: `سورة ${surah.name} • الآية ${ayah.number}`,
            subtitle: `الصفحة ${ayah.page} • الجزء ${ayah.juz}`,
            snippet: ayah.text,
            matchType: 'conservative',
            badgeText: 'القرآن الكريم',
            navigationPayload: {
              domain: 'quran',
              querySnapshot: trimmed,
              pageNumber: ayah.page,
              surahNumber: surah.number,
              ayahNumber: ayah.number,
              highlightAyahId: `ayah_${surah.number}_${ayah.number}`
            }
          });
        } else if (allowFlexible && normFlexibleQuery) {
          if (matchesFlexible(ayah.text, normFlexibleQuery, normDaggerFlexibleQuery)) {
            flexibleResults.push({
              id: `quran_${surah.number}_${ayah.number}_flex`,
              domain: 'quran',
              title: `سورة ${surah.name} • الآية ${ayah.number}`,
              subtitle: `الصفحة ${ayah.page} • الجزء ${ayah.juz} (مطابقة تقريبية)`,
              snippet: ayah.text,
              matchType: 'flexible',
              badgeText: 'القرآن الكريم • مرن',
              navigationPayload: {
                domain: 'quran',
                querySnapshot: trimmed,
                pageNumber: ayah.page,
                surahNumber: surah.number,
                ayahNumber: ayah.number,
                highlightAyahId: `ayah_${surah.number}_${ayah.number}`
              }
            });
          }
        }

        if (reachedQuota('quran')) break;
      }
      if (reachedQuota('quran')) break;
    }
   } catch {
     // الخطوة 8: فشل تحميل المصحف يُعلن صراحة ولا يُعرض كبحث فارغ صامت
     quranLoadError = 'تعذّر تحميل بيانات المصحف';
   }
  }

  // 2. البحث في التفسير الميسر
  if ((activeDomain === 'all' || activeDomain === 'tafsir') && !reachedQuota('tafsir')) {
    const tafsirPages = await getTafsirPages();
    if (thisQuerySequenceId !== currentSequenceId) {
      return { results: [], executionTimeMs: 0, isCancelled: true };
    }

    for (const [pageKey, pageItems] of Object.entries(tafsirPages)) {
      const pageNum = parseInt(pageKey, 10);
      if (!Array.isArray(pageItems)) continue;

      for (const item of pageItems) {
        if (!item.tafsir) continue;

        if (performance.now() - chunkStartTime > CHUNK_BUDGET_MS) {
          await yieldToMainThread();
          chunkStartTime = performance.now();
          if (thisQuerySequenceId !== currentSequenceId) {
            return { results: [], executionTimeMs: 0, isCancelled: true };
          }
        }

        if (matchesConservative(item.tafsir, normConservativeQuery, normDaggerQuery)) {
          conservativeResults.push({
            id: `tafsir_${item.surahNumber}_${item.ayahNumber}`,
            domain: 'tafsir',
            title: `تفسير سورة ${item.surahName || item.surahNumber} • الآية ${item.ayahNumber}`,
            subtitle: `التفسير الميسر • صفحة ${pageNum} • مركز تفسير CC BY 4.0`,
            snippet: item.tafsir,
            matchType: 'conservative',
            badgeText: 'التفسير الميسر',
            navigationPayload: {
              domain: 'tafsir',
              querySnapshot: trimmed,
              pageNumber: pageNum,
              surahNumber: item.surahNumber,
              ayahNumber: item.ayahNumber,
              tafsirId: 'muyassar'
            }
          });
        } else if (allowFlexible && normFlexibleQuery) {
          if (matchesFlexible(item.tafsir, normFlexibleQuery, normDaggerFlexibleQuery)) {
            flexibleResults.push({
              id: `tafsir_${item.surahNumber}_${item.ayahNumber}_flex`,
              domain: 'tafsir',
              title: `تفسير سورة ${item.surahName || item.surahNumber} • الآية ${item.ayahNumber}`,
              subtitle: `التفسير الميسر • صفحة ${pageNum} (مطابقة تقريبية) • مركز تفسير CC BY 4.0`,
              snippet: item.tafsir,
              matchType: 'flexible',
              badgeText: 'تفسير • مرن',
              navigationPayload: {
                domain: 'tafsir',
                querySnapshot: trimmed,
                pageNumber: pageNum,
                surahNumber: item.surahNumber,
                ayahNumber: item.ayahNumber,
                tafsirId: 'muyassar'
              }
            });
          }
        }

        if (reachedQuota('tafsir')) break;
      }
      if (reachedQuota('tafsir')) break;
    }
  }

  // 3. البحث في السنة النبوية (39 حديثاً تأسيسياً مختاراً، لا كتب الحديث كاملة)
  if ((activeDomain === 'all' || activeDomain === 'hadith') && !reachedQuota('hadith')) {
    for (const h of CANONICAL_HADITHS) {
      if (reachedQuota('hadith')) break;
      const searchTarget = `${h.bookNameAr} ${h.chapter} ${h.matn} ${h.narrator} ${h.explanation}`;
      if (matchesConservative(searchTarget, normConservativeQuery, normDaggerQuery)) {
        conservativeResults.push({
          id: `hadith_${h.id}`,
          domain: 'hadith',
          title: typeof h.hadithNumber === 'number' ? `${h.bookNameAr} • حديث رقم ${h.hadithNumber}` : `${h.bookNameAr} • ${h.chapter}`,
          subtitle: `${h.narrator} • ${h.grading}`,
          snippet: h.matn,
          matchType: 'conservative',
          badgeText: 'حديث نبوي',
          navigationPayload: {
            domain: 'hadith',
            querySnapshot: trimmed,
            compoundId: `hadith:${h.bookId}:${h.hadithNumber ?? h.id}`,
            bookNameAr: h.bookNameAr,
            hadithNumber: h.hadithNumber ?? 0
          }
        });
      } else if (allowFlexible && normFlexibleQuery) {
        if (matchesFlexible(searchTarget, normFlexibleQuery, normDaggerFlexibleQuery)) {
          flexibleResults.push({
            id: `hadith_${h.id}_flex`,
            domain: 'hadith',
            title: typeof h.hadithNumber === 'number' ? `${h.bookNameAr} • حديث رقم ${h.hadithNumber}` : `${h.bookNameAr} • ${h.chapter}`,
            subtitle: `${h.narrator} • مطابقة تقريبية`,
            snippet: h.matn,
            matchType: 'flexible',
            badgeText: 'حديث • مرن',
            navigationPayload: {
              domain: 'hadith',
              querySnapshot: trimmed,
              compoundId: `hadith:${h.bookId}:${h.hadithNumber ?? h.id}`,
              bookNameAr: h.bookNameAr,
              hadithNumber: h.hadithNumber ?? 0
            }
          });
        }
      }
    }
  }

  // 4. البحث في غريب القرآن ومعجم المفردات (56 مفردة موثقة)
  if ((activeDomain === 'all' || activeDomain === 'lexicon') && !reachedQuota('lexicon')) {
    for (const entry of Object.values(QURAN_LEXICON_DATABASE)) {
      if (reachedQuota('lexicon')) break;
      const searchTarget = `${entry.word} ${entry.cleanWord} ${entry.root} ${entry.meaning} ${entry.explanation || ''}`;
      if (matchesConservative(searchTarget, normConservativeQuery, normDaggerQuery)) {
        conservativeResults.push({
          id: `lexicon_${entry.word}`,
          domain: 'lexicon',
          title: `مفردة: ${entry.word} (جذر: ${entry.root})`,
          subtitle: `غريب القرآن • ${entry.partOfSpeech}`,
          snippet: `${entry.meaning} — ${entry.explanation || ''}`,
          matchType: 'conservative',
          badgeText: 'معجم القرآن',
          navigationPayload: {
            domain: 'lexicon',
            querySnapshot: trimmed,
            root: entry.root,
            word: entry.word
          }
        });
      } else if (allowFlexible && normFlexibleQuery) {
        if (matchesFlexible(searchTarget, normFlexibleQuery, normDaggerFlexibleQuery)) {
          flexibleResults.push({
            id: `lexicon_${entry.word}_flex`,
            domain: 'lexicon',
            title: `مفردة: ${entry.word} (جذر: ${entry.root})`,
            subtitle: `غريب القرآن • مطابقة تقريبية`,
            snippet: `${entry.meaning} — ${entry.explanation || ''}`,
            matchType: 'flexible',
            badgeText: 'معجم • مرن',
            navigationPayload: {
              domain: 'lexicon',
              querySnapshot: trimmed,
              root: entry.root,
              word: entry.word
            }
          });
        }
      }
    }
  }

  // 5. البحث في الأذكار والأدعية (94 ذكراً)
  if ((activeDomain === 'all' || activeDomain === 'azkar') && !reachedQuota('azkar')) {
    for (const z of AZKAR_DATA) {
      if (reachedQuota('azkar')) break;
      const searchTarget = `${z.category} ${z.title || ''} ${z.text} ${z.fadl || ''} ${z.source || ''} ${z.hisn || ''} ${z.takhrij || ''} ${z.note || ''}`;
      if (matchesConservative(searchTarget, normConservativeQuery, normDaggerQuery)) {
        conservativeResults.push({
          id: `azkar_${z.id}`,
          domain: 'azkar',
          title: z.title || `ذكر من أذكار ${getAzkarCategoryLabel(z.category)}`,
          subtitle: z.note || z.fadl || z.takhrij || z.source || 'حصن المسلم',
          snippet: z.text,
          matchType: 'conservative',
          badgeText: 'أذكار وأدعية',
          navigationPayload: {
            domain: 'azkar',
            querySnapshot: trimmed,
            categoryId: z.category,
            zikrId: z.id
          }
        });
      } else if (allowFlexible && normFlexibleQuery) {
        if (matchesFlexible(searchTarget, normFlexibleQuery, normDaggerFlexibleQuery)) {
          flexibleResults.push({
            id: `azkar_${z.id}_flex`,
            domain: 'azkar',
            title: z.title || `ذكر من أذكار ${getAzkarCategoryLabel(z.category)}`,
            subtitle: z.note || 'مطابقة تقريبية',
            snippet: z.text,
            matchType: 'flexible',
            badgeText: 'أذكار • مرن',
            navigationPayload: {
              domain: 'azkar',
              querySnapshot: trimmed,
              categoryId: z.category,
              zikrId: z.id
            }
          });
        }
      }
    }
  }

  // 6. البحث في السيرة النبوية (5 فصول)
  if ((activeDomain === 'all' || activeDomain === 'seerah') && !reachedQuota('seerah')) {
    for (const s of SEERAH_DATA) {
      if (reachedQuota('seerah')) break;
      const combinedContent = Array.isArray(s.content) ? s.content.join(' ') : '';
      const searchTarget = `${s.title} ${s.period} ${s.summary} ${combinedContent}`;
      if (matchesConservative(searchTarget, normConservativeQuery, normDaggerQuery)) {
        conservativeResults.push({
          id: `seerah_${s.id}`,
          domain: 'seerah',
          title: `السيرة النبوية • ${s.title}`,
          subtitle: s.period,
          snippet: s.summary,
          matchType: 'conservative',
          badgeText: 'السيرة النبوية',
          navigationPayload: {
            domain: 'seerah',
            querySnapshot: trimmed,
            chapterId: s.id
          }
        });
      } else if (allowFlexible && normFlexibleQuery) {
        if (matchesFlexible(searchTarget, normFlexibleQuery, normDaggerFlexibleQuery)) {
          flexibleResults.push({
            id: `seerah_${s.id}_flex`,
            domain: 'seerah',
            title: `السيرة النبوية • ${s.title}`,
            subtitle: `${s.period} (مطابقة تقريبية)`,
            snippet: s.summary,
            matchType: 'flexible',
            badgeText: 'سيرة • مرن',
            navigationPayload: {
              domain: 'seerah',
              querySnapshot: trimmed,
              chapterId: s.id
            }
          });
        }
      }
    }
  }

  // فحص نهائي لمعرف التسلسل
  if (thisQuerySequenceId !== currentSequenceId) {
    return { results: [], executionTimeMs: 0, isCancelled: true };
  }

  // دمج النتائج مع وضع المحافظ أولاً، ثم المرن إن تطلبت الخيارات، وتحديد السقف الأقصى
  const finalResults = [
    ...conservativeResults,
    ...(allowFlexible ? flexibleResults : [])
  ].slice(0, maxResults);

  const totalExecutionTime = Math.round((performance.now() - startTime) * 100) / 100;

  // حفظ في كاش LRU (لا يُخزَّن بحث فشل فيه تحميل المصحف)
  if (!quranLoadError) {
  if (searchLruCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = searchLruCache.keys().next().value;
    if (oldestKey) searchLruCache.delete(oldestKey);
  }
  searchLruCache.set(cacheKey, {
    results: finalResults,
    timestamp: Date.now()
  });
  }

  return {
    results: finalResults,
    executionTimeMs: totalExecutionTime,
    isCancelled: false,
    quranLoadError
  };
}

function getAzkarCategoryLabel(cat: string): string {
  switch (cat) {
    case 'morning':
      return 'الصباح';
    case 'evening':
      return 'المساء';
    case 'sleep':
      return 'النوم';
    case 'wake':
      return 'الاستيقاظ';
    case 'after_prayer':
      return 'بعد الصلاة';
    case 'general':
      return 'المأثورة';
    case 'home':
      return 'المنزل';
    case 'mosque_adhan':
      return 'المسجد والأذان';
    case 'purity_clothing':
      return 'الخلاء والوضوء واللباس';
    case 'food_social':
      return 'الطعام والمجلس والمعروف';
    case 'nature':
      return 'الريح والمطر والرعد والهلال';
    case 'illness_death':
      return 'المرض والمصيبة والجنائز والقبور';
    case 'farewell_travel':
      return 'الوداع والسفر';
    case 'family_occasions':
      return 'الأسرة والمناسبات والاستخارة';
    default:
      return 'اليوم والليلة';
  }
}
