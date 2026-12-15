import React, { Dispatch, RefObject, SetStateAction } from 'react';
import {
  Volume2,
  X,
  List,
  ChevronDown,
  Search,
  Check,
  Heart,
  Bookmark,
  Mic,
  MicOff,
  ArrowRight,
  Headphones,
  RotateCcw
} from 'lucide-react';
import { IslamicArch } from '../components/IslamicIcons';
import { SURAHS_LIST } from '../data/quranData';
import {
  AudioResumeState,
  SleepTimerState,
} from '../utils/unifiedAudioEngine';
import { MushafPlayerBar } from './mushafPlayerBar';
import { AudioResumeBanner } from '../components/AudioResumeBanner';
import { toArabicDigits } from '../utils/arabicNumbers';
import {
  PageAyah,
  AyahLineSegment,
  toWesternPageNumber,
  toEnglishHizbNumber,
} from './mushafData';
import { loadedPageImagesCache, MushafDisplayPrefs } from './mushafLogic';
import {
  OrnateSurahInfoCircle,
  MushafPageNumberBadge,
  renderTextWithOrnateMedallions,
} from './mushafOrnaments';
import { HizbStart } from '../utils/hizbQuarters';
import { ScholarlyEntryType } from '../data/surahVirtuesAndReasonsDb';
import { MUSHAF_FAST_FALLBACK_FONT } from '../utils/mushafFontLoader';
import { TarteelTrainingOverlay } from '../components/TarteelTrainingOverlay';
import {
  getSurahAudioProgress,
  markPageAsRecited,
  unmarkPageAsRecited,
  resetSurahRecitedPages,
} from '../utils/surahProgress';
import { MushafSettings, getInkPreset } from '../utils/mushafSettings';
import { AyahHighlightRecord } from '../utils/ayahHighlights';

/**
 * إطار صفحة المصحف (الخطوة 24 المرحلة السادسة، 2026-12-15):
 * نقل حرفي من MushafView دون تغيير شكل أو سلوك أو أسماء
 * خصائص أو مفاتيح تخزين أو أحداث. يشمل التنبيه العائم
 * وشريط استئناف الصوت وشريط المشغل وشريط التحكم العلوي
 * ومنفذ العرض كاملاً: مؤشر تقدم السورة ونافذة تفاصيله
 * وترويسة الصفحة بدائرتي ف وس وأشرطة الفواصل المعلقة
 * وصندوق الصفحة بصورتها وطبقة نصها الخمسة عشر سطراً
 * ورسالة فشل التحميل ومقاطع تمييز الآيات، وصف الأسفل
 * بأزراره وشارة رقم الصفحة وشارة الحزب والربع. الحالة
 * والمراجع ومعالجات الإيماءات كلها تبقى في الأب
 * MushafView وتمرر خصائص ونداءات ومراجع بنفس أسمائها،
 * فمراجع منفذ العرض وصندوق الصفحة وصورتها ووقتا آخر
 * سحب ونقر هي مراجع الأب نفسها لا نسخ منها، وذاكرة
 * الصور المحملة والمحرك الصوتي مفردتان على مستوى الوحدة
 * يستوردان من موضعهما فلا تتكرران. جذر المصحف والنوافذ
 * بعده يبقيان في الأب.
 */

