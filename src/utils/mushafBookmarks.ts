/**
 * علامات المصحف الموحدة (الخطوة 23 — مساحة المستخدم).
 *
 * مصدر واحد للحقيقة لعلامات المصحف الملونة (الأحمر/الأخضر/الأزرق)
 * والفواصل المخصصة، تستعمله واجهة المصحف ومساحة المستخدم معاً،
 * فلا تظهر في المساحة علامات من مصدر مختلف عن علامات المصحف.
 * العلامات الصفحية القديمة (ruh_wa_rihan_page_bookmarks_v3) تُدمج
 * في القائمة الموحدة دون حذفها من تخزينها، حتى لا يضيع ما حفظه
 * المستخدم سابقاً.
 */
import { Bookmark } from '../types/quran';
import { getBookmarkedPages, removeBookmark } from './quranStorage';

export type ColoredBookmarkColor = 'red' | 'green' | 'blue';

export interface ColoredBookmarkRecord {
  id: ColoredBookmarkColor | string;
  colorType: ColoredBookmarkColor;
  title: string;
  colorHex: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  page: number;
  ayahNumberInSurah: number;
  surahNumber: number;
  surahName: string;
  dateStr: string;
  isCustom?: boolean;
}

export const MUSHAF_BOOKMARKS_EVENT = 'rwr-mushaf-bookmarks-changed';

const COLORED_V2_KEY = 'nur_mushaf_colored_bookmarks_v2';
const COLORED_LEGACY_KEY = 'nur_mushaf_colored_bookmarks';
const CUSTOM_KEY = 'nur_mushaf_custom_bookmarks';

export const DEFAULT_COLORED_BOOKMARKS: Record<
  ColoredBookmarkColor,
  ColoredBookmarkRecord
> = {
  red: {
    id: 'red',
    colorType: 'red',
    title: 'الفاصل الأحمر',
    colorHex: '#d92d20',
    bgClass: 'bg-rose-500/20 text-rose-300 border-rose-500',
    borderClass: 'border-rose-500',
    textClass: 'text-rose-600',
    page: 100,
    ayahNumberInSurah: 135,
    surahNumber: 4,
    surahName: 'النساء',
    dateStr: '٢٠٢٦/٩/٦',
  },
  green: {
    id: 'green',
    colorType: 'green',
    title: 'الفاصل الأخضر',
    colorHex: '#1b8a4e',
    bgClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500',
    borderClass: 'border-emerald-500',
    textClass: 'text-emerald-600',
    page: 504,
    ayahNumberInSurah: 15,
    surahNumber: 46,
    surahName: 'الأحقاف',
    dateStr: '٢٠٢٦/٩/٦',
  },
  blue: {
    id: 'blue',
    colorType: 'blue',
    title: 'الفاصل الأزرق',
    colorHex: '#2563eb',
    bgClass: 'bg-blue-500/20 text-blue-300 border-blue-500',
    borderClass: 'border-blue-500',
    textClass: 'text-blue-600',
    page: 293,
    ayahNumberInSurah: 1,
    surahNumber: 18,
    surahName: 'الكهف',
    dateStr: '٢٠٢٦/٩/٦',
  },
};

/** صفحات بدء الأجزاء الثلاثين في مصحف المدينة (604 صفحات) */
const JUZ_START_PAGES = [
  1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302,
  322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582,
];

export function juzForPage(page: number): number {
  let juz = 1;
  for (let i = 0; i < JUZ_START_PAGES.length; i++) {
    if (page >= JUZ_START_PAGES[i]) juz = i + 1;
  }
  return juz;
}

function dispatchChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(MUSHAF_BOOKMARKS_EVENT));
  }
}

export function getColoredBookmarks(): Record<
  ColoredBookmarkColor,
  ColoredBookmarkRecord
> {
  try {
    const savedV2 = localStorage.getItem(COLORED_V2_KEY);
    if (savedV2) {
      const parsed = JSON.parse(savedV2);
      if (parsed.red && parsed.green && parsed.blue) return parsed;
    }
    const legacy = localStorage.getItem(COLORED_LEGACY_KEY);
    if (legacy) {
      const old = JSON.parse(legacy);
      return {
        red: {
          ...DEFAULT_COLORED_BOOKMARKS.red,
          ...(old.red || {}),
          id: 'red',
          colorType: 'red',
          title: old.red?.title || 'الفاصل الأحمر',
        },
        green: {
          ...DEFAULT_COLORED_BOOKMARKS.green,
          ...(old.green || {}),
          id: 'green',
          colorType: 'green',
          title:
            old.green?.title && old.green.title !== 'فاصل آخر'
              ? old.green.title
              : 'الفاصل الأخضر',
        },
        blue: {
          ...DEFAULT_COLORED_BOOKMARKS.blue,
          ...(old.yellow || {}),
          id: 'blue',
          colorType: 'blue',
          title: 'الفاصل الأزرق',
          colorHex: '#2563eb',
        },
      };
    }
  } catch {
    // ignore
  }
  return DEFAULT_COLORED_BOOKMARKS;
}

