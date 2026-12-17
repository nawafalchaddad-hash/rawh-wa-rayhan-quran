import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ArrowRight, Bell, Check, Copy, RotateCcw, Image as ImageIcon } from 'lucide-react';
import { RuhCardEmblem, RuhSvgDefs } from './RuhCardEmblem';
import { AZKAR_DATA } from '../data/azkar';
import { DhikrItem } from '../types/quran';

interface AzkarViewProps {
  onBack: () => void;
  initialCategory?: string | null;
  initialZikrId?: string | null;
  /** فتح سياقي لاستوديو النشر على هذا الذكر (الخطوة 23) */
  onOpenShareStudio?: (zikrId: string) => void;
  /** اختصار تنبيهات الأذكار من ترويسة العرض (الخطوة 23) */
  onOpenNotificationSettings?: () => void;
}

type AzkarCategoryId = DhikrItem['category'];

const AZKAR_CATEGORIES: { id: AzkarCategoryId; label: string }[] = [
  { id: 'morning', label: 'أذكار الصباح' },
  { id: 'evening', label: 'أذكار المساء' },
  { id: 'sleep', label: 'أذكار النوم' },
  { id: 'after_prayer', label: 'بعد الصلاة' },
  { id: 'wake', label: 'الاستيقاظ' },
  { id: 'general', label: 'أذكار مأثورة' },
  { id: 'home', label: 'المنزل' },
  { id: 'mosque_adhan', label: 'المسجد والأذان' },
  { id: 'purity_clothing', label: 'الخلاء والوضوء واللباس' },
  { id: 'food_social', label: 'الطعام والمجلس والمعروف' },
  { id: 'nature', label: 'الريح والمطر والرعد والهلال' },
  { id: 'illness_death', label: 'المرض والمصيبة والجنائز والقبور' },
  { id: 'farewell_travel', label: 'الوداع والسفر' },
  { id: 'family_occasions', label: 'الأسرة والمناسبات والاستخارة' },
];

const AZKAR_PROGRESS_KEY = 'ruh_azkar_progress_v2';

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

function loadTodayProgress(): Record<string, number> {
  try {
    const raw = localStorage.getItem(AZKAR_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && parsed.date === getTodayKey() && typeof parsed.counts === 'object') {
      return parsed.counts;
    }
  } catch {
    // Ignore storage errors
  }
  return {};
}

function saveTodayProgress(counts: Record<string, number>): void {
  try {
    localStorage.setItem(
      AZKAR_PROGRESS_KEY,
      JSON.stringify({ date: getTodayKey(), counts })
    );
  } catch {
    // Ignore storage errors
  }
}

