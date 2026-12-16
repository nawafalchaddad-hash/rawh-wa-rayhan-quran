import React, { Dispatch, SetStateAction } from 'react';
import { Bookmark } from 'lucide-react';
import { OrnateSurahInfoCircle } from './mushafOrnaments';
import { ScholarlyEntryType } from '../data/surahVirtuesAndReasonsDb';

/**
 * شريط السورة والجزء في صفحة المصحف (الخطوة 24 المرحلة
 * السادسة، تفكيك الإطار الخطوة الثالثة، 2026-12-15): نقل
 * حرفي من mushafPageFrame دون تغيير شكل أو سلوك أو أسماء
 * خصائص. اسم السورة ورقمها ودائرتا (ف) و(س) ورقم الجزء
 * والأشرطة الملونة المعلقة. فتح النافذة العلمية والانتقال
 * للفاصل يبقيان في الأب MushafView وتمرر عبر الإطار
 * خصائص ونداءات بنفس أسمائها.
 */

export const MushafPageHeader: React.FC<{
  isDark: boolean;
  currentSurahName: string;
  currentSurahNumber: number;
  isControlsVisible: boolean;
  toggleControls: (force?: boolean) => void;
  setIsSurahModalOpen: Dispatch<SetStateAction<boolean>>;
  openSurahScholarlyModal: (surahNum: number, tab: ScholarlyEntryType) => void;
  currentJuzVerbal: string;
  setJuzModalTab: Dispatch<SetStateAction<'juz' | 'hizb'>>;
  setIsJuzModalOpen: Dispatch<SetStateAction<boolean>>;
  hasRedRibbon: boolean;
  hasGreenRibbon: boolean;
  hasBlueRibbon: boolean;
  setIsBookmarksSheetOpen: Dispatch<SetStateAction<boolean>>;
}> = ({
  isDark,
  currentSurahName,
  currentSurahNumber,
  isControlsVisible,
  toggleControls,
  setIsSurahModalOpen,
  openSurahScholarlyModal,
  currentJuzVerbal,
  setJuzModalTab,
  setIsJuzModalOpen,
  hasRedRibbon,
  hasGreenRibbon,
  hasBlueRibbon,
  setIsBookmarksSheetOpen,
}) => {
  return (
    <>
      {/* =================================================================
          TOP HEADER OF EVERY MUSHAF PAGE (1..604 WITHOUT EXCEPTION):
          - Right side (جهة اليمين): اسم السورة ورقم ترتيبها (مثال: سورة الكهف 18)
          - Left side (جهة اليسار): رقم الجزء (مثال: الجزء الخامس عشر)
         ================================================================= */}
      <div
        dir="rtl"
        data-no-dom-translate="true"
        data-no-page-tap="true"
        className="relative w-full max-w-[calc((100dvh-68px-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))*0.74)] mx-auto px-3 sm:px-4 pt-1 pb-0.5 flex items-center justify-between gap-2 z-25 shrink-0"
      >
        {/* جهة اليمين: اسم السورة ورقم ترتيبها (مثال: سورة الكهف 18)
            وبجواره دائرتا (ف) فضل السورة و(س) سبب نزولها تفتحان
            نافذة السورة الحالية الموثقة — الخطوة 23 */}
        <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (isControlsVisible) toggleControls(false);
            setIsSurahModalOpen(true);
          }}
          title={`سورة ${currentSurahName} ${currentSurahNumber} — اضغط لفتح فهرس السور`}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[13px] sm:text-[14.5px] font-extrabold transition-colors cursor-pointer select-none ${
            isDark
              ? 'bg-[#1a1713]/90 border-[#b99b66]/35 text-[#e6cf9e] hover:border-[#d4b67d]'
              : 'bg-[#f6efe0]/95 border-[#c8b282] text-[#4a381d] hover:border-[#9e814d]'
          }`}
        >
          <span>سورة {currentSurahName}</span>
          <span
            dir="ltr"
            data-no-dom-translate="true"
            style={{
              fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif",
              fontVariantNumeric: 'tabular-nums lining-nums'
            }}
            className="font-extrabold"
          >
            {currentSurahNumber}
          </span>
        </button>
        <OrnateSurahInfoCircle
          side="right"
          isDark={isDark}
          onClick={() => {
            if (isControlsVisible) toggleControls(false);
            openSurahScholarlyModal(currentSurahNumber, 'virtue');
          }}
        />
        <OrnateSurahInfoCircle
          side="left"
          isDark={isDark}
          onClick={() => {
            if (isControlsVisible) toggleControls(false);
            openSurahScholarlyModal(currentSurahNumber, 'reason');
          }}
        />
        </div>

        {/* أشرطة الفواصل الملونة داخل صف الترويسة بجانب الجزء،
            لا معلقة فوق سطر الآيات الأول فتحجب كلماته */}
        <div className="flex items-center gap-1 shrink-0">
        {hasRedRibbon && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (isControlsVisible) toggleControls(false);
              setIsBookmarksSheetOpen(true);
            }}
            className="bg-[#d92d20] text-white w-6 h-9 shadow-sm rounded-md flex items-center justify-center transition-transform hover:scale-105"
            title="الفاصل الأحمر محفوظ في هذه الصفحة"
            aria-label="الفاصل الأحمر محفوظ في هذه الصفحة، فتح الفواصل"
          >
            <Bookmark className="w-3.5 h-3.5 fill-current" />
          </button>
        )}
        {hasGreenRibbon && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (isControlsVisible) toggleControls(false);
              setIsBookmarksSheetOpen(true);
            }}
            className="bg-[#1b8a4e] text-white w-6 h-9 shadow-sm rounded-md flex items-center justify-center transition-transform hover:scale-105"
            title="الفاصل الأخضر محفوظ في هذه الصفحة"
            aria-label="الفاصل الأخضر محفوظ في هذه الصفحة، فتح الفواصل"
          >
            <Bookmark className="w-3.5 h-3.5 fill-current" />
          </button>
        )}
        {hasBlueRibbon && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (isControlsVisible) toggleControls(false);
              setIsBookmarksSheetOpen(true);
            }}
            className="bg-[#2563eb] text-white w-6 h-9 shadow-sm rounded-md flex items-center justify-center transition-transform hover:scale-105"
            title="الفاصل الأزرق محفوظ في هذه الصفحة"
            aria-label="الفاصل الأزرق محفوظ في هذه الصفحة، فتح الفواصل"
          >
            <Bookmark className="w-3.5 h-3.5 fill-current" />
          </button>
        )}
      </div>

        {/* جهة اليسار: رقم الجزء (مثال: الجزء الخامس عشر) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (isControlsVisible) toggleControls(false);
            setJuzModalTab('juz');
            setIsJuzModalOpen(true);
          }}
          title={`${currentJuzVerbal} — اضغط لفتح فهرس الأجزاء الثلاثين`}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[13px] sm:text-[14.5px] font-extrabold transition-colors cursor-pointer select-none ${
            isDark
              ? 'bg-[#1a1713]/90 border-[#b99b66]/35 text-[#e6cf9e] hover:border-[#d4b67d]'
              : 'bg-[#f6efe0]/95 border-[#c8b282] text-[#4a381d] hover:border-[#9e814d]'
          }`}
        >
          <span>{currentJuzVerbal}</span>
        </button>
      </div>

    </>
  );
};