export function getCustomBookmarks(): ColoredBookmarkRecord[] {
  try {
    const saved = localStorage.getItem(CUSTOM_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

/** الحفظ الموحد: يكتب المفاتيح الثلاثة ويُعلم بقية الواجهات بالتغيير */
export function saveMushafBookmarks(
  primary: Record<ColoredBookmarkColor, ColoredBookmarkRecord>,
  custom: ColoredBookmarkRecord[]
): void {
  try {
    localStorage.setItem(COLORED_V2_KEY, JSON.stringify(primary));
    localStorage.setItem(
      COLORED_LEGACY_KEY,
      JSON.stringify({
        red: primary.red,
        yellow: primary.blue,
        green: primary.green,
      })
    );
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(custom));
  } catch {
    // ignore
  }
  dispatchChanged();
}

/** علامة موحدة كما تظهر في مساحة المستخدم */
export interface UnifiedBookmark extends Bookmark {
  id: string;
  source: 'colored' | 'custom' | 'page';
  colorType?: ColoredBookmarkColor;
  colorHex?: string;
  ayahNumberInSurah?: number;
  surahNumber?: number;
  dateStr?: string;
}

function toUnified(
  record: ColoredBookmarkRecord,
  source: 'colored' | 'custom'
): UnifiedBookmark {
  return {
    id: `${source}:${record.id}`,
    source,
    pageNumber: record.page,
    surahName: record.surahName,
    juzNumber: juzForPage(record.page),
    timestamp: 0,
    title: record.title,
    colorType: record.colorType,
    colorHex: record.colorHex,
    ayahNumberInSurah: record.ayahNumberInSurah,
    surahNumber: record.surahNumber,
    dateStr: record.dateStr,
  };
}

/**
 * القائمة الموحدة: الفواصل الملونة الثلاثة (إن كانت مثبتة في صفحة)،
 * ثم الفواصل المخصصة، ثم العلامات الصفحية القديمة التي لا تمثلها
 * صفحة موجودة أصلاً، فلا تتكرر الصفحة الواحدة ولا يضيع قديم.
 */
export function getUnifiedBookmarks(): UnifiedBookmark[] {
  const colored = getColoredBookmarks();
  const unified: UnifiedBookmark[] = (
    ['red', 'green', 'blue'] as ColoredBookmarkColor[]
  )
    .map((color) => colored[color])
    .filter((record) => record.page >= 1 && record.page <= 604)
    .map((record) => toUnified(record, 'colored'));

  for (const record of getCustomBookmarks()) {
    if (record.page >= 1 && record.page <= 604) {
      unified.push(toUnified(record, 'custom'));
    }
  }

  const representedPages = new Set(unified.map((b) => b.pageNumber));
  for (const legacy of getBookmarkedPages()) {
    if (!representedPages.has(legacy.pageNumber)) {
      unified.push({
        ...legacy,
        id: `page:${legacy.pageNumber}`,
        source: 'page',
      });
    }
  }

  return unified;
}

/**
 * حذف علامة موحدة بمعرفها: الملونة تُفرَّغ موضعها كما في المصحف،
 * والمخصصة تُحذف، والصفحية القديمة تُحذف من مفتاحها.
 */
export function removeUnifiedBookmark(id: string): UnifiedBookmark[] {
  const [source, rawId] = id.split(/:(.*)/s).filter(Boolean);
  if (source === 'colored' && (rawId === 'red' || rawId === 'green' || rawId === 'blue')) {
    const primary = getColoredBookmarks();
    primary[rawId] = {
      ...primary[rawId],
      page: 0,
      ayahNumberInSurah: 0,
      surahNumber: 0,
      surahName: 'غير محدد',
      dateStr: '—',
    };
    saveMushafBookmarks(primary, getCustomBookmarks());
  } else if (source === 'custom') {
    saveMushafBookmarks(
      getColoredBookmarks(),
      getCustomBookmarks().filter((record) => record.id !== rawId)
    );
  } else if (source === 'page') {
    removeBookmark(Number(rawId));
    dispatchChanged();
  }
  return getUnifiedBookmarks();
}
