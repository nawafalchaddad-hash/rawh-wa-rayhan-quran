import React, { useState, useEffect } from 'react';
import { X, BookOpen, ShieldCheck, CheckCircle2, Info } from 'lucide-react';
import { SURAHS_LIST } from '../data/quranData';
import {
  ScholarlyEntryType,
  SurahScholarlyRecord,
  getApprovedSurahScholarlyRecords,
  NO_AUTHENTIC_VIRTUE_MESSAGE,
  NO_AUTHENTIC_REASON_MESSAGE
} from '../data/surahVirtuesAndReasonsDb';

interface SurahScholarlyModalProps {
  isOpen: boolean;
  surahNumber: number;
  initialTab: ScholarlyEntryType;
  isDark: boolean;
  onClose: () => void;
}

export const SurahScholarlyModal: React.FC<SurahScholarlyModalProps> = ({
  isOpen,
  surahNumber,
  initialTab,
  isDark,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<ScholarlyEntryType>(initialTab);
  const [records, setRecords] = useState<SurahScholarlyRecord[]>([]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, surahNumber, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setRecords(getApprovedSurahScholarlyRecords(surahNumber, activeTab));
  }, [isOpen, surahNumber, activeTab]);

  // الإغلاق بـEscape يعيد للمصحف كما هو دون تغيير صفحة أو موضع
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const surahMeta =
    SURAHS_LIST.find((s) => s.number === surahNumber) || SURAHS_LIST[0];

  const fullSurahRecords = records.filter((r) => r.scope === 'full-surah');
  const specificAyatRecords = records.filter((r) => r.scope === 'specific-ayat');

  return (
    <div
      data-no-page-tap="true"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-xs animate-fade-in"
      dir="rtl"
    >
      <div
        role="dialog"
        aria-modal="true"
        data-dialog-variant="modal"
        aria-label={activeTab === 'virtue' ? 'فضل السورة' : 'سبب نزول السورة'}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl max-h-[86dvh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden transition-colors ${
          isDark
            ? 'bg-[var(--theme-hero-bg)] border-[var(--theme-accent)]/40 text-[var(--theme-hero-text)]'
            : 'bg-[var(--theme-surface)] border-[var(--theme-border)] text-[var(--theme-text)]'
        }`}
      >
        {/* Modal Header */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0 ${
            isDark
              ? 'bg-[var(--theme-hero-bg)] border-[var(--theme-accent)]/25'
              : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              style={{
                fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif",
                lineHeight: 1
              }}
              className={`w-10 h-10 rounded-full border-2 inline-flex items-center justify-center text-center text-lg font-extrabold shrink-0 select-none ${
                isDark
                  ? 'bg-[var(--theme-hero-bg)] border-[var(--theme-border)] text-[var(--theme-accent-strong)]'
                  : 'bg-[var(--theme-surface)] border-[var(--theme-border)] text-[var(--theme-accent-strong)]'
              }`}
            >
              {activeTab === 'virtue' ? 'ف' : 'س'}
            </div>
            <div>
              <h3 className="font-quran text-xl sm:text-2xl font-bold leading-tight">
                سُورَةُ {surahMeta.name} {surahMeta.number}
              </h3>
              <p
                className={`text-xs font-semibold mt-0.5 ${
                  isDark ? 'text-[var(--theme-text-muted)]' : 'text-[var(--theme-text-muted)]'
                }`}
              >
                {activeTab === 'virtue'
                  ? 'فضل السورة وما صحّ فيها وفي آياتها من الأحاديث الثابتة'
                  : 'سبب نزول السورة أو آياتها من الروايات الصحيحة المسندة'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`p-2 rounded-full border transition-colors cursor-pointer ${
              isDark
                ? 'bg-white/5 border-white/10 text-[var(--theme-text-muted)] hover:bg-white/10'
                : 'bg-white/80 border-[var(--theme-border)] text-[var(--theme-accent-strong)] hover:bg-white'
            }`}
            data-dialog-close
            aria-label="إغلاق نافذة السورة"
            title="إغلاق نافذة السورة"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Switch Tabs: (ف) فضل السورة | (س) سبب النزول */}
        <div
          className={`px-5 py-2.5 border-b grid grid-cols-2 gap-2.5 shrink-0 ${
            isDark
              ? 'bg-[var(--theme-hero-bg)] border-white/10'
              : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveTab('virtue')}
            className={`py-2 px-3 rounded-2xl border text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'virtue'
                ? isDark
                  ? 'bg-[var(--theme-hero-accent)]/25 border-[var(--theme-border)] text-[var(--theme-hero-text)] shadow-xs'
                  : 'bg-[var(--theme-surface)] border-[var(--theme-border)] text-[var(--theme-accent-strong)] shadow-xs'
                : isDark
                ? 'bg-white/[0.03] border-white/10 text-[var(--theme-text-muted)] hover:text-[var(--theme-text-muted)]'
                : 'bg-white/60 border-[var(--theme-border)] text-[var(--theme-text-muted)] hover:text-[var(--theme-accent-strong)]'
            }`}
          >
            <span
              style={{
                fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif",
                lineHeight: 1
              }}
              className="w-6 h-6 rounded-full border border-current inline-flex items-center justify-center text-center text-sm font-extrabold leading-none shrink-0"
            >
              ف
            </span>
            <span>فضل السورة</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reason')}
            className={`py-2 px-3 rounded-2xl border text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'reason'
                ? isDark
                  ? 'bg-[var(--theme-hero-accent)]/25 border-[var(--theme-border)] text-[var(--theme-hero-text)] shadow-xs'
                  : 'bg-[var(--theme-surface)] border-[var(--theme-border)] text-[var(--theme-accent-strong)] shadow-xs'
                : isDark
                ? 'bg-white/[0.03] border-white/10 text-[var(--theme-text-muted)] hover:text-[var(--theme-text-muted)]'
                : 'bg-white/60 border-[var(--theme-border)] text-[var(--theme-text-muted)] hover:text-[var(--theme-accent-strong)]'
            }`}
          >
            <span
              style={{
                fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif",
                lineHeight: 1
              }}
              className="w-6 h-6 rounded-full border border-current inline-flex items-center justify-center text-center text-sm font-extrabold leading-none shrink-0"
            >
              س
            </span>
            <span>سبب نزول السورة</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {records.length === 0 ? (
            /* Exact Scientific Honesty Statement when no authentic report is established */
            <div
              className={`rounded-2xl border p-6 text-center space-y-3 ${
                isDark
                  ? 'bg-[var(--theme-hero-bg)] border-[var(--theme-accent)]/30'
                  : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
              }`}
            >
              <div
                className={`w-12 h-12 rounded-2xl border mx-auto flex items-center justify-center ${
                  isDark
                    ? 'bg-[var(--theme-hero-accent)]/15 border-[var(--theme-accent)]/35 text-[var(--theme-hero-text)]'
                    : 'bg-[var(--theme-surface)] border-[var(--theme-accent)] text-[var(--theme-text-muted)]'
                }`}
              >
                <ShieldCheck className="w-6 h-6" />
              </div>

              <p
                className={`text-sm sm:text-base font-extrabold leading-relaxed ${
                  isDark ? 'text-[var(--theme-hero-text)]' : 'text-[var(--theme-accent-strong)]'
                }`}
              >
                {activeTab === 'virtue'
                  ? NO_AUTHENTIC_VIRTUE_MESSAGE
                  : NO_AUTHENTIC_REASON_MESSAGE}
              </p>

              <p
                className={`text-xs leading-relaxed max-w-md mx-auto ${
                  isDark ? 'text-[var(--theme-text-muted)]' : 'text-[var(--theme-text-muted)]'
                }`}
              >
                {activeTab === 'virtue'
                  ? 'التزاماً بالمنهج العلمي لأئمة الحديث، لا نثبت في فضائل السور إلا ما صحّ أو حسُن إسناده، ولا نعتمد الأحاديث الضعيفة أو الموضوعة أو نخلط بين فضل القرآن العام وفضل السورة الخاص.'
                  : 'التزاماً بالضوابط الحديثية في أسباب النزول، لا نورد إلا الروايات المسندة الثابتة الصريحة، ولا نعرض المراسيل الضعيفة أو الاستنباطات التفسيرية على أنها أسباب نزول ثابتة.'}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* 1. Full Surah Scope Section */}
              {fullSurahRecords.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[var(--theme-hero-accent)]" />
                    <h4
                      className={`text-xs sm:text-sm font-extrabold ${
                        isDark ? 'text-[var(--theme-accent-strong)]' : 'text-[var(--theme-accent-strong)]'
                      }`}
                    >
                      {activeTab === 'virtue'
                        ? 'أولاً: ما ثبت في فضل السورة كاملة'
                        : 'أولاً: ما ثبت في سبب نزول السورة عموماً'}
                    </h4>
                  </div>

                  {fullSurahRecords.map((rec) => (
                    <ScholarlyRecordCard key={rec.id} record={rec} isDark={isDark} />
                  ))}
                </div>
              )}

              {/* 2. Specific Ayat Scope Section */}
              {specificAyatRecords.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[var(--theme-primary)]" />
                    <h4
                      className={`text-xs sm:text-sm font-extrabold ${
                        isDark ? 'text-[var(--theme-accent-strong)]' : 'text-[var(--theme-accent-strong)]'
                      }`}
                    >
                      {activeTab === 'virtue'
                        ? 'ثانياً: ما ثبت في فضل آيات محددة من السورة'
                        : 'ثانياً: ما ثبت في سبب نزول آيات محددة من السورة'}
                    </h4>
                  </div>

                  {specificAyatRecords.map((rec) => (
                    <ScholarlyRecordCard key={rec.id} record={rec} isDark={isDark} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div
          className={`px-5 py-3 border-t text-[11px] flex items-center justify-between gap-2 shrink-0 ${
            isDark
              ? 'bg-[var(--theme-hero-bg)] border-white/10 text-[var(--theme-text-muted)]'
              : 'bg-[var(--theme-surface)] border-[var(--theme-border)] text-[var(--theme-text-muted)]'
          }`}
        >
          <div className="flex items-center gap-1.5 font-semibold">
            <Info className="w-3.5 h-3.5 text-[var(--theme-hero-accent)] shrink-0" />
            <span>
              المصادر المعتمدة: صحيح البخاري، صحيح مسلم، السنن والمسند، وتفاسير الطبري وابن كثير والقرطبي بأحكام المحققين.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

const ScholarlyRecordCard: React.FC<{
  record: SurahScholarlyRecord;
  isDark: boolean;
}> = ({ record, isDark }) => {
  return (
    <div
      className={`rounded-2xl border p-4 space-y-3 transition-colors ${
        isDark
          ? 'bg-[var(--theme-hero-bg)] border-[var(--theme-accent)]/30'
          : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
      }`}
    >
      {/* Scope Badge & Grade Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-black/10 dark:border-white/10">
        <span
          className={`text-xs font-extrabold px-2.5 py-1 rounded-xl border ${
            record.scope === 'full-surah'
              ? isDark
                ? 'bg-[var(--theme-hero-accent)]/15 border-[var(--theme-accent)]/35 text-[var(--theme-hero-accent)]'
                : 'bg-[var(--theme-accent-soft)] border-[var(--theme-accent)] text-[var(--theme-accent-strong)]'
              : isDark
              ? 'bg-[var(--theme-primary)]/15 border-[var(--theme-primary)]/35 text-[var(--theme-primary-text)]'
              : 'bg-[var(--theme-primary-soft)] border-[var(--theme-primary)] text-[var(--theme-primary-text)]'
          }`}
        >
          {record.ayatScopeLabel}
        </span>

        <span
          className={`inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-1 rounded-xl border ${
            isDark
              ? 'bg-[var(--theme-primary)]/20 border-[var(--theme-primary)]/40 text-[var(--theme-primary-text)]'
              : 'bg-[var(--theme-primary-soft)] border-[var(--theme-primary)] text-[var(--theme-primary-text)]'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>الدرجة: {record.grade}</span>
        </span>
      </div>

      {/* Full Hadith / Narration Text */}
      <p
        className={`font-quran text-base sm:text-lg leading-[2.05] text-justify ${
          isDark ? 'text-[var(--theme-hero-text)]' : 'text-[var(--theme-text)]'
        }`}
      >
        {record.narrationText}
      </p>

      {/* Documented Metadata Grid */}
      <div
        className={`rounded-xl border p-3 text-xs space-y-1.5 ${
          isDark
            ? 'bg-[var(--theme-hero-bg)] border-white/10 text-[var(--theme-hero-text)]'
            : 'bg-[var(--theme-surface)] border-[var(--theme-border)] text-[var(--theme-text)]'
        }`}
      >
        <div>
          <span className="font-extrabold text-[var(--theme-accent-strong)] dark:text-[var(--theme-hero-accent)]">
            الصحابي الراوي:{' '}
          </span>
          <span className="font-semibold">{record.companionNarrator}</span>
        </div>

        <div>
          <span className="font-extrabold text-[var(--theme-accent-strong)] dark:text-[var(--theme-hero-accent)]">
            المصدر الأصلي ورقم الحديث:{' '}
          </span>
          <span className="font-semibold">
            {record.sourceBook} — {record.hadithOrPageNumber}
          </span>
        </div>

        <div>
          <span className="font-extrabold text-[var(--theme-accent-strong)] dark:text-[var(--theme-hero-accent)]">
            حكم العالم المصحح / المحسن:{' '}
          </span>
          <span className="font-semibold">{record.gradingScholarAndRef}</span>
        </div>

        {record.note && (
          <div className="rounded-lg border border-[var(--theme-accent)]/50 bg-[var(--theme-hero-accent)]/10 p-2.5 font-semibold leading-relaxed">
            {record.note}
          </div>
        )}

        <div className="pt-1 border-t border-black/10 dark:border-white/10 flex items-center gap-1.5 text-[11px] opacity-85">
          <BookOpen className="w-3.5 h-3.5 text-[var(--theme-hero-accent)] shrink-0" />
          <span>مرجع التوثيق والتحقق: {record.verificationReference}</span>
        </div>
      </div>
    </div>
  );
};
