import React, { useState, useRef, useEffect } from 'react';
import {
  Repeat,
  Play,
  Pause,
  RotateCcw,
  Eye,
  EyeOff,
  SlidersHorizontal,
  ChevronRight,
  ChevronLeft,
  Maximize2,
  Minimize2,
  CheckCircle2,
  BookOpen,
  Award,
  FileText,
  Image as ImageIcon,
  ListChecks,
  Plus,
  Trash2,
  Target,
  ArrowRight,
  Volume2
} from 'lucide-react';
import { RuhCardEmblem } from './RuhCardEmblem';
import { Reciter } from '../types/quran';
import { RECITERS } from '../data/reciters';
import { PAGES_META } from '../data/pages-meta';
import { SURAHS_LIST } from '../data/surahs-list';
import { toArabicDigits } from '../utils/arabicNumbers';
import { PageAyah, getAyahsForPage } from '../utils/pageAyahs';
import { MUSHAF_PAGE_IMAGES_HOLD } from '../utils/distributionRights';
import {
  getMushafSettings,
  getMushafImageInkPreset,
  resolveMushafAppearance,
  shouldShowMushafOrnamentOutline
} from '../utils/mushafSettings';
import { getSavedColorTheme, getSavedNightMode } from '../utils/themeSystem';
import { MushafOrnamentOutlineImage } from '../views/mushafOrnaments';
import {
  getRecitedPages,
  markPageAsRecited,
  unmarkPageAsRecited,
  getSurahAudioProgress
} from '../utils/surahProgress';

export const MEMORIZATION_PLAN_STORAGE_KEY = 'rwr_memorization_plan_v1';
const SELECTED_SURAHS_STORAGE_KEY = 'rwr_memorization_selected_surahs_v1';
const DAILY_PROGRESS_STORAGE_KEY = 'rwr_memorization_daily_progress_v1';

export interface SavedMemorizationPlan {
  surahNumber: number;
  pageNumber: number;
  startAyah: number;
  endAyah: number;
  dailyGoalType: 'half_page' | 'one_page' | 'two_pages' | 'five_ayahs' | 'ten_ayahs';
  repeatLimit: number;
  pauseDuration: number;
  reciterId: string;
  displayStyle: 'interactive' | 'image';
}

interface SelectedSurahPlanItem {
  surahNumber: number;
  startAyah: number;
  endAyah: number;
}

interface DailyMemorizationProgress {
  dateKey: string;
  completedUnits: number;
}

const DEFAULT_MEMORIZATION_PLAN: SavedMemorizationPlan = {
  surahNumber: 1,
  pageNumber: 1,
  startAyah: 1,
  endAyah: 7,
  dailyGoalType: 'one_page',
  repeatLimit: 3,
  pauseDuration: 3,
  reciterId: RECITERS[0].id,
  displayStyle: 'interactive'
};

export function loadMemorizationPlan(fallbackPage: number = 1): SavedMemorizationPlan {
  try {
    const raw = localStorage.getItem(MEMORIZATION_PLAN_STORAGE_KEY);
    if (!raw) {
      const meta = PAGES_META[fallbackPage - 1] || PAGES_META[0];
      return {
        ...DEFAULT_MEMORIZATION_PLAN,
        pageNumber: fallbackPage,
        surahNumber: meta.surahNumber,
        startAyah: meta.firstAyah || 1,
        endAyah: meta.lastAyah || 7
      };
    }
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_MEMORIZATION_PLAN, ...parsed };
  } catch {
    return DEFAULT_MEMORIZATION_PLAN;
  }
}

export function saveMemorizationPlan(plan: SavedMemorizationPlan): void {
  try {
    localStorage.setItem(MEMORIZATION_PLAN_STORAGE_KEY, JSON.stringify(plan));
  } catch (err) {
    console.warn('Failed to save memorization plan:', err);
  }
}

function getTodayDateKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function loadSelectedSurahsList(initialSurahNumber: number): SelectedSurahPlanItem[] {
  const defaultNumbers = Array.from(new Set([initialSurahNumber || 1, 1, 67, 18, 36, 112]));
  const buildDefaultList = () =>
    defaultNumbers.map((num) => {
      const meta = SURAHS_LIST.find((s) => s.number === num) || SURAHS_LIST[0];
      const firstPageMeta = PAGES_META[meta.startPage - 1];
      const defaultEnd =
        firstPageMeta && firstPageMeta.surahNumber === meta.number && firstPageMeta.lastAyah
          ? Math.min(meta.numberOfAyahs, firstPageMeta.lastAyah)
          : Math.min(meta.numberOfAyahs, 10);
      return {
        surahNumber: meta.number,
        startAyah: 1,
        endAyah: Math.max(1, defaultEnd)
      };
    });

  try {
    const raw = localStorage.getItem(SELECTED_SURAHS_STORAGE_KEY);
    if (!raw) return buildDefaultList();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return buildDefaultList();
    return parsed
      .filter((item) => item && typeof item.surahNumber === 'number')
      .map((item) => {
        const meta = SURAHS_LIST.find((s) => s.number === item.surahNumber) || SURAHS_LIST[0];
        const start = Math.max(1, Math.min(meta.numberOfAyahs, Number(item.startAyah) || 1));
        const end = Math.max(start, Math.min(meta.numberOfAyahs, Number(item.endAyah) || meta.numberOfAyahs));
        return {
          surahNumber: meta.number,
          startAyah: start,
          endAyah: end
        };
      });
  } catch {
    return buildDefaultList();
  }
}