export const MushafPageFrame: React.FC<{
  toastMessage: string | null;
  currentPage: number;
  isPlayingAyahAudio: boolean;
  goToPage: (newPage: number, targetAyahNumInSurah?: number, targetSurahNum?: number, targetPosition?: 'first' | 'last') => void;
  handleResumeAudio: (state: AudioResumeState) => void;
  hasAudioTrack: boolean;
  isDark: boolean;
  audioCurrentTime: number;
  setAudioCurrentTime: Dispatch<SetStateAction<number>>;
  audioDuration: number;
  playbackSpeed: number;
  setPlaybackSpeed: Dispatch<SetStateAction<number>>;
  repeatTrack: boolean;
  setRepeatTrack: Dispatch<SetStateAction<boolean>>;
  isSleepMenuOpen: boolean;
  setIsSleepMenuOpen: Dispatch<SetStateAction<boolean>>;
  sleepTimer: SleepTimerState;
  setSleepTimer: Dispatch<SetStateAction<SleepTimerState>>;
  customSleepMinutes: string;
  setCustomSleepMinutes: Dispatch<SetStateAction<string>>;
  currentSurahNumber: number;
  currentSurahName: string;
  isControlsVisible: boolean;
  toggleControls: (force?: boolean) => void;
  setIsSurahModalOpen: Dispatch<SetStateAction<boolean>>;
  setIsBookmarksSheetOpen: Dispatch<SetStateAction<boolean>>;
  setIsFavoritesModalOpen: Dispatch<SetStateAction<boolean>>;
  setIsAudioRecitersOpen: Dispatch<SetStateAction<boolean>>;
  setIsJumpModalOpen: Dispatch<SetStateAction<boolean>>;
  setIsJuzModalOpen: Dispatch<SetStateAction<boolean>>;
  currentJuz: number;
  currentHizbMeta: HizbStart;
  setJuzModalTab: Dispatch<SetStateAction<'juz' | 'hizb'>>;
  onBackToSurahList?: () => void;
  viewportRef: RefObject<HTMLDivElement | null>;
  handleTouchStart: (e: React.TouchEvent) => void;
  handleTouchMove: (e: React.TouchEvent) => void;
  handleTouchEnd: (e: React.TouchEvent) => void;
  handleTouchCancel: (e: React.TouchEvent) => void;
  handlePointerDown: (e: React.PointerEvent) => void;
  handlePointerMove: (e: React.PointerEvent) => void;
  handlePointerUp: (e: React.PointerEvent) => void;
  handlePointerCancel: (e: React.PointerEvent) => void;
  handleViewportWheel: (e: React.WheelEvent) => void;
  pagePaperColor: string;
  pageInkColor: string;
  frameColorValue: string;
  frameBandValue: string;
  mushafPrefs: MushafDisplayPrefs;
  sideProgressPercent: number;
  surahAudioProgress: ReturnType<typeof getSurahAudioProgress>;
  setIsConfirmingProgressReset: Dispatch<SetStateAction<boolean>>;
  setIsSideProgressDetailsOpen: Dispatch<SetStateAction<boolean>>;
  isSideProgressDetailsOpen: boolean;
  isConfirmingProgressReset: boolean;
  currentJuzVerbal: string;
  openSurahScholarlyModal: (surahNum: number, tab: ScholarlyEntryType) => void;
  hasRedRibbon: boolean;
  hasGreenRibbon: boolean;
  hasBlueRibbon: boolean;
  pageBoxRef: RefObject<HTMLDivElement | null>;
  isTarteelMode: boolean;
  setIsTarteelMode: Dispatch<SetStateAction<boolean>>;
  lastSwipeTimeRef: RefObject<number>;
  lastTouchTapTimeRef: RefObject<number>;
  handlePageTapAtClientCoords: (clientX: number, clientY: number) => void;
  mushafAppearance: MushafSettings;
  pageAyahs: PageAyah[];
  pageAyahsPageNum: number;
  showTajweedTextLayer: boolean;
  pageImageLoaded: boolean;
  pageImageError: boolean;
  grouped15Lines: Map<number, AyahLineSegment[]>;
  isUthmaniFontReady: boolean;
  mushafLoadError: boolean;
  setMushafLoadError: Dispatch<SetStateAction<boolean>>;
  setMushafRetryTick: Dispatch<SetStateAction<number>>;
  pageImgRef: RefObject<HTMLImageElement | null>;
  primaryImageUrl: string;
  fallbackImageUrl: string;
  setPageImageLoaded: Dispatch<SetStateAction<boolean>>;
  setPageImageError: Dispatch<SetStateAction<boolean>>;
  inkPreset: ReturnType<typeof getInkPreset>;
  pageLineSegments: AyahLineSegment[];
  isHighlightVisible: boolean;
  selectedVerseKey: string;
  ayahHighlights: Record<string, AyahHighlightRecord>;
  setIsAyahSheetOpen: Dispatch<SetStateAction<boolean>>;
  setSelectedAyah: Dispatch<SetStateAction<PageAyah | null>>;
  selectedAyah: PageAyah | null;
  hizbStartOnPage: (HizbStart & { topPct: number }) | null;
  currentHizbQuarterDisplay: { hizbNum: number; englishHizbStr: string; quarterFraction: string; fullLabel: string; hizbMeta: HizbStart };
  showToast: (msg: string) => void;
}> = ({
  toastMessage,
  currentPage,
  isPlayingAyahAudio,
  goToPage,
  handleResumeAudio,
  hasAudioTrack,
  isDark,
  audioCurrentTime,
  setAudioCurrentTime,
  audioDuration,
  playbackSpeed,
  setPlaybackSpeed,
  repeatTrack,
  setRepeatTrack,
  isSleepMenuOpen,
  setIsSleepMenuOpen,
  sleepTimer,
  setSleepTimer,
  customSleepMinutes,
  setCustomSleepMinutes,
  currentSurahNumber,
  currentSurahName,
  isControlsVisible,
  toggleControls,
  setIsSurahModalOpen,
  setIsBookmarksSheetOpen,
  setIsFavoritesModalOpen,
  setIsAudioRecitersOpen,
  setIsJumpModalOpen,
  setIsJuzModalOpen,
  currentJuz,
  currentHizbMeta,
  setJuzModalTab,
  onBackToSurahList,
  viewportRef,
  handleTouchStart,
  handleTouchMove,
  handleTouchEnd,
  handleTouchCancel,
  handlePointerDown,
  handlePointerMove,
  handlePointerUp,
  handlePointerCancel,
  handleViewportWheel,
  pagePaperColor,
  pageInkColor,
  frameColorValue,
  frameBandValue,
  mushafPrefs,
  sideProgressPercent,
  surahAudioProgress,
  setIsConfirmingProgressReset,
  setIsSideProgressDetailsOpen,
  isSideProgressDetailsOpen,
  isConfirmingProgressReset,
  currentJuzVerbal,
  openSurahScholarlyModal,
  hasRedRibbon,
  hasGreenRibbon,
  hasBlueRibbon,
  pageBoxRef,
  isTarteelMode,
  setIsTarteelMode,
  lastSwipeTimeRef,
  lastTouchTapTimeRef,
  handlePageTapAtClientCoords,
  mushafAppearance,
  pageAyahs,
  pageAyahsPageNum,
  showTajweedTextLayer,
  pageImageLoaded,
  pageImageError,
  grouped15Lines,
  isUthmaniFontReady,
  mushafLoadError,
  setMushafLoadError,
  setMushafRetryTick,
  pageImgRef,
  primaryImageUrl,
  fallbackImageUrl,
  setPageImageLoaded,
  setPageImageError,
  inkPreset,
  pageLineSegments,
  isHighlightVisible,
  selectedVerseKey,
  ayahHighlights,
  setIsAyahSheetOpen,
  setSelectedAyah,
  selectedAyah,
  hizbStartOnPage,
  currentHizbQuarterDisplay,
  showToast,
}) => {
  return (
    <>
      {/* Floating Feedback Toast */}
      {toastMessage && (
        <div className="fixed top-[calc(3.5rem+env(safe-area-inset-top,0px))] left-1/2 transform -translate-x-1/2 z-[80] bg-[#1f2421]/95 text-[#f7f6f2] px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-[13.5px] font-bold pointer-events-none">
          <Check className="w-4 h-4 text-[#22a05b]" />
          <span>{toastMessage}</span>
        </div>
      )}


      <AudioResumeBanner
        currentPage={currentPage}
        isPlaying={isPlayingAyahAudio}
        onNavigateToPage={(page, ayahNum, surahNum) => goToPage(page, ayahNum, surahNum)}
        onResumeAudio={handleResumeAudio}
      />

      <MushafPlayerBar
        hasAudioTrack={hasAudioTrack}
        isDark={isDark}
        audioCurrentTime={audioCurrentTime}
        setAudioCurrentTime={setAudioCurrentTime}
        audioDuration={audioDuration}
        playbackSpeed={playbackSpeed}
        setPlaybackSpeed={setPlaybackSpeed}
        repeatTrack={repeatTrack}
        setRepeatTrack={setRepeatTrack}
        isSleepMenuOpen={isSleepMenuOpen}
        setIsSleepMenuOpen={setIsSleepMenuOpen}
        sleepTimer={sleepTimer}
        setSleepTimer={setSleepTimer}
        customSleepMinutes={customSleepMinutes}
        setCustomSleepMinutes={setCustomSleepMinutes}
        currentSurahNumber={currentSurahNumber}
        currentSurahName={currentSurahName}
      />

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
          className={`p-2.5 rounded-2xl border backdrop-blur-xl shadow-2xl flex items-center justify-between ${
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
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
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
            >
              <Heart className="w-4 h-4" />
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
            >
              <Volume2 className="w-4 h-4" />
              <span className="hidden sm:inline">القراء</span>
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
            >
              <Search className={`w-4 h-4 ${isDark ? 'text-amber-300' : 'text-[#8b734b]'}`} />
              <span className="hidden sm:inline">انتقال</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                if (isControlsVisible) toggleControls(false);
                setJuzModalTab('juz');
                setIsJuzModalOpen(true);
              }}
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

            {onBackToSurahList && (
              <button
                onClick={onBackToSurahList}
                className={`p-1.5 rounded-xl border cursor-pointer ${
                  isDark
                    ? 'bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-amber-300 border-white/5'
                    : 'bg-white/80 hover:bg-white text-[#5c492b] hover:text-[#1b8a4e] border-[#dfd1b2]'
                }`}
                title="فهرس السور"
              >
                <List className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* =====================================================================
          MAIN AUTHENTIC MADINAH MUSHAF VIEWPORT
          - Continuous, non-freezing Touch & Pointer swipe engine across all 604 pages
          - Enlarged by one step (+1 step) for optimal eye comfort without clipping any edge or verse
          - Smoothly coordinates bottom padding when BottomNav is visible vs hidden
          - Side Hizb indicator (1..60) with start-of-Hizb marker and one-tap jump to start of Hizb
          - Single outer ornate page-number frame in the exact bottom center of the page
          - Exact Per-Word / Per-Line Ayah Highlighting (1-line, 2-line, 3-line, & short mid-line ayahs)
         ===================================================================== */}
      <div
        ref={viewportRef}
        data-no-dom-translate="true"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onWheel={handleViewportWheel}
        style={{
          touchAction: 'none',
          overscrollBehavior: 'none',
          WebkitUserSelect: 'none',
          userSelect: 'none',
          backgroundColor: pagePaperColor
        }}
        className={`relative flex-1 min-h-0 w-full h-[100dvh] flex flex-col items-center justify-between overflow-hidden transition-all duration-300 ease-out pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)] ${
          isControlsVisible
            ? 'pt-[calc(64px+env(safe-area-inset-top,0px))] pb-[calc(68px+env(safe-area-inset-bottom,0px))]'
            : 'pt-[calc(env(safe-area-inset-top,0px)+4px)] pb-[calc(env(safe-area-inset-bottom,0px)+6px)]'
        }`}
      >
        {/* مؤشر تقدم السورة في الهامش الجانبي (إعداد موصول، الخطوة 23):
            قابل للنقر يفتح تفاصيل تجمع موضع القراءة وصفحات الاستماع/الحفظ */}
        {mushafPrefs.sideProgressEnabled && (
          <button
            type="button"
            data-testid="mushaf-side-progress"
            data-progress-percent={Math.round(sideProgressPercent)}
            data-audio-progress-percent={surahAudioProgress.percent}
            aria-haspopup="dialog"
            aria-label={`تفاصيل تقدم سورة ${currentSurahName}: موضع القراءة ${toArabicDigits(Math.round(sideProgressPercent))}٪، والصفحات المستمعة أو المحفوظة ${toArabicDigits(surahAudioProgress.percent)}٪`}
            title={`سورة ${currentSurahName}: موضع القراءة ${toArabicDigits(Math.round(sideProgressPercent))}٪ · مستمعة/محفوظة ${toArabicDigits(surahAudioProgress.percent)}٪ — انقر للتفاصيل`}
            onClick={(e) => {
              e.stopPropagation();
              setIsConfirmingProgressReset(false);
              setIsSideProgressDetailsOpen(true);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            className="absolute left-1.5 sm:left-3 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-1 cursor-pointer select-none"
          >
            <span
              className={`flex items-center justify-center w-6 h-6 rounded-full border ${isPlayingAyahAudio ? 'animate-pulse' : ''}`}
              style={{ borderColor: frameColorValue, color: frameColorValue, backgroundColor: pagePaperColor }}
            >
              <Headphones className="w-3.5 h-3.5" />
            </span>
            <span
              role="progressbar"
              aria-label={`موضع القراءة في سورة ${currentSurahName}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(sideProgressPercent)}
              className="relative block w-1.5 h-[38dvh] rounded-full overflow-hidden"
              style={{ backgroundColor: isDark ? 'rgba(246,242,233,0.18)' : 'rgba(15,46,38,0.16)' }}
            >
              <span
                className="absolute bottom-0 inset-x-0 rounded-full transition-all duration-300"
                style={{ height: `${sideProgressPercent}%`, backgroundColor: frameColorValue }}
              />
              {/* علامات تقسيم صفحات السورة إن كانت عشرين صفحة فأقل */}
              {surahAudioProgress.totalPages <= 20 && (
                <span className="absolute inset-0 flex flex-col justify-between py-1 pointer-events-none opacity-40">
                  {Array.from({ length: surahAudioProgress.totalPages }).map((_, i) => (
                    <span key={i} className="block w-full h-px" style={{ backgroundColor: pagePaperColor }} />
                  ))}
                </span>
              )}
            </span>
            <span className="text-[10px] font-bold" style={{ color: frameColorValue }}>
              {toArabicDigits(Math.round(sideProgressPercent))}٪
            </span>
          </button>
        )}

        {/* نافذة تفاصيل تقدم السورة: القياسان بصدق، بألوان مظهر الصفحة */}
        {mushafPrefs.sideProgressEnabled && isSideProgressDetailsOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/45 backdrop-blur-sm select-none"
            onClick={(e) => {
              e.stopPropagation();
              setIsSideProgressDetailsOpen(false);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`تفاصيل تقدم سورة ${currentSurahName}`}
          >
            <div
              dir="rtl"
              className="relative w-full max-w-sm rounded-3xl shadow-2xl p-4 space-y-3 border max-h-[90dvh] overflow-y-auto"
              style={{ backgroundColor: pagePaperColor, color: pageInkColor, borderColor: frameColorValue }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: frameColorValue }}>
                <div className="flex items-center gap-2">
                  <Headphones className="w-5 h-5" style={{ color: frameColorValue }} />
                  <div>
                    <h4 className="font-bold text-sm">تقدم سورة {currentSurahName}</h4>
                    <p className="text-[11px] opacity-75">
                      الصفحات {toArabicDigits(surahAudioProgress.startPage)} - {toArabicDigits(surahAudioProgress.endPage)}
                      {' '}({toArabicDigits(surahAudioProgress.totalPages)} صفحة، شاملاً الصفحات المشتركة)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSideProgressDetailsOpen(false)}
                  aria-label="إغلاق تفاصيل التقدم"
                  className="p-1 rounded-lg transition opacity-75 hover:opacity-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* القياس الأول: موضع القراءة الحالي في السورة */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span>موضع القراءة في السورة:</span>
                  <span className="font-bold" style={{ color: frameColorValue }}>
                    {toArabicDigits(Math.round(sideProgressPercent))}٪
                  </span>
                </div>
                <div
                  className="w-full h-2.5 rounded-full overflow-hidden"
                  style={{ backgroundColor: isDark ? 'rgba(246,242,233,0.18)' : 'rgba(15,46,38,0.16)' }}
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(sideProgressPercent)}
                  aria-label="موضع القراءة في السورة"
                >
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${sideProgressPercent}%`, backgroundColor: frameColorValue }}
                  />
                </div>
              </div>

              {/* القياس الثاني: الصفحات المستمعة/المحفوظة من السجل */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span>الصفحات المستمعة أو المحفوظة:</span>
                  <span className="font-bold" style={{ color: frameColorValue }}>
                    {toArabicDigits(surahAudioProgress.percent)}٪
                  </span>
                </div>
                <div
                  className="w-full h-2.5 rounded-full overflow-hidden"
                  style={{ backgroundColor: isDark ? 'rgba(246,242,233,0.18)' : 'rgba(15,46,38,0.16)' }}
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={surahAudioProgress.percent}
                  aria-label="الصفحات المستمعة أو المحفوظة"
                >
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${surahAudioProgress.percent}%`, backgroundColor: frameColorValue }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] opacity-75">
                  <span>المسجلة: {toArabicDigits(surahAudioProgress.recitedPagesCount)} صفحة</span>
                  <span>المتبقية: {toArabicDigits(surahAudioProgress.totalPages - surahAudioProgress.recitedPagesCount)} صفحة</span>
                </div>
                <p className="text-[11px] opacity-75 leading-relaxed">
                  يُكتب السجل من التشغيل الفعلي عند اكتمال صفحة أو سورة،
                  ويمكن تحديده يدوياً أيضاً هنا وفي نافذة الحفظ.
                </p>
              </div>

              {/* شبكة صفحات السورة وحالة كل صفحة والانتقال إليها */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold px-1">
                  <span>صفحات سورة {currentSurahName}:</span>
                  <span className="text-[10px] opacity-75">انقر أي صفحة للانتقال إليها</span>
                </div>
                <div
                  className="max-h-44 overflow-y-auto grid grid-cols-5 gap-1.5 p-2 rounded-2xl border"
                  style={{ borderColor: frameColorValue }}
                >
                  {Array.from({ length: surahAudioProgress.totalPages }).map((_, idx) => {
                    const pNum = surahAudioProgress.startPage + idx;
                    const isRecited = surahAudioProgress.recitedPagesList.includes(pNum);
                    const isCurrent = pNum === currentPage;
                    return (
                      <button
                        key={pNum}
                        type="button"
                        onClick={() => {
                          goToPage(pNum);
                          setIsSideProgressDetailsOpen(false);
                        }}
                        className="p-1.5 rounded-xl text-xs font-bold transition flex flex-col items-center justify-center gap-0.5 border"
                        style={{
                          borderColor: frameColorValue,
                          backgroundColor: isCurrent
                            ? frameBandValue
                            : isRecited
                              ? (isDark ? 'rgba(246,242,233,0.14)' : 'rgba(15,46,38,0.10)')
                              : 'transparent',
                          color: pageInkColor,
                          outline: isCurrent ? `2px solid ${frameColorValue}` : undefined,
                        }}
                        title={`صفحة ${toArabicDigits(pNum)} - ${isRecited ? 'مسجلة مستمعة أو محفوظة' : 'غير مسجلة بعد'}`}
                      >
                        <span>{toArabicDigits(pNum)}</span>
                        {isRecited ? (
                          <Check className="w-3 h-3" style={{ color: frameColorValue }} />
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: frameColorValue, opacity: 0.35 }} />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* تحديد الصفحة الحالية وتصفير بتأكيد */}
              <div className="pt-1 flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    if (surahAudioProgress.recitedPagesList.includes(currentPage)) {
                      unmarkPageAsRecited(currentPage);
                    } else {
                      markPageAsRecited(currentPage);
                    }
                  }}
                  className="flex-1 py-2 px-2.5 rounded-xl font-bold transition flex items-center justify-center gap-1 active:scale-95"
                  style={{ backgroundColor: frameColorValue, color: pagePaperColor }}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>
                    {surahAudioProgress.recitedPagesList.includes(currentPage)
                      ? 'إلغاء تسجيل الصفحة الحالية'
                      : 'تسجيل الصفحة الحالية'}
                  </span>
                </button>
                {isConfirmingProgressReset ? (
                  <button
                    type="button"
                    onClick={() => {
                      resetSurahRecitedPages(currentSurahNumber);
                      setIsConfirmingProgressReset(false);
                    }}
                    className="py-2 px-2.5 rounded-xl border font-bold transition flex items-center gap-1 active:scale-95"
                    style={{ borderColor: frameColorValue, color: frameColorValue }}
                    title="تأكيد تصفير سجل هذه السورة"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>تأكيد التصفير؟</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsConfirmingProgressReset(true)}
                    className="py-2 px-2.5 rounded-xl border transition flex items-center gap-1 active:scale-95 opacity-80 hover:opacity-100"
                    style={{ borderColor: frameColorValue, color: pageInkColor }}
                    title="تصفير سجل صفحات هذه السورة"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>تصفير</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* =================================================================
            TOP HEADER OF EVERY MUSHAF PAGE (1..604 WITHOUT EXCEPTION):
            - Right side (جهة اليمين): اسم السورة ورقم ترتيبها (مثال: سورة الكهف 18)
            - Left side (جهة اليسار): رقم الجزء (مثال: الجزء الخامس عشر)
           ================================================================= */}
        <div
          dir="rtl"
          data-no-dom-translate="true"
          data-no-page-tap="true"
          className="relative w-full max-w-[568px] mx-auto px-3 sm:px-4 pt-1 pb-0.5 flex items-center justify-between gap-2 z-25 shrink-0"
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

        {/* Hanging Colored Bookmark Ribbons at Top Edge (الأحمر، الأخضر، الأزرق) */}
        <div className="absolute top-[calc(2.25rem+env(safe-area-inset-top,0px))] left-6 sm:left-12 z-25 flex items-start gap-1.5 pointer-events-none">
          {hasRedRibbon && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (isControlsVisible) toggleControls(false);
                setIsBookmarksSheetOpen(true);
              }}
              className="pointer-events-auto bg-[#d92d20] text-white w-5.5 sm:w-6 h-8.5 shadow-md rounded-b-md flex items-end justify-center pb-1 transition-transform hover:scale-105"
              title="الفاصل الأحمر محفوظ في هذه الصفحة"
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
              className="pointer-events-auto bg-[#1b8a4e] text-white w-5.5 sm:w-6 h-8.5 shadow-md rounded-b-md flex items-end justify-center pb-1 transition-transform hover:scale-105"
              title="الفاصل الأخضر محفوظ في هذه الصفحة"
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
              className="pointer-events-auto bg-[#2563eb] text-white w-5.5 sm:w-6 h-8.5 shadow-md rounded-b-md flex items-end justify-center pb-1 transition-transform hover:scale-105"
              title="الفاصل الأزرق محفوظ في هذه الصفحة"
            >
              <Bookmark className="w-3.5 h-3.5 fill-current" />
            </button>
          )}
        </div>

        {/* =================================================================
            MUSHAF PAGE BODY:
            - Unified, permanently mounted pageBoxRef container so touchstart e.target is NEVER detached from the DOM!
            - Enlarged by one step (+1 step) for optimal eye comfort and readability
            - Uses proportional container sizing so ZERO words, verses, or page edges are ever clipped
           ================================================================= */}
        <div className="relative flex-1 min-h-0 w-full max-w-[568px] mx-auto px-1.5 sm:px-3 py-0.5 flex items-center justify-center overflow-hidden">
          <div className="w-full h-full flex items-center justify-center overflow-hidden">
            <div
              ref={pageBoxRef}
              onClick={(e) => {
                if (isTarteelMode) return;
                const now = Date.now();
                // Ignore synthetic click immediately following a touch swipe or native touchEnd tap
                if (
                  now - lastSwipeTimeRef.current < 360 ||
                  now - lastTouchTapTimeRef.current < 480
                ) {
                  return;
                }
                handlePageTapAtClientCoords(e.clientX, e.clientY);
              }}
              data-testid="mushaf-page-box"
              style={{
                backgroundColor: pagePaperColor,
                transform: `scale(${mushafAppearance.displayScale})`,
                transformOrigin: 'center center',
                border: mushafAppearance.showFrame
                  ? `3px solid ${frameColorValue}`
                  : '3px solid transparent',
                boxShadow: mushafAppearance.showFrame
                  ? `inset 0 0 0 2px ${frameBandValue}`
                  : 'none',
                borderRadius: '6px',
                transition: 'transform 200ms ease-out',
              }}
              className="relative w-full h-full max-w-[calc((100dvh-68px-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))*0.74)] mx-auto select-none cursor-pointer"
            >
              {/* Free Tarteel Recitation Training Mode Overlay (blank page start -> voice reveals ayahs sequentially) */}
              {isTarteelMode && (
                <TarteelTrainingOverlay
                  currentPage={currentPage}
                  pageAyahs={pageAyahsPageNum === currentPage ? pageAyahs : []}
                  isLoadingPage={pageAyahsPageNum !== currentPage || pageAyahs.length === 0}
                  isDark={isDark}
                  onExit={() => setIsTarteelMode(false)}
                  onGoToPage={(targetPage) => goToPage(targetPage)}
                />
              )}

              {/* 0ms Instant Progressive & Offline 15-Line Vector Layer (immediate fallback Arabic font -> seamless swap to UthmanicHafs, NEVER fake «آية» text) */}
              {!isTarteelMode && (showTajweedTextLayer || !pageImageLoaded || pageImageError) && pageAyahsPageNum === currentPage && (
                <div
                  data-quran-preserve="true"
                  dir="rtl"
                  style={{ backgroundColor: pagePaperColor, color: pageInkColor }}
                  className="absolute inset-0 flex flex-col justify-between py-[1.4%] px-[3.2%] pointer-events-none z-10"
                >
                  {pageAyahs.length > 0 ? (
                    Array.from({ length: 15 }, (_, idx) => {
                      const lineNum = idx + 1;
                      const segs = grouped15Lines.get(lineNum) || [];
                      return (
                        <div
                          key={lineNum}
                          className={`w-full flex items-center justify-between text-[24.5px] sm:text-[27.5px] leading-[1.75] whitespace-nowrap overflow-visible ${
                            isUthmaniFontReady ? 'font-mushaf-uthmani' : ''
                          }`}
                          style={{
                            height: '6.45%',
                            color: pageInkColor,
                            fontFamily: isUthmaniFontReady ? undefined : MUSHAF_FAST_FALLBACK_FONT
                          }}
                        >
                          <div
                            className="w-full text-justify"
                            style={{ textAlignLast: 'justify', wordSpacing: '0.04em' }}
                          >
                            {segs.map((s) => (
                              <span key={s.key}>
                                {renderTextWithOrnateMedallions(s.textUthmani, mushafPrefs.tajweedEnabled)}{' '}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    /* Subtle clean shimmer lines during brief initial fetch — NEVER displays fake «آية» text */
                    Array.from({ length: 15 }, (_, idx) => (
                      <div
                        key={`skel-${idx}`}
                        className="w-full flex items-center"
                        style={{ height: '6.45%' }}
                      >
                        <div
                          className={`h-3.5 rounded-full animate-pulse ${
                            isDark ? 'bg-[#2a251d]' : 'bg-[#d6e2cc]'
                          }`}
                          style={{ width: idx === 0 || idx === 14 ? '72%' : '96%' }}
                        />
                      </div>
                    ))
                  )}
                </div>
              )}

              {mushafLoadError && pageAyahs.length === 0 && (pageImageError || !pageImageLoaded) && (
                <div
                  role="alert"
                  dir="rtl"
                  className={`absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 px-6 text-center ${isDark ? 'bg-[#12110f] text-[#ece6d8]' : 'bg-[#E9F1E2] text-[#141210]'}`}
                >
                  <p className="text-lg font-bold">تعذّر تحميل بيانات المصحف حالياً</p>
                  <p className="text-sm opacity-80">اذكر الله وصلِّ على النبي ﷺ، ثم أعد المحاولة.</p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMushafLoadError(false);
                      setMushafRetryTick((v) => v + 1);
                    }}
                    className="rounded-xl border px-6 py-2.5 font-bold"
                  >
                    إعادة المحاولة
                  </button>
                </div>
              )}

              {/* Authentic King Fahd Complex Madinah Mushaf Page Image */}
              {!isTarteelMode && !pageImageError && !showTajweedTextLayer && (
                <img
                  ref={pageImgRef}
                  src={primaryImageUrl}
                  alt={`مصحف المدينة المنورة - صفحة ${currentPage}`}
                  referrerPolicy="no-referrer"
                  onLoad={() => {
                    loadedPageImagesCache.add(currentPage);
                    setPageImageLoaded(true);
                  }}
                  onError={(e) => {
                    const imgEl = e.currentTarget;
                    if (imgEl.src !== fallbackImageUrl) {
                      imgEl.src = fallbackImageUrl;
                    } else {
                      setPageImageError(true);
                      setPageImageLoaded(true);
                    }
                  }}
                  style={{
                    filter: isDark ? inkPreset.nightImageFilter : inkPreset.dayImageFilter,
                    mixBlendMode: isDark ? 'normal' : 'multiply'
                  }}
                  className={`w-full h-full block object-fill transition-opacity duration-100 pointer-events-none ${
                    pageImageLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
                  loading="eager"
                  draggable={false}
                />
              )}

              {/* EXACT PER-LINE, PER-AYAH BOUNDING SEGMENTS (AyahLineSegment[])
                  CRITICAL: pointer-events-none ensures these dynamic overlays NEVER capture touchstart e.target
                  or abort browser touch streams when unmounted on page flip! */}
              {!isTarteelMode && pageLineSegments.map((seg) => {
                const isThisAyahSelected =
                  isHighlightVisible && seg.verseKey === selectedVerseKey;
                const savedHighlight = ayahHighlights[seg.verseKey]?.color;
                if (!isThisAyahSelected && !savedHighlight) return null;
                const highlightRgba = savedHighlight === 'yellow'
                  ? (isDark ? 'rgba(234, 179, 8, 0.30)' : 'rgba(253, 224, 71, 0.48)')
                  : savedHighlight === 'green'
                    ? (isDark ? 'rgba(16, 185, 129, 0.30)' : 'rgba(52, 211, 153, 0.40)')
                    : savedHighlight === 'blue'
                      ? (isDark ? 'rgba(14, 165, 233, 0.30)' : 'rgba(56, 189, 248, 0.36)')
                      : null;
                return (
                  <div
                    key={seg.key}
                    data-verse-key={seg.verseKey}
                    data-surah={seg.surahNumber}
                    data-ayah={seg.ayahNumberInSurah}
                    data-ayah-highlight={savedHighlight || undefined}
                    style={{
                      top: `${seg.topPct}%`,
                      height: `${seg.heightPct}%`,
                      right: `${seg.rightPct}%`,
                      width: `${seg.widthPct}%`,
                      backgroundColor: isThisAyahSelected
                        ? (isDark ? 'rgba(214, 180, 98, 0.24)' : 'rgba(196, 174, 120, 0.34)')
                        : (highlightRgba as string),
                      mixBlendMode: isDark ? 'normal' : 'multiply',
                      boxShadow: isThisAyahSelected
                        ? (isDark
                          ? 'inset 0 0 0 1px rgba(214, 180, 98, 0.36)'
                          : 'inset 0 0 0 1px rgba(168, 142, 85, 0.32)')
                        : `inset 0 0 0 1px ${highlightRgba}`
                    }}
                    className={`absolute rounded-[5px] transition-colors duration-100 pointer-events-none ${isThisAyahSelected ? 'z-20' : 'z-10'}`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* =================================================================
            DEDICATED BOTTOM FOOTER ROW (OUTSIDE THE 15 VERSE LINES):
            1. Center: Page Number inside its single ornate Islamic frame (٥٠٥)
            2. Left beside it (matching Screenshot_٢٠٢٦١١١٤_١٧١٠١٧_Ayah.jpg):
               Independent, compact, clearly bordered Hizb & Quarter frame (e.g. ١/٤ الحزب ٥١)
               with crisp readable numbers and ZERO overlap with any verse letter, diacritic, or ayah number!
           ================================================================= */}
        <div
          data-no-page-tap="true"
          className="relative w-full max-w-[568px] mx-auto pt-1 pb-2 flex items-center justify-center px-4 z-20 shrink-0"
        >
          {/* Bottom-Right Controls: Back-to-Home Arrow Button + Free Tarteel Voice Recitation Mic Button */}
          <div className="absolute right-3 sm:right-5 flex items-center gap-1.5 sm:gap-2">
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
              className={`w-[32px] h-[32px] sm:w-[34px] sm:h-[34px] rounded-full border flex items-center justify-center transition-all cursor-pointer select-none ${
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
              className={`w-[32px] h-[32px] sm:w-[34px] sm:h-[34px] rounded-full border flex items-center justify-center transition-all cursor-pointer select-none ${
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
            className="absolute left-3 sm:left-5 inline-flex items-center justify-center h-[30px] sm:h-[32px] px-3 cursor-pointer group select-none"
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
              className={`relative z-10 flex items-center gap-1.5 text-[13px] sm:text-[14px] font-bold leading-none whitespace-nowrap ${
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
      </div>
    </>
  );
};
