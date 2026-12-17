import React, { Dispatch, SetStateAction } from 'react';
import { Mic, MicOff, ArrowRight, Maximize } from 'lucide-react';
import { VIEWPORT_CONTROL_PALETTES, type ColorThemeId } from '../utils/themeSystem';
import { SURAHS_LIST } from '../data/quranData';
import { toArabicDigits } from '../utils/arabicNumbers';
import {
  PageAyah,
  toWesternPageNumber,
  toEnglishHizbNumber,
} from './mushafData';
import { MushafPageNumberBadge } from './mushafOrnaments';
import { HizbStart } from '../utils/hizbQuarters';

/**
 * شريط أسفل صفحة المصحف (الخطوة 24 المرحلة السادسة،
 * تفكيك الإطار الخطوة الخامسة، 2026-12-15): نقل حرفي
 * من mushafPageFrame دون تغيير شكل أو سلوك أو أسماء
 * خصائص: زر الرجوع وزر التسميع وشارة رقم الصفحة
 * وشارة الحزب والربع. فتح نافذة الانتقال وحالة
 * التسميع وبيانات الحزب والربع باقية في الأب
 * MushafView وتمرر عبر الإطار خصائص ونداءات بنفس
 * أسمائها، والمكوّن داخل منفذ العرض نفسه فلا تتغير
 * بنية الصفحة.
 */

