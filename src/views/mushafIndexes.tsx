import React, { Dispatch, RefObject, SetStateAction } from 'react';
import {
  X,
  ChevronRight,
  ChevronLeft,
  ChevronsRight,
  ChevronsLeft,
  Search,
} from 'lucide-react';
import { IslamicArch } from '../components/IslamicIcons';
import { SURAHS_LIST } from '../data/quranData';
import { VirtualList } from '../components/VirtualList';
import { toArabicDigits } from '../utils/arabicNumbers';
import {
  ALL_30_JUZS,
  ALL_604_PAGES,
  toWesternPageNumber,
  toEnglishHizbNumber,
  ARABIC_JUZ_NAMES,
  JUZ_OPENING_WORDS,
} from './mushafData';
import { MUSHAF_60_HIZBS, HizbStart } from '../utils/hizbQuarters';

/**
 * فهارس المصحف المضمّنة ونافذة الانتقال إلى صفحة (الخطوة 24
 * المرحلة الرابعة، 2026-12-15): نقل حرفي من MushafView دون
 * تغيير شكل أو سلوك أو أسماء خصائص. الحالة كلها تبقى في الأب
 * MushafView وتمرر خصائص ونداءات كما هي: بحث السور المطبّع
 * وبطاقة الانتقال المباشر برقم الصفحة، وتبويبا الأجزاء
 * والأحزاب وبداياتها المشتقة من أرباع الأحزاب الموثقة، وشريط
 * تمرير الصفحات الذي يحرّر مسودة ويلتزم عند الإفلات فقط.
 */

export type MushafGoToPage = (
  newPage: number,
  targetAyahNumInSurah?: number,
  targetSurahNum?: number,
  targetPosition?: 'first' | 'last'
) => void;

export interface SurahIndexDirectPage {
  page: number;
  surahName: string;
  juz: number;
}

