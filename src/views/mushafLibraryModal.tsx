import React, { Dispatch, SetStateAction } from 'react';
import { BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Copy, X } from 'lucide-react';
import { IslamicOrnament } from '../components/IslamicIcons';
import {
  LINGUISTIC_OPTIONS,
  LinguisticOption,
  ClassicalTafsirResult,
  MUYASSAR_ATTRIBUTION,
} from '../data/quranLinguistics';
import { sanitizeIslamicText } from '../utils/arabicTextSanitizer';
import { toArabicDigits } from '../utils/arabicNumbers';
import { PageAyah } from './mushafData';
import { UthmaniAyahMedallion } from './mushafOrnaments';

/**
 * نافذة مكتبة الآية بتبويباتها التسعة (الخطوة 24 المرحلة
 * الخامسة آخرها، 2026-12-15): نقل حرفي من MushafView دون
 * تغيير شكل أو سلوك أو أسماء خصائص. الحالة كلها تبقى في
 * الأب MushafView وتمرر خصائص ونداءات كما هي: التبويب
 * النشط ووضع الآية أو الصفحة كاملة ونص التفسير وإسناده
 * لمالكه الفعلي ونسخه باسم مصدره وحجم الخط والتنقل بين
 * الآيات.
 * ورقة محتوى نصفية للتفسير فقط (ملاحظات نواف 2026-12-17):
 * تبدأ بنحو نصف الشاشة فلا تغطي الصفحة كلها، وزر توسيع
 * يرفعها عند الحاجة وزر طي يعيدها، وإغلاق واضح.
 */

/**
 * التبويب النشط يُمرَّر إلى الظهور كاملاً عند تركيبه
 * وعند تبديله، فلا يبقى مقصوص الطرف على الهاتف الضيق.
 * مرجع ثابت على مستوى الوحدة بلا خطافات، فلا يعاد
 * التمرير مع كل تصيير ولا ينكسر استدعاء المكوّن دالةً.
 */
const scrollSelectedTabIntoView = (el: HTMLButtonElement | null): void => {
  el?.scrollIntoView({ block: 'nearest', inline: 'center' });
};

