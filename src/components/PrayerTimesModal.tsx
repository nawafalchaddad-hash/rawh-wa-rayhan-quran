import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Clock,
  MapPin,
  Volume2,
  Compass,
  Check,
  Navigation,
  Sliders,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import {
  POPULAR_CITIES,
  CALCULATION_METHODS,
  LocationCity,
  CalculationMethodId,
  AsrMethodId,
  calculatePrayerTimes,
  resolveCityTimeZone,
  calculateQibla,
  formatRemainingTime,
  ClockFormat,
  getSavedClockFormat,
  saveClockFormat,
  formatClockTime
} from '../utils/prayerTimes';
import { toArabicDigits } from '../utils/arabicNumbers';
import { RuhCardEmblem } from './RuhCardEmblem';
import { ARAB_COUNTRIES } from '../data/arabLocations';
import {
  SavedLocationChoice,
  LocationErrorGuidance,
  getLocationErrorGuidance,
  getSavedLocationChoice,
  isLocationDeferred,
  shouldShowLocationPrompt,
  requestLocalBrowserGeolocation,
  saveGpsLocationLocally,
  saveManualArabLocationLocally,
} from '../utils/locationManager';
import { LocationPermissionPrompt, LocationDeferredNotice } from './LocationPermissionPrompt';

interface PrayerTimesModalProps {
  isOpen: boolean;
  onClose: () => void;
  isOnline: boolean;
  onOpenAdhanStudio?: () => void;
}