export const SurahIndexModal: React.FC<{
  isSurahModalOpen: boolean;
  setIsSurahModalOpen: Dispatch<SetStateAction<boolean>>;
  isDark: boolean;
  surahSearchText: string;
  setSurahSearchText: Dispatch<SetStateAction<string>>;
  surahIndexDirectPage: SurahIndexDirectPage | null;
  filteredSurahsForIndex: typeof SURAHS_LIST;
  currentSurahNumber: number;
  goToPage: MushafGoToPage;
}> = ({
  isSurahModalOpen,
  setIsSurahModalOpen,
  isDark,
  surahSearchText,
  setSurahSearchText,
  surahIndexDirectPage,
  filteredSurahsForIndex,
  currentSurahNumber,
  goToPage,
}) => (
  <>
    {/* Surahs Index Modal (فهرس السور الـ ١١٤ — Virtualized & Ghost-Free) */}
    {isSurahModalOpen && (
      <div
              onClick={() => setIsSurahModalOpen(false)}
        className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
        data-dialog-variant="modal"
          aria-label="فهرس السور"
          className={`border rounded-3xl max-w-lg w-full p-5 shadow-2xl space-y-4 max-h-[85dvh] flex flex-col ${
            isDark
              ? 'bg-[var(--theme-hero-bg)] border-[var(--theme-accent)]/30 text-[var(--theme-hero-text)]'
              : 'bg-[var(--theme-surface)] border-[var(--theme-accent)]/60 text-[var(--theme-text)]'
          }`}
        >
          <div
            className={`flex items-center justify-between pb-2.5 border-b ${
              isDark ? 'border-white/10' : 'border-[var(--theme-border)]'
            }`}
          >
            <div className="flex items-center gap-2">
              <IslamicArch className="w-5 h-5 text-[var(--theme-accent-strong)]" />
              <h3 className="font-bold text-[15.5px]">
                فهرس سور القرآن الكريم (١١٤)
              </h3>
            </div>
            <button
              data-dialog-close
              aria-label="إغلاق فهرس السور"
              onClick={() => setIsSurahModalOpen(false)}
              className="text-[var(--theme-text-muted)] hover:text-[var(--theme-hero-accent)] p-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative">
            <input
              type="text"
              placeholder="ابحث باسم السورة أو رقمها أو رقم الصفحة (١ - ٦٠٤)..."
              value={surahSearchText}
              onChange={(e) => setSurahSearchText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && surahIndexDirectPage) {
                  goToPage(surahIndexDirectPage.page);
                  setSurahSearchText('');
                  setIsSurahModalOpen(false);
                }
              }}
              className={`w-full pr-9 pl-3 py-2.5 rounded-xl border text-[13.5px] focus:outline-none focus:border-[var(--theme-accent)] ${
                isDark
                  ? 'bg-[var(--theme-hero-bg)] border-white/10 text-white'
                  : 'bg-[var(--theme-surface)] border-[var(--theme-border)] text-[var(--theme-text)]'
              }`}
            />
            <Search className="w-4 h-4 text-[var(--theme-text-muted)] absolute right-3 top-3" />
          </div>

          {surahIndexDirectPage && (
            <button
              type="button"
              data-testid="surah-index-direct-page"
              onClick={() => {
                goToPage(surahIndexDirectPage.page);
                setSurahSearchText('');
                setIsSurahModalOpen(false);
              }}
              className="w-full p-3 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-hero-bg)] text-[var(--theme-on-primary)] border border-[var(--theme-accent)]/60 flex items-center justify-between gap-2 text-right shadow-xs transition active:scale-[0.99] shrink-0 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="font-bold text-sm sm:text-base truncate">
                  الانتقال إلى صفحة {toArabicDigits(surahIndexDirectPage.page)} — سورة{' '}
                  {surahIndexDirectPage.surahName}
                </div>
                <div className="text-[11px] text-[var(--theme-primary-soft)] mt-0.5">
                  {ARABIC_JUZ_NAMES[surahIndexDirectPage.juz - 1]} · اضغط أو Enter للفتح مباشرة
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-white/15 text-xs font-bold shrink-0">
                فتح
              </span>
            </button>
          )}

          {filteredSurahsForIndex.length === 0 && !surahIndexDirectPage ? (
            <div className="text-center py-12 text-xs text-[var(--theme-text-muted)]">
              لم يتم العثور على سورة أو صفحة مطابقة لـ «{surahSearchText}»
            </div>
          ) : (
          <VirtualList
            items={filteredSurahsForIndex}
            itemHeight={64}
            maxHeight="60dvh"
            className="pr-1 flex-1"
            getKey={(s) => s.number}
            renderItem={(s) => (
              <div className="pb-1.5 h-full">
                <button
                  type="button"
                  aria-label={`فتح سورة ${s.name}، صفحة ${s.pageStart}`}
                  aria-current={currentSurahNumber === s.number ? 'page' : undefined}
                  onClick={() => {
                    goToPage(s.pageStart);
                    setIsSurahModalOpen(false);
                  }}
                  className={`cursor-pointer h-full w-full min-h-12 text-right flex items-center justify-between px-3 rounded-xl border ${
                    currentSurahNumber === s.number
                      ? isDark
                        ? 'bg-[var(--theme-hero-bg)] border-[var(--theme-accent)] text-[var(--theme-hero-accent)] font-bold'
                        : 'bg-[var(--theme-surface)] border-[var(--theme-accent)] text-[var(--theme-accent-strong)] font-bold'
                      : isDark
                      ? 'bg-[var(--theme-hero-bg)] border-white/10 hover:bg-[var(--theme-hero-bg)] text-[var(--theme-text-muted)]'
                      : 'bg-[var(--theme-surface)] border-[var(--theme-border)] hover:bg-[var(--theme-surface)] text-[var(--theme-text)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-8 h-8 shrink-0 rounded-lg border flex items-center justify-center font-mono text-[13px] ${
                        isDark
                          ? 'bg-[var(--theme-hero-bg)] border-[var(--theme-accent)]/30 text-[var(--theme-hero-accent)]'
                          : 'bg-[var(--theme-accent-soft)] border-[var(--theme-accent)] text-[var(--theme-accent-strong)]'
                      }`}
                    >
                      {s.number}
                    </span>
                    <div className="min-w-0">
                      <h4 className="text-[13.5px] sm:text-sm font-bold truncate">سورة {s.name}</h4>
                      <p className="text-[11.5px] text-[var(--theme-text-muted)] truncate">
                        {s.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} · {s.numberOfAyahs}{' '}
                        آية
                      </p>
                    </div>
                  </div>

                  <div className="text-left font-mono text-[13px] text-[var(--theme-text-muted)] shrink-0">
                    <span>ص {toArabicDigits(s.pageStart)}</span>
                  </div>
                </button>
              </div>
            )}
          />
          )}
        </div>
      </div>
    )}
  </>
);

