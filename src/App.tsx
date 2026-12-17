import { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { Sun, Moon, Palette, Check } from 'lucide-react';
import { getLastViewedPage, saveLastViewedPage } from './utils/quranStorage';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useBackHandler } from './hooks/useBackHandler';
import { BACK_PRIORITY } from './utils/accessibility';
import {
  COLOR_THEMES,
  ColorThemeId,
  getSavedColorTheme,
  saveColorTheme,
  getSavedNightMode,
  saveNightMode,
  applyThemeToDocument,
} from './utils/themeSystem';
import {
  POPULAR_CITIES,
  LocationCity,
  CalculationMethodId,
  AsrMethodId,
  calculatePrayerTimes,
  formatTime12HourAr,
  resolveCityTimeZone,
} from './utils/prayerTimes';
import {
  PrayerKey,
  AdhanConfig,
  getAdhanConfig,
  resolveAdhanVoiceForPrayer,
  playAdhanPreview,
  stopAdhanPreview,
  precacheAdhanVoice,
} from './utils/adhanManager';
import { HadithBookId } from './data/canonicalHadiths';
import { Dashboard } from './components/Dashboard';
import type { ShareCardCategory } from './components/ShareStudioModal';
// سلاسة التنقل (2026-12-17): الشاشات الثانوية والنوافذ لا تُحلَّل
// مع حزمة الفتح؛ المصحف والرئيسية فقط في المسار الحرج، والباقي
// يُجلب عند أول فتحه ثم يُهيَّأ خاملاً واحداً واحداً بعد الإقلاع
// فلا يتجمد الفتح ولا يتأخر التنقل بعدها. لا حذف لأي شاشة.
const AzkarView = lazy(() => import('./components/AzkarView').then((m) => ({ default: m.AzkarView })));
const SeerahView = lazy(() => import('./components/SeerahView').then((m) => ({ default: m.SeerahView })));
const QiblaView = lazy(() => import('./components/QiblaView').then((m) => ({ default: m.QiblaView })));
// فصل المعلّق عن التوزيع: شاشة الكتاب تعرض متون الحزم
// المرخصة وحدها؛ مكوّن الكتب القديمة بدرجاتها باقٍ في الكود
// بلا توجيه ولا دخول في الحزمة حتى إذن أصحاب الطبقات.
const LicensedHadithReader = lazy(() => import('./components/LicensedHadithReader').then((m) => ({ default: m.LicensedHadithReader })));
const TasbihView = lazy(() => import('./components/TasbihView').then((m) => ({ default: m.TasbihView })));
const AdhanView = lazy(() => import('./components/AdhanView').then((m) => ({ default: m.AdhanView })));
const FullScreenAdhanOverlay = lazy(() => import('./components/FullScreenAdhanOverlay').then((m) => ({ default: m.FullScreenAdhanOverlay })));
const PrayerTimesModal = lazy(() => import('./components/PrayerTimesModal').then((m) => ({ default: m.PrayerTimesModal })));
const IslamicSettingsModal = lazy(() => import('./components/IslamicSettingsModal').then((m) => ({ default: m.IslamicSettingsModal })));
const UnifiedSearchModal = lazy(() => import('./components/UnifiedSearchModal').then((m) => ({ default: m.UnifiedSearchModal })));
const MemorizationModal = lazy(() => import('./components/MemorizationModal').then((m) => ({ default: m.MemorizationModal })));
const KhatmahModal = lazy(() => import('./components/KhatmahModal').then((m) => ({ default: m.KhatmahModal })));
const UserSpaceModal = lazy(() => import('./components/UserSpaceModal').then((m) => ({ default: m.UserSpaceModal })));
const NotificationSettingsModal = lazy(() => import('./components/NotificationSettingsModal').then((m) => ({ default: m.NotificationSettingsModal })));
const ShareStudioModal = lazy(() => import('./components/ShareStudioModal').then((m) => ({ default: m.ShareStudioModal })));
const IslamicLibraryCenter = lazy(() => import('./components/IslamicLibraryCenter').then((m) => ({ default: m.IslamicLibraryCenter })));
const SourcesPage = lazy(() => import('./components/SourcesPage').then((m) => ({ default: m.SourcesPage })));
const DuasNamesView = lazy(() => import('./components/DuasNamesView').then((m) => ({ default: m.DuasNamesView })));
const DedicationPage = lazy(() => import('./components/DedicationPage').then((m) => ({ default: m.DedicationPage })));
const AudioSharePage = lazy(() => import('./components/AudioSharePage').then((m) => ({ default: m.AudioSharePage })));
const SECONDARY_LOADERS: Array<() => Promise<unknown>> = [
  () => import('./components/PrayerTimesModal'),
  () => import('./components/AzkarView'),
  () => import('./components/TasbihView'),
  () => import('./components/AdhanView'),
  () => import('./components/QiblaView'),
  () => import('./components/LicensedHadithReader'),
  () => import('./components/SeerahView'),
  () => import('./components/DuasNamesView'),
  () => import('./components/MemorizationModal'),
  () => import('./components/KhatmahModal'),
  () => import('./components/UserSpaceModal'),
  () => import('./components/UnifiedSearchModal'),
  () => import('./components/IslamicSettingsModal'),
  () => import('./components/NotificationSettingsModal'),
  () => import('./components/ShareStudioModal'),
  () => import('./components/IslamicLibraryCenter'),
  () => import('./components/SourcesPage'),
  () => import('./components/DedicationPage'),
  () => import('./components/AudioSharePage'),
  () => import('./components/FullScreenAdhanOverlay'),
];
function ViewLoadingFallback() {
  return (
    <div role="status" aria-live="polite" className="flex-1 flex items-center justify-center py-16 text-sm font-semibold" style={{ color: 'var(--theme-text-muted)' }}>
      جارٍ فتح القسم…
    </div>
  );
}
import { initNotificationScheduler } from './utils/notificationService';
import { RECITERS_LIST } from './data/recitersData';
import { Reciter } from './types';
import {
  getSelectedReciterId,
  saveSelectedReciterId,
} from './utils/selectedReciter';
import { SearchNavigationPayload } from './types/searchNavigation';
import { MushafView } from './views/MushafView';
import { isAudioSharePathname } from './utils/audioShareCard';
import {
  SplashScreen,
  shouldShowSplashOnLaunch,
  shouldReshowSplashOnResume,
} from './components/SplashScreen';
import { SwUpdateBanner } from './components/SwUpdateBanner';
import { BottomNav } from './components/BottomNav';
import {
  getMushafSettings,
  setMushafThemeMatch,
  MUSHAF_SETTINGS_CHANGED_EVENT,
  MushafSettings,
} from './utils/mushafSettings';

type AppView =
  | 'dashboard'
  | 'mushaf'
  | 'azkar'
  | 'seerah'
  | 'qibla'
  | 'hadith'
  | 'tasbih'
  | 'adhan'
  | 'duas'
  | 'names'
  | 'sources'
  | 'dedication'
  | 'listen';

// إعلان الشاشة لقارئ الشاشة (TalkBack، طلب نواف 2026-12-17):
// اسم عربي واضح لكل شاشة يُنطق عند الانتقال إليها، ويصير
// عنوان المستند أيضاً، فلا يبقى تغيّر الشاشة صامتاً.
const VIEW_TITLES_AR: Record<AppView, string> = {
  dashboard: 'الشاشة الرئيسية',
  mushaf: 'المصحف',
  azkar: 'الأذكار',
  seerah: 'السيرة النبوية',
  qibla: 'القبلة',
  hadith: 'الحديث الشريف',
  tasbih: 'التسبيح',
  adhan: 'الأذان',
  duas: 'الأدعية',
  names: 'أسماء الله الحسنى',
  sources: 'المصادر والتراخيص',
  dedication: 'الإهداء',
  listen: 'بطاقة الاستماع',
};