export const PrayerTimesModal: React.FC<PrayerTimesModalProps> = ({
  isOpen,
  onClose,
  onOpenAdhanStudio
}) => {
  const [selectedCity, setSelectedCity] = useState<LocationCity>(() => {
    try {
      const saved = localStorage.getItem('rwr_selected_city_v2');
      if (saved) return JSON.parse(saved);
    } catch {}
    return POPULAR_CITIES[0]; // مكة المكرمة
  });

  const [calcMethod, setCalcMethod] = useState<CalculationMethodId>(() => {
    return (localStorage.getItem('rwr_calc_method_v1') as CalculationMethodId) || 'umm_al_qura';
  });

  const [asrMethod, setAsrMethod] = useState<AsrMethodId>(() => {
    return (localStorage.getItem('rwr_asr_method_v1') as AsrMethodId) || 'standard';
  });

  const [showLocationPrompt, setShowLocationPrompt] = useState<boolean>(
    () => shouldShowLocationPrompt()
  );
  const [locationDeferred, setLocationDeferred] = useState<boolean>(
    () => isLocationDeferred()
  );
  const [isUsingGPS, setIsUsingGPS] = useState<boolean>(() => {
    const saved = getSavedLocationChoice();
    return saved?.mode === 'gps';
  });
  const [customCoords, setCustomCoords] = useState<{ lat: number; lng: number } | null>(() => {
    const saved = getSavedLocationChoice();
    if (saved?.mode === 'gps') {
      return { lat: saved.lat, lng: saved.lng };
    }
    return null;
  });
  const [arabCountryId, setArabCountryId] = useState<string>(() => {
    const saved = getSavedLocationChoice();
    return saved?.countryId || ARAB_COUNTRIES[0].id;
  });
  const [arabGovernorateId, setArabGovernorateId] = useState<string>(() => {
    const saved = getSavedLocationChoice();
    const country = ARAB_COUNTRIES.find((c) => c.id === saved?.countryId) || ARAB_COUNTRIES[0];
    const gov = country.governorates.find((g) => g.id === saved?.governorateId) || country.governorates[0];
    return gov.id;
  });
  const [arabCityId, setArabCityId] = useState<string>(() => {
    const saved = getSavedLocationChoice();
    const country = ARAB_COUNTRIES.find((c) => c.id === saved?.countryId) || ARAB_COUNTRIES[0];
    const gov = country.governorates.find((g) => g.id === saved?.governorateId) || country.governorates[0];
    const city = gov.cities.find((ct) => ct.id === saved?.cityId) || gov.cities[0];
    return city.id;
  });
  const [gpsStatusMessage, setGpsStatusMessage] = useState<{ type: 'info' | 'warning'; text: string } | null>(null);
  const [gpsGuidance, setGpsGuidance] = useState<LocationErrorGuidance | null>(null);
  const [activeTab, setActiveTab] = useState<'schedule' | 'qibla' | 'settings'>('schedule');
  const [clockFormat, setClockFormat] = useState<ClockFormat>(() => getSavedClockFormat());
  const handleSelectClockFormat = (format: ClockFormat) => {
    setClockFormat(format);
    saveClockFormat(format);
  };

  const [now, setNow] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setLocationDeferred(isLocationDeferred());
    if (shouldShowLocationPrompt()) {
      setShowLocationPrompt(true);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const activeArabCountry =
    ARAB_COUNTRIES.find((c) => c.id === arabCountryId) || ARAB_COUNTRIES[0];
  const activeArabGov =
    activeArabCountry.governorates.find((g) => g.id === arabGovernorateId) ||
    activeArabCountry.governorates[0];

  const lat = customCoords ? customCoords.lat : selectedCity.lat;
  const lng = customCoords ? customCoords.lng : selectedCity.lng;

  // الحساب الفلكي مرة كل دقيقة لا كل ثانية؛ العدّاد وحده
  // يتحدث بالثانية من وقت الصلاة القادمة المحسوب، فلا تعاد
  // حسابات المواقيت ولا رسم النافذة ثقيلاً مع كل نبضة.
  const nowMinute = Math.floor(now.getTime() / 60000);
  const cityTimeZone = customCoords ? undefined : resolveCityTimeZone(selectedCity);
  const summary = useMemo(
    () => calculatePrayerTimes(lat, lng, new Date(nowMinute * 60000), {
      methodId: calcMethod,
      asrMethodId: asrMethod,
      timeZone: cityTimeZone
    }),
    [lat, lng, nowMinute, calcMethod, asrMethod, cityTimeZone]
  );
  const { prayers, nextPrayer, highLatitudeNoteAr } = summary;
  const remainingSeconds = nextPrayer
    ? Math.max(0, Math.floor((nextPrayer.timestamp - now.getTime()) / 1000))
    : summary.remainingSeconds;

  const qiblaInfo = useMemo(() => calculateQibla(lat, lng), [lat, lng]);
  // الخطوة 8: الحارس نفسه في شاشة القبلة؛ داخل مكة لا تُعرض زاوية
  // اعتباطية من إحداثيات مركز المدينة القريبة من الكعبة.
  const isInMakkah = qiblaInfo.distanceKm < 15;
  const currentMethodMeta = CALCULATION_METHODS.find((m) => m.id === calcMethod) || CALCULATION_METHODS[0];

  const handlePromptDeferred = () => {
    setShowLocationPrompt(false);
    setLocationDeferred(true);
  };

  const handlePromptResolved = (choice: SavedLocationChoice) => {
    setShowLocationPrompt(false);
    setLocationDeferred(false);
    if (choice.mode === 'gps') {
      setCustomCoords({ lat: choice.lat, lng: choice.lng });
      setIsUsingGPS(true);
      setGpsStatusMessage({
        type: 'info',
        text: 'تم تحديث المواقيت واتجاه القبلة وفق موقعك الجغرافي الحالي (محلياً على جهازك فقط).'
      });
    } else {
      setIsUsingGPS(false);
      setCustomCoords(null);
      if (choice.countryId) setArabCountryId(choice.countryId);
      if (choice.governorateId) setArabGovernorateId(choice.governorateId);
      if (choice.cityId) setArabCityId(choice.cityId);
      setSelectedCity({
        id: choice.cityId || 'manual-city',
        name: choice.cityName || selectedCity.name,
        country: choice.countryName || selectedCity.country,
        region: choice.governorateName || selectedCity.region,
        lat: choice.lat,
        lng: choice.lng,
      });
      setGpsStatusMessage({
        type: 'info',
        text: `تم حفظ موقعك: ${choice.label}`
      });
    }
  };

  const handleSelectArabManual = (cId: string, gId: string, ctId: string) => {
    const saved = saveManualArabLocationLocally(cId, gId, ctId);
    setLocationDeferred(false);
    setArabCountryId(saved.countryId || cId);
    setArabGovernorateId(saved.governorateId || gId);
    setArabCityId(saved.cityId || ctId);
    setIsUsingGPS(false);
    setCustomCoords(null);
    setSelectedCity({
      id: saved.cityId || ctId,
      name: saved.cityName || '',
      country: saved.countryName || '',
      region: saved.governorateName || '',
      lat: saved.lat,
      lng: saved.lng,
    });
    setGpsStatusMessage(null);
    setGpsGuidance(null);
  };

  const handleRequestGPS = async () => {
    setGpsGuidance(null);
    setGpsStatusMessage({
      type: 'info',
      text: 'جاري تحديد الإحداثيات الجغرافية لموقعك الحالي محلياً...'
    });

    const res = await requestLocalBrowserGeolocation();
    if (res.ok) {
      const saved = saveGpsLocationLocally(res.lat, res.lng);
      setLocationDeferred(false);
      setCustomCoords({ lat: saved.lat, lng: saved.lng });
      setIsUsingGPS(true);
      setGpsStatusMessage({
        type: 'info',
        text: 'تم تحديث المواقيت واتجاه القبلة وفق موقعك الجغرافي الحالي (GPS).'
      });
    } else {
      setGpsStatusMessage(null);
      setGpsGuidance(getLocationErrorGuidance(res.reason));
    }
  };

  const handleSaveMethod = (method: CalculationMethodId) => {
    setCalcMethod(method);
    localStorage.setItem('rwr_calc_method_v1', method);
  };

  const handleSaveAsr = (asr: AsrMethodId) => {
    setAsrMethod(asr);
    localStorage.setItem('rwr_asr_method_v1', asr);
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] text-[var(--theme-text)] dark:text-[var(--theme-text)] overflow-y-auto overflow-x-hidden flex flex-col animate-fade-in font-sans transition-colors"
      role="dialog"
      aria-modal="true"
        data-dialog-variant="fullscreen"
      aria-labelledby="prayer-times-title"
    >
      {/* ترويسة الصفحة الثابتة */}
      <header className="sticky top-0 z-30 bg-[var(--theme-hero-bg)]/95 dark:bg-[var(--theme-hero-bg)]/95 backdrop-blur-md border-b border-[var(--theme-border)] px-3 sm:px-6 py-3 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] text-xs font-bold flex items-center gap-1.5 border border-[var(--theme-hero-accent)]/55 transition shrink-0 rwr-focus"
              title="العودة للرئيسية"
              aria-label="العودة للرئيسية"
            >
              <ArrowRight className="w-4 h-4 text-[var(--theme-hero-accent)]" />
              <span>العودة</span>
            </button>

            <RuhCardEmblem variant="prayer-qibla" size="sm" />

            <div className="min-w-0 flex-1">
              <h3
                id="prayer-times-title"
                className="font-bold text-sm sm:text-base text-[var(--theme-hero-text)] font-surah-title truncate"
              >
                مواقيت الصلوات الخمس والقبلة
              </h3>
              <p className="text-[11px] text-[var(--theme-hero-muted)] font-medium truncate">
                حساب فلكي محلي دقيق دون إنترنت • اتجاه القبلة لكافة مدن العالم
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-white/10 text-[var(--theme-hero-muted)] hover:bg-[#A82A2A]/25 hover:text-red-300 transition rwr-focus shrink-0"
            title="إغلاق النافذة"
            data-dialog-close
            aria-label="إغلاق النافذة"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* محتوى الصفحة الكاملة القابل للتمرير */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4">
        {/* شريط التبويبات المتجاوب */}
        <div className="p-2 rounded-2xl border border-[var(--theme-border)] dark:border-[var(--theme-border)] bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] grid grid-cols-3 gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('schedule')}
            className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1.5 rwr-focus min-h-[40px] ${
              activeTab === 'schedule'
                ? 'bg-[var(--theme-primary)] text-[var(--theme-hero-text)] shadow-xs ring-1 ring-[var(--theme-hero-accent)]/50'
                : 'bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] hover:text-[var(--theme-text-heading)] dark:hover:text-[var(--theme-hero-text)]'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">المواقيت</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('qibla')}
            className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1.5 rwr-focus min-h-[40px] ${
              activeTab === 'qibla'
                ? 'bg-[var(--theme-primary)] text-[var(--theme-hero-text)] shadow-xs ring-1 ring-[var(--theme-hero-accent)]/50'
                : 'bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] hover:text-[var(--theme-text-heading)] dark:hover:text-[var(--theme-hero-text)]'
            }`}
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">بوصلة القبلة</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1.5 rwr-focus min-h-[40px] ${
              activeTab === 'settings'
                ? 'bg-[var(--theme-primary)] text-[var(--theme-hero-text)] shadow-xs ring-1 ring-[var(--theme-hero-accent)]/50'
                : 'bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] hover:text-[var(--theme-text-heading)] dark:hover:text-[var(--theme-hero-text)]'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">طرق الحساب</span>
          </button>
        </div>
          
          {locationDeferred && (
            <LocationDeferredNotice
              text={
                selectedCity.id === POPULAR_CITIES[0].id && !isUsingGPS
                  ? 'المواقيت حالياً على مكة المكرمة حتى تختار موقعك.'
                  : `لم تختر موقعك بعد؛ المواقيت حالياً على ${selectedCity.name} حتى تختار موقعك.`
              }
              onChangeLocation={() => setShowLocationPrompt(true)}
            />
          )}

          {/* شريط اختيار الدولة والمحافظة والمدينة وتحديد الموقع الجغرافي */}
          <div className="bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] rounded-2xl p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-[var(--theme-text)] dark:text-[var(--theme-text)] font-bold">
                <MapPin className="w-4 h-4 text-[var(--theme-primary-text)] shrink-0" />
                <span>
                  الموقع الحالي: {isUsingGPS ? 'موقعي الجغرافي (GPS)' : `${selectedCity.name} (${selectedCity.country})`}
                </span>
              </div>

              <button
                type="button"
                onClick={handleRequestGPS}
                className="px-3 py-1.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] text-xs font-bold flex items-center gap-1.5 transition active:scale-95 shrink-0 rwr-focus min-h-[36px] cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5 text-[var(--theme-accent-strong)] shrink-0" />
                <span>تحديد الموقع (GPS)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                aria-label="اختيار الدولة العربية"
                value={arabCountryId}
                onChange={(e) => {
                  const nextCountry = ARAB_COUNTRIES.find((c) => c.id === e.target.value);
                  if (!nextCountry) return;
                  const firstGov = nextCountry.governorates[0];
                  const firstCity = firstGov.cities[0];
                  handleSelectArabManual(nextCountry.id, firstGov.id, firstCity.id);
                }}
                className="bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-xl px-2.5 py-2 text-xs font-bold focus:outline-none cursor-pointer rwr-focus"
              >
                {ARAB_COUNTRIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="اختيار المحافظة أو المنطقة"
                value={activeArabGov.id}
                onChange={(e) => {
                  const nextGov = activeArabCountry.governorates.find((g) => g.id === e.target.value);
                  if (!nextGov) return;
                  handleSelectArabManual(activeArabCountry.id, nextGov.id, nextGov.cities[0].id);
                }}
                className="bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-xl px-2.5 py-2 text-xs font-bold focus:outline-none cursor-pointer rwr-focus"
              >
                {activeArabCountry.governorates.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="اختيار المدينة"
                value={arabCityId}
                onChange={(e) => {
                  handleSelectArabManual(activeArabCountry.id, activeArabGov.id, e.target.value);
                }}
                className="bg-[var(--theme-bg)] dark:bg-[var(--theme-bg)] text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 rounded-xl px-2.5 py-2 text-xs font-bold focus:outline-none cursor-pointer rwr-focus"
              >
                {activeArabGov.cities.map((ct) => (
                  <option key={ct.id} value={ct.id}>
                    {ct.name}
                  </option>
                ))}
              </select>
            </div>

            {gpsGuidance && (
              <div className="rounded-xl border border-[var(--theme-hero-accent)]/50 bg-[var(--theme-hero-accent)]/12 p-3 space-y-2 text-xs text-[var(--theme-text-heading)] dark:text-[var(--theme-text)]">
                <div className="flex items-start gap-2 font-bold">
                  <AlertCircle className="w-4 h-4 text-[var(--theme-accent-strong)] shrink-0 mt-0.5" />
                  <div>
                    <p>{gpsGuidance.title}</p>
                    <p className="font-normal opacity-90 mt-0.5">{gpsGuidance.summary}</p>
                  </div>
                </div>
                <ol className="list-decimal list-inside space-y-1 pr-1 text-[11.5px] leading-relaxed">
                  {gpsGuidance.steps.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ol>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleRequestGPS}
                    className="px-3 py-1.5 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-on-primary)] text-xs font-bold cursor-pointer"
                  >
                    إعادة طلب الموقع
                  </button>
                  <button
                    type="button"
                    onClick={() => setGpsGuidance(null)}
                    className="px-3 py-1.5 rounded-lg border border-[var(--theme-border)] dark:border-[var(--theme-border)] text-xs font-bold cursor-pointer"
                  >
                    الاختيار اليدوي أعلاه
                  </button>
                </div>
              </div>
            )}

            {gpsStatusMessage && (
              <div
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium ${
                  gpsStatusMessage.type === 'warning'
                    ? 'bg-[var(--theme-hero-accent)]/15 text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] border border-[var(--theme-hero-accent)]/40'
                    : 'bg-[var(--theme-primary-soft)] text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] border border-[var(--theme-primary)]/45'
                }`}
              >
                {gpsStatusMessage.type === 'warning' ? (
                  <AlertCircle className="w-4 h-4 text-[var(--theme-accent-strong)] shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-[var(--theme-primary-text)] shrink-0" />
                )}
                <span className="leading-relaxed">{gpsStatusMessage.text}</span>
              </div>
            )}
          </div>

          {/* التبويب الأول: جدول المواقيت والصلاة القادمة */}
          {activeTab === 'schedule' && (
            <div className="space-y-4">
              
              {/* بطاقة الصلاة القادمة والعد التنازلي البارز */}
              <div className="bg-gradient-to-r from-[var(--theme-hero-bg)] via-[var(--theme-hero-via)] to-[var(--theme-hero-to)] border-2 border-[var(--theme-hero-accent)]/55 rounded-3xl p-4 sm:p-5 text-center shadow-xl relative overflow-hidden text-[var(--theme-hero-text)]">
                <div className="text-xs text-[var(--theme-hero-muted)] font-semibold mb-1 flex items-center justify-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[var(--theme-hero-accent)] shrink-0" />
                  <span>الصلاة القادمة بإذن الله تعالى</span>
                </div>
                
                <h2 className="text-2xl sm:text-4xl font-bold font-surah-title text-[var(--theme-hero-text)] mb-3">
                  صلاة {nextPrayer?.nameAr}
                </h2>

                <div className="inline-block bg-black/30 border border-[var(--theme-hero-accent)]/55 px-5 sm:px-7 py-2.5 rounded-2xl shadow-inner max-w-full">
                  <div className="text-[11px] text-[var(--theme-hero-muted)] mb-0.5 font-medium">
                    الوقت المتبقي لرفع الأذان:
                  </div>
                  <div className="text-2xl sm:text-4xl font-mono font-bold text-[var(--theme-hero-accent)] tracking-wider">
                    {formatRemainingTime(remainingSeconds)}
                  </div>
                </div>

                <div className="text-xs text-[var(--theme-hero-muted)] mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                  <span>
                    موعد الأذان: <strong className="text-[var(--theme-hero-text)] text-sm font-mono">{nextPrayer ? formatClockTime(nextPrayer.timeStr, clockFormat) : ''}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{currentMethodMeta.nameAr}</span>
                  <span aria-hidden="true">·</span>
                  <span>العصر: {asrMethod === 'standard' ? 'الجمهور (ظل مثل)' : 'الحنفي (ظلان)'}</span>
                </div>
              </div>

              {highLatitudeNoteAr && (
                <div className="rounded-2xl border border-[var(--theme-accent)]/50 bg-[var(--theme-hero-accent)]/10 px-4 py-3 text-xs leading-relaxed">
                  {highLatitudeNoteAr}
                </div>
              )}

              {/* شبكة مواقيت الصلوات الست (الفجر، الشروق، الظهر، العصر، المغرب، العشاء) */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs px-1">
                  <span className="font-bold text-[var(--theme-text-heading)]">
                    مواقيت اليوم في {isUsingGPS ? 'موقعك الحالي' : selectedCity.name}:
                  </span>
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center gap-1" role="group" aria-label="صيغة الساعة">
                      {(['24', '12'] as ClockFormat[]).map((format) => (
                        <button
                          key={format}
                          type="button"
                          aria-pressed={clockFormat === format}
                          onClick={() => handleSelectClockFormat(format)}
                          className={`min-h-[32px] px-2.5 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer rwr-focus ${
                            clockFormat === format
                              ? 'bg-[var(--theme-primary)] text-[var(--theme-on-primary)] border-[var(--theme-primary)]'
                              : 'bg-[var(--theme-surface)] text-[var(--theme-text-muted)] border-[var(--theme-border)]'
                          }`}
                        >
                          {format === '24' ? '24 ساعة' : '12 ساعة'}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('settings')}
                      className="text-[11px] text-[var(--theme-primary-text)] dark:text-[var(--theme-text-muted)] hover:underline font-semibold"
                    >
                      تعديل طريقة الحساب أو المذهب
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {prayers.map((p) => {
                    const isNext = p.isNext;

                    return (
                      <div
                        key={p.id}
                        className={`min-w-0 p-3.5 rounded-2xl border-2 transition flex flex-col items-center justify-center text-center ${
                          isNext
                            ? 'bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] border-[var(--theme-hero-accent)] shadow-md ring-2 ring-[var(--theme-hero-accent)]/30'
                            : 'bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border-[var(--theme-border)] dark:border-[var(--theme-border)] text-[var(--theme-text)] dark:text-[var(--theme-text)]'
                        }`}
                      >
                        <span
                          className={`text-xs font-bold ${
                            isNext ? 'text-[var(--theme-hero-accent)]' : 'text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)]'
                          }`}
                        >
                          {p.nameAr}
                        </span>
                        <span
                          className={`text-xl font-bold font-mono mt-1 ${
                            isNext ? 'text-[var(--theme-hero-text)]' : 'text-[var(--theme-text-heading)] dark:text-[var(--theme-text)]'
                          }`}
                        >
                          {formatClockTime(p.timeStr, clockFormat)}
                        </span>
                        <span
                          className={`text-[11px] font-semibold mt-1 ${
                            isNext
                              ? 'text-[var(--theme-accent-strong)]'
                              : 'text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)]'
                          }`}
                        >
                          {isNext ? 'الصلاة القادمة' : p.isPast ? 'انقضت' : 'قادمة'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* رابط الانتقال السريع لاستوديو الأذان والمؤذنين */}
              {onOpenAdhanStudio && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAdhanStudio();
                  }}
                  className="w-full text-right bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border border-[var(--theme-border)] dark:border-[var(--theme-accent)]/40 hover:border-[var(--theme-primary-text)] dark:hover:border-[var(--theme-accent)] rounded-2xl p-3.5 flex items-center justify-between gap-3 cursor-pointer transition group shadow-xs rwr-focus"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-[var(--theme-primary)] text-[var(--theme-hero-text)] flex items-center justify-center shrink-0">
                      <Volume2 className="w-5 h-5 text-[var(--theme-accent-strong)]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="font-bold text-sm text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] truncate">
                        الأذان والمؤذن والتنبيهات
                      </h4>
                      <p className="text-xs text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] truncate">
                        اختيار مؤذن واحد للصلوات الخمس وتفعيل أو كتم تنبيه كل صلاة
                      </p>
                    </div>
                  </div>
                  <ArrowLeft className="w-4 h-4 text-[var(--theme-primary-text)] group-hover:-translate-x-1 transition shrink-0" />
                </button>
              )}

            </div>
          )}

          {/* التبويب الثاني: بوصلة القبلة */}
          {activeTab === 'qibla' && (
            <div className="space-y-4 text-center">
              
              <div className="bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] rounded-2xl p-3.5 text-xs text-[var(--theme-text)] dark:text-[var(--theme-text-muted)]">
                <span className="font-bold text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] block mb-1 text-sm">
                  🕋 اتجاه القبلة نحو الكعبة المشرفة بمكة المكرمة
                </span>
                <p className="leading-relaxed">
                  {isInMakkah
                    ? 'أنت داخل مكة المكرمة؛ لا تُعرض زاوية قبلة اعتباطية من إحداثيات مركز المدينة.'
                    : `محسوبة فلكياً وهندسياً استناداً لإحداثيات ${isUsingGPS ? 'موقعك الجغرافي الحالي' : selectedCity.name}. وجّه أعلى الهاتف نحو المؤشر الذهبي.`}
                </p>
              </div>

              {/* قرص البوصلة */}
              <div className="relative w-60 h-60 sm:w-72 sm:h-72 mx-auto rounded-full bg-gradient-to-tr from-[var(--theme-hero-bg)] to-[var(--theme-primary)] border-4 border-[var(--theme-hero-accent)] shadow-2xl flex items-center justify-center overflow-hidden">
                <span className="absolute top-3 font-bold text-[var(--theme-hero-accent)] text-xs sm:text-sm">شمال (N)</span>
                <span className="absolute bottom-3 font-bold text-[var(--theme-hero-muted)] text-xs">جنوب (S)</span>
                <span className="absolute right-3 font-bold text-[var(--theme-hero-muted)] text-xs">شرق (E)</span>
                <span className="absolute left-3 font-bold text-[var(--theme-hero-muted)] text-xs">غرب (W)</span>

                <div className="w-44 h-44 sm:w-48 sm:h-48 rounded-full border border-[var(--theme-border)] absolute" />
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full border border-[var(--theme-border)] absolute" />

                {!isInMakkah && (
                <div
                  className="w-full h-full absolute transition-transform duration-700 ease-out flex items-center justify-center"
                  style={{ transform: `rotate(${qiblaInfo.bearingDegrees}deg)` }}
                >
                  <div className="w-1.5 h-24 sm:h-28 bg-gradient-to-t from-transparent via-[var(--theme-hero-accent)] to-[var(--theme-hero-text)] rounded-full shadow-lg -translate-y-10 sm:-translate-y-12 relative">
                    <div className="w-6 h-6 rounded-full bg-[var(--theme-hero-accent)] border-2 border-[var(--theme-hero-bg)] absolute -top-3 -left-[9px] flex items-center justify-center text-[10px] font-bold text-[var(--theme-hero-bg)] shadow-md">
                      🕋
                    </div>
                  </div>
                </div>
                )}

                <div className="w-10 h-10 rounded-full bg-[var(--theme-hero-bg)] border-2 border-[var(--theme-hero-accent)] flex items-center justify-center shadow-md z-10">
                  <Compass className="w-5 h-5 text-[var(--theme-hero-accent)]" />
                </div>
              </div>

              {/* بيانات القبلة */}
              <div className="grid grid-cols-3 gap-2 max-w-md mx-auto pt-1">
                <div className="bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] rounded-2xl p-2.5 min-w-0">
                  <span className="block text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] text-[11px]">زاوية القبلة</span>
                  <span className="font-bold text-base text-[var(--theme-text-heading)] font-mono">
                    {isInMakkah ? '—' : `${toArabicDigits(qiblaInfo.bearingDegrees)}°`}
                  </span>
                </div>

                <div className="bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] rounded-2xl p-2.5 min-w-0">
                  <span className="block text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] text-[11px]">الاتجاه العام</span>
                  <span className="font-bold text-xs sm:text-sm text-[var(--theme-primary-text)] dark:text-[var(--theme-text)] block truncate">
                    {isInMakkah ? 'داخل مكة المكرمة' : qiblaInfo.directionLabel}
                  </span>
                </div>

                <div className="bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border border-[var(--theme-border)] dark:border-[var(--theme-border)] rounded-2xl p-2.5 min-w-0">
                  <span className="block text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] text-[11px]">المسافة لمكة</span>
                  <span className="font-bold text-xs sm:text-sm text-[var(--theme-text-heading)] dark:text-[var(--theme-text)] font-mono">
                    {isInMakkah ? '٠' : toArabicDigits(qiblaInfo.distanceKm)} <span className="text-[10px]">كم</span>
                  </span>
                </div>
              </div>

            </div>
          )}

          {/* التبويب الثالث: إعدادات طرق الحساب الفلكي والمذهب الفقهي */}
          {activeTab === 'settings' && (
            <div className="space-y-4">
              
              {/* اختيار هيئة الحساب */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[var(--theme-text-heading)]">
                  هيئة الحساب الفلكي المعتمدة (تُحفظ تلقائياً):
                </label>
                <div className="space-y-2">
                  {CALCULATION_METHODS.map((m) => {
                    const isSelected = calcMethod === m.id;

                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleSaveMethod(m.id)}
                        className={`w-full text-right p-3.5 rounded-2xl border-2 transition cursor-pointer flex items-center justify-between gap-2 rwr-focus ${
                          isSelected
                            ? 'bg-[var(--theme-primary-soft)] dark:bg-[var(--theme-surface-alt)] border-[var(--theme-primary)] dark:border-[var(--theme-accent)] shadow-xs'
                            : 'bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border-[var(--theme-border)] dark:border-[var(--theme-border)] hover:border-[var(--theme-primary-text)]/45'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-xs sm:text-sm text-[var(--theme-text-heading)] dark:text-[var(--theme-text)]">
                            {m.nameAr}
                          </div>
                          <div className="text-[11px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] mt-0.5">
                            {m.subnameAr}
                          </div>
                        </div>
                        {isSelected && (
                          <span className="w-6 h-6 rounded-full bg-[var(--theme-primary)] text-[var(--theme-hero-text)] flex items-center justify-center shrink-0">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* اختيار مذهب حساب صلاة العصر */}
              <div className="space-y-2 pt-3 border-t border-[var(--theme-border)] dark:border-[var(--theme-border)]">
                <label className="block text-xs font-bold text-[var(--theme-text-heading)]">
                  المذهب الفقهي لحساب وقت صلاة العصر:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleSaveAsr('standard')}
                    className={`p-3.5 rounded-2xl border-2 text-right transition rwr-focus ${
                      asrMethod === 'standard'
                        ? 'bg-[var(--theme-primary-soft)] dark:bg-[var(--theme-surface-alt)] border-[var(--theme-primary)] dark:border-[var(--theme-accent)]'
                        : 'bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border-[var(--theme-border)] dark:border-[var(--theme-border)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--theme-text-heading)] dark:text-[var(--theme-text)]">
                        الجمهور (الشافعي والمالكي والحنبلي)
                      </span>
                      {asrMethod === 'standard' && <Check className="w-4 h-4 text-[var(--theme-primary-text)] shrink-0" />}
                    </div>
                    <div className="text-[11px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] mt-1">
                      يدخل وقت العصر إذا صار ظل كل شيء مثله (ظل واحد)
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSaveAsr('hanafi')}
                    className={`p-3.5 rounded-2xl border-2 text-right transition rwr-focus ${
                      asrMethod === 'hanafi'
                        ? 'bg-[var(--theme-primary-soft)] dark:bg-[var(--theme-surface-alt)] border-[var(--theme-primary)] dark:border-[var(--theme-accent)]'
                        : 'bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] border-[var(--theme-border)] dark:border-[var(--theme-border)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--theme-text-heading)] dark:text-[var(--theme-text)]">
                        المذهب الحنفي
                      </span>
                      {asrMethod === 'hanafi' && <Check className="w-4 h-4 text-[var(--theme-primary-text)] shrink-0" />}
                    </div>
                    <div className="text-[11px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] mt-1">
                      يدخل وقت العصر إذا صار ظل كل شيء مثليه (ظلان)
                    </div>
                  </button>
                </div>
              </div>

            </div>
          )}

      </main>

      {/* تذييل الصفحة */}
      <footer className="mt-auto border-t border-[var(--theme-border)] dark:border-[var(--theme-border)] bg-[var(--theme-surface)] dark:bg-[var(--theme-surface)] px-4 py-3">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)]">
          <span className="text-[11px] sm:text-xs font-medium">
            حساب فلكي محلي ١٠٠٪ دون حاجة للاتصال بالإنترنت
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] font-bold text-xs transition shadow-xs rwr-focus min-h-[38px]"
          >
            العودة للرئيسية
          </button>
        </div>
      </footer>
      {/* طلب إذن الموقع عند أول فتح لمواقيت الصلاة فقط */}
      {showLocationPrompt && (
        <LocationPermissionPrompt onLocationResolved={handlePromptResolved} onDeferred={handlePromptDeferred} />
      )}
    </div>
  );
};