export const JuzHizbIndexModal: React.FC<{
  isJuzModalOpen: boolean;
  setIsJuzModalOpen: Dispatch<SetStateAction<boolean>>;
  isDark: boolean;
  juzModalTab: 'juz' | 'hizb';
  setJuzModalTab: Dispatch<SetStateAction<'juz' | 'hizb'>>;
  currentJuz: number;
  currentHizbMeta: HizbStart;
  goToPage: MushafGoToPage;
  showToast: (msg: string) => void;
}> = ({
  isJuzModalOpen,
  setIsJuzModalOpen,
  isDark,
  juzModalTab,
  setJuzModalTab,
  currentJuz,
  currentHizbMeta,
  goToPage,
  showToast,
}) => (
  <>
    {/* Ajzaa (30) & Hizbs (60) Index Modal (فهرس الأجزاء الثلاثين والأحزاب الستين — Virtualized & Ghost-Free) */}
    {isJuzModalOpen && (
      <div
              onClick={() => setIsJuzModalOpen(false)}
        className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
        data-dialog-variant="modal"
          aria-label="فهرس الأجزاء والأحزاب"
          className={`border rounded-3xl max-w-lg w-full p-5 shadow-2xl space-y-4 max-h-[85dvh] flex flex-col ${
            isDark
              ? 'bg-[var(--theme-hero-bg)] border-[var(--theme-accent)]/30 text-[var(--theme-hero-text)]'
              : 'bg-[var(--theme-surface)] border-[var(--theme-accent)]/60 text-[var(--theme-text)]'
          }`}
        >
          <div
            className={`flex items-center justify-between pb-2.5 border-b ${
              isDark ? 'border-white/10' : 'border-[var(--theme-border)]'
            }`}
          >
            <div className="flex items-center gap-2">
              <IslamicArch className="w-5 h-5 text-[var(--theme-accent-strong)]" />
              <h3 className="font-bold text-[15.5px]">
                فهرس الأجزاء (٣٠) والأحزاب (٦٠)
              </h3>
            </div>
            <button
              data-dialog-close
              aria-label="إغلاق فهرس الأجزاء والأحزاب"
              onClick={() => setIsJuzModalOpen(false)}
              className="text-[var(--theme-text-muted)] hover:text-[var(--theme-hero-accent)] p-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Switcher Tabs: الأجزاء (٣٠) | الأحزاب (٦٠) */}
          <div
            className={`grid grid-cols-2 gap-1.5 p-1 rounded-2xl border ${
              isDark ? 'bg-[var(--theme-hero-bg)] border-white/10' : 'bg-[var(--theme-surface)] border-[var(--theme-border)]'
            }`}
          >
            <button
              type="button"
              onClick={() => setJuzModalTab('juz')}
              className={`py-2 rounded-xl text-[13.5px] font-extrabold cursor-pointer ${
                juzModalTab === 'juz'
                  ? 'bg-[var(--theme-primary)] text-[var(--theme-on-primary)] shadow-xs'
                  : isDark
                  ? 'text-[var(--theme-text-muted)] hover:text-white'
                  : 'text-[var(--theme-accent-strong)] hover:text-[var(--theme-text)]'
              }`}
            >
              الأجزاء (٣٠)
            </button>
            <button
              type="button"
              onClick={() => setJuzModalTab('hizb')}
              className={`py-2 rounded-xl text-[13.5px] font-extrabold cursor-pointer ${
                juzModalTab === 'hizb'
                  ? 'bg-[var(--theme-primary)] text-[var(--theme-on-primary)] shadow-xs'
                  : isDark
                  ? 'text-[var(--theme-text-muted)] hover:text-white'
                  : 'text-[var(--theme-accent-strong)] hover:text-[var(--theme-text)]'
              }`}
            >
              الأحزاب (٦٠)
            </button>
          </div>

          {juzModalTab === 'juz' ? (
            <VirtualList
              items={ALL_30_JUZS}
              columns={2}
              itemHeight={96}
              maxHeight="58dvh"
              className="pr-1 flex-1"
              getKey={(jNum) => jNum}
              renderItem={(jNum) => {
                const hizbFirst = MUSHAF_60_HIZBS[(jNum - 1) * 2];
                const startPage = hizbFirst ? hizbFirst.page : (jNum - 1) * 20 + 2;
                const startSurahName =
                  SURAHS_LIST.find((s) => s.number === hizbFirst?.surah)?.name || '';
                const isSelected = currentJuz === jNum;
                return (
                  <button
                    onClick={() => {
                      goToPage(startPage, hizbFirst?.ayah, hizbFirst?.surah);
                      setIsJuzModalOpen(false);
                    }}
                    className={`h-full p-3 rounded-2xl border text-right flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? isDark
                          ? 'bg-[var(--theme-hero-bg)] border-[var(--theme-accent)] text-[var(--theme-hero-accent)] font-bold'
                          : 'bg-[var(--theme-surface)] border-[var(--theme-accent)] text-[var(--theme-accent-strong)] font-bold'
                        : isDark
                        ? 'bg-[var(--theme-hero-bg)] border-white/10 hover:bg-[var(--theme-hero-bg)] text-[var(--theme-text-muted)]'
                        : 'bg-[var(--theme-surface)] border-[var(--theme-border)] hover:bg-[var(--theme-surface)] text-[var(--theme-text)]'
                    }`}
                  >
                    <span className="text-[13.5px] font-bold truncate">{ARABIC_JUZ_NAMES[jNum - 1]}</span>
                    <div className="text-[12px] opacity-85 mt-1 truncate">
                      ({JUZ_OPENING_WORDS[jNum - 1]}) · سورة {startSurahName}: الآية{' '}
                      {toArabicDigits(hizbFirst?.ayah ?? 1)}
                    </div>
                    <div className="flex items-center justify-between text-[11.5px] text-[var(--theme-text-muted)] font-mono mt-1.5">
                      <span>
                        الحزبان {toEnglishHizbNumber((jNum - 1) * 2 + 1)}-
                        {toEnglishHizbNumber(jNum * 2)}
                      </span>
                      <span>ص {toWesternPageNumber(startPage)}</span>
                    </div>
                  </button>
                );
              }}
            />
          ) : (
            <VirtualList
              items={MUSHAF_60_HIZBS}
              columns={2}
              itemHeight={96}
              maxHeight="58dvh"
              className="pr-1 flex-1"
              getKey={(hItem) => hItem.hizb}
              renderItem={(hItem) => {
                const isSelected = currentHizbMeta.hizb === hItem.hizb;
                const sName =
                  SURAHS_LIST.find((s) => s.number === hItem.surah)?.name || '';
                return (
                  <button
                    onClick={() => {
                      goToPage(hItem.page, hItem.ayah, hItem.surah);
                      setIsJuzModalOpen(false);
                      showToast(
                        `الانتقال إلى بداية الحزب ${toEnglishHizbNumber(hItem.hizb)} — سورة ${sName}: الآية ${toArabicDigits(hItem.ayah)} (ص ${toWesternPageNumber(hItem.page)})`
                      );
                    }}
                    className={`h-full p-3 rounded-2xl border text-right flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? isDark
                          ? 'bg-[var(--theme-hero-bg)] border-[var(--theme-accent)] text-[var(--theme-hero-accent)] font-bold'
                          : 'bg-[var(--theme-surface)] border-[var(--theme-accent)] text-[var(--theme-accent-strong)] font-bold'
                        : isDark
                        ? 'bg-[var(--theme-hero-bg)] border-white/10 hover:bg-[var(--theme-hero-bg)] text-[var(--theme-text-muted)]'
                        : 'bg-[var(--theme-surface)] border-[var(--theme-border)] hover:bg-[var(--theme-surface)] text-[var(--theme-text)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[13.5px] font-extrabold inline-flex items-center gap-1">
                        <span>الحزب</span>
                        <span dir="ltr" data-no-dom-translate="true">
                          {toEnglishHizbNumber(hItem.hizb)}
                        </span>
                      </span>
                      <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-[var(--theme-hero-accent)]/15 text-[var(--theme-accent-strong)] dark:text-[var(--theme-hero-accent)] font-bold">
                        الجزء {toArabicDigits(hItem.juz)}
                      </span>
                    </div>
                    <div className="text-[12.5px] opacity-85 mt-1 truncate">
                      سورة {sName}: الآية {toArabicDigits(hItem.ayah)}
                    </div>
                    <div className="text-[11.5px] text-[var(--theme-text-muted)] font-mono mt-1 text-left">
                      ص {toWesternPageNumber(hItem.page)}
                    </div>
                  </button>
                );
              }}
            />
          )}
        </div>
      </div>
    )}
  </>
);

export const JumpToPageModal: React.FC<{
  isJumpModalOpen: boolean;
  setIsJumpModalOpen: Dispatch<SetStateAction<boolean>>;
  currentPage: number;
  currentPageRef: RefObject<number>;
  jumpInputValue: string;
  setJumpInputValue: Dispatch<SetStateAction<string>>;
  jumpDraftPage: number;
  setJumpDraftPage: Dispatch<SetStateAction<number>>;
  jumpDraftPageRef: RefObject<number>;
  jumpSliderActiveRef: RefObject<boolean>;
  handleJumpSubmit: (e: React.FormEvent) => void;
  commitJumpDraftPage: () => void;
  navigateFromJumpModal: (page: number) => void;
  goToPage: MushafGoToPage;
  pagePaperColor: string;
  pageInkColor: string;
  frameColorValue: string;
  frameBandValue: string;
}> = ({
  isJumpModalOpen,
  setIsJumpModalOpen,
  currentPage,
  currentPageRef,
  jumpInputValue,
  setJumpInputValue,
  jumpDraftPage,
  setJumpDraftPage,
  jumpDraftPageRef,
  jumpSliderActiveRef,
  handleJumpSubmit,
  commitJumpDraftPage,
  navigateFromJumpModal,
  goToPage,
  pagePaperColor,
  pageInkColor,
  frameColorValue,
  frameBandValue,
}) => (
  <>
    {/* Jump To Page Modal: إدخال رقم، وشريط تمرير 1–604 يلتزم عند
        الإفلات، وأزرار سابقة/تالية و±10 منقولة من تذييل المصحف
        القديم (الخطوة 23)، وفهرس سريع. النافذة وحدها موضع هذه
        الأدوات، فلا شريط دائم يزاحم الصفحة أو وضع التركيز، وألوانها
        ألوان مظهر الصفحة نهاراً وليلاً */}
    {isJumpModalOpen && (
      <div
        onClick={() => setIsJumpModalOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setIsJumpModalOpen(false);
        }}
        role="dialog"
        aria-modal="true"
        data-dialog-variant="modal"
        aria-label="الانتقال إلى صفحة في المصحف"
        className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            backgroundColor: pagePaperColor,
            color: pageInkColor,
            borderColor: frameColorValue,
          }}
          className="border rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-4 max-h-[85dvh] flex flex-col"
        >
          <div
            className="flex items-center justify-between pb-2.5 border-b"
            style={{ borderColor: frameColorValue }}
          >
            <h3 className="font-bold text-[15.5px]">الانتقال إلى صفحة في المصحف (١ – ٦٠٤)</h3>
            <button
              type="button"
              onClick={() => setIsJumpModalOpen(false)}
              data-dialog-close
              aria-label="إغلاق نافذة الانتقال"
              className="p-1 cursor-pointer opacity-75 hover:opacity-100"
              style={{ color: pageInkColor }}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleJumpSubmit} className="space-y-3">
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                max="604"
                autoFocus
                aria-label="رقم الصفحة"
                placeholder={`أدخل رقم الصفحة (مثلاً: ${currentPage})`}
                value={jumpInputValue}
                onChange={(e) => setJumpInputValue(e.target.value)}
                style={{
                  backgroundColor: 'transparent',
                  borderColor: frameColorValue,
                  color: pageInkColor,
                }}
                className="flex-1 px-4 py-2.5 rounded-xl border font-mono text-center text-lg font-bold focus:outline-none"
              />
              <button
                type="submit"
                style={{ backgroundColor: frameColorValue, color: pagePaperColor }}
                className="px-5 py-2.5 rounded-xl font-bold text-[13.5px] cursor-pointer shrink-0"
              >
                انتقال
              </button>
            </div>
          </form>

          {/* شريط التمرير السريع: مسودة أثناء السحب، والتزام عند الإفلات */}
          <div className="space-y-1.5" data-testid="mushaf-page-jump-controls">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>
                الصفحة المحددة: {toArabicDigits(jumpDraftPage)} من ٦٠٤
              </span>
              {jumpDraftPage !== currentPage && (
                <span className="opacity-75">ينتقل عند إفلات الشريط</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono font-bold w-7 text-right opacity-75">
                ١
              </span>
              <input
                type="range"
                min={1}
                max={604}
                step={1}
                value={jumpDraftPage}
                data-testid="mushaf-page-slider"
                aria-label="شريط تمرير صفحات المصحف من ١ إلى ٦٠٤"
                onChange={(e) => {
                  const next = Math.max(1, Math.min(604, Number(e.target.value)));
                  jumpDraftPageRef.current = next;
                  setJumpDraftPage(next);
                  setJumpInputValue(String(next));
                }}
                onPointerDown={() => {
                  jumpSliderActiveRef.current = true;
                }}
                onPointerUp={commitJumpDraftPage}
                onPointerCancel={() => {
                  jumpSliderActiveRef.current = false;
                  jumpDraftPageRef.current = currentPageRef.current;
                  setJumpDraftPage(currentPageRef.current);
                  setJumpInputValue(String(currentPageRef.current));
                }}
                onTouchEnd={commitJumpDraftPage}
                onKeyUp={(e) => {
                  if (
                    ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)
                  ) {
                    commitJumpDraftPage();
                  }
                }}
                style={{ accentColor: frameColorValue }}
                className="flex-1 h-2 rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-[11px] font-mono font-bold w-9 text-left opacity-75">
                ٦٠٤
              </span>
            </div>

            {/* أزرار صريحة: ±10 والسابقة/التالية، معطلة عند الحدين */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="mushaf-jump-minus-10"
                  onClick={() => navigateFromJumpModal(currentPage - 10)}
                  disabled={currentPage <= 1}
                  aria-label="تراجع عشر صفحات"
                  title="تراجع ١٠ صفحات"
                  style={{ borderColor: frameColorValue, color: pageInkColor }}
                  className="px-2 py-1.5 rounded-lg border text-xs font-bold disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  <ChevronsRight className="w-3.5 h-3.5 inline" />
                  <span className="mr-0.5">١٠-</span>
                </button>
                <button
                  type="button"
                  data-testid="mushaf-jump-previous"
                  onClick={() => navigateFromJumpModal(currentPage - 1)}
                  disabled={currentPage <= 1}
                  aria-label="الصفحة السابقة"
                  style={{ backgroundColor: frameColorValue, color: pagePaperColor }}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold disabled:opacity-30 disabled:cursor-not-allowed transition flex items-center gap-1 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span>السابقة</span>
                </button>
              </div>

              <span
                className="text-sm font-bold px-3 py-0.5 rounded-full border"
                style={{
                  borderColor: frameColorValue,
                  backgroundColor: frameBandValue,
                  color: pageInkColor,
                }}
              >
                ﴿ {toArabicDigits(currentPage)} ﴾
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="mushaf-jump-next"
                  onClick={() => navigateFromJumpModal(currentPage + 1)}
                  disabled={currentPage >= 604}
                  aria-label="الصفحة التالية"
                  style={{ backgroundColor: frameColorValue, color: pagePaperColor }}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold disabled:opacity-30 disabled:cursor-not-allowed transition flex items-center gap-1 cursor-pointer"
                >
                  <span>التالية</span>
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  data-testid="mushaf-jump-plus-10"
                  onClick={() => navigateFromJumpModal(currentPage + 10)}
                  disabled={currentPage >= 604}
                  aria-label="تقدم عشر صفحات"
                  title="تقدم ١٠ صفحات"
                  style={{ borderColor: frameColorValue, color: pageInkColor }}
                  className="px-2 py-1.5 rounded-lg border text-xs font-bold disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  <span className="ml-0.5">١٠+</span>
                  <ChevronsLeft className="w-3.5 h-3.5 inline" />
                </button>
              </div>
            </div>
          </div>

          <div className="text-[11.5px] font-bold opacity-70">
            أو اختر الصفحة مباشرة من الفهرس السريع:
          </div>

          <VirtualList
            items={ALL_604_PAGES}
            columns={4}
            itemHeight={48}
            maxHeight="34dvh"
            className="pr-1 flex-1"
            getKey={(p) => p}
            renderItem={(pageNum) => {
              const isSelected = currentPage === pageNum;
              return (
                <button
                  type="button"
                  onClick={() => {
                    goToPage(pageNum);
                    setIsJumpModalOpen(false);
                  }}
                  style={{
                    borderColor: frameColorValue,
                    backgroundColor: isSelected ? frameBandValue : 'transparent',
                    color: pageInkColor,
                    outline: isSelected ? `2px solid ${frameColorValue}` : undefined,
                  }}
                  className="h-full rounded-xl border font-mono text-xs font-bold flex items-center justify-center cursor-pointer"
                >
                  {pageNum}
                </button>
              );
            }}
          />
        </div>
      </div>
    )}
  </>
);