function saveSelectedSurahsList(items: SelectedSurahPlanItem[]): void {
  try {
    localStorage.setItem(SELECTED_SURAHS_STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    console.warn('Failed to save selected surahs list:', err);
  }
}

function loadDailyProgress(): DailyMemorizationProgress {
  const today = getTodayDateKey();
  try {
    const raw = localStorage.getItem(DAILY_PROGRESS_STORAGE_KEY);
    if (!raw) return { dateKey: today, completedUnits: 0 };
    const parsed = JSON.parse(raw);
    if (parsed && parsed.dateKey === today && typeof parsed.completedUnits === 'number') {
      return { dateKey: today, completedUnits: Math.max(0, parsed.completedUnits) };
    }
    return { dateKey: today, completedUnits: 0 };
  } catch {
    return { dateKey: today, completedUnits: 0 };
  }
}

function saveDailyProgress(progress: DailyMemorizationProgress): void {
  try {
    localStorage.setItem(DAILY_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch (err) {
    console.warn('Failed to save daily memorization progress:', err);
  }
}

interface MemorizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPage: number;
  onSelectPage: (p: number) => void;
  isOnline: boolean;
  onOpenMushafPage?: (p: number) => void;
}

export const MemorizationModal: React.FC<MemorizationModalProps> = ({
  isOpen,
  onClose,
  currentPage,
  onSelectPage,
  isOnline,
  onOpenMushafPage
}) => {
  const initialPlan = loadMemorizationPlan(currentPage);

  const [activeTab, setActiveTab] = useState<'plans' | 'session'>('plans');
  const [selectedPage, setSelectedPage] = useState<number>(initialPlan.pageNumber || currentPage);
  const [startAyah, setStartAyah] = useState<number>(initialPlan.startAyah);
  const [endAyah, setEndAyah] = useState<number>(initialPlan.endAyah);
  const [dailyGoalType, setDailyGoalType] = useState<SavedMemorizationPlan['dailyGoalType']>(
    initialPlan.dailyGoalType
  );
  const [repeatLimit, setRepeatLimit] = useState<number>(initialPlan.repeatLimit);
  const [currentIteration, setCurrentIteration] = useState<number>(1);
  const [pauseDuration, setPauseDuration] = useState<number>(initialPlan.pauseDuration);
  const [isPausing, setIsPausing] = useState<boolean>(false);
  const [pauseCountdown, setPauseCountdown] = useState<number>(0);
  const [selectedReciter, setSelectedReciter] = useState<Reciter>(
    () => RECITERS.find((r) => r.id === initialPlan.reciterId) || RECITERS[0]
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isTextHidden, setIsTextHidden] = useState<boolean>(false);
  const [revealedAyahs, setRevealedAyahs] = useState<number[]>([]);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [displayStyle, setDisplayStyle] = useState<'interactive' | 'image'>(initialPlan.displayStyle);
  const [viewMode, setViewMode] = useState<'fit' | 'scroll'>('fit');
  const [pageAyahs, setPageAyahs] = useState<PageAyah[]>([]);
  const [quranLoadError, setQuranLoadError] = useState<string | null>(null);
  const [quranRetryTick, setQuranRetryTick] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [recitedPagesSet, setRecitedPagesSet] = useState<Set<number>>(() => getRecitedPages());

  // حالة قائمة السور المختارة وشريط التقدم اليومي في صفحة "خطط الحفظ والمراجعة"
  const [selectedSurahs, setSelectedSurahs] = useState<SelectedSurahPlanItem[]>(() =>
    loadSelectedSurahsList(initialPlan.surahNumber)
  );
  const [surahToAdd, setSurahToAdd] = useState<number>(36);
  const [dailyProgress, setDailyProgress] = useState<DailyMemorizationProgress>(() => loadDailyProgress());

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pauseTimerRef = useRef<NodeJS.Timeout | null>(null);
  const pendingCustomRangeRef = useRef<{ start: number; end: number; autoPlay?: boolean } | null>(null);
  const wasOpenRef = useRef<boolean>(false);

  // إصلاح إعادة الفتح (الخطوة 23): عند كل فتح تُقرأ الخطة والتقدم
  // من التخزين من جديد فلا تظهر خطة أو صفحة أو تقدم يوم قديم،
  // وتُصفّر حالة الجلسة. وعند الإغلاق يقف الصوت والمؤقت.
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      const plan = loadMemorizationPlan(currentPage);
      setSelectedPage(plan.pageNumber || currentPage);
      setStartAyah(plan.startAyah);
      setEndAyah(plan.endAyah);
      setDailyGoalType(plan.dailyGoalType);
      setRepeatLimit(plan.repeatLimit);
      setPauseDuration(plan.pauseDuration);
      setDisplayStyle(plan.displayStyle);
      setSelectedReciter(RECITERS.find((r) => r.id === plan.reciterId) || RECITERS[0]);
      setSelectedSurahs(loadSelectedSurahsList(plan.surahNumber));
      setDailyProgress(loadDailyProgress());
      setRecitedPagesSet(getRecitedPages());
      setActiveTab('plans');
      setCurrentIteration(1);
      setRevealedAyahs([]);
      setIsTextHidden(false);
      setAudioError(null);
    }
    if (!isOpen && wasOpenRef.current) {
      if (audioRef.current) audioRef.current.pause();
      if (pauseTimerRef.current) clearInterval(pauseTimerRef.current);
      setIsPlaying(false);
      setIsPausing(false);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, currentPage]);

  const pageMeta = PAGES_META[selectedPage - 1] || PAGES_META[0];
  const currentSurahMeta =
    SURAHS_LIST.find((s) => s.number === pageMeta?.surahNumber) || SURAHS_LIST[0];

  // جلب آيات الصفحة الحالية بالرسم العثماني المحلي دون إنترنت مع الحفاظ على نطاق الآيات المحدد
  useEffect(() => {
    if (!isOpen) return;
    let mounted = true;
    setRecitedPagesSet(getRecitedPages());

    getAyahsForPage(selectedPage).then((ayahs) => {
      if (!mounted) return;
      setQuranLoadError(null);
      setPageAyahs(ayahs);
      if (ayahs.length > 0) {
        const minAyah = ayahs[0].ayahNumber;
        const maxAyah = ayahs[ayahs.length - 1].ayahNumber;
        const pending = pendingCustomRangeRef.current;

        if (pending) {
          const clampedStart = Math.max(minAyah, Math.min(maxAyah, pending.start));
          const clampedEnd = Math.max(clampedStart, Math.min(maxAyah, pending.end));
          setStartAyah(clampedStart);
          setEndAyah(clampedEnd);
          const shouldPlay = pending.autoPlay;
          pendingCustomRangeRef.current = null;
          if (shouldPlay) {
            setTimeout(() => {
              if (audioRef.current) {
                setIsPlaying(true);
                setIsPausing(false);
                audioRef.current.currentTime = 0;
                audioRef.current.play().catch(() => setIsPlaying(false));
              }
            }, 80);
          }
        } else {
          setStartAyah((prevStart) =>
            prevStart >= minAyah && prevStart <= maxAyah ? prevStart : minAyah
          );
          setEndAyah((prevEnd) =>
            prevEnd >= minAyah && prevEnd <= maxAyah ? prevEnd : maxAyah
          );
        }
      }
    }).catch(() => {
      if (!mounted) return;
      setPageAyahs([]);
      setQuranLoadError('تعذّر تحميل بيانات المصحف');
    });

    return () => {
      mounted = false;
    };
  }, [isOpen, selectedPage, quranRetryTick]);

  // حفظ خطة الحفظ تلقائياً عند تغيير الإعدادات دون فقدان التقدم
  useEffect(() => {
    if (!isOpen) return;
    saveMemorizationPlan({
      surahNumber: pageMeta?.surahNumber || 1,
      pageNumber: selectedPage,
      startAyah,
      endAyah,
      dailyGoalType,
      repeatLimit,
      pauseDuration,
      reciterId: selectedReciter.id,
      displayStyle
    });
  }, [
    isOpen,
    pageMeta?.surahNumber,
    selectedPage,
    startAyah,
    endAyah,
    dailyGoalType,
    repeatLimit,
    pauseDuration,
    selectedReciter.id,
    displayStyle
  ]);

  useEffect(() => {
    if (!isOpen) return;
    saveSelectedSurahsList(selectedSurahs);
  }, [isOpen, selectedSurahs]);

  const incrementDailyProgress = (amount: number = 1) => {
    setDailyProgress((prev) => {
      const today = getTodayDateKey();
      const base = prev.dateKey === today ? prev.completedUnits : 0;
      const updated = { dateKey: today, completedUnits: base + amount };
      saveDailyProgress(updated);
      return updated;
    });
  };

  const audioUrl = selectedReciter.getPageAudioUrl(selectedPage, pageMeta?.surahNumber || 1);

  const startPlayback = () => {
    if (!audioRef.current) return;
    setAudioError(
      isOnline
        ? null
        : 'أنت دون اتصال الآن؛ تلاوة الصفحة تُبث من مصدرها الخارجي، فقد لا تعمل إلا إن كانت مخزنة على جهازك.'
    );
    setIsPlaying(true);
    setIsPausing(false);
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch(() => setIsPlaying(false));
  };

  const stopPlayback = () => {
    if (audioRef.current) audioRef.current.pause();
    if (pauseTimerRef.current) clearInterval(pauseTimerRef.current);
    setIsPlaying(false);
    setIsPausing(false);
  };

  const resetSession = () => {
    stopPlayback();
    setCurrentIteration(1);
    setRevealedAyahs([]);
  };

  const handleAudioEnded = () => {
    if (repeatLimit === 0 || currentIteration < repeatLimit) {
      if (pauseDuration > 0) {
        setIsPausing(true);
        setPauseCountdown(pauseDuration);

        let countdown = pauseDuration;
        pauseTimerRef.current = setInterval(() => {
          countdown -= 1;
          setPauseCountdown(countdown);
          if (countdown <= 0) {
            if (pauseTimerRef.current) clearInterval(pauseTimerRef.current);
            setIsPausing(false);
            setCurrentIteration((prev) => prev + 1);
            if (audioRef.current) {
              audioRef.current.currentTime = 0;
              audioRef.current.play().catch(() => setIsPlaying(false));
            }
          }
        }, 1000);
      } else {
        setCurrentIteration((prev) => prev + 1);
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(() => setIsPlaying(false));
        }
      }
    } else {
      setIsPlaying(false);
      setCurrentIteration(1);
      // تسجيل إتمام الصفحة في سجل الحفظ والتسميع والورد اليومي عند اكتمال التكرارات
      const updated = markPageAsRecited(selectedPage);
      setRecitedPagesSet(new Set(updated));
      incrementDailyProgress(1);
    }
  };

  const handlePageSelect = (newPage: number) => {
    const clamped = Math.max(1, Math.min(604, newPage));
    stopPlayback();
    setCurrentIteration(1);
    setRevealedAyahs([]);
    setSelectedPage(clamped);
    onSelectPage(clamped);
  };

  const handleSurahSelect = (surahNum: number) => {
    const found = SURAHS_LIST.find((s) => s.number === surahNum);
    if (found) {
      handlePageSelect(found.startPage);
    }
  };

  // بدء جلسة الحفظ مع التركيز المباشر على السورة والآيات المحددة
  const handleStartFocusedSession = (
    targetSurahNum?: number,
    targetStartAyah?: number,
    targetEndAyah?: number
  ) => {
    stopPlayback();
    setCurrentIteration(1);
    setRevealedAyahs([]);
    setDisplayStyle('interactive');

    if (targetSurahNum) {
      const surahMeta = SURAHS_LIST.find((s) => s.number === targetSurahNum);
      if (surahMeta) {
        const sAyah = targetStartAyah ?? 1;
        const eAyah = Math.max(sAyah, targetEndAyah ?? surahMeta.numberOfAyahs);

        // العثور على الصفحة التي تضم بداية الآيات المحددة داخل السورة
        const matchingPage =
          PAGES_META.find(
            (pm) =>
              pm.surahNumber === targetSurahNum &&
              pm.firstAyah !== undefined &&
              pm.lastAyah !== undefined &&
              sAyah >= pm.firstAyah &&
              sAyah <= pm.lastAyah
          )?.page || surahMeta.startPage;

        if (matchingPage === selectedPage) {
          if (pageAyahs.length > 0) {
            const minA = pageAyahs[0].ayahNumber;
            const maxA = pageAyahs[pageAyahs.length - 1].ayahNumber;
            setStartAyah(Math.max(minA, Math.min(maxA, sAyah)));
            setEndAyah(Math.max(minA, Math.min(maxA, eAyah)));
          } else {
            setStartAyah(sAyah);
            setEndAyah(eAyah);
          }
          setActiveTab('session');
          setTimeout(() => startPlayback(), 50);
          return;
        } else {
          pendingCustomRangeRef.current = { start: sAyah, end: eAyah, autoPlay: true };
          setSelectedPage(matchingPage);
          onSelectPage(matchingPage);
          setActiveTab('session');
          return;
        }
      }
    }

    setActiveTab('session');
    setTimeout(() => startPlayback(), 50);
  };

  const handleAddSelectedSurah = () => {
    const meta = SURAHS_LIST.find((s) => s.number === surahToAdd);
    if (!meta) return;
    if (selectedSurahs.some((item) => item.surahNumber === meta.number)) return;
    const firstPageMeta = PAGES_META[meta.startPage - 1];
    const defaultEnd =
      firstPageMeta && firstPageMeta.surahNumber === meta.number && firstPageMeta.lastAyah
        ? Math.min(meta.numberOfAyahs, firstPageMeta.lastAyah)
        : Math.min(meta.numberOfAyahs, 10);

    setSelectedSurahs((prev) => [
      ...prev,
      {
        surahNumber: meta.number,
        startAyah: 1,
        endAyah: Math.max(1, defaultEnd)
      }
    ]);
  };

  const handleRemoveSelectedSurah = (surahNum: number) => {
    setSelectedSurahs((prev) => prev.filter((item) => item.surahNumber !== surahNum));
  };

  const handleUpdateSurahAyahRange = (surahNum: number, newStart: number, newEnd: number) => {
    const meta = SURAHS_LIST.find((s) => s.number === surahNum);
    const maxAyahs = meta?.numberOfAyahs || 286;
    const clampedStart = Math.max(1, Math.min(maxAyahs, newStart));
    const clampedEnd = Math.max(clampedStart, Math.min(maxAyahs, newEnd));
    setSelectedSurahs((prev) =>
      prev.map((item) =>
        item.surahNumber === surahNum
          ? { ...item, startAyah: clampedStart, endAyah: clampedEnd }
          : item
      )
    );
  };

  const handleTogglePageMemorized = () => {
    if (recitedPagesSet.has(selectedPage)) {
      const updated = unmarkPageAsRecited(selectedPage);
      setRecitedPagesSet(new Set(updated));
    } else {
      const updated = markPageAsRecited(selectedPage);
      setRecitedPagesSet(new Set(updated));
      incrementDailyProgress(1);
    }
  };

  const toggleRevealSingleAyah = (ayahNum: number) => {
    if (revealedAyahs.includes(ayahNum)) {
      setRevealedAyahs(revealedAyahs.filter((n) => n !== ayahNum));
    } else {
      setRevealedAyahs([...revealedAyahs, ayahNum]);
    }
  };

  if (!isOpen) return null;

  const surahProgress = getSurahAudioProgress(
    pageMeta?.surahNumber || 1,
    pageMeta?.surahName || 'الفاتحة'
  );
  const isCurrentPageMemorized = recitedPagesSet.has(selectedPage);
  const totalMemorizedPagesCount = recitedPagesSet.size;

  const filteredAyahs = pageAyahs.filter(
    (a) => a.ayahNumber >= startAyah && a.ayahNumber <= endAyah
  );
  const displayedAyahs = filteredAyahs.length > 0 ? filteredAyahs : pageAyahs;

  const pad = String(selectedPage).padStart(3, '0');
  // صورة محلية مولّدة من نسخة مجمع الملك فهد الرقمية الرسمية
  // بإذنه المنشور؛ لا صورة مزوّد خارجي.
  const imageUrl = MUSHAF_PAGE_IMAGES_HOLD
    ? ''
    : `/mushaf-pages/page${pad}.webp`;
  // صورة الحفظ تخضع لوصفة سمة المصحف نفسها: رأس السورة وعلامات
  // نهاية الآيات بلون السمة وخط خارجي أشد حول العلامة، والحبر ثابت.
  const memorizationMushafSettings = getMushafSettings();
  const memorizationColorTheme = getSavedColorTheme();
  const memorizationIsNight = getSavedNightMode();
  const memorizationInkPreset = getMushafImageInkPreset(
    memorizationMushafSettings,
    memorizationColorTheme
  );
  const memorizationPaperColor = resolveMushafAppearance(
    memorizationMushafSettings,
    memorizationColorTheme,
    memorizationIsNight
  ).paperHex;
  const memorizationOrnamentOutline = shouldShowMushafOrnamentOutline(
    memorizationMushafSettings
  );

  const dailyGoalLabels: Record<SavedMemorizationPlan['dailyGoalType'], string> = {
    half_page: 'نصف صفحة يومياً',
    one_page: 'صفحة واحدة يومياً',
    two_pages: 'صفحتان يومياً',
    five_ayahs: '٥ آيات يومياً',
    ten_ayahs: '١٠ آيات يومياً'
  };

  const dailyGoalTargetUnits: Record<SavedMemorizationPlan['dailyGoalType'], number> = {
    half_page: 1,
    one_page: 1,
    two_pages: 2,
    five_ayahs: 1,
    ten_ayahs: 2
  };

  const targetUnitsToday = dailyGoalTargetUnits[dailyGoalType] || 1;
  const completedUnitsToday = dailyProgress.completedUnits + (isCurrentPageMemorized ? 1 : 0);
  const dailyProgressPercent = Math.min(
    100,
    Math.round((completedUnitsToday / targetUnitsToday) * 100)
  );

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] text-[var(--theme-text)] dark:text-[var(--theme-text)] font-sans overflow-y-auto overflow-x-hidden flex flex-col animate-fade-in select-none"
      role="dialog"
      aria-modal="true"
        data-dialog-variant="fullscreen"
      aria-labelledby="memorization-modal-title"
    >
      <audio
        ref={audioRef}
        src={audioUrl}
        onEnded={handleAudioEnded}
        onError={() => {
          setIsPlaying(false);
          setAudioError(
            isOnline
              ? 'تعذّر تشغيل تلاوة هذه الصفحة من مصدرها الآن؛ جرّب قارئاً آخر أو أعد المحاولة.'
              : 'أنت دون اتصال الآن؛ تلاوة الصفحة تُبث من مصدرها الخارجي، فقد لا تعمل إلا إن كانت مخزنة على جهازك.'
          );
        }}
      />

      {audioError && (
        <p
          role="alert"
          className="mx-auto mt-3 w-[calc(100%-2rem)] max-w-4xl rounded-xl border border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] px-4 py-2.5 text-xs font-bold text-[var(--theme-accent-strong)] dark:border-[var(--theme-accent)] dark:bg-[var(--theme-hero-accent)] dark:text-[var(--theme-accent-soft)]"
        >
          {audioError}
        </p>
      )}

      {/* 1. الشريط العلوي الثابت للصفحة المستقلة (Sticky Technical Page Header) */}
      <header className="sticky top-0 z-30 bg-[var(--theme-hero-bg)]/95 dark:bg-[var(--theme-hero-bg)]/95 backdrop-blur-md border-b border-[var(--theme-border)] text-[var(--theme-hero-text)] shadow-md shrink-0">
        <div className="max-w-4xl mx-auto px-3 sm:px-6 py-2.5 space-y-2.5">
          {/* الصف الأول: زر العودة + عنوان الصفحة + زر الإعدادات */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  stopPlayback();
                  onClose();
                }}
                data-dialog-close
                className="min-h-[48px] px-3 py-1.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] border border-[var(--theme-hero-accent)]/55 text-xs font-bold flex items-center gap-1.5 transition active:scale-95 rwr-focus shrink-0"
                title="إغلاق الحفظ والعودة وحفظ التقدم"
                aria-label="إغلاق الحفظ والعودة"
              >
                <ArrowRight className="w-4 h-4 shrink-0" />
                <span>العودة</span>
              </button>

              <RuhCardEmblem variant="hifz-crown" size="sm" className="hidden xs:inline-flex shrink-0" />

              <div className="min-w-0">
                <h1
                  id="memorization-modal-title"
                  className="font-bold text-sm sm:text-base text-[var(--theme-hero-text)] font-surah-title truncate"
                >
                  مساعد الحفظ والمراجعة والتسميع
                </h1>
                <p className="text-[11px] text-[var(--theme-hero-muted)] font-medium truncate">
                  سورة {pageMeta?.surahName} • ص {toArabicDigits(selectedPage)} • الآيات ({toArabicDigits(startAyah)}–{toArabicDigits(endAyah)})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className="hidden sm:inline-flex px-2 py-1 rounded-lg border border-[var(--theme-hero-accent)]/55 text-[10px] font-bold text-[var(--theme-hero-text)]"
                role="status"
              >
                {isOnline ? 'متصل' : 'دون اتصال'}
              </span>
              {onOpenMushafPage && (
                <button
                  type="button"
                  data-testid="mem-open-mushaf-btn"
                  onClick={() => {
                    stopPlayback();
                    onOpenMushafPage(selectedPage);
                  }}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--theme-hero-surface)] hover:bg-[var(--theme-hero-surface-hover)] text-[var(--theme-hero-text)] border border-[var(--theme-hero-accent)]/55 text-xs font-bold flex items-center gap-1.5 transition active:scale-95 rwr-focus shrink-0"
                  title="فتح هذه الصفحة في المصحف"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>فتح في المصحف</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowSettings(!showSettings)}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition active:scale-95 rwr-focus ${
                  showSettings
                    ? 'bg-[var(--theme-hero-accent)] text-[var(--theme-hero-bg)] border-[var(--theme-hero-accent)] shadow-xs'
                    : 'bg-[var(--theme-hero-surface)] hover:bg-[var(--theme-hero-surface-hover)] text-[var(--theme-hero-text)] border-[var(--theme-hero-accent)]/55'
                }`}
                title="فتح أو إغلاق الضبط التقني لخطة الحفظ"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span>{showSettings ? 'إخفاء الإعدادات' : 'إعدادات الحفظ'}</span>
              </button>
            </div>
          </div>

          {/* الصف الثاني: شريط التبويب الموحد (جلسة الحفظ والتسميع / خطط الحفظ والمراجعة) */}
          <div className="grid grid-cols-2 gap-1.5 w-full bg-[var(--theme-hero-surface)] p-1 rounded-2xl border border-[var(--theme-border)]">
            <button
              type="button"
              onClick={() => setActiveTab('session')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition rwr-focus ${
                activeTab === 'session'
                  ? 'bg-[var(--theme-primary)] text-[var(--theme-hero-text)] border border-[var(--theme-hero-accent)]/55 shadow-xs'
                  : 'text-[var(--theme-hero-muted)] hover:text-[var(--theme-hero-text)] hover:bg-white/5'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0 text-[var(--theme-hero-accent)]" />
              <span>جلسة الحفظ والتسميع ({toArabicDigits(displayedAyahs.length)} آيات)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('plans')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition rwr-focus ${
                activeTab === 'plans'
                  ? 'bg-[var(--theme-primary)] text-[var(--theme-hero-text)] border border-[var(--theme-hero-accent)]/55 shadow-xs'
                  : 'text-[var(--theme-hero-muted)] hover:text-[var(--theme-hero-text)] hover:bg-white/5'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5 shrink-0 text-[var(--theme-hero-accent)]" />
              <span>خطط الحفظ والمراجعة</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. المحتوى الرئيسي للصفحة بتمرير كامل ومريح دون أي تكديس */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4">
        
        {/* أ. بطاقة المؤشرات التقنية السريعة وحالة حفظ الصفحة */}
        <section
          aria-label="ملخص تقدم الحفظ والهدف اليومي"
          className="rounded-2xl bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] p-3 sm:p-4 shadow-xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="grid grid-cols-3 gap-2 flex-1 text-center sm:text-right">
              <div className="bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] rounded-xl p-2 border border-[var(--theme-border)] dark:border-[var(--theme-border)]">
                <span className="block text-[10px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] font-semibold">
                  تقدم سورة {pageMeta?.surahName}
                </span>
                <strong className="text-xs sm:text-sm font-bold text-[var(--theme-primary-text)] dark:text-[var(--theme-accent)] flex items-center justify-center sm:justify-start gap-1 mt-0.5">
                  <Award className="w-3.5 h-3.5 shrink-0" />
                  <span>{toArabicDigits(surahProgress.percent)}٪</span>
                </strong>
              </div>

              <div className="bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] rounded-xl p-2 border border-[var(--theme-border)] dark:border-[var(--theme-border)]">
                <span className="block text-[10px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] font-semibold">
                  المحفوظ الكلي
                </span>
                <strong className="text-xs sm:text-sm font-bold text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] block mt-0.5">
                  {toArabicDigits(totalMemorizedPagesCount)} ص <span className="text-[10px] font-normal opacity-75">/ ٦٠٤</span>
                </strong>
              </div>

              <div className="bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] rounded-xl p-2 border border-[var(--theme-border)] dark:border-[var(--theme-border)]">
                <span className="block text-[10px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] font-semibold">
                  الهدف اليومي
                </span>
                <strong className="text-xs sm:text-sm font-bold text-[var(--theme-primary-text)] dark:text-[var(--theme-accent)] block mt-0.5 truncate">
                  {dailyGoalLabels[dailyGoalType]}
                </strong>
              </div>
            </div>

            <button
              type="button"
              onClick={handleTogglePageMemorized}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 shrink-0 rwr-focus ${
                isCurrentPageMemorized
                  ? 'bg-[var(--theme-primary)] text-[var(--theme-hero-text)] border-[var(--theme-primary)] shadow-xs'
                  : 'bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] text-[var(--theme-text-heading)] dark:text-[var(--theme-accent)] border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 hover:border-[var(--theme-primary-text)]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{isCurrentPageMemorized ? 'تم حفظ هذه الصفحة ✓' : 'تحديد الصفحة كمحفوظة'}</span>
            </button>
          </div>
        </section>

        {/* ب. بطاقة الضبط التقني لخطة الحفظ (تظهر بانسيابية داخل الصفحة دون تكديس أو اقتطاع) */}
        {showSettings && (
          <section
            aria-label="إعدادات خطة الحفظ والتكرار"
            className="rounded-2xl bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border-2 border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 p-4 sm:p-5 space-y-4 text-xs shadow-md animate-fade-in"
          >
            <div className="flex items-center justify-between border-b border-[var(--theme-border)] dark:border-[var(--theme-border)] pb-2.5">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[var(--theme-primary-text)] dark:text-[var(--theme-accent)]" />
                <h2 className="font-bold text-sm text-[var(--theme-text-heading)] dark:text-[var(--theme-text)]">
                  الضبط التقني لخطة الحفظ والتكرار الصوتي
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="px-3 py-1 rounded-xl bg-[var(--theme-primary)] text-[var(--theme-hero-text)] font-bold text-[11px] hover:bg-[var(--theme-primary)] transition"
              >
                تم الضبط ✓
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* ١. اختيار السورة */}
              <div>
                <label htmlFor="mem-surah-select" className="block text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] mb-1 text-[11px] font-bold">
                  ١. اختيار السورة:
                </label>
                <select
                  id="mem-surah-select"
                  value={currentSurahMeta.number}
                  onChange={(e) => handleSurahSelect(Number(e.target.value))}
                  className="w-full min-h-[40px] bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-xl px-3 py-2 text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-bold text-xs focus:outline-none rwr-focus"
                >
                  {SURAHS_LIST.map((s) => (
                    <option key={s.number} value={s.number}>
                      {toArabicDigits(s.number)}. سورة {s.name} (ص {toArabicDigits(s.startPage)})
                    </option>
                  ))}
                </select>
              </div>

              {/* ٢. اختيار الصفحة */}
              <div>
                <label htmlFor="mem-page-select" className="block text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] mb-1 text-[11px] font-bold">
                  ٢. اختيار الصفحة (١–٦٠٤):
                </label>
                <select
                  id="mem-page-select"
                  value={selectedPage}
                  onChange={(e) => handlePageSelect(Number(e.target.value))}
                  className="w-full min-h-[40px] bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-xl px-3 py-2 text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-bold text-xs focus:outline-none rwr-focus"
                >
                  {PAGES_META.map((pm) => (
                    <option key={pm.page} value={pm.page}>
                      صفحة {toArabicDigits(pm.page)} (سورة {pm.surahName})
                    </option>
                  ))}
                </select>
              </div>

              {/* ٣. الهدف اليومي للحفظ */}
              <div>
                <label htmlFor="mem-goal-select" className="block text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] mb-1 text-[11px] font-bold">
                  ٣. الهدف اليومي للحفظ:
                </label>
                <select
                  id="mem-goal-select"
                  value={dailyGoalType}
                  onChange={(e) =>
                    setDailyGoalType(e.target.value as SavedMemorizationPlan['dailyGoalType'])
                  }
                  className="w-full min-h-[40px] bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-xl px-3 py-2 text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-bold text-xs focus:outline-none rwr-focus"
                >
                  <option value="half_page">نصف صفحة يومياً</option>
                  <option value="one_page">صفحة واحدة يومياً (مستحسن)</option>
                  <option value="two_pages">صفحتان يومياً (مراجعة مكثفة)</option>
                  <option value="five_ayahs">٥ آيات يومياً</option>
                  <option value="ten_ayahs">١٠ آيات يومياً</option>
                </select>
              </div>
            </div>

            {quranLoadError && (
              <div role="alert" className="mt-3 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-center text-sm">
                <p>تعذّر تحميل بيانات المصحف حالياً. اذكر الله وصلِّ على النبي ﷺ، ثم أعد المحاولة.</p>
                <button type="button" onClick={() => setQuranRetryTick((v) => v + 1)} className="mt-2 rounded-lg border px-4 py-1.5 font-bold">
                  إعادة المحاولة
                </button>
              </div>
            )}

            {/* نطاق الآيات والتكرار والقارئ */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-[var(--theme-border)] dark:border-[var(--theme-border)]">
              <div>
                <label htmlFor="mem-start-ayah" className="block text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] mb-1 text-[11px] font-bold">
                  من الآية:
                </label>
                <select
                  id="mem-start-ayah"
                  value={startAyah}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setStartAyah(val);
                    if (val > endAyah) setEndAyah(val);
                  }}
                  className="w-full min-h-[40px] bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-xl px-2.5 py-2 text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-bold text-xs focus:outline-none rwr-focus"
                >
                  {pageAyahs.map((a) => (
                    <option key={`start-${a.surahNumber}-${a.ayahNumber}`} value={a.ayahNumber}>
                      آية {toArabicDigits(a.ayahNumber)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="mem-end-ayah" className="block text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] mb-1 text-[11px] font-bold">
                  إلى الآية:
                </label>
                <select
                  id="mem-end-ayah"
                  value={endAyah}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setEndAyah(val);
                    if (val < startAyah) setStartAyah(val);
                  }}
                  className="w-full min-h-[40px] bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-xl px-2.5 py-2 text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-bold text-xs focus:outline-none rwr-focus"
                >
                  {pageAyahs.map((a) => (
                    <option key={`end-${a.surahNumber}-${a.ayahNumber}`} value={a.ayahNumber}>
                      آية {toArabicDigits(a.ayahNumber)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="mem-repeat-select" className="block text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] mb-1 text-[11px] font-bold">
                  مرات التكرار:
                </label>
                <select
                  id="mem-repeat-select"
                  value={repeatLimit}
                  onChange={(e) => {
                    stopPlayback();
                    setRepeatLimit(Number(e.target.value));
                  }}
                  className="w-full min-h-[40px] bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-xl px-2.5 py-2 text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-bold text-xs focus:outline-none rwr-focus"
                >
                  <option value={2}>مرتان (٢)</option>
                  <option value={3}>٣ مرات (مستحسن)</option>
                  <option value={5}>٥ مرات</option>
                  <option value={7}>٧ مرات</option>
                  <option value={10}>١٠ مرات (إتقان)</option>
                  <option value={0}>تكرار مستمر ∞</option>
                </select>
              </div>

              <div>
                <label htmlFor="mem-pause-select" className="block text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] mb-1 text-[11px] font-bold">
                  سكون الترديد:
                </label>
                <select
                  id="mem-pause-select"
                  value={pauseDuration}
                  onChange={(e) => setPauseDuration(Number(e.target.value))}
                  className="w-full min-h-[40px] bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-xl px-2.5 py-2 text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-bold text-xs focus:outline-none rwr-focus"
                >
                  <option value={0}>بدون سكون</option>
                  <option value={3}>٣ ثوانٍ</option>
                  <option value={5}>٥ ثوانٍ</option>
                  <option value={10}>١٠ ثوانٍ</option>
                </select>
              </div>

              <div className="col-span-2 sm:col-span-1">
                <label htmlFor="mem-reciter-select" className="block text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] mb-1 text-[11px] font-bold">
                  القارئ المعلم:
                </label>
                <select
                  id="mem-reciter-select"
                  value={selectedReciter.id}
                  onChange={(e) => {
                    stopPlayback();
                    const r = RECITERS.find((x) => x.id === e.target.value);
                    if (r) setSelectedReciter(r);
                  }}
                  className="w-full min-h-[40px] bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-xl px-2.5 py-2 text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-bold text-xs focus:outline-none truncate rwr-focus"
                >
                  {RECITERS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[10px] font-medium text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)]">
                  {selectedReciter.type === 'page'
                    ? `تلاوة بالصفحة من ${selectedReciter.sourceName || 'مصدرها'}`
                    : `تلاوة بالسورة كاملة من ${selectedReciter.sourceName || 'مصدرها'}، لا بالصفحة وحدها`}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* 3. محتوى التبويبات: إما "خطط الحفظ والمراجعة" أو "جلسة الحفظ والتسميع" */}
        {activeTab === 'plans' ? (
          <div className="space-y-4">
            {/* أ. بطاقة شريط التقدم اليومي والهدف اليومي */}
            <div className="bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border-2 border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[var(--theme-primary)] text-[var(--theme-hero-text)] flex items-center justify-center shrink-0">
                    <Target className="w-4 h-4 text-[var(--theme-hero-accent)]" />
                  </div>
                  <div>
                    <h2 className="font-bold text-xs sm:text-sm text-[var(--theme-text-heading)] dark:text-[var(--theme-text)]">
                      شريط التقدم اليومي للحفظ والمراجعة
                    </h2>
                    <p className="text-[11px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)]">
                      الهدف المحدد: <strong className="text-[var(--theme-primary-text)] dark:text-[var(--theme-accent)]">{dailyGoalLabels[dailyGoalType]}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-xl bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 text-xs font-bold text-[var(--theme-primary-text)] dark:text-[var(--theme-accent)]">
                    إنجاز اليوم: {toArabicDigits(dailyProgressPercent)}٪
                  </span>
                  <button
                    type="button"
                    onClick={() => incrementDailyProgress(1)}
                    className="px-3 py-1.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] text-[11px] font-bold transition shadow-xs rwr-focus"
                    title="تسجيل إتمام ورد حفظ أو مراجعة اليوم"
                  >
                    + تسجيل ورد مكتمل
                  </button>
                </div>
              </div>

              {/* شريط التقدم اليومي المرئي */}
              <div className="space-y-1.5">
                <div
                  className="w-full h-3 bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] rounded-full overflow-hidden border border-[var(--theme-border)] dark:border-[var(--theme-border)] p-0.5"
                  role="progressbar"
                  aria-valuenow={dailyProgressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="شريط التقدم اليومي للحفظ"
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-[var(--theme-primary)] to-[var(--theme-hero-accent)] transition-all duration-500"
                    style={{ width: `${Math.max(6, dailyProgressPercent)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] font-medium">
                  <span>
                    المكتمل اليوم: {toArabicDigits(completedUnitsToday)} من {toArabicDigits(targetUnitsToday)} أوراد
                  </span>
                  <span>
                    إجمالي الصفحات المحفوظة: {toArabicDigits(totalMemorizedPagesCount)} صفحة من ٦٠٤
                  </span>
                </div>
              </div>

              {/* أزرار سريعة لتعديل الهدف اليومي */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--theme-border)] dark:border-[var(--theme-border)]">
                <span className="text-[11px] font-bold text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] ml-1">
                  تغيير الهدف اليومي:
                </span>
                {(
                  [
                    ['five_ayahs', '٥ آيات'],
                    ['ten_ayahs', '١٠ آيات'],
                    ['half_page', 'نصف صفحة'],
                    ['one_page', 'صفحة واحدة'],
                    ['two_pages', 'صفحتان']
                  ] as const
                ).map(([goalKey, label]) => (
                  <button
                    key={goalKey}
                    type="button"
                    onClick={() => setDailyGoalType(goalKey)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition rwr-focus ${
                      dailyGoalType === goalKey
                        ? 'bg-[var(--theme-primary)] text-[var(--theme-hero-text)] border-[var(--theme-primary)]'
                        : 'bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] text-[var(--theme-text-heading)] dark:text-[var(--theme-text-muted)] border-[var(--theme-border)] dark:border-[var(--theme-border)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* ب. بطاقة الجلسة الحالية والتركيز على الآيات المحددة */}
            <div className="bg-[var(--theme-surface)] dark:bg-[var(--theme-surface-alt)] border-2 border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--theme-primary-text)] dark:text-[var(--theme-accent)] mb-0.5">
                    <Repeat className="w-3.5 h-3.5 shrink-0" />
                    <span>الورد المحدد حالياً للحفظ والتسميع</span>
                  </span>
                  <h3 className="font-bold text-sm sm:text-base text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-surah-title">
                    سورة {pageMeta?.surahName} — صفحة {toArabicDigits(selectedPage)} (الآيات {toArabicDigits(startAyah)} إلى {toArabicDigits(endAyah)})
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => handleStartFocusedSession()}
                  className="flex items-center gap-1.5 px-4 py-2 bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] font-bold rounded-xl text-xs shadow-md active:scale-95 transition rwr-focus min-h-[40px]"
                >
                  <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                  <span>بدء جلسة الحفظ الآن</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2.5 border-t border-[var(--theme-border)] dark:border-[var(--theme-border)] text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] mb-1">
                    السورة الحالية:
                  </label>
                  <select
                    value={currentSurahMeta.number}
                    onChange={(e) => handleSurahSelect(Number(e.target.value))}
                    className="w-full min-h-[38px] bg-[var(--theme-bg)] dark:bg-[var(--theme-surface)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-xl px-2.5 py-1.5 text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-bold text-xs focus:outline-none"
                  >
                    {SURAHS_LIST.map((s) => (
                      <option key={`plan-s-${s.number}`} value={s.number}>
                        {toArabicDigits(s.number)}. سورة {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] mb-1">
                    الصفحة (١–٦٠٤):
                  </label>
                  <select
                    value={selectedPage}
                    onChange={(e) => handlePageSelect(Number(e.target.value))}
                    className="w-full min-h-[38px] bg-[var(--theme-bg)] dark:bg-[var(--theme-surface)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-xl px-2.5 py-1.5 text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-bold text-xs focus:outline-none"
                  >
                    {PAGES_META.map((pm) => (
                      <option key={`plan-p-${pm.page}`} value={pm.page}>
                        ص {toArabicDigits(pm.page)} ({pm.surahName})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] mb-1">
                    من الآية:
                  </label>
                  <select
                    value={startAyah}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setStartAyah(val);
                      if (val > endAyah) setEndAyah(val);
                    }}
                    className="w-full min-h-[38px] bg-[var(--theme-bg)] dark:bg-[var(--theme-surface)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-xl px-2.5 py-1.5 text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-bold text-xs focus:outline-none"
                  >
                    {pageAyahs.map((a) => (
                      <option key={`plan-start-${a.surahNumber}-${a.ayahNumber}`} value={a.ayahNumber}>
                        آية {toArabicDigits(a.ayahNumber)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] mb-1">
                    إلى الآية:
                  </label>
                  <select
                    value={endAyah}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setEndAyah(val);
                      if (val < startAyah) setStartAyah(val);
                    }}
                    className="w-full min-h-[38px] bg-[var(--theme-bg)] dark:bg-[var(--theme-surface)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-xl px-2.5 py-1.5 text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-bold text-xs focus:outline-none"
                  >
                    {pageAyahs.map((a) => (
                      <option key={`plan-end-${a.surahNumber}-${a.ayahNumber}`} value={a.ayahNumber}>
                        آية {toArabicDigits(a.ayahNumber)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* ج. قائمة السُور المُختارة لخطة الحفظ والمراجعة */}
            <div className="bg-[var(--theme-surface)]/80 dark:bg-[var(--theme-surface)]/80 border-2 border-[var(--theme-border)] dark:border-[var(--theme-border)] rounded-2xl p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-xs sm:text-sm text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] flex items-center gap-1.5">
                    <ListChecks className="w-4 h-4 text-[var(--theme-primary-text)] dark:text-[var(--theme-accent)]" />
                    <span>قائمة السُور المُختارة للحفظ والمراجعة ({toArabicDigits(selectedSurahs.length)})</span>
                  </h3>
                  <p className="text-[11px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)]">
                    اختر السور وحدد نطاق الآيات لكل سورة ثم اضغط «بدء جلسة الحفظ» للتركيز على الآيات المحددة
                  </p>
                </div>

                {/* إضافة سورة جديدة إلى قائمة خطة الحفظ */}
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="إضافة سورة إلى خطة الحفظ"
                    value={surahToAdd}
                    onChange={(e) => setSurahToAdd(Number(e.target.value))}
                    className="min-h-[38px] bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-xl px-2.5 py-1.5 text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-bold text-xs focus:outline-none"
                  >
                    {SURAHS_LIST.map((s) => (
                      <option key={`add-surah-${s.number}`} value={s.number}>
                        {toArabicDigits(s.number)}. سورة {s.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddSelectedSurah}
                    className="min-h-[38px] px-3 py-1.5 bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] rounded-xl text-xs font-bold flex items-center gap-1 transition shadow-xs rwr-focus shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة السورة</span>
                  </button>
                </div>
              </div>

              {/* بطاقات السور المختارة */}
              <div className="grid grid-cols-1 gap-2.5">
                {selectedSurahs.map((item) => {
                  const sMeta = SURAHS_LIST.find((s) => s.number === item.surahNumber) || SURAHS_LIST[0];
                  const sProg = getSurahAudioProgress(sMeta.number, sMeta.name);
                  const isActiveSurah = currentSurahMeta.number === sMeta.number;

                  return (
                    <div
                      key={`selected-surah-card-${sMeta.number}`}
                      className={`p-3.5 rounded-2xl border transition flex flex-col gap-2.5 ${
                        isActiveSurah
                          ? 'bg-[var(--theme-surface)] dark:bg-[var(--theme-surface-alt)] border-[var(--theme-primary)] dark:border-[var(--theme-accent)] shadow-xs'
                          : 'bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)]/80 border-[var(--theme-border)] dark:border-[var(--theme-border)]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-8 h-8 rounded-xl bg-[var(--theme-primary)] text-[var(--theme-hero-text)] text-xs font-bold flex items-center justify-center shrink-0">
                            {toArabicDigits(sMeta.number)}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="font-bold text-xs sm:text-sm text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-surah-title truncate">
                                سورة {sMeta.name}
                              </h4>
                              <span className="text-[10px] px-2 py-0.5 rounded-lg bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] font-semibold">
                                {sMeta.revelationType} · {toArabicDigits(sMeta.numberOfAyahs)} آية · ص {toArabicDigits(sMeta.startPage)}
                              </span>
                            </div>

                            {/* شريط تقدم حفظ السورة */}
                            <div className="flex items-center gap-2 mt-1">
                              <div className="w-28 sm:w-36 h-1.5 bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[var(--theme-primary)] rounded-full transition-all"
                                  style={{ width: `${Math.max(4, sProg.percent)}%` }}
                                />
                              </div>
                              <span className="text-[10px] font-bold text-[var(--theme-primary-text)] dark:text-[var(--theme-accent)]">
                                {toArabicDigits(sProg.percent)}٪ محفوظ
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* تحديد الآيات وزر بدء جلسة الحفظ للسورة المختارة */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <div className="flex items-center gap-1 bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] px-2.5 py-1 rounded-xl border border-[var(--theme-border)] dark:border-[var(--theme-border)] text-[11px]">
                            <span className="text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)]">الآيات:</span>
                            <input
                              type="number"
                              min={1}
                              max={sMeta.numberOfAyahs}
                              value={item.startAyah}
                              onChange={(e) =>
                                handleUpdateSurahAyahRange(
                                  sMeta.number,
                                  Number(e.target.value),
                                  item.endAyah
                                )
                              }
                              aria-label={`بداية الآيات لسورة ${sMeta.name}`}
                              className="w-12 bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] text-center rounded-lg py-0.5 font-bold text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] border border-[var(--theme-border)]"
                            />
                            <span>إلى</span>
                            <input
                              type="number"
                              min={item.startAyah}
                              max={sMeta.numberOfAyahs}
                              value={item.endAyah}
                              onChange={(e) =>
                                handleUpdateSurahAyahRange(
                                  sMeta.number,
                                  item.startAyah,
                                  Number(e.target.value)
                                )
                              }
                              aria-label={`نهاية الآيات لسورة ${sMeta.name}`}
                              className="w-12 bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] text-center rounded-lg py-0.5 font-bold text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] border border-[var(--theme-border)]"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handleStartFocusedSession(
                                sMeta.number,
                                item.startAyah,
                                item.endAyah
                              )
                            }
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] font-bold rounded-xl text-xs shadow-xs active:scale-95 transition rwr-focus min-h-[36px]"
                          >
                            <Play className="w-3 h-3 fill-current shrink-0" />
                            <span>بدء جلسة الحفظ</span>
                          </button>

                          {selectedSurahs.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveSelectedSurah(sMeta.number)}
                              className="p-1.5 rounded-xl text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] hover:text-[#A82A2A] hover:bg-[#A82A2A]/10 transition"
                              title={`إزالة سورة ${sMeta.name} من الخطة`}
                              aria-label={`إزالة سورة ${sMeta.name} من الخطة`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* 4. لوحة التحكم التقنية الموحدة بجلسة الحفظ والتسميع (Unified Technical Control Deck) */}
            <section
              aria-label="لوحة التحكم بجلسة الحفظ والتسميع"
              className="rounded-2xl bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] p-3 sm:p-4 shadow-xs space-y-3"
            >
              {/* الصف الأول: التشغيل والتكرار + تقليب الصفحات وحجب النص للتسميع */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (isPlaying) stopPlayback();
                      else startPlayback();
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] font-bold rounded-xl text-xs shadow-sm active:scale-95 transition rwr-focus min-h-[40px]"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5 fill-current shrink-0" />
                        <span>إيقاف مؤقت</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                        <span>{currentIteration > 1 ? 'استكمال الجلسة' : 'بدء جلسة الحفظ'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={resetSession}
                    className="min-h-[40px] px-2.5 py-2 rounded-xl bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] hover:text-[var(--theme-text-heading)] dark:hover:text-[var(--theme-hero-text)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] transition rwr-focus"
                    title="إعادة ضبط عداد التكرار من البداية"
                    aria-label="إعادة ضبط الجلسة"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <div className="min-h-[40px] bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5">
                    <span className="text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] text-[11px]">التكرار:</span>
                    <strong className="text-[var(--theme-text-heading)] dark:text-[var(--theme-accent)] font-mono text-xs">
                      {toArabicDigits(currentIteration)}/{repeatLimit === 0 ? '∞' : toArabicDigits(repeatLimit)}
                    </strong>
                  </div>

                  {isPausing && (
                    <span className="text-[11px] bg-[var(--theme-hero-accent)]/20 text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] px-3 py-1.5 rounded-xl border border-[var(--theme-hero-accent)]/50 animate-pulse font-bold">
                      ردّد بصوتك ({toArabicDigits(pauseCountdown)}ث)...
                    </span>
                  )}
                </div>

                {/* التنقل بين الصفحات وزر الحجب للاختبار الغيبي */}
                <div className="flex items-center gap-1.5">
                  <div className="inline-flex items-center bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] rounded-xl border border-[var(--theme-border)] dark:border-[var(--theme-border)] p-0.5 min-h-[40px]">
                    <button
                      type="button"
                      onClick={() => handlePageSelect(selectedPage - 1)}
                      disabled={selectedPage <= 1}
                      className="p-1.5 rounded-lg text-[var(--theme-primary-text)] dark:text-[var(--theme-accent)] hover:bg-[var(--theme-surface)] dark:hover:bg-[var(--theme-hero-bg)] disabled:opacity-30 transition rwr-focus"
                      title="الصفحة السابقة"
                      aria-label="الصفحة السابقة"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>

                    <span className="text-xs font-bold font-surah-title text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] px-2.5 whitespace-nowrap">
                      ص {toArabicDigits(selectedPage)}
                    </span>

                    <button
                      type="button"
                      onClick={() => handlePageSelect(selectedPage + 1)}
                      disabled={selectedPage >= 604}
                      className="p-1.5 rounded-lg text-[var(--theme-primary-text)] dark:text-[var(--theme-accent)] hover:bg-[var(--theme-surface)] dark:hover:bg-[var(--theme-hero-bg)] disabled:opacity-30 transition rwr-focus"
                      title="الصفحة التالية"
                      aria-label="الصفحة التالية"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsTextHidden(!isTextHidden);
                      setRevealedAyahs([]);
                    }}
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition rwr-focus ${
                      isTextHidden
                        ? 'bg-[var(--theme-hero-accent)] text-[var(--theme-hero-bg)] border-[var(--theme-hero-accent)] shadow-xs'
                        : 'bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] text-[var(--theme-text-heading)] dark:text-[var(--theme-text-muted)] border-[var(--theme-border)] dark:border-[var(--theme-border)]'
                    }`}
                    title="حجب الآيات لاختبار الحفظ غيباً"
                  >
                    {isTextHidden ? <Eye className="w-3.5 h-3.5 shrink-0" /> : <EyeOff className="w-3.5 h-3.5 shrink-0" />}
                    <span>{isTextHidden ? 'كشف النص' : 'حجب للتسميع'}</span>
                  </button>
                </div>
              </div>

              {/* الصف الثاني: أسلوب العرض + القارئ الحالي */}
              <div className="pt-2.5 border-t border-[var(--theme-border)] dark:border-[var(--theme-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] text-[11px] font-bold">
                    أسلوب العرض:
                  </span>
                  <div className="inline-flex rounded-xl bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] p-1 border border-[var(--theme-border)] dark:border-[var(--theme-border)]">
                    <button
                      type="button"
                      onClick={() => setDisplayStyle('interactive')}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1.5 rwr-focus ${
                        displayStyle === 'interactive'
                          ? 'bg-[var(--theme-primary)] text-[var(--theme-hero-text)] shadow-xs'
                          : 'text-[var(--theme-text)] dark:text-[var(--theme-text-muted)]'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span>آيات تفاعلية (دون إنترنت)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDisplayStyle('image')}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1.5 rwr-focus ${
                        displayStyle === 'image'
                          ? 'bg-[var(--theme-primary)] text-[var(--theme-hero-text)] shadow-xs'
                          : 'text-[var(--theme-text)] dark:text-[var(--theme-text-muted)]'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>صفحة المصحف</span>
                    </button>
                  </div>

                  {displayStyle === 'image' && (
                    <div className="inline-flex rounded-xl bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] p-1 border border-[var(--theme-border)] dark:border-[var(--theme-border)]">
                      <button
                        type="button"
                        onClick={() => setViewMode('fit')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 ${
                          viewMode === 'fit'
                            ? 'bg-[var(--theme-hero-accent)] text-[var(--theme-hero-bg)]'
                            : 'text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)]'
                        }`}
                      >
                        <Minimize2 className="w-3 h-3" />
                        <span>ملاءمة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('scroll')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 ${
                          viewMode === 'scroll'
                            ? 'bg-[var(--theme-hero-accent)] text-[var(--theme-hero-bg)]'
                            : 'text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)]'
                        }`}
                      >
                        <Maximize2 className="w-3 h-3" />
                        <span>تكبير</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* زر سريع لعرض وتغيير القارئ */}
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] text-[11px] font-bold text-[var(--theme-text-heading)] dark:text-[var(--theme-text-muted)] hover:border-[var(--theme-primary-text)] transition"
                  title="اضغط لتغيير القارئ المعلم أو إعدادات التكرار"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[var(--theme-primary-text)] dark:text-[var(--theme-accent)] shrink-0" />
                  <span>القارئ: <strong className="text-[var(--theme-primary-text)] dark:text-[var(--theme-text)]">{selectedReciter.name}</strong></span>
                </button>
              </div>
            </section>

            {/* 5. مساحة عرض آيات الحفظ المحددة أو صفحة المصحف بكامل الارتفاع دون أي تكديس أو اقتصاص */}
            <section aria-label="نصوص الآيات المحددة للحفظ والتسميع">
              {displayStyle === 'interactive' ? (
                <div className="space-y-3">
                  {isTextHidden && (
                    <div className="bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border-2 border-[var(--theme-hero-accent)]/55 rounded-2xl p-3.5 text-xs text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] flex items-center justify-between gap-3 shadow-xs">
                      <span>
                        وضع التسميع الغيبي مفعل: اضغط على أي آية محجوبة للتحقق من صحتها بعد تسميعها، أو اضغط «كشف الكل».
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsTextHidden(false)}
                        className="px-3.5 py-1.5 rounded-xl bg-[var(--theme-primary)] text-[var(--theme-hero-text)] font-bold shrink-0"
                      >
                        كشف الكل
                      </button>
                    </div>
                  )}

                  <div className="bg-[var(--theme-surface)] dark:bg-[var(--theme-surface-alt)] border-2 border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-2xl p-4 sm:p-6 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between border-b border-[var(--theme-border)] dark:border-[var(--theme-border)] pb-3 text-xs gap-2">
                      <span className="font-bold font-surah-title text-sm sm:text-base text-[var(--theme-text-heading)] dark:text-[var(--theme-accent)]">
                        سُورَةُ {pageMeta?.surahName} — الآيات ({toArabicDigits(startAyah)}–{toArabicDigits(endAyah)})
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] font-bold">
                        عدد الآيات المعروضة: {toArabicDigits(displayedAyahs.length)} آيات
                      </span>
                    </div>

                    <div className="space-y-3 text-right">
                      {displayedAyahs.map((ayah) => {
                        const isHidden = isTextHidden && !revealedAyahs.includes(ayah.ayahNumber);

                        return (
                          <div
                            key={`${ayah.surahNumber}-${ayah.ayahNumber}`}
                            className={`p-3.5 sm:p-4 rounded-2xl border transition ${
                              isHidden
                                ? 'bg-[var(--theme-surface)]/70 dark:bg-[var(--theme-surface)]/60 border-[var(--theme-hero-accent)]/55 cursor-pointer hover:border-[var(--theme-primary-text)]'
                                : 'bg-[var(--theme-bg)]/60 dark:bg-[var(--theme-surface)]/35 border-[var(--theme-border)] dark:border-[var(--theme-border)]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-hero-text)] text-[11px] font-bold font-mono">
                                الآية {toArabicDigits(ayah.ayahNumber)}
                              </span>
                              {isTextHidden && (
                                <button
                                  type="button"
                                  aria-label={isHidden ? `كشف الآية ${ayah.ayahNumber} للتحقق` : `إخفاء الآية ${ayah.ayahNumber}`}
                                  aria-expanded={!isHidden}
                                  onClick={() => toggleRevealSingleAyah(ayah.ayahNumber)}
                                  className="min-h-12 px-3 rounded-lg text-[11px] text-[var(--theme-primary-text)] dark:text-[var(--theme-accent)] font-semibold cursor-pointer"
                                >
                                  {isHidden ? 'اضغط لكشف الآية والتحقق' : 'تم الكشف (اضغط للإخفاء)'}
                                </button>
                              )}
                            </div>

                            {isHidden ? (
                              <div className="py-4 text-center text-xs font-semibold text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] rounded-xl border border-dashed border-[var(--theme-border)] dark:border-[var(--theme-border)]">
                                ﴿ •••••••• سَمِّعِ الآيَةَ الكَرِيمَةَ غَيْباً ثُمَّ اضْغَطْ لِلتَّحَقُّقِ •••••••• ﴾
                              </div>
                            ) : (
                              <p className="font-quran font-bold text-2xl sm:text-3xl text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] leading-[2.2] select-text break-words">
                                {ayah.text} ﴿{toArabicDigits(ayah.ayahNumber)}﴾
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : isTextHidden ? (
                <div className="w-full max-w-md mx-auto my-6 bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border-2 border-[var(--theme-hero-accent)]/55 rounded-2xl flex flex-col items-center justify-center p-6 text-center space-y-3 shadow-xl">
                  <div className="w-14 h-14 rounded-2xl bg-[var(--theme-primary)] flex items-center justify-center text-[var(--theme-hero-text)]">
                    <EyeOff className="w-7 h-7 text-[var(--theme-hero-accent)]" />
                  </div>
                  <h3 className="font-bold text-lg text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-surah-title">
                    وضع اختبار الحفظ غيباً مفعل
                  </h3>
                  <p className="text-xs text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] max-w-xs leading-relaxed">
                    الصفحة محجوبة الآن لمساعدتك على استحضار الآيات من حفظك ومراجعتها مع الاستماع المتكرر.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsTextHidden(false)}
                    className="px-5 py-2.5 bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] font-bold text-xs rounded-xl shadow-xs transition rwr-focus"
                  >
                    كشف الصفحة والتأكد من الحفظ
                  </button>
                </div>
              ) : imageUrl ? (
                <div className="w-full flex items-center justify-center py-2">
                  <div
                    className={
                      viewMode === 'fit'
                        ? 'relative inline-block max-w-full rounded-2xl shadow-xl border-2 border-[var(--theme-hero-accent)]/55 overflow-hidden'
                        : 'relative w-full max-w-lg rounded-2xl shadow-xl border-2 border-[var(--theme-hero-accent)]/55 overflow-hidden'
                    }
                    style={{ backgroundColor: memorizationPaperColor }}
                  >
                    <img
                      src={imageUrl}
                      alt={`مصحف المدينة - صفحة ${selectedPage}`}
                      style={{
                        filter: memorizationIsNight
                          ? memorizationInkPreset.nightImageFilter
                          : memorizationInkPreset.dayImageFilter,
                        mixBlendMode: memorizationIsNight ? 'normal' : 'multiply'
                      }}
                      className={
                        viewMode === 'fit'
                          ? 'max-h-[75vh] max-w-full w-auto h-auto block object-contain'
                          : 'w-full h-auto block object-contain'
                      }
                    />
                    {memorizationOrnamentOutline && (
                      <MushafOrnamentOutlineImage src={imageUrl} />
                    )}
                  </div>
                </div>
              ) : (
                <div className="w-full max-w-2xl mx-auto py-2 space-y-3">
                  <p className="text-xs font-semibold text-center" style={{ color: 'var(--theme-text-muted)' }}>
                    عرض نصي بالرسم العثماني من نص المصحف المحلي.
                  </p>
                  <div className="rounded-2xl border-2 border-[var(--theme-hero-accent)]/55 bg-[var(--theme-surface)] shadow-xl p-5 space-y-4">
                    {displayedAyahs.map((ayah) => (
                      <p
                        key={ayah.ayahNumber}
                        className="font-quran font-bold text-2xl sm:text-3xl text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] leading-[2.2] select-text break-words"
                      >
                        {ayah.text} ﴿{toArabicDigits(ayah.ayahNumber)}﴾
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* 6. تذييل الصفحة */}
      <footer className="mt-auto border-t border-[var(--theme-border)] dark:border-[var(--theme-border)] bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] px-3 sm:px-6 py-3.5 text-xs text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] shrink-0">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs truncate">
            <BookOpen className="w-3.5 h-3.5 text-[var(--theme-primary-text)] dark:text-[var(--theme-accent)] shrink-0" />
            <span className="truncate">
              القارئ المعتمد للجلسة: <strong className="text-[var(--theme-text-heading)] dark:text-[var(--theme-text)]">{selectedReciter.name}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            {activeTab === 'plans' && (
              <button
                type="button"
                onClick={() => handleStartFocusedSession()}
                className="px-4 py-2 bg-[var(--theme-hero-accent)] hover:bg-[var(--theme-hero-accent)] hover:brightness-110 text-[var(--theme-hero-bg)] rounded-xl text-xs font-bold transition shadow-xs rwr-focus min-h-[38px] flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                <span>بدء جلسة الحفظ</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                stopPlayback();
                onClose();
              }}
              className="px-5 py-2 bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] rounded-xl text-xs font-bold transition shadow-xs rwr-focus min-h-[38px]"
            >
              حفظ والعودة
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};


