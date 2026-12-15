import { PAGES_META } from '../data/pages-meta';
import { SURAHS_LIST } from '../data/surahs-list';

export interface SurahProgressInfo {
  surahNumber: number;
  surahName: string;
  startPage: number;
  endPage: number;
  totalPages: number;
  currentPageInSurah: number;
  percent: number;
}

export interface SurahAudioProgressInfo {
  surahNumber: number;
  surahName: string;
  startPage: number;
  endPage: number;
  totalPages: number;
  recitedPagesCount: number;
  recitedPagesList: number[];
  unrecitedPagesList: number[];
  percent: number;
}

export interface SurahPageRange {
  startPage: number;
  endPage: number;
  totalPages: number;
}

/** حدث يُبث عند كل تغيير في سجل الصفحات المستمعة/المحفوظة */
export const RECITED_PAGES_CHANGED_EVENT = 'rwr-recited-pages-changed';

const surahPageRangesCache: Map<number, SurahPageRange> = new Map();

/**
 * مدى صفحات كل سورة شاملاً الصفحات المشتركة: الصفحة التي تحمل آخر
 * سورة وأول التالية تُحسب للسورتين معاً. يُشتق من صفحة بدء كل سورة
 * ومن سورة أول الصفحة في PAGES_META، وهو مطابق لصفحات آيات
 * quran.json المصدّق للسور الـ114 كلها (تحقق آلي 2026-12-15).
 */
function initSurahRanges() {
  if (surahPageRangesCache.size > 0) return;

  const pageFirstSurah = new Map<number, number>();
  for (const p of PAGES_META) pageFirstSurah.set(p.page, p.surahNumber);

  for (const surah of SURAHS_LIST) {
    const startPage = surah.startPage;
    const next = SURAHS_LIST.find((s) => s.number === surah.number + 1);
    let endPage: number;
    if (!next) {
      endPage = 604;
    } else if (next.startPage === startPage) {
      // سور قصيرة تتشارك الصفحة نفسها (كالإخلاص والفلق والناس في 604)
      endPage = startPage;
    } else if (pageFirstSurah.get(next.startPage) === surah.number) {
      // صفحة بدء التالية تحمل آخر هذه السورة أيضاً: صفحة مشتركة
      endPage = next.startPage;
    } else {
      endPage = next.startPage - 1;
    }
    surahPageRangesCache.set(surah.number, {
      startPage,
      endPage,
      totalPages: endPage - startPage + 1,
    });
  }
}

/** مدى صفحات السورة شاملاً الصفحات المشتركة مع جاراتها */
export function getSurahPageRange(surahNumber: number): SurahPageRange {
  initSurahRanges();
  return surahPageRangesCache.get(surahNumber) || { startPage: 1, endPage: 1, totalPages: 1 };
}

const RECITED_PAGES_KEY = 'ruh_recited_pages_v2';

function dispatchRecitedPagesChanged() {
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(RECITED_PAGES_CHANGED_EVENT));
    }
  } catch {
    // بيئة بلا نافذة (اختبارات)؛ الحفظ نفسه تم
  }
}

function saveRecitedPages(pages: Set<number>) {
  try {
    localStorage.setItem(RECITED_PAGES_KEY, JSON.stringify(Array.from(pages)));
  } catch (e) {
    console.warn('Failed to save recited pages:', e);
  }
  dispatchRecitedPagesChanged();
}

/**
 * جلب قائمة الصفحات المستمعة/المحفوظة. يُكتب السجل من التشغيل
 * الفعلي عند اكتمال صفحة أو سورة في المحرك الموحد، ومن التحديد
 * اليدوي في نافذة الحفظ وتفاصيل مؤشر الهامش.
 */
export function getRecitedPages(): Set<number> {
  try {
    const saved = localStorage.getItem(RECITED_PAGES_KEY);
    if (!saved) return new Set();
    const arr = JSON.parse(saved);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

/** حفظ صفحة اكتمل استماعها أو حُدّدت يدوياً */
export function markPageAsRecited(page: number): Set<number> {
  const current = getRecitedPages();
  current.add(page);
  saveRecitedPages(current);
  return current;
}

/** حفظ صفحات دفعة واحدة (اكتمال سورة كاملة من التشغيل الفعلي) */
export function markPagesAsRecited(pages: number[]): Set<number> {
  const current = getRecitedPages();
  let changed = false;
  for (const page of pages) {
    if (page >= 1 && page <= 604 && !current.has(page)) {
      current.add(page);
      changed = true;
    }
  }
  if (changed) saveRecitedPages(current);
  return current;
}

/** إزالة صفحة من قائمة المستمعة/المحفوظة */
export function unmarkPageAsRecited(page: number): Set<number> {
  const current = getRecitedPages();
  current.delete(page);
  saveRecitedPages(current);
  return current;
}

/** تصفير سجل صفحات سورة واحدة (بمداها شاملاً الصفحات المشتركة) */
export function resetSurahRecitedPages(surahNumber: number): Set<number> {
  const range = getSurahPageRange(surahNumber);
  const current = getRecitedPages();
  for (let p = range.startPage; p <= range.endPage; p++) current.delete(p);
  saveRecitedPages(current);
  return current;
}

/**
 * حساب نسبة صفحات السورة المستمعة/المحفوظة من سجلها،
 * بمدى صفحات يشمل الصفحات المشتركة مع السور المجاورة
 */
export function getSurahAudioProgress(surahNumber: number, surahName: string): SurahAudioProgressInfo {
  const range = getSurahPageRange(surahNumber);

  const recitedSet = getRecitedPages();
  const recitedPagesList: number[] = [];
  const unrecitedPagesList: number[] = [];

  for (let p = range.startPage; p <= range.endPage; p++) {
    if (recitedSet.has(p)) {
      recitedPagesList.push(p);
    } else {
      unrecitedPagesList.push(p);
    }
  }

  const recitedPagesCount = recitedPagesList.length;
  const percent = Math.min(100, Math.round((recitedPagesCount / range.totalPages) * 100));

  return {
    surahNumber,
    surahName,
    startPage: range.startPage,
    endPage: range.endPage,
    totalPages: range.totalPages,
    recitedPagesCount,
    recitedPagesList,
    unrecitedPagesList,
    percent,
  };
}

/** حساب موضع الصفحة الحالية داخل السورة، دون حد أدنى مضلّل للنسبة */
export function getSurahProgress(currentPage: number, surahNumber: number, surahName: string): SurahProgressInfo {
  const range = getSurahPageRange(surahNumber);

  const clampedCurrent = Math.max(range.startPage, Math.min(range.endPage, currentPage));
  const currentPageInSurah = clampedCurrent - range.startPage + 1;
  const percent = Math.min(100, Math.round((currentPageInSurah / range.totalPages) * 100));

  return {
    surahNumber,
    surahName,
    startPage: range.startPage,
    endPage: range.endPage,
    totalPages: range.totalPages,
    currentPageInSurah,
    percent,
  };
}
