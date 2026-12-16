import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  Settings,
  Wifi,
  WifiOff,
  Download,
  BookOpen,
  Volume2,
  Clock,
  Moon,
  Sun,
  Trash2,
  Check,
  CheckCircle2,
  HardDrive,
  Maximize2,
  Palette,
  Sliders,
  ChevronLeft,
  RotateCcw
} from 'lucide-react';
import {
  ConnectivityMode,
  OfflinePackStatus,
  getConnectivityMode,
  setConnectivityMode,
  calculateStorageUsage,
  clearDownloadedData,
  getOfflinePackStatuses,
  downloadOfflinePack,
  removeOfflinePack,
  getStorageEstimate,
  formatBytes,
  OFFLINE_SCOPE_ROWS
} from '../utils/downloadManager';
import { CALCULATION_METHODS, CalculationMethodId, AsrMethodId } from '../utils/prayerTimes';
import { toArabicDigits } from '../utils/arabicNumbers';
import { LicensedHadithReader } from './LicensedHadithReader';
import { LicensedHadithBookId } from '../services/licensedHadithService';
import { RuhSvgDefs, RuhCardEmblem } from './RuhCardEmblem';
import {
  MUSHAF_PAPER_PRESETS,
  MUSHAF_INK_PRESETS,
  MUSHAF_FRAME_COLORS,
  MUSHAF_APPEARANCE_MODES,
  MushafSettings,
  getMushafSettings,
  saveMushafSettings,
  resetMushafSettings,
  resolveMushafAppearance,
  MUSHAF_SETTINGS_CHANGED_EVENT,
} from '../utils/mushafSettings';
import {
  COLOR_THEME_CHANGED_EVENT,
  ColorThemeId,
  getSavedColorTheme,
} from '../utils/themeSystem';

interface IslamicSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isNightMode: boolean;
  onToggleNightMode: () => void;
  onOpenAdhanStudio?: () => void;
  onOpenDownloads?: () => void;
  initialSection?: SettingsSectionId | null;
}

type SettingsSectionId = 'connectivity' | 'mushaf' | 'prayer' | 'storage';