export const MushafLibraryModal: React.FC<{
  isLibraryOpen: boolean;
  setIsLibraryOpen: Dispatch<SetStateAction<boolean>>;
  selectedAyah: PageAyah | null;
  isDark: boolean;
  activeLibraryTab: LinguisticOption;
  setActiveLibraryTab: Dispatch<SetStateAction<LinguisticOption>>;
  currentPage: number;
  currentJuz: number;
  readerFontSize: number;
  setReaderFontSize: Dispatch<SetStateAction<number>>;
  libraryMode: 'ayah' | 'page';
  setLibraryMode: Dispatch<SetStateAction<'ayah' | 'page'>>;
  isLoadingPageTafsir: boolean;
  pageTafsirError: string | null;
  setPageTafsirRetryNonce: Dispatch<SetStateAction<number>>;
  pageTafsirItems: Array<{
    surahNumber: number;
    surahName: string;
    ayahNumber: number;
    ayahText: string;
    tafsir: string;
  }>;
  copiedPageAyahKey: string | null;
  setCopiedPageAyahKey: Dispatch<SetStateAction<string | null>>;
  showToast: (msg: string) => void;
  isLoadingLibrary: boolean;
  libraryTafsirResult: ClassicalTafsirResult | null;
  libraryIrabData: {
    summary: string;
    wordsAnalysis: string;
    sentencesGrammar: string;
  } | null;
  libraryContent: string;
  handleStepAyah: (direction: 'prev' | 'next') => void;
  isSheetExpanded?: boolean;
  setIsSheetExpanded?: Dispatch<SetStateAction<boolean>>;
}> = ({
  isLibraryOpen,
  setIsLibraryOpen,
  selectedAyah,
  isDark,
  activeLibraryTab,
  setActiveLibraryTab,
  currentPage,
  currentJuz,
  readerFontSize,
  setReaderFontSize,
  libraryMode,
  setLibraryMode,
  isLoadingPageTafsir,
  pageTafsirError,
  setPageTafsirRetryNonce,
  pageTafsirItems,
  copiedPageAyahKey,
  setCopiedPageAyahKey,
  showToast,
  isLoadingLibrary,
  libraryTafsirResult,
  libraryIrabData,
  libraryContent,
  handleStepAyah,
  isSheetExpanded = false,
  setIsSheetExpanded,
}) => {
  return (
    <>
      {/* =====================================================================
          LIBRARY MODAL / SHEET (المكتبة: معاني الكلمات، التفسير الميسر، ابن كثير، السعدي، الطبري، القرطبي، البغوي...)
          - تحميل فوري (0ms) من الكاش المحلي دون انتظار
          - التنقل بين الآيات مباشرة من داخل المكتبة دون إعادة تحميل
         ===================================================================== */}
      {/* =====================================================================
          TAFSIR & QURANIC LIBRARY WINDOW (نافذة التفسير وعلوم القرآن الموسّعة)
          - تفتح على مساحة كبيرة تشغل 88% إلى 90% من ارتفاع الشاشة
          - عنوان النافذة في الأعلى مع زر إغلاق واضح وأزرار تكبير/تصغير الخط
          - عرض الآية المحددة في الأعلى داخل مساحة مستقلة وأنيقة بخط المصحف العثماني الأصلي
          - نص التفسير هو العنصر الرئيسي ويأخذ أكبر مساحة ممكنة مع قابلية التمرير العمودي الكامل
          - مصدر التفسير واسم الكتاب والمؤلف في أسفل النافذة بعد انتهاء نص التفسير (وليس فوقه ولا يغطي النص)
          - أزرار الآية السابقة والآية التالية في موضع واضح ومستقل بالأسفل
         ===================================================================== */}
      {isLibraryOpen && selectedAyah && (
        <div
          onClick={() => setIsLibraryOpen(false)}
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
        >
          <div
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
        data-dialog-variant="sheet"
            aria-label="مكتبة الآية والتفسير"
            data-testid="tafsir-half-sheet"
            data-expanded={isSheetExpanded ? 'true' : 'false'}
            className={`w-full max-w-2xl ${isSheetExpanded ? 'h-[88dvh] sm:h-[90dvh]' : 'h-[55dvh] sm:h-[60dvh]'} max-h-[90dvh] rounded-t-[28px] sm:rounded-[28px] border shadow-2xl flex flex-col overflow-hidden transition-[height] duration-300 motion-reduce:transition-none ${
              isDark
                ? 'bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] border-[var(--theme-accent)]/20'
                : 'bg-[var(--theme-surface)] text-[var(--theme-text)] border-[var(--theme-border)]'
            }`}
          >
            {/* 1. Top Window Title Bar + Font Controls + Clear Close Button
                على الهاتف الضيق يلتف صف التحكم إلى سطر ثانٍ بدل
                ضغط العنوان وبيانات السورة/الآية حتى الابتور */}
            <div
              data-testid="tafsir-sheet-header"
              className={`flex flex-wrap items-center justify-between gap-x-2 gap-y-2 px-4 sm:px-6 py-3 sm:py-3.5 border-b shrink-0 ${
                isDark ? 'bg-[var(--theme-hero-bg)] border-white/10' : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
              }`}
            >
              <div className="flex items-center gap-2.5 flex-1 basis-[230px] min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[var(--theme-primary)]/15 border border-[var(--theme-primary)]/30 flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5 text-[var(--theme-primary-text)]" />
                </div>
                <div className="min-w-0">
                  <h3
                    className={`font-extrabold text-base sm:text-lg leading-snug ${
                      isDark ? 'text-[var(--theme-hero-text)]' : 'text-[var(--theme-text)]'
                    }`}
                  >
                    التفسير وعلوم القرآن — {activeLibraryTab.title}
                  </h3>
                  <p className="text-xs leading-snug text-[var(--theme-primary-text)] font-bold">
                    {libraryMode === 'page'
                      ? `تفسير الصفحة كاملة · صفحة ${toArabicDigits(currentPage)} · سورة ${selectedAyah.surah.name} · الجزء ${toArabicDigits(currentJuz)}`
                      : `سورة ${selectedAyah.surah.name} · الآية ${toArabicDigits(selectedAyah.numberInSurah)} · صفحة ${toArabicDigits(currentPage)}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 ms-auto">
                <button
                  type="button"
                  onClick={() => setIsSheetExpanded?.((prev) => !prev)}
                  aria-expanded={isSheetExpanded}
                  aria-label={isSheetExpanded ? 'طي ورقة التفسير إلى النصف' : 'توسيع ورقة التفسير'}
                  title={isSheetExpanded ? 'طي إلى النصف' : 'توسيع'}
                  className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-2.5 text-[13px] font-bold cursor-pointer ${isDark ? 'bg-[var(--theme-hero-bg)] border-white/10 text-[var(--theme-hero-text)]' : 'bg-[var(--theme-surface)] border-[var(--theme-border)] text-[var(--theme-text)]'}`}
                >
                  {isSheetExpanded ? <ChevronDown className="w-4 h-4" aria-hidden="true" /> : <ChevronUp className="w-4 h-4" aria-hidden="true" />}
                  {isSheetExpanded ? 'طي' : 'توسيع'}
                </button>
                {/* Font Size Controls (A+ / A-) */}
                <div
                  className={`flex items-center gap-1 border px-2 py-1 rounded-xl shadow-2xs ${
                    isDark ? 'bg-[var(--theme-hero-bg)] border-white/10' : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setReaderFontSize((p) => Math.max(16, p - 2))}
                    className={`px-1.5 py-0.5 text-xs font-extrabold hover:text-[var(--theme-primary-text)] cursor-pointer ${
                      isDark ? 'text-[var(--theme-text-muted)]' : 'text-[var(--theme-text)]'
                    }`}
                    title="تصغير خط التفسير"
                  >
                    A-
                  </button>
                  <span
                    className={`text-[11px] font-mono font-bold px-1 ${
                      isDark ? 'text-[var(--theme-text-muted)]' : 'text-[var(--theme-text-muted)]'
                    }`}
                  >
                    {toArabicDigits(readerFontSize)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setReaderFontSize((p) => Math.min(30, p + 2))}
                    className={`px-1.5 py-0.5 text-xs font-extrabold hover:text-[var(--theme-primary-text)] cursor-pointer ${
                      isDark ? 'text-[var(--theme-text-muted)]' : 'text-[var(--theme-text)]'
                    }`}
                    title="تكبير خط التفسير"
                  >
                    A+
                  </button>
                </div>

                {/* Clear Close Button */}
                <button
                  type="button"
                  onClick={() => setIsLibraryOpen(false)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer shadow-2xs ${
                    isDark
                      ? 'bg-[var(--theme-hero-bg)] hover:bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] border-white/10'
                      : 'bg-[var(--theme-surface)] hover:bg-[var(--theme-surface)] text-[var(--theme-text)] border-[var(--theme-border)]'
                  }`}
                  title="إغلاق نافذة التفسير"
                  aria-label="إغلاق نافذة التفسير"
                >
                  <X className={`w-4 h-4 ${isDark ? 'text-[var(--theme-hero-accent)]' : 'text-[var(--theme-text-muted)]'}`} />
                  <span>إغلاق</span>
                </button>
              </div>
            </div>

            {/* 2. Tafsir Book Selector Tabs (عند تغيير التفسير يتغير النص والمصدر معاً) */}
            <div
              className={`px-4 sm:px-6 py-2.5 border-b shrink-0 ${
                isDark ? 'bg-[var(--theme-hero-bg)] border-white/10' : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
              }`}
            >
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-px-4">
                <button
                  type="button"
                  ref={libraryMode === 'page' ? scrollSelectedTabIntoView : undefined}
                  data-tafsir-tab-selected={libraryMode === 'page' ? 'true' : undefined}
                  onClick={() =>
                    setLibraryMode((m) => (m === 'page' ? 'ayah' : 'page'))
                  }
                  aria-pressed={libraryMode === 'page'}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    libraryMode === 'page'
                      ? 'bg-[var(--theme-primary)] text-[var(--theme-on-primary)] shadow-xs'
                      : isDark
                      ? 'bg-[var(--theme-hero-bg)] text-[var(--theme-text-muted)] border border-white/10 hover:bg-[var(--theme-hero-bg)]'
                      : 'bg-[var(--theme-surface)] text-[var(--theme-text)] border border-[var(--theme-border)] hover:bg-[var(--theme-surface)]'
                  }`}
                >
                  تفسير الصفحة كاملة
                </button>
                {LINGUISTIC_OPTIONS.map((opt) => {
                  const isSelected =
                    libraryMode === 'ayah' && activeLibraryTab.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      ref={isSelected ? scrollSelectedTabIntoView : undefined}
                      data-tafsir-tab-selected={isSelected ? 'true' : undefined}
                      aria-pressed={isSelected}
                      onClick={() => {
                        setLibraryMode('ayah');
                        setActiveLibraryTab(opt);
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--theme-primary)] text-[var(--theme-on-primary)] shadow-xs'
                          : isDark
                          ? 'bg-[var(--theme-hero-bg)] text-[var(--theme-text-muted)] border border-white/10 hover:bg-[var(--theme-hero-bg)]'
                          : 'bg-[var(--theme-surface)] text-[var(--theme-text)] border border-[var(--theme-border)] hover:bg-[var(--theme-surface)]'
                      }`}
                    >
                      {opt.title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Selected Ayah in an Independent, Elegant Container at the Top in Original Uthmani Font */}
            {libraryMode === 'ayah' && (
            <div className="px-4 sm:px-6 pt-3.5 pb-2 shrink-0">
              <div
                className={`px-4 py-3 sm:py-3.5 rounded-2xl border shadow-2xs max-h-[22dvh] overflow-y-auto ${
                  isDark
                    ? 'bg-[var(--theme-hero-bg)] border-[var(--theme-accent)]/25'
                    : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
                }`}
              >
                <p
                  data-quran-preserve="true"
                  dir="rtl"
                  className={`font-mushaf-uthmani text-[21px] sm:text-[24px] leading-[2.05] text-center ${
                    isDark ? 'text-[var(--theme-hero-text)]' : 'text-[var(--theme-text)]'
                  }`}
                >
                  <span>{selectedAyah.text} </span>
                  <UthmaniAyahMedallion
                    ayahNumber={selectedAyah.numberInSurah}
                    className="w-[24px] h-[24px] sm:w-[26px] sm:h-[26px]"
                  />
                </p>
              </div>
            </div>

            )}

            {/* 4. Main Scrollable Tafsir Text Area + 5. Source Attribution Placed AFTER the End of the Tafsir Text */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-2.5">
              {libraryMode === 'page' ? (
                <div className="space-y-4 pb-2">
                  <div
                    className={`rounded-2xl border p-4 shadow-2xs ${
                      isDark
                        ? 'bg-[var(--theme-hero-bg)] border-[var(--theme-accent)]/20'
                        : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--theme-primary-text)]">
                      <BookOpen className="w-4 h-4 shrink-0" />
                      <span>
                        التفسير الميسر — تفسير الصفحة كاملة، صفحة{' '}
                        {toArabicDigits(currentPage)}
                      </span>
                    </div>
                    <p
                      className={`text-xs font-bold mt-1 ${
                        isDark ? 'text-[var(--theme-text-muted)]' : 'text-[var(--theme-text-muted)]'
                      }`}
                    >
                      سورة {selectedAyah.surah.name} · الجزء{' '}
                      {toArabicDigits(currentJuz)} · كل آيات الصفحة الحالية
                      متتالية في قائمة واحدة
                    </p>
                    <p
                      className={`text-xs mt-1 ${
                        isDark ? 'text-[var(--theme-text-muted)]' : 'text-[var(--theme-text-muted)]'
                      }`}
                    >
                      {MUYASSAR_ATTRIBUTION}
                    </p>
                  </div>
                  {isLoadingPageTafsir ? (
                    <div
                      className={`py-16 text-center space-y-3 rounded-2xl border p-6 ${
                        isDark ? 'bg-[var(--theme-hero-bg)] border-white/10' : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
                      }`}
                    >
                      <IslamicOrnament className="w-8 h-8 text-[var(--theme-primary-text)] animate-spin mx-auto" />
                      <p className="text-sm font-bold">
                        جاري تحميل التفسير الميسر للصفحة...
                      </p>
                    </div>
                  ) : pageTafsirError ? (
                    <div
                      role="alert"
                      className={`p-5 rounded-2xl border text-sm font-bold leading-relaxed text-center space-y-3 ${
                        isDark
                          ? 'bg-[var(--theme-hero-accent)]/10 border-[var(--theme-accent)]/40 text-[var(--theme-hero-accent)]'
                          : 'bg-[var(--theme-accent-soft)] border-[var(--theme-accent)] text-[var(--theme-accent-strong)]'
                      }`}
                    >
                      <p>{pageTafsirError}</p>
                      <button
                        type="button"
                        onClick={() => setPageTafsirRetryNonce((n) => n + 1)}
                        className="px-5 py-2 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-on-primary)] text-xs font-bold cursor-pointer"
                      >
                        إعادة المحاولة
                      </button>
                    </div>
                  ) : (
                    pageTafsirItems.map((item) => {
                      const itemKey = `${item.surahNumber}-${item.ayahNumber}`;
                      const isCopied = copiedPageAyahKey === itemKey;
                      return (
                        <div
                          key={itemKey}
                          className={`rounded-2xl border p-5 shadow-2xs space-y-3 ${
                            isDark
                              ? 'bg-[var(--theme-hero-bg)] border-white/10'
                              : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[var(--theme-primary-text)]">
                              سورة {item.surahName} · الآية{' '}
                              {toArabicDigits(item.ayahNumber)}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                // النسخ الحرفي: الآية والتفسير كما هما دون تطبيع،
                                // بإسناد الميسر الكامل ونسبة مركز تفسير وترخيصه وتذييل التطبيق
                                const text = `﴿ ${item.ayahText} ﴾\n[سورة ${item.surahName}: ${item.ayahNumber}]\n\nالتفسير الميسر:\n${item.tafsir}\n(المصدر: ${MUYASSAR_ATTRIBUTION})\n\n---\nرَوْحٌ وَرَيْحَانٌ | تطبيق إسلامي مجاني، دون إعلانات أو اشتراكات أو مقابل مالي`;
                                if (!navigator.clipboard) {
                                  showToast('تعذّر النسخ في هذا المتصفح حالياً');
                                  return;
                                }
                                navigator.clipboard
                                  .writeText(text)
                                  .then(() => {
                                    setCopiedPageAyahKey(itemKey);
                                    setTimeout(
                                      () => setCopiedPageAyahKey(null),
                                      2500
                                    );
                                  })
                                  .catch(() =>
                                    showToast('تعذّر النسخ حالياً، أعد المحاولة')
                                  );
                              }}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer shrink-0 ${
                                isDark
                                  ? 'bg-[var(--theme-hero-bg)] hover:bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] border-white/10'
                                  : 'bg-[var(--theme-surface)] hover:bg-[var(--theme-surface)] text-[var(--theme-text)] border-[var(--theme-border)]'
                              }`}
                              title="نسخ الآية وتفسيرها الميسر مع المصدر"
                              aria-label={`نسخ تفسير الآية ${item.ayahNumber}`}
                            >
                              {isCopied ? (
                                <Check className="w-3.5 h-3.5 text-[var(--theme-primary-text)]" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{isCopied ? 'تم النسخ' : 'نسخ'}</span>
                            </button>
                          </div>
                          <p
                            data-quran-preserve="true"
                            dir="rtl"
                            className={`font-mushaf-uthmani leading-[2.05] text-right ${
                              isDark ? 'text-[var(--theme-hero-text)]' : 'text-[var(--theme-text)]'
                            }`}
                            style={{ fontSize: `${readerFontSize + 4}px` }}
                          >
                            ﴿ {item.ayahText} ﴾
                          </p>
                          <div className="space-y-1.5">
                            <span className="text-[11px] font-bold text-[var(--theme-primary-text)] block">
                              التفسير الميسر:
                            </span>
                            <p
                              dir="rtl"
                              className={`text-justify font-sans ${
                                isDark ? 'text-[var(--theme-hero-text)]' : 'text-[var(--theme-text)]'
                              }`}
                              style={{
                                fontSize: `${readerFontSize}px`,
                                lineHeight: 2.05,
                              }}
                            >
                              {sanitizeIslamicText(item.tafsir)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              ) : isLoadingLibrary ? (
                <div
                  className={`py-16 text-center space-y-3 rounded-2xl border p-6 ${
                    isDark ? 'bg-[var(--theme-hero-bg)] border-white/10' : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
                  }`}
                >
                  <IslamicOrnament className="w-8 h-8 text-[var(--theme-primary-text)] animate-spin mx-auto" />
                  <p
                    className={`text-sm font-bold ${
                      isDark ? 'text-[var(--theme-text-muted)]' : 'text-[var(--theme-text-muted)]'
                    }`}
                  >
                    جاري تحضير {activeLibraryTab.title}...
                  </p>
                </div>
              ) : (
                <div
                  className={`rounded-2xl border p-5 sm:p-6 shadow-2xs space-y-6 ${
                    isDark ? 'bg-[var(--theme-hero-bg)] border-white/10' : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
                  }`}
                >
                  {libraryTafsirResult?.notice && (
                    <div
                      role={libraryTafsirResult.isFallback ? 'alert' : 'note'}
                      data-testid="tafsir-result-notice"
                      className={`p-4 rounded-2xl border text-sm font-bold leading-relaxed ${
                        libraryTafsirResult.isFallback
                          ? isDark
                            ? 'bg-[var(--theme-hero-accent)]/10 border-[var(--theme-accent)]/40 text-[var(--theme-hero-accent)]'
                            : 'bg-[var(--theme-accent-soft)] border-[var(--theme-accent)] text-[var(--theme-accent-strong)]'
                          : isDark
                            ? 'bg-[var(--theme-primary)]/10 border-[var(--theme-primary)]/30 text-[var(--theme-primary-soft)]'
                            : 'bg-[var(--theme-primary-soft)] border-[var(--theme-primary)] text-[var(--theme-primary-text)]'
                      }`}
                    >
                      تنبيه: {libraryTafsirResult.notice}
                    </div>
                  )}

                  {/* Primary Tafsir / Linguistic Text */}
                  {libraryIrabData ? (
                    <div
                      className={`space-y-4 ${isDark ? 'text-[var(--theme-hero-text)]' : 'text-[var(--theme-text)]'}`}
                      style={{ fontSize: `${readerFontSize}px`, lineHeight: 2.05 }}
                    >
                      <div
                        className={`p-4 rounded-2xl border ${
                          isDark
                            ? 'bg-[var(--theme-hero-bg)] border-white/10'
                            : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
                        }`}
                      >
                        <h5 className="font-bold text-sm text-[var(--theme-primary-text)] mb-1.5">
                          الخلاصة الإعرابية:
                        </h5>
                        <p className="text-justify">{libraryIrabData.summary}</p>
                      </div>
                      <div
                        className={`p-4 rounded-2xl border whitespace-pre-line ${
                          isDark
                            ? 'bg-[var(--theme-hero-bg)] border-white/10'
                            : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
                        }`}
                      >
                        <h5 className="font-bold text-sm text-[var(--theme-primary-text)] mb-1.5">
                          إعراب المفردات والكلمات:
                        </h5>
                        {libraryIrabData.wordsAnalysis}
                      </div>
                      <div
                        className={`p-4 rounded-2xl border whitespace-pre-line ${
                          isDark
                            ? 'bg-[var(--theme-hero-bg)] border-white/10'
                            : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
                        }`}
                      >
                        <h5 className="font-bold text-sm text-[var(--theme-primary-text)] mb-1.5">
                          إعراب الجمل وأشباه الجمل:
                        </h5>
                        {libraryIrabData.sentencesGrammar}
                      </div>
                    </div>
                  ) : (
                    <div
                      dir="rtl"
                      className={`text-justify font-sans ${
                        isDark ? 'text-[var(--theme-hero-text)]' : 'text-[var(--theme-text)]'
                      }`}
                      style={{ fontSize: `${readerFontSize}px`, lineHeight: 2.05 }}
                    >
                      <p className="whitespace-pre-line">{sanitizeIslamicText(libraryContent)}</p>
                    </div>
                  )}

                  {/* Source Attribution Card Placed Strictly AFTER the End of the Tafsir Text */}
                  <div
                    className={`pt-4 mt-4 border-t-2 border-dashed ${
                      isDark ? 'border-white/10' : 'border-[var(--theme-border)]'
                    }`}
                  >
                    <div
                      className={`p-4 rounded-2xl border space-y-1.5 ${
                        isDark
                          ? 'bg-[var(--theme-hero-bg)] border-[var(--theme-accent)]/20'
                          : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--theme-primary-text)]">
                        <BookOpen className="w-4 h-4 shrink-0" />
                        <span>مصدر التفسير المعتمد</span>
                      </div>
                      <div
                        className={`text-sm font-extrabold ${
                          isDark ? 'text-[var(--theme-hero-text)]' : 'text-[var(--theme-text)]'
                        }`}
                      >
                        الكتاب:{' '}
                        {libraryTafsirResult?.actualSource === 'muyassar' &&
                        libraryTafsirResult.isFallback
                          ? 'التفسير الميسر (بديل احتياطي)'
                          : libraryTafsirResult?.actualSource === 'unavailable'
                            ? 'غير متاح حالياً'
                            : activeLibraryTab.title}
                      </div>
                      <div
                        className={`text-xs font-bold ${
                          isDark ? 'text-[var(--theme-hero-accent)]/90' : 'text-[var(--theme-accent-strong)]'
                        }`}
                      >
                        المؤلف:{' '}
                        {libraryTafsirResult?.isFallback &&
                        libraryTafsirResult.actualSource === 'muyassar'
                          ? 'مجمع الملك فهد لطباعة المصحف الشريف'
                          : libraryTafsirResult?.actualSource === 'unavailable'
                            ? '—'
                            : activeLibraryTab.author}
                      </div>
                      <div
                        className={`text-xs leading-relaxed ${
                          isDark ? 'text-[var(--theme-text-muted)]' : 'text-[var(--theme-text-muted)]'
                        }`}
                      >
                        المصدر:{' '}
                        {libraryTafsirResult?.isFallback &&
                        libraryTafsirResult.actualSource === 'muyassar'
                          ? MUYASSAR_ATTRIBUTION
                          : libraryTafsirResult?.actualSource === 'unavailable'
                            ? 'تعذّر الجلب، فلا نص منسوباً إلى أي تفسير'
                            : activeLibraryTab.sourceBook}
                      </div>
                      {libraryContent && !libraryIrabData && (
                        <button
                          type="button"
                          onClick={() => {
                            const actualTitle =
                              libraryTafsirResult?.actualSource === 'muyassar' &&
                              libraryTafsirResult.isFallback
                                ? 'التفسير الميسر (بديل احتياطي)'
                                : libraryTafsirResult?.actualSource === 'unavailable'
                                  ? null
                                  : activeLibraryTab.title;
                            const ayahRef = `﴿${selectedAyah.text}﴾ [${selectedAyah.surah.name}: ${toArabicDigits(selectedAyah.numberInSurah)}]`;
                            const copied = actualTitle
                              ? `${ayahRef}\n[${actualTitle}]\n${libraryTafsirResult?.notice ? `[تنبيه: ${libraryTafsirResult.notice}]\n` : ''}${libraryContent}${libraryTafsirResult?.actualSource === 'muyassar' ? `\n(المصدر: ${MUYASSAR_ATTRIBUTION})` : ''}`
                              : `${ayahRef}\n${libraryContent}`;
                            if (navigator.clipboard) {
                              void navigator.clipboard.writeText(copied);
                            }
                            showToast('تم نسخ الآية ومرجعها والنص باسم مصدره الفعلي');
                          }}
                          className={`mt-2 flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                            isDark
                              ? 'bg-[var(--theme-hero-bg)] hover:bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] border-white/10'
                              : 'bg-[var(--theme-surface)] hover:bg-[var(--theme-surface)] text-[var(--theme-text)] border-[var(--theme-border)]'
                          }`}
                        >
                          <Copy className="w-3.5 h-3.5" />
                          نسخ باسم المصدر الفعلي
                        </button>
                      )}
                      {activeLibraryTab.description && !libraryTafsirResult?.isFallback && (
                        <div
                          className={`text-[11px] leading-relaxed pt-0.5 ${
                            isDark ? 'text-[var(--theme-text-muted)]' : 'text-[var(--theme-text-muted)]'
                          }`}
                        >
                          نبذة: {activeLibraryTab.description}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 6. Bottom Navigation Bar: Previous Ayah / Next Ayah / Close (لا يغطي نص التفسير) */}
            <div
              className={`px-4 sm:px-6 py-3 border-t flex items-center justify-between gap-2 shrink-0 ${
                isDark ? 'bg-[var(--theme-hero-bg)] border-white/10' : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
              }`}
            >
              <button
                type="button"
                onClick={() => handleStepAyah('prev')}
                className={`flex-1 sm:flex-initial px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-2xs ${
                  isDark
                    ? 'bg-[var(--theme-hero-bg)] hover:bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] border-white/10'
                    : 'bg-[var(--theme-surface)] hover:bg-[var(--theme-surface)] text-[var(--theme-text)] border-[var(--theme-border)]'
                }`}
                title="الآية السابقة"
              >
                <ChevronRight className="w-4 h-4 text-[var(--theme-primary-text)]" />
                <span>الآية السابقة</span>
              </button>

              <div
                className={`hidden sm:flex items-center gap-1.5 text-xs font-bold ${
                  isDark ? 'text-[var(--theme-hero-accent)]/90' : 'text-[var(--theme-text-muted)]'
                }`}
              >
                <span>سورة {selectedAyah.surah.name}</span>
                <span>•</span>
                <span>الآية {toArabicDigits(selectedAyah.numberInSurah)}</span>
              </div>

              <button
                type="button"
                onClick={() => handleStepAyah('next')}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-on-primary)] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                title="الآية التالية"
              >
                <span>الآية التالية</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
