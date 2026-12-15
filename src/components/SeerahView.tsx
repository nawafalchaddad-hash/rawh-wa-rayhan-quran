import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Search,
  Share2,
} from 'lucide-react';
import { SEERAH_DATA } from '../data/seerah';
import { getBookProgress, saveBookProgress } from '../repositories/libraryRepository';
import { toArabicDigits } from '../utils/arabicNumbers';
import {
  formatSeerahChapterForShare,
  getSeerahChapterEra,
  getSeerahEraLabel,
  loadCompletedSeerahChapters,
  matchesSeerahChapter,
  saveCompletedSeerahChapters,
  type SeerahEraFilter,
} from '../utils/seerahChapter';

interface SeerahViewProps {
  onBack: () => void;
  initialChapterId?: string | null;
}

const VALID_CHAPTER_IDS = SEERAH_DATA.map((chapter) => chapter.id);

function findChapterIndex(chapterId?: string | null): number {
  if (!chapterId) return -1;
  return SEERAH_DATA.findIndex((chapter) => chapter.id === chapterId);
}

/** إبراز الآيات ﴿…﴾ والأقوال «…» دون تغيير أي حرف من نص الفقرة. */
function renderFormattedParagraph(text: string): React.ReactNode {
  const parts = text.split(/(﴿[^﴾]+﴾|«[^»]+»)/g);
  return parts.map((part, index) => {
    if (part.startsWith('﴿') && part.endsWith('﴾')) {
      return (
        <span
          key={index}
          className="font-quran font-bold mx-0.5"
          style={{ color: 'var(--theme-primary-text)' }}
        >
          {part}
        </span>
      );
    }
    if (part.startsWith('«') && part.endsWith('»')) {
      return (
        <span key={index} className="font-semibold">
          {part}
        </span>
      );
    }
    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

export const SeerahView: React.FC<SeerahViewProps> = ({ onBack, initialChapterId }) => {
  const [lastReadIndex] = useState<number>(() =>
    findChapterIndex(getBookProgress('seerah')?.sectionId),
  );
  const [activeIndex, setActiveIndex] = useState<number>(() => {
    const initialIndex = findChapterIndex(initialChapterId);
    if (initialIndex >= 0) return initialIndex;
    return lastReadIndex >= 0 ? lastReadIndex : 0;
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [eraFilter, setEraFilter] = useState<SeerahEraFilter>('all');
  const [completedIds, setCompletedIds] = useState<string[]>(() =>
    loadCompletedSeerahChapters(VALID_CHAPTER_IDS),
  );
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  useEffect(() => {
    const idx = findChapterIndex(initialChapterId);
    if (idx >= 0) setActiveIndex(idx);
  }, [initialChapterId]);

  const currentStage = SEERAH_DATA[activeIndex] || SEERAH_DATA[0];
  const currentEra = getSeerahChapterEra(currentStage.id);
  const isCurrentCompleted = completedIds.includes(currentStage.id);
  const completionPercent = Math.round((completedIds.length / SEERAH_DATA.length) * 100);

  const eraCounts = useMemo(
    () => ({
      all: SEERAH_DATA.length,
      makki: SEERAH_DATA.filter((chapter) => getSeerahChapterEra(chapter.id) === 'makki').length,
      madani: SEERAH_DATA.filter((chapter) => getSeerahChapterEra(chapter.id) === 'madani').length,
    }),
    [],
  );

  const filteredChapters = useMemo(
    () =>
      SEERAH_DATA.map((chapter, index) => ({ chapter, index })).filter(({ chapter }) =>
        matchesSeerahChapter(chapter, searchQuery, eraFilter),
      ),
    [eraFilter, searchQuery],
  );

  // حفظ موضع القراءة بالمفتاح الموحد نفسه الذي تستعمله مكتبة السيرة.
  useEffect(() => {
    saveBookProgress({
      bookId: 'seerah',
      sectionId: currentStage.id,
      pageNumber: activeIndex + 1,
      lastReadTimestamp: Date.now(),
    });
  }, [activeIndex, currentStage.id]);

  const openChapter = (index: number) => {
    setActiveIndex(index);
    setCopyFeedback(null);
  };

  const toggleCompleted = (chapterId: string) => {
    setCompletedIds((previous) => {
      const next = previous.includes(chapterId)
        ? previous.filter((id) => id !== chapterId)
        : [...previous, chapterId];
      saveCompletedSeerahChapters(next);
      return next;
    });
  };

  const copyCurrentChapter = async () => {
    const text = formatSeerahChapterForShare(currentStage, activeIndex);
    try {
      await navigator.clipboard?.writeText(text);
      setCopyFeedback('تم نسخ الفصل مع مصادر فقراته وتنبيهاتها');
    } catch {
      setCopyFeedback('تعذّر النسخ من المتصفح حالياً');
    }
  };

  const shareCurrentChapter = async () => {
    const text = formatSeerahChapterForShare(currentStage, activeIndex);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: `${currentStage.title} — السيرة النبوية`, text });
        setCopyFeedback('تمت مشاركة الفصل مع مصادر فقراته وتنبيهاتها');
        return;
      } catch {
        // إلغاء المشاركة أو تعذرها يعود إلى النسخ.
      }
    }
    await copyCurrentChapter();
  };

  const eraOptions: { id: SeerahEraFilter; label: string; count: number }[] = [
    { id: 'all', label: 'جميع الفصول', count: eraCounts.all },
    { id: 'makki', label: 'العهد المكي', count: eraCounts.makki },
    { id: 'madani', label: 'العهد المدني', count: eraCounts.madani },
  ];

  return (
    <section dir="rtl" className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* شريط العنوان والعودة */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] min-w-[44px] px-3 rounded-xl border flex items-center justify-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer rwr-focus shrink-0"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-text)',
          }}
          aria-label="العودة إلى الواجهة الرئيسية"
        >
          <ArrowRight className="w-4 h-4 shrink-0" />
          <span>الرئيسية</span>
        </button>

        <h2
          className="font-surah-title font-bold text-xl sm:text-2xl truncate"
          style={{ color: 'var(--theme-text-heading)' }}
        >
          السيرة النبوية
        </h2>
      </div>

      {/* تقدم القراءة والمتابعة */}
      <div
        className="rounded-2xl border p-4 sm:p-5 space-y-3"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookMarked className="w-5 h-5 shrink-0" style={{ color: 'var(--theme-primary-text)' }} />
            <p className="text-sm font-semibold" style={{ color: 'var(--theme-text)' }}>
              قرأت {toArabicDigits(completedIds.length)} من {toArabicDigits(SEERAH_DATA.length)} فصول
              ({toArabicDigits(completionPercent)}٪)
            </p>
          </div>
          {lastReadIndex >= 0 && (
            <button
              type="button"
              onClick={() => openChapter(lastReadIndex)}
              className="min-h-[40px] px-3.5 rounded-xl border text-sm font-semibold cursor-pointer rwr-focus"
              style={{
                backgroundColor: 'var(--theme-surface-alt)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text)',
              }}
            >
              متابعة: {SEERAH_DATA[lastReadIndex].title}
            </button>
          )}
        </div>
        <div
          className="h-2 rounded-full overflow-hidden"
          style={{ backgroundColor: 'var(--theme-surface-alt)' }}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={completionPercent}
          aria-label="نسبة إنجاز قراءة السيرة"
        >
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${completionPercent}%`, backgroundColor: 'var(--theme-primary)' }}
          />
        </div>
      </div>

      {/* البحث داخل الفصول وتصنيف العهدين */}
      <div className="space-y-3">
        <label className="relative block">
          <span className="sr-only">البحث داخل فصول السيرة</span>
          <Search
            className="w-5 h-5 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--theme-text-muted)' }}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="ابحث في عناوين السيرة وفقراتها ومصادرها…"
            className="w-full min-h-[48px] rounded-xl border pr-11 pl-4 text-sm rwr-focus"
            style={{
              backgroundColor: 'var(--theme-surface)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text)',
            }}
          />
        </label>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="تصنيف السيرة حسب العهد">
          {eraOptions.map((option) => {
            const isActive = eraFilter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setEraFilter(option.id)}
                className="min-h-[42px] px-4 rounded-xl border text-sm font-semibold cursor-pointer rwr-focus"
                style={
                  isActive
                    ? {
                        backgroundColor: 'var(--theme-primary)',
                        borderColor: 'var(--theme-primary)',
                        color: 'var(--theme-on-primary)',
                      }
                    : {
                        backgroundColor: 'var(--theme-surface)',
                        borderColor: 'var(--theme-border)',
                        color: 'var(--theme-text)',
                      }
                }
              >
                {option.label} ({toArabicDigits(option.count)})
              </button>
            );
          })}
        </div>
      </div>

      {/* فهرس بطاقات الفصول */}
      {filteredChapters.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2" aria-label="فهرس فصول السيرة النبوية">
          {filteredChapters.map(({ chapter, index }) => {
            const isActive = index === activeIndex;
            const isCompleted = completedIds.includes(chapter.id);
            const era = getSeerahChapterEra(chapter.id);
            return (
              <article
                key={chapter.id}
                className="rounded-2xl border p-4 space-y-3"
                style={{
                  backgroundColor: 'var(--theme-surface)',
                  borderColor: isActive ? 'var(--theme-primary)' : 'var(--theme-border)',
                }}
              >
                <button
                  type="button"
                  onClick={() => openChapter(index)}
                  aria-current={isActive ? 'true' : undefined}
                  className="w-full text-right space-y-1.5 cursor-pointer rwr-focus rounded-xl"
                >
                  <p className="text-xs font-medium" style={{ color: 'var(--theme-text-muted)' }}>
                    الفصل {toArabicDigits(index + 1)} · {getSeerahEraLabel(era)} · {chapter.period}
                  </p>
                  <h3
                    className="font-surah-title font-bold text-lg leading-snug"
                    style={{ color: 'var(--theme-text-heading)' }}
                  >
                    {chapter.title}
                  </h3>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--theme-text-muted)' }}>
                    {chapter.summary}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => toggleCompleted(chapter.id)}
                  aria-pressed={isCompleted}
                  className="min-h-[40px] px-3.5 rounded-xl border inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer rwr-focus"
                  style={{
                    backgroundColor: isCompleted ? 'var(--theme-primary)' : 'var(--theme-surface-alt)',
                    borderColor: isCompleted ? 'var(--theme-primary)' : 'var(--theme-border)',
                    color: isCompleted ? 'var(--theme-on-primary)' : 'var(--theme-text)',
                  }}
                >
                  {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                  {isCompleted ? 'مقروءة' : 'تعليم كمقروءة'}
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <p
          className="rounded-2xl border p-5 text-sm text-center"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-text-muted)',
          }}
        >
          لا فصل يطابق البحث والتصنيف الحاليين.
        </p>
      )}

      {/* محتوى الفصل المختار: نص ثم مصدر ثم تنبيه لكل فقرة */}
      <article
        className="rounded-2xl border p-6 sm:p-8 space-y-5"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <header className="pb-4 border-b space-y-2" style={{ borderColor: 'var(--theme-border)' }}>
          <p className="text-xs sm:text-sm font-medium" style={{ color: 'var(--theme-text-muted)' }}>
            الفصل {toArabicDigits(activeIndex + 1)} من {toArabicDigits(SEERAH_DATA.length)} ·{' '}
            {getSeerahEraLabel(currentEra)} · {currentStage.period}
          </p>
          <h3
            className="font-surah-title font-bold text-2xl sm:text-3xl leading-snug"
            style={{ color: 'var(--theme-text-heading)' }}
          >
            {currentStage.title}
          </h3>
          <p className="text-sm sm:text-[15px] leading-relaxed" style={{ color: 'var(--theme-text-muted)' }}>
            {currentStage.summary}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => toggleCompleted(currentStage.id)}
              aria-pressed={isCurrentCompleted}
              className="min-h-[42px] px-4 rounded-xl border inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer rwr-focus"
              style={{
                backgroundColor: isCurrentCompleted ? 'var(--theme-primary)' : 'var(--theme-surface-alt)',
                borderColor: isCurrentCompleted ? 'var(--theme-primary)' : 'var(--theme-border)',
                color: isCurrentCompleted ? 'var(--theme-on-primary)' : 'var(--theme-text)',
              }}
            >
              {isCurrentCompleted ? <CheckCircle2 className="w-4 h-4" /> : <Check className="w-4 h-4" />}
              {isCurrentCompleted ? 'مقروءة' : 'تعليم كمقروءة'}
            </button>
            <button
              type="button"
              onClick={copyCurrentChapter}
              className="min-h-[42px] px-4 rounded-xl border inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer rwr-focus"
              style={{
                backgroundColor: 'var(--theme-surface-alt)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text)',
              }}
            >
              <Copy className="w-4 h-4" />
              نسخ مع المصادر والتنبيهات
            </button>
            <button
              type="button"
              onClick={shareCurrentChapter}
              className="min-h-[42px] px-4 rounded-xl border inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer rwr-focus"
              style={{
                backgroundColor: 'var(--theme-surface-alt)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text)',
              }}
            >
              <Share2 className="w-4 h-4" />
              مشاركة مع المصادر والتنبيهات
            </button>
          </div>
          {copyFeedback && (
            <p className="text-sm font-medium" style={{ color: 'var(--theme-primary-text)' }} role="status">
              {copyFeedback}
            </p>
          )}
        </header>

        <div className="space-y-4">
          {currentStage.content.map((paragraph, paragraphIndex) => (
            <div key={`${currentStage.id}-${paragraphIndex}`} className="space-y-1.5">
              <p className="text-[16px] sm:text-[17.5px] leading-[2.05]" style={{ color: 'var(--theme-text)' }}>
                {renderFormattedParagraph(paragraph)}
              </p>
              {currentStage.sources?.[paragraphIndex] && (
                <p className="text-xs sm:text-[13px] leading-relaxed" style={{ color: 'var(--theme-text-muted)' }}>
                  المصدر: {currentStage.sources[paragraphIndex]}
                </p>
              )}
              {currentStage.notes?.[paragraphIndex] && (
                <p
                  className="text-xs sm:text-[13px] leading-relaxed rounded-xl border px-3 py-2"
                  style={{
                    color: 'var(--theme-text)',
                    borderColor: 'var(--theme-border)',
                    backgroundColor: 'var(--theme-surface-alt)',
                  }}
                >
                  {currentStage.notes[paragraphIndex]}
                </p>
              )}
            </div>
          ))}
        </div>

        <footer
          className="pt-5 border-t flex items-center justify-between gap-3"
          style={{ borderColor: 'var(--theme-border)' }}
        >
          <button
            type="button"
            onClick={() => openChapter(Math.max(0, activeIndex - 1))}
            disabled={activeIndex === 0}
            className="min-h-[44px] px-4 rounded-xl border flex items-center gap-1.5 text-sm font-semibold transition-opacity cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed rwr-focus whitespace-nowrap"
            style={{
              backgroundColor: 'var(--theme-surface-alt)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text)',
            }}
          >
            <ChevronRight className="w-4 h-4 shrink-0" />
            <span>الفصل السابق</span>
          </button>

          <button
            type="button"
            onClick={() => openChapter(Math.min(SEERAH_DATA.length - 1, activeIndex + 1))}
            disabled={activeIndex === SEERAH_DATA.length - 1}
            className="min-h-[44px] px-4 rounded-xl border flex items-center gap-1.5 text-sm font-semibold transition-opacity cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed rwr-focus whitespace-nowrap"
            style={{
              backgroundColor: 'var(--theme-primary)',
              borderColor: 'var(--theme-primary)',
              color: 'var(--theme-on-primary)',
            }}
          >
            <span>الفصل التالي</span>
            <ChevronLeft className="w-4 h-4 shrink-0" />
          </button>
        </footer>
      </article>
    </section>
  );
};