export const AzkarView: React.FC<AzkarViewProps> = ({ onBack, initialCategory, initialZikrId, onOpenShareStudio, onOpenNotificationSettings }) => {
  const [activeCategory, setActiveCategory] = useState<AzkarCategoryId>(() =>
    AZKAR_CATEGORIES.some((c) => c.id === initialCategory) ? (initialCategory as AzkarCategoryId) : 'morning'
  );
  const [completedCounts, setCompletedCounts] = useState<Record<string, number>>(() =>
    loadTodayProgress()
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyErrorId, setCopyErrorId] = useState<string | null>(null);
  const copyFeedbackTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (copyFeedbackTimer.current !== null) {
        window.clearTimeout(copyFeedbackTimer.current);
      }
    },
    []
  );

  useEffect(() => {
    if (initialCategory && AZKAR_CATEGORIES.some((c) => c.id === initialCategory)) {
      setActiveCategory(initialCategory as AzkarCategoryId);
    }
  }, [initialCategory]);

  useEffect(() => {
    if (!initialZikrId) return;
    const timer = window.setTimeout(() => {
      document.getElementById(`azkar-item-${initialZikrId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 150);
    return () => window.clearTimeout(timer);
  }, [initialZikrId, activeCategory]);

  useEffect(() => {
    saveTodayProgress(completedCounts);
  }, [completedCounts]);

  const items = useMemo(
    () => AZKAR_DATA.filter((item) => item.category === activeCategory),
    [activeCategory]
  );

  const completedInCategory = useMemo(
    () => items.filter((item) => (completedCounts[item.id] || 0) >= item.count).length,
    [items, completedCounts]
  );
  const categoryPercent =
    items.length > 0 ? (completedInCategory / items.length) * 100 : 0;
  const categoryPercentLabel = `${categoryPercent.toFixed(1).replace(/\.0$/, '')}٪`;

  const handleIncrement = (item: DhikrItem) => {
    const current = completedCounts[item.id] || 0;
    if (current >= item.count) return;

    // اهتزاز قصير عند العدّة الناجحة فقط، لا عند الضغط على ذكر مكتمل.
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(30);
    }
    setCompletedCounts((prev) => {
      const latest = prev[item.id] || 0;
      if (latest >= item.count) return prev;
      return { ...prev, [item.id]: latest + 1 };
    });
  };

  const handleCopyDhikr = async (item: DhikrItem) => {
    const text = [
      item.title ?? null,
      item.text,
      item.fadl ? `الفضل: ${item.fadl}` : null,
      `التكرار: ${item.count}`,
      item.source ? `المصدر: ${item.source}` : null,
      item.hisn ?? null,
      item.takhrij ? `التخريج: ${item.takhrij}` : null,
      item.note ?? null,
      '— تطبيق رَوْحٌ وَرَيْحَانٌ',
    ]
      .filter((line): line is string => Boolean(line))
      .join('\n');

    if (copyFeedbackTimer.current !== null) {
      window.clearTimeout(copyFeedbackTimer.current);
    }

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(text);
      setCopyErrorId(null);
      setCopiedId(item.id);
    } catch {
      setCopiedId(null);
      setCopyErrorId(item.id);
    }

    copyFeedbackTimer.current = window.setTimeout(() => {
      setCopiedId(null);
      setCopyErrorId(null);
      copyFeedbackTimer.current = null;
    }, 3000);
  };

  const handleResetItem = (id: string) => {
    setCompletedCounts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleResetCategory = () => {
    setCompletedCounts((prev) => {
      const next = { ...prev };
      for (const item of items) {
        delete next[item.id];
      }
      return next;
    });
  };

  return (
    <section
      dir="rtl"
      className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6"
    >
      <RuhSvgDefs />

      {/* شريط العنوان والعودة */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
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

          <RuhCardEmblem variant="azkar-lantern" size="sm" className="shrink-0" />

          <div className="min-w-0">
            <h2
              className="font-surah-title font-bold text-xl sm:text-2xl truncate"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              الأذكار
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenNotificationSettings && (
            <button
              type="button"
              onClick={onOpenNotificationSettings}
              className="min-h-[40px] px-3 rounded-xl border flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer rwr-focus whitespace-nowrap"
              style={{
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text)',
              }}
              title="ضبط أوقات تنبيهات أذكار الصباح والمساء"
            >
              <Bell className="w-3.5 h-3.5 shrink-0" />
              <span>تنبيهات الأذكار</span>
            </button>
          )}

        <button
          type="button"
          onClick={handleResetCategory}
          disabled={completedInCategory === 0 && items.every((i) => !completedCounts[i.id])}
          className="min-h-[40px] px-3 rounded-xl border flex items-center gap-1.5 text-xs font-semibold transition-opacity cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed rwr-focus shrink-0 whitespace-nowrap"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-text-muted)',
          }}
          title="إعادة ضبط عداد هذا القسم"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>إعادة العداد</span>
        </button>
        </div>
      </div>

      {/* أزرار تصنيفات الأذكار */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        role="tablist"
        aria-label="تصنيفات الأذكار"
      >
        {AZKAR_CATEGORIES.map((cat) => {
          const isActive = cat.id === activeCategory;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveCategory(cat.id)}
              className="min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 border rwr-focus"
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
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* ملخص التقدم وشريطه بالنسبة الدقيقة من الصفر */}
      <div
        className="space-y-2 pb-3 border-b"
        style={{ borderColor: 'var(--theme-border)' }}
      >
        <div
          className="flex items-center justify-between gap-3 text-xs sm:text-sm tabular-nums"
          style={{ color: 'var(--theme-text-muted)' }}
        >
          <span>
            {AZKAR_CATEGORIES.find((c) => c.id === activeCategory)?.label} · {items.length} ذكراً
          </span>
          <span>
            المُتمَّم: {completedInCategory} / {items.length} ({categoryPercentLabel})
          </span>
        </div>
        <div
          className="h-2.5 rounded-full overflow-hidden border"
          style={{
            backgroundColor: 'var(--theme-surface-alt)',
            borderColor: 'var(--theme-border)',
          }}
          role="progressbar"
          aria-label="نسبة إنجاز قسم الأذكار"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(categoryPercent)}
          aria-valuetext={categoryPercentLabel}
        >
          <div
            className="h-full rounded-full transition-[width] duration-300"
            style={{
              width: `${categoryPercent}%`,
              backgroundColor: 'var(--theme-primary)',
            }}
          />
        </div>
      </div>

      {/* قائمة الأذكار */}
      <div className="space-y-4">
        {items.map((item) => {
          const done = completedCounts[item.id] || 0;
          const remaining = Math.max(0, item.count - done);
          const isCompleted = remaining === 0;

          return (
            <article
              key={item.id}
              id={`azkar-item-${item.id}`}
              className={`rounded-2xl border p-5 sm:p-6 transition-colors ${item.id === initialZikrId ? '' : 'rwr-offscreen-card'}`}
              style={{
                backgroundColor: isCompleted
                  ? 'var(--theme-surface-alt)'
                  : 'var(--theme-surface)',
                borderColor:
                  item.id === initialZikrId
                    ? 'var(--theme-accent)'
                    : isCompleted
                      ? 'var(--theme-primary)'
                      : 'var(--theme-border)',
              }}
            >
              {item.title && (
                <h3
                  className="mb-2 text-sm font-bold"
                  style={{ color: 'var(--theme-primary-text)' }}
                >
                  {item.title}
                </h3>
              )}

              {/* نص الذكر */}
              <button
                type="button"
                onClick={() => handleIncrement(item)}
                className="w-full text-right cursor-pointer focus:outline-none group"
                aria-label={`عدّ الذكر (${done} من ${item.count})`}
              >
                <p
                  className="font-surah-title text-[19px] sm:text-[21px] leading-[2.05] select-text"
                  style={{
                    color: 'var(--theme-text)',
                    opacity: isCompleted ? 0.78 : 1,
                  }}
                >
                  {item.text}
                </p>
              </button>

              {/* الفضل والمصدر والعداد التفاعلي */}
              <div
                className="mt-4 pt-3.5 border-t flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                style={{ borderColor: 'var(--theme-border)' }}
              >
                <div
                  className="text-xs sm:text-[13px] leading-relaxed space-y-0.5 min-w-0"
                  style={{ color: 'var(--theme-text-muted)' }}
                >
                  {item.fadl && <p>{item.fadl}</p>}
                  {item.source && (
                    <p className="opacity-85">
                      المصدر: {item.source}
                    </p>
                  )}
                  {item.hisn && (
                    <p className="opacity-85">{item.hisn}</p>
                  )}
                  {item.takhrij && (
                    <p className="opacity-85">
                      التخريج: {item.takhrij}
                    </p>
                  )}
                  {item.note && (
                    <p
                      className="rounded-lg border px-2.5 py-1.5 mt-1.5"
                      style={{ borderColor: 'var(--theme-border)' }}
                      role="note"
                    >
                      {item.note}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => void handleCopyDhikr(item)}
                    className="min-h-[42px] px-3 rounded-xl border flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer rwr-focus"
                    style={{
                      backgroundColor: 'var(--theme-surface)',
                      borderColor: 'var(--theme-border)',
                      color: 'var(--theme-accent-strong)',
                    }}
                    title="نسخ الذكر مع فضله ومصدره وتخريجه"
                    aria-label="نسخ الذكر مع فضله ومصدره وتخريجه"
                  >
                    {copiedId === item.id ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                    <span>{copiedId === item.id ? 'تم النسخ' : 'نسخ'}</span>
                  </button>
                  {onOpenShareStudio && (
                    <button
                      type="button"
                      onClick={() => onOpenShareStudio(item.id)}
                      className="min-h-[42px] px-3 rounded-xl border flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer rwr-focus"
                      style={{
                        backgroundColor: 'var(--theme-surface)',
                        borderColor: 'var(--theme-border)',
                        color: 'var(--theme-accent-strong)',
                      }}
                      title="تصميم بطاقة صورة لهذا الذكر"
                      aria-label="تصميم بطاقة صورة لهذا الذكر"
                    >
                      <ImageIcon className="w-4 h-4" />
                      <span>بطاقة صورة</span>
                    </button>
                  )}
                  {done > 0 && (
                    <button
                      type="button"
                      onClick={() => handleResetItem(item.id)}
                      className="min-h-[42px] min-w-[42px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer rwr-focus"
                      style={{
                        backgroundColor: 'var(--theme-surface)',
                        borderColor: 'var(--theme-border)',
                        color: 'var(--theme-text-muted)',
                      }}
                      title="إعادة عد هذا الذكر"
                      aria-label="إعادة عد هذا الذكر"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleIncrement(item)}
                    className="min-h-[42px] min-w-[116px] px-4 rounded-xl border font-bold text-sm flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer tabular-nums whitespace-nowrap rwr-focus"
                    style={
                      isCompleted
                        ? {
                            backgroundColor: 'var(--theme-primary)',
                            borderColor: 'var(--theme-primary)',
                            color: 'var(--theme-on-primary)',
                          }
                        : {
                            backgroundColor: 'var(--theme-primary-soft)',
                            borderColor: 'var(--theme-primary)',
                            color: 'var(--theme-primary-text)',
                          }
                    }
                  >
                    {isCompleted ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" />
                        <span>تمّ ({item.count})</span>
                      </>
                    ) : (
                      <span>
                        التكرار: {remaining} / {item.count}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {copyErrorId === item.id && (
                <p
                  className="mt-3 text-xs font-semibold"
                  style={{ color: 'var(--theme-danger, #B42318)' }}
                  role="alert"
                >
                  تعذّر نسخ الذكر إلى الحافظة. تحقق من إذن الحافظة في المتصفح ثم حاول مرة أخرى.
                </p>
              )}
              {copiedId === item.id && (
                <span className="sr-only" role="status">
                  تم نسخ الذكر مع عزوه كاملاً.
                </span>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
