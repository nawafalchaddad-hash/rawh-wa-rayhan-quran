import React, { Dispatch, RefObject, SetStateAction } from 'react';
import { Check } from 'lucide-react';
import {
  AudioResumeState,
  SleepTimerState,
} from '../utils/unifiedAudioEngine';
import { MushafPlayerBar } from './mushafPlayerBar';
import { MushafTopBar } from './mushafTopBar';
import { MushafPageHeader } from './mushafPageHeader';
import { MushafSideProgress } from './mushafSideProgress';
import { MushafBottomBar } from './mushafBottomBar';
import { AudioResumeBanner } from '../components/AudioResumeBanner';
import {
  PageAyah,
  AyahLineSegment,
} from './mushafData';
import { loadedPageImagesCache, MushafDisplayPrefs } from './mushafLogic';
import { renderTextWithOrnateMedallions } from './mushafOrnaments';
import { HizbStart } from '../utils/hizbQuarters';
import { ScholarlyEntryType } from '../data/surahVirtuesAndReasonsDb';
import { MUSHAF_FAST_FALLBACK_FONT } from '../utils/mushafFontLoader';
import { TarteelTrainingOverlay } from '../components/TarteelTrainingOverlay';
import { getSurahAudioProgress } from '../utils/surahProgress';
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

      <MushafTopBar
        isControlsVisible={isControlsVisible}
        toggleControls={toggleControls}
        isDark={isDark}
        currentSurahName={currentSurahName}
        currentSurahNumber={currentSurahNumber}
        setIsSurahModalOpen={setIsSurahModalOpen}
        setIsBookmarksSheetOpen={setIsBookmarksSheetOpen}
        setIsFavoritesModalOpen={setIsFavoritesModalOpen}
        setIsAudioRecitersOpen={setIsAudioRecitersOpen}
        setIsJumpModalOpen={setIsJumpModalOpen}
        currentJuz={currentJuz}
        currentHizbMeta={currentHizbMeta}
        setJuzModalTab={setJuzModalTab}
        setIsJuzModalOpen={setIsJuzModalOpen}
        onBackToSurahList={onBackToSurahList}
      />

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
        <MushafSideProgress
          mushafPrefs={mushafPrefs}
          currentSurahName={currentSurahName}
          currentSurahNumber={currentSurahNumber}
          currentPage={currentPage}
          isPlayingAyahAudio={isPlayingAyahAudio}
          isDark={isDark}
          pagePaperColor={pagePaperColor}
          pageInkColor={pageInkColor}
          frameColorValue={frameColorValue}
          frameBandValue={frameBandValue}
          sideProgressPercent={sideProgressPercent}
          surahAudioProgress={surahAudioProgress}
          setIsConfirmingProgressReset={setIsConfirmingProgressReset}
          setIsSideProgressDetailsOpen={setIsSideProgressDetailsOpen}
          isSideProgressDetailsOpen={isSideProgressDetailsOpen}
          isConfirmingProgressReset={isConfirmingProgressReset}
          goToPage={goToPage}
        />

        <MushafPageHeader
          isDark={isDark}
          currentSurahName={currentSurahName}
          currentSurahNumber={currentSurahNumber}
          isControlsVisible={isControlsVisible}
          toggleControls={toggleControls}
          setIsSurahModalOpen={setIsSurahModalOpen}
          openSurahScholarlyModal={openSurahScholarlyModal}
          currentJuzVerbal={currentJuzVerbal}
          setJuzModalTab={setJuzModalTab}
          setIsJuzModalOpen={setIsJuzModalOpen}
          hasRedRibbon={hasRedRibbon}
          hasGreenRibbon={hasGreenRibbon}
          hasBlueRibbon={hasBlueRibbon}
          setIsBookmarksSheetOpen={setIsBookmarksSheetOpen}
        />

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

        <MushafBottomBar
          currentPage={currentPage}
          isDark={isDark}
          isControlsVisible={isControlsVisible}
          toggleControls={toggleControls}
          onBackToSurahList={onBackToSurahList}
          isTarteelMode={isTarteelMode}
          setIsTarteelMode={setIsTarteelMode}
          setIsAyahSheetOpen={setIsAyahSheetOpen}
          setSelectedAyah={setSelectedAyah}
          selectedAyah={selectedAyah}
          pageAyahs={pageAyahs}
          setIsJumpModalOpen={setIsJumpModalOpen}
          hizbStartOnPage={hizbStartOnPage}
          currentHizbQuarterDisplay={currentHizbQuarterDisplay}
          goToPage={goToPage}
          setJuzModalTab={setJuzModalTab}
          setIsJuzModalOpen={setIsJuzModalOpen}
          showToast={showToast}
        />
      </div>
    </>
  );
};