export const MushafBottomBar: React.FC<{
  currentPage: number;
  isDark: boolean;
  isControlsVisible: boolean;
  toggleControls: (force?: boolean) => void;
  onBackToSurahList: (() => void) | undefined;
  isTarteelMode: boolean;
  setIsTarteelMode: Dispatch<SetStateAction<boolean>>;
  setIsAyahSheetOpen: Dispatch<SetStateAction<boolean>>;
  setSelectedAyah: Dispatch<SetStateAction<PageAyah | null>>;
  selectedAyah: PageAyah | null;
  pageAyahs: PageAyah[];
  setIsJumpModalOpen: Dispatch<SetStateAction<boolean>>;
  hizbStartOnPage: (HizbStart & { topPct: number }) | null;
  currentHizbQuarterDisplay: { hizbNum: number; englishHizbStr: string; quarterFraction: string; fullLabel: string; hizbMeta: HizbStart };
  goToPage: (newPage: number, targetAyahNumInSurah?: number, targetSurahNum?: number, targetPosition?: 'first' | 'last') => void;
  setJuzModalTab: Dispatch<SetStateAction<'juz' | 'hizb'>>;
  setIsJuzModalOpen: Dispatch<SetStateAction<boolean>>;
  showToast: (msg: string) => void;
  /** «صفحة فقط» أسفل الصفحة برمز ونص (ملاحظات نواف 2026-12-17) */
  onEnterPureReading?: () => void;
  colorTheme?: ColorThemeId;
}> = ({
  currentPage,
  isDark,
  isControlsVisible,
  toggleControls,
  onBackToSurahList,
  isTarteelMode,
  setIsTarteelMode,
  setIsAyahSheetOpen,
  setSelectedAyah,
  selectedAyah,
  pageAyahs,
  setIsJumpModalOpen,
  hizbStartOnPage,
  currentHizbQuarterDisplay,
  goToPage,
  setJuzModalTab,
  setIsJuzModalOpen,
  showToast,
  onEnterPureReading,
  colorTheme = 'cream',
}) => {
  const purePalette = VIEWPORT_CONTROL_PALETTES[colorTheme][isDark ? 'dark' : 'light'];
  /* =================================================================
        DEDICATED BOTTOM FOOTER ROW (OUTSIDE THE 15 VERSE LINES):
        1. Center: Page Number inside its single ornate Islamic frame (٥٠٥)
        2. Left beside it (matching Screenshot_٢٠٢٦١١١٤_١٧١٠١٧_Ayah.jpg):
           Independent, compact, clearly bordered Hizb & Quarter frame (e.g. ١/٤ الحزب ٥١)
           with crisp readable numbers and ZERO overlap with any verse letter, diacritic, or ayah number!
       ================================================================= */
  return (
    <div
      data-no-page-tap="true"
      className="relative w-full max-w-full box-border mx-auto pt-1 pb-2 flex items-center justify-between gap-0.5 sm:gap-1 px-1 sm:px-4 z-20 shrink-0"
    >
      {/* Bottom-Right Controls: Back-to-Home Arrow Button + Free Tarteel Voice Recitation Mic Button */}
      <div className="flex items-center gap-1 sm:gap-2 min-w-0 shrink-0">
        <button
          type="button"
          data-testid="mushaf-back-home-btn"
          onClick={(e) => {
            e.stopPropagation();
            if (isTarteelMode) setIsTarteelMode(false);
            if (onBackToSurahList) onBackToSurahList();
          }}
          title="العودة إلى الواجهة الرئيسية"
          aria-label="العودة إلى الواجهة الرئيسية"
          className={`w-[36px] h-[44px] sm:w-[44px] shrink-0 rounded-full border flex items-center justify-center transition-all cursor-pointer select-none ${
            isDark
              ? 'bg-[#1c1914] border-[#b99b66] text-[#e6cf9e] hover:border-[#d8bc86] shadow-[inset_0_0_0_1.5px_rgba(185,155,102,0.28)]'
              : 'bg-[#f6efe0] border-[#b39868] text-[#4a381d] hover:border-[#8c734b] shadow-[inset_0_0_0_1.5px_rgba(179,152,104,0.32)]'
          }`}
        >
          <ArrowRight className="w-4 h-4" />
        </button>

        <button
          type="button"
          data-testid="tarteel-mic-btn"
          onClick={(e) => {
            e.stopPropagation();
            if (!isTarteelMode) {
              if (isControlsVisible) toggleControls(false);
              setIsAyahSheetOpen(false);
              setSelectedAyah(null);
            }
            setIsTarteelMode((prev) => !prev);
          }}
          title={
            isTarteelMode
              ? 'إيقاف تدريب الترتيل والعودة للصفحة'
              : 'تدريب على الترتيل (تسميع صوتي مجاني)'
          }
          aria-label={
            isTarteelMode
              ? 'إيقاف تدريب الترتيل'
              : 'بدء تدريب على الترتيل'
          }
          aria-pressed={isTarteelMode}
          className={`w-[36px] h-[44px] sm:w-[44px] shrink-0 rounded-full border flex items-center justify-center transition-all cursor-pointer select-none ${
            isTarteelMode
              ? 'bg-emerald-600 border-emerald-400 text-white shadow-md ring-4 ring-emerald-500/25'
              : isDark
              ? 'bg-[#1c1914] border-[#b99b66] text-[#e6cf9e] hover:border-[#d8bc86] shadow-[inset_0_0_0_1.5px_rgba(185,155,102,0.28)]'
              : 'bg-[#f6efe0] border-[#b39868] text-[#4a381d] hover:border-[#8c734b] shadow-[inset_0_0_0_1.5px_rgba(179,152,104,0.32)]'
          }`}
        >
          {isTarteelMode ? (
            <MicOff className="w-4 h-4" />
          ) : (
            <Mic className="w-4 h-4" />
          )}
        </button>
        {onEnterPureReading && (
          <button
            type="button"
            data-testid="mushaf-pure-reading-btn"
            aria-pressed={false}
            onClick={(e) => {
              e.stopPropagation();
              onEnterPureReading();
            }}
            title="صفحة فقط: ملء الشاشة بلا أشرطة ولا أزرار"
            aria-label="صفحة فقط: ملء الشاشة بلا أشرطة ولا أزرار"
            className="h-[44px] shrink-0 rounded-full border-2 flex items-center justify-center gap-0.5 sm:gap-1 px-1 sm:px-2.5 text-[11px] sm:text-[12.5px] whitespace-nowrap font-extrabold transition-all cursor-pointer select-none active:scale-95 motion-reduce:transition-none"
            style={{
              backgroundColor: purePalette.buttonBg,
              borderColor: purePalette.buttonBorder,
              color: purePalette.buttonText,
            }}
          >
            <Maximize className="w-4 h-4" aria-hidden="true" />
            <span>صفحة فقط</span>
          </button>
        )}
      </div>

      {/* Centered Page Number Frame (منتصف أسفل صفحة المصحف تماماً — 1..604 Western Arabic Numerals) */}
      <MushafPageNumberBadge
        page={currentPage}
        isDark={isDark}
        onClick={(e) => {
          e.stopPropagation();
          if (isControlsVisible) toggleControls(false);
          setIsJumpModalOpen(true);
        }}
      />

      {/* Independent, Compact, Clearly Bordered Hizb & Quarter Badge (ترقيم الحزب بالأرقام الإنجليزية الواضحة 1, 2, 3, 4 ... 60) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          const targetHizb = hizbStartOnPage || currentHizbQuarterDisplay.hizbMeta;
          if (currentPage !== targetHizb.page) {
            goToPage(targetHizb.page, targetHizb.ayah, targetHizb.surah);
            const sName =
              SURAHS_LIST.find((s) => s.number === targetHizb.surah)?.name || '';
            showToast(
              `الانتقال إلى بداية الحزب ${toEnglishHizbNumber(targetHizb.hizb)} (سورة ${sName}: الآية ${toArabicDigits(targetHizb.ayah)} - ص ${toWesternPageNumber(targetHizb.page)})`
            );
          } else {
            const startAyahObj = pageAyahs.find(
              (a) =>
                a.surah.number === targetHizb.surah &&
                a.numberInSurah === targetHizb.ayah
            );
            if (
              startAyahObj &&
              (!selectedAyah ||
                selectedAyah.surah.number !== startAyahObj.surah.number ||
                selectedAyah.numberInSurah !== startAyahObj.numberInSurah)
            ) {
              setSelectedAyah(startAyahObj);
              showToast(
                `بداية الحزب ${toEnglishHizbNumber(targetHizb.hizb)} — سورة ${startAyahObj.surah.name}: الآية ${toArabicDigits(targetHizb.ayah)}`
              );
            } else {
              if (isControlsVisible) toggleControls(false);
              setJuzModalTab('hizb');
              setIsJuzModalOpen(true);
            }
          }
        }}
        className="relative inline-flex shrink-0 items-center justify-center min-h-[44px] px-1.5 sm:px-3 cursor-pointer group select-none min-w-0"
        title={`${currentHizbQuarterDisplay.fullLabel} — اضغط للانتقال إلى بداية الحزب أو فتح فهرس الأحزاب`}
        aria-label={currentHizbQuarterDisplay.fullLabel}
      >
        {/* Neat double-bordered Islamic frame separating the Hizb & Quarter marker clearly */}
        <span
          className={`absolute inset-0 rounded-full border transition-colors ${
            isDark
              ? 'bg-[#1c1914] border-[#b99b66] group-hover:border-[#d8bc86] shadow-[inset_0_0_0_1.5px_rgba(185,155,102,0.28)]'
              : 'bg-[#f6efe0] border-[#b39868] group-hover:border-[#8c734b] shadow-[inset_0_0_0_1.5px_rgba(179,152,104,0.32)]'
          }`}
        />
        <span
          style={{
            fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif",
            fontVariantNumeric: 'tabular-nums lining-nums',
            fontFeatureSettings: '"calt" 0, "liga" 0, "clig" 0'
          }}
          className={`relative z-10 flex items-center gap-1 sm:gap-1.5 text-[12px] sm:text-[14px] font-bold leading-none whitespace-nowrap ${
            isDark ? 'text-[#f0e4ca]' : 'text-[#3d311f]'
          }`}
        >
          {currentHizbQuarterDisplay.quarterFraction && (
            <>
              <span
                dir="ltr"
                data-no-dom-translate="true"
                className={`font-extrabold ${
                  isDark ? 'text-[#e5c888]' : 'text-[#6e5225]'
                }`}
              >
                {currentHizbQuarterDisplay.quarterFraction}
              </span>
              <span
                className={`w-[1px] h-3.5 ${
                  isDark ? 'bg-[#b99b66]/45' : 'bg-[#b39868]/55'
                }`}
              />
            </>
          )}
          <span className="inline-flex items-center gap-1">
            <span>الحزب</span>
            <span
              dir="ltr"
              data-no-dom-translate="true"
              className="font-extrabold"
            >
              {currentHizbQuarterDisplay.englishHizbStr}
            </span>
          </span>
        </span>
      </button>
    </div>
  );
};
