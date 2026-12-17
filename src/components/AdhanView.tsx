import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useBackHandler } from '../hooks/useBackHandler';
import { BACK_PRIORITY } from '../utils/accessibility';
import {
  ArrowRight,
  Bell,
  BellOff,
  Play,
  Square,
  Volume2,
  VolumeX,
  Check,
  MapPin,
  Sunrise,
  Sun,
  CloudSun,
  Sunset,
  MoonStar,
  ChevronDown,
  Smartphone,
} from 'lucide-react';
import {
  ADHAN_VOICES_LIST,
  LICENSED_ADHAN_VOICES,
  AdhanConfig,
  AdhanMode,
  PrayerKey,
  applyUnifiedAdhanVoice,
  getAdhanConfig,
  saveAdhanConfig,
  getAdhanVoiceById,
  playAdhanPreview,
  stopAdhanPreview,
} from '../utils/adhanManager';
import {
  POPULAR_CITIES,
  CALCULATION_METHODS,
  LocationCity,
  CalculationMethodId,
  AsrMethodId,
  calculatePrayerTimes,
  formatTime12HourAr,
  resolveCityTimeZone,
} from '../utils/prayerTimes';
import { InstallAppButton } from './InstallAppButton';
import { SILENT_BYPASS_NOTICE, setAdhanLockScreen } from '../utils/silentBypass';

interface AdhanViewProps {
  onBack: () => void;
  prayerSettingsVersion: number;
  onConfigUpdated?: (config: AdhanConfig) => void;
  onPreviewFullScreenAdhan?: (prayerKey: PrayerKey) => void;
}

const PRAYER_META: {
  key: PrayerKey;
  label: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { key: 'fajr', label: 'الفجر', Icon: Sunrise },
  { key: 'dhuhr', label: 'الظهر', Icon: Sun },
  { key: 'asr', label: 'العصر', Icon: CloudSun },
  { key: 'maghrib', label: 'المغرب', Icon: Sunset },
  { key: 'isha', label: 'العشاء', Icon: MoonStar },
];

/**
 * قائمة اختيار المؤذن تعرض اسم المؤذن فقط، بلا دولة ولا وصف
 * ولا ترخيص ولا مدة في سطر الخيار؛ النسبة والترخيص حيث يلزمان
 * قانونياً في «المزيد» تحت حقوق الأصوات، لا في سطر الخيار.
 */
function muezzinDisplayName(name: string): string {
  return name.replace(/^أذان مرخّص — /, '');
}

function readSavedPrayerSettings(): {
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
    // defaults
  }

  return { city, methodId, asrMethodId };
}