export const IslamicSettingsModal: React.FC<IslamicSettingsModalProps> = ({
  isOpen,
  onClose,
  isNightMode,
  onToggleNightMode,
  onOpenAdhanStudio,
  initialSection = null
}) => {
  // نظام الصفحات المستقلة: null يعرض اللوحة التقنية للأقسام، وعند اختيار أي زر يفتح صفحته المستقلة دون تكديس
  const [activeSection, setActiveSection] = useState<SettingsSectionId | null>(initialSection);

  // Connectivity
  const [connectivityMode, setConnMode] = useState<ConnectivityMode>(() => getConnectivityMode());

  // Mushaf settings (متزامن مع مفتاح المصحف ruh_tajweed_coloring_v1)
  const [tajweedEnabled, setTajweedEnabled] = useState<boolean>(() => {
    const primary = localStorage.getItem('ruh_tajweed_coloring_v1');
    if (primary !== null) return primary === 'true';
    return localStorage.getItem('rwr_tajweed_enabled_v1') === 'true';
  });
  const [sideProgressEnabled, setSideProgressEnabled] = useState<boolean>(() => {
    return localStorage.getItem('rwr_side_progress_enabled_v1') !== 'false';
  });
  const [focusModePref, setFocusModePref] = useState<boolean>(() => {
    const primary = localStorage.getItem('rwr_mushaf_focus_mode_v1');
    if (primary !== null) return primary !== 'false';
    const legacy = localStorage.getItem('rwr_default_focus_mode_v1');
    if (legacy !== null) return legacy !== 'false';
    return true;
  });
  const [defaultTafsir, setDefaultTafsir] = useState<string>(() => {
    return localStorage.getItem('rwr_default_tafsir_source_v1') || 'saadi';
  });
  const [autoPlayNextPage, setAutoPlayNextPage] = useState<boolean>(() => {
    return localStorage.getItem('rwr_auto_play_next_page_v1') !== 'false';
  });
  const [mushafScrollMode, setMushafScrollMode] = useState<'page-flip' | 'vertical-scroll'>(() => {
    return localStorage.getItem('rwr_mushaf_scroll_mode_v1') === 'vertical-scroll'
      ? 'vertical-scroll'
      : 'page-flip';
  });
  // مظهر صفحة المصحف (الخطوة 23): ورق وحبر وإطار ومقياس، محفوظ في mushafSettings
  const [mushafAppearance, setMushafAppearance] = useState<MushafSettings>(() => getMushafSettings());
  const [colorTheme, setColorTheme] = useState<ColorThemeId>(() => getSavedColorTheme());

  // Prayer settings
  const [calcMethod, setCalcMethod] = useState<CalculationMethodId>(() => {
    return (localStorage.getItem('rwr_calc_method_v1') as CalculationMethodId) || 'umm_al_qura';
  });
  const [asrMethod, setAsrMethod] = useState<AsrMethodId>(() => {
    return (localStorage.getItem('rwr_asr_method_v1') as AsrMethodId) || 'standard';
  });
  const [hijriOffset, setHijriOffset] = useState<number>(() => {
    return Number(localStorage.getItem('rwr_hijri_offset_days_v1') || 0);
  });

  // Storage & In-app confirmation state (بدون confirm أو alert)
  const [storageUsage, setStorageUsage] = useState({ usedMB: 0, maxMB: 0, percent: 0 });
  const [packStatuses, setPackStatuses] = useState<OfflinePackStatus[]>([]);
  const [downloadingPackId, setDownloadingPackId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<Record<string, number>>({});
  const [confirmPackId, setConfirmPackId] = useState<string | null>(null);
  const [readingPackId, setReadingPackId] = useState<string | null>(null);
  const [packError, setPackError] = useState<string | null>(null);
  const [storageEstimate, setStorageEstimate] = useState<{ usage: number; quota: number } | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState<boolean>(false);
  const [clearSuccessNotice, setClearSuccessNotice] = useState<boolean>(false);

  const refreshPackStatuses = async () => {
    try {
      const statuses = await getOfflinePackStatuses();
      setPackStatuses(statuses);
      setStorageUsage(calculateStorageUsage());
      setStorageEstimate(await getStorageEstimate());
    } catch {
      setPackError('تعذّر فحص حالة الحزم على هذا الجهاز');
    }
  };

  useEffect(() => {
    if (isOpen) {
      setActiveSection(initialSection);
      void refreshPackStatuses();
      setAutoPlayNextPage(localStorage.getItem('rwr_auto_play_next_page_v1') !== 'false');
      setMushafScrollMode(
        localStorage.getItem('rwr_mushaf_scroll_mode_v1') === 'vertical-scroll'
          ? 'vertical-scroll'
          : 'page-flip'
      );
      const primary = localStorage.getItem('ruh_tajweed_coloring_v1');
      setTajweedEnabled(
        primary !== null ? primary === 'true' : localStorage.getItem('rwr_tajweed_enabled_v1') === 'true'
      );
      setSideProgressEnabled(localStorage.getItem('rwr_side_progress_enabled_v1') !== 'false');
      const focusPrimary = localStorage.getItem('rwr_mushaf_focus_mode_v1');
      const focusLegacy = localStorage.getItem('rwr_default_focus_mode_v1');
      setFocusModePref(
        focusPrimary !== null ? focusPrimary !== 'false' : focusLegacy !== null ? focusLegacy !== 'false' : true
      );
      setDefaultTafsir(localStorage.getItem('rwr_default_tafsir_source_v1') || 'saadi');
      setMushafAppearance(getMushafSettings());
      setColorTheme(getSavedColorTheme());
      setShowClearConfirm(false);
      setClearSuccessNotice(false);
    }
  }, [isOpen, initialSection]);

  useEffect(() => {
    const syncAutoAdvance = () => {
      setAutoPlayNextPage(localStorage.getItem('rwr_auto_play_next_page_v1') !== 'false');
    };
    const syncFocusMode = (e: Event) => {
      const customEv = e as CustomEvent<boolean>;
      if (typeof customEv.detail === 'boolean') {
        setFocusModePref(customEv.detail);
      } else {
        const primary = localStorage.getItem('rwr_mushaf_focus_mode_v1');
        setFocusModePref(primary !== null ? primary !== 'false' : true);
      }
    };
    const syncScrollMode = (e: Event) => {
      const customEv = e as CustomEvent<'page-flip' | 'vertical-scroll'>;
      if (customEv.detail === 'page-flip' || customEv.detail === 'vertical-scroll') {
        setMushafScrollMode(customEv.detail);
      } else {
        setMushafScrollMode(
          localStorage.getItem('rwr_mushaf_scroll_mode_v1') === 'vertical-scroll'
            ? 'vertical-scroll'
            : 'page-flip'
        );
      }
    };
    const syncAppearance = (e: Event) => {
      const detail = (e as CustomEvent<MushafSettings>).detail;
      setMushafAppearance(detail || getMushafSettings());
    };
    window.addEventListener('rwr-auto-play-next-page-changed', syncAutoAdvance);
    window.addEventListener('rwr-focus-mode-changed', syncFocusMode);
    window.addEventListener('rwr-mushaf-scroll-mode-changed', syncScrollMode);
    const syncColorTheme = (e: Event) => {
      const detail = (e as CustomEvent<ColorThemeId>).detail;
      setColorTheme(detail || getSavedColorTheme());
    };
    window.addEventListener(MUSHAF_SETTINGS_CHANGED_EVENT, syncAppearance);
    window.addEventListener(COLOR_THEME_CHANGED_EVENT, syncColorTheme);
    window.addEventListener('storage', syncAutoAdvance);
    return () => {
      window.removeEventListener('rwr-auto-play-next-page-changed', syncAutoAdvance);
      window.removeEventListener('rwr-focus-mode-changed', syncFocusMode);
      window.removeEventListener('rwr-mushaf-scroll-mode-changed', syncScrollMode);
      window.removeEventListener(MUSHAF_SETTINGS_CHANGED_EVENT, syncAppearance);
      window.removeEventListener(COLOR_THEME_CHANGED_EVENT, syncColorTheme);
      window.removeEventListener('storage', syncAutoAdvance);
    };
  }, []);

  if (!isOpen) return null;

  const handleConnectivityChange = (mode: ConnectivityMode) => {
    setConnMode(mode);
    setConnectivityMode(mode);
  };

  const handleToggleTajweed = (enabled: boolean) => {
    setTajweedEnabled(enabled);
    localStorage.setItem('ruh_tajweed_coloring_v1', String(enabled));
    localStorage.setItem('rwr_tajweed_enabled_v1', String(enabled));
    window.dispatchEvent(new CustomEvent('rwr-tajweed-changed', { detail: enabled }));
  };

  const handleToggleSideProgress = (enabled: boolean) => {
    setSideProgressEnabled(enabled);
    localStorage.setItem('rwr_side_progress_enabled_v1', String(enabled));
    window.dispatchEvent(new CustomEvent('rwr-side-progress-changed', { detail: enabled }));
  };

  const handleToggleFocusMode = (enabled: boolean) => {
    setFocusModePref(enabled);
    localStorage.setItem('rwr_mushaf_focus_mode_v1', String(enabled));
    localStorage.setItem('rwr_default_focus_mode_v1', String(enabled));
    window.dispatchEvent(new CustomEvent('rwr-focus-mode-changed', { detail: enabled }));
  };

  const handleToggleAutoPlayNextPage = (enabled: boolean) => {
    setAutoPlayNextPage(enabled);
    localStorage.setItem('rwr_auto_play_next_page_v1', String(enabled));
    window.dispatchEvent(new CustomEvent('rwr-auto-play-next-page-changed'));
  };

  const handleChangeMushafScrollMode = (mode: 'page-flip' | 'vertical-scroll') => {
    setMushafScrollMode(mode);
    localStorage.setItem('rwr_mushaf_scroll_mode_v1', mode);
    window.dispatchEvent(new CustomEvent('rwr-mushaf-scroll-mode-changed', { detail: mode }));
  };

  const handleDefaultTafsirChange = (val: string) => {
    setDefaultTafsir(val);
    localStorage.setItem('rwr_default_tafsir_source_v1', val);
    window.dispatchEvent(new CustomEvent('rwr-default-tafsir-changed', { detail: val }));
  };

  const handleMushafAppearanceChange = (patch: Partial<MushafSettings>) => {
    setMushafAppearance(saveMushafSettings({ ...mushafAppearance, ...patch }));
  };

  // أي تعديل يدوي للورق أو الحبر أو الإطار ينقل الوضع إلى مخصص،
  // فيغلب دائماً ولا تستبدله مطابقة السمة بصمت لاحقاً.
  const handleMushafManualColorChange = (patch: Partial<MushafSettings>) => {
    handleMushafAppearanceChange({ ...patch, appearanceMode: 'custom', appearanceSource: 'manual', previousAppearanceMode: 'custom' });
  };

  const resolvedMushafAppearance = resolveMushafAppearance(
    mushafAppearance,
    colorTheme,
    isNightMode
  );

  const handleSaveCalcMethod = (val: CalculationMethodId) => {
    setCalcMethod(val);
    localStorage.setItem('rwr_calc_method_v1', val);
  };

  const handleSaveAsrMethod = (val: AsrMethodId) => {
    setAsrMethod(val);
    localStorage.setItem('rwr_asr_method_v1', val);
  };

  const handleSaveHijriOffset = (delta: number) => {
    const val = Math.max(-2, Math.min(2, hijriOffset + delta));
    setHijriOffset(val);
    localStorage.setItem('rwr_hijri_offset_days_v1', String(val));
  };

  const handleDownloadPack = async (packId: string) => {
    setConfirmPackId(null);
    setPackError(null);
    setDownloadingPackId(packId);
    setDownloadProgress((prev) => ({ ...prev, [packId]: 0 }));
    try {
      await downloadOfflinePack(packId, (percent) => {
        setDownloadProgress((prev) => ({ ...prev, [packId]: percent }));
      });
    } catch (err) {
      setPackError(err instanceof Error ? err.message : 'تعذّر إكمال التنزيل');
    } finally {
      setDownloadingPackId(null);
      await refreshPackStatuses();
    }
  };

  const handleRemovePack = async (packId: string) => {
    setPackError(null);
    try {
      await removeOfflinePack(packId);
    } catch (err) {
      setPackError(err instanceof Error ? err.message : 'تعذّر حذف الحزمة');
    } finally {
      await refreshPackStatuses();
    }
  };

  const handleConfirmClearCache = async () => {
    await clearDownloadedData();
    await refreshPackStatuses();
    setShowClearConfirm(false);
    setClearSuccessNotice(true);
    setTimeout(() => setClearSuccessNotice(false), 3000);
  };

  const sectionsMeta: {
    id: SettingsSectionId;
    title: string;
    shortTitle: string;
    subtitle: string;
    badge: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    {
      id: 'connectivity',
      title: 'الاتصال والتخزين المحلي',
      shortTitle: 'الاتصال والتنزيلات',
      subtitle: 'إدارة نمط التشغيل التلقائي والعمل الكامل دون إنترنت وحالة الحزم المحلية',
      badge:
        connectivityMode === 'offline'
          ? 'دون إنترنت'
          : connectivityMode === 'online'
          ? 'متصل دائماً'
          : 'تلقائي ذكي',
      icon: Wifi
    },
    {
      id: 'mushaf',
      title: 'عرض المصحف والتفاسير',
      shortTitle: 'المصحف والتفاسير',
      subtitle: 'تبديل وضع العرض (تقليب الصفحات أو التمرير العمودي المستمر)، الوضع الشاشي الكامل، والتجويد',
      badge: mushafScrollMode === 'vertical-scroll' ? 'تمرير عمودي مستمر' : 'تقليب الصفحات',
      icon: BookOpen
    },
    {
      id: 'prayer',
      title: 'المواقيت الفلكية والأذان',
      shortTitle: 'المواقيت والأذان',
      subtitle: 'مرجعية الحساب الفلكي، المذهب الفقهي للعصر، معايرة الهجري، واستوديو المؤذنين',
      badge: asrMethod === 'hanafi' ? 'العصر: حنفي' : 'أم القرى · جمهور',
      icon: Clock
    },
    {
      id: 'storage',
      title: 'الذاكرة المؤقتة والمظهر',
      shortTitle: 'الذاكرة والمظهر',
      subtitle: 'التبديل بين النمط الليلي والنهاري، تفريغ الكاش الآمن، وبطاقة الوقف الخيري',
      badge: `${storageUsage.usedMB.toFixed(1)} MB`,
      icon: HardDrive
    }
  ];

  const activeSectionMeta = sectionsMeta.find((s) => s.id === activeSection);

  // مكون مفتاح التبديل التقني الموحد
  const renderTechnicalSwitch = (checked: boolean, onChange: (next: boolean) => void, label: string) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative w-12 h-7 rounded-full border transition-colors duration-200 shrink-0 flex items-center px-0.5 rwr-focus ${
        checked
          ? 'bg-[#047857] border-[#C59B27]'
          : 'bg-slate-300 dark:bg-[#061812] border-slate-400 dark:border-[#243B34]'
      }`}
    >
      <span
        className={`w-5 h-5 rounded-full shadow-sm transition-transform duration-200 flex items-center justify-center ${
          checked
            ? '-translate-x-5 bg-[#F6F2E9] text-[#059669]'
            : 'translate-x-0 bg-white dark:bg-[#D1C7AC] text-slate-500'
        }`}
      >
        {checked && <Check className="w-3 h-3 stroke-[3]" />}
      </span>
    </button>
  );

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
        data-dialog-variant="fullscreen"
      aria-labelledby="technical-settings-title"
      className="fixed inset-0 z-50 w-full h-[100dvh] bg-[#F6F2E9] dark:bg-[#0C1815] text-[#1C1B18] dark:text-[#F6F2E9] font-sans overflow-y-auto overflow-x-hidden flex flex-col animate-fade-in"
    >
      <RuhSvgDefs />

      {/* 1. الشريط العلوي التقني في سطر واحد متناسق دون أي اقتصاص أو تكديس */}
      <header className="sticky top-0 z-30 w-full bg-[#0F2E26]/95 dark:bg-[#071D15]/95 backdrop-blur-md border-b border-[#C59B27]/55 text-[#F6F2E9] px-3 sm:px-6 py-2.5 shadow-sm shrink-0">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          {/* اليمين: زر الرجوع السياقي + العنوان في سطر واحد */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (activeSection !== null) {
                  setActiveSection(null);
                } else {
                  onClose();
                }
              }}
              className="h-9 px-3 rounded-xl bg-[#047857] hover:bg-[#065F46] text-[#F6F2E9] border border-[#C59B27]/55 text-xs font-bold flex items-center gap-1.5 transition active:scale-95 rwr-focus shrink-0 whitespace-nowrap"
              aria-label={activeSection !== null ? 'العودة لقائمة الإعدادات' : 'العودة للشاشة الرئيسية'}
            >
              <ArrowRight className="w-4 h-4 shrink-0" />
              <span>{activeSection !== null ? 'الأقسام' : 'الرئيسية'}</span>
            </button>

            <div className="w-9 h-9 rounded-xl bg-[#142621]/90 border border-[#C59B27]/55 hidden sm:flex items-center justify-center shrink-0">
              <Settings className="w-4 h-4 text-[#C59B27]" />
            </div>

            <div className="min-w-0 overflow-visible">
              <h1
                id="technical-settings-title"
                className="font-bold text-sm sm:text-base text-[#F6F2E9] font-surah-title whitespace-nowrap leading-[1.8] overflow-visible"
              >
                {activeSectionMeta ? activeSectionMeta.title : 'مركز الإعدادات التقنية'}
              </h1>
            </div>
          </div>

          {/* اليسار: شارة الحفظ التلقائي + تبديل المظهر + إغلاق سريع بأبعاد متطابقة */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#142621] border border-[#D8D1C0] text-[11px] font-bold text-[#B8B3A6]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#0A9363]" />
              <span>حفظ تلقائي فوري</span>
            </span>

            <button
              type="button"
              onClick={onToggleNightMode}
              className="w-9 h-9 rounded-xl bg-[#142621] hover:bg-[#047857]/40 border border-[#C59B27]/55 text-[#C59B27] flex items-center justify-center transition active:scale-95 rwr-focus shrink-0"
              title={isNightMode ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الليلي'}
              aria-label="تبديل المظهر"
            >
              {isNightMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {activeSection !== null && (
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-2.5 rounded-xl bg-[#142621] hover:bg-[#047857]/40 border border-[#C59B27]/55 text-[#B8B3A6] hover:text-white text-xs font-bold flex items-center justify-center transition active:scale-95 rwr-focus shrink-0"
                title="العودة مباشرة إلى الشاشة الرئيسية"
              >
                الرئيسية
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 2. المحتوى الرئيسي للصفحة المستقلة بدون أي صناديق متداخلة أو تكديس */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4">
        {/* شريط التنقل الشبكي المتساوي (2×2 على الهاتف و 4 أعمدة على الشاشات الأكبر) — لا ينقص ولا يختفي أي زر */}
        <nav
          aria-label="أقسام الإعدادات التقنية"
          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
        >
          {sectionsMeta.map((sec) => {
            const Icon = sec.icon;
            const isCurrent = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(isCurrent ? null : sec.id)}
                className={`h-11 px-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition active:scale-98 rwr-focus ${
                  isCurrent
                    ? 'bg-gradient-to-r from-[#C5A45E] to-amber-400 text-[#0F2E26] border-[#F5E1A4] shadow-sm'
                    : 'bg-[#FFFDF8] dark:bg-[#0F2E26]/90 text-[#1C1B18] dark:text-[#F6F2E9] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#C59B27]'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isCurrent ? 'text-[#0F2E26]' : 'text-[#047857] dark:text-[#D4AF47]'
                    }`}
                  />
                  <span className="truncate">{sec.shortTitle}</span>
                </span>
                <ChevronLeft
                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                    isCurrent ? '-rotate-90 text-[#0F2E26]' : 'opacity-60'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* الحالة ١: فهرس الإعدادات التقنية (عند عدم فتح قسم فرعي، يظهر كل قسم كزر بطاقة مستقل يفتح صفحته الخاصة) */}
        {activeSection === null && (
          <div className="space-y-3 animate-fade-in">
            {/* شريط الحالة التقنية للنظام في سطر علوي نظيف */}
            <div className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#0F2E26]/90 border border-[#D8D1C0] dark:border-[#243B34] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#059669]/15 dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#D4AF47]/40 flex items-center justify-center shrink-0">
                  <Sliders className="w-5 h-5 text-[#047857] dark:text-[#D4AF47]" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-bold text-sm sm:text-base text-[#0F2E26] dark:text-[#F6F2E9]">
                    منظومة الضبط والتحكم التقني
                  </h2>
                  <p className="text-xs text-[#4A5D52] dark:text-[#B8B3A6] mt-0.5">
                    اختر أي قسم لفتح صفحته المستقلة وضبط تفضيلاتك بدقة دون تكديس
                  </p>
                </div>
              </div>
              <div
                dir="ltr"
                className="px-3 py-1 rounded-xl bg-[#059669]/15 dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#D4AF47]/40 text-xs font-mono font-bold text-[#047857] dark:text-[#D4AF47] whitespace-nowrap"
              >
                {storageUsage.usedMB.toFixed(1)} MB
              </div>
            </div>

            {/* بطاقات الأقسام الأربعة — كل بطاقة تفتح صفحة القسم المستقلة */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {sectionsMeta.map((sec) => {
                const Icon = sec.icon;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSection(sec.id)}
                    className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#0F2E26]/90 hover:bg-[#FAF7F0]/70 dark:hover:bg-[#164936] border border-[#D8D1C0] dark:border-[#243B34] text-right flex flex-col justify-between gap-3 transition shadow-2xs active:scale-99 rwr-focus group"
                  >
                    <div className="flex items-start justify-between gap-3 w-full">
                      <div className="w-10 h-10 rounded-xl bg-[#059669]/15 dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#D4AF47]/40 flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5 text-[#047857] dark:text-[#D4AF47]" />
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#059669]/10 dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] text-[11px] font-bold text-[#047857] dark:text-[#D4AF47] whitespace-nowrap">
                        {sec.badge}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="font-bold text-sm sm:text-base text-[#0F2E26] dark:text-[#F6F2E9] flex items-center justify-between">
                        <span>{sec.title}</span>
                        <ChevronLeft className="w-4 h-4 text-[#047857] dark:text-[#D4AF47] group-hover:-translate-x-1 transition-transform" />
                      </h3>
                      <p className="text-xs text-[#4A5D52] dark:text-[#B8B3A6] leading-relaxed">
                        {sec.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* شريط الوقف الخيري المدمج في سطر واحد متناسق */}
            <div className="p-4 rounded-2xl bg-[#0F2E26] dark:bg-[#071D15] border border-[#C59B27]/55 text-center space-y-1.5 shadow-sm">
              <div className="flex items-center justify-center gap-2 text-xs text-[#B8B3A6]">
                <RuhCardEmblem variant="mushaf-rayhan" size="xs" />
                <span>رَوْحٌ وَرَيْحَانٌ • طبعة مجمع الملك فهد لطباعة المصحف الشريف</span>
              </div>
              <p className="text-xs text-emerald-300 font-semibold">
                صَدَقَةٌ جَارِيَةٌ عَنْ رُوحِ المَرْحُومِ بِإِذْنِ اللهِ:
              </p>
              <p className="font-surah-title font-bold text-lg sm:text-xl text-[#C59B27] whitespace-nowrap leading-[1.8] overflow-visible">
                رَمَضَان أَحْمَد الشَّدَّاد
              </p>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* صفحة القسم ١ المستقلة: الاتصال والتخزين المحلي (دون تكديس) */}
        {/* ============================================================ */}
        {activeSection === 'connectivity' && (
          <div className="space-y-3 animate-fade-in">
            {/* خيارات الاتصال الثلاثة كصفوف تقنية مسطحة ومستقلة دون صناديق متداخلة */}
            {[
              {
                id: 'auto' as ConnectivityMode,
                title: 'الوضع التلقائي الذكي (موصى به)',
                desc: 'استخدام الشبكة عند توفرها والتحول الفوري للذاكرة المحلية عند انقطاع الإنترنت',
                badge: 'تلقائي',
                icon: CheckCircle2
              },
              {
                id: 'online' as ConnectivityMode,
                title: 'وضع الاتصال السحابي المباشر',
                desc: 'جلب التلاوات الصوتية والتفاسير الإضافية مباشرة من الخوادم السحابية',
                badge: 'سحابي',
                icon: Wifi
              },
              {
                id: 'offline' as ConnectivityMode,
                title: 'وضع عدم الاتصال بالإنترنت (Offline)',
                desc: 'يمنع التطبيق من جلب أي محتوى من الشبكة ويعتمد على المحلي والمنزّل فقط، وما ليس منزّلاً يعلن حاجته إلى اتصال',
                badge: 'محلي ١٠٠٪',
                icon: WifiOff
              }
            ].map((item) => {
              const isSelected = connectivityMode === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleConnectivityChange(item.id)}
                  className={`w-full p-4 rounded-2xl border text-right flex items-center justify-between gap-3 transition rwr-focus ${
                    isSelected
                      ? 'bg-[#059669]/15 dark:bg-[#0F2E26] border-2 border-[#059669] dark:border-[#D4AF47] shadow-xs'
                      : 'bg-[#FFFDF8] dark:bg-[#0F2E26]/70 border-[#D8D1C0] dark:border-[#243B34] hover:border-[#C59B27]/55'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected
                          ? 'bg-[#047857] text-[#F6F2E9]'
                          : 'bg-[#059669]/10 dark:bg-[#142621] text-[#047857] dark:text-[#D4AF47]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-[#0F2E26] dark:text-[#F6F2E9]">
                          {item.title}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#059669]/10 dark:bg-[#142621] text-[10px] font-bold text-[#047857] dark:text-[#D4AF47]">
                          {item.badge}
                        </span>
                      </div>
                      <p className="text-xs text-[#4A5D52] dark:text-[#B8B3A6] mt-1 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>

                  <div
                    className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-[#047857] border-[#C59B27] text-white'
                        : 'border-slate-400 dark:border-[#D4AF47]/40'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                </button>
              );
            })}

            {/* نطاق دون إنترنت بدقة: ما يعمل وما يحتاج اتصالاً، بلا تعميم */}
            <div className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#0F2E26]/90 border border-[#D8D1C0] dark:border-[#243B34] space-y-2">
              <span className="font-bold text-xs sm:text-sm text-[#0F2E26] dark:text-[#F6F2E9]">
                ما يعمل دون إنترنت بدقة
              </span>
              <ul className="space-y-1.5">
                {OFFLINE_SCOPE_ROWS.map((row) => (
                  <li
                    key={row.feature}
                    className="flex items-start justify-between gap-3 text-xs leading-relaxed"
                  >
                    <span className="font-bold text-[#0F2E26] dark:text-[#F6F2E9]">
                      {row.feature}
                    </span>
                    <span className="text-left text-[#4A5D52] dark:text-[#B8B3A6]">
                      {row.state}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* حزم العمل دون إنترنت الحقيقية (الخطوة 21): حالة من الكاش وحجم قبل التنزيل */}
            <div className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#0F2E26]/90 border border-[#D8D1C0] dark:border-[#243B34] space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-bold text-xs sm:text-sm text-[#0F2E26] dark:text-[#F6F2E9] flex items-center gap-2">
                  <Download className="w-4 h-4 text-[#047857] dark:text-[#D4AF47] shrink-0" />
                  <span>حزم العمل دون إنترنت</span>
                </span>
                <span dir="ltr" className="px-2.5 py-0.5 rounded-lg bg-[#059669]/15 dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#D4AF47]/40 font-mono text-xs font-bold text-[#047857] dark:text-[#D4AF47] whitespace-nowrap">
                  {storageUsage.usedMB.toFixed(1)} MB
                </span>
              </div>
              <p className="text-[11px] text-[#4A5D52] dark:text-[#B8B3A6] leading-relaxed">
                الحالة مفحوصة من ذاكرة الجهاز فعلياً. لا يبدأ أي تنزيل إلا بعد تأكيدك وحجمه ظاهر قبل التنزيل.
                التلاوات الخارجية تبقى بثاً عبر الإنترنت ولا تُنزَّل.
                {storageEstimate && storageEstimate.quota > 0
                  ? ` مساحة المتصفح المستخدمة ${formatBytes(storageEstimate.usage)} من ${formatBytes(storageEstimate.quota)}.`
                  : ''}
              </p>
              {packError && (
                <p role="alert" className="text-xs font-bold text-rose-700 dark:text-rose-300">{packError}</p>
              )}
              <div className="space-y-2">
                {packStatuses.map((status) => {
                  const isDownloading = downloadingPackId === status.pack.id;
                  const progress = isDownloading
                    ? (downloadProgress[status.pack.id] ?? 0)
                    : status.progress;
                  const stateLabel =
                    status.state === 'bundled'
                      ? 'مضمنة في التطبيق'
                      : status.state === 'complete'
                        ? 'منزّلة كاملة'
                        : status.state === 'partial'
                          ? `جزئية ${status.cachedFiles}/${status.totalFiles} ملفاً`
                          : status.state === 'unavailable'
                            ? 'غير متاحة على هذا المتصفح'
                            : 'غير منزّلة';
                  return (
                    <div key={status.pack.id} className="p-3 rounded-xl bg-white/80 dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] space-y-2">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#0F2E26] dark:text-[#F6F2E9]">{status.pack.title}</div>
                          <div className="text-[11px] text-[#4A5D52] dark:text-[#B8B3A6] mt-0.5">{status.pack.description}</div>
                          {status.pack.notice && (
                            <div className="text-[11px] leading-relaxed text-[#4A5D52] dark:text-[#B8B3A6] mt-1">{status.pack.notice}</div>
                          )}
                        </div>
                        <span className="text-[11px] font-bold whitespace-nowrap text-[#047857] dark:text-[#D4AF47]">
                          {formatBytes(status.pack.sizeBytes)} · {stateLabel}
                        </span>
                      </div>
                      {(isDownloading || status.state === 'partial') && (
                        <div className="w-full h-2 bg-slate-200 dark:bg-[#061812] rounded-full overflow-hidden" aria-label={`تقدم التنزيل ${progress}%`}>
                          <div className="h-full bg-gradient-to-r from-[#087A52] to-[#C5A45E] transition-all" style={{ width: `${progress}%` }} />
                        </div>
                      )}
                      {!status.pack.bundled && status.state !== 'complete' && confirmPackId !== status.pack.id && (
                        <button type="button" disabled={isDownloading || status.state === 'unavailable'} onClick={() => setConfirmPackId(status.pack.id)} className="h-9 px-3 rounded-lg bg-[#047857] hover:bg-[#065F46] disabled:opacity-50 text-white text-xs font-bold">
                          {isDownloading ? `جارٍ التنزيل ${progress}%` : `تنزيل (${formatBytes(status.pack.sizeBytes)})`}
                        </button>
                      )}
                      {confirmPackId === status.pack.id && (
                        <div className="flex items-center gap-2 flex-wrap text-xs">
                          <span className="font-bold">تأكيد تنزيل {formatBytes(status.pack.sizeBytes)} إلى جهازك؟</span>
                          <button type="button" onClick={() => void handleDownloadPack(status.pack.id)} className="px-3 py-1.5 rounded-lg bg-[#047857] text-white font-bold">نعم، نزّل</button>
                          <button type="button" onClick={() => setConfirmPackId(null)} className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 font-bold">إلغاء</button>
                        </div>
                      )}
                      {status.pack.category === 'hadith-licensed' && status.state === 'complete' && (
                        <button type="button" onClick={() => setReadingPackId(readingPackId === status.pack.id ? null : status.pack.id)} className="h-9 px-3 rounded-lg bg-[#047857] hover:bg-[#065F46] text-white text-xs font-bold">
                          {readingPackId === status.pack.id ? 'إغلاق القراءة' : 'قراءة المتون دون إنترنت'}
                        </button>
                      )}
                      {readingPackId === status.pack.id && status.state === 'complete' && (
                        <LicensedHadithReader bookId={status.pack.id.replace('hadith-', '') as LicensedHadithBookId} />
                      )}
                      {!status.pack.essential && (status.state === 'complete' || status.state === 'partial') && !isDownloading && (
                        <button type="button" onClick={() => void handleRemovePack(status.pack.id)} className="h-9 px-3 rounded-lg bg-rose-600/15 hover:bg-rose-600/25 border border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs font-bold">
                          حذف الحزمة من الجهاز
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* صفحة القسم ٢ المستقلة: عرض المصحف والتفاسير (دون تكديس)   */}
        {/* ============================================================ */}
        {activeSection === 'mushaf' && (
          <div className="space-y-3 animate-fade-in">
            {/* 0. خيار تبديل وضع العرض في MushafViewer: تقليب الصفحات أو التمرير العمودي المستمر (Infinite Vertical Scroll) */}
            <div className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#0F2E26]/90 border-2 border-[#059669]/45 dark:border-[#D4AF47]/55 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#059669]/15 dark:bg-[#142621] text-[#047857] dark:text-[#D4AF47] flex items-center justify-center shrink-0 mt-0.5">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-sm text-[#0F2E26] dark:text-[#F6F2E9]">
                        نمط عرض وتصفح صفحات المصحف الشريف
                      </h3>
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#059669]/15 dark:bg-[#142621] text-[#047857] dark:text-[#D4AF47] font-bold">
                        {mushafScrollMode === 'vertical-scroll' ? 'التمرير العمودي المستمر' : 'تقليب الصفحات'}
                      </span>
                    </div>
                    <p className="text-xs text-[#4A5D52] dark:text-[#B8B3A6] mt-1 leading-relaxed">
                      اختر بين تقليب الصفحات الأفقي التقليدي أو التمرير العمودي المستمر (Infinite Vertical Scroll) لراحة القراءة المتواصلة
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleChangeMushafScrollMode('page-flip')}
                  className={`p-3 rounded-xl border text-right flex items-center justify-between gap-2.5 transition rwr-focus ${
                    mushafScrollMode === 'page-flip'
                      ? 'bg-[#047857] text-white border-[#C59B27] shadow-xs font-bold'
                      : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#1C1B18] dark:text-[#B8B3A6] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#C59B27]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold">تقليب الصفحات (Page Flip)</div>
                    <div className={`text-[10px] mt-0.5 ${mushafScrollMode === 'page-flip' ? 'text-emerald-100' : 'opacity-75'}`}>
                      تصفح المصحف صفحةً بصفحة بالسحب الجانبي
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      mushafScrollMode === 'page-flip'
                        ? 'bg-[#C59B27] text-[#0F2E26] border-white'
                        : 'border-slate-400 dark:border-[#D4AF47]/40'
                    }`}
                  >
                    {mushafScrollMode === 'page-flip' && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleChangeMushafScrollMode('vertical-scroll')}
                  className={`p-3 rounded-xl border text-right flex items-center justify-between gap-2.5 transition rwr-focus ${
                    mushafScrollMode === 'vertical-scroll'
                      ? 'bg-[#047857] text-white border-[#C59B27] shadow-xs font-bold'
                      : 'bg-[#FFFDF8] dark:bg-[#142621] text-[#1C1B18] dark:text-[#B8B3A6] border-[#D8D1C0] dark:border-[#243B34] hover:border-[#C59B27]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold">التمرير العمودي المستمر</div>
                    <div className={`text-[10px] mt-0.5 ${mushafScrollMode === 'vertical-scroll' ? 'text-emerald-100' : 'opacity-75'}`}>
                      قراءة انسيابية متصلة للأعلى والأسفل (Infinite Scroll)
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      mushafScrollMode === 'vertical-scroll'
                        ? 'bg-[#C59B27] text-[#0F2E26] border-white'
                        : 'border-slate-400 dark:border-[#D4AF47]/40'
                    }`}
                  >
                    {mushafScrollMode === 'vertical-scroll' && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </button>
              </div>
            </div>

            {/* مظهر صفحة المصحف (الخطوة 23): ورق وحبر وإطار ومقياس مع معاينة */}
            <div className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#0F2E26]/90 border border-[#D8D1C0] dark:border-[#243B34] space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#059669]/15 dark:bg-[#142621] text-[#047857] dark:text-[#D4AF47] flex items-center justify-center shrink-0 mt-0.5">
                  <Palette className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-[#0F2E26] dark:text-[#F6F2E9]">مظهر صفحة المصحف</h3>
                  <p className="text-xs text-[#4A5D52] dark:text-[#B8B3A6] mt-1 leading-relaxed">
                    الكريمي المشترك افتراضياً كما ورقة المصحف، والسمات الملونة تغير الورق والإطار بوصفات معتمدة، أو كريمي ثابت، أو مخصص يدوي يغلب دائماً. يطبق فوراً نهاراً وليلاً ويحفظ على جهازك
                  </p>
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-[#0F2E26] dark:text-[#F6F2E9] mb-2">وضع مظهر المصحف</div>
                <div className="grid grid-cols-3 gap-2" role="group" aria-label="وضع مظهر المصحف">
                  {MUSHAF_APPEARANCE_MODES.map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      data-testid={`mushaf-appearance-mode-${mode.id}`}
                      aria-pressed={mushafAppearance.appearanceMode === mode.id}
                      aria-label={`${mode.nameAr}: ${mode.descriptionAr}`}
                      onClick={() => handleMushafAppearanceChange({ appearanceMode: mode.id, appearanceSource: mode.id === 'custom' ? 'manual' : mode.id, previousAppearanceMode: mode.id === 'theme' ? mushafAppearance.previousAppearanceMode : mode.id })}
                      className={`min-h-[48px] p-2 rounded-xl border text-center transition rwr-focus ${mushafAppearance.appearanceMode === mode.id ? 'border-[#C59B27] ring-2 ring-[#C59B27]/40 font-bold' : 'border-[#D8D1C0] dark:border-[#243B34]'}`}
                    >
                      <span className="block text-[12px] text-[#0F2E26] dark:text-[#F6F2E9]">{mode.nameAr}</span>
                      <span className="block text-[10px] leading-relaxed text-[#4A5D52] dark:text-[#B8B3A6] mt-1">{mode.descriptionAr}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* معاينة حية */}
              <div
                data-testid="mushaf-appearance-preview"
                className="mx-auto w-full max-w-[320px] rounded-md px-4 py-5 text-center transition-all"
                style={{
                  backgroundColor: resolvedMushafAppearance.paperHex,
                  color: resolvedMushafAppearance.inkHex,
                  border: mushafAppearance.showFrame
                    ? `3px solid ${resolvedMushafAppearance.frameHex}`
                    : '3px solid transparent',
                  boxShadow: mushafAppearance.showFrame
                    ? `inset 0 0 0 2px ${resolvedMushafAppearance.frameBandHex}`
                    : 'none',
                }}
              >
                <div
                  className="font-mushaf-uthmani leading-relaxed transition-all"
                  style={{ fontSize: `${Math.round(26 * mushafAppearance.displayScale)}px` }}
                >
                  صفحة المصحف
                </div>
                <div className="font-mushaf-uthmani text-lg leading-relaxed" aria-hidden="true">ۖ ۚ ﴿١﴾</div>
                <div className="text-[11px] mt-1 opacity-80">
                  {resolvedMushafAppearance.labelAr} · تباين الحبر {toArabicDigits(resolvedMushafAppearance.contrastRatio.toFixed(1)).replace('.', '٫')} إلى ١
                </div>
                {resolvedMushafAppearance.isWeakContrast && (
                  <div role="alert" className="text-[11px] font-bold mt-1">
                    هذه التركيبة ضعيفة التباين وغير مناسبة للقراءة، اختر لوناً آخر
                  </div>
                )}
              </div>

              <div>
                <div className="text-xs font-bold text-[#0F2E26] dark:text-[#F6F2E9] mb-2">لون الورق</div>
                <div className="grid grid-cols-3 gap-2">
                  {MUSHAF_PAPER_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={mushafAppearance.appearanceMode === 'custom' && mushafAppearance.paperColor === preset.id}
                      onClick={() => handleMushafManualColorChange({ paperColor: preset.id })}
                      className={`p-2 rounded-xl border text-right transition rwr-focus ${mushafAppearance.appearanceMode === 'custom' && mushafAppearance.paperColor === preset.id ? 'border-[#C59B27] ring-2 ring-[#C59B27]/40 font-bold' : 'border-[#D8D1C0] dark:border-[#243B34]'}`}
                    >
                      <span
                        className="block h-7 rounded-lg border mb-1.5"
                        style={{
                          backgroundColor: isNightMode ? preset.nightBgHex : preset.bgHex,
                          borderColor: preset.previewBorder,
                        }}
                      />
                      <span className="text-[11px] text-[#0F2E26] dark:text-[#F6F2E9]">{preset.nameAr}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-[#0F2E26] dark:text-[#F6F2E9] mb-2">لون الحبر</div>
                <div className="grid grid-cols-4 gap-2">
                  {MUSHAF_INK_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={mushafAppearance.appearanceMode === 'custom' && mushafAppearance.inkColor === preset.id}
                      onClick={() => handleMushafManualColorChange({ inkColor: preset.id })}
                      className={`p-2 rounded-xl border text-center transition rwr-focus ${mushafAppearance.appearanceMode === 'custom' && mushafAppearance.inkColor === preset.id ? 'border-[#C59B27] ring-2 ring-[#C59B27]/40 font-bold' : 'border-[#D8D1C0] dark:border-[#243B34]'}`}
                    >
                      <span
                        className="mx-auto block w-7 h-7 rounded-full border border-black/10 mb-1.5"
                        style={{ backgroundColor: isNightMode ? preset.nightHex : preset.dayHex }}
                      />
                      <span className="text-[11px] text-[#0F2E26] dark:text-[#F6F2E9]">{preset.nameAr}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="text-xs font-bold text-[#0F2E26] dark:text-[#F6F2E9]">لون الإطار وإظهاره</div>
                  {renderTechnicalSwitch(
                    mushafAppearance.showFrame,
                    (next) => handleMushafManualColorChange({ showFrame: next }),
                    'إظهار إطار صفحة المصحف'
                  )}
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {MUSHAF_FRAME_COLORS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={mushafAppearance.appearanceMode === 'custom' && mushafAppearance.frameColor === preset.id}
                      onClick={() => handleMushafManualColorChange({ frameColor: preset.id, showFrame: true })}
                      className={`p-2 rounded-xl border text-center transition rwr-focus ${mushafAppearance.appearanceMode === 'custom' && mushafAppearance.frameColor === preset.id ? 'border-[#C59B27] ring-2 ring-[#C59B27]/40 font-bold' : 'border-[#D8D1C0] dark:border-[#243B34]'}`}
                    >
                      <span
                        className="mx-auto block w-7 h-7 rounded-lg border-4 mb-1.5"
                        style={{ borderColor: isNightMode ? preset.nightPrimary : preset.primary }}
                      />
                      <span className="text-[11px] text-[#0F2E26] dark:text-[#F6F2E9]">{preset.nameAr}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="mushaf-display-scale" className="text-xs font-bold text-[#0F2E26] dark:text-[#F6F2E9]">
                    مقياس عرض الصفحة
                  </label>
                  <span className="text-xs font-bold text-[#047857] dark:text-[#D4AF47]">
                    {toArabicDigits(Math.round(mushafAppearance.displayScale * 100))}٪
                  </span>
                </div>
                <input
                  id="mushaf-display-scale"
                  type="range"
                  min={0.8}
                  max={1.6}
                  step={0.05}
                  value={mushafAppearance.displayScale}
                  onChange={(e) => handleMushafAppearanceChange({ displayScale: Number(e.target.value) })}
                  aria-label="مقياس عرض صفحة المصحف"
                  className="w-full accent-[#059669] cursor-pointer"
                />
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-[#4A5D52] dark:text-[#B8B3A6]">٨٠٪ إلى ١٦٠٪</span>
                  <button
                    type="button"
                    onClick={() => setMushafAppearance(resetMushafSettings())}
                    className="text-[11px] font-bold text-[#047857] dark:text-[#D4AF47] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> إعادة المظهر الافتراضي
                  </button>
                </div>
              </div>
            </div>

            {/* 1. القراءة بالوضع الشاشي الكامل (وضع التركيز) */}
            <div className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#0F2E26]/90 border border-[#D8D1C0] dark:border-[#D4AF47]/40 flex items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#059669]/15 dark:bg-[#142621] text-[#047857] dark:text-[#D4AF47] flex items-center justify-center shrink-0 mt-0.5">
                  <Maximize2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-sm text-[#0F2E26] dark:text-[#F6F2E9]">
                      وضع القراءة بتركيز (Focus Mode)
                    </h3>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#059669]/15 dark:bg-[#142621] text-[#047857] dark:text-[#D4AF47] font-bold">
                      Immersive Mode
                    </span>
                  </div>
                  <p className="text-xs text-[#4A5D52] dark:text-[#B8B3A6] mt-1 leading-relaxed">
                    إخفاء كافة الأشرطة والأزرار عند النقر المزدوج على متن الصفحة داخل المصحف، وإظهارها مجدداً عند النقر مرة أخرى
                  </p>
                </div>
              </div>
              {renderTechnicalSwitch(focusModePref, handleToggleFocusMode, 'تفعيل وضع التركيز والوضع الشاشي الكامل')}
            </div>

            {/* 2. تلوين أحكام التجويد */}
            <div className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#0F2E26]/90 border border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#059669]/15 dark:bg-[#142621] text-[#047857] dark:text-[#D4AF47] flex items-center justify-center shrink-0 mt-0.5">
                  <Palette className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-[#0F2E26] dark:text-[#F6F2E9]">
                    تلوين علامات التجويد في طبقة النص
                  </h3>
                  <p className="text-xs text-[#4A5D52] dark:text-[#B8B3A6] mt-1 leading-relaxed">
                    عند التفعيل تُعرض طبقة النص العثماني بدل صورة الصفحة، ملوّنة علامات المد والغنة والقلقلة الظاهرة في الرسم؛ تلوين عرض فقط لا قواعد نصية
                  </p>
                </div>
              </div>
              {renderTechnicalSwitch(tajweedEnabled, handleToggleTajweed, 'تفعيل تلوين علامات التجويد')}
            </div>

            {/* 3. التلاوة التلقائية للصفحة التالية */}
            <div className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#0F2E26]/90 border border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#059669]/15 dark:bg-[#142621] text-[#047857] dark:text-[#D4AF47] flex items-center justify-center shrink-0 mt-0.5">
                  <Volume2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-[#0F2E26] dark:text-[#F6F2E9]">
                    التلاوة التلقائية للصفحة التالية
                  </h3>
                  <p className="text-xs text-[#4A5D52] dark:text-[#B8B3A6] mt-1 leading-relaxed">
                    الانتقال التلقائي لتلاوة الصفحة التالية فور انتهاء تلاوة الصفحة الحالية
                  </p>
                </div>
              </div>
              {renderTechnicalSwitch(autoPlayNextPage, handleToggleAutoPlayNextPage, 'تفعيل التلاوة التلقائية للصفحة التالية')}
            </div>

            {/* 4. مؤشر نسبة الإنجاز الجانبي */}
            <div className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#0F2E26]/90 border border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#059669]/15 dark:bg-[#142621] text-[#047857] dark:text-[#D4AF47] flex items-center justify-center shrink-0 mt-0.5">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-[#0F2E26] dark:text-[#F6F2E9]">
                    مؤشر الإنجاز في الهامش الجانبي
                  </h3>
                  <p className="text-xs text-[#4A5D52] dark:text-[#B8B3A6] mt-1 leading-relaxed">
                    إظهار مؤشر التقدم في السورة الحالية على هامش القراءة
                  </p>
                </div>
              </div>
              {renderTechnicalSwitch(sideProgressEnabled, handleToggleSideProgress, 'تفعيل مؤشر الإنجاز الجانبي')}
            </div>

            {/* 5. كتاب التفسير الافتراضي */}
            <div className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#0F2E26]/90 border border-[#D8D1C0] dark:border-[#243B34] space-y-2.5">
              <label
                htmlFor="default-tafsir-select"
                className="block text-xs sm:text-sm font-bold text-[#0F2E26] dark:text-[#F6F2E9]"
              >
                المصدر الافتراضي للتفسير وعلوم القرآن:
              </label>
              <select
                id="default-tafsir-select"
                value={defaultTafsir}
                onChange={(e) => handleDefaultTafsirChange(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl text-xs sm:text-sm font-bold text-[#0F2E26] dark:text-[#F6F2E9] focus:outline-none focus:border-[#C59B27]"
              >
                <option value="saadi">تيسير الكريم الرحمن في تفسير كلام المنان (تفسير السعدي)</option>
                <option value="ibnkathir">تفسير القرآن العظيم (تفسير ابن كثير)</option>
                <option value="tabari">جامع البيان في تأويل آي القرآن (تفسير الطبري)</option>
                <option value="qurtubi">الجامع لأحكام القرآن (تفسير القرطبي)</option>
                <option value="baghawi">معالم التنزيل (تفسير البغوي)</option>
                <option value="asbab">أسباب النزول للواحدي</option>
                <option value="irab">الجدول في إعراب القرآن الكريم</option>
              </select>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* صفحة القسم ٣ المستقلة: المواقيت الفلكية والأذان (دون تكديس) */}
        {/* ============================================================ */}
        {activeSection === 'prayer' && (
          <div className="space-y-3 animate-fade-in">
            {/* 1. معايرة التاريخ الهجري */}
            <div className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#0F2E26]/90 border border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                <h3 className="font-bold text-sm text-[#0F2E26] dark:text-[#F6F2E9]">
                  معايرة التقويم الهجري (رؤية الهلال)
                </h3>
                <p className="text-xs text-[#4A5D52] dark:text-[#B8B3A6] mt-1">
                  تقديم أو تأخير اليوم الهجري بمقدار يوم أو يومين لمطابقة الرؤية الشرعية في بلدك
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSaveHijriOffset(-1)}
                  className="w-9 h-9 rounded-xl bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#D4AF47]/40 font-bold text-xs text-[#0F2E26] dark:text-[#F6F2E9] hover:border-[#C59B27] transition"
                >
                  −١
                </button>
                <span
                  dir="ltr"
                  className="w-14 h-9 rounded-xl bg-[#059669]/10 dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-center font-mono font-bold text-sm text-[#047857] dark:text-[#D4AF47]"
                >
                  {hijriOffset > 0 ? `+${hijriOffset}` : hijriOffset}
                </span>
                <button
                  type="button"
                  onClick={() => handleSaveHijriOffset(1)}
                  className="w-9 h-9 rounded-xl bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#D4AF47]/40 font-bold text-xs text-[#0F2E26] dark:text-[#F6F2E9] hover:border-[#C59B27] transition"
                >
                  +١
                </button>
                {hijriOffset !== 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setHijriOffset(0);
                      localStorage.setItem('rwr_hijri_offset_days_v1', '0');
                    }}
                    className="w-9 h-9 rounded-xl bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#D4AF47]/40 flex items-center justify-center text-[#047857] dark:text-[#D4AF47]"
                    title="إعادة الضبط إلى الصفر"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* 2. مرجعية الحساب الفلكي */}
            <div className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#0F2E26]/90 border border-[#D8D1C0] dark:border-[#243B34] space-y-2.5">
              <label
                htmlFor="calc-method-select"
                className="block text-xs sm:text-sm font-bold text-[#0F2E26] dark:text-[#F6F2E9]"
              >
                مرجعية الحساب الفلكي لمواقيت الصلاة:
              </label>
              <select
                id="calc-method-select"
                value={calcMethod}
                onChange={(e) => handleSaveCalcMethod(e.target.value as CalculationMethodId)}
                className="w-full px-3.5 py-2.5 bg-[#FFFDF8] dark:bg-[#142621] border border-[#D8D1C0] dark:border-[#D4AF47]/40 rounded-xl text-xs sm:text-sm font-bold text-[#0F2E26] dark:text-[#F6F2E9] focus:outline-none focus:border-[#C59B27]"
              >
                {CALCULATION_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nameAr} — {m.subnameAr}
                  </option>
                ))}
              </select>
            </div>

            {/* 3. المذهب الفقهي لحساب العصر */}
            <div className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#0F2E26]/90 border border-[#D8D1C0] dark:border-[#243B34] space-y-2.5">
              <span className="block text-xs sm:text-sm font-bold text-[#0F2E26] dark:text-[#F6F2E9]">
                المذهب الفقهي لحساب وقت صلاة العصر:
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSaveAsrMethod('standard')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 ${
                    asrMethod === 'standard'
                      ? 'bg-[#047857] text-white border-[#C59B27] shadow-2xs'
                      : 'bg-[#FFFDF8] dark:bg-[#142621] border-[#D8D1C0] dark:border-[#243B34] text-[#1C1B18] dark:text-[#B8B3A6]'
                  }`}
                >
                  {asrMethod === 'standard' && <Check className="w-3.5 h-3.5" />}
                  <span>الجمهور (ظل مثل الشيء)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveAsrMethod('hanafi')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 ${
                    asrMethod === 'hanafi'
                      ? 'bg-[#047857] text-white border-[#C59B27] shadow-2xs'
                      : 'bg-[#FFFDF8] dark:bg-[#142621] border-[#D8D1C0] dark:border-[#243B34] text-[#1C1B18] dark:text-[#B8B3A6]'
                  }`}
                >
                  {asrMethod === 'hanafi' && <Check className="w-3.5 h-3.5" />}
                  <span>المذهب الحنفي (ظلا الشيء)</span>
                </button>
              </div>
            </div>

            {/* 4. فتح استوديو المؤذنين المستقل */}
            {onOpenAdhanStudio && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdhanStudio();
                }}
                className="w-full p-4 rounded-2xl bg-gradient-to-r from-[#C5A45E] to-amber-400 hover:brightness-105 text-[#0F2E26] border border-[#F5E1A4] font-bold text-xs sm:text-sm flex items-center justify-between gap-2 shadow-sm active:scale-99 transition rwr-focus"
              >
                <span className="flex items-center gap-2">
                  <Volume2 className="w-5 h-5 shrink-0" />
                  <span>فتح استوديو المؤذنين وتخصيص أصوات الأذان لكل صلاة</span>
                </span>
                <ChevronLeft className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* صفحة القسم ٤ المستقلة: الذاكرة المؤقتة والمظهر (دون تكديس) */}
        {/* ============================================================ */}
        {activeSection === 'storage' && (
          <div className="space-y-3 animate-fade-in">
            {/* 1. المظهر والوضع الليلي */}
            <div className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#0F2E26]/90 border border-[#D8D1C0] dark:border-[#243B34] flex items-center justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                <h3 className="font-bold text-sm text-[#0F2E26] dark:text-[#F6F2E9]">
                  نمط العرض البصري (الوضع الليلي / النهاري)
                </h3>
                <p className="text-xs text-[#4A5D52] dark:text-[#B8B3A6] mt-1">
                  التبديل الفوري بين السمة النهارية العاجية والسمة الليلية الزمردية المريحة للعين
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleNightMode}
                className="h-10 px-4 rounded-xl bg-[#047857] hover:bg-[#065F46] border border-[#C59B27]/55 text-[#F6F2E9] text-xs font-bold flex items-center gap-2 transition active:scale-95 shrink-0"
              >
                {isNightMode ? (
                  <>
                    <Sun className="w-4 h-4 text-[#D4AF47]" />
                    <span>تفعيل الوضع النهاري</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-[#D4AF47]" />
                    <span>تفعيل الوضع الليلي</span>
                  </>
                )}
              </button>
            </div>

            {/* 2. تفريغ الذاكرة المؤقتة دون المساس بالختمات والعلامات */}
            <div className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#0F2E26]/90 border border-rose-500/35 space-y-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-rose-700 dark:text-rose-300">
                    إدارة وتفريغ الذاكرة المؤقتة (Cache)
                  </h3>
                  <p className="text-xs text-[#4A5D52] dark:text-[#B8B3A6] mt-1">
                    حذف حزم التنزيل الاختيارية (التفسير الميسر وبيانات مركز تفسير) من الجهاز، دون المساس بالمصحف والخط وختماتك وعلاماتك
                  </p>
                </div>
                {!showClearConfirm && (
                  <button
                    type="button"
                    onClick={() => setShowClearConfirm(true)}
                    className="h-10 px-3.5 rounded-xl bg-rose-600/15 hover:bg-rose-600/25 border border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-1.5 transition shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>تفريغ الكاش</span>
                  </button>
                )}
              </div>

              {showClearConfirm && (
                <div className="p-3 rounded-xl bg-rose-950/90 border border-rose-500/50 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-rose-100">
                  <span className="font-bold">
                    هل تؤكد حذف حزم التنزيل الاختيارية من الجهاز؟ (لن تتأثر علاماتك أو ختمتك، ويمكن إعادة تنزيلها)
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleConfirmClearCache()}
                      className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold"
                    >
                      تأكيد التفريغ
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowClearConfirm(false)}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}

              {clearSuccessNotice && (
                <div className="p-3 rounded-xl bg-[#059669]/20 border border-[#0A9363] text-[#047857] dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0A9363] shrink-0" />
                  <span>تم حذف حزم التنزيل الاختيارية من الجهاز مع الحفاظ على ختماتك وعلاماتك.</span>
                </div>
              )}
            </div>

            {/* 3. بطاقة الوقف الخيري والصدقة الجارية بسطر مركزي واحد دون صناديق متداخلة */}
            <div className="p-5 rounded-2xl bg-[#0F2E26] dark:bg-[#071D15] border border-[#C59B27]/55 text-center space-y-2 shadow-sm">
              <span className="font-bold text-[#D4AF47] font-surah-title text-sm block leading-[1.8]">
                رَوْحٌ وَرَيْحَانٌ • طبعة مجمع الملك فهد لطباعة المصحف الشريف
              </span>
              <p className="text-emerald-300 text-xs font-semibold">
                صَدَقَةٌ جَارِيَةٌ عَنْ رُوحِ المَرْحُومِ بِإِذْنِ اللهِ:
              </p>
              <p className="font-surah-title font-bold text-[clamp(1.25rem,4.8vw,1.65rem)] text-[#C59B27] whitespace-nowrap tracking-normal leading-[1.85] overflow-visible">
                رَمَضَان أَحْمَد الشَّدَّاد
              </p>
              <p className="text-[11px] text-[#B8B3A6]">
                غفر الله له ورحمه وأسكنه فسيح جناته وجميع موتى المسلمين
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
