import React, {
  useEffect,
  useState,
  useRef,
  useCallback,
  useMemo,
  Dispatch,
  SetStateAction,
} from 'react';
import { unifiedAudioEngine } from '../utils/unifiedAudioEngine';
import { preloadPageTafsir } from '../data/quranLinguistics';
import { PageAyah, AyahLineSegment } from './mushafData';
import {
  loadedPageImagesCache,
  getCachedMushafPageSync,
  getOptimalMushafImageUrl,
  preloadMushafPageImage,
  fetchAndCacheMushafPage,
  computePageLineSegments,
  findAyahInSegments,
  MushafDisplayPrefs,
} from './mushafLogic';
import { MushafGoToPage } from './useMushafAudio';
import { useMushafZoom } from './useMushafZoom';

// الخطوة 24 المرحلة السابعة تاليها: خطاف تنقل المصحف وإيماءاته
// مستخرج حرفياً من MushafView دون تغيير سلوك أو أسماء خصائص
// أو مفاتيح تخزين أو أحداث. حالة الصفحة وآياتها ونوافذها باقية
// في الأب تمرر قيماً ومضبطات بنفس أسمائها، ومراجع المنفذ
// والصندوق والصورة ومراجع الإيماءات ومستمع اللمس الأصلي غير
// السلبي وتأثير تصفير اللمس هنا وحدها كاملة لا تكرر في الأب.
export interface UseMushafNavigationGesturesOptions {
  initialPage?: number;
  onPageChange?: (page: number) => void;
  currentPage: number;
  setCurrentPage: Dispatch<SetStateAction<number>>;
  pageAyahs: PageAyah[];
  setPageAyahs: Dispatch<SetStateAction<PageAyah[]>>;
  pageAyahsPageNum: number;
  setPageAyahsPageNum: Dispatch<SetStateAction<number>>;
  setPageImageLoaded: Dispatch<SetStateAction<boolean>>;
  setPageImageError: Dispatch<SetStateAction<boolean>>;
  setMushafLoadError: Dispatch<SetStateAction<boolean>>;
  mushafRetryTick: number;
  selectedAyah: PageAyah | null;
  setSelectedAyah: Dispatch<SetStateAction<PageAyah | null>>;
  setIsPlayingAyahAudio: (playing: boolean) => void;
  setIsRangePlaying: (playing: boolean) => void;
  isAyahSheetOpen: boolean;
  setIsAyahSheetOpen: Dispatch<SetStateAction<boolean>>;
  /** موضع ضغطة الآية لتنسدل قائمتها فوقها بسهم يشير إليها */
  setAyahMenuAnchor?: Dispatch<SetStateAction<{ x: number; y: number } | null>>;
  setSheetExpanded: Dispatch<SetStateAction<boolean>>;
  setSheetDragOffsetY: Dispatch<SetStateAction<number>>;
  isControlsVisible: boolean;
  toggleControls: (force?: boolean) => void;
  /** وضع «صفحة فقط»: هامش يخرج، آية تفتح قائمتها، تقليب يبقي الوضع والتكبير */
  isPureReading?: boolean;
  onExitPureReading?: () => void;
  mushafPrefs: MushafDisplayPrefs;
  pageLineSegments: AyahLineSegment[];
  pendingAutoPlayPageRef: { current: number | null };
  isTarteelMode: boolean;
  isLibraryOpen: boolean;
  isBookmarksSheetOpen: boolean;
  isFavoritesModalOpen: boolean;
  isAudioRecitersOpen: boolean;
  isSurahModalOpen: boolean;
  isJuzModalOpen: boolean;
  isJumpModalOpen: boolean;
  isShareDialogOpen: boolean;
  isPlayUntilOpen: boolean;
  isNotesOpen: boolean;
  jumpInputValue: string;
  setJumpInputValue: Dispatch<SetStateAction<string>>;
  setJumpDraftPage: Dispatch<SetStateAction<number>>;
  jumpDraftPageRef: { current: number };
  jumpSliderActiveRef: { current: boolean };
  setIsJumpModalOpen: Dispatch<SetStateAction<boolean>>;
  showToast: (msg: string) => void;
  goToPageRef: { current: MushafGoToPage };
  displayScale?: number;
}