// نسخة العرض الصغيرة للواجهة والإشعارات؛ الأصل الكبير 1191
// باقٍ للأيقونة والهوية وبطاقات المشاركة
const APP_LOGO_SRC = '/brand/logo-256.png';

// الخطوة 20: مسار صفحة الإهداء المستقلة /dedication يعرض الصفحة نفسها
export function isDedicationPathname(pathname: string): boolean {
  return pathname === '/dedication' || pathname === '/dedication/';
}

const ADHAN_PRAYER_KEYS: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const PRAYER_NAMES_AR: Record<PrayerKey, string> = {
  fajr: 'الفجر',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

interface ActiveAdhanAlert {
  prayerKey: PrayerKey;
  prayerName: string;
  prayerTimeAr: string;
  cityName: string;
  voiceId: string;
  voiceName: string;
  countryGroup: string;
  volume: number;
}

function readCurrentPrayerSettings(): {
  city: LocationCity;
  methodId: CalculationMethodId;
  asrMethodId: AsrMethodId;
} {
  let city = POPULAR_CITIES[0];
  let methodId: CalculationMethodId = 'umm_al_qura';
  let asrMethodId: AsrMethodId = 'standard';

  try {
    const savedCity = localStorage.getItem('rwr_selected_city_v2');
    if (savedCity) {
      const parsed = JSON.parse(savedCity);
      if (parsed && typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
        city = parsed;
      }
    }
    const savedMethod = localStorage.getItem('rwr_calc_method_v1') as CalculationMethodId | null;
    if (savedMethod) methodId = savedMethod;
    const savedAsr = localStorage.getItem('rwr_asr_method_v1') as AsrMethodId | null;
    if (savedAsr) asrMethodId = savedAsr;
  } catch {
    // ignore storage errors
  }

  return { city, methodId, asrMethodId };
}

export default function App() {
  const isOnline = useOnlineStatus();
  // وجهة الفتح (طلب المالك 2026-12-16): بعد شاشة البداية
  // بالدعاء والشعار يفتح المصحف على آخر موضع قراءة محفوظ،
  // وأول مرة بلا موضع على الفاتحة صفحة 1 (getLastViewedPage).
  // روابط الإهداء والاستماع والأذان المباشرة كما هي، والرئيسية
  // باقية من التنقل السفلي.
  const [currentView, setCurrentView] = useState<AppView>(() =>
    typeof window !== 'undefined' && isAudioSharePathname(window.location.pathname)
      ? 'listen'
      : typeof window !== 'undefined' && isDedicationPathname(window.location.pathname)
        ? 'dedication'
        : typeof window !== 'undefined' &&
            shouldShowSplashOnLaunch(window.location.pathname, window.location.search)
          ? 'mushaf'
          : 'dashboard'
  );
  // شاشة البداية (الخطوة 23): لحظة إهداء عند كل فتح طبيعي
  // مهما كان مسار الاستضافة، لا في صفحة الإهداء ولا بطاقة
  // الاستماع ولا رابط إشعار الأذان المباشرة. طبقة فوق
  // التطبيق المهيأ خلفها فلا تحجب تهيئته.
  const [isSplashVisible, setIsSplashVisible] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    shouldShowSplashOnLaunch(window.location.pathname, window.location.search)
  );
  // مفتاح إعادة تركيب شاشة البداية عند كل فتح جديد، فلا يرث
  // الفتح الثاني تثبيتاً أو تلاشياً من الفتح الأول
  const [splashLaunchKey, setSplashLaunchKey] = useState<number>(0);
  const [selectedHadithBookId, setSelectedHadithBookId] = useState<HadithBookId>('bukhari');
  const [selectedHadithNumber, setSelectedHadithNumber] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(() => getLastViewedPage());
  const [isNightMode, setIsNightMode] = useState<boolean>(() => getSavedNightMode());
  const [colorTheme, setColorTheme] = useState<ColorThemeId>(() => getSavedColorTheme());
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState<boolean>(false);
  const [mushafMatchTheme, setMushafMatchTheme] = useState<boolean>(
    () => getMushafSettings().appearanceMode === 'theme'
  );
  const [isPrayerTimesOpen, setIsPrayerTimesOpen] = useState<boolean>(false);
  const [isDownloadsOpen, setIsDownloadsOpen] = useState<boolean>(false);
  const [isUnifiedSearchOpen, setIsUnifiedSearchOpen] = useState<boolean>(false);
  const [isMemorizationOpen, setIsMemorizationOpen] = useState<boolean>(false);
  const [isKhatmahOpen, setIsKhatmahOpen] = useState<boolean>(false);
  const [isUserSpaceOpen, setIsUserSpaceOpen] = useState<boolean>(false);
  const [isNotificationSettingsOpen, setIsNotificationSettingsOpen] = useState<boolean>(false);
  // استوديو النشر (الخطوة 23): يُركّب عند الفتح فقط، وفتحه سياقي
  // من اللوحة والحديث والأذكار والإهداء على قسمه ومحتواه المحدد.
  const [shareStudioTarget, setShareStudioTarget] = useState<{
    category: ShareCardCategory;
    hadithId?: string;
    zikrId?: string;
  } | null>(null);
  // القارئ المعتمد حالة عامة واحدة: مساحة المستخدم والمصحف معاً
  const [selectedReciterId, setSelectedReciterId] = useState<string | null>(
    () => getSelectedReciterId()
  );
  const selectedReciter: Reciter =
    RECITERS_LIST.find((r) => r.id === selectedReciterId) || RECITERS_LIST[0];
  // إشارات لفتح مكتبة القراء أو بدء التلاوة داخل المصحف من مساحة المستخدم
  const [mushafRecitersSignal, setMushafRecitersSignal] = useState<number>(0);
  const [mushafPlaySignal, setMushafPlaySignal] = useState<number>(0);

  const handleSelectReciter = useCallback((reciter: Reciter) => {
    setSelectedReciterId(reciter.id);
    saveSelectedReciterId(reciter.id);
  }, []);
  const [searchAzkarTarget, setSearchAzkarTarget] = useState<{ categoryId: string; zikrId: string } | null>(null);
  const [searchSeerahChapterId, setSearchSeerahChapterId] = useState<string | null>(null);
  const [libraryTarget, setLibraryTarget] = useState<
    | { tab: 'hadith'; hadithId: string }
    | { tab: 'lexicon'; word: string }
    | null
  >(null);
  const [prayerSettingsVersion, setPrayerSettingsVersion] = useState<number>(0);
  const [adhanConfigVersion, setAdhanConfigVersion] = useState<number>(0);

  // شاشة تنبيه الأذان الكاملة عند دخول وقت الصلاة
  const [activeAdhanAlert, setActiveAdhanAlert] = useState<ActiveAdhanAlert | null>(null);
  const [isAlertAudioPlaying, setIsAlertAudioPlaying] = useState<boolean>(false);
  const [isAutoplayBlocked, setIsAutoplayBlocked] = useState<boolean>(false);

  const themeMenuRef = useRef<HTMLDivElement | null>(null);

  // مكدس الشاشات لزر رجوع الهاتف: كل ضغطة خطوة سابقة واحدة،
  // والخروج فقط من الرئيسية بلا شيء مفتوح. التنقل العادي يدفع
  // الشاشة السابقة، والرجوع يستهلكها دون دفع جديد. الرئيسية
  // جذر المكدس: الوصول إليها بأي طريق يفرّغه، فلا تبقى شاشة
  // قديمة عالقة تحته تُستهلك بضغطة رجوع ميتة على الشاشة
  // نفسها (رئيسية ← مصحف ← رئيسية ← مصحف ← رجوع كان يبقى
  // في المصحف). ولا تُدفع شاشة مكررة على قمة المكدس أبداً.
  const viewStackRef = useRef<AppView[]>([]);
  const prevViewRef = useRef<AppView>(currentView);
  const backNavRef = useRef(false);
  useEffect(() => {
    if (prevViewRef.current === currentView) return;
    const prevView = prevViewRef.current;
    if (currentView === 'dashboard') {
      viewStackRef.current = [];
    } else if (
      !backNavRef.current &&
      prevView !== 'dashboard' &&
      viewStackRef.current[viewStackRef.current.length - 1] !== prevView
    ) {
      viewStackRef.current.push(prevView);
      if (viewStackRef.current.length > 20) viewStackRef.current.shift();
    }
    backNavRef.current = false;
    prevViewRef.current = currentView;
  }, [currentView]);
  useBackHandler(currentView !== 'dashboard', BACK_PRIORITY.screen, () => {
    // تخطَّ أي مدخل يساوي الشاشة الحالية دفاعياً، فلا تستهلك
    // ضغطة الرجوع على الشاشة نفسها ولا يبقى علم الرجوع عالقاً
    // يبتلع دفع التنقل العادي التالي.
    let target = viewStackRef.current.pop();
    while (target !== undefined && target === currentView) {
      target = viewStackRef.current.pop();
    }
    backNavRef.current = true;
    setCurrentView(target ?? 'dashboard');
    return true;
  });
  useBackHandler(isSplashVisible, BACK_PRIORITY.splash, () => {
    setIsSplashVisible(false);
    return true;
  });
  useBackHandler(isThemeMenuOpen, BACK_PRIORITY.dropdown, () => {
    setIsThemeMenuOpen(false);
    return true;
  });

  // حفظ الصفحة الحالية في المصحف تلقائياً
  useEffect(() => {
    saveLastViewedPage(currentPage);
  }, [currentPage]);

  // كل شاشة جديدة تبدأ من أعلاها فوراً؛ بقاء تمرير الشاشة
  // الطويلة السابقة كان يفتح القسم من وسطه فيبدو متجمداً.
  const firstViewRef = useRef(true);
  useEffect(() => {
    if (firstViewRef.current) { firstViewRef.current = false; return; }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [currentView]);

  // إعلان تغيّر الشاشة صوتياً لقارئ الشاشة (TalkBack): منطقة
  // حية مهذبة واحدة في الجذر تنطق اسم الشاشة الجديدة،
  // والتركيز ينتقل إلى محتواها الرئيسي فتبدأ القراءة منها
  // لا من زر التنقل السابق، وعنوان المستند يتبعها. لا إعلان
  // وشاشة البداية ظاهرة؛ عند انقضائها يُعلن دخول المصحف.
  // النوافذ النمطية تعلن نفسها بنقل التركيز داخلها أصلاً.
  const [screenAnnouncement, setScreenAnnouncement] = useState<string>('');
  const mainContentRef = useRef<HTMLElement | null>(null);
  const announcedViewRef = useRef<AppView | null>(null);
  const splashWasVisibleRef = useRef<boolean>(isSplashVisible);
  useEffect(() => {
    document.title =
      currentView === 'dashboard'
        ? 'روح وريحان: القرآن الكريم بدون انترنت'
        : `${VIEW_TITLES_AR[currentView]} — روح وريحان`;
    const splashJustDismissed = splashWasVisibleRef.current && !isSplashVisible;
    splashWasVisibleRef.current = isSplashVisible;
    if (isSplashVisible) return;
    if (announcedViewRef.current === currentView && !splashJustDismissed) return;
    const isFirstScreen = announcedViewRef.current === null && !splashJustDismissed;
    announcedViewRef.current = currentView;
    if (isFirstScreen) return;
    const title = VIEW_TITLES_AR[currentView];
    setScreenAnnouncement('');
    const raf = requestAnimationFrame(() => {
      setScreenAnnouncement(`شاشة ${title}`);
      mainContentRef.current?.focus({ preventScroll: true });
    });
    // إغلاق نافذة «المزيد» أو نافذة نمطية يعيد التركيز لزر
    // فتحها بعد انتقال الشاشة، فيسرقه من محتواها؛ إعادة
    // تركيز مؤجلة واحدة إن بقي التركيز على شريط التنقل أو
    // الجسم، ولا تسرقه ممن انتقل داخل الشاشة فعلاً.
    const refocusTimer = window.setTimeout(() => {
      const active = document.activeElement;
      const main = mainContentRef.current;
      if (!main || active === main) return;
      if (
        !active ||
        active === document.body ||
        active.closest('nav[aria-label="التنقل الرئيسي"]')
      ) {
        main.focus({ preventScroll: true });
      }
    }, 500);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(refocusTimer);
    };
  }, [currentView, isSplashVisible]);

  // تهيئة الشاشات الثانوية خاملاً بعد الإقلاع، واحدة كل خمول،
  // فلا تنافس اللمس والتمرير ولا تحجب الخيط الرئيسي دفعة واحدة.
  useEffect(() => {
    if (isSplashVisible) return;
    let cancelled = false;
    let index = 0;
    let idleId: number | null = null;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    const step = () => {
      if (cancelled || index >= SECONDARY_LOADERS.length) return;
      const load = SECONDARY_LOADERS[index++];
      void load().catch(() => {}).finally(schedule);
    };
    const schedule = () => {
      if (cancelled || index >= SECONDARY_LOADERS.length) return;
      const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
      if (ric) idleId = ric(step, { timeout: 900 });
      else timerId = setTimeout(step, 250);
    };
    schedule();
    return () => {
      cancelled = true;
      const cic = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
      if (idleId !== null && cic) cic(idleId);
      if (timerId !== null) clearTimeout(timerId);
    };
  }, [isSplashVisible]);

  // إن دخل وقت الأذان أثناء شاشة البداية اختفت نهائياً، فلا
  // تبقى حاجز تفاعل خلف طبقة الأذان الكاملة ولا تعود بعدها.
  useEffect(() => {
    if (activeAdhanAlert) setIsSplashVisible(false);
  }, [activeAdhanAlert]);

  // كل فتح طبيعي جديد يبدأ بالإهداء والدعاء (إصلاح 2026-12-17):
  // إغلاق التطبيق على الهاتف وفتحه لا يعيد تحميل الصفحة غالباً،
  // بل يستعيدها مجمدة بحالة إخفاء الشاشة، فظهرت مرة واحدة فقط.
  // الاستعادة من bfcache أو العودة بعد إخفاء حقيقي فتح جديد:
  // شاشة البداية من جديد ثم المصحف على آخر علامة قراءة. لا
  // تعود وهي ظاهرة مثبّتة، ولا فوق تنبيه الأذان، ولا في
  // الروابط المباشرة المستثناة أصلاً.
  const splashHiddenAtRef = useRef<number | null>(null);
  useEffect(() => {
    const relaunchSplash = (persisted: boolean, hiddenMs: number | null) => {
      if (isSplashVisible || activeAdhanAlert) return;
      if (!shouldReshowSplashOnResume({ persisted, hiddenMs })) return;
      if (
        !shouldShowSplashOnLaunch(
          window.location.pathname,
          window.location.search
        )
      ) {
        return;
      }
      setCurrentView('mushaf');
      setCurrentPage(getLastViewedPage());
      setSplashLaunchKey((key) => key + 1);
      setIsSplashVisible(true);
    };
    const onPageShow = (event: PageTransitionEvent) => {
      relaunchSplash(event.persisted, null);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        splashHiddenAtRef.current = Date.now();
        return;
      }
      const hiddenAt = splashHiddenAtRef.current;
      splashHiddenAtRef.current = null;
      relaunchSplash(false, hiddenAt === null ? null : Date.now() - hiddenAt);
    };
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pageshow', onPageShow);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isSplashVisible, activeAdhanAlert]);

  // مجدول تذكيرات أذكار الصباح والمساء (الخطوة 23): يعمل أثناء فتح
  // التطبيق فقط، وهو مستقل في إعداداته وأوقاته عن إشعارات الأذان.
  // دالة التنظيف توقف الفحص الدوري عند إلغاء تركيب التطبيق.
  useEffect(() => initNotificationScheduler(), []);

  // تطبيق السمة المختارة والوضع الليلي/النهاري وحفظهما
  useEffect(() => {
    saveNightMode(isNightMode);
    saveColorTheme(colorTheme);
    applyThemeToDocument(colorTheme, isNightMode);
  }, [colorTheme, isNightMode]);

  // مفتاح مطابقة المصحف متزامن مع إعدادات المصحف بمصدر حقيقة واحد
  useEffect(() => {
    const sync = (e: Event) => {
      const detail = (e as CustomEvent<MushafSettings>).detail;
      setMushafMatchTheme((detail || getMushafSettings()).appearanceMode === 'theme');
    };
    window.addEventListener(MUSHAF_SETTINGS_CHANGED_EVENT, sync);
    return () => window.removeEventListener(MUSHAF_SETTINGS_CHANGED_EVENT, sync);
  }, []);

  // إغلاق قائمة السمات عند الضغط خارجها أو عند الضغط على Escape
  useEffect(() => {
    if (!isThemeMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setIsThemeMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsThemeMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isThemeMenuOpen]);

  // دالة موحدة لفتح شاشة الأذان الكاملة وتشغيل الصوت المختار (بما في ذلك أذان الفجر المخصص)
  const triggerFullScreenAdhan = useCallback(
    (
      prayerKey: PrayerKey,
      options?: {
        prayerTimeAr?: string;
        showOsNotification?: boolean;
        overrideConfig?: AdhanConfig;
      }
    ) => {
      const config = options?.overrideConfig || getAdhanConfig();
      const { city, methodId, asrMethodId } = readCurrentPrayerSettings();
      const now = new Date();
      const summary = calculatePrayerTimes(city.lat, city.lng, now, {
        methodId,
        asrMethodId,
        timeZone: resolveCityTimeZone(city),
      });
      const matchedPrayer = summary.prayers.find((p) => p.id === prayerKey);
      const prayerName = matchedPrayer?.nameAr || PRAYER_NAMES_AR[prayerKey];
      const prayerTimeAr =
        options?.prayerTimeAr ||
        (matchedPrayer ? formatTime12HourAr(matchedPrayer.timeStr) : formatTime12HourAr(`${now.getHours()}:${now.getMinutes()}`));

      const voice = resolveAdhanVoiceForPrayer(config, prayerKey);
      const volume = config.volume;

      setActiveAdhanAlert({
        prayerKey,
        prayerName,
        prayerTimeAr,
        cityName: city.name,
        voiceId: voice.id,
        voiceName: voice.name,
        countryGroup: voice.countryGroup,
        volume,
      });

      setIsAutoplayBlocked(false);
      // إصلاح بقايا 18: وضع الصوت لكل صلاة منفذ فعلاً؛ الصامت لا
      // يشغّل صوتاً (إشعار واهتزاز فقط)، والمختصر يقف بعد التكبيرتين.
      const prayerMode = config[prayerKey]?.mode || 'full';
      if (prayerMode === 'silent') {
        setIsAlertAudioPlaying(false);
      } else {
        setIsAlertAudioPlaying(true);
        if (prayerMode === 'short') {
          window.setTimeout(() => {
            stopAdhanPreview();
            setIsAlertAudioPlaying(false);
          }, 15000);
        }
        playAdhanPreview(
        voice.id,
        prayerKey === 'fajr',
        volume,
        () => {
          setIsAlertAudioPlaying(false);
        },
          {
            mediaTitle: `أذان ${prayerName} — ${prayerTimeAr}`,
            onError: () => {
              setIsAlertAudioPlaying(false);
              setIsAutoplayBlocked(true);
            },
          }
        );
      }

      // اهتزاز تنبيهي إن كان مفعّلاً ومدعوماً
      if (config.vibrationEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate([350, 150, 350]);
        } catch {
          // ignore
        }
      }

      // إشعار شاشة القفل مع زر الإيقاف عبر Service Worker عند منح الإذن
      if (
        options?.showOsNotification &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        const title = `حان الآن موعد أذان ${prayerName}`;
        const body = `وقت الصلاة: ${prayerTimeAr} · ${city.name} — ${voice.name}`;

        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.ready
            .then((reg) => {
              return reg.showNotification(title, {
                body,
                icon: APP_LOGO_SRC,
                badge: '/pwa-192x192.png',
                dir: 'rtl',
                lang: 'ar',
                tag: `rooh-adhan-${prayerKey}`,
                requireInteraction: true,
                silent: prayerMode === 'silent',
                actions: [
                  { action: 'stop-adhan', title: 'إيقاف الأذان' },
                  { action: 'open-adhan', title: 'فتح شاشة الأذان' },
                ],
                data: {
                  url: `/?adhan_prayer=${prayerKey}&adhan_time=${encodeURIComponent(prayerTimeAr)}`,
                  prayerKey,
                  prayerName,
                  time12Ar: prayerTimeAr,
                },
              } as NotificationOptions);
            })
            .catch(() => {
              try {
                new Notification(title, { body, icon: APP_LOGO_SRC });
              } catch {
                // ignore
              }
            });
        } else {
          try {
            new Notification(title, { body, icon: APP_LOGO_SRC });
          } catch {
            // ignore
          }
        }
      }
    },
    []
  );

  const handleDismissAdhanAlert = useCallback(() => {
    stopAdhanPreview();
    setIsAlertAudioPlaying(false);
    setIsAutoplayBlocked(false);
    setActiveAdhanAlert(null);

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => {
          reg.active?.postMessage({ type: 'CLEAR_ADHAN_NOTIFICATIONS' });
        })
        .catch(() => {});
    }
  }, []);

  const handleReplayAlertAudio = useCallback(() => {
    if (!activeAdhanAlert) return;
    setIsAutoplayBlocked(false);
    setIsAlertAudioPlaying(true);
    playAdhanPreview(
      activeAdhanAlert.voiceId,
      activeAdhanAlert.prayerKey === 'fajr',
      activeAdhanAlert.volume,
      () => setIsAlertAudioPlaying(false),
      {
        mediaTitle: `أذان ${activeAdhanAlert.prayerName} — ${activeAdhanAlert.prayerTimeAr}`,
        onError: () => {
          setIsAlertAudioPlaying(false);
          setIsAutoplayBlocked(true);
        },
      }
    );
  }, [activeAdhanAlert]);

  // مزامنة جدول الأذان مع Service Worker وتخزين ملف الأذان مؤقتاً ليعمل حتى عند قفل الهاتف
  const syncAdhanScheduleToServiceWorker = useCallback(() => {
    const config = getAdhanConfig();
    if (config.masterEnabled) {
      void precacheAdhanVoice(config.selectedVoiceId);
      if (config.fajrVoiceId && config.fajrVoiceId !== 'same') {
        void precacheAdhanVoice(config.fajrVoiceId);
      }
    }

    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    const { city, methodId, asrMethodId } = readCurrentPrayerSettings();
    const today = new Date();
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

    const todaySummary = calculatePrayerTimes(city.lat, city.lng, today, { methodId, asrMethodId, timeZone: resolveCityTimeZone(city) });
    const tomorrowSummary = calculatePrayerTimes(city.lat, city.lng, tomorrow, {
      methodId,
      asrMethodId,
      timeZone: resolveCityTimeZone(city),
    });

    const mapDayPrayers = (summary: ReturnType<typeof calculatePrayerTimes>) =>
      ADHAN_PRAYER_KEYS.map((key) => {
        const prayer = summary.prayers.find((p) => p.id === key);
        const voice = resolveAdhanVoiceForPrayer(config, key);
        return {
          key,
          nameAr: prayer?.nameAr || PRAYER_NAMES_AR[key],
          time12Ar: prayer ? formatTime12HourAr(prayer.timeStr) : '',
          timestamp: prayer ? prayer.timestamp : 0,
          mode: config[key]?.mode || 'full',
          preReminderMinutes: config.preAdhanReminderMinutes || 0,
          enabled: Boolean(config.masterEnabled && config[key]?.enabled),
          voiceName: voice.name,
        };
      });

    const payload = {
      masterEnabled: config.masterEnabled,
      cityName: city.name,
      prayers: [
        ...mapDayPrayers(todaySummary),
        ...mapDayPrayers(tomorrowSummary),
      ],
    };

    navigator.serviceWorker.ready
      .then((reg) => {
        reg.active?.postMessage({ type: 'SCHEDULE_ADHAN', payload });
        // تسجيل Periodic Background Sync بهدوء إن دعمه المتصفح لمتابعة أوقات الصلاة والتطبيق مغلق
        const regWithSync = reg as ServiceWorkerRegistration & {
          periodicSync?: { register: (tag: string, opts: { minInterval: number }) => Promise<void> };
        };
        if (config.masterEnabled && regWithSync.periodicSync) {
          regWithSync.periodicSync
            .register('rooh-adhan-check', { minInterval: 15 * 60 * 1000 })
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, []);

  // مزامنة الجدول عند التشغيل وتغير إعدادات المدينة أو الأذان
  useEffect(() => {
    syncAdhanScheduleToServiceWorker();
  }, [prayerSettingsVersion, adhanConfigVersion, syncAdhanScheduleToServiceWorker]);

  // استقبال أوامر Service Worker (إيقاف الأذان من إشعار شاشة القفل، أو فتح شاشة الأذان)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    const handleSwMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'STOP_ADHAN') {
        handleDismissAdhanAlert();
      } else if (
        (data.type === 'OPEN_ADHAN_SCREEN' || data.type === 'ADHAN_TIME_ENTERED') &&
        ADHAN_PRAYER_KEYS.includes(data.prayerKey)
      ) {
        const config = getAdhanConfig();
        if (!config.masterEnabled) return;
        triggerFullScreenAdhan(data.prayerKey as PrayerKey, {
          prayerTimeAr: typeof data.time12Ar === 'string' && data.time12Ar ? data.time12Ar : undefined,
          showOsNotification: false,
        });
      }
    };

    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    };
  }, [handleDismissAdhanAlert, triggerFullScreenAdhan]);

  // عند فتح التطبيق مباشرة من إشعار شاشة القفل (?adhan_prayer=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const prayerParam = params.get('adhan_prayer') as PrayerKey | null;
      const timeParam = params.get('adhan_time') || undefined;
      if (prayerParam && ADHAN_PRAYER_KEYS.includes(prayerParam)) {
        triggerFullScreenAdhan(prayerParam, {
          prayerTimeAr: timeParam,
          showOsNotification: false,
        });
        params.delete('adhan_prayer');
        params.delete('adhan_time');
        const cleaned = params.toString();
        const nextUrl = `${window.location.pathname}${cleaned ? `?${cleaned}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // ignore URL parsing errors
    }
  }, [triggerFullScreenAdhan]);

  // مراقبة دخول وقت كل صلاة (كل 5 ثوانٍ + فور عودة الشاشة من السكون)
  useEffect(() => {
    const checkPrayerAdhanTrigger = () => {
      try {
        const config = getAdhanConfig();
        if (!config.masterEnabled) return;

        const now = new Date();
        const { city, methodId, asrMethodId } = readCurrentPrayerSettings();
        const summary = calculatePrayerTimes(city.lat, city.lng, now, {
          methodId,
          asrMethodId,
          timeZone: resolveCityTimeZone(city),
        });

        const dateKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
        const nowMs = now.getTime();

        for (const key of ADHAN_PRAYER_KEYS) {
          if (!config[key]?.enabled) continue;
          const prayer = summary.prayers.find((p) => p.id === key);
          if (!prayer) continue;

          const prayerMs = prayer.timestamp;
          // تنبيه الاستعداد المسبق منفذ فعلاً (إصلاح بقايا 18)
          const preMinutes = config.preAdhanReminderMinutes || 0;
          if (preMinutes > 0) {
            const preDiff = nowMs - (prayerMs - preMinutes * 60000);
            if (preDiff >= 0 && preDiff <= 75 * 1000) {
              const preKey = `rwr_adhan_pre_${dateKey}_${key}`;
              if (!localStorage.getItem(preKey)) {
                localStorage.setItem(preKey, '1');
                if (config.vibrationEnabled && 'vibrate' in navigator) {
                  try { navigator.vibrate([200, 100, 200]); } catch { /* ignore */ }
                }
                if ('Notification' in window && Notification.permission === 'granted') {
                  try {
                    new Notification(`الاستعداد لصلاة ${PRAYER_NAMES_AR[key]}`, {
                      body: `بقي ${preMinutes} دقائق على أذان ${PRAYER_NAMES_AR[key]} (${formatTime12HourAr(prayer.timeStr)})`,
                      icon: APP_LOGO_SRC,
                      tag: `rooh-adhan-pre-${key}`,
                    });
                  } catch { /* ignore */ }
                }
              }
            }
          }
          const diffMs = nowMs - prayerMs;
          // نافذة 75 ثانية لضمان إطلاق الأذان حتى لو استيقظ الهاتف بعد ثوانٍ من دخول الوقت
          if (diffMs < 0 || diffMs > 75 * 1000) continue;

          const firedKey = `rwr_adhan_fired_${dateKey}_${key}`;
          if (localStorage.getItem(firedKey)) continue;

          localStorage.setItem(firedKey, '1');
          triggerFullScreenAdhan(key, {
            prayerTimeAr: formatTime12HourAr(prayer.timeStr),
            showOsNotification: true,
            overrideConfig: config,
          });
          break;
        }
      } catch {
        // ignore periodic check errors
      }
    };

    checkPrayerAdhanTrigger();
    const timer = setInterval(checkPrayerAdhanTrigger, 5000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkPrayerAdhanTrigger();
        syncAdhanScheduleToServiceWorker();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [prayerSettingsVersion, adhanConfigVersion, triggerFullScreenAdhan, syncAdhanScheduleToServiceWorker]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= 604) {
      setCurrentPage(newPage);
    }
  };

  const handleSelectColorTheme = (themeId: ColorThemeId) => {
    setColorTheme(themeId);
    setIsThemeMenuOpen(false);
  };

  const handleClosePrayerTimes = () => {
    setIsPrayerTimesOpen(false);
    setPrayerSettingsVersion((v) => v + 1);
  };

  const handleNavigateToSearchResult = (payload: SearchNavigationPayload) => {
    switch (payload.domain) {
      case 'quran':
      case 'tafsir':
        // يفتح المصحف على صفحة الآية؛ تمييز الآية وفتح تفسيرها
        // مباشرة غير متاحين من خارج المصحف بعد، وهو معلن في النتيجة.
        setCurrentPage(Math.min(604, Math.max(1, payload.pageNumber)));
        setCurrentView('mushaf');
        break;
      case 'hadith': {
        const parts = payload.compoundId.split(':');
        const hadithId = parts.slice(2).join(':');
        if (/^\d+$/.test(hadithId)) {
          handleOpenHadithBook(parts[1] as HadithBookId, Number(hadithId));
        } else {
          setLibraryTarget({ tab: 'hadith', hadithId });
        }
        break;
      }
      case 'lexicon':
        setLibraryTarget({ tab: 'lexicon', word: payload.word });
        break;
      case 'azkar':
        setSearchAzkarTarget({ categoryId: payload.categoryId, zikrId: payload.zikrId });
        setCurrentView('azkar');
        break;
      case 'seerah':
        setSearchSeerahChapterId(payload.chapterId);
        setCurrentView('seerah');
        break;
    }
  };

  const handleOpenHadithBook = (bookId: HadithBookId, hadithNumber?: number | null) => {
    setSelectedHadithBookId(bookId);
    setSelectedHadithNumber(typeof hadithNumber === 'number' ? hadithNumber : null);
    setCurrentView('hadith');
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen w-full max-w-full overflow-x-hidden flex flex-col font-sans transition-colors duration-200"
      style={{
        backgroundColor: 'var(--theme-bg)',
        color: 'var(--theme-text)',
      }}
    >
      {/* الشريط العلوي: الشعار واسم «روح وريحان» + زر الوضع الليلي/النهاري + زر السمات الخمس فقط */}
      {currentView !== 'mushaf' && currentView !== 'dedication' && currentView !== 'listen' && (
        <header
          className="sticky top-0 z-40 w-full border-b shadow-2xs pt-[env(safe-area-inset-top,0px)]"
          style={{
            backgroundColor: 'var(--theme-header)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-header-text)',
          }}
        >
          <div className="max-w-7xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
            {/* الشعار واسم التطبيق */}
            <button
              type="button"
              onClick={() => setCurrentView('dashboard')}
              className="flex items-center gap-2 sm:gap-2.5 cursor-pointer group transition-transform active:scale-95 min-w-0 focus:outline-none"
              aria-label="روح وريحان — الواجهة الرئيسية"
            >
              {/* الشعار دائرته في رسمه وما حولها شفاف، فلا إطار دائري مكرر حوله */}
              <span className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-2xl border overflow-hidden flex items-center justify-center shadow-sm bg-[var(--theme-surface)] p-0.5 shrink-0" style={{ borderColor: 'var(--theme-border)' }}>
                <img
                  src={APP_LOGO_SRC}
                  alt="شعار روح وريحان"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </span>
              <span className="flex flex-col min-w-0 text-right">
                <h1
                  className="text-sm sm:text-base font-extrabold leading-tight truncate"
                  style={{ color: 'var(--theme-header-text)' }}
                >
                  روح وريحان
                </h1>
                <span className="text-[10px] font-medium hidden sm:block truncate" style={{ color: 'var(--theme-header-muted)' }}>صدقة جارية · مصادر موثقة</span>
              </span>
            </button>

            {/* أزرار المصادر والوضع الليلي/النهاري والسمات */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="sources-btn"
                onClick={() => setCurrentView('sources')}
                className="min-h-[42px] px-3 sm:px-3.5 rounded-xl border flex items-center justify-center text-xs sm:text-sm font-semibold transition-colors active:scale-95 cursor-pointer rwr-focus whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: 'var(--theme-surface)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-text)',
                }}
                aria-label="المصادر والتراخيص"
              >
                <span>المصادر</span>
              </button>
              <button
                type="button"
                data-testid="night-mode-toggle"
                onClick={() => setIsNightMode((prev) => !prev)}
                className="min-w-[42px] min-h-[42px] rounded-xl border flex items-center justify-center transition-colors active:scale-95 cursor-pointer rwr-focus shrink-0"
                style={{
                  backgroundColor: 'var(--theme-surface)',
                  borderColor: 'var(--theme-border)',
                  color: 'var(--theme-accent-strong)',
                }}
                title={isNightMode ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
                aria-label={isNightMode ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
                aria-pressed={isNightMode}
              >
                {isNightMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* زر السمات مع قائمة السمات الخمس الهادئة */}
              <div className="relative" ref={themeMenuRef}>
                <button
                  type="button"
                  data-testid="themes-menu-btn"
                  onClick={() => setIsThemeMenuOpen((prev) => !prev)}
                  className="min-h-[42px] px-3 sm:px-3.5 rounded-xl border flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold transition-colors active:scale-95 cursor-pointer rwr-focus whitespace-nowrap shrink-0"
                  style={{
                    backgroundColor: 'var(--theme-surface)',
                    borderColor: isThemeMenuOpen
                      ? 'var(--theme-primary)'
                      : 'var(--theme-border)',
                    color: 'var(--theme-text)',
                  }}
                  aria-haspopup="menu"
                  aria-expanded={isThemeMenuOpen}
                  aria-label="اختيار السمة اللونية"
                >
                  <Palette
                    className="w-4 h-4 shrink-0"
                    style={{ color: 'var(--theme-primary-text)' }}
                  />
                  <span>السمات</span>
                </button>

                {isThemeMenuOpen && (
                  <div
                    role="menu"
                    aria-label="قائمة السمات الست"
                    className="absolute left-0 mt-2 w-56 rounded-2xl border p-1.5 shadow-lg z-50 animate-fade-in"
                    style={{
                      backgroundColor: 'var(--theme-surface)',
                      borderColor: 'var(--theme-border)',
                    }}
                  >
                    {COLOR_THEMES.map((option) => {
                      const isSelected = option.id === colorTheme;
                      const swatch = isNightMode ? option.swatchDark : option.swatchLight;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={isSelected}
                          data-testid={`theme-option-${option.id}`}
                          onClick={() => handleSelectColorTheme(option.id)}
                          className="w-full min-h-[40px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-sm font-semibold transition-colors cursor-pointer"
                          style={{
                            backgroundColor: isSelected
                              ? 'var(--theme-primary-soft)'
                              : 'transparent',
                            color: isSelected
                              ? 'var(--theme-primary)'
                              : 'var(--theme-text)',
                          }}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className="w-4 h-4 rounded-full border shrink-0"
                              style={{
                                backgroundColor: swatch,
                                borderColor: 'rgba(0,0,0,0.12)',
                              }}
                              aria-hidden="true"
                            />
                            <span>{option.label}</span>
                          </span>
                          {isSelected && <Check className="w-4 h-4 shrink-0" />}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      role="menuitemcheckbox"
                      aria-checked={mushafMatchTheme}
                      data-testid="mushaf-theme-match-toggle"
                      aria-label="مطابقة ألوان المصحف للسمة"
                      onClick={() => setMushafMatchTheme(setMushafThemeMatch(!mushafMatchTheme).appearanceMode === 'theme')}
                      className="w-full min-h-[48px] mt-1 px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-sm font-semibold cursor-pointer border-t"
                      style={{ color: 'var(--theme-text)', borderColor: 'var(--theme-border)' }}
                    >
                      <span>مطابقة ألوان المصحف للسمة</span>
                      <span aria-hidden="true">{mushafMatchTheme ? 'مفعّلة' : 'موقوفة'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>
      )}

      <Suspense fallback={<ViewLoadingFallback />}>
      {/* شاشة تنبيه الأذان الكاملة عند دخول وقت الصلاة */}
      {activeAdhanAlert && (
        <FullScreenAdhanOverlay
          prayerName={activeAdhanAlert.prayerName}
          prayerTimeAr={activeAdhanAlert.prayerTimeAr}
          cityName={activeAdhanAlert.cityName}
          voiceName={activeAdhanAlert.voiceName}
          countryGroup={activeAdhanAlert.countryGroup}
          isPlaying={isAlertAudioPlaying}
          autoplayBlocked={isAutoplayBlocked}
          onStop={handleDismissAdhanAlert}
          onReplay={handleReplayAlertAudio}
        />
      )}

      {/* العرض النشط */}
      {currentView === 'mushaf' ? (
        <div
          ref={(el) => { mainContentRef.current = el; }}
          tabIndex={-1}
          aria-label={VIEW_TITLES_AR[currentView]}
          className="flex-1 flex flex-col relative overflow-hidden outline-none"
        >
          <MushafView
            initialPage={currentPage}
            onPageChange={handlePageChange}
            onBackToSurahList={() => setCurrentView('dashboard')}
            theme={isNightMode ? 'dark' : 'light'}
            selectedReciterId={selectedReciter.id}
            onReciterChange={handleSelectReciter}
            openRecitersSignal={mushafRecitersSignal}
            onOpenRecitersSignalHandled={() => setMushafRecitersSignal(0)}
            playSignal={mushafPlaySignal}
            onPlaySignalHandled={() => setMushafPlaySignal(0)}
          />
        </div>
      ) : (
        <main
          ref={(el) => { mainContentRef.current = el; }}
          tabIndex={-1}
          aria-label={VIEW_TITLES_AR[currentView]}
          className="flex-1 w-full max-w-full flex flex-col rwr-bottomnav-space outline-none"
        >
          {currentView === 'dashboard' && (
            <Dashboard
              currentPage={currentPage}
              prayerSettingsVersion={prayerSettingsVersion}
              onOpenMushaf={() => setCurrentView('mushaf')}
              onOpenAzkar={() => setCurrentView('azkar')}
              onOpenSeerah={() => setCurrentView('seerah')}
              onOpenQibla={() => setCurrentView('qibla')}
              onOpenTasbih={() => setCurrentView('tasbih')}
              onOpenAdhan={() => setCurrentView('adhan')}
              onOpenDuas={() => setCurrentView('duas')}
              onOpenNames={() => setCurrentView('names')}
              onOpenDedication={() => setCurrentView('dedication')}
              onOpenHadithBook={handleOpenHadithBook}
              onOpenPrayerTimes={() => setIsPrayerTimesOpen(true)}
              onOpenDownloads={() => setIsDownloadsOpen(true)}
              onOpenUnifiedSearch={() => setIsUnifiedSearchOpen(true)}
              onOpenMemorization={() => setIsMemorizationOpen(true)}
              onOpenKhatmah={() => setIsKhatmahOpen(true)}
              onOpenUserSpace={() => setIsUserSpaceOpen(true)}
              onOpenNotificationSettings={() => setIsNotificationSettingsOpen(true)}
              onOpenShareStudio={() => setShareStudioTarget({ category: 'ayah' })}
            />
          )}
          {currentView === 'azkar' && (
<AzkarView onBack={() => setCurrentView('dashboard')} initialCategory={searchAzkarTarget?.categoryId} initialZikrId={searchAzkarTarget?.zikrId} onOpenShareStudio={(zikrId) => setShareStudioTarget({ category: 'zikr', zikrId })} onOpenNotificationSettings={() => setIsNotificationSettingsOpen(true)} />
          )}
          {currentView === 'seerah' && (
<SeerahView onBack={() => setCurrentView('dashboard')} initialChapterId={searchSeerahChapterId} />
          )}
          {currentView === 'qibla' && (
            <QiblaView
              onBack={() => setCurrentView('dashboard')}
              onCitySynced={() => setPrayerSettingsVersion((v) => v + 1)}
            />
          )}
          {currentView === 'hadith' && (
            <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-5 pb-10">
              <LicensedHadithReader
                bookId={selectedHadithBookId === 'abudawud' ? 'abu-dawud' : selectedHadithBookId === 'ibnmajah' ? 'ibn-majah' : selectedHadithBookId}
                initialHadithNumber={selectedHadithNumber}
                onSelectBook={(id) => {
                  setSelectedHadithBookId(id);
                  setSelectedHadithNumber(null);
                }}
                onBack={() => setCurrentView('dashboard')}
              />
            </div>
          )}
          {currentView === 'tasbih' && (
            <TasbihView onBack={() => setCurrentView('dashboard')} />
          )}
          {(currentView === 'duas' || currentView === 'names') && (
            <DuasNamesView
              initialTab={currentView}
              onBack={() => setCurrentView('dashboard')}
            />
          )}
          {currentView === 'dedication' && (
            <DedicationPage
              onBackToMain={() => {
                if (isDedicationPathname(window.location.pathname)) {
                  window.history.replaceState(null, '', '/');
                }
                setCurrentView('dashboard');
              }}
              onOpenMushaf={() => setCurrentView('mushaf')}
              onOpenShareStudio={() => setShareStudioTarget({ category: 'dedication' })}
              isNightMode={isNightMode}
              onToggleNightMode={() => setIsNightMode((prev) => !prev)}
            />
          )}
          {currentView === 'listen' && (
            <AudioSharePage
              onOpenApp={() => {
                if (isAudioSharePathname(window.location.pathname)) {
                  window.history.replaceState(null, '', '/');
                }
                setCurrentView('dashboard');
              }}
            />
          )}
          {currentView === 'sources' && (
            <SourcesPage onBack={() => setCurrentView('dashboard')} />
          )}
          {currentView === 'adhan' && (
            <AdhanView
              onBack={() => setCurrentView('dashboard')}
              prayerSettingsVersion={prayerSettingsVersion}
              onConfigUpdated={() => setAdhanConfigVersion((v) => v + 1)}
              onPreviewFullScreenAdhan={(prayerKey) =>
                triggerFullScreenAdhan(prayerKey, { showOsNotification: false })
              }
            />
          )}
        </main>
      )}

      {/* التنزيلات وحزم الحديث المرخصة (الخطوة 23): تفتح مباشرة على قسم الاتصال والتنزيلات */}
      {isDownloadsOpen && (
        <IslamicSettingsModal
          isOpen={isDownloadsOpen}
          onClose={() => setIsDownloadsOpen(false)}
          isNightMode={isNightMode}
          onToggleNightMode={() => setIsNightMode((prev) => !prev)}
          initialSection="connectivity"
          onOpenAdhanStudio={() => {
            setIsDownloadsOpen(false);
            setCurrentView('adhan');
          }}
        />
      )}

{isUnifiedSearchOpen && (
        <UnifiedSearchModal
          isOpen={isUnifiedSearchOpen}
          onClose={() => setIsUnifiedSearchOpen(false)}
          onNavigateToResult={handleNavigateToSearchResult}
        />
      )}

      {/* خطة الحفظ والمراجعة (الخطوة 23): تُركّب عند الفتح فقط فتقرأ
          الخطة والتقدم من جديد، واختيار الصفحة يزامن صفحة المصحف،
          وزر الفتح في المصحف يفتحها عليها فعلاً. */}
      {isMemorizationOpen && (
        <MemorizationModal
          isOpen={isMemorizationOpen}
          onClose={() => setIsMemorizationOpen(false)}
          currentPage={currentPage}
          onSelectPage={handlePageChange}
          isOnline={isOnline}
          onOpenMushafPage={(page) => {
            setIsMemorizationOpen(false);
            setCurrentPage(Math.min(604, Math.max(1, page)));
            setCurrentView('mushaf');
          }}
        />
      )}

      {/* الختمة والورد القرآني (الخطوة 23): تُركّب عند الفتح فقط فتقرأ
          الختمات والتقدم من جديد، وتمرَّر صفحة المصحف الحالية للمزامنة،
          والتنقل يفتح المصحف على صفحة الورد فعلاً. */}
      {isKhatmahOpen && (
        <KhatmahModal
          isOpen={isKhatmahOpen}
          onClose={() => setIsKhatmahOpen(false)}
          currentMushafPage={currentPage}
          onNavigateToPage={(page) => {
            setIsKhatmahOpen(false);
            setCurrentPage(Math.min(604, Math.max(1, page)));
            setCurrentView('mushaf');
          }}
        />
      )}

      {/* مساحة المستخدم (الخطوة 23): تُركّب عند الفتح فقط فتقرأ
          العلامات الموحدة والسجل والتنزيلات من جديد، وروابطها تفتح
          المواضع الموصولة: المصحف والختمة والحفظ والتنزيلات والحديث. */}
      {isUserSpaceOpen && (
        <UserSpaceModal
          isOpen={isUserSpaceOpen}
          onClose={() => setIsUserSpaceOpen(false)}
          onNavigateToPage={(page) => {
            setIsUserSpaceOpen(false);
            setCurrentPage(Math.min(604, Math.max(1, page)));
            setCurrentView('mushaf');
          }}
          selectedReciter={selectedReciter}
          onSelectReciter={(reciter, startPlayback) => {
            handleSelectReciter(reciter);
            if (startPlayback) {
              setMushafPlaySignal((v) => v + 1);
            }
          }}
          onOpenRecitersModal={() => {
            setIsUserSpaceOpen(false);
            setMushafRecitersSignal((v) => v + 1);
            setCurrentView('mushaf');
          }}
          onOpenKhatmahModal={() => {
            setIsUserSpaceOpen(false);
            setIsKhatmahOpen(true);
          }}
          onOpenMemorizationModal={() => {
            setIsUserSpaceOpen(false);
            setIsMemorizationOpen(true);
          }}
          onOpenDownloadsModal={() => {
            setIsUserSpaceOpen(false);
            setIsDownloadsOpen(true);
          }}
          onOpenHadithModal={() => {
            setIsUserSpaceOpen(false);
            handleOpenHadithBook(selectedHadithBookId, null);
          }}
        />
      )}

      {/* إعدادات تذكيرات الأذكار (الخطوة 23): تُركّب عند الفتح فقط
          فتقرأ الإذن والإعدادات من جديد، وهي منفصلة عن الأذان. */}
      {isNotificationSettingsOpen && (
        <NotificationSettingsModal
          isOpen={isNotificationSettingsOpen}
          onClose={() => setIsNotificationSettingsOpen(false)}
        />
      )}

      {libraryTarget && (
        <IslamicLibraryCenter
          isOpen={true}
          onClose={() => setLibraryTarget(null)}
          initialTab={libraryTarget.tab}
          initialHadithId={libraryTarget.tab === 'hadith' ? libraryTarget.hadithId : null}
          initialLexiconWord={libraryTarget.tab === 'lexicon' ? libraryTarget.word : null}
          onNavigateToMushafPage={(page) => {
            setLibraryTarget(null);
            setCurrentPage(Math.min(604, Math.max(1, page)));
            setCurrentView('mushaf');
          }}
          onOpenShareStudio={(hadithId) =>
            setShareStudioTarget({ category: 'hadith', hadithId })
          }
        />
      )}

      {/* استوديو النشر والمشاركة (الخطوة 23) */}
      {shareStudioTarget && (
        <ShareStudioModal
          isOpen={true}
          onClose={() => setShareStudioTarget(null)}
          initialCategory={shareStudioTarget.category}
          initialHadithId={shareStudioTarget.hadithId}
          initialZikrId={shareStudioTarget.zikrId}
        />
      )}

      {/* نافذة تفاصيل مواقيت الصلاة والمدن */}
      {isPrayerTimesOpen && (
        <PrayerTimesModal
          isOpen={isPrayerTimesOpen}
          onClose={handleClosePrayerTimes}
          isOnline={isOnline}
        />
      )}

      </Suspense>
      {/* شريط التنقل السفلي لروح وريحان، يختفي في المصحف والإهداء وبطاقة الاستماع */}
      <BottomNav
        currentView={currentView}
        activeDestination={
          isPrayerTimesOpen ? 'prayer'
          : isKhatmahOpen ? 'khatmah'
          : isMemorizationOpen ? 'memorization'
          : isDownloadsOpen ? 'downloads'
          : isUnifiedSearchOpen ? 'search'
          : isUserSpaceOpen ? 'userspace'
          : isNotificationSettingsOpen ? 'notifications'
          : shareStudioTarget ? 'share'
          : null
        }
        isNightMode={isNightMode}
        isVisible={currentView !== 'mushaf' && currentView !== 'dedication' && currentView !== 'listen'}
        actions={{
          onHome: () => setCurrentView('dashboard'),
          onMushaf: () => setCurrentView('mushaf'),
          onPrayer: () => setIsPrayerTimesOpen(true),
          onAzkar: () => setCurrentView('azkar'),
          onTasbih: () => setCurrentView('tasbih'),
          onHadith: () => handleOpenHadithBook(selectedHadithBookId, null),
          onSeerah: () => setCurrentView('seerah'),
          onDuas: () => setCurrentView('duas'),
          onNames: () => setCurrentView('names'),
          onQibla: () => setCurrentView('qibla'),
          onAdhan: () => setCurrentView('adhan'),
          onKhatmah: () => setIsKhatmahOpen(true),
          onMemorization: () => setIsMemorizationOpen(true),
          onReciters: () => { setMushafRecitersSignal((v) => v + 1); setCurrentView('mushaf'); },
          onSources: () => setCurrentView('sources'),
          onDedication: () => setCurrentView('dedication'),
          onDownloads: () => setIsDownloadsOpen(true),
          onSearch: () => setIsUnifiedSearchOpen(true),
          onUserSpace: () => setIsUserSpaceOpen(true),
          onNotifications: () => setIsNotificationSettingsOpen(true),
          onShareStudio: () => setShareStudioTarget({ category: 'ayah' }),
        }}
      />

      {/* شاشة البداية (الخطوة 23): طبقة إهداء افتتاحية فوق
          التطبيق المهيأ خلفها، ثلاث ثوانٍ من ظهورها أو نقرة */}
      {isSplashVisible && (
        <SplashScreen
          key={splashLaunchKey}
          onDismiss={() => setIsSplashVisible(false)}
        />
      )}
      <SwUpdateBanner />
      {/* منطقة إعلان الشاشة لقارئ الشاشة: مخفية بصرياً، تنطق
          اسم كل شاشة جديدة عند الانتقال إليها */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-testid="screen-announcer"
        className="sr-only"
      >
        {screenAnnouncement}
      </div>
    </div>
  );
}
