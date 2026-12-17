import { useState, useEffect, useRef, useCallback } from 'react';
import { SURAHS_LIST } from '../data/quranData';
import {
  unifiedAudioEngine,
  AudioResumeState,
  SleepTimerState,
  SLEEP_TIMER_CHANGED_EVENT,
  SLEEP_TIMER_EXPIRED_EVENT,
} from '../utils/unifiedAudioEngine';
import {
  RECITERS_LIST,
  getSurahAudioUrl,
  getReciterAyahOrSurahAudioUrl,
  getMp3QuranSurahAudioUrl,
  getRecitationRoute
} from '../data/recitersData';
import { Reciter } from '../types';
import { toArabicDigits } from '../utils/arabicNumbers';
import { PageAyah } from './mushafData';
import { addListeningHistoryItem } from '../repositories/listeningHistoryRepository';
import {
  AyahTiming,
  ayahAtTime,
  fetchSurahAyahTimings,
  timingForAyah,
} from '../utils/ayahTimings';

// الخطوة 24 المرحلة السابعة أولها: خطاف صوت المصحف مستخرج حرفياً من
// MushafView دون تغيير سلوك أو أسماء خصائص أو مفاتيح تخزين أو أحداث.
// محرك الصوت الموحد مفرد على مستوى الوحدة يستورد من موضعه فلا يتكرر.
// التبعيات التي تعرّف في الأب بعد موضع استدعاء الخطاف (التنبيه والتنقل
// والسورة الحالية) تمرر بمراجع يحدّثها الأب كل عرض، فيبقى ترتيب
// الخطافات والتأثيرات كما كان قبل الاستخراج.
export type MushafGoToPage = (
  newPage: number,
  targetAyahNumInSurah?: number,
  targetSurahNum?: number,
  targetPosition?: 'first' | 'last'
) => void;

export interface UseMushafAudioOptions {
  selectedReciterId?: string;
  onReciterChange?: (reciter: Reciter) => void;
  openRecitersSignal?: number;
  onOpenRecitersSignalHandled?: () => void;
  playSignal?: number;
  onPlaySignalHandled?: () => void;
  currentPage: number;
  pageAyahs: PageAyah[];
  pageAyahsPageNum: number;
  autoPlayNextPage: boolean;
  selectedAyah: PageAyah | null;
  setSelectedAyah: (ayah: PageAyah | null) => void;
  setIsPlayUntilOpen: (open: boolean) => void;
  /** بدء التلاوة يغلق ورقة الآية بسلاسة فيظهر شريط المشغل بزر إيقاف الاستماع */
  onPlaybackStart?: () => void;
  showToastRef: { current: (msg: string) => void };
  goToPageRef: { current: MushafGoToPage };
  currentSurahRef: { current: { number: number; name: string } };
}

