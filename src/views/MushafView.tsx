import React, { useState, useEffect, useRef, useCallback, useMemo, lazy, Suspense } from 'react';
import {
  Play,
  X,
  Repeat
} from 'lucide-react';
import {
  SURAHS_LIST,
  getSurahBannerCirclesMeta,
  getPageSurahBanners
} from '../data/quranData';
import { useMushafAudio, MushafGoToPage } from './useMushafAudio';
import { useMushafNavigationGestures } from './useMushafNavigationGestures';
import { useMushafLibrary } from './useMushafLibrary';
import {
  buildAudioShareUrl,
  formatAudioShareText,
  resolveAudioShareSegment,
} from '../utils/audioShareCard';

import { stripArabicTashkeel } from '../data/quranLinguistics';
import {
  RECITERS_LIST,
  QIRAAT_TREE
} from '../data/recitersData';
import { Reciter, RiwayahItem, Theme } from '../types';
import { toArabicDigits, toWesternDigits } from '../utils/arabicNumbers';
import {
  BookmarkRecord,
  FavoriteAyahRecord,
  AyahNoteRecord,
  PageAyah,
  AyahLineSegment,
  toEnglishHizbNumber,
  ARABIC_JUZ_NAMES,
  normalizeSurahSearchText,
  getArabicDate,
} from './mushafData';
import {
  loadedPageImagesCache,
  getImmediateMushafPageSync,
  computePageLineSegments,
  MushafDisplayPrefs,
  readMushafDisplayPrefs,
} from './mushafLogic';
import {
  SurahIndexModal,
  JuzHizbIndexModal,
  JumpToPageModal,
} from './mushafIndexes';
import { AyahBottomSheet } from './mushafAyahSheet';
import { useBackHandler } from '../hooks/useBackHandler';
import { BACK_PRIORITY } from '../utils/accessibility';
import { MushafShareDialog } from './mushafShareDialog';
import { MushafBookmarksSheet } from './mushafBookmarksSheet';
import { MushafNotesModal, MushafFavoritesModal } from './mushafNotesFavorites';
const MushafLibraryModal = lazy(() => import('./mushafLibraryModal').then((m) => ({ default: m.MushafLibraryModal })));
import { MushafPageFrame } from './mushafPageFrame';
import {
  MUSHAF_60_HIZBS,
  getPageHizbInfo,
} from '../utils/hizbQuarters';
import type { SharedAyahItem } from '../components/AyahImageCardModal';
const AyahImageCardModal = lazy(() => import('../components/AyahImageCardModal').then((m) => ({ default: m.AyahImageCardModal })));
const QiraatTreeModal = lazy(() => import('../components/QiraatTreeModal').then((m) => ({ default: m.QiraatTreeModal })));
const AudioRecitersBottomSheet = lazy(() => import('../components/AudioRecitersBottomSheet').then((m) => ({ default: m.AudioRecitersBottomSheet })));
const SurahScholarlyModal = lazy(() => import('../components/SurahScholarlyModal').then((m) => ({ default: m.SurahScholarlyModal })));
import { ScholarlyEntryType } from '../data/surahVirtuesAndReasonsDb';
import {
  getWordMeaning,
  NO_DOCUMENTED_WORD_MEANING_MESSAGE,
  QuranWordEntry
} from '../utils/quranLexicon';
import {
  preloadMushafFont,
  useMushafFontReady
} from '../utils/mushafFontLoader';
import {
  ColoredBookmarkRecord,
  MUSHAF_BOOKMARKS_EVENT,
  getColoredBookmarks,
  getCustomBookmarks,
  saveMushafBookmarks,
} from '../utils/mushafBookmarks';
import {
  RECITED_PAGES_CHANGED_EVENT,
  getSurahAudioProgress,
} from '../utils/surahProgress';
import {
  MushafSettings,
  MUSHAF_SETTINGS_CHANGED_EVENT,
  getMushafSettings,
  resolveMushafAppearance,
  getMushafImageInkPreset,
} from '../utils/mushafSettings';
import {
  COLOR_THEME_CHANGED_EVENT,
  ColorThemeId,
  getSavedColorTheme,
  VIEWPORT_CONTROL_PALETTES,
} from '../utils/themeSystem';
import {
  AyahHighlightColor,
  AyahHighlightRecord,
  getAllAyahHighlights,
  setAyahHighlightColor,
} from '../utils/ayahHighlights';

interface MushafViewProps {
  initialPage?: number;
  onBackToSurahList?: () => void;
  onPageChange?: (page: number) => void;
  onPlaySurahAudio?: (
    surahNumber: number,
    surahName: string,
    reciterName: string,
    audioUrl: string
  ) => void;
  isControlsVisible?: boolean;
  onToggleControls?: (visible: boolean) => void;
  theme?: Theme;
  /** القارئ المعتمد من الحالة العامة (مساحة المستخدم والمصحف معاً) */
  selectedReciterId?: string;
  onReciterChange?: (reciter: Reciter) => void;
  /** إشارة فتح مكتبة القراء من خارج المصحف، تُستهلك مرة واحدة */
  openRecitersSignal?: number;
  onOpenRecitersSignalHandled?: () => void;
  /** إشارة بدء تلاوة الصفحة الحالية من خارج المصحف، تُستهلك مرة واحدة */
  playSignal?: number;
  onPlaySignalHandled?: () => void;
}

