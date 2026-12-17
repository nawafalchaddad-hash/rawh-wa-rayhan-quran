import React, { Dispatch, RefObject, SetStateAction } from 'react';
import { Check } from 'lucide-react';
import {
  AudioResumeState,
  SleepTimerState,
} from '../utils/unifiedAudioEngine';
import { MushafPlayerBar } from './mushafPlayerBar';
import { MushafViewportControls } from './mushafViewportControls';
import { ColorThemeId } from '../utils/themeSystem';
import { MushafTopBar } from './mushafTopBar';
import { MushafPageHeader } from './mushafPageHeader';
import { MushafSideProgress } from './mushafSideProgress';
import { MushafBottomBar } from './mushafBottomBar';
import { MushafTextLayer, MushafAyahHighlightSegments } from './mushafTextHighlightLayers';
import { MushafTarteelLayer, MushafLoadErrorLayer } from './mushafTarteelLoadErrorLayers';
import { MushafPageSurface, MushafPageImage } from './mushafPageSurface';
import { MushafPageViewport } from './mushafPageViewport';
import { AudioResumeBanner } from '../components/AudioResumeBanner';
import {
  PageAyah,
  AyahLineSegment,
} from './mushafData';
import { MushafDisplayPrefs } from './mushafLogic';
import { HizbStart } from '../utils/hizbQuarters';
import { ScholarlyEntryType } from '../data/surahVirtuesAndReasonsDb';
import { getSurahAudioProgress } from '../utils/surahProgress';
import { MushafSettings, getInkPreset } from '../utils/mushafSettings';
import { AyahHighlightRecord } from '../utils/ayahHighlights';
import { MushafZoomState, MUSHAF_ZOOM_RESET } from './mushafZoom';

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
  handleToggleListening?: () => void;
  colorTheme: ColorThemeId;
  mushafZoomScale: number;
  stepMushafZoom: (direction: 1 | -1) => void;
  resetMushafZoom: () => void;
  onEnterPureReading: () => void;
  isZoomCapsuleVisible?: boolean;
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
  isPureReading?: boolean;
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
  mushafZoom?: MushafZoomState;
  isZoomGestureActive?: boolean;
}> = ({
  toastMessage,
  currentPage,
  isPlayingAyahAudio,
  goToPage,
  handleResumeAudio,
  handleToggleListening,
  colorTheme,
  mushafZoomScale,
  stepMushafZoom,
  resetMushafZoom,
  onEnterPureReading,
  isZoomCapsuleVisible = false,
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
  isPureReading = false,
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
  mushafZoom = MUSHAF_ZOOM_RESET,
  isZoomGestureActive = false,
}) => {
  return (
    <>
      {/* Floating Feedback Toast */}
      {!isPureReading && toastMessage && (
        <div className="fixed top-[calc(3.5rem+env(safe-area-inset-top,0px))] left-1/2 transform -translate-x-1/2 z-[80] bg-[#1f2421]/95 text-[#f7f6f2] px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-[13.5px] font-bold pointer-events-none">
          <Check className="w-4 h-4 text-[#22a05b]" />
          <span>{toastMessage}</span>
        </div>
      )}


      {!isPureReading && (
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
          sideProgressPercent={sideProgressPercent}
          setIsConfirmingProgressReset={setIsConfirmingProgressReset}
          setIsSideProgressDetailsOpen={setIsSideProgressDetailsOpen}
        />
      )}

      <MushafPageViewport
        viewportRef={viewportRef}
        handleTouchStart={handleTouchStart}
        handleTouchMove={handleTouchMove}
        handleTouchEnd={handleTouchEnd}
        handleTouchCancel={handleTouchCancel}
        handlePointerDown={handlePointerDown}
        handlePointerMove={handlePointerMove}
        handlePointerUp={handlePointerUp}
        handlePointerCancel={handlePointerCancel}
        handleViewportWheel={handleViewportWheel}
        pagePaperColor={pagePaperColor}
        isControlsVisible={isControlsVisible}
      >
        {!isPureReading && (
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
        )}

        {!isPureReading && (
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
        )}

        {/* شريط الاستئناف في التدفق فوق الصفحة لا عائماً فوق الآيات */}
        {!isPureReading && (
        <AudioResumeBanner
            currentPage={currentPage}
            isPlaying={isPlayingAyahAudio}
            onNavigateToPage={(page, ayahNum, surahNum) => goToPage(page, ayahNum, surahNum)}
            onResumeAudio={handleResumeAudio}
          />
        )}


        <MushafPageSurface
          pageBoxRef={pageBoxRef}
          isTarteelMode={isTarteelMode}
          lastSwipeTimeRef={lastSwipeTimeRef}
          lastTouchTapTimeRef={lastTouchTapTimeRef}
          handlePageTapAtClientCoords={handlePageTapAtClientCoords}
          pagePaperColor={pagePaperColor}
          mushafAppearance={mushafAppearance}
          frameColorValue={frameColorValue}
          frameBandValue={frameBandValue}
          mushafZoom={mushafZoom}
          isZoomGestureActive={isZoomGestureActive}
        >
              <MushafTarteelLayer
                isTarteelMode={isTarteelMode}
                currentPage={currentPage}
                pageAyahsPageNum={pageAyahsPageNum}
                pageAyahs={pageAyahs}
                isDark={isDark}
                setIsTarteelMode={setIsTarteelMode}
                goToPage={goToPage}
              />

              <MushafTextLayer
                isTarteelMode={isTarteelMode}
                showTajweedTextLayer={showTajweedTextLayer}
                pageImageLoaded={pageImageLoaded}
                pageImageError={pageImageError}
                pageAyahsPageNum={pageAyahsPageNum}
                currentPage={currentPage}
                pagePaperColor={pagePaperColor}
                pageInkColor={pageInkColor}
                pageAyahs={pageAyahs}
                grouped15Lines={grouped15Lines}
                isUthmaniFontReady={isUthmaniFontReady}
                mushafPrefs={mushafPrefs}
                isDark={isDark}
              />

              <MushafLoadErrorLayer
                mushafLoadError={mushafLoadError}
                pageAyahs={pageAyahs}
                pageImageError={pageImageError}
                pageImageLoaded={pageImageLoaded}
                isDark={isDark}
                pagePaperColor={pagePaperColor}
                pageInkColor={pageInkColor}
                setMushafLoadError={setMushafLoadError}
                setMushafRetryTick={setMushafRetryTick}
              />

              <MushafPageImage
                isTarteelMode={isTarteelMode}
                pageImageError={pageImageError}
                showTajweedTextLayer={showTajweedTextLayer}
                pageImgRef={pageImgRef}
                primaryImageUrl={primaryImageUrl}
                currentPage={currentPage}
                setPageImageLoaded={setPageImageLoaded}
                fallbackImageUrl={fallbackImageUrl}
                setPageImageError={setPageImageError}
                isDark={isDark}
                inkPreset={inkPreset}
                pageImageLoaded={pageImageLoaded}
              />

              <MushafAyahHighlightSegments
                isTarteelMode={isTarteelMode}
                pageLineSegments={pageLineSegments}
                isHighlightVisible={isHighlightVisible}
                selectedVerseKey={selectedVerseKey}
                ayahHighlights={ayahHighlights}
                isDark={isDark}
              />
        </MushafPageSurface>

        {!isPureReading && (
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
          isPlaying={isPlayingAyahAudio}
          onToggleListening={handleToggleListening}
        />
      )}


        {!isPureReading && (
        <MushafViewportControls
            isDark={isDark}
            colorTheme={colorTheme}
            mushafZoomScale={mushafZoomScale}
            stepMushafZoom={stepMushafZoom}
            resetMushafZoom={resetMushafZoom}
            isPureReading={isPureReading}
            isZoomCapsuleVisible={isZoomCapsuleVisible}
          />
        )}

        {!isPureReading && (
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
            onEnterPureReading={onEnterPureReading}
            colorTheme={colorTheme}
          />
        )}
      </MushafPageViewport>
    </>
  );
};