export function useMushafAudio({
  selectedReciterId,
  onReciterChange,
  openRecitersSignal = 0,
  onOpenRecitersSignalHandled,
  playSignal = 0,
  onPlaySignalHandled,
  currentPage,
  pageAyahs,
  pageAyahsPageNum,
  autoPlayNextPage,
  selectedAyah,
  setSelectedAyah,
  setIsPlayUntilOpen,
  onPlaybackStart,
  showToastRef,
  goToPageRef,
  currentSurahRef,
}: UseMushafAudioOptions) {
  const showToast = (msg: string) => showToastRef.current(msg);
  const goToPage: MushafGoToPage = (...args) => goToPageRef.current(...args);

  // Play Until (تشغيل إلى آية محددة) State
  const [playUntilEndAyahNum, setPlayUntilEndAyahNum] = useState<number>(1);
  const [playRangeRepeatCount, setPlayRangeRepeatCount] = useState<number>(1);
  const [isRangePlaying, setIsRangePlaying] = useState<boolean>(false);
  const playRangeQueueRef = useRef<PageAyah[]>([]);
  const playRangeIndexRef = useRef<number>(0);
  const playRangeRemainingRepeatsRef = useRef<number>(1);
  const pendingAutoPlayPageRef = useRef<number | null>(null);

  // Audio & Reciter State
  const [isAudioRecitersOpen, setIsAudioRecitersOpen] = useState(false);
  const [selectedReciter, setSelectedReciter] = useState<Reciter>(
    () =>
      RECITERS_LIST.find((r) => r.id === selectedReciterId) || RECITERS_LIST[0]
  );
  // اعتماد قارئ: حالة المصحف والحالة العامة المحفوظة معاً
  const selectReciter = useCallback(
    (reciter: Reciter) => {
      setSelectedReciter(reciter);
      onReciterChange?.(reciter);
    },
    [onReciterChange]
  );
  // تزامن إذا اعتُمد قارئ من مساحة المستخدم أثناء بقاء المصحف مركباً
  useEffect(() => {
    if (selectedReciterId && selectedReciterId !== selectedReciter.id) {
      const matching = RECITERS_LIST.find((r) => r.id === selectedReciterId);
      if (matching) setSelectedReciter(matching);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedReciterId]);
  // فتح مكتبة القراء بإشارة خارجية، مرة واحدة ثم تُستهلك
  useEffect(() => {
    if (openRecitersSignal > 0) {
      setIsAudioRecitersOpen(true);
      onOpenRecitersSignalHandled?.();
    }
  }, [openRecitersSignal, onOpenRecitersSignalHandled]);
  const [isPlayingAyahAudio, setIsPlayingAyahAudio] = useState(false);
  const [playingAyahNumber, setPlayingAyahNumber] = useState<number | null>(null);
  // طلب تشغيل آية أحدث يلغي أي جلب توقيتات سابق لم يكتمل بعد
  const playRequestTokenRef = useRef(0);
  const rangeActiveRef = useRef(false);
  useEffect(() => {
    rangeActiveRef.current = isRangePlaying;
  }, [isRangePlaying]);
  const handleAyahEndedRef = useRef<() => void>(() => {});
  // فريد شريط الصوت القديم منقولاً إلى المحرك الموحد وواجهة المشغل (الخطوة 23)
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [hasAudioTrack, setHasAudioTrack] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(() => unifiedAudioEngine.getPlaybackRate());
  const [sleepTimer, setSleepTimer] = useState<SleepTimerState>(() => unifiedAudioEngine.getSleepTimerState());
  const [isSleepMenuOpen, setIsSleepMenuOpen] = useState(false);
  const [customSleepMinutes, setCustomSleepMinutes] = useState('');
  const [repeatTrack, setRepeatTrack] = useState(() => unifiedAudioEngine.getRepeatTrack());
  useEffect(() => {
    const syncSleep = () => setSleepTimer(unifiedAudioEngine.getSleepTimerState());
    const onExpired = () => {
      syncSleep();
      setIsPlayingAyahAudio(false);
      showToast('انتهى مؤقت النوم، أُوقف الصوت وحُفظ موضع الاستئناف');
    };
    window.addEventListener(SLEEP_TIMER_CHANGED_EVENT, syncSleep);
    window.addEventListener(SLEEP_TIMER_EXPIRED_EVENT, onExpired);
    return () => {
      window.removeEventListener(SLEEP_TIMER_CHANGED_EVENT, syncSleep);
      window.removeEventListener(SLEEP_TIMER_EXPIRED_EVENT, onExpired);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Play single Ayah or Range of Ayahs
  const handlePlayAyahAudio = (ayah: PageAyah, customReciter?: Reciter, keepRange = false) => {
    const reciterToUse = customReciter || selectedReciter;
    if (!keepRange) {
      setIsRangePlaying(false);
    }

    if (
      isPlayingAyahAudio &&
      playingAyahNumber === ayah.number &&
      !customReciter &&
      !keepRange
    ) {
      playRequestTokenRef.current += 1;
      pendingAutoPlayPageRef.current = null;
      unifiedAudioEngine.stopSection('mushaf-ayah');
      setIsPlayingAyahAudio(false);
      return;
    }
    const requestToken = ++playRequestTokenRef.current;

    if (
      !reciterToUse.everyAyahFolder &&
      reciterToUse.surahNumbers &&
      !reciterToUse.surahNumbers.includes(ayah.surah.number)
    ) {
      showToast(`سورة ${ayah.surah.name} غير متوفرة في تسجيل ${reciterToUse.name}، اختر قارئاً آخر`);
      setIsPlayingAyahAudio(false);
      return;
    }
    const currentRouteUrl = getReciterAyahOrSurahAudioUrl(
      reciterToUse,
      ayah.surah.number,
      ayah.numberInSurah
    );
    // مسار MP3Quran إضافة صريحة بجانب الحالي، لا بديل يلغيه:
    // يقرأ التفضيل عند كل ضغطة، وغياب توقيتاته يرجع معلناً
    // إلى ملف الآية الحالي حيث وجد.
    const mp3QuranAdditionUrl =
      getRecitationRoute() === 'mp3quran-addition'
        ? getMp3QuranSurahAudioUrl(reciterToUse, ayah.surah.number)
        : null;
    setPlayingAyahNumber(ayah.number);
    setIsPlayingAyahAudio(true);
    setHasAudioTrack(true);
    onPlaybackStart?.();

    const currentIdxInPage = pageAyahs.findIndex(
      (a) => a.surah.number === ayah.surah.number && a.numberInSurah === ayah.numberInSurah
    );

    // قارئ ملف السورة الكاملة: البدء من الآية المضغوطة يكون بتقديم
    // موضع الصوت لبدايتها بتوقيتات MP3Quran الموثقة، لا بتشغيل
    // الملف من أوله وتسميته آية. غياب التوقيتات يعلن صراحة.
    const startPlayback = async () => {
      let timings: AyahTiming[] | null = null;
      let startAtSeconds = 0;
      let startsAtAyah = Boolean(reciterToUse.everyAyahFolder);
      let audioUrl = currentRouteUrl;
      let usedMp3QuranAddition = false;
      if (!reciterToUse.everyAyahFolder || mp3QuranAdditionUrl) {
        timings = await fetchSurahAyahTimings(reciterToUse.server, ayah.surah.number);
        if (playRequestTokenRef.current !== requestToken) return;
        const timing = timingForAyah(timings, ayah.numberInSurah);
        if (timing || ayah.numberInSurah === 1) {
          if (mp3QuranAdditionUrl) {
            audioUrl = mp3QuranAdditionUrl;
            usedMp3QuranAddition = true;
          }
          startAtSeconds = timing?.startSeconds ?? 0;
          startsAtAyah = true;
        } else if (mp3QuranAdditionUrl && reciterToUse.everyAyahFolder) {
          // الإضافة لا تسقط الحالي: بلا توقيتات MP3Quran موثقة
          // لهذه الآية يبقى ملف الآية الحالي هو المشغَّل، معلناً.
          timings = null;
          showToast(
            `لا توقيتات MP3Quran موثقة لآية ${ayah.surah.name} ${toArabicDigits(ayah.numberInSurah)} بصوت ${reciterToUse.name}، فبقي المسار الحالي كما هو`
          );
          startsAtAyah = true;
        } else if (ayah.numberInSurah > 1) {
          showToast(
            `لا توقيتات آيات موثقة لسورة ${ayah.surah.name} بصوت ${reciterToUse.name}، فستبدأ التلاوة من أول السورة لا من الآية ${toArabicDigits(ayah.numberInSurah)}`
          );
        } else {
          startsAtAyah = true;
        }
      }

    unifiedAudioEngine.playTrack(
      {
        id: `mushaf-ayah-${ayah.surah.number}-${ayah.numberInSurah}-${reciterToUse.id}`,
        section: 'mushaf-ayah',
        title: startsAtAyah
          ? `${ayah.surah.name} — آية ${toArabicDigits(ayah.numberInSurah)}${usedMp3QuranAddition ? ' · MP3Quran' : ''}`
          : `سورة ${ayah.surah.name}`,
        reciterName: reciterToUse.name,
        reciterId: reciterToUse.id,
        surahNumber: ayah.surah.number,
        ayahNumber: ayah.numberInSurah,
        pageNumber: currentPage,
        trackKind: usedMp3QuranAddition || !reciterToUse.everyAyahFolder ? 'surah' : 'ayah',
        startAtSeconds,
        // لا تُسجَّل الصفحة مستمعة إلا باكتمال آياتها كلها فعلياً في المحرك
        ayahsOnPageCount: currentIdxInPage >= 0 ? pageAyahs.length : undefined,
        surahOrDhikrName: ayah.surah.name,
        primaryUrl: audioUrl
      },
      {
        onPlay: () => {
          setIsPlayingAyahAudio(true);
          // سجل الاستماع يُكتب عند بدء التشغيل الفعلي، لا عند الضغط فقط
          if (!keepRange) {
            addListeningHistoryItem({
              reciterId: reciterToUse.id,
              reciterName: reciterToUse.name,
              surahNumber: ayah.surah.number,
              surahName: ayah.surah.name,
              ayahNumber: ayah.numberInSurah,
              ayahRange: `آية ${toArabicDigits(ayah.numberInSurah)}`,
              pageNumber: currentPage
            });
          }
        },
        onPause: () => setIsPlayingAyahAudio(false),
        onTimeUpdate: (cur, dur) => {
          setAudioCurrentTime(cur);
          setAudioDuration(dur);
          setHasAudioTrack(true);
          if (!timings) return;
          // نطاق «تشغيل إلى» بملف سورة: الوقوف عند نهاية آخر آية
          // في النطاق لا عند نهاية ملف السورة كله
          if (rangeActiveRef.current && playRangeQueueRef.current.length > 0) {
            const lastInRange = playRangeQueueRef.current[playRangeQueueRef.current.length - 1];
            const rangeEnd = timingForAyah(timings, lastInRange.numberInSurah);
            if (rangeEnd && cur >= rangeEnd.endSeconds) {
              if (playRangeRemainingRepeatsRef.current > 1) {
                playRangeRemainingRepeatsRef.current -= 1;
                playRangeIndexRef.current = 0;
                const firstInRange = playRangeQueueRef.current[0];
                setSelectedAyah(firstInRange);
                handlePlayAyahAudio(firstInRange, reciterToUse, true);
              } else {
                rangeActiveRef.current = false;
                setIsRangePlaying(false);
                unifiedAudioEngine.stopSection('mushaf-ayah');
                setIsPlayingAyahAudio(false);
              }
              return;
            }
          }
          // الآية الجارية تتبع موضع الصوت داخل ملف السورة
          const currentInSurah = ayahAtTime(timings, cur);
          if (currentInSurah && currentInSurah !== ayah.numberInSurah) {
            const onPage = pageAyahs.find(
              (a) => a.surah.number === ayah.surah.number && a.numberInSurah === currentInSurah
            );
            if (onPage) {
              setPlayingAyahNumber(onPage.number);
              setSelectedAyah(onPage);
            }
          }
        },
        onLoadedMetadata: (dur) => setAudioDuration(dur),
        onEnded: () => handleAyahEndedRef.current(),
        onNext: () => {
          if (currentIdxInPage >= 0 && currentIdxInPage < pageAyahs.length - 1) {
            const nextAyah = pageAyahs[currentIdxInPage + 1];
            setSelectedAyah(nextAyah);
            handlePlayAyahAudio(nextAyah, reciterToUse, keepRange);
          } else {
            const nextSurahNum = Math.min(114, ayah.surah.number + 1);
            const nextSurahMeta = SURAHS_LIST.find((s) => s.number === nextSurahNum);
            if (
              nextSurahMeta &&
              nextSurahNum !== ayah.surah.number &&
              (!reciterToUse.surahNumbers || reciterToUse.surahNumbers.includes(nextSurahNum))
            ) {
              const nextSurahUrl = getSurahAudioUrl(reciterToUse.server, nextSurahNum);
              unifiedAudioEngine.playTrack(
                {
                  id: `mushaf-surah-${nextSurahNum}-${reciterToUse.id}`,
                  section: 'mushaf-ayah',
                  title: `سورة ${nextSurahMeta.name}`,
                  reciterName: reciterToUse.name,
                  reciterId: reciterToUse.id,
                  surahNumber: nextSurahNum,
                  pageNumber: nextSurahMeta.pageStart,
                  trackKind: 'surah',
                  surahOrDhikrName: nextSurahMeta.name,
                  primaryUrl: nextSurahUrl
                },
                {
                  onPlay: () => setIsPlayingAyahAudio(true),
                  onPause: () => setIsPlayingAyahAudio(false),
        onTimeUpdate: (cur, dur) => { setAudioCurrentTime(cur); setAudioDuration(dur); setHasAudioTrack(true); },
        onLoadedMetadata: (dur) => setAudioDuration(dur),
                  onEnded: () => setIsPlayingAyahAudio(false),
                  onSectionPreempted: () => setIsPlayingAyahAudio(false)
                }
              );
            }
          }
        },
        onPrev: () => {
          if (currentIdxInPage > 0) {
            const prevAyah = pageAyahs[currentIdxInPage - 1];
            setSelectedAyah(prevAyah);
            handlePlayAyahAudio(prevAyah, reciterToUse, keepRange);
          } else {
            unifiedAudioEngine.seekTo(startAtSeconds);
          }
        },
        onError: () => {
          setIsPlayingAyahAudio(false);
          setIsRangePlaying(false);
          showToast('تعذّر تشغيل المقطع الصوتي حالياً، يرجى المحاولة مرة أخرى');
        },
        onSectionPreempted: () => {
          setIsPlayingAyahAudio(false);
          setIsRangePlaying(false);
        }
      }
    );
    };
    void startPlayback();
  };

  // بدء تلاوة أول آية في الصفحة بإشارة خارجية (مساحة المستخدم)،
  // مرة واحدة بعد تحميل آيات الصفحة ثم تُستهلك الإشارة
  useEffect(() => {
    if (
      playSignal > 0 &&
      pageAyahsPageNum === currentPage &&
      pageAyahs.length > 0
    ) {
      onPlaySignalHandled?.();
      handlePlayAyahAudio(pageAyahs[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playSignal, pageAyahs, pageAyahsPageNum, currentPage]);

  const handleAyahAudioEnded = () => {
    const sleep = unifiedAudioEngine.getSleepTimerState();
    const endedAyah = pageAyahs.find((a) => a.number === playingAyahNumber);
    if (
      sleep.mode === 'end_of_surah' && endedAyah &&
      endedAyah.surah.number === sleep.targetSurahNumber &&
      endedAyah.numberInSurah >= (SURAHS_LIST.find((x) => x.number === endedAyah.surah.number)?.numberOfAyahs || 0)
    ) {
      unifiedAudioEngine.expireSleepTimer();
      setIsRangePlaying(false);
      setIsPlayingAyahAudio(false);
      return;
    }
    if (isRangePlaying && playRangeQueueRef.current.length > 0) {
      const nextIndex = playRangeIndexRef.current + 1;
      if (nextIndex < playRangeQueueRef.current.length) {
        playRangeIndexRef.current = nextIndex;
        const nextAyah = playRangeQueueRef.current[nextIndex];
        setSelectedAyah(nextAyah);
        handlePlayAyahAudio(nextAyah, undefined, true);
        return;
      } else if (playRangeRemainingRepeatsRef.current > 1) {
        playRangeRemainingRepeatsRef.current -= 1;
        playRangeIndexRef.current = 0;
        const firstAyah = playRangeQueueRef.current[0];
        setSelectedAyah(firstAyah);
        handlePlayAyahAudio(firstAyah, undefined, true);
        return;
      }
    }
    // التلاوة التلقائية للصفحة التالية: عند انتهاء آخر آية في الصفحة
    // بملفات آية مفردة، ينتقل للصفحة التالية ويبدأ أول آياتها فور تحميلها
    if (
      autoPlayNextPage &&
      endedAyah &&
      selectedReciter.everyAyahFolder &&
      pageAyahs.length > 0 &&
      endedAyah.number === pageAyahs[pageAyahs.length - 1].number &&
      currentPage < 604
    ) {
      const nextPage = currentPage + 1;
      goToPage(nextPage, undefined, undefined, 'first');
      pendingAutoPlayPageRef.current = nextPage;
      return;
    }
    setIsRangePlaying(false);
    setIsPlayingAyahAudio(false);
  };
  handleAyahEndedRef.current = handleAyahAudioEnded;

  useEffect(() => {
    const pending = pendingAutoPlayPageRef.current;
    if (pending === null) return;
    if (pending === currentPage && pageAyahsPageNum === currentPage && pageAyahs.length > 0) {
      pendingAutoPlayPageRef.current = null;
      handlePlayAyahAudio(pageAyahs[0], undefined, true);
    } else if (pending !== currentPage && pageAyahsPageNum === currentPage) {
      // تنقل يدوي بعيداً عن الصفحة المنتظرة يلغي التشغيل التلقائي
      pendingAutoPlayPageRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, pageAyahs, pageAyahsPageNum]);

  const handleResumeAudio = (state: AudioResumeState) => {
    const reciter = RECITERS_LIST.find((r) => r.id === state.reciterId);
    if (!reciter) { showToast('القارئ المحفوظ غير موجود في كتالوج القراء الحالي'); return; }
    if (reciter.surahNumbers && !reciter.surahNumbers.includes(state.surahNumber)) {
      showToast(`هذه السورة غير متوفرة في تسجيل ${reciter.name}، اختر قارئاً آخر`);
      return;
    }
    selectReciter(reciter);
    goToPage(state.pageNumber, state.ayahNumber, state.surahNumber);
    const url = state.trackKind === 'ayah' && state.ayahNumber
      ? getReciterAyahOrSurahAudioUrl(reciter, state.surahNumber, state.ayahNumber)
      : getSurahAudioUrl(reciter.server, state.surahNumber);
    setHasAudioTrack(true);
    setIsPlayingAyahAudio(true);
    unifiedAudioEngine.setPlaybackRate(state.playbackSpeed);
    setPlaybackSpeed(unifiedAudioEngine.getPlaybackRate());
    unifiedAudioEngine.playTrack(
      {
        id: `mushaf-resume-${state.surahNumber}-${reciter.id}`,
        section: 'mushaf-ayah',
        title: `سورة ${state.surahName}`,
        reciterName: reciter.name,
        reciterId: reciter.id,
        surahNumber: state.surahNumber,
        ayahNumber: state.ayahNumber,
        pageNumber: state.pageNumber,
        trackKind: state.trackKind === 'ayah' ? 'ayah' : 'surah',
        startAtSeconds: state.currentTime,
        surahOrDhikrName: state.surahName,
        primaryUrl: url
      },
      {
        onPlay: () => setIsPlayingAyahAudio(true),
        onPause: () => setIsPlayingAyahAudio(false),
        onTimeUpdate: (cur, dur) => { setAudioCurrentTime(cur); setAudioDuration(dur); },
        onLoadedMetadata: (dur) => setAudioDuration(dur),
        onEnded: () => { setIsPlayingAyahAudio(false); setHasAudioTrack(false); },
        onError: () => { setIsPlayingAyahAudio(false); showToast('تعذّر استئناف التلاوة حالياً'); },
        onSectionPreempted: () => setIsPlayingAyahAudio(false)
      }
    );
  };

  const handleStartPlayUntil = () => {
    if (!selectedAyah || pageAyahs.length === 0) return;
    const sameSurahAyahs = pageAyahs.filter(
      (a) =>
        a.surah.number === selectedAyah.surah.number &&
        a.numberInSurah >= selectedAyah.numberInSurah &&
        a.numberInSurah <= playUntilEndAyahNum
    );
    const queue = sameSurahAyahs.length > 0 ? sameSurahAyahs : [selectedAyah];
    const startRange = () => {
      playRangeQueueRef.current = queue;
      playRangeIndexRef.current = 0;
      playRangeRemainingRepeatsRef.current = playRangeRepeatCount;
      rangeActiveRef.current = true;
      setIsRangePlaying(true);
      setIsPlayUntilOpen(false);
      handlePlayAyahAudio(queue[0], undefined, true);
      showToast(
        `تشغيل من ${selectedAyah.surah.name}: ${toArabicDigits(
          queue[0].numberInSurah
        )} إلى ${toArabicDigits(queue[queue.length - 1].numberInSurah)}`
      );
    };
    // ملفات آية مفردة في المسار الحالي: النطاق والتكرار آية آية.
    // وفي إضافة MP3Quran يُحدّ النطاق بتوقيتات ملف السورة،
    // فإن غابت بقي نطاق المسار الحالي معلناً لا مكسوراً.
    if (
      selectedReciter.everyAyahFolder &&
      getRecitationRoute() !== 'mp3quran-addition'
    ) {
      startRange();
      return;
    }
    // ملف سورة كامل: النطاق لا يُحدّ إلا بتوقيتات آيات موثقة.
    // بلا توقيتات كان النطاق مكسوراً صامتاً يعيد السورة كاملة
    // لكل آية في القائمة؛ الآن يُعلن صراحة وتُشغَّل السورة مرة
    // واحدة من أولها بلا نطاق ولا تكرار نطاق.
    void (async () => {
      const timings = await fetchSurahAyahTimings(
        selectedReciter.server,
        selectedAyah.surah.number
      );
      const first = timingForAyah(timings, queue[0].numberInSurah);
      const last = timingForAyah(
        timings,
        queue[queue.length - 1].numberInSurah
      );
      if (first && last) {
        startRange();
        return;
      }
      if (selectedReciter.everyAyahFolder) {
        showToast(
          `لا توقيتات MP3Quran موثقة لنطاق ${selectedAyah.surah.name} بصوت ${selectedReciter.name}، فبقي نطاق المسار الحالي كما هو`
        );
        startRange();
        return;
      }
      playRangeQueueRef.current = [];
      playRangeIndexRef.current = 0;
      playRangeRemainingRepeatsRef.current = 1;
      rangeActiveRef.current = false;
      setIsRangePlaying(false);
      setIsPlayUntilOpen(false);
      showToast(
        `لا توقيتات آيات موثقة لسورة ${selectedAyah.surah.name} بصوت ${selectedReciter.name}، فلا يمكن تحديد نطاق الآيات أو تكراره؛ ستُشغَّل السورة مرة واحدة من أولها`
      );
      handlePlayAyahAudio(queue[0], undefined, false);
    })();
  };

  const handleSelectReciterFromSheet = (r: Reciter) => {
    const currentSurahNumber = currentSurahRef.current.number;
    const currentSurahName = currentSurahRef.current.name;
  selectReciter(r);
  const targetAyah = selectedAyah || (pageAyahs.length > 0 ? pageAyahs[0] : null);
  if (targetAyah) {
    if (!selectedAyah) setSelectedAyah(targetAyah);
    handlePlayAyahAudio(targetAyah, r);
  } else {
    const playSurahByNumber = (surahNum: number) => {
      const clampedSurah = Math.max(1, Math.min(114, surahNum));
      if (r.surahNumbers && !r.surahNumbers.includes(clampedSurah)) {
        setIsPlayingAyahAudio(false);
        showToast(`هذه السورة غير متوفرة في تسجيل ${r.name}، اختر قارئاً آخر`);
        return;
      }
      const surahMeta = SURAHS_LIST.find((s) => s.number === clampedSurah);
      const surahNameLabel = surahMeta?.name || currentSurahName;
      const surahUrl = getSurahAudioUrl(r.server, clampedSurah);
      setIsPlayingAyahAudio(true);
      unifiedAudioEngine.playTrack(
        {
          id: `mushaf-surah-${clampedSurah}-${r.id}`,
          section: 'mushaf-ayah',
          title: `سورة ${surahNameLabel}`,
          reciterName: r.name,
          reciterId: r.id,
          surahNumber: clampedSurah,
          pageNumber: surahMeta?.pageStart || currentPage,
          trackKind: 'surah',
          surahOrDhikrName: surahNameLabel,
          primaryUrl: surahUrl
        },
        {
          onPlay: () => {
            setIsPlayingAyahAudio(true);
            addListeningHistoryItem({
              reciterId: r.id,
              reciterName: r.name,
              surahNumber: clampedSurah,
              surahName: surahNameLabel,
              pageNumber:
                clampedSurah === currentSurahNumber ? currentPage : undefined
            });
          },
          onPause: () => setIsPlayingAyahAudio(false),
onTimeUpdate: (cur, dur) => { setAudioCurrentTime(cur); setAudioDuration(dur); setHasAudioTrack(true); },
onLoadedMetadata: (dur) => setAudioDuration(dur),
          onEnded: () => {
            if (clampedSurah < 114) {
              playSurahByNumber(clampedSurah + 1);
            } else {
              setIsPlayingAyahAudio(false);
            }
          },
          onNext: () => {
            if (clampedSurah < 114) playSurahByNumber(clampedSurah + 1);
          },
          onPrev: () => {
            if (clampedSurah > 1) playSurahByNumber(clampedSurah - 1);
            else unifiedAudioEngine.seekTo(0);
          },
          onError: () => setIsPlayingAyahAudio(false),
          onSectionPreempted: () => setIsPlayingAyahAudio(false)
        }
      );
    };
    playSurahByNumber(currentSurahNumber);
  }
  showToast(`جاري التلاوة بصوت القارئ: ${r.name}`);
  };

  const handleTogglePlayFromSheet = () => {
  if (isPlayingAyahAudio) {
    unifiedAudioEngine.stopSection('mushaf-ayah');
    setIsPlayingAyahAudio(false);
    return;
  }
  const targetAyah = selectedAyah || (pageAyahs.length > 0 ? pageAyahs[0] : null);
  if (targetAyah) {
    handlePlayAyahAudio(targetAyah);
  }
  };

  // زر «إيقاف الاستماع» الواضح في شريط المشغل (2026-12-17):
  // يوقف التلاوة فعلاً مع حفظ موضعها، وضغطة ثانية تستأنف
  // من الموضع نفسه، وإن لم يبق مقطع نشط بدأ من الآية
  // المختارة أو أول آية في الصفحة
  const handleToggleListening = () => {
    if (isPlayingAyahAudio || unifiedAudioEngine.isPlaying()) {
      unifiedAudioEngine.pause();
      setIsPlayingAyahAudio(false);
      return;
    }
    if (unifiedAudioEngine.getActiveTrack()) {
      unifiedAudioEngine.resume();
      setIsPlayingAyahAudio(true);
      return;
    }
    const targetAyah = selectedAyah || (pageAyahs.length > 0 ? pageAyahs[0] : null);
    if (targetAyah) handlePlayAyahAudio(targetAyah);
  };

  return {
    playUntilEndAyahNum,
    setPlayUntilEndAyahNum,
    playRangeRepeatCount,
    setPlayRangeRepeatCount,
    isRangePlaying,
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
    handleTogglePlayFromSheet,
    handleToggleListening,
  };
}