export const MushafView: React.FC<MushafViewProps> = ({
  initialPage = 504,
  onBackToSurahList,
  onPageChange,
  isControlsVisible: externalControlsVisible,
  onToggleControls,
  theme = 'dark',
  selectedReciterId,
  onReciterChange,
  openRecitersSignal = 0,
  onOpenRecitersSignalHandled,
  playSignal = 0,
  onPlaySignalHandled
}) => {
  // Automatically follow the main app's Dark / Light mode (no separate dark-mode toggle inside Mushaf)
  const [domDark, setDomDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  );
  const [colorTheme, setColorTheme] = useState<ColorThemeId>(() => getSavedColorTheme());

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncDomTheme = () => {
      setDomDark(document.documentElement.classList.contains('dark'));
      setColorTheme(getSavedColorTheme());
    };
    const syncColorTheme = (e: Event) => {
      const detail = (e as CustomEvent<ColorThemeId>).detail;
      if (detail) setColorTheme(detail);
    };
    window.addEventListener(COLOR_THEME_CHANGED_EVENT, syncColorTheme);
    syncDomTheme();
    const observer = new MutationObserver(syncDomTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-color-theme']
    });
    return () => {
      observer.disconnect();
      window.removeEventListener(COLOR_THEME_CHANGED_EVENT, syncColorTheme);
    };
  }, [theme]);

  const isDark = theme ? theme === 'dark' : domDark;

  // مظهر صفحة المصحف وإعدادات عرضه (الخطوة 23)
  const [mushafAppearance, setMushafAppearance] = useState<MushafSettings>(() => getMushafSettings());
  const [mushafPrefs, setMushafPrefs] = useState<MushafDisplayPrefs>(() => readMushafDisplayPrefs());
  useEffect(() => {
    const syncPrefs = () => setMushafPrefs(readMushafDisplayPrefs());
    const syncAppearance = (e: Event) => {
      const detail = (e as CustomEvent<MushafSettings>).detail;
      setMushafAppearance(detail || getMushafSettings());
    };
    const events = [
      'rwr-mushaf-scroll-mode-changed',
      'rwr-focus-mode-changed',
      'rwr-tajweed-changed',
      'rwr-side-progress-changed',
      'rwr-auto-play-next-page-changed',
      'rwr-default-tafsir-changed',
      'rwr-show-zoom-buttons-changed',
      'storage',
    ];
    events.forEach((name) => window.addEventListener(name, syncPrefs));
    window.addEventListener(MUSHAF_SETTINGS_CHANGED_EVENT, syncAppearance);
    return () => {
      events.forEach((name) => window.removeEventListener(name, syncPrefs));
      window.removeEventListener(MUSHAF_SETTINGS_CHANGED_EVENT, syncAppearance);
    };
  }, []);

  // Current Page (1 - 604)
  const [currentPage, setCurrentPage] = useState<number>(() => {
    // الصفحة المطلوبة من الخارج (ختمة/مساحة مستخدم/بحث) تتقدم على
    // المحفوظة، وإلا فتح المصحف على صفحة قديمة غير المطلوبة
    if (initialPage && initialPage >= 1 && initialPage <= 604) {
      return initialPage;
    }
    try {
      const saved = Number(localStorage.getItem('nur_mushaf_last_page'));
      if (saved && saved >= 1 && saved <= 604) return saved;
    } catch {
      // ignore
    }
    return 504;
  });

  // Top/Bottom Mushaf Navigation Bars visibility
  const [internalControlsVisible, setInternalControlsVisible] = useState<boolean>(() => !readMushafDisplayPrefs().focusEnabled);
  const isControlsVisible =
    externalControlsVisible !== undefined ? externalControlsVisible : internalControlsVisible;

  const toggleControls = useCallback(
    (force?: boolean) => {
      const nextVal = force !== undefined ? force : !isControlsVisible;
      setInternalControlsVisible(nextVal);
      if (onToggleControls) {
        onToggleControls(nextVal);
      }
    },
    [isControlsVisible, onToggleControls]
  );

  // وضع التركيز معطلاً يعني بقاء الأشرطة ظاهرة؛ مفعّلاً يخفيها النقر المزدوج
  useEffect(() => {
    if (!mushafPrefs.focusEnabled) toggleControls(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mushafPrefs.focusEnabled]);

  // وضع «صفحة فقط» (2026-12-17): حالة مؤقتة معزولة داخل
  // المصحف وحده لا تُحفظ في أي إعداد ولا تغيّر سلوكاً آخر؛
  // صفحة القرآن وحدها ملء الشاشة بلا أشرطة ولا أزرار ولا
  // عدسة ولا كبسولة ولا شريط تلاوة، وضغطة هامش أو رجوع أو
  // Escape تعيد الأشرطة. التكبير ونقر الآية والتقليب كما هي.
  const [isPureReading, setIsPureReading] = useState<boolean>(false);
  const isPureReadingRef = useRef(false);
  isPureReadingRef.current = isPureReading;
  const exitPureReadingRef = useRef<() => void>(() => {});
  const effectiveControlsVisible = isControlsVisible && !isPureReading;
  // كبسولة تكبير مؤقتة: تظهر عند التكبير وتختفي وحدها،
  // أو تبقى بخيار «إظهار أزرار التكبير دائماً»
  const [isZoomCapsuleVisible, setIsZoomCapsuleVisible] = useState<boolean>(false);
  const zoomCapsuleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Preload & track Mushaf font readiness so text displays immediately with fast fallback then swaps seamlessly
  const isUthmaniFontReady = useMushafFontReady();
  useEffect(() => {
    void preloadMushafFont();
  }, []);

  // Free Tarteel Voice Recitation Training Mode (100% free, independent of normal Mushaf view & audio player)
  const [isTarteelMode, setIsTarteelMode] = useState<boolean>(false);

  // Page ayahs loaded synchronously from cache (never fake «آية» placeholder text!)
  const [pageAyahs, setPageAyahs] = useState<PageAyah[]>(() =>
    getImmediateMushafPageSync(currentPage)
  );
  const [pageAyahsPageNum, setPageAyahsPageNum] = useState<number>(currentPage);
  const [pageImageLoaded, setPageImageLoaded] = useState<boolean>(() =>
    loadedPageImagesCache.has(currentPage)
  );
  const [pageImageError, setPageImageError] = useState<boolean>(false);
  const [mushafLoadError, setMushafLoadError] = useState<boolean>(false);
  const [mushafRetryTick, setMushafRetryTick] = useState<number>(0);

  // Selected Ayah & Ayah Bottom Sheet:
  // STRICT RULE: Never auto-select or highlight any Ayah on open or page flip!
  // Only select an Ayah when the user explicitly clicks/taps on it (or jumps to a specific saved bookmark/note/favorite).
  const [selectedAyah, setSelectedAyah] = useState<PageAyah | null>(null);
  // تمييز الآيات بألوان محفوظة (منقول من نافذة إجراءات الصفحة، الخطوة 23)
  const [ayahHighlights, setAyahHighlights] = useState<Record<string, AyahHighlightRecord>>(() => getAllAyahHighlights());
  useEffect(() => {
    const sync = () => setAyahHighlights(getAllAyahHighlights());
    window.addEventListener('rwr-ayah-highlights-changed', sync);
    return () => window.removeEventListener('rwr-ayah-highlights-changed', sync);
  }, []);
  const [isAyahSheetOpen, setIsAyahSheetOpen] = useState(false);
  // موضع ضغطة الآية: تنسدل القائمة فوقها بسهم يشير إليها
  const [ayahMenuAnchor, setAyahMenuAnchor] = useState<{ x: number; y: number } | null>(null);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [sheetDragOffsetY, setSheetDragOffsetY] = useState(0);
  const sheetDragStartYRef = useRef<number | null>(null);
  const sheetStartExpandedRef = useRef<boolean>(false);

  // Sub-modals / Sub-sheets triggered from the Ayah Bottom Sheet
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const [isBookmarksSheetOpen, setIsBookmarksSheetOpen] = useState(false);
  const [isPlayUntilOpen, setIsPlayUntilOpen] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isTafsirSheetExpanded, setIsTafsirSheetExpanded] = useState(false);
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [isFavoritesModalOpen, setIsFavoritesModalOpen] = useState(false);
  // معجم كلمة من الآية: نقر كلمة في ورقة الآية يفتح معناها
  // الموثق بمصدره، أو إعلاناً صريحاً بغيابه دون تخمين من الجذر
  const [wordLexicon, setWordLexicon] = useState<{
    word: string;
    entry: QuranWordEntry | null;
    surahName: string;
    ayahNumber: number;
  } | null>(null);
  const openWordLexicon = useCallback(
    async (word: string) => {
      if (!selectedAyah) return;
      const entry = await getWordMeaning(
        word,
        selectedAyah.surah.number,
        selectedAyah.numberInSurah,
        selectedAyah.surah.name
      );
      setWordLexicon({
        word,
        entry,
        surahName: selectedAyah.surah.name,
        ayahNumber: selectedAyah.numberInSurah
      });
    },
    [selectedAyah]
  );
  useEffect(() => {
    if (!wordLexicon) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setWordLexicon(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [wordLexicon]);

  // Share Dialog State (مطابق للفيديو 00:09 - 00:14)
  const [shareFromAyahNum, setShareFromAyahNum] = useState<number>(1);
  const [shareToAyahNum, setShareToAyahNum] = useState<number>(1);
  const [shareFormat, setShareFormat] = useState<'image' | 'text_tashkeel' | 'text_plain' | 'audio'>('image');
  const [shareIncludeAppAttribution, setShareIncludeAppAttribution] = useState<boolean>(false);
  const [sharedImageAyahsList, setSharedImageAyahsList] = useState<SharedAyahItem[]>([]);
  const [isImageCardModalOpen, setIsImageCardModalOpen] = useState(false);

  // خطاف صوت المصحف (الخطوة 24 المرحلة السابعة): التبعيات اللاحقة
  // في جسم المكوّن تمرر بمراجع تحدّث بعد تعريفها أدناه
  const showToastRef = useRef<(msg: string) => void>(() => {});
  const goToPageRef = useRef<MushafGoToPage>(() => {});
  const currentSurahRef = useRef<{ number: number; name: string }>({ number: 1, name: '' });
  const {
    playUntilEndAyahNum,
    setPlayUntilEndAyahNum,
    playRangeRepeatCount,
    setPlayRangeRepeatCount,
    setIsRangePlaying,
    pendingAutoPlayPageRef,
    isAudioRecitersOpen,
    setIsAudioRecitersOpen,
    selectedReciter,
    selectReciter,
    isPlayingAyahAudio,
    setIsPlayingAyahAudio,
    playingAyahNumber,
    audioCurrentTime,
    setAudioCurrentTime,
    audioDuration,
    hasAudioTrack,
    playbackSpeed,
    setPlaybackSpeed,
    sleepTimer,
    setSleepTimer,
    isSleepMenuOpen,
    setIsSleepMenuOpen,
    customSleepMinutes,
    setCustomSleepMinutes,
    repeatTrack,
    setRepeatTrack,
    handlePlayAyahAudio,
    handleResumeAudio,
    handleStartPlayUntil,
    handleSelectReciterFromSheet,
    handleToggleListening,
  } = useMushafAudio({
    selectedReciterId,
    onReciterChange,
    openRecitersSignal,
    onOpenRecitersSignalHandled,
    playSignal,
    onPlaySignalHandled,
    currentPage,
    pageAyahs,
    pageAyahsPageNum,
    autoPlayNextPage: mushafPrefs.autoPlayNextPage,
    selectedAyah,
    setSelectedAyah,
    setIsPlayUntilOpen,
    onPlaybackStart: () => setIsAyahSheetOpen(false),
    showToastRef,
    goToPageRef,
    currentSurahRef,
  });
  const [isQiraatModalOpen, setIsQiraatModalOpen] = useState(false);
  const [selectedRiwayah, setSelectedRiwayah] = useState<RiwayahItem>(
    () => QIRAAT_TREE[0].riwayahs[0]
  );

  // خطاف تحميل مكتبة الآية وتفسير الصفحة كاملة
  // (الخطوة 24 المرحلة السابعة آخرها)
  const {
    activeLibraryTab,
    setActiveLibraryTab,
    libraryContent,
    libraryTafsirResult,
    libraryIrabData,
    isLoadingLibrary,
    readerFontSize,
    setReaderFontSize,
    libraryMode,
    setLibraryMode,
    pageTafsirItems,
    isLoadingPageTafsir,
    pageTafsirError,
    setPageTafsirRetryNonce,
    copiedPageAyahKey,
    setCopiedPageAyahKey,
    loadLibraryData,
  } = useMushafLibrary({
    isLibraryOpen,
    currentPage,
    mushafPrefs,
  });

  // Modals for Surahs / Ajzaa & Hizbs / Page Jump
  const [isSurahModalOpen, setIsSurahModalOpen] = useState(false);
  const [isJuzModalOpen, setIsJuzModalOpen] = useState(false);
  const [juzModalTab, setJuzModalTab] = useState<'juz' | 'hizb'>('juz');
  const [isJumpModalOpen, setIsJumpModalOpen] = useState(false);
  const [jumpInputValue, setJumpInputValue] = useState('');
  // فريد تذييل المصحف القديم منقولاً إلى نافذة الانتقال (الخطوة 23):
  // شريط تمرير الصفحات يحرّر مسودة فقط، ولا يلتزم الانتقال إلا عند الإفلات
  const [jumpDraftPage, setJumpDraftPage] = useState<number>(currentPage);
  const jumpDraftPageRef = useRef<number>(currentPage);
  jumpDraftPageRef.current = jumpDraftPage;
  const jumpSliderActiveRef = useRef(false);
  useEffect(() => {
    if (isJumpModalOpen && !jumpSliderActiveRef.current) {
      setJumpDraftPage(currentPage);
      setJumpInputValue(String(currentPage));
    }
  }, [isJumpModalOpen, currentPage]);
  const [surahSearchText, setSurahSearchText] = useState('');

  // فريد نافذة الفهرس القديمة منقولاً إلى فهرس السور الموصول
  // (الخطوة 23): بحث مطبّع عربياً، وبطاقة انتقال مباشر برقم
  // الصفحة بالأرقام المشرقية أو الغربية، مشتقة من بيانات الموصول
  // نفسها (SURAHS_LIST وMUSHAF_60_HIZBS المشتقة من أرباع الأحزاب
  // الموثقة) لا من بيانات قديمة
  const surahIndexDirectPage = useMemo(() => {
    const western = toWesternDigits(surahSearchText.trim());
    if (!/^\d+$/.test(western)) return null;
    const page = parseInt(western, 10);
    if (page < 1 || page > 604) return null;
    const surah =
      [...SURAHS_LIST].reverse().find((s) => s.pageStart <= page) ||
      SURAHS_LIST[0];
    const hizb =
      [...MUSHAF_60_HIZBS].reverse().find((h) => h.page <= page) ||
      MUSHAF_60_HIZBS[0];
    return { page, surahName: surah.name, juz: hizb.juz };
  }, [surahSearchText]);

  const filteredSurahsForIndex = useMemo(() => {
    const rawTrimmed = surahSearchText.trim();
    if (!rawTrimmed) return SURAHS_LIST;
    const queryNorm = normalizeSurahSearchText(rawTrimmed);
    const western = toWesternDigits(rawTrimmed);
    const queryNum = /^\d+$/.test(western) ? parseInt(western, 10) : NaN;
    return SURAHS_LIST.filter((s, idx) => {
      if (!Number.isNaN(queryNum)) {
        const nextSurahStart = SURAHS_LIST[idx + 1]?.pageStart ?? 605;
        if (s.number === queryNum) return true;
        if (queryNum >= s.pageStart && queryNum < nextSurahStart) return true;
      }
      if (normalizeSurahSearchText(s.name).includes(queryNorm)) return true;
      if (normalizeSurahSearchText(`سورة ${s.name}`).includes(queryNorm)) return true;
      if (s.englishName.toLowerCase().includes(rawTrimmed.toLowerCase())) return true;
      if (s.englishNameTranslation.toLowerCase().includes(rawTrimmed.toLowerCase())) return true;
      return false;
    });
  }, [surahSearchText]);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);
  showToastRef.current = showToast;

  // ============================================================================
  // 1. THREE INDEPENDENT COLORED BOOKMARKS (الأحمر، الأخضر، الأزرق) + CUSTOM BOOKMARKS
  // ============================================================================
  const [bookmarks, setBookmarks] = useState<
    Record<'red' | 'green' | 'blue', BookmarkRecord>
  >(() => getColoredBookmarks());

  const [customBookmarks, setCustomBookmarks] = useState<BookmarkRecord[]>(
    () => getCustomBookmarks()
  );

  const [editingBookmarkId, setEditingBookmarkId] = useState<string | null>(null);
  const [editingBookmarkTitle, setEditingBookmarkTitle] = useState<string>('');
  const [newBookmarkTitle, setNewBookmarkTitle] = useState<string>('');
  const [newBookmarkColor, setNewBookmarkColor] = useState<'red' | 'green' | 'blue'>('green');

  const persistBookmarks = (
    nextPrimary: Record<'red' | 'green' | 'blue', BookmarkRecord>,
    nextCustom: BookmarkRecord[] = customBookmarks
  ) => {
    setBookmarks(nextPrimary);
    setCustomBookmarks(nextCustom);
    // حفظ موحد يُعلم مساحة المستخدم بالتغيير
    saveMushafBookmarks(nextPrimary, nextCustom);
  };

  // تزامن إذا حُذفت علامة من مساحة المستخدم أثناء بقاء المصحف مركباً
  useEffect(() => {
    const syncBookmarks = () => {
      setBookmarks(getColoredBookmarks());
      setCustomBookmarks(getCustomBookmarks());
    };
    window.addEventListener(MUSHAF_BOOKMARKS_EVENT, syncBookmarks);
    return () => window.removeEventListener(MUSHAF_BOOKMARKS_EVENT, syncBookmarks);
  }, []);

  // ============================================================================
  // 2. FAVORITE AYAHS (المفضلة) & AYAH NOTES (الملاحظات)
  // ============================================================================
  const [favoriteAyahs, setFavoriteAyahs] = useState<Record<string, FavoriteAyahRecord>>(() => {
    try {
      const saved = localStorage.getItem('nur_favorite_ayahs');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {};
  });

  const [ayahNotes, setAyahNotes] = useState<Record<string, AyahNoteRecord>>(() => {
    try {
      const saved = localStorage.getItem('nur_mushaf_ayah_notes');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {};
  });
  const [noteDraftText, setNoteDraftText] = useState<string>('');

  const getAyahKey = (ayah: PageAyah | null): string => {
    if (!ayah) return '';
    return `${ayah.surah.number}:${ayah.numberInSurah}`;
  };

  const handleToggleFavoriteAyah = (ayah: PageAyah) => {
    const key = getAyahKey(ayah);
    const next = { ...favoriteAyahs };
    if (next[key]) {
      delete next[key];
      showToast(
        `أُزيلت الآية (${ayah.surah.name}: ${toArabicDigits(ayah.numberInSurah)}) من المفضلة`
      );
    } else {
      next[key] = {
        key,
        surahNumber: ayah.surah.number,
        surahName: ayah.surah.name,
        ayahNumberInSurah: ayah.numberInSurah,
        page: currentPage,
        text: ayah.text,
        dateStr: getArabicDate()
      };
      showToast(
        `حُفظت الآية (${ayah.surah.name}: ${toArabicDigits(ayah.numberInSurah)}) في المفضلة`
      );
    }
    setFavoriteAyahs(next);
    try {
      localStorage.setItem('nur_favorite_ayahs', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleSaveAyahNote = () => {
    if (!selectedAyah) return;
    const key = getAyahKey(selectedAyah);
    const trimmed = noteDraftText.trim();
    const next = { ...ayahNotes };
    if (!trimmed) {
      delete next[key];
      setAyahNotes(next);
      try {
        localStorage.setItem('nur_mushaf_ayah_notes', JSON.stringify(next));
      } catch {
        // ignore
      }
      showToast('تم حذف الملاحظة');
      return;
    }

    next[key] = {
      id: key,
      key,
      surahNumber: selectedAyah.surah.number,
      surahName: selectedAyah.surah.name,
      ayahNumberInSurah: selectedAyah.numberInSurah,
      page: currentPage,
      ayahText: selectedAyah.text,
      noteText: trimmed,
      updatedAt: getArabicDate()
    };
    setAyahNotes(next);
    try {
      localStorage.setItem('nur_mushaf_ayah_notes', JSON.stringify(next));
    } catch {
      // ignore
    }
    showToast(
      `تم حفظ ملاحظتك على ${selectedAyah.surah.name}: ${toArabicDigits(
        selectedAyah.numberInSurah
      )}`
    );
  };

  const handleDeleteAyahNote = (key: string) => {
    const next = { ...ayahNotes };
    delete next[key];
    setAyahNotes(next);
    if (selectedAyah && getAyahKey(selectedAyah) === key) {
      setNoteDraftText('');
    }
    try {
      localStorage.setItem('nur_mushaf_ayah_notes', JSON.stringify(next));
    } catch {
      // ignore
    }
    showToast('تم حذف الملاحظة');
  };

  // Derive canonical Surah (name + order 1..114) and Juz (1..30) accurately and instantaneously for all 604 pages
  const canonicalSurahForPage = useMemo(() => {
    if (selectedAyah && pageAyahsPageNum === currentPage) {
      const found = SURAHS_LIST.find((s) => s.number === selectedAyah.surah.number);
      if (found) return found;
    }
    const startingOnPage = SURAHS_LIST.find((s) => s.pageStart === currentPage);
    if (startingOnPage) return startingOnPage;
    return (
      SURAHS_LIST.slice()
        .reverse()
        .find((s) => s.pageStart <= currentPage) || SURAHS_LIST[0]
    );
  }, [currentPage, selectedAyah, pageAyahsPageNum]);

  const currentSurahName = canonicalSurahForPage.name;
  const currentSurahNumber = canonicalSurahForPage.number;
  currentSurahRef.current = { number: currentSurahNumber, name: currentSurahName };
  // تقدم السورة الحالية لمؤشر الهامش: بآخر آية منها في الصفحة إن حملتها،
  // وإلا بموضع الصفحة في مدى صفحات السورة
  const sideProgressPercent = useMemo(() => {
    const total = Math.max(1, canonicalSurahForPage.numberOfAyahs);
    if (pageAyahsPageNum === currentPage) {
      const inSurah = pageAyahs.filter((a) => a.surah.number === canonicalSurahForPage.number);
      if (inSurah.length > 0) {
        return Math.max(0, Math.min(100, (Math.max(...inSurah.map((a) => a.numberInSurah)) / total) * 100));
      }
    }
    const nextSurah = SURAHS_LIST.find((x) => x.number === canonicalSurahForPage.number + 1);
    const start = canonicalSurahForPage.pageStart;
    const end = nextSurah ? nextSurah.pageStart - 1 : 604;
    const span = Math.max(1, end - start + 1);
    return Math.max(0, Math.min(100, ((currentPage - start + 1) / span) * 100));
  }, [canonicalSurahForPage, currentPage, pageAyahs, pageAyahsPageNum]);
  // تفاصيل مؤشر الهامش: قياسا موضع القراءة وصفحات الاستماع/الحفظ بصدق.
  // السجل يُكتب من التشغيل الفعلي عند اكتمال صفحة أو سورة في المحرك
  // الموحد، ومن التحديد اليدوي هنا وفي نافذة الحفظ.
  const [isSideProgressDetailsOpen, setIsSideProgressDetailsOpen] = useState(false);
  const [isConfirmingProgressReset, setIsConfirmingProgressReset] = useState(false);
  const [recitedPagesVersion, setRecitedPagesVersion] = useState(0);
  useEffect(() => {
    const refresh = () => setRecitedPagesVersion((v) => v + 1);
    window.addEventListener(RECITED_PAGES_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(RECITED_PAGES_CHANGED_EVENT, refresh);
  }, []);
  useEffect(() => {
    if (!isSideProgressDetailsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSideProgressDetailsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isSideProgressDetailsOpen]);
  const surahAudioProgress = useMemo(
    () => getSurahAudioProgress(currentSurahNumber, currentSurahName),
    // recitedPagesVersion يعيد الحساب عند كل تغيير في السجل
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentSurahNumber, currentSurahName, recitedPagesVersion]
  );
  const currentSurahCirclesMeta = useMemo(
    () => getSurahBannerCirclesMeta(currentSurahNumber),
    [currentSurahNumber]
  );
  const pageSurahBanners = useMemo(
    () => getPageSurahBanners(currentPage),
    [currentPage]
  );

  // State for (ف) فضل السورة and (س) سبب نزول السورة modal
  const [scholarlyModalState, setScholarlyModalState] = useState<{
    isOpen: boolean;
    surahNumber: number;
    initialTab: ScholarlyEntryType;
  }>({
    isOpen: false,
    surahNumber: 1,
    initialTab: 'virtue'
  });

  const openSurahScholarlyModal = useCallback(
    (surahNum: number, tab: ScholarlyEntryType) => {
      setScholarlyModalState({
        isOpen: true,
        surahNumber: surahNum,
        initialTab: tab
      });
    },
    []
  );

  const currentJuz = useMemo(() => {
    if (selectedAyah && pageAyahsPageNum === currentPage && selectedAyah.juz) {
      return Math.max(1, Math.min(30, selectedAyah.juz));
    }
    const matchingHizb =
      MUSHAF_60_HIZBS.slice()
        .reverse()
        .find((h) => h.page <= currentPage) || MUSHAF_60_HIZBS[0];
    return matchingHizb.juz;
  }, [currentPage, selectedAyah, pageAyahsPageNum]);

  const currentJuzVerbal = ARABIC_JUZ_NAMES[currentJuz - 1] || `الجزء ${toArabicDigits(currentJuz)}`;

  // Compute Exact Per-Line, Per-Word Ayah Segments ONLY when pageAyahs belongs to currentPage
  const pageLineSegments = useMemo(
    () =>
      pageAyahsPageNum === currentPage
        ? computePageLineSegments(currentPage, pageAyahs)
        : [],
    [currentPage, pageAyahs, pageAyahsPageNum]
  );

  // Group segments by lineNumber (1..15) for the instant Uthmani 15-line vector layer
  const grouped15Lines = useMemo(() => {
    const map = new Map<number, AyahLineSegment[]>();
    for (const seg of pageLineSegments) {
      if (!map.has(seg.lineNumber)) map.set(seg.lineNumber, []);
      map.get(seg.lineNumber)!.push(seg);
    }
    return map;
  }, [pageLineSegments]);

  // Exact Hizb calculation (1..60) linked to authentic Quranic positions & dynamic Ayah selection
  const currentHizbMeta = useMemo(() => {
    if (selectedAyah && selectedAyah.hizbQuarter) {
      const hNum = Math.max(1, Math.min(60, Math.ceil(selectedAyah.hizbQuarter / 4)));
      return MUSHAF_60_HIZBS[hNum - 1] || MUSHAF_60_HIZBS[0];
    }
    let matched = MUSHAF_60_HIZBS[0];
    for (const item of MUSHAF_60_HIZBS) {
      if (item.page <= currentPage) {
        matched = item;
      } else {
        break;
      }
    }
    return matched;
  }, [currentPage, selectedAyah]);

  // Detect if a Hizb begins on the current page & find its vertical position (topPct) on the page
  const hizbStartOnPage = useMemo(() => {
    const found = MUSHAF_60_HIZBS.find((h) => h.page === currentPage);
    if (!found) return null;
    const startSeg = pageLineSegments.find(
      (s) => s.surahNumber === found.surah && s.ayahNumberInSurah === found.ayah
    );
    const topPct = startSeg ? Math.min(82, Math.max(10, startSeg.topPct + 1)) : 14;
    return {
      ...found,
      topPct
    };
  }, [currentPage, pageLineSegments]);

  // Exact Hizb & Quarter calculation (1..60 Hizb in English Numerals + Quarter fraction 1/4, 1/2, 3/4)
  const currentHizbQuarterDisplay = useMemo(() => {
    let activeQuarter = 0;

    if (selectedAyah && selectedAyah.hizbQuarter) {
      activeQuarter = selectedAyah.hizbQuarter;
    } else if (pageAyahsPageNum === currentPage && pageAyahs.length > 0) {
      // Check if a new Rub' / Hizb quarter starts on this page, or use the page's primary hizbQuarter
      const quartersOnPage = pageAyahs
        .map((a) => a.hizbQuarter)
        .filter((q): q is number => typeof q === 'number' && q > 0);
      if (quartersOnPage.length > 0) {
        activeQuarter = Math.max(...quartersOnPage);
      }
    }

    if (activeQuarter > 0) {
      const hizbNum = Math.max(1, Math.min(60, Math.ceil(activeQuarter / 4)));
      const englishHizbStr = toEnglishHizbNumber(hizbNum);
      const rem = (activeQuarter - 1) % 4;
      const quarterFraction =
        rem === 1 ? '1/4' : rem === 2 ? '1/2' : rem === 3 ? '3/4' : '';
      const hizbMeta = MUSHAF_60_HIZBS[hizbNum - 1] || currentHizbMeta;
      return {
        hizbNum,
        englishHizbStr,
        quarterFraction,
        fullLabel: quarterFraction
          ? `${quarterFraction} الحزب ${englishHizbStr}`
          : `الحزب ${englishHizbStr}`,
        hizbMeta
      };
    }

    // عند غياب آيات الصفحة (أثناء التحميل أو دون إنترنت):
    // ربع الصفحة من بيانات أرباع الأحزاب الدقيقة المحلية،
    // لا تقديراً نسبياً بموضع الصفحة داخل مدى الحزب
    // (الخطوة 23)
    const pageHizbInfo = getPageHizbInfo(currentPage);
    const quarterFraction = pageHizbInfo.quarterFraction ?? '';
    const englishHizbStr = toEnglishHizbNumber(pageHizbInfo.hizb);

    return {
      hizbNum: pageHizbInfo.hizb,
      englishHizbStr,
      quarterFraction,
      fullLabel: quarterFraction
        ? `${quarterFraction} الحزب ${englishHizbStr}`
        : `الحزب ${englishHizbStr}`,
      hizbMeta: MUSHAF_60_HIZBS[pageHizbInfo.hizb - 1] || currentHizbMeta
    };
  }, [currentPage, selectedAyah, pageAyahs, pageAyahsPageNum, currentHizbMeta]);



  useEffect(() => {
    if (isLibraryOpen && selectedAyah) {
      void loadLibraryData(selectedAyah, activeLibraryTab);
    }
  }, [isLibraryOpen, selectedAyah, activeLibraryTab, loadLibraryData]);



  // Copy Ayah with or without Tashkeel
  const handleCopyAyah = (ayah: PageAyah, withTashkeel = true) => {
    const rawText = withTashkeel ? ayah.text : stripArabicTashkeel(ayah.text);
    const formatted = `﴿${rawText}﴾\n[${ayah.surah.name}: ${toArabicDigits(ayah.numberInSurah)}]`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(formatted);
    }
    showToast(
      withTashkeel
        ? 'تم نسخ الآية بالتشكيل مع اسم السورة ورقم الآية'
        : 'تم نسخ الآية بدون تشكيل مع اسم السورة ورقم الآية'
    );
  };

  // تمييز الآية المختارة بلون محفوظ أو إزالته؛ يُرسم على مقاطعها في الصفحة
  const handleSetAyahHighlight = (color: AyahHighlightColor | null) => {
    if (!selectedAyah) return;
    const updated = setAyahHighlightColor(
      selectedAyah.surah.number,
      selectedAyah.numberInSurah,
      currentPage,
      color,
      selectedAyah.surah.name
    );
    setAyahHighlights(updated);
    showToast(color ? 'تم تمييز الآية باللون المختار وحفظه' : 'أُزيل تمييز الآية');
  };

  // نسخ نص الصفحة كاملة بالرسم العثماني مع أرقام الآيات (منقول من نافذة إجراءات الصفحة)
  const handleCopyFullPage = () => {
    if (pageAyahsPageNum !== currentPage || pageAyahs.length === 0) {
      showToast('بيانات الصفحة لم تكتمل بعد، حاول مجدداً');
      return;
    }
    const lines = pageAyahs.map(
      (a) => `﴿${a.text}﴾ [${a.surah.name}: ${toArabicDigits(a.numberInSurah)}]`
    );
    const copied = `صفحة ${toArabicDigits(currentPage)} من المصحف\n${lines.join('\n')}`;
    if (navigator.clipboard) void navigator.clipboard.writeText(copied);
    showToast('تم نسخ نص الصفحة كاملة بالرسم العثماني');
  };

  // Save/Set one of the 3 colored bookmarks (الأحمر، الأخضر، الأزرق)
  const handleSetColoredBookmark = (color: 'red' | 'green' | 'blue') => {
    const targetAyah = selectedAyah || (pageAyahs.length > 0 ? pageAyahs[0] : null);
    const updated: BookmarkRecord = {
      ...bookmarks[color],
      page: currentPage,
      ayahNumberInSurah: targetAyah ? targetAyah.numberInSurah : 1,
      surahNumber: targetAyah ? targetAyah.surah.number : currentSurahNumber,
      surahName: targetAyah ? targetAyah.surah.name : currentSurahName,
      dateStr: getArabicDate()
    };

    const nextPrimary = {
      ...bookmarks,
      [color]: updated
    };
    persistBookmarks(nextPrimary, customBookmarks);
    showToast(
      `تم حفظ ${updated.title} عند ${updated.surahName}: ${toArabicDigits(
        updated.ayahNumberInSurah
      )} - الصفحة ${toArabicDigits(currentPage)}`
    );
  };

  const handleClearColoredBookmark = (color: 'red' | 'green' | 'blue') => {
    const cleared: BookmarkRecord = {
      ...bookmarks[color],
      page: 0,
      ayahNumberInSurah: 0,
      surahNumber: 0,
      surahName: 'غير محدد',
      dateStr: '—'
    };
    persistBookmarks({ ...bookmarks, [color]: cleared }, customBookmarks);
    showToast(`تم تفريغ موضع ${bookmarks[color].title}`);
  };

  const handleCreateCustomBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    const targetAyah = selectedAyah || (pageAyahs.length > 0 ? pageAyahs[0] : null);
    const title = newBookmarkTitle.trim() || `فاصل قراءة (${customBookmarks.length + 1})`;
    const colorHex =
      newBookmarkColor === 'red'
        ? '#d92d20'
        : newBookmarkColor === 'blue'
        ? '#2563eb'
        : '#1b8a4e';
    const created: BookmarkRecord = {
      id: `custom-${Date.now()}`,
      colorType: newBookmarkColor,
      title,
      colorHex,
      bgClass: 'bg-[var(--theme-primary)]/20',
      borderClass: 'border-[var(--theme-primary)]',
      textClass: 'text-[var(--theme-primary-text)]',
      page: currentPage,
      ayahNumberInSurah: targetAyah ? targetAyah.numberInSurah : 1,
      surahNumber: targetAyah ? targetAyah.surah.number : currentSurahNumber,
      surahName: targetAyah ? targetAyah.surah.name : currentSurahName,
      dateStr: getArabicDate(),
      isCustom: true
    };
    const nextCustom = [created, ...customBookmarks];
    persistBookmarks(bookmarks, nextCustom);
    setNewBookmarkTitle('');
    showToast(`تم إنشاء الفاصل «${title}» في الصفحة ${toArabicDigits(currentPage)}`);
  };

  const handleJumpToBookmark = (bm: BookmarkRecord) => {
    if (!bm.page || bm.page < 1) {
      showToast('هذا الفاصل غير محفوظ في صفحة بعد، اضغط حفظ لتثبيته');
      return;
    }
    setIsBookmarksSheetOpen(false);
    setIsAyahSheetOpen(false);
    goToPage(bm.page, bm.ayahNumberInSurah, bm.surahNumber);
    showToast(
      `الانتقال إلى ${bm.title}: ${bm.surahName} (${toArabicDigits(
        bm.ayahNumberInSurah
      )}) - ص ${toArabicDigits(bm.page)}`
    );
  };

  // Open Share Dialog (نافذة المشاركة كما في الفيديو 00:09 - 00:14)
  const handleOpenShareDialog = () => {
    if (!selectedAyah) return;
    setShareFromAyahNum(selectedAyah.numberInSurah);
    setShareToAyahNum(selectedAyah.numberInSurah);
    setShareFormat('image');
    setIsShareDialogOpen(true);
  };

  // Execute Share from the Share Dialog
  const handleExecuteShare = async () => {
    if (!selectedAyah) return;
    const minNum = Math.min(shareFromAyahNum, shareToAyahNum);
    const maxNum = Math.max(shareFromAyahNum, shareToAyahNum);

    const rangeAyahs = pageAyahs.filter(
      (a) =>
        a.surah.number === selectedAyah.surah.number &&
        a.numberInSurah >= minNum &&
        a.numberInSurah <= maxNum
    );
    const listToShare = rangeAyahs.length > 0 ? rangeAyahs : [selectedAyah];

    if (shareFormat === 'audio') {
      // بطاقة مشاركة صوتية فورية: رابط يبثّ المقطع من مصدره على
      // حدود آيات كاملة، بعد التحقق من القارئ في كتالوج 245 وحارس
      // توفر السورة واستبعاد التلاوة المنبّه على نسبتها.
      const resolution = resolveAudioShareSegment({
        reciterId: selectedReciter.id,
        surahNumber: selectedAyah.surah.number,
        fromAyah: minNum,
        toAyah: maxNum,
      });
      if (!resolution.ok) {
        showToast(resolution.reason);
        return;
      }
      const segment = resolution.segment;
      const cardUrl = buildAudioShareUrl(window.location.origin, segment.params);
      const shareText = formatAudioShareText(segment, cardUrl);
      if (navigator.share) {
        try {
          await navigator.share({ title: 'بطاقة مشاركة صوتية — روح وريحان', text: shareText, url: cardUrl });
          setIsShareDialogOpen(false);
          return;
        } catch {
          // سقوط إلى النسخ أدناه
        }
      }
      if (navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(shareText);
        } catch {
          // ignore
        }
      }
      setIsShareDialogOpen(false);
      showToast('نُسخ رابط بطاقة المقطع الصوتي؛ تظهر معاينتها بشعار التطبيق ويعمل المقطع فور فتحها');
      return;
    }

    if (shareFormat === 'image') {
      setSharedImageAyahsList(
        listToShare.map((a) => ({
          numberInSurah: a.numberInSurah,
          text: a.text
        }))
      );
      setIsShareDialogOpen(false);
      setIsImageCardModalOpen(true);
      return;
    }

    const withTashkeel = shareFormat === 'text_tashkeel';
    const versesBody = listToShare
      .map((a) => {
        const t = withTashkeel ? a.text : stripArabicTashkeel(a.text);
        return `${t} (${toArabicDigits(a.numberInSurah)})`;
      })
      .join(' ');

    const rangeRef =
      minNum === maxNum
        ? `[سورة ${selectedAyah.surah.name}: ${toArabicDigits(minNum)}]`
        : `[سورة ${selectedAyah.surah.name}: ${toArabicDigits(minNum)} - ${toArabicDigits(maxNum)}]`;

    const attribution = shareIncludeAppAttribution ? '\n\nبواسطة تطبيق روح وريحان' : '';
    const fullShareText = `﴿ ${versesBody} ﴾\n${rangeRef}${attribution}`;

    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(fullShareText);
      } catch {
        // ignore
      }
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: `سورة ${selectedAyah.surah.name}`,
          text: fullShareText
        });
        setIsShareDialogOpen(false);
        return;
      } catch {
        // fallback to clipboard toast
      }
    }

    setIsShareDialogOpen(false);
    showToast(
      withTashkeel
        ? 'تم تجهيز ونسخ نص الآيات بالتشكيل للمشاركة'
        : 'تم تجهيز ونسخ نص الآيات بدون تشكيل للمشاركة'
    );
  };

  // خطاف تنقل المصحف وإيماءاته (الخطوة 24 المرحلة السابعة):
  // تحميل الصفحة والتنقل والإيماءات ومراجعها في الخطاف وحده،
  // وحالة الصفحة ونوافذها باقية هنا تمرر بنفس أسمائها
  const {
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
    isZoomGestureActive,
    stepMushafZoom,
    resetMushafZoom,
  } = useMushafNavigationGestures({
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
    isPureReading,
    onExitPureReading: () => exitPureReadingRef.current(),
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
    displayScale: mushafAppearance.displayScale,
  });

  // «صفحة فقط»: ملء شاشة على عنصر المصحف وحده مع إخفاء كل
  // ما حول الصفحة، والخروج بضغطة هامش أو رجوع أو Escape
  // يعيد الأشرطة. في غلاف أندرويد يعالجها WebChromeClient
  // غامراً والرجوع يخرج من ملء الشاشة أولاً فيزامن الخروج
  // هنا، وإن تعذر ملء الشاشة الحقيقي بقي الوضع داخل التطبيق
  // مع إعلان صادق وحارس تاريخ يجعل الرجوع يخرج منه وحده.
  const mushafRootRef = useRef<HTMLDivElement | null>(null);
  const [isMushafFullscreen, setIsMushafFullscreen] = useState<boolean>(false);
  const [pureAnnouncement, setPureAnnouncement] = useState<string>('');
  const [showPureHint, setShowPureHint] = useState<boolean>(false);
  const pureHintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wasFullscreenRef = useRef(false);
  const prePureFocusRef = useRef<HTMLElement | null>(null);

  const exitPureReading = useCallback(() => {
    if (!isPureReadingRef.current) return;
    setIsPureReading(false);
    setShowPureHint(false);
    setPureAnnouncement('خرجت من صفحة فقط، عادت الأشرطة');
    toggleControls(true);
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
    prePureFocusRef.current?.focus?.();
  }, [toggleControls]);
  exitPureReadingRef.current = exitPureReading;

  const enterPureReading = useCallback(async () => {
    if (isPureReadingRef.current) return;
    prePureFocusRef.current = document.activeElement as HTMLElement | null;
    setIsPureReading(true);
    setPureAnnouncement('صفحة فقط: اضغط هامش الصفحة أو زر الرجوع لعودة الأشرطة');
    // تلميح بصري أول مرة فقط، يختفي وحده ولا يتكرر
    try {
      if (!localStorage.getItem('rwr_pure_hint_seen_v1')) {
        localStorage.setItem('rwr_pure_hint_seen_v1', '1');
        setShowPureHint(true);
        if (pureHintTimerRef.current) clearTimeout(pureHintTimerRef.current);
        pureHintTimerRef.current = setTimeout(() => setShowPureHint(false), 3500);
      }
    } catch { /* التلميح تحسين لا يعطل الوضع */ }
    try {
      if (!mushafRootRef.current?.requestFullscreen) {
        throw new Error('fullscreen-unsupported');
      }
      await mushafRootRef.current.requestFullscreen();
    } catch {
      // بديل آمن بلا ادعاء ملء كاذب: صفحة فقط داخل التطبيق،
      // ومكدس الرجوع الموحد يجعل الرجوع يخرج من الوضع وحده.
      setPureAnnouncement('ملء الشاشة غير متاح هنا، صفحة فقط داخل التطبيق. اضغط الهامش أو الرجوع لعودة الأشرطة');
    }
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsMushafFullscreen(active);
      if (active) {
        setIsPureReading(true);
      } else if (wasFullscreenRef.current && isPureReadingRef.current) {
        // خروج نظامي (رجوع/Escape/إيماءة نظام): يعيد الأشرطة
        setIsPureReading(false);
        setPureAnnouncement('خرجت من صفحة فقط، عادت الأشرطة');
        toggleControls(true);
        prePureFocusRef.current?.focus?.();
      }
      wasFullscreenRef.current = active;
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [toggleControls]);

  // لوحة مفاتيح داخل المصحف فقط: +/− تكبير وتصغير، 0 إعادة،
  // F صفحة فقط دخولاً وخروجاً، وEsc يخرج منها. لا تعمل في
  // حقول الإدخال، ولا تغيّر أي إعداد محفوظ.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === '+' || e.key === '=') stepMushafZoom(1);
      else if (e.key === '-') stepMushafZoom(-1);
      else if (e.key === '0') resetMushafZoom();
      else if (e.key === 'f' || e.key === 'F') {
        if (isPureReadingRef.current) exitPureReading();
        else void enterPureReading();
      } else if (e.key === 'Escape' && isPureReadingRef.current) exitPureReading();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enterPureReading, exitPureReading, resetMushafZoom, stepMushafZoom]);

  useEffect(() => {
    if (mushafPrefs.showZoomButtons) {
      setIsZoomCapsuleVisible(true);
      return;
    }
    if (isZoomGestureActive || mushafZoom.scale > 1) {
      setIsZoomCapsuleVisible(true);
      if (zoomCapsuleTimerRef.current) clearTimeout(zoomCapsuleTimerRef.current);
      if (!isZoomGestureActive) {
        zoomCapsuleTimerRef.current = setTimeout(() => setIsZoomCapsuleVisible(false), 3000);
      }
    } else {
      setIsZoomCapsuleVisible(false);
    }
    return () => {
      if (zoomCapsuleTimerRef.current) clearTimeout(zoomCapsuleTimerRef.current);
    };
  }, [isZoomGestureActive, mushafZoom.scale, mushafPrefs.showZoomButtons]);

  // مكدس الرجوع الموحد داخل المصحف: كل ضغطة خطوة سابقة
  // واحدة بالأولوية الثابتة، فلا يخرج الرجوع من التطبيق
  // ما دام شيء مفتوحاً أو مظللاً أو مكبراً.
  useBackHandler(isSleepMenuOpen, BACK_PRIORITY.dropdown, () => {
    setIsSleepMenuOpen(false);
    return true;
  });
  useBackHandler(
    isZoomCapsuleVisible && mushafZoom.scale > 1,
    BACK_PRIORITY.dropdown,
    () => {
      resetMushafZoom();
      return true;
    }
  );
  useBackHandler(isConfirmingProgressReset, BACK_PRIORITY.confirm, () => {
    setIsConfirmingProgressReset(false);
    return true;
  });
  useBackHandler(
    isAyahSheetOpen && sheetExpanded,
    BACK_PRIORITY.collapseOutsideDialog,
    () => {
      setSheetExpanded(false);
      return true;
    }
  );
  useBackHandler(isTafsirSheetExpanded, BACK_PRIORITY.collapse, () => {
    setIsTafsirSheetExpanded(false);
    return true;
  });
  // تظليل الآية يزال بالرجوع بعد إغلاق انسدالها، فلا يبقى
  // عالقاً بلا طريق عودة كما وجده المالك على هاتفه.
  useBackHandler(
    selectedAyah !== null && !isAyahSheetOpen,
    BACK_PRIORITY.highlight,
    () => {
      setSelectedAyah(null);
      return true;
    }
  );
  useBackHandler(isTarteelMode, BACK_PRIORITY.collapse, () => {
    setIsTarteelMode(false);
    return true;
  });
  useBackHandler(isPureReading, BACK_PRIORITY.pureReading, () => {
    exitPureReading();
    return true;
  });

  // Bottom Sheet Drag Handlers (سحب اللوحة لأعلى لتوسيعها أو لأسفل لإغلاقها بسلاسة)
  const handleSheetDragStart = (clientY: number) => {
    sheetDragStartYRef.current = clientY;
    sheetStartExpandedRef.current = sheetExpanded;
  };

  const handleSheetDragMove = (clientY: number) => {
    if (sheetDragStartYRef.current === null) return;
    const deltaY = clientY - sheetDragStartYRef.current;
    setSheetDragOffsetY(deltaY);
  };

  const handleSheetDragEnd = () => {
    if (sheetDragStartYRef.current === null) return;
    const deltaY = sheetDragOffsetY;
    sheetDragStartYRef.current = null;
    setSheetDragOffsetY(0);

    if (deltaY < -50) {
      setSheetExpanded(true);
    } else if (deltaY > 60) {
      if (sheetStartExpandedRef.current) {
        if (deltaY > 165) {
          setIsAyahSheetOpen(false);
          setSheetExpanded(false);
        } else {
          setSheetExpanded(false);
        }
      } else {
        setIsAyahSheetOpen(false);
        setSheetExpanded(false);
      }
    }
  };


  // Check which colored ribbons are pinned to this page
  const hasRedRibbon = bookmarks.red.page === currentPage;
  const hasGreenRibbon = bookmarks.green.page === currentPage;
  const hasBlueRibbon = bookmarks.blue.page === currentPage;

  // Active selected verseKey (highlight stays visible when an Ayah is selected or playing)
  const selectedVerseKey = selectedAyah
    ? `${selectedAyah.surah.number}:${selectedAyah.numberInSurah}`
    : '';
  const isHighlightVisible = Boolean(
    selectedAyah && (isAyahSheetOpen || isPlayingAyahAudio || selectedVerseKey)
  );

  const isSelectedAyahFavorited = selectedAyah
    ? Boolean(favoriteAyahs[getAyahKey(selectedAyah)])
    : false;
  const selectedAyahSavedNote = selectedAyah ? ayahNotes[getAyahKey(selectedAyah)] : undefined;

  // مظهر الصفحة المطبق فعلاً نهاراً وليلاً (الخطوة 23)
  const resolvedAppearance = resolveMushafAppearance(mushafAppearance, colorTheme, isDark);
  const inkPreset = getMushafImageInkPreset(mushafAppearance, colorTheme);
  const pagePaperColor = resolvedAppearance.paperHex;
  const pageInkColor = resolvedAppearance.inkHex;
  const frameColorValue = resolvedAppearance.frameHex;
  const frameBandValue = resolvedAppearance.frameBandHex;
  const showTajweedTextLayer =
    mushafPrefs.tajweedEnabled &&
    !isTarteelMode &&
    pageAyahsPageNum === currentPage &&
    pageAyahs.length > 0;

  // Ayahs of the active Surah on the current page (for Share & Play Until selectors)
  const currentSurahAyahsOnPage = selectedAyah
    ? pageAyahs.filter((a) => a.surah.number === selectedAyah.surah.number)
    : pageAyahs;

  return (
    <div
      ref={mushafRootRef}
      dir="rtl"
      data-preserve-dir="true"
      data-mushaf-root="true"
      data-pure-reading={isPureReading ? 'true' : 'false'}
      data-mushaf-appearance-mode={mushafAppearance.appearanceMode}
      data-color-theme={colorTheme}
      style={{ backgroundColor: pagePaperColor, color: pageInkColor }}
      className="fixed inset-0 z-30 flex flex-col justify-between overflow-hidden select-none transition-colors duration-200"
    >
      <MushafPageFrame
        toastMessage={toastMessage}
        currentPage={currentPage}
        isPlayingAyahAudio={isPlayingAyahAudio}
        goToPage={goToPage}
        handleResumeAudio={handleResumeAudio}
        handleToggleListening={handleToggleListening}
        colorTheme={colorTheme}
        mushafZoomScale={mushafZoom.scale}
        stepMushafZoom={stepMushafZoom}
        resetMushafZoom={resetMushafZoom}
        onEnterPureReading={() => void enterPureReading()}
        isZoomCapsuleVisible={isZoomCapsuleVisible}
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
        isControlsVisible={effectiveControlsVisible}
        isPureReading={isPureReading}
        toggleControls={toggleControls}
        setIsSurahModalOpen={setIsSurahModalOpen}
        setIsBookmarksSheetOpen={setIsBookmarksSheetOpen}
        setIsJumpModalOpen={setIsJumpModalOpen}
        setIsJuzModalOpen={setIsJuzModalOpen}
        currentJuz={currentJuz}
        currentHizbMeta={currentHizbMeta}
        setJuzModalTab={setJuzModalTab}
        onBackToSurahList={onBackToSurahList}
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
        pageInkColor={pageInkColor}
        frameColorValue={frameColorValue}
        frameBandValue={frameBandValue}
        mushafPrefs={mushafPrefs}
        sideProgressPercent={sideProgressPercent}
        surahAudioProgress={surahAudioProgress}
        setIsConfirmingProgressReset={setIsConfirmingProgressReset}
        setIsSideProgressDetailsOpen={setIsSideProgressDetailsOpen}
        isSideProgressDetailsOpen={isSideProgressDetailsOpen}
        isConfirmingProgressReset={isConfirmingProgressReset}
        currentJuzVerbal={currentJuzVerbal}
        openSurahScholarlyModal={openSurahScholarlyModal}
        hasRedRibbon={hasRedRibbon}
        hasGreenRibbon={hasGreenRibbon}
        hasBlueRibbon={hasBlueRibbon}
        pageBoxRef={pageBoxRef}
        isTarteelMode={isTarteelMode}
        setIsTarteelMode={setIsTarteelMode}
        lastSwipeTimeRef={lastSwipeTimeRef}
        lastTouchTapTimeRef={lastTouchTapTimeRef}
        handlePageTapAtClientCoords={handlePageTapAtClientCoords}
        mushafAppearance={mushafAppearance}
        pageAyahs={pageAyahs}
        pageAyahsPageNum={pageAyahsPageNum}
        showTajweedTextLayer={showTajweedTextLayer}
        pageImageLoaded={pageImageLoaded}
        pageImageError={pageImageError}
        grouped15Lines={grouped15Lines}
        isUthmaniFontReady={isUthmaniFontReady}
        mushafLoadError={mushafLoadError}
        setMushafLoadError={setMushafLoadError}
        setMushafRetryTick={setMushafRetryTick}
        pageImgRef={pageImgRef}
        primaryImageUrl={primaryImageUrl}
        fallbackImageUrl={fallbackImageUrl}
        setPageImageLoaded={setPageImageLoaded}
        setPageImageError={setPageImageError}
        inkPreset={inkPreset}
        pageLineSegments={pageLineSegments}
        isHighlightVisible={isHighlightVisible}
        selectedVerseKey={selectedVerseKey}
        ayahHighlights={ayahHighlights}
        setIsAyahSheetOpen={setIsAyahSheetOpen}
        setSelectedAyah={setSelectedAyah}
        selectedAyah={selectedAyah}
        hizbStartOnPage={hizbStartOnPage}
        currentHizbQuarterDisplay={currentHizbQuarterDisplay}
        showToast={showToast}
        mushafZoom={mushafZoom}
        isZoomGestureActive={isZoomGestureActive}
      />

      <div aria-live="polite" className="sr-only">{pureAnnouncement}</div>
      {isPureReading && showPureHint && (
        <div
          data-testid="pure-reading-hint"
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-4"
          style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 24px)' }}
        >
          <span
            className="rounded-full border-2 px-4 py-2 text-[13px] font-bold shadow-2xl"
            style={{
              backgroundColor: VIEWPORT_CONTROL_PALETTES[colorTheme][isDark ? 'dark' : 'light'].buttonBg,
              borderColor: VIEWPORT_CONTROL_PALETTES[colorTheme][isDark ? 'dark' : 'light'].buttonBorder,
              color: VIEWPORT_CONTROL_PALETTES[colorTheme][isDark ? 'dark' : 'light'].buttonText,
            }}
          >
            اضغط هامش الصفحة أو زر الرجوع لعودة الأشرطة
          </span>
        </div>
      )}


      <AyahBottomSheet
        isAyahSheetOpen={isAyahSheetOpen}
        ayahMenuAnchor={ayahMenuAnchor}
        selectedAyah={selectedAyah}
        sheetDragOffsetY={sheetDragOffsetY}
        isDark={isDark}
        sheetExpanded={sheetExpanded}
        handleSheetDragStart={handleSheetDragStart}
        handleSheetDragMove={handleSheetDragMove}
        handleSheetDragEnd={handleSheetDragEnd}
        sheetDragStartYRef={sheetDragStartYRef}
        setSheetExpanded={setSheetExpanded}
        handleStepAyah={handleStepAyah}
        handleToggleFavoriteAyah={handleToggleFavoriteAyah}
        isSelectedAyahFavorited={isSelectedAyahFavorited}
        handleOpenShareDialog={handleOpenShareDialog}
        handleSetColoredBookmark={handleSetColoredBookmark}
        bookmarks={bookmarks}
        currentPage={currentPage}
        handleJumpToBookmark={handleJumpToBookmark}
        setIsBookmarksSheetOpen={setIsBookmarksSheetOpen}
        handlePlayAyahAudio={handlePlayAyahAudio}
        isPlayingAyahAudio={isPlayingAyahAudio}
        playingAyahNumber={playingAyahNumber}
        selectedReciter={selectedReciter}
        setIsAudioRecitersOpen={setIsAudioRecitersOpen}
        currentSurahAyahsOnPage={currentSurahAyahsOnPage}
        setPlayUntilEndAyahNum={setPlayUntilEndAyahNum}
        setIsPlayUntilOpen={setIsPlayUntilOpen}
        openWordLexicon={openWordLexicon}
        setActiveLibraryTab={setActiveLibraryTab}
        mushafPrefs={mushafPrefs}
        setIsLibraryOpen={setIsLibraryOpen}
        setNoteDraftText={setNoteDraftText}
        selectedAyahSavedNote={selectedAyahSavedNote}
        setIsNotesOpen={setIsNotesOpen}
        ayahNotes={ayahNotes}
        handleCopyAyah={handleCopyAyah}
        handleCopyFullPage={handleCopyFullPage}
        ayahHighlights={ayahHighlights}
        handleSetAyahHighlight={handleSetAyahHighlight}
        setIsFavoritesModalOpen={setIsFavoritesModalOpen}
        currentSurahName={currentSurahName}
        sideProgressPercent={sideProgressPercent}
        setIsConfirmingProgressReset={setIsConfirmingProgressReset}
        setIsSideProgressDetailsOpen={setIsSideProgressDetailsOpen}
        onCloseSheet={() => setIsAyahSheetOpen(false)}
      />

      {/* نافذة مشاركة الآية وورقة الفواصل الملونة: إصلاح
          2026-12-17 — كان تعليق JSX غير مغلق يبتلعهما معاً
          فلا تفتح ورقة الفواصل أبداً رغم عمل حالتها. */}
      <MushafShareDialog
        isShareDialogOpen={isShareDialogOpen}
        selectedAyah={selectedAyah}
        setIsShareDialogOpen={setIsShareDialogOpen}
        shareFromAyahNum={shareFromAyahNum}
        setShareFromAyahNum={setShareFromAyahNum}
        shareToAyahNum={shareToAyahNum}
        setShareToAyahNum={setShareToAyahNum}
        currentSurahAyahsOnPage={currentSurahAyahsOnPage}
        shareFormat={shareFormat}
        setShareFormat={setShareFormat}
        selectedReciter={selectedReciter}
        shareIncludeAppAttribution={shareIncludeAppAttribution}
        setShareIncludeAppAttribution={setShareIncludeAppAttribution}
        handleExecuteShare={handleExecuteShare}
      />

      <MushafBookmarksSheet
        isBookmarksSheetOpen={isBookmarksSheetOpen}
        setIsBookmarksSheetOpen={setIsBookmarksSheetOpen}
        bookmarks={bookmarks}
        customBookmarks={customBookmarks}
        editingBookmarkId={editingBookmarkId}
        setEditingBookmarkId={setEditingBookmarkId}
        editingBookmarkTitle={editingBookmarkTitle}
        setEditingBookmarkTitle={setEditingBookmarkTitle}
        persistBookmarks={persistBookmarks}
        showToast={showToast}
        handleClearColoredBookmark={handleClearColoredBookmark}
        handleSetColoredBookmark={handleSetColoredBookmark}
        selectedAyah={selectedAyah}
        currentSurahName={currentSurahName}
        handleJumpToBookmark={handleJumpToBookmark}
        handleCreateCustomBookmark={handleCreateCustomBookmark}
        newBookmarkTitle={newBookmarkTitle}
        setNewBookmarkTitle={setNewBookmarkTitle}
        newBookmarkColor={newBookmarkColor}
        setNewBookmarkColor={setNewBookmarkColor}
      />

      {/* =====================================================================
          PLAY UNTIL MODAL (تشغيل إلى آية محددة)
         ===================================================================== */}
      {isPlayUntilOpen && selectedAyah && (
        <div
          onClick={() => setIsPlayUntilOpen(false)}
          className="fixed inset-0 z-[60] bg-black/45 flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
        data-dialog-variant="modal"
            aria-label="تشغيل إلى آية محددة"
            className="w-full max-w-[360px] bg-[var(--theme-surface)] text-[var(--theme-text)] rounded-[24px] p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[var(--theme-border)] pb-2.5">
              <h3 className="text-[17px] font-bold text-[var(--theme-text)]">تشغيل إلى آية محددة</h3>
              <button
                type="button"
                onClick={() => setIsPlayUntilOpen(false)}
                aria-label="إغلاق تشغيل إلى آية"
                className="text-[var(--theme-text-muted)] hover:text-[var(--theme-text)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between bg-[var(--theme-surface)] p-3 rounded-xl">
                <span className="text-[var(--theme-text-muted)]">من الآية:</span>
                <span className="font-bold text-[var(--theme-text)]">
                  {selectedAyah.surah.name}: {toArabicDigits(selectedAyah.numberInSurah)}
                </span>
              </div>

              <div className="flex items-center justify-between bg-[var(--theme-surface)] p-3 rounded-xl">
                <span className="text-[var(--theme-text-muted)]">إلى الآية:</span>
                <select
                  value={playUntilEndAyahNum}
                  onChange={(e) => setPlayUntilEndAyahNum(Number(e.target.value))}
                  className="font-bold text-[var(--theme-primary-text)] bg-transparent focus:outline-none cursor-pointer"
                >
                  {currentSurahAyahsOnPage
                    .filter((a) => a.numberInSurah >= selectedAyah.numberInSurah)
                    .map((a) => (
                      <option key={a.number} value={a.numberInSurah}>
                        {a.surah.name}: {toArabicDigits(a.numberInSurah)}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex items-center justify-between bg-[var(--theme-surface)] p-3 rounded-xl">
                <span className="text-[var(--theme-text-muted)] flex items-center gap-1.5">
                  <Repeat className="w-4 h-4 text-[var(--theme-primary-text)]" />
                  <span>تكرار النطاق:</span>
                </span>
                <select
                  value={playRangeRepeatCount}
                  onChange={(e) => setPlayRangeRepeatCount(Number(e.target.value))}
                  className="font-bold text-[var(--theme-text)] bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value={1}>مرة واحدة</option>
                  <option value={2}>مرتان</option>
                  <option value={3}>٣ مرات</option>
                  <option value={5}>٥ مرات</option>
                </select>
              </div>

              <div className="flex items-center justify-between bg-[var(--theme-surface)] p-3 rounded-xl">
                <span className="text-[var(--theme-text-muted)]">القارئ:</span>
                <button
                  type="button"
                  onClick={() => setIsAudioRecitersOpen(true)}
                  className="font-bold text-[var(--theme-primary-text)] text-xs cursor-pointer"
                >
                  {selectedReciter.name} ▾
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleStartPlayUntil}
              className="w-full py-3 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-on-primary)] font-bold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>بدء التلاوة</span>
            </button>
          </div>
        </div>
      )}

      {isLibraryOpen && (<Suspense fallback={null}><MushafLibraryModal
        isLibraryOpen={isLibraryOpen}
        setIsLibraryOpen={setIsLibraryOpen}
        selectedAyah={selectedAyah}
        isDark={isDark}
        activeLibraryTab={activeLibraryTab}
        setActiveLibraryTab={setActiveLibraryTab}
        currentPage={currentPage}
        currentJuz={currentJuz}
        readerFontSize={readerFontSize}
        setReaderFontSize={setReaderFontSize}
        libraryMode={libraryMode}
        setLibraryMode={setLibraryMode}
        isLoadingPageTafsir={isLoadingPageTafsir}
        pageTafsirError={pageTafsirError}
        setPageTafsirRetryNonce={setPageTafsirRetryNonce}
        pageTafsirItems={pageTafsirItems}
        copiedPageAyahKey={copiedPageAyahKey}
        setCopiedPageAyahKey={setCopiedPageAyahKey}
        showToast={showToast}
        isLoadingLibrary={isLoadingLibrary}
        libraryTafsirResult={libraryTafsirResult}
        libraryIrabData={libraryIrabData}
        libraryContent={libraryContent}
        handleStepAyah={handleStepAyah}
        isSheetExpanded={isTafsirSheetExpanded}
        setIsSheetExpanded={setIsTafsirSheetExpanded}
      /></Suspense>)}

      <MushafNotesModal
        isNotesOpen={isNotesOpen}
        setIsNotesOpen={setIsNotesOpen}
        selectedAyah={selectedAyah}
        currentPage={currentPage}
        noteDraftText={noteDraftText}
        setNoteDraftText={setNoteDraftText}
        selectedAyahSavedNote={selectedAyahSavedNote}
        handleDeleteAyahNote={handleDeleteAyahNote}
        handleSaveAyahNote={handleSaveAyahNote}
        getAyahKey={getAyahKey}
        ayahNotes={ayahNotes}
        setIsAyahSheetOpen={setIsAyahSheetOpen}
        goToPage={goToPage}
      />

      <MushafFavoritesModal
        isFavoritesModalOpen={isFavoritesModalOpen}
        setIsFavoritesModalOpen={setIsFavoritesModalOpen}
        favoriteAyahs={favoriteAyahs}
        setFavoriteAyahs={setFavoriteAyahs}
        setIsAyahSheetOpen={setIsAyahSheetOpen}
        goToPage={goToPage}
      />

      {/* Audio & MP3 Quran Reciters Bottom Sheet */}
      {isAudioRecitersOpen && (<Suspense fallback={null}><AudioRecitersBottomSheet
        isOpen={isAudioRecitersOpen}
        onClose={() => setIsAudioRecitersOpen(false)}
        currentSurahNumber={currentSurahNumber}
        currentSurahName={currentSurahName}
        currentAyahNumber={selectedAyah?.numberInSurah}
        selectedReciter={selectedReciter}
        onSelectReciter={handleSelectReciterFromSheet}
        isPlaying={isPlayingAyahAudio}
        onTogglePlay={handleToggleListening}
        onOpenQiraatModal={() => setIsQiraatModalOpen(true)}
        activeRiwayahName={selectedRiwayah.name}
      /></Suspense>)}

      {/* Hierarchical Qira'at Tree Modal */}
      {isQiraatModalOpen && (<Suspense fallback={null}><QiraatTreeModal
        isOpen={isQiraatModalOpen}
        onClose={() => setIsQiraatModalOpen(false)}
        selectedRiwayahId={selectedRiwayah.id}
        onSelectRiwayah={(r) => {
          setSelectedRiwayah(r);
          const matching = RECITERS_LIST.find((rec) => rec.riwayahId === r.id);
          if (matching) {
            selectReciter(matching);
          }
          showToast(`تم تفعيل: ${r.name}`);
        }}
      /></Suspense>)}

      {/* Ayah Image Card Modal (مشاركة صورة الآية بالرسم العثماني الأصلي) */}
      {selectedAyah && isImageCardModalOpen && (
        <Suspense fallback={null}><AyahImageCardModal
          isOpen={isImageCardModalOpen}
          onClose={() => setIsImageCardModalOpen(false)}
          ayahText={selectedAyah.text}
          surahName={selectedAyah.surah.name}
          ayahNumber={
            sharedImageAyahsList.length > 0
              ? sharedImageAyahsList[0].numberInSurah
              : selectedAyah.numberInSurah
          }
          endAyahNumber={
            sharedImageAyahsList.length > 0
              ? sharedImageAyahsList[sharedImageAyahsList.length - 1].numberInSurah
              : selectedAyah.numberInSurah
          }
          ayahsList={sharedImageAyahsList}
          pageNumber={currentPage}
          includeAppAttribution={shareIncludeAppAttribution}
        /></Suspense>
      )}

      <SurahIndexModal
        isSurahModalOpen={isSurahModalOpen}
        setIsSurahModalOpen={setIsSurahModalOpen}
        isDark={isDark}
        surahSearchText={surahSearchText}
        setSurahSearchText={setSurahSearchText}
        surahIndexDirectPage={surahIndexDirectPage}
        filteredSurahsForIndex={filteredSurahsForIndex}
        currentSurahNumber={currentSurahNumber}
        goToPage={goToPage}
      />

      <JuzHizbIndexModal
        isJuzModalOpen={isJuzModalOpen}
        setIsJuzModalOpen={setIsJuzModalOpen}
        isDark={isDark}
        juzModalTab={juzModalTab}
        setJuzModalTab={setJuzModalTab}
        currentJuz={currentJuz}
        currentHizbMeta={currentHizbMeta}
        goToPage={goToPage}
        showToast={showToast}
      />

      <JumpToPageModal
        isJumpModalOpen={isJumpModalOpen}
        setIsJumpModalOpen={setIsJumpModalOpen}
        currentPage={currentPage}
        currentPageRef={currentPageRef}
        jumpInputValue={jumpInputValue}
        setJumpInputValue={setJumpInputValue}
        jumpDraftPage={jumpDraftPage}
        setJumpDraftPage={setJumpDraftPage}
        jumpDraftPageRef={jumpDraftPageRef}
        jumpSliderActiveRef={jumpSliderActiveRef}
        handleJumpSubmit={handleJumpSubmit}
        commitJumpDraftPage={commitJumpDraftPage}
        navigateFromJumpModal={navigateFromJumpModal}
        goToPage={goToPage}
        pagePaperColor={pagePaperColor}
        pageInkColor={pageInkColor}
        frameColorValue={frameColorValue}
        frameBandValue={frameBandValue}
      />

      {/* معجم كلمة من الآية: معنى موثق بمصدره أو إعلان صريح بغيابه */}
      {wordLexicon && (
        <div
          data-no-page-tap="true"
          role="dialog"
          aria-modal="true"
        data-dialog-variant="modal"
          aria-label={`معجم كلمة ${wordLexicon.word}`}
          className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/50"
          onClick={() => setWordLexicon(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg mx-3 mb-3 sm:mb-0 rounded-3xl border shadow-2xl px-5 py-4 max-h-[82dvh] overflow-y-auto ${
              isDark
                ? 'bg-[var(--theme-hero-bg)] border-[var(--theme-accent)]/20 text-[var(--theme-hero-text)]'
                : 'bg-[var(--theme-surface)] border-[var(--theme-border)] text-[var(--theme-text)]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mushaf-uthmani text-[30px] leading-[1.8]">
                  {wordLexicon.word}
                </div>
                <div
                  className={`text-[13.5px] ${
                    isDark ? 'text-[var(--theme-text-muted)]' : 'text-[var(--theme-text-muted)]'
                  }`}
                >
                  {wordLexicon.surahName}: {toArabicDigits(wordLexicon.ayahNumber)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWordLexicon(null)}
                aria-label="إغلاق معجم الكلمة"
                className={`p-2 rounded-full cursor-pointer ${
                  isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {wordLexicon.entry ? (
              <div className="mt-3 space-y-2.5 text-[16px] leading-relaxed">
                <p>{wordLexicon.entry.meaning}</p>
                {wordLexicon.entry.explanation && (
                  <p className={isDark ? 'text-[var(--theme-text-muted)]' : 'text-[var(--theme-text)]'}>
                    {wordLexicon.entry.explanation}
                  </p>
                )}
                <p
                  className={`text-[13.5px] ${
                    isDark ? 'text-[var(--theme-text-muted)]' : 'text-[var(--theme-text-muted)]'
                  }`}
                >
                  الجذر: {wordLexicon.entry.root} · {wordLexicon.entry.partOfSpeech}
                </p>
                <p
                  className={`text-[13.5px] border-t pt-2.5 ${
                    isDark ? 'border-white/10 text-[var(--theme-text-muted)]' : 'border-[var(--theme-border)] text-[var(--theme-text-muted)]'
                  }`}
                >
                  المصدر: {wordLexicon.entry.source}
                </p>
              </div>
            ) : (
              <p className="mt-3 text-[16px] leading-relaxed" role="status">
                {NO_DOCUMENTED_WORD_MEANING_MESSAGE}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Surah Virtues (ف) and Reasons for Revelation (س) Modal */}
      {scholarlyModalState.isOpen && (<Suspense fallback={null}><SurahScholarlyModal
        isOpen={scholarlyModalState.isOpen}
        surahNumber={scholarlyModalState.surahNumber}
        initialTab={scholarlyModalState.initialTab}
        isDark={isDark}
        onClose={() =>
          setScholarlyModalState((prev) => ({ ...prev, isOpen: false }))
        }
      /></Suspense>)}
    </div>
  );
};