export const AdhanView: React.FC<AdhanViewProps> = ({
  onBack,
  prayerSettingsVersion,
  onConfigUpdated,
  onPreviewFullScreenAdhan,
}) => {
  const [config, setConfig] = useState<AdhanConfig>(() => getAdhanConfig());
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [playingPreviewKey, setPlayingPreviewKey] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const [isMoreOpen, setIsMoreOpen] = useState<boolean>(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [notificationState, setNotificationState] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  // زر الرجوع عبر مكدس الرجوع الموحد: يغلق قائمة الأصوات أولاً
  // (dropdown)، ثم يطوي «المزيد» (طيّ خارج نافذة نمطية)، ثم
  // يرجع من الشاشة نفسها بمعالج App الأدنى أولوية.
  useBackHandler(isDropdownOpen, BACK_PRIORITY.dropdown, () => {
    setIsDropdownOpen(false);
    return true;
  });
  useBackHandler(isMoreOpen, BACK_PRIORITY.collapseOutsideDialog, () => {
    setIsMoreOpen(false);
    return true;
  });
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // مزامنة حالة شاشة القفل مع خيار الأذان المحفوظ عند الفتح
    setAdhanLockScreen(getAdhanConfig().bypassSilentMode);
    return () => {
      stopAdhanPreview();
    };
  }, []);

  useEffect(() => {
    if (!isDropdownOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsDropdownOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    // المؤذن المختار ظاهر عند الفتح بلا تمرير يدوي طويل
    dropdownRef.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: 'nearest' });
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isDropdownOpen]);

  const prayerSettings = useMemo(
    () => readSavedPrayerSettings(),
    [prayerSettingsVersion]
  );

  const todaySummary = useMemo(
    () =>
      calculatePrayerTimes(prayerSettings.city.lat, prayerSettings.city.lng, new Date(), {
        methodId: prayerSettings.methodId,
        asrMethodId: prayerSettings.asrMethodId,
        timeZone: resolveCityTimeZone(prayerSettings.city),
      }),
    [prayerSettings]
  );

  // اسم طريقة الحساب المستخدمة فعلاً، يظهر في «المزيد» بجانب المدينة
  const currentMethodMeta =
    CALCULATION_METHODS.find((m) => m.id === prayerSettings.methodId) ||
    CALCULATION_METHODS[0];

  const selectedVoice = getAdhanVoiceById(config.selectedVoiceId);

  const persistConfig = (nextConfig: AdhanConfig) => {
    // أي حفظ من هذه الشاشة يبقي المؤذن موحداً للصلوات الخمس
    const next = applyUnifiedAdhanVoice(nextConfig, nextConfig.selectedVoiceId);
    setConfig(next);
    saveAdhanConfig(next);
    onConfigUpdated?.(next);
    window.dispatchEvent(new Event('rwr-adhan-config-updated'));
  };

  const handleToggleMaster = () => {
    const nextEnabled = !config.masterEnabled;
    if (!nextEnabled) {
      stopAdhanPreview();
      setPlayingVoiceId(null);
      setPlayingPreviewKey(null);
    }
    persistConfig({
      ...config,
      masterEnabled: nextEnabled,
    });
  };

  const handleTogglePrayer = (key: PrayerKey) => {
    persistConfig({
      ...config,
      [key]: {
        ...config[key],
        enabled: !config[key].enabled,
      },
    });
  };

  const handlePrayerModeChange = (key: PrayerKey, mode: AdhanMode) => {
    persistConfig({
      ...config,
      [key]: {
        ...config[key],
        mode,
      },
    });
  };

  const handleToggleBypassSilent = () => {
    const next = !config.bypassSilentMode;
    persistConfig({ ...config, bypassSilentMode: next });
    // تفعيل خيار الأذان يجعله يظهر على شاشة القفل ويوقظ الشاشة
    setAdhanLockScreen(next);
  };

  const handleToggleVibration = () => {
    persistConfig({
      ...config,
      vibrationEnabled: !config.vibrationEnabled,
    });
  };

  const handlePreReminderChange = (minutes: number) => {
    persistConfig({
      ...config,
      preAdhanReminderMinutes: minutes,
    });
  };

  const testVibration = () => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([200, 100, 200, 100, 300]);
    }
  };

  // مؤذن واحد للصلوات الخمس كلها: الاختيار يُطبَّق على الخمس،
  // ولا مؤذن مختلف لكل صلاة ولا فجر مختلف.
  const handleSelectVoice = (voiceId: string) => {
    persistConfig(applyUnifiedAdhanVoice(config, voiceId));
    setIsDropdownOpen(false);
  };

  const handleVolumeChange = (volume: number) => {
    persistConfig({
      ...config,
      volume,
    });
  };

  const handlePlayToggle = (voiceId: string, e?: React.MouseEvent, previewKey?: string) => {
    if (e) {
      e.stopPropagation();
    }
    setAudioError(null);

    const activePreviewKey = previewKey || voiceId;
    if (playingPreviewKey === activePreviewKey) {
      stopAdhanPreview();
      setPlayingVoiceId(null);
      setPlayingPreviewKey(null);
      return;
    }

    setPlayingVoiceId(voiceId);
    setPlayingPreviewKey(activePreviewKey);
    playAdhanPreview(
      voiceId,
      false,
      config.volume,
      () => {
        setPlayingVoiceId(null);
        setPlayingPreviewKey(null);
      },
      {
        onError: () => {
          setPlayingVoiceId(null);
          setPlayingPreviewKey(null);
          setAudioError('تعذّر تشغيل صوت الأذان حالياً، تحقق من اتصال الإنترنت ثم أعد المحاولة.');
        },
      }
    );
  };

  const handleRequestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await Notification.requestPermission();
      setNotificationState(result);
    } catch {
      // ignore permission errors
    }
  };

  const enabledCount = config.masterEnabled
    ? PRAYER_META.filter(({ key }) => config[key].enabled).length
    : 0;

  return (
    <div dir="rtl" className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-5 pb-10 space-y-4">
      {/* شريط العنوان والرجوع */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[42px] px-3.5 rounded-xl border inline-flex items-center gap-2 text-sm font-bold transition-colors active:scale-95 cursor-pointer rwr-focus"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-text-heading)',
          }}
        >
          <ArrowRight className="w-4 h-4" />
          <span>الرئيسية</span>
        </button>

        <div className="flex items-center gap-2">
          <Volume2 className="w-5 h-5" style={{ color: 'var(--theme-primary-text)' }} />
          <h2
            className="font-surah-title font-bold text-xl sm:text-2xl"
            style={{ color: 'var(--theme-text-heading)' }}
          >
            الأذان والتنبيهات
          </h2>
        </div>

        <div className="w-[76px]" aria-hidden="true" />
      </div>

      {/*
        قائمة واحدة بسيطة عند الفتح: المؤذن، والتشغيل، والصلوات
        الخمس بأوقاتها سطراً لكل صلاة، ثم «المزيد» يكشف الباقي كله.
      */}
      <section
        aria-label="الأذان"
        className="rounded-[26px] border p-4 sm:p-5 space-y-4 shadow-[0_10px_28px_-16px_color-mix(in_srgb,var(--theme-hero-bg)_14%,transparent)]"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        {/* المؤذن: صوت واحد للصلوات الخمس، بمعاينة/إيقاف */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              className="text-sm sm:text-[15px] font-extrabold"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              المؤذن
            </label>
            <span className="text-xs font-semibold" style={{ color: 'var(--theme-text-muted)' }}>
              صوت واحد للصلوات الخمس
            </span>
          </div>

          <div className="relative" ref={dropdownRef}>
            <div
              className="w-full rounded-2xl border p-2.5 flex items-center justify-between gap-2"
              style={{
                backgroundColor: 'var(--theme-reading-bg)',
                borderColor: isDropdownOpen ? 'var(--theme-primary)' : 'var(--theme-border)',
              }}
            >
              <button
                type="button"
                data-testid="adhan-voice-dropdown-trigger"
                onClick={() => setIsDropdownOpen((prev) => !prev)}
                aria-expanded={isDropdownOpen}
                aria-haspopup="listbox"
                className="flex-1 min-h-[40px] px-2 text-right flex items-center justify-between gap-2 cursor-pointer focus:outline-none min-w-0"
              >
                <span
                  className="text-sm font-extrabold truncate"
                  style={{ color: 'var(--theme-text-heading)' }}
                >
                  {muezzinDisplayName(selectedVoice.name)}
                </span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                    isDropdownOpen ? 'rotate-180' : ''
                  }`}
                  style={{ color: 'var(--theme-text-muted)' }}
                />
              </button>

              <button
                type="button"
                data-testid="adhan-play-toggle"
                onClick={(e) => handlePlayToggle(selectedVoice.id, e)}
                aria-label={
                  playingVoiceId === selectedVoice.id
                    ? `إيقاف تجربة ${muezzinDisplayName(selectedVoice.name)}`
                    : `تشغيل تجربة ${muezzinDisplayName(selectedVoice.name)}`
                }
                className="min-h-[40px] px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold transition-all active:scale-95 cursor-pointer rwr-focus shrink-0"
                style={{
                  backgroundColor:
                    playingVoiceId === selectedVoice.id
                      ? 'var(--theme-accent-strong)'
                      : 'var(--theme-primary)',
                  color: playingVoiceId === selectedVoice.id ? 'var(--theme-on-accent-strong)' : 'var(--theme-on-primary)',
                }}
              >
                {playingVoiceId === selectedVoice.id ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>إيقاف</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>تجربة</span>
                  </>
                )}
              </button>
            </div>

            {/*
              قائمة منبثقة قصيرة فوق الصفحة: لا تنسدل داخل التدفق
              ولا تدفع ما تحتها، وتُمرَّر داخلها، والاختيار أو
              الرجوع أو الضغط خارجها يغلقها. كل خيار باسم المؤذن
              فقط، مع زر معاينته.
            */}
            {isDropdownOpen && (
              <div
                role="listbox"
                aria-label="قائمة المؤذنين"
                data-testid="adhan-voice-dropdown-menu"
                className="absolute inset-x-0 top-full z-40 mt-2 rounded-2xl border p-2.5 max-h-[min(300px,45dvh)] overflow-y-auto overscroll-contain space-y-1 shadow-2xl animate-fade-in"
                style={{
                  backgroundColor: 'var(--theme-surface)',
                  borderColor: 'var(--theme-border)',
                }}
              >
                {ADHAN_VOICES_LIST.map((voice) => {
                  const isSelected = voice.id === config.selectedVoiceId;
                  const isPlaying = playingVoiceId === voice.id;
                  return (
                    <div
                      key={voice.id}
                      role="option"
                      aria-selected={isSelected}
                      className="rounded-xl border px-3 py-2 flex items-center justify-between gap-2 transition-colors"
                      style={{
                        backgroundColor: isSelected
                          ? 'var(--theme-primary-soft)'
                          : 'var(--theme-reading-bg)',
                        borderColor: isSelected
                          ? 'var(--theme-primary)'
                          : 'var(--theme-border)',
                      }}
                    >
                      <button
                        type="button"
                        data-testid={`adhan-option-${voice.id}`}
                        onClick={() => handleSelectVoice(voice.id)}
                        className="flex-1 text-right min-w-0 flex items-center gap-2 cursor-pointer focus:outline-none py-1"
                      >
                        <span
                          className="text-xs sm:text-sm font-bold truncate"
                          style={{ color: 'var(--theme-text-heading)' }}
                        >
                          {muezzinDisplayName(voice.name)}
                        </span>
                        {isSelected && (
                          <Check
                            className="w-4 h-4 shrink-0 mr-auto"
                            style={{ color: 'var(--theme-primary-text)' }}
                          />
                        )}
                      </button>

                      <button
                        type="button"
                        data-testid={`adhan-preview-${voice.id}`}
                        onClick={(e) => handlePlayToggle(voice.id, e)}
                        aria-label={
                          isPlaying
                            ? `إيقاف تجربة ${muezzinDisplayName(voice.name)}`
                            : `تشغيل تجربة ${muezzinDisplayName(voice.name)}`
                        }
                        className="min-h-[34px] px-2.5 py-1 rounded-lg border inline-flex items-center gap-1 text-xs font-bold transition-colors active:scale-95 cursor-pointer rwr-focus shrink-0"
                        style={{
                          backgroundColor: isPlaying
                            ? 'var(--theme-accent-strong)'
                            : 'var(--theme-surface)',
                          borderColor: isPlaying
                            ? 'var(--theme-accent-strong)'
                            : 'var(--theme-border)',
                          color: isPlaying ? 'var(--theme-on-accent-strong)' : 'var(--theme-primary-text)',
                        }}
                      >
                        {isPlaying ? (
                          <>
                            <Square className="w-3 h-3 fill-current" />
                            <span>إيقاف</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3 h-3 fill-current" />
                            <span>تشغيل</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {audioError && (
            <p className="text-xs font-semibold" style={{ color: 'var(--theme-accent-strong)' }}>
              {audioError}
            </p>
          )}
        </div>

        {/* التشغيل: مفتاح التفعيل العام */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t"
          style={{ borderColor: 'var(--theme-border)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0"
              style={{
                backgroundColor: config.masterEnabled
                  ? 'var(--theme-primary-soft)'
                  : 'var(--theme-reading-bg)',
                borderColor: 'var(--theme-border)',
                color: config.masterEnabled ? 'var(--theme-primary-text)' : 'var(--theme-text-muted)',
              }}
            >
              {config.masterEnabled ? (
                <Volume2 className="w-5 h-5" />
              ) : (
                <VolumeX className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h3
                className="text-sm sm:text-base font-extrabold"
                style={{ color: 'var(--theme-text-heading)' }}
              >
                {config.masterEnabled ? 'تنبيه الأذان مفعّل' : 'الأذان متوقف كلياً'}
              </h3>
              <p className="text-xs font-medium" style={{ color: 'var(--theme-text-muted)' }}>
                {config.masterEnabled
                  ? `يؤذن التطبيق عند دخول وقت الصلوات المفعّلة (${enabledCount}/5) بصوت المؤذن المختار.`
                  : 'تم إيقاف الأذان لجميع الصلوات ويمكنك إعادة تفعيله في أي وقت.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="adhan-master-toggle"
            onClick={handleToggleMaster}
            aria-pressed={config.masterEnabled}
            className="min-h-[42px] px-4 py-2 rounded-2xl border inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold transition-all active:scale-95 cursor-pointer rwr-focus shrink-0"
            style={{
              backgroundColor: config.masterEnabled
                ? 'var(--theme-surface-alt)'
                : 'var(--theme-primary)',
              borderColor: config.masterEnabled ? 'var(--theme-border)' : 'var(--theme-primary)',
              color: config.masterEnabled ? 'var(--theme-text-heading)' : 'var(--theme-on-primary)',
            }}
          >
            {config.masterEnabled ? (
              <>
                <BellOff className="w-4 h-4" />
                <span>إيقاف الأذان كلياً</span>
              </>
            ) : (
              <>
                <Bell className="w-4 h-4" />
                <span>تفعيل الأذان</span>
              </>
            )}
          </button>
        </div>

        {/* الصلوات الخمس بأوقاتها، سطر لكل صلاة مع مفتاح تفعيلها */}
        <div
          className={`space-y-2 pt-4 border-t transition-opacity ${
            config.masterEnabled ? 'opacity-100' : 'opacity-55'
          }`}
          style={{ borderColor: 'var(--theme-border)' }}
          aria-label="تنبيهات الصلوات الخمس"
        >
          {PRAYER_META.map(({ key, label, Icon }) => {
            const isEnabled = config.masterEnabled && config[key].enabled;
            const prayerItem = todaySummary.prayers.find((p) => p.id === key);
            return (
              <div
                key={key}
                className="rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors"
                style={{
                  backgroundColor: isEnabled
                    ? 'var(--theme-surface-alt)'
                    : 'var(--theme-reading-bg)',
                  borderColor: 'var(--theme-border)',
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: isEnabled
                        ? 'var(--theme-primary-soft)'
                        : 'var(--theme-surface)',
                      borderColor: 'var(--theme-border)',
                      color: isEnabled ? 'var(--theme-primary-text)' : 'var(--theme-text-muted)',
                    }}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <p
                    className="text-sm font-extrabold"
                    style={{ color: 'var(--theme-text-heading)' }}
                  >
                    صلاة {label}
                  </p>
                  <p
                    className="text-xs font-semibold tabular-nums"
                    style={{ color: 'var(--theme-text-muted)' }}
                  >
                    {prayerItem ? formatTime12HourAr(prayerItem.timeStr) : ''}
                  </p>
                </div>

                <button
                  type="button"
                  data-testid={`adhan-prayer-toggle-${key}`}
                  disabled={!config.masterEnabled}
                  onClick={() => handleTogglePrayer(key)}
                  aria-pressed={isEnabled}
                  aria-label={`${isEnabled ? 'إيقاف' : 'تفعيل'} أذان ${label}`}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border inline-flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer rwr-focus shrink-0 disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: isEnabled ? 'var(--theme-primary)' : 'var(--theme-surface)',
                    borderColor: isEnabled ? 'var(--theme-primary)' : 'var(--theme-border)',
                    color: isEnabled ? 'var(--theme-on-primary)' : 'var(--theme-text-muted)',
                  }}
                >
                  {isEnabled ? (
                    <>
                      <Bell className="w-3.5 h-3.5" />
                      <span>مفعّل</span>
                    </>
                  ) : (
                    <>
                      <BellOff className="w-3.5 h-3.5" />
                      <span>متوقف</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* المزيد: يكشف الباقي كله، صفر حذف ميزة */}
        <button
          type="button"
          data-testid="adhan-more-toggle"
          onClick={() => setIsMoreOpen((prev) => !prev)}
          aria-expanded={isMoreOpen}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl border inline-flex items-center justify-center gap-2 text-sm font-extrabold transition-all active:scale-[0.99] cursor-pointer rwr-focus"
          style={{
            backgroundColor: 'var(--theme-surface-alt)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-text-heading)',
          }}
        >
          <span>{isMoreOpen ? 'طيّ المزيد' : 'المزيد'}</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${isMoreOpen ? 'rotate-180' : ''}`}
            style={{ color: 'var(--theme-text-muted)' }}
          />
        </button>

        {isMoreOpen && (
          <div data-testid="adhan-more-panel" className="space-y-5 pt-1">
            {/* مستوى الصوت */}
            <div
              className="rounded-2xl border p-3.5"
              style={{
                backgroundColor: 'var(--theme-reading-bg)',
                borderColor: 'var(--theme-border)',
              }}
            >
              <label className="flex items-center gap-3">
                <Volume2 className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-primary-text)' }} />
                <span className="text-xs font-bold shrink-0" style={{ color: 'var(--theme-text-muted)' }}>
                  مستوى الصوت
                </span>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={config.volume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  className="flex-1 accent-[var(--theme-primary)] cursor-pointer"
                  aria-label="مستوى صوت الأذان"
                />
                <span
                  className="text-xs font-bold tabular-nums w-10 text-left"
                  style={{ color: 'var(--theme-text-heading)' }}
                >
                  {config.volume}%
                </span>
              </label>
            </div>

            {/* وضع كل صلاة (كامل/مختصر/صامت) ومعاينتها بالمؤذن الموحد */}
            <div className="space-y-2.5">
              <h3
                className="text-sm sm:text-[15px] font-extrabold"
                style={{ color: 'var(--theme-text-heading)' }}
              >
                وضع كل صلاة ومعاينتها
              </h3>
              {PRAYER_META.map(({ key, label }) => (
                <div key={key} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-10">
                    <label htmlFor={`adhan-prayer-mode-${key}`} className="block text-[11px] font-bold mb-1" style={{ color: 'var(--theme-text-muted)' }}>
                      وضع صوت {label}:
                    </label>
                    <select
                      id={`adhan-prayer-mode-${key}`}
                      data-testid={`adhan-prayer-mode-${key}`}
                      value={config[key].mode}
                      onChange={(e) => handlePrayerModeChange(key, e.target.value as AdhanMode)}
                      className="w-full min-h-[38px] px-3 py-2 rounded-xl border text-xs font-bold rwr-focus"
                      style={{ backgroundColor: 'var(--theme-reading-bg)', borderColor: 'var(--theme-border)', color: 'var(--theme-text-heading)' }}
                    >
                      <option value="full">أذان كامل بصوت المؤذن</option>
                      <option value="short">تكبيرتان فقط (مختصر)</option>
                      <option value="silent">صامت — إشعار واهتزاز دون صوت</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      data-testid={`adhan-prayer-preview-${key}`}
                      onClick={(e) => handlePlayToggle(selectedVoice.id, e, `prayer-${key}`)}
                      className="w-full min-h-[38px] px-2.5 py-2 rounded-xl border inline-flex items-center justify-center gap-1 text-xs font-bold cursor-pointer rwr-focus"
                      style={{
                        backgroundColor: playingPreviewKey === `prayer-${key}` ? 'var(--theme-accent-strong)' : 'var(--theme-surface)',
                        borderColor: playingPreviewKey === `prayer-${key}` ? 'var(--theme-accent-strong)' : 'var(--theme-border)',
                        color: playingPreviewKey === `prayer-${key}` ? 'var(--theme-on-primary)' : 'var(--theme-primary-text)',
                      }}
                      title={`معاينة أذان ${label}`}
                    >
                      {playingPreviewKey === `prayer-${key}` ? (
                        <><Square className="w-3.5 h-3.5 fill-current shrink-0" /><span>إيقاف</span></>
                      ) : (
                        <><Play className="w-3.5 h-3.5 fill-current shrink-0" /><span>معاينة</span></>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* المدينة وطريقة الحساب */}
            <div className="space-y-1.5 pt-4 border-t" style={{ borderColor: 'var(--theme-border)' }}>
              <span
                className="inline-flex items-center gap-1 text-xs font-semibold"
                style={{ color: 'var(--theme-text-muted)' }}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{prayerSettings.city.name}</span>
              </span>
              <p
                className="text-xs font-semibold"
                style={{ color: 'var(--theme-text-muted)' }}
                data-testid="adhan-calc-method"
              >
                طريقة الحساب: {currentMethodMeta.nameAr} ({currentMethodMeta.subnameAr})
                {todaySummary.highLatitudeNoteAr && (
                  <span className="block mt-1 text-[var(--theme-accent-strong)] dark:text-[var(--theme-hero-accent)]">{todaySummary.highLatitudeNoteAr}</span>
                )}
              </p>
            </div>

            {/* تجاوز الوضع الساكن للأذان وحده، يحدده المستخدم هنا */}
            <div className="pt-4 border-t" style={{ borderColor: 'var(--theme-border)' }} aria-label="تجاوز الوضع الساكن للأذان">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0" style={{ backgroundColor: config.bypassSilentMode ? 'var(--theme-primary-soft)' : 'var(--theme-reading-bg)', borderColor: 'var(--theme-border)', color: config.bypassSilentMode ? 'var(--theme-primary-text)' : 'var(--theme-text-muted)' }}>
                    <Volume2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-[15px] font-extrabold" style={{ color: 'var(--theme-text-heading)' }}>تجاوز الوضع الساكن للأذان والظهور على شاشة القفل</h3>
                    <p className="text-xs font-medium" style={{ color: 'var(--theme-text-muted)' }}>{SILENT_BYPASS_NOTICE}</p>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="adhan-silent-bypass-toggle"
                  onClick={handleToggleBypassSilent}
                  aria-pressed={config.bypassSilentMode}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer rwr-focus"
                  style={{ backgroundColor: config.bypassSilentMode ? 'var(--theme-primary)' : 'var(--theme-surface)', borderColor: config.bypassSilentMode ? 'var(--theme-primary)' : 'var(--theme-border)', color: config.bypassSilentMode ? 'var(--theme-on-primary)' : 'var(--theme-text-muted)' }}
                >
                  {config.bypassSilentMode ? <><Check className="w-3.5 h-3.5" /><span>مفعّل</span></> : <span>معطّل</span>}
                </button>
              </div>
            </div>

            {/* الاهتزاز */}
            <div className="pt-4 border-t" style={{ borderColor: 'var(--theme-border)' }} aria-label="الاهتزاز عند التنبيه">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0" style={{ backgroundColor: config.vibrationEnabled ? 'var(--theme-primary-soft)' : 'var(--theme-reading-bg)', borderColor: 'var(--theme-border)', color: config.vibrationEnabled ? 'var(--theme-primary-text)' : 'var(--theme-text-muted)' }}>
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-[15px] font-extrabold" style={{ color: 'var(--theme-text-heading)' }}>الاهتزاز عند التنبيه</h3>
                    <p className="text-xs font-medium" style={{ color: 'var(--theme-text-muted)' }}>على الأجهزة الداعمة، مع الأذان أو في الوضع الصامت وتنبيه الاستعداد.</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button type="button" onClick={testVibration} className="min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer rwr-focus" style={{ backgroundColor: 'var(--theme-surface-alt)', borderColor: 'var(--theme-border)', color: 'var(--theme-text-heading)' }}>
                    تجربة
                  </button>
                  <button
                    type="button"
                    data-testid="adhan-vibration-toggle"
                    onClick={handleToggleVibration}
                    aria-pressed={config.vibrationEnabled}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl border inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer rwr-focus"
                    style={{ backgroundColor: config.vibrationEnabled ? 'var(--theme-primary)' : 'var(--theme-surface)', borderColor: config.vibrationEnabled ? 'var(--theme-primary)' : 'var(--theme-border)', color: config.vibrationEnabled ? 'var(--theme-on-primary)' : 'var(--theme-text-muted)' }}
                  >
                    {config.vibrationEnabled ? <><Check className="w-3.5 h-3.5" /><span>مفعّل</span></> : <span>معطّل</span>}
                  </button>
                </div>
              </div>
            </div>

            {/* تنبيه الاستعداد قبل دخول الوقت */}
            <div className="space-y-2.5 pt-4 border-t" style={{ borderColor: 'var(--theme-border)' }}>
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-accent-strong)' }} />
                <h3 className="text-sm sm:text-[15px] font-extrabold" style={{ color: 'var(--theme-text-heading)' }}>تنبيه الاستعداد قبل دخول الوقت</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label="تنبيه الاستعداد المسبق">
                {[
                  { value: 0, label: 'معطّل' },
                  { value: 5, label: 'قبل ٥ دقائق' },
                  { value: 10, label: 'قبل ١٠ دقائق' },
                  { value: 15, label: 'قبل ١٥ دقيقة' },
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    data-testid={`adhan-pre-reminder-${item.value}`}
                    onClick={() => handlePreReminderChange(item.value)}
                    aria-pressed={config.preAdhanReminderMinutes === item.value}
                    className="min-h-[40px] px-2 py-2 rounded-xl border text-xs font-bold cursor-pointer rwr-focus"
                    style={{
                      backgroundColor: config.preAdhanReminderMinutes === item.value ? 'var(--theme-primary)' : 'var(--theme-reading-bg)',
                      borderColor: config.preAdhanReminderMinutes === item.value ? 'var(--theme-primary)' : 'var(--theme-border)',
                      color: config.preAdhanReminderMinutes === item.value ? 'var(--theme-on-primary)' : 'var(--theme-text-muted)',
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="text-[11.5px] font-medium" style={{ color: 'var(--theme-text-muted)' }}>
                يعمل تنبيه الاستعداد أثناء فتح التطبيق، ويُجدول أيضاً مع Service Worker عند منح إذن الإشعارات.
              </p>
            </div>

            {/* إذن إشعارات الأذان والهاتف مغلق + معاينة شاشة الأذان الكاملة */}
            <div className="space-y-2.5 pt-4 border-t" style={{ borderColor: 'var(--theme-border)' }}>
              {notificationState !== 'unsupported' && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    className="flex items-center gap-2 text-xs font-semibold"
                    style={{ color: 'var(--theme-text-muted)' }}
                  >
                    <Bell className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-accent-strong)' }} />
                    <span>
                      {notificationState === 'granted'
                        ? 'إشعارات الأذان على شاشة القفل مفعّلة.'
                        : 'فعّل الإشعارات ليصلك تنبيه الأذان والشاشة مطفأة.'}
                    </span>
                  </div>
                  {notificationState !== 'granted' && (
                    <button
                      type="button"
                      onClick={handleRequestNotifications}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer rwr-focus"
                      style={{
                        backgroundColor: 'var(--theme-primary-soft)',
                        borderColor: 'var(--theme-primary)',
                        color: 'var(--theme-primary-text)',
                      }}
                    >
                      تفعيل الإشعارات
                    </button>
                  )}
                </div>
              )}

              {onPreviewFullScreenAdhan && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div
                    className="flex items-center gap-2 text-[11.5px] font-medium"
                    style={{ color: 'var(--theme-text-muted)' }}
                  >
                    <Smartphone className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-primary-text)' }} />
                    <span>لأفضل أداء للأذان والهاتف مقفل، ثبّت التطبيق على الشاشة الرئيسية وفعّل الإشعارات.</span>
                    <InstallAppButton />
                  </div>
                  <button
                    type="button"
                    data-testid="preview-fullscreen-adhan-btn"
                    onClick={() => onPreviewFullScreenAdhan('maghrib')}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer rwr-focus shrink-0"
                    style={{
                      backgroundColor: 'var(--theme-surface-alt)',
                      borderColor: 'var(--theme-border)',
                      color: 'var(--theme-text-heading)',
                    }}
                  >
                    تجربة شاشة الأذان الكاملة
                  </button>
                </div>
              )}
            </div>

            {/* حقوق الأصوات: النسبة والترخيص هنا، لا في سطر خيار المؤذن */}
            <div className="space-y-2 pt-4 border-t" style={{ borderColor: 'var(--theme-border)' }}>
              <h3
                className="text-sm sm:text-[15px] font-extrabold"
                style={{ color: 'var(--theme-text-heading)' }}
              >
                حقوق الأصوات
              </h3>
              <p
                data-testid="adhan-undocumented-voices-notice"
                className="text-xs font-semibold leading-relaxed"
                style={{ color: 'var(--theme-text-muted)' }}
              >
                حقوق تسجيلات الأذان الأربعة عشر الأصلية غير موثقة بعد؛
                تبقى كلها كما هي موثقة في سجل المصادر، ولا يُدّعى لها
                ترخيص حتى يثبت إذن كل تسجيل. وبجانبها إضافتان مرخّصتان
                CC0 1.0 من Wikimedia Commons بنسبتهما الظاهرة هنا،
                بثاً خارجياً اختيارياً لا بديلاً عن أي صوت، ولا تُقدَّمان
                أذان فجر مخصصاً لعدم إثبات التثويب والسماع البشري بعد.
                وكل الأصوات في القائمة، ومنها تسجيلات الفجر، تُختار
                مؤذناً واحداً للصلوات الخمس كلها.
              </p>
              {LICENSED_ADHAN_VOICES.map((voice) => (
                <p
                  key={voice.id}
                  className="text-xs font-semibold leading-relaxed"
                  style={{ color: 'var(--theme-text-muted)' }}
                >
                  {muezzinDisplayName(voice.name)} — {voice.attribution}
                  {voice.sourceUrl && (
                    <>
                      {' '}
                      <a
                        href={voice.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline rwr-focus"
                        style={{ color: 'var(--theme-primary-text)' }}
                      >
                        المصدر
                      </a>
                    </>
                  )}
                  {voice.licenseUrl && (
                    <>
                      {' · '}
                      <a
                        href={voice.licenseUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline rwr-focus"
                        style={{ color: 'var(--theme-primary-text)' }}
                      >
                        الترخيص {voice.licenseName}
                      </a>
                    </>
                  )}
                </p>
              ))}
              <p
                className="text-xs font-semibold leading-relaxed"
                style={{ color: 'var(--theme-text-muted)' }}
              >
                صوتا الشيخ علي بن أحمد ملا والشيخ مصطفى إسماعيل محفوظان
                موثقين في سجل المصادر ولا يُعرضان حالياً، لتعذر إثبات مصدر
                موثق الحقوق لهما؛ يعرضان متى ثبت مصدر مرخّص.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