export function useMushafNavigationGestures({
  initialPage,
  onPageChange,
  currentPage,
  setCurrentPage,
  pageAyahs,
  setPageAyahs,
  pageAyahsPageNum,
  setPageAyahsPageNum,
  setPageImageLoaded,
  setPageImageError,
  setMushafLoadError,
  mushafRetryTick,
  selectedAyah,
  setSelectedAyah,
  setIsPlayingAyahAudio,
  setIsRangePlaying,
  isAyahSheetOpen,
  setIsAyahSheetOpen,
  setAyahMenuAnchor,
  setSheetExpanded,
  setSheetDragOffsetY,
  isControlsVisible,
  toggleControls,
  isPureReading = false,
  onExitPureReading,
  mushafPrefs,
  pageLineSegments,
  pendingAutoPlayPageRef,
  isTarteelMode,
  isLibraryOpen,
  isBookmarksSheetOpen,
  isFavoritesModalOpen,
  isAudioRecitersOpen,
  isSurahModalOpen,
  isJuzModalOpen,
  isJumpModalOpen,
  isShareDialogOpen,
  isPlayUntilOpen,
  isNotesOpen,
  jumpInputValue,
  setJumpInputValue,
  setJumpDraftPage,
  jumpDraftPageRef,
  jumpSliderActiveRef,
  setIsJumpModalOpen,
  showToast,
  goToPageRef,
  displayScale = 1,
}: UseMushafNavigationGesturesOptions) {
  // Fast Page Navigation with Instant Synchronous Cache Lookup and Stable Callback Reference
  const currentPageRef = useRef<number>(currentPage);
  currentPageRef.current = currentPage;

  const onPageChangeRef = useRef(onPageChange);
  onPageChangeRef.current = onPageChange;

  const pendingTargetRef = useRef<{
    page: number;
    ayahNumberInSurah?: number;
    surahNumber?: number;
    position?: 'first' | 'last';
  } | null>(null);
  const pendingTapCoordsRef = useRef<{
    page: number;
    xPctFromLeft: number;
    yPctFromTop: number;
    clientX: number;
    clientY: number;
  } | null>(null);
  const prevInitialPageRef = useRef<number | undefined>(initialPage);

  const goToPage = useCallback(
    (
      newPage: number,
      targetAyahNumInSurah?: number,
      targetSurahNum?: number,
      targetPosition?: 'first' | 'last'
    ) => {
      const clamped = Math.max(1, Math.min(604, newPage));
      currentPageRef.current = clamped;
      prevInitialPageRef.current = clamped;
      pendingTapCoordsRef.current = null;
      setCurrentPage(clamped);

      // Check if image was already loaded in this session -> 0ms instant display!
      setPageImageLoaded(loadedPageImagesCache.has(clamped));
      setPageImageError(false);
      setMushafLoadError(false);

      const hasExplicitTarget =
        targetAyahNumInSurah !== undefined || targetPosition !== undefined;

      // Synchronously update pageAyahs from cache (never fake «آية» placeholder text)
      const syncCached = getCachedMushafPageSync(clamped);
      const immediateAyahs = syncCached && syncCached.length > 0 ? syncCached : [];

      setPageAyahs(immediateAyahs);
      setPageAyahsPageNum(clamped);

      if (syncCached && syncCached.length > 0) {
        if (hasExplicitTarget) {
          let found: PageAyah | null = null;
          if (targetPosition === 'first') {
            found = syncCached[0] || null;
          } else if (targetPosition === 'last') {
            found = syncCached[syncCached.length - 1] || null;
          } else if (targetAyahNumInSurah !== undefined) {
            found =
              syncCached.find(
                (a) =>
                  (targetSurahNum ? a.surah.number === targetSurahNum : true) &&
                  a.numberInSurah === targetAyahNumInSurah
              ) || null;
          }
          setSelectedAyah(found);
          pendingTargetRef.current = null;
        } else {
          // Normal page flip: ALWAYS clear previous selection and never select any Ayah automatically
          setSelectedAyah(null);
          pendingTargetRef.current = null;
        }
      } else {
        setSelectedAyah(null);
        pendingTargetRef.current = hasExplicitTarget
          ? {
              page: clamped,
              ayahNumberInSurah: targetAyahNumInSurah,
              surahNumber: targetSurahNum,
              position: targetPosition
            }
          : null;
      }

      setIsPlayingAyahAudio(false);
      setIsRangePlaying(false);
      if (!hasExplicitTarget) {
        setIsAyahSheetOpen(false);
        setSheetExpanded(false);
      }
      unifiedAudioEngine.stopSection('mushaf-ayah');

      try {
        localStorage.setItem('nur_mushaf_last_page', String(clamped));
        localStorage.setItem('nur_khitma_page', String(clamped));
      } catch {
        // ignore
      }

      if (onPageChangeRef.current) {
        onPageChangeRef.current(clamped);
      }
    },
    []
  );

  goToPageRef.current = goToPage;

  // Sync external initialPage prop changes ONLY when initialPage was changed externally by parent
  useEffect(() => {
    if (
      initialPage &&
      initialPage >= 1 &&
      initialPage <= 604 &&
      prevInitialPageRef.current !== initialPage
    ) {
      prevInitialPageRef.current = initialPage;
      if (currentPageRef.current !== initialPage) {
        goToPage(initialPage);
      }
    }
  }, [initialPage, goToPage]);

  // Priority Current Page Fetch + Lightweight Neighbor Preloading (currentPage + 1, currentPage - 1)
  useEffect(() => {
    let isCancelled = false;
    let preloadTimer: ReturnType<typeof setTimeout> | null = null;

    const loadCurrentAndPreloadNeighbors = async () => {
      const ayahsList = await fetchAndCacheMushafPage(currentPage);
      if (isCancelled || currentPageRef.current !== currentPage) return;

      if (ayahsList && ayahsList.length > 0) {
        setMushafLoadError(false);
        setPageAyahs(ayahsList);
        setPageAyahsPageNum(currentPage);

        // 1. If the user tapped on the page while ayahsList was still loading, resolve that exact tap now!
        const pendingTap = pendingTapCoordsRef.current;
        if (pendingTap && pendingTap.page === currentPage) {
          pendingTapCoordsRef.current = null;
          const computedSegs = computePageLineSegments(currentPage, ayahsList);
          const tappedAyah = findAyahInSegments(
            computedSegs,
            ayahsList,
            pendingTap.xPctFromLeft,
            pendingTap.yPctFromTop
          );
          if (tappedAyah) {
            setSelectedAyah(tappedAyah);
            setSheetDragOffsetY(0);
            setAyahMenuAnchor?.({ x: pendingTap.clientX, y: pendingTap.clientY });
            setIsAyahSheetOpen(true);
          }
        } else {
          // 2. Otherwise, only update selectedAyah if an explicit target (e.g. bookmark/note/favorite jump) was requested,
          //    or if the user had already selected an Ayah on THIS same page. NEVER auto-select ayahsList[0]!
          setSelectedAyah((prev) => {
            const target = pendingTargetRef.current;
            if (target && target.page === currentPage) {
              pendingTargetRef.current = null;
              if (target.position === 'first') return ayahsList[0] || null;
              if (target.position === 'last') return ayahsList[ayahsList.length - 1] || null;
              if (target.ayahNumberInSurah !== undefined) {
                return (
                  ayahsList.find(
                    (a) =>
                      (target.surahNumber ? a.surah.number === target.surahNumber : true) &&
                      a.numberInSurah === target.ayahNumberInSurah
                  ) || null
                );
              }
            }
            if (prev) {
              const updatedPrev = ayahsList.find(
                (a) =>
                  a.surah.number === prev.surah.number &&
                  a.numberInSurah === prev.numberInSurah
              );
              return updatedPrev || null;
            }
            return null;
          });
        }
      }

      if (!ayahsList || ayahsList.length === 0) {
        // الخطوة 8: فشل تحميل بيانات المصحف يُعلن صراحة لا شاشة فارغة صامتة
        setMushafLoadError(true);
      }

      // تحميل الصفحتين المجاورتين في الخمول فقط، لا أثناء اللمس
      // أو تقليب الصفحة، فلا ينافس الشبكة وفك الصور إصبع القارئ.
      const preloadNeighbors = () => {
        if (isCancelled || currentPageRef.current !== currentPage) return;
        if (currentPage < 604) {
          preloadMushafPageImage(currentPage + 1);
          void fetchAndCacheMushafPage(currentPage + 1);
        }
        if (currentPage > 1) {
          preloadMushafPageImage(currentPage - 1);
          void fetchAndCacheMushafPage(currentPage - 1);
        }
      };
      const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
      if (ric) {
        const idleId = ric(preloadNeighbors, { timeout: 900 });
        preloadTimer = setTimeout(() => {
          const cic = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
          cic?.(idleId);
        }, 1000);
      } else {
        preloadTimer = setTimeout(preloadNeighbors, 700);
      }
    };

    void loadCurrentAndPreloadNeighbors();

    return () => {
      isCancelled = true;
      if (preloadTimer) {
        clearTimeout(preloadTimer);
      }
    };
  }, [currentPage, mushafRetryTick]);

  // Step between Ayahs on the current page (used in Sheet Header & inside Library)
  const handleStepAyah = (direction: 'prev' | 'next') => {
    if (!selectedAyah || pageAyahs.length === 0) return;
    const idx = pageAyahs.findIndex(
      (a) =>
        a.surah.number === selectedAyah.surah.number &&
        a.numberInSurah === selectedAyah.numberInSurah
    );
    if (direction === 'next') {
      if (idx >= 0 && idx < pageAyahs.length - 1) {
        setSelectedAyah(pageAyahs[idx + 1]);
      } else if (currentPage < 604) {
        goToPage(currentPage + 1, undefined, undefined, 'first');
      }
    } else {
      if (idx > 0) {
        setSelectedAyah(pageAyahs[idx - 1]);
      } else if (currentPage > 1) {
        goToPage(currentPage - 1, undefined, undefined, 'last');
      }
    }
  };

  // ============================================================================
  // 4. EXACT COORDINATE HIT-TESTING & CONTINUOUS TOUCH/SWIPE NAVIGATION ENGINE
  // ============================================================================
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const pageBoxRef = useRef<HTMLDivElement | null>(null);
  const pageImgRef = useRef<HTMLImageElement | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const touchLastX = useRef<number | null>(null);
  const touchLastY = useRef<number | null>(null);
  const touchStartTime = useRef<number>(0);
  const touchMaxDistanceRef = useRef<number>(0);
  const isPinchGestureRef = useRef<boolean>(false);
  const lastSwipeTimeRef = useRef<number>(0);
  const lastFlipTimeRef = useRef<number>(0);
  const lastTouchTapTimeRef = useRef<number>(0);
  const activePointerIdRef = useRef<number | null>(null);
  const wheelAccumRef = useRef<number>(0);
  const lastWheelFlipRef = useRef<number>(0);

  // تكبير المصحف وحدة معزولة (الاقتراح الهندسي 2026-12-17):
  // حالتها وإيماءتاها في useMushafZoom وحده، وهنا يبقى التنقل
  // وقلب الصفحات ونقر الآية. أثناء التكبير السحب تحريك
  // للصفحة المكبرة لا قلب، والنقر يفتح الآية بإحداثيات
  // المستطيل بعد التحويل، ويصفر التكبير عند قلب الصفحة.
  const {
    mushafZoom,
    mushafZoomRef,
    isZoomGestureActive,
    resetMushafZoom,
    stepMushafZoom,
    toggleDoubleTapZoom,
    beginPinch,
    movePinch,
    beginPan,
    movePan,
    commitZoomGesture,
  } = useMushafZoom({ pageBoxRef, displayScale, currentPage, preserveZoomOnPageChange: isPureReading });
  const pendingTapRef = useRef<{
    timer: ReturnType<typeof setTimeout>;
    x: number;
    y: number;
    time: number;
  } | null>(null);
  const clearPendingTap = useCallback(() => {
    if (pendingTapRef.current) {
      clearTimeout(pendingTapRef.current.timer);
      pendingTapRef.current = null;
    }
  }, []);
  useEffect(() => clearPendingTap, [currentPage, clearPendingTap]);

  // Immediately mark pageImageLoaded = true if the browser already has the image complete in cache
  useEffect(() => {
    const imgEl = pageImgRef.current;
    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      loadedPageImagesCache.add(currentPage);
      setPageImageLoaded(true);
    }
  }, [currentPage]);

  // Register a single non-passive touchmove listener on the Mushaf viewport so mobile browsers / Android WebViews
  // NEVER claim horizontal swipes as browser navigation or fire touchcancel after 4-6 page flips!
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onNativeTouchMove = (ev: TouchEvent) => {
      // لمس زر أو شريط تحكم ليس إيماءة صفحة: لا منع افتراضي
      // يبتلع نقرة الزر عند اهتزاز الإصبع على هاتف حقيقي
      const target = ev.target as HTMLElement | null;
      if (target?.closest?.('button, a, input, select, textarea, [data-no-page-tap="true"]')) return;
      if (ev.touches.length > 1 && ev.cancelable) {
        ev.preventDefault();
        return;
      }
      if (ev.touches.length === 1 && touchStartX.current !== null && touchStartY.current !== null) {
        touchLastX.current = ev.touches[0].clientX;
        touchLastY.current = ev.touches[0].clientY;
        const dx = touchLastX.current - touchStartX.current;
        const dy = touchLastY.current - touchStartY.current;
        const dist = Math.hypot(dx, dy);
        if (dist > touchMaxDistanceRef.current) {
          touchMaxDistanceRef.current = dist;
        }
        if (ev.cancelable && dist > 6) {
          ev.preventDefault();
        }
      }
    };
    el.addEventListener('touchmove', onNativeTouchMove, { passive: false });
    return () => {
      el.removeEventListener('touchmove', onNativeTouchMove);
    };
  }, []);

  // Reset touch/pointer tracking whenever any modal opens or closes so touch state is always fresh
  useEffect(() => {
    touchStartX.current = null;
    touchStartY.current = null;
    touchLastX.current = null;
    touchLastY.current = null;
    touchMaxDistanceRef.current = 0;
    isPinchGestureRef.current = false;
    activePointerIdRef.current = null;
  }, [
    isLibraryOpen,
    isBookmarksSheetOpen,
    isFavoritesModalOpen,
    isAudioRecitersOpen,
    isSurahModalOpen,
    isJuzModalOpen,
    isJumpModalOpen,
    isShareDialogOpen,
    isPlayUntilOpen,
    isNotesOpen
  ]);

  /**
   * Find exact Ayah from (relX, relY) percentages (0..100) inside the Mushaf Page Box
   * using our computed AyahLineSegment[] coordinates.
   * Never defaults or falls back to the first Ayah on the page.
   */
  const findAyahAtPagePercent = useCallback(
    (xPctFromLeft: number, yPctFromTop: number): PageAyah | null => {
      if (pageAyahsPageNum !== currentPage || pageAyahs.length === 0) return null;
      return findAyahInSegments(pageLineSegments, pageAyahs, xPctFromLeft, yPctFromTop);
    },
    [currentPage, pageAyahsPageNum, pageAyahs, pageLineSegments]
  );

  const handleSelectAyahAndOpenSheet = useCallback(
    (ayah: PageAyah, anchor?: { x: number; y: number }) => {
      setSelectedAyah(ayah);
      setSheetDragOffsetY(0);
      setAyahMenuAnchor?.(anchor ?? null);
      setIsAyahSheetOpen(true);
      // تهيئة الميسر بعد استقرار قائمة الآية وفي الخمول؛ جلب
      // ملف التفسير كاملاً وتحليله لحظة النقر كان يجمد القائمة.
      const tafsirPage = currentPageRef.current;
      const warmTafsir = () => { void preloadPageTafsir('muyassar', tafsirPage); };
      const ricTafsir = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
      if (ricTafsir) ricTafsir(warmTafsir, { timeout: 1800 });
      else setTimeout(warmTafsir, 900);
      // Coordinate with BottomNav & Top Controls Bar so they never overlap the open Ayah sheet
      if (isControlsVisible) {
        toggleControls(false);
      }
    },
    [isControlsVisible, toggleControls]
  );

  /**
   * Unified 0ms Page Tap / Press Resolver:
   * Invoked directly from handleTouchEnd on mobile touch devices (so slight finger movement never suppresses taps)
   * and from onClick on desktop mouse devices.
   */
  const resolvePageTapAtClientCoords = useCallback(
    (clientX: number, clientY: number) => {
      const boxEl = pageBoxRef.current;
      if (!boxEl) return;
      const rect = boxEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      // ضغطة هامش خارج صندوق الصفحة في «صفحة فقط» تعيد الأشرطة
      if (clientY < rect.top - 4 || clientY > rect.bottom + 4) {
        if (isPureReading) onExitPureReading?.();
        return;
      }

      const rawXPct = ((clientX - rect.left) / rect.width) * 100;
      const rawYPct = ((clientY - rect.top) / rect.height) * 100;
      const xPctFromLeft = Math.max(0, Math.min(100, rawXPct));
      const yPctFromTop = Math.max(0, Math.min(100, rawYPct));

      const activePage = currentPageRef.current;

      // حافة الشاشة نفسها في «صفحة فقط» تقلب ولو مكبرة،
      // فالصندوق المكبر أوسع من الشاشة وحافته خارجها
      if (isPureReading && clientX < 28) {
        if (activePage < 604) goToPage(activePage + 1);
        return;
      }
      if (isPureReading && clientX > window.innerWidth - 28) {
        if (activePage > 1) goToPage(activePage - 1);
        return;
      }

      // Edge tap navigation (rightmost 5.5% = previous page, leftmost 5.5% = next page)
      // معطلة أثناء التكبير حتى لا تقلب الصفحة من حافة مكبرة،
      // إلا في «صفحة فقط» فالحافة تقلب ويبقى الوضع والتكبير
      if (mushafZoomRef.current.scale > 1 && !isPureReading) {
        // يكمل إلى نقر الآية أدناه
      } else if (rawXPct > 94.5) {
        if (activePage > 1) goToPage(activePage - 1);
        return;
      }
      else if (rawXPct < 5.5) {
        if (activePage < 604) goToPage(activePage + 1);
        return;
      }

      // If pageAyahs for activePage is still being fetched, record the exact tap coordinates to resolve immediately on load
      if (pageAyahsPageNum !== activePage || pageAyahs.length === 0) {
        pendingTapCoordsRef.current = {
          page: activePage,
          xPctFromLeft,
          yPctFromTop,
          clientX,
          clientY
        };
        return;
      }

      const hitAyah = findAyahAtPagePercent(xPctFromLeft, yPctFromTop);
      if (!hitAyah && isPureReading) {
        // هامش بلا آية في «صفحة فقط»: ضغطة تعيد الأشرطة
        onExitPureReading?.();
        return;
      }
      if (hitAyah) {
        if (
          selectedAyah &&
          selectedAyah.surah.number === hitAyah.surah.number &&
          selectedAyah.numberInSurah === hitAyah.numberInSurah
        ) {
          if (isAyahSheetOpen) {
            setIsAyahSheetOpen(false);
            setSheetExpanded(false);
            setAyahMenuAnchor?.(null);
            setSelectedAyah(null);
          } else {
            setAyahMenuAnchor?.({ x: clientX, y: clientY });
            setIsAyahSheetOpen(true);
            if (isControlsVisible) toggleControls(false);
          }
        } else {
          handleSelectAyahAndOpenSheet(hitAyah, { x: clientX, y: clientY });
        }
      }
    },
    [
      findAyahAtPagePercent,
      goToPage,
      handleSelectAyahAndOpenSheet,
      isAyahSheetOpen,
      isControlsVisible,
      pageAyahs.length,
      pageAyahsPageNum,
      selectedAyah,
      toggleControls,
      isPureReading,
      onExitPureReading
    ]
  );

  /**
   * نقر الصفحة: نقرة واحدة في المتن تؤجل 280ms حتى لا تفتح
   * ورقة الآية قبل نقرة ثانية، والنقر المزدوج يكبر إلى 200٪
   * عند نقطة النقر أو يعيد الحجم. نقر الحواف فوري كما كان،
   * والأشرطة تظهر وتختفي بالسحب العمودي كما كانت.
   */
  const handlePageTapAtClientCoords = useCallback(
    (clientX: number, clientY: number) => {
      const boxEl = pageBoxRef.current;
      if (!boxEl) return;
      const rect = boxEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      if (clientY < rect.top - 4 || clientY > rect.bottom + 4) {
        if (isPureReading) onExitPureReading?.();
        return;
      }
      // هامش علوي/سفلي واضح في «صفحة فقط» يخرج دائماً،
      // فلا يلتبس بنقر آية في أول سطر أو آخره
      if (
        isPureReading &&
        (clientY < 28 || clientY > window.innerHeight - 28)
      ) {
        clearPendingTap();
        onExitPureReading?.();
        return;
      }
      const rawXPct = ((clientX - rect.left) / rect.width) * 100;
      if ((mushafZoomRef.current.scale <= 1 || isPureReading) && (rawXPct > 94.5 || rawXPct < 5.5 || (isPureReading && (clientX < 28 || clientX > window.innerWidth - 28)))) {
        clearPendingTap();
        resolvePageTapAtClientCoords(clientX, clientY);
        return;
      }
      const nowTap = Date.now();
      const pending = pendingTapRef.current;
      if (
        pending &&
        nowTap - pending.time < 380 &&
        Math.hypot(clientX - pending.x, clientY - pending.y) < 56
      ) {
        clearPendingTap();
        toggleDoubleTapZoom(clientX, clientY);
        return;
      }
      clearPendingTap();
      const timer = setTimeout(() => {
        pendingTapRef.current = null;
        resolvePageTapAtClientCoords(clientX, clientY);
      }, 280);
      pendingTapRef.current = { timer, x: clientX, y: clientY, time: nowTap };
    },
    [clearPendingTap, mushafZoomRef, resolvePageTapAtClientCoords, toggleDoubleTapZoom, isPureReading, onExitPureReading]
  );

  /**
   * Single-page flip helper with a minimal 50ms duplicate-event guard so overlapping touch+pointer events
   * never skip 2 pages, while allowing continuous rapid flipping across all 604 pages without ever locking.
   */
  const executeSwipeGesture = useCallback(
    (deltaX: number, deltaY: number) => {
      // أثناء التكبير السحب تحريك للصفحة المكبرة لا قلب ولا
      // أشرطة، لكن النقرة بلا حركة تمر لنقر الآية والحافة
      // والهامش فلا يبتلعها التحريك
      if (mushafZoomRef.current.scale > 1) {
        return Math.hypot(deltaX, deltaY) > 28;
      }
      const now = Date.now();
      const activePage = currentPageRef.current;

      // التمرير العمودي المستمر: سحب عمودي ينتقل بين الصفحات،
      // والسحب الأفقي لا يقلب صفحة في هذا النمط
      if (mushafPrefs.scrollMode === 'vertical-scroll') {
        if (Math.abs(deltaY) > 40 && Math.abs(deltaY) > Math.abs(deltaX) * 1.08) {
          lastSwipeTimeRef.current = now;
          if (now - lastFlipTimeRef.current < 50) return true;
          lastFlipTimeRef.current = now;
          pendingAutoPlayPageRef.current = null;
          if (deltaY < 0) {
            if (activePage < 604) goToPage(activePage + 1);
          } else {
            if (activePage > 1) goToPage(activePage - 1);
          }
          return true;
        }
        if (Math.abs(deltaX) > 26 && Math.abs(deltaX) > Math.abs(deltaY) * 1.08) {
          lastSwipeTimeRef.current = now;
          return true;
        }
        return false;
      }

      // Horizontal swipe: Page Flip
      // deltaX > 0: finger moved to the RIGHT (السحب بالإصبع إلى اليمين: الانتقال من الصفحة 5 إلى الصفحة 6)
      // deltaX < 0: finger moved to the LEFT (السحب بالإصبع إلى اليسار: الرجوع من الصفحة 6 إلى الصفحة 5)
      if (Math.abs(deltaX) > 26 && Math.abs(deltaX) > Math.abs(deltaY) * 1.08) {
        lastSwipeTimeRef.current = now;
        if (now - lastFlipTimeRef.current < 50) return true;
        lastFlipTimeRef.current = now;

        if (deltaX > 0) {
          if (activePage < 604) goToPage(activePage + 1);
        } else {
          if (activePage > 1) goToPage(activePage - 1);
        }
        return true;
      }

      // Vertical swipe inside the Mushaf page:
      // - Swipe UP (deltaY < -40): Show the Mushaf menu bar if not already visible
      // - Swipe DOWN (deltaY > 40): Hide the Mushaf menu bar if currently visible
      if (
        !isAyahSheetOpen &&
        !isLibraryOpen &&
        Math.abs(deltaY) > 40 &&
        Math.abs(deltaY) > Math.abs(deltaX) * 1.18
      ) {
        lastSwipeTimeRef.current = now;
        if (deltaY < 0) {
          if (!isControlsVisible && !isPureReading) {
            toggleControls(true);
          }
        } else if (mushafPrefs.focusEnabled) {
          if (isControlsVisible) {
            toggleControls(false);
          }
        }
        return true;
      }

      return false;
    },
    [goToPage, isAyahSheetOpen, isLibraryOpen, isControlsVisible, mushafPrefs.focusEnabled, mushafPrefs.scrollMode, toggleControls, isPureReading]
  );

  const handleTouchStart = (e: React.TouchEvent) => {
    const startTarget = e.target as HTMLElement | null;
    if (
      e.touches.length === 1 &&
      startTarget?.closest?.('button, a, input, select, textarea, [data-no-page-tap="true"]')
    ) {
      touchStartX.current = null;
      touchStartY.current = null;
      touchLastX.current = null;
      touchLastY.current = null;
      touchMaxDistanceRef.current = 0;
      return;
    }
    if (e.touches.length > 1) {
      clearPendingTap();
      isPinchGestureRef.current = true;
      beginPinch(e.touches);
      touchStartX.current = null;
      touchStartY.current = null;
      touchLastX.current = null;
      touchLastY.current = null;
      touchMaxDistanceRef.current = 0;
      return;
    }
    beginPan(e.touches[0].clientX, e.touches[0].clientY);
    isPinchGestureRef.current = false;
    const clientX = e.touches[0].clientX;
    const clientY = e.touches[0].clientY;
    touchStartX.current = clientX;
    touchStartY.current = clientY;
    touchLastX.current = clientX;
    touchLastY.current = clientY;
    touchMaxDistanceRef.current = 0;
    touchStartTime.current = Date.now();
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length > 1) {
      isPinchGestureRef.current = true;
      movePinch(e.touches);
      touchStartX.current = null;
      touchStartY.current = null;
      touchLastX.current = null;
      touchLastY.current = null;
      touchMaxDistanceRef.current = 999;
      return;
    }
    if (e.touches.length === 1) {
      movePan(e.touches[0].clientX, e.touches[0].clientY);
    }
    if (touchStartX.current !== null && touchStartY.current !== null && e.touches.length === 1) {
      const curX = e.touches[0].clientX;
      const curY = e.touches[0].clientY;
      touchLastX.current = curX;
      touchLastY.current = curY;
      const dx = curX - touchStartX.current;
      const dy = curY - touchStartY.current;
      const dist = Math.hypot(dx, dy);
      if (dist > touchMaxDistanceRef.current) {
        touchMaxDistanceRef.current = dist;
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    commitZoomGesture();
    if (isPinchGestureRef.current || touchStartX.current === null) {
      isPinchGestureRef.current = false;
      touchStartX.current = null;
      touchStartY.current = null;
      touchLastX.current = null;
      touchLastY.current = null;
      touchMaxDistanceRef.current = 0;
      return;
    }
    const changedTouch = e.changedTouches && e.changedTouches.length > 0 ? e.changedTouches[0] : null;
    const endX = changedTouch ? changedTouch.clientX : (touchLastX.current ?? touchStartX.current);
    const endY = changedTouch ? changedTouch.clientY : (touchLastY.current ?? (touchStartY.current ?? 0));
    const deltaX = endX - touchStartX.current;
    const deltaY = endY - (touchStartY.current ?? endY);
    const maxMove = Math.max(touchMaxDistanceRef.current, Math.hypot(deltaX, deltaY));
    const elapsed = Date.now() - touchStartTime.current;

    touchStartX.current = null;
    touchStartY.current = null;
    touchLastX.current = null;
    touchLastY.current = null;
    touchMaxDistanceRef.current = 0;

    const didSwipe = executeSwipeGesture(deltaX, deltaY);
    if (!didSwipe && maxMove <= 28 && elapsed < 1000) {
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl &&
        targetEl.closest('button, a, input, select, textarea, [data-no-page-tap="true"]')
      ) {
        return;
      }
      lastTouchTapTimeRef.current = Date.now();
      handlePageTapAtClientCoords(endX, endY);
    }
  };

  const handleTouchCancel = (e: React.TouchEvent) => {
    commitZoomGesture();
    // If the mobile browser/WebView fired touchcancel after the user already dragged a valid swipe distance,
    // complete the swipe instead of dropping it!
    if (!isPinchGestureRef.current && touchStartX.current !== null) {
      const changedTouch = e.changedTouches && e.changedTouches.length > 0 ? e.changedTouches[0] : null;
      const endX = changedTouch ? changedTouch.clientX : (touchLastX.current ?? touchStartX.current);
      const endY = changedTouch ? changedTouch.clientY : (touchLastY.current ?? (touchStartY.current ?? 0));
      const deltaX = endX - touchStartX.current;
      const deltaY = endY - (touchStartY.current ?? endY);
      const didSwipe = executeSwipeGesture(deltaX, deltaY);
      // إلغاء لمس من النظام بعد نقرة صغيرة لا يجمّد الصفحة:
      // أكمل النقرة نفسها إن لم تكن سحباً ولا على زر
      if (!didSwipe && Math.hypot(deltaX, deltaY) <= 28) {
        const targetEl = e.target as HTMLElement | null;
        if (!targetEl?.closest?.('button, a, input, select, textarea, [data-no-page-tap="true"]')) {
          lastTouchTapTimeRef.current = Date.now();
          handlePageTapAtClientCoords(endX, endY);
        }
      }
    }
    isPinchGestureRef.current = false;
    touchStartX.current = null;
    touchStartY.current = null;
    touchLastX.current = null;
    touchLastY.current = null;
    touchMaxDistanceRef.current = 0;
  };

  // Pointer fallback for mouse/pen/hybrid dragging (ignores native touch pointers when touch handlers already ran)
  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (e.button !== 0) return;
    activePointerIdRef.current = e.pointerId;
    touchStartX.current = e.clientX;
    touchStartY.current = e.clientY;
    touchLastX.current = e.clientX;
    touchLastY.current = e.clientY;
    touchMaxDistanceRef.current = 0;
    touchStartTime.current = Date.now();
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (activePointerIdRef.current !== e.pointerId || touchStartX.current === null) return;
    touchLastX.current = e.clientX;
    touchLastY.current = e.clientY;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (activePointerIdRef.current !== e.pointerId || touchStartX.current === null) {
      activePointerIdRef.current = null;
      touchStartX.current = null;
      touchStartY.current = null;
      touchLastX.current = null;
      touchLastY.current = null;
      return;
    }
    const deltaX = e.clientX - touchStartX.current;
    const deltaY = e.clientY - (touchStartY.current ?? e.clientY);
    activePointerIdRef.current = null;
    touchStartX.current = null;
    touchStartY.current = null;
    touchLastX.current = null;
    touchLastY.current = null;

    executeSwipeGesture(deltaX, deltaY);
  };

  const handlePointerCancel = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (activePointerIdRef.current === e.pointerId && touchStartX.current !== null) {
      const endX = touchLastX.current ?? e.clientX;
      const endY = touchLastY.current ?? e.clientY;
      executeSwipeGesture(endX - touchStartX.current, endY - (touchStartY.current ?? endY));
    }
    activePointerIdRef.current = null;
    touchStartX.current = null;
    touchStartY.current = null;
    touchLastX.current = null;
    touchLastY.current = null;
  };

  // عجلة الفأرة في نمط التمرير العمودي: تجميع حتى عتبة ثم صفحة واحدة
  const handleViewportWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      stepMushafZoom(e.deltaY < 0 ? 1 : -1);
      return;
    }
    if (mushafZoomRef.current.scale > 1) return;
    if (mushafPrefs.scrollMode !== 'vertical-scroll') return;
    if (isTarteelMode || isLibraryOpen || isAyahSheetOpen || isSurahModalOpen || isJuzModalOpen || isJumpModalOpen) return;
    wheelAccumRef.current += e.deltaY;
    if (Math.abs(wheelAccumRef.current) < 60) return;
    const now = Date.now();
    if (now - lastWheelFlipRef.current < 350) return;
    lastWheelFlipRef.current = now;
    const direction = wheelAccumRef.current > 0 ? 1 : -1;
    wheelAccumRef.current = 0;
    pendingAutoPlayPageRef.current = null;
    const target = currentPageRef.current + direction;
    if (target >= 1 && target <= 604) goToPage(target);
  };

  // تنقل نافذة الانتقال: أزرار صريحة و±10، وشريط تمرير يلتزم عند
  // الإفلات فقط فلا تُحمَّل صفحات وسيطة أثناء السحب (الخطوة 23)
  const navigateFromJumpModal = useCallback(
    (page: number) => {
      const clamped = Math.max(1, Math.min(604, page));
      jumpDraftPageRef.current = clamped;
      setJumpDraftPage(clamped);
      setJumpInputValue(String(clamped));
      if (clamped !== currentPageRef.current) goToPage(clamped);
    },
    [goToPage]
  );
  const commitJumpDraftPage = useCallback(() => {
    jumpSliderActiveRef.current = false;
    navigateFromJumpModal(jumpDraftPageRef.current);
  }, [navigateFromJumpModal]);

  // Jump to specific page input submit
  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseInt(jumpInputValue, 10);
    if (!isNaN(p) && p >= 1 && p <= 604) {
      goToPage(p);
      setIsJumpModalOpen(false);
      setJumpInputValue('');
    } else {
      showToast('يرجى إدخال رقم صفحة صحيح بين ١ و ٦٠٤');
    }
  };

  // Optimal high-clarity Mushaf page image URLs
  const { primary: primaryImageUrl, fallback: fallbackImageUrl } = useMemo(
    () => getOptimalMushafImageUrl(currentPage),
    [currentPage]
  );

  return {
    currentPageRef,
    goToPage,
    handleStepAyah,
    viewportRef,
    pageBoxRef,
    pageImgRef,
    lastSwipeTimeRef,
    lastTouchTapTimeRef,
    handlePageTapAtClientCoords,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleTouchCancel,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
    handleViewportWheel,
    navigateFromJumpModal,
    commitJumpDraftPage,
    handleJumpSubmit,
    primaryImageUrl,
    fallbackImageUrl,
    mushafZoom,
    mushafZoomRef,
    isZoomGestureActive,
    stepMushafZoom,
    resetMushafZoom,
  };
}
