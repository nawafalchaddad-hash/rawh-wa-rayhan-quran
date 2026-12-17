import React, { Dispatch, SetStateAction } from 'react';
import {
  Volume2,
  List,
  ChevronDown,
  Search,
  Star,
  Bookmark,
  ZoomIn,
  ZoomOut,
  Maximize,
  Minimize,
} from 'lucide-react';
import { IslamicArch } from '../components/IslamicIcons';
import { toArabicDigits } from '../utils/arabicNumbers';
import { toEnglishHizbNumber } from './mushafData';
import { HizbStart } from '../utils/hizbQuarters';

/**
 * شريط التحكم العلوي للمصحف (الخطوة 24 المرحلة السادسة،
 * تفكيك الإطار الخطوة الثانية، 2026-12-15): نقل حرفي من
 * mushafPageFrame دون تغيير شكل أو سلوك أو أسماء خصائص.
 * حالات فتح النوافذ وظهور الأشرطة تبقى في الأب
 * MushafView وتمرر عبر الإطار خصائص ونداءات بنفس
 * أسمائها.
 */

export const MushafTopBar: React.FC<{
  isControlsVisible: boolean;
  toggleControls: (force?: boolean) => void;
  isDark: boolean;
  currentSurahName: string;
  currentSurahNumber: number;
  setIsSurahModalOpen: Dispatch<SetStateAction<boolean>>;
  setIsBookmarksSheetOpen: Dispatch<SetStateAction<boolean>>;
  setIsFavoritesModalOpen: Dispatch<SetStateAction<boolean>>;
  setIsAudioRecitersOpen: Dispatch<SetStateAction<boolean>>;
  setIsJumpModalOpen: Dispatch<SetStateAction<boolean>>;
  currentJuz: number;
  currentHizbMeta: HizbStart;
  setJuzModalTab: Dispatch<SetStateAction<'juz' | 'hizb'>>;
  setIsJuzModalOpen: Dispatch<SetStateAction<boolean>>;
  sideProgressPercent: number;
  setIsConfirmingProgressReset: Dispatch<SetStateAction<boolean>>;
  setIsSideProgressDetailsOpen: Dispatch<SetStateAction<boolean>>;
  mushafZoomScale?: number;
  stepMushafZoom?: (direction: 1 | -1) => void;
  resetMushafZoom?: () => void;
  isMushafFullscreen?: boolean;
  toggleMushafFullscreen?: () => void;
}> = ({
  isControlsVisible,
  toggleControls,
  isDark,
  currentSurahName,
  currentSurahNumber,
  setIsSurahModalOpen,
  setIsBookmarksSheetOpen,
  setIsFavoritesModalOpen,
  setIsAudioRecitersOpen,
  setIsJumpModalOpen,
  currentJuz,
  currentHizbMeta,
  setJuzModalTab,
  setIsJuzModalOpen,
  sideProgressPercent,
  setIsConfirmingProgressReset,
  setIsSideProgressDetailsOpen,
  mushafZoomScale = 1,
  stepMushafZoom = () => {},
  resetMushafZoom = () => {},
  isMushafFullscreen = false,
  toggleMushafFullscreen = () => {},
}) => {
  const zoomBtnClass = `min-w-[48px] min-h-[48px] flex items-center justify-center rounded-xl border cursor-pointer disabled:opacity-40 disabled:cursor-default ${
    isDark
      ? 'bg-white/5 hover:bg-white/10 text-neutral-200 border-white/5'
      : 'bg-white/80 hover:bg-white text-[#5c492b] border-[#dfd1b2]'
  }`;
  return (
    <>
      {/* Top Mushaf Controls Bar (Revealed smoothly when swiping up or clicking top header, enlarged +1 step) */}
      <div
        className={`fixed top-0 inset-x-0 z-40 max-w-2xl mx-auto px-3 pt-[calc(env(safe-area-inset-top,0px)+8px)] pb-2 transition-all duration-300 ease-out ${
          isControlsVisible
            ? 'translate-y-0 opacity-100 pointer-events-auto'
            : '-translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`p-2.5 rounded-2xl border backdrop-blur-xl shadow-2xl flex flex-wrap items-center justify-between gap-1.5 ${
            isDark
              ? 'bg-[#1b1916]/95 border-amber-500/25 text-white'
              : 'bg-[#f5efe0]/95 border-[#d5c49e] text-[#2b2317]'
          }`}
        >
          <button
            onClick={() => {
              if (isControlsVisible) toggleControls(false);
              setIsSurahModalOpen(true);
            }}
            aria-label={`سورة ${currentSurahName} ${currentSurahNumber}، فتح فهرس السور`}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all cursor-pointer min-w-0 ${
              isDark
                ? 'bg-white/5 hover:bg-white/10 text-amber-200 border-white/5'
                : 'bg-white/80 hover:bg-white text-[#5c492b] border-[#dfd1b2]'
            }`}
          >
            <IslamicArch className={`w-4 h-4 ${isDark ? 'text-amber-400' : 'text-[#8b734b]'}`} />
            <div className="text-right">
              <span className="text-[13.5px] sm:text-sm font-extrabold">
                سورة {currentSurahName} {currentSurahNumber}
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 mr-0.5 ${isDark ? 'text-neutral-400' : 'text-[#8b734b]'}`}
            />
          </button>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                if (isControlsVisible) toggleControls(false);
                setIsBookmarksSheetOpen(true);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-bold border cursor-pointer ${
                isDark
                  ? 'bg-white/5 hover:bg-white/10 text-rose-300 border-white/5'
                  : 'bg-white/80 hover:bg-white text-[#b42318] border-[#dfd1b2]'
              }`}
              title="الفواصل الملونة"
              aria-label="الفواصل الملونة"
            >
              <Bookmark className="w-4 h-4 fill-current" />
              <span className="hidden sm:inline">الفواصل</span>
            </button>

            <button
              onClick={() => {
                if (isControlsVisible) toggleControls(false);
                setIsFavoritesModalOpen(true);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-bold border cursor-pointer ${
                isDark
                  ? 'bg-white/5 hover:bg-white/10 text-emerald-300 border-white/5'
                  : 'bg-white/80 hover:bg-white text-[#1b8a4e] border-[#dfd1b2]'
              }`}
              title="الآيات المفضلة"
              aria-label="الآيات المفضلة"
            >
              <Star className="w-4 h-4" />
              <span className="hidden sm:inline">المفضلة</span>
            </button>

            <button
              onClick={() => {
                if (isControlsVisible) toggleControls(false);
                setIsAudioRecitersOpen(true);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-bold border cursor-pointer ${
                isDark
                  ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
                  : 'bg-[#efe5ce] hover:bg-[#e6d8b8] border-[#cfb98b] text-[#5c492b]'
              }`}
              title="القراء"
              aria-label="القراء"
            >
              <Volume2 className="w-4 h-4" />
              <span className="hidden sm:inline">القراء</span>
            </button>

            {/* مدخل تفاصيل تقدم السورة بعد إزالة الخط الجانبي
                بسماعته بطلب المالك: الوظيفة باقية من شريط التحكم */}
            <button
              type="button"
              data-testid="mushaf-progress-details-btn"
              onClick={() => {
                if (isControlsVisible) toggleControls(false);
                setIsConfirmingProgressReset(false);
                setIsSideProgressDetailsOpen(true);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-bold border cursor-pointer ${
                isDark
                  ? 'bg-white/5 hover:bg-white/10 text-emerald-300 border-white/5'
                  : 'bg-white/80 hover:bg-white text-[#1b8a4e] border-[#dfd1b2]'
              }`}
              title={`تفاصيل تقدم سورة ${currentSurahName}`}
              aria-label={`تفاصيل تقدم سورة ${currentSurahName}: موضع القراءة ${toArabicDigits(Math.round(sideProgressPercent))}٪`}
              aria-haspopup="dialog"
            >
              <span>التقدم {toArabicDigits(Math.round(sideProgressPercent))}٪</span>
            </button>

            <button
              onClick={() => {
                if (isControlsVisible) toggleControls(false);
                setIsJumpModalOpen(true);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-bold border cursor-pointer ${
                isDark
                  ? 'bg-white/5 hover:bg-white/10 text-neutral-200 border-white/5'
                  : 'bg-white/80 hover:bg-white text-[#3d311f] border-[#dfd1b2]'
              }`}
              title="الانتقال إلى صفحة"
              aria-label="الانتقال إلى صفحة"
            >
              <Search className={`w-4 h-4 ${isDark ? 'text-amber-300' : 'text-[#8b734b]'}`} />
              <span className="hidden sm:inline">انتقال</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5" data-no-page-tap="true">
            <button type="button" data-testid="mushaf-zoom-out-btn" disabled={mushafZoomScale <= 1}
              onClick={() => stepMushafZoom(-1)} className={zoomBtnClass}
              title="تصغير صفحة المصحف" aria-label="تصغير صفحة المصحف">
              <ZoomOut className="w-4 h-4" aria-hidden="true" />
            </button>
            <button type="button" data-testid="mushaf-zoom-reset-btn" disabled={mushafZoomScale <= 1}
              onClick={resetMushafZoom} className={`${zoomBtnClass} px-2 text-[13px] font-bold tabular-nums`}
              title="إعادة حجم الصفحة" aria-label={`حجم الصفحة ${Math.round(mushafZoomScale * 100)}٪، اضغط للإعادة`}>
              <span aria-live="polite">{Math.round(mushafZoomScale * 100)}٪</span>
            </button>
            <button type="button" data-testid="mushaf-zoom-in-btn" disabled={mushafZoomScale >= 3}
              onClick={() => stepMushafZoom(1)} className={zoomBtnClass}
              title="تكبير صفحة المصحف" aria-label="تكبير صفحة المصحف">
              <ZoomIn className="w-4 h-4" aria-hidden="true" />
            </button>
            <button type="button" data-testid="mushaf-fullscreen-btn" aria-pressed={isMushafFullscreen}
              onClick={toggleMushafFullscreen} className={zoomBtnClass}
              title={isMushafFullscreen ? 'الخروج من ملء الشاشة' : 'ملء الشاشة'}
              aria-label={isMushafFullscreen ? 'الخروج من ملء الشاشة' : 'ملء الشاشة'}>
              {isMushafFullscreen ? <Minimize className="w-4 h-4" aria-hidden="true" /> : <Maximize className="w-4 h-4" aria-hidden="true" />}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                if (isControlsVisible) toggleControls(false);
                setJuzModalTab('juz');
                setIsJuzModalOpen(true);
              }}
              aria-label={`الجزء ${toArabicDigits(currentJuz)} الحزب ${toEnglishHizbNumber(currentHizbMeta.hizb)}، فتح فهرس الأجزاء والأحزاب`}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[13px] sm:text-[13.5px] font-bold cursor-pointer ${
                isDark
                  ? 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/5'
                  : 'bg-white/80 hover:bg-white text-[#5c492b] border-[#dfd1b2]'
              }`}
            >
              <span>
                ج {toArabicDigits(currentJuz)} · ح {toEnglishHizbNumber(currentHizbMeta.hizb)}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 ${isDark ? 'text-neutral-400' : 'text-[#8b734b]'}`}
              />
            </button>

            <button
              type="button"
              data-testid="mushaf-surah-index-btn"
              onClick={() => {
                if (isControlsVisible) toggleControls(false);
                setIsSurahModalOpen(true);
              }}
              className={`min-w-[48px] min-h-[48px] flex items-center justify-center rounded-xl border cursor-pointer ${
                isDark
                  ? 'bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-amber-300 border-white/5'
                  : 'bg-white/80 hover:bg-white text-[#5c492b] hover:text-[#1b8a4e] border-[#dfd1b2]'
              }`}
              title="فتح فهرس سور القرآن الكريم"
              aria-label="فهرس السور"
            >
              <List className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
