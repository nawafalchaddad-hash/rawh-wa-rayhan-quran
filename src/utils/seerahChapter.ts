import type { SeerahChapter } from '../types/quran';
import { toArabicDigits } from './arabicNumbers';
import { normalizeArabic } from './quranStorage';

export type SeerahEra = 'makki' | 'madani';
export type SeerahEraFilter = 'all' | SeerahEra;

export const SEERAH_COMPLETED_STORAGE_KEY = 'rwr_seerah_completed_chapters_v1';

/**
 * تصنيف فصول السيرة الخمسة بمعرفاتها الحقيقية:
 * المولد والبعثة في العهد المكي، والهجرة والغزوات والوفاة في العهد المدني.
 */
export function getSeerahChapterEra(chapterId: string): SeerahEra {
  return chapterId === 'birth' || chapterId === 'revelation' ? 'makki' : 'madani';
}

export function getSeerahEraLabel(era: SeerahEra): string {
  return era === 'makki' ? 'العهد المكي' : 'العهد المدني';
}

export function loadCompletedSeerahChapters(validChapterIds?: readonly string[]): string[] {
  try {
    const raw = localStorage.getItem(SEERAH_COMPLETED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const ids = parsed.filter((id): id is string => typeof id === 'string');
    return validChapterIds ? ids.filter((id) => validChapterIds.includes(id)) : ids;
  } catch {
    return [];
  }
}

export function saveCompletedSeerahChapters(ids: readonly string[]): void {
  try {
    localStorage.setItem(SEERAH_COMPLETED_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // التخزين المحلي قد يكون غير متاح؛ تبقى حالة الجلسة ظاهرة للمستخدم.
  }
}

export function matchesSeerahChapter(
  chapter: SeerahChapter,
  query: string,
  eraFilter: SeerahEraFilter,
): boolean {
  if (eraFilter !== 'all' && getSeerahChapterEra(chapter.id) !== eraFilter) {
    return false;
  }

  const normalizedQuery = normalizeArabic(query);
  if (!normalizedQuery) return true;

  const searchable = [
    chapter.title,
    chapter.period,
    chapter.summary,
    getSeerahEraLabel(getSeerahChapterEra(chapter.id)),
    ...chapter.content,
    ...chapter.sources,
    ...chapter.notes.filter((note): note is string => Boolean(note)),
  ];

  return searchable.some((text) => normalizeArabic(text).includes(normalizedQuery));
}

/**
 * نص النسخ والمشاركة المصلح: كل فقرة مع مصدرها وتنبيهها إن وجد،
 * دون نسبة الفصل إجمالاً إلى كتاب واحد ودون إسقاط توثيق الخطوة 16.
 */
export function formatSeerahChapterForShare(chapter: SeerahChapter, index: number): string {
  const paragraphs = chapter.content.flatMap((paragraph, paragraphIndex) => {
    const lines = [`${toArabicDigits(paragraphIndex + 1)}. ${paragraph}`];
    const source = chapter.sources?.[paragraphIndex];
    const note = chapter.notes?.[paragraphIndex];
    if (source) lines.push(`المصدر: ${source}`);
    if (note) lines.push(note);
    return lines;
  });

  return [
    `المحطة ${toArabicDigits(index + 1)} من السيرة النبوية: ${chapter.title}`,
    `الحقبة: ${chapter.period} · ${getSeerahEraLabel(getSeerahChapterEra(chapter.id))}`,
    `الملخص: ${chapter.summary}`,
    '',
    ...paragraphs,
    '',
    '— تطبيق رَوْحٌ وَرَيْحَانٌ',
  ].join('\n');
}
