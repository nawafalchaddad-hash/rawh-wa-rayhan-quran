import {
  fetchRepoData,
  matchRepoDataCache,
  repoDataUrl,
} from '../services/repoDataSource';
import { beginSilentBypass, endSilentBypass } from './silentBypass';
import {
  DistributionLicenseStatus,
  ORIGINAL_ADHAN_DISTRIBUTION_HOLD,
} from './distributionRights';

export interface AdhanVoiceItem {
  id: string;
  name: string;
  countryGroup: string;
  fileName: string;
  audioUrl: string;
  localFallbackUrl: string;
  isFajrDedicated?: boolean;
  /** إضافة مرخّصة بجانب الأصوات الأربعة عشر، لا بديل عنها ولا حذف منها. */
  isLicensedAddition?: boolean;
  sourceName?: string;
  sourceUrl?: string;
  licenseName?: string;
  licenseUrl?: string;
  attribution?: string;
  durationLabel?: string;
  /** لا يُقدَّم أيٌّ من الإضافات أذانَ فجر مخصصاً بلا إثبات تثويب وسماع بشري. */
  prayerScope?: 'general';
  /** حالة توزيع الصوت: المرخّص وحده يظهر ويوزَّع. */
  licenseStatus: DistributionLicenseStatus;
}

export interface AdhanCountryGroup {
  country: string;
  voices: AdhanVoiceItem[];
}

export interface Muezzin {
  id: string;
  name: string;
  location: string;
  city: string;
  country: string;
  description: string;
  fajrAudioUrl: string;
  regularAudioUrl: string;
  isFajrDedicated?: boolean;
  isDownloaded?: boolean;
}

export type AdhanMode = 'full' | 'short' | 'silent';

export interface PrayerAdhanSetting {
  voiceId: string;
  mode: AdhanMode;
  enabled: boolean;
}

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface AdhanConfig {
  masterEnabled: boolean;
  selectedVoiceId: string;
  fajrVoiceId: string; // دائماً 'same': مؤذن واحد للصلوات الخمس، والحقل باقٍ لقراءة البيانات القديمة بلا كسر
  fajr: PrayerAdhanSetting;
  dhuhr: PrayerAdhanSetting;
  asr: PrayerAdhanSetting;
  maghrib: PrayerAdhanSetting;
  isha: PrayerAdhanSetting;
  volume: number; // 0 to 100
  vibrationEnabled: boolean;
  /** تجاوز الوضع الساكن للأذان وحده، يحدده المستخدم في قائمة الأذان. */
  bypassSilentMode: boolean;
  preAdhanReminderMinutes: number; // 0 = off, 5, 10, 15
}

/**
 * المصدر الرسمي لملفات الأذان من مستودع التطبيق فقط، من التزام
 * ثابت لا فرع عمل متحرك (src/services/repoDataSource.ts)،
 * مع احتياطي محلي /audio/adhan عند تعذر الجلب.
 */
export const ROOH_ADHAN_BASE_URL = repoDataUrl('public/audio/adhan');

const ADHAN_AUDIO_CACHE_NAME = 'rooh-adhan-audio-v1';
const APP_LOGO_ARTWORK = '/brand/logo.png';

function buildVoice(
  id: string,
  name: string,
  countryGroup: string,
  fileName: string,
  isFajrDedicated: boolean = false
): AdhanVoiceItem {
  return {
    id,
    name,
    countryGroup,
    fileName,
    audioUrl: `${ROOH_ADHAN_BASE_URL}/${fileName}`,
    localFallbackUrl: `/audio/adhan/${fileName}`,
    isFajrDedicated,
    licenseStatus: 'PENDING_PERMISSION',
  };
}

function buildLicensedVoice(
  voice: Omit<AdhanVoiceItem, 'countryGroup' | 'localFallbackUrl' | 'isFajrDedicated' | 'isLicensedAddition' | 'prayerScope' | 'licenseStatus'>
): AdhanVoiceItem {
  return {
    ...voice,
    countryGroup: 'إضافات مرخّصة',
    // البث من المصدر الرسمي وحده؛ لا ملف ثنائي جديد في المستودع أو الحزمة،
    // والاحتياطي هو الرابط الرسمي نفسه لا ملف محلي غير موجود.
    localFallbackUrl: voice.audioUrl,
    isFajrDedicated: false,
    isLicensedAddition: true,
    prayerScope: 'general',
    licenseStatus: 'VERIFIED_LICENSED',
  };
}

export const ADHAN_COUNTRY_GROUPS: AdhanCountryGroup[] = [
  {
    country: 'السعودية',
    voices: [
      buildVoice('saudi-madinah', 'الحرم المدني', 'السعودية', 'saudi-madinah.mp3'),
      buildVoice('saudi-riyadh', 'الرياض', 'السعودية', 'saudi-riyadh.mp3'),
    ],
  },
  {
    country: 'مصر',
    voices: [
      buildVoice('egypt-abdulbasit', 'عبد الباسط عبد الصمد', 'مصر', 'egypt-abdulbasit.mp3'),
      buildVoice('egypt-cairo-fajr', 'فجر القاهرة', 'مصر', 'egypt-cairo-fajr.mp3', true),
    ],
  },
  {
    country: 'الشام',
    voices: [
      buildVoice('sham-syria', 'سوريا', 'الشام', 'sham-syria.mp3'),
      buildVoice('sham-aqsa', 'المسجد الأقصى', 'الشام', 'sham-aqsa.mp3'),
      buildVoice('sham-lebanon', 'لبنان', 'الشام', 'sham-lebanon.mp3'),
    ],
  },
  {
    country: 'الأردن',
    voices: [
      buildVoice('jordan-albani', 'محمد ناصر الدين الألباني', 'الأردن', 'jordan-albani.mp3'),
    ],
  },
  {
    country: 'العراق',
    voices: [
      buildVoice('iraq-arake', 'عبد الرحمن العراقي', 'العراق', 'iraq-arake.mp3'),
      buildVoice('iraq-fajr', 'فجر العراق', 'العراق', 'iraq-fajr.mp3', true),
    ],
  },
  {
    country: 'دول الخليج',
    voices: [
      buildVoice('gulf-kuwait', 'الكويت', 'دول الخليج', 'gulf-kuwait.mp3'),
      buildVoice('gulf-qatar', 'قطر', 'دول الخليج', 'gulf-qatar.mp3'),
      buildVoice('gulf-dubai', 'دبي', 'دول الخليج', 'gulf-dubai.mp3'),
      buildVoice('gulf-oman', 'عُمان', 'دول الخليج', 'gulf-oman.mp3'),
    ],
  },
  {
    // إضافات مرخّصة بقرار المالك 2026-12-17: إلحاق فقط بجانب
    // الأربعة عشر، اختيارية غير افتراضية، بث خارجي من المصدر
    // الرسمي مع النسبة والترخيص ظاهرين. لا تثويب فجر مثبتاً
    // لأيٍّ منها، فلا تُصنَّف أذان فجر مخصصاً حتى سماع بشري موثق.
    country: 'إضافات مرخّصة',
    voices: [
      buildLicensedVoice({
        id: 'licensed-beautiful-adhan',
        name: 'أذان مرخّص — Beautiful adhan',
        fileName: 'Beautiful_adhan.ogg.mp3',
        audioUrl:
          'https://upload.wikimedia.org/wikipedia/commons/transcoded/b/b0/Beautiful_adhan.ogg/Beautiful_adhan.ogg.mp3',
        sourceName: 'Wikimedia Commons',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg',
        licenseName: 'CC0 1.0',
        licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        attribution: 'Beautiful adhan — Adam-synagda (Own work)، Wikimedia Commons، CC0 1.0',
        durationLabel: '2:34',
      }),
      buildLicensedVoice({
        id: 'licensed-aaqib-azeez',
        name: 'أذان مرخّص — عاقب عزيز',
        fileName: 'The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3',
        audioUrl:
          'https://upload.wikimedia.org/wikipedia/commons/7/7d/The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3',
        sourceName: 'Wikimedia Commons',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3',
        licenseName: 'CC0 1.0',
        licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        attribution:
          'The Adhan — Aaqib Azeez، المؤلف المصرّح Atcovi (Own work)، Wikimedia Commons، CC0 1.0',
        durationLabel: '1:27',
      }),
    ],
  },
];

export const ADHAN_VOICES_LIST: AdhanVoiceItem[] = ADHAN_COUNTRY_GROUPS.flatMap((g) => g.voices);

/** الأصوات الأربعة عشر الأصلية باقية كلها؛ الإضافات المرخّصة فوقها لا بدلاً منها. */
export const ORIGINAL_ADHAN_VOICES: AdhanVoiceItem[] = ADHAN_VOICES_LIST.filter(
  (v) => !v.isLicensedAddition
);
export const LICENSED_ADHAN_VOICES: AdhanVoiceItem[] = ADHAN_VOICES_LIST.filter(
  (v) => v.isLicensedAddition
);

/**
 * ما يظهر ويوزَّع فعلاً: المرخّص وحده ما دام حجز الأصلي
 * قائماً. الأربعة عشر باقية في الفهرس أعلاه بلا حذف، وتعود
 * للعرض برفع الحجز عند ثبوت إذن كل تسجيل.
 */
export const DISTRIBUTED_ADHAN_VOICES: AdhanVoiceItem[] =
  ORIGINAL_ADHAN_DISTRIBUTION_HOLD
    ? ADHAN_VOICES_LIST.filter((v) => v.licenseStatus === 'VERIFIED_LICENSED')
    : ADHAN_VOICES_LIST;

export const DISTRIBUTED_ADHAN_GROUPS: AdhanCountryGroup[] =
  ADHAN_COUNTRY_GROUPS.map((g) => ({
    country: g.country,
    voices: g.voices.filter((v) => DISTRIBUTED_ADHAN_VOICES.includes(v)),
  })).filter((g) => g.voices.length > 0);

/**
 * الصوت الافتراضي بقرار المالك (2026-12-15): الصوت الشامي
 * «سوريا» من مجموعة الشام، بدل «الحرم المدني» سابقاً. الأصوات
 * الأربعة عشر كلها باقية في القائمة، واختيار المستخدم المحفوظ
 * لا يُطمس؛ الافتراضي لمن لا اختيار محفوظاً له ولتنقية المعرفات
 * غير المعروضة.
 */
export const DEFAULT_ADHAN_VOICE_ID = 'sham-syria';

/**
 * الافتراضي الموزَّع ما دام الأصلي محجوباً: أول مرخّص، لا
 * الشامي المعلّق. اختيار المستخدم المحفوظ لصوت معلّق يُنقّى
 * إلى هذا في القراءة والحفظ، ويعود متاحاً برفع الحجز.
 */
export const DISTRIBUTED_DEFAULT_ADHAN_VOICE_ID =
  DISTRIBUTED_ADHAN_VOICES[0]?.id || DEFAULT_ADHAN_VOICE_ID;

export const FAJR_DEDICATED_VOICES: AdhanVoiceItem[] = DISTRIBUTED_ADHAN_VOICES.filter(
  (v) => v.isFajrDedicated
);

// للتوافق مع أي مكونات أخرى تستخدم قائمة MUEZZINS
export const MUEZZINS: Muezzin[] = DISTRIBUTED_ADHAN_VOICES.map((v) => ({
  id: v.id,
  name: v.name,
  location: v.isFajrDedicated ? 'أذان فجر مخصص' : `أذان ${v.countryGroup}`,
  city: v.name,
  country: v.countryGroup,
  description: v.isFajrDedicated
    ? `أذان الفجر المخصص — ${v.name} (${v.countryGroup})`
    : `أذان ${v.name} (${v.countryGroup})`,
  fajrAudioUrl: v.audioUrl,
  regularAudioUrl: v.audioUrl,
  isFajrDedicated: v.isFajrDedicated,
}));

export function getAdhanVoiceById(voiceId?: string): AdhanVoiceItem {
  return (
    DISTRIBUTED_ADHAN_VOICES.find((v) => v.id === voiceId) ||
    DISTRIBUTED_ADHAN_VOICES.find(
      (v) => v.id === DISTRIBUTED_DEFAULT_ADHAN_VOICE_ID
    ) ||
    DISTRIBUTED_ADHAN_VOICES[0]
  );
}

const ADHAN_SETTINGS_KEY = 'rwr_adhan_config_v3';

export const DEFAULT_ADHAN_CONFIG: AdhanConfig = {
  masterEnabled: true,
  selectedVoiceId: DISTRIBUTED_DEFAULT_ADHAN_VOICE_ID,
  fajrVoiceId: 'same',
  fajr: { voiceId: DISTRIBUTED_DEFAULT_ADHAN_VOICE_ID, mode: 'full', enabled: true },
  dhuhr: { voiceId: DISTRIBUTED_DEFAULT_ADHAN_VOICE_ID, mode: 'full', enabled: true },
  asr: { voiceId: DISTRIBUTED_DEFAULT_ADHAN_VOICE_ID, mode: 'full', enabled: true },
  maghrib: { voiceId: DISTRIBUTED_DEFAULT_ADHAN_VOICE_ID, mode: 'full', enabled: true },
  isha: { voiceId: DISTRIBUTED_DEFAULT_ADHAN_VOICE_ID, mode: 'full', enabled: true },
  volume: 90,
  vibrationEnabled: true,
  bypassSilentMode: false,
  preAdhanReminderMinutes: 0,
};

function sanitizeVoiceId(voiceId?: string): string {
  return DISTRIBUTED_ADHAN_VOICES.some((v) => v.id === voiceId)
    ? (voiceId as string)
    : DEFAULT_ADHAN_CONFIG.selectedVoiceId;
}

/**
 * مؤذن واحد للصلوات الخمس بقرار المالك: اختيار الصوت يُطبَّق
 * على الخمس كلها، ولا فجر مختلف ولا مؤذن لكل صلاة. تُكتب
 * القيمة نفسها في selectedVoiceId وفي config[prayer].voiceId
 * لكل صلاة وfajrVoiceId='same' حتى لا يبقى أي اختلاف مخزّن،
 * مع بقاء وضع كل صلاة (كامل/مختصر/صامت) وتفعيلها كما هما.
 */
export function applyUnifiedAdhanVoice(config: AdhanConfig, voiceId: string): AdhanConfig {
  const unifiedVoiceId = sanitizeVoiceId(voiceId);
  return {
    ...config,
    selectedVoiceId: unifiedVoiceId,
    fajrVoiceId: 'same',
    fajr: { ...config.fajr, voiceId: unifiedVoiceId },
    dhuhr: { ...config.dhuhr, voiceId: unifiedVoiceId },
    asr: { ...config.asr, voiceId: unifiedVoiceId },
    maghrib: { ...config.maghrib, voiceId: unifiedVoiceId },
    isha: { ...config.isha, voiceId: unifiedVoiceId },
  };
}

function cloneDefaultAdhanConfig(): AdhanConfig {
  return {
    ...DEFAULT_ADHAN_CONFIG,
    fajr: { ...DEFAULT_ADHAN_CONFIG.fajr },
    dhuhr: { ...DEFAULT_ADHAN_CONFIG.dhuhr },
    asr: { ...DEFAULT_ADHAN_CONFIG.asr },
    maghrib: { ...DEFAULT_ADHAN_CONFIG.maghrib },
    isha: { ...DEFAULT_ADHAN_CONFIG.isha },
  };
}

export function getAdhanConfig(): AdhanConfig {
  try {
    const raw = localStorage.getItem(ADHAN_SETTINGS_KEY);
    if (!raw) return cloneDefaultAdhanConfig();
    const parsed = JSON.parse(raw) as Partial<AdhanConfig>;
    // البيانات القديمة قد تحمل مؤذناً مختلفاً لكل صلاة أو فجراً
    // مخصصاً؛ تُقرأ بلا كسر وتُوحَّد على الصوت العام المحفوظ،
    // فإن غاب أو فسد فأول صوت صالح محفوظ لأي صلاة، وإلا الافتراضي.
    const legacyCandidates = [
      parsed.selectedVoiceId,
      parsed.dhuhr?.voiceId,
      parsed.fajr?.voiceId,
      parsed.asr?.voiceId,
      parsed.maghrib?.voiceId,
      parsed.isha?.voiceId,
      parsed.fajrVoiceId && parsed.fajrVoiceId !== 'same' ? parsed.fajrVoiceId : undefined,
    ];
    const selectedVoiceId = sanitizeVoiceId(
      legacyCandidates.find((id) => DISTRIBUTED_ADHAN_VOICES.some((v) => v.id === id))
    );

    const merged: AdhanConfig = {
      ...DEFAULT_ADHAN_CONFIG,
      ...parsed,
      masterEnabled: parsed.masterEnabled !== false,
      bypassSilentMode: parsed.bypassSilentMode === true,
      selectedVoiceId,
      fajrVoiceId: 'same',
      fajr: { ...DEFAULT_ADHAN_CONFIG.fajr, ...(parsed.fajr || {}) },
      dhuhr: { ...DEFAULT_ADHAN_CONFIG.dhuhr, ...(parsed.dhuhr || {}) },
      asr: { ...DEFAULT_ADHAN_CONFIG.asr, ...(parsed.asr || {}) },
      maghrib: { ...DEFAULT_ADHAN_CONFIG.maghrib, ...(parsed.maghrib || {}) },
      isha: { ...DEFAULT_ADHAN_CONFIG.isha, ...(parsed.isha || {}) },
    };
    return applyUnifiedAdhanVoice(merged, selectedVoiceId);
  } catch {
    return cloneDefaultAdhanConfig();
  }
}

export function saveAdhanConfig(config: AdhanConfig): void {
  // الحفظ نفسه يوحّد المؤذن مهما كان مصدر الإعداد، فلا يُخزَّن
  // اختلاف بين الصلوات أبداً؛ الصوت العام هو المرجع، فإن فسد
  // فأول صوت صالح محفوظ لأي صلاة كما في القراءة.
  const legacyCandidates = [
    config.selectedVoiceId,
    config.dhuhr?.voiceId,
    config.fajr?.voiceId,
    config.asr?.voiceId,
    config.maghrib?.voiceId,
    config.isha?.voiceId,
    config.fajrVoiceId && config.fajrVoiceId !== 'same' ? config.fajrVoiceId : undefined,
  ];
  const normalized = applyUnifiedAdhanVoice(
    config,
    sanitizeVoiceId(
      legacyCandidates.find((id) => DISTRIBUTED_ADHAN_VOICES.some((v) => v.id === id))
    )
  );
  try {
    localStorage.setItem(ADHAN_SETTINGS_KEY, JSON.stringify(normalized));
  } catch (err) {
    console.error('Failed to save adhan config', err);
  }
  // تخزين ملف المؤذن الموحد مؤقتاً لسرعة التشغيل حتى في وضع السكون
  void precacheAdhanVoice(normalized.selectedVoiceId);
}

/**
 * صوت الأذان الفعلي: المؤذن الموحد نفسه للصلوات الخمس كلها
 * دائماً، مهما حملت البيانات القديمة من اختلاف لكل صلاة أو
 * فجر مخصص. يبقى prayerKey في التوقيع لتوافق المستدعين.
 */
export function resolveAdhanVoiceForPrayer(
  config: AdhanConfig,
  _prayerKey: PrayerKey
): AdhanVoiceItem {
  return getAdhanVoiceById(config.selectedVoiceId);
}

/**
 * تخزين ملف الأذان مؤقتاً في المتصفح ليُشغّل فوراً دون انقطاع
 */
export async function precacheAdhanVoice(voiceId: string): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  const voice = getAdhanVoiceById(voiceId);
  try {
    const cache = await window.caches.open(ADHAN_AUDIO_CACHE_NAME);
    const existing = await matchRepoDataCache(cache, voice.audioUrl);
    if (existing) return;
    const bytes = await fetchRepoData(
      voice.audioUrl,
      (response) => response.arrayBuffer(),
      { mode: 'cors', label: 'ملف الأذان' }
    );
    const contentType = voice.audioUrl.toLowerCase().endsWith('.ogg')
      ? 'audio/ogg'
      : voice.audioUrl.toLowerCase().endsWith('.wav')
        ? 'audio/wav'
        : 'audio/mpeg';
    await cache.put(
      voice.audioUrl,
      new Response(bytes, {
        status: 200,
        headers: { 'Content-Type': contentType },
      })
    );
  } catch {
    // تجاهل في حال عدم توفر اتصال
  }
}

let activeAdhanAudio: HTMLAudioElement | null = null;
let activeBlobUrl: string | null = null;
/** جيل التشغيل: خطأ/انتهاء تشغيل سابق لا ينهي تجاوز تشغيل لاحق. */
let adhanPlaybackGeneration = 0;

function ensureDomAdhanAudioElement(): HTMLAudioElement {
  if (activeAdhanAudio) return activeAdhanAudio;
  const audio = document.createElement('audio');
  audio.preload = 'auto';
  audio.setAttribute('playsinline', 'true');
  audio.setAttribute('webkit-playsinline', 'true');
  audio.style.display = 'none';
  if (typeof document !== 'undefined' && document.body) {
    document.body.appendChild(audio);
  }
  activeAdhanAudio = audio;
  return audio;
}

export function stopAdhanPreview(): void {
  adhanPlaybackGeneration += 1;
  endSilentBypass('adhan');
  if (activeAdhanAudio) {
    activeAdhanAudio.onended = null;
    activeAdhanAudio.onerror = null;
    activeAdhanAudio.pause();
    try {
      activeAdhanAudio.currentTime = 0;
    } catch {
      // ignore
    }
  }
  if (activeBlobUrl) {
    URL.revokeObjectURL(activeBlobUrl);
    activeBlobUrl = null;
  }
  if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
    try {
      navigator.mediaSession.playbackState = 'none';
    } catch {
      // ignore
    }
  }
}

function setAdhanMediaSession(title: string, artist: string, onStop?: () => void) {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title,
      artist,
      album: 'تطبيق روح وريحان',
      artwork: [
        { src: APP_LOGO_ARTWORK, sizes: '1191x1191', type: 'image/png' },
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
      ],
    });
    navigator.mediaSession.playbackState = 'playing';
    navigator.mediaSession.setActionHandler('pause', () => {
      stopAdhanPreview();
      onStop?.();
    });
    navigator.mediaSession.setActionHandler('stop', () => {
      stopAdhanPreview();
      onStop?.();
    });
  } catch {
    // ignore unsupported mediaSession actions
  }
}

export function playAdhanPreview(
  voiceId: string,
  _isFajr: boolean = false,
  volume: number = 90,
  onEnded?: () => void,
  options?: {
    mediaTitle?: string;
    onError?: () => void;
  }
): HTMLAudioElement {
  stopAdhanPreview();
  const generation = ++adhanPlaybackGeneration;
  const isCurrent = () => generation === adhanPlaybackGeneration;
  beginSilentBypass('adhan', getAdhanConfig().bypassSilentMode);
  const voice = getAdhanVoiceById(voiceId);
  const audio = ensureDomAdhanAudioElement();
  audio.volume = Math.max(0, Math.min(1, volume / 100));

  let usedFallback = false;

  // كل خطأ نهائي ينهي تجاوز الأذان (يعيد الصوت والتركيز وقفل
  // الإيقاظ) قبل إبلاغ الواجهة، لا يبقى معلّقاً بعد فشل التشغيل.
  const failPlayback = (notifyEnded: boolean) => {
    if (!isCurrent()) return;
    endSilentBypass('adhan');
    options?.onError?.();
    if (notifyEnded) onEnded?.();
  };

  audio.onended = () => {
    if (!isCurrent()) return;
    endSilentBypass('adhan');
    if (activeBlobUrl) {
      URL.revokeObjectURL(activeBlobUrl);
      activeBlobUrl = null;
    }
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = 'none';
      } catch {
        // ignore
      }
    }
    onEnded?.();
  };

  audio.onerror = () => {
    if (!isCurrent()) return;
    if (!usedFallback) {
      usedFallback = true;
      audio.src = voice.localFallbackUrl;
      audio.play().catch(() => failPlayback(true));
      return;
    }
    failPlayback(true);
  };

  setAdhanMediaSession(
    options?.mediaTitle || `أذان ${voice.name}`,
    `${voice.name} · ${voice.countryGroup}`,
    onEnded
  );

  // محاولة التشغيل من الكاش المحلي إن كان مخزناً، وإلا مباشرة من مستودع التطبيق
  const startPlayback = async () => {
    let resolvedSrc = voice.audioUrl;
    if (typeof window !== 'undefined' && 'caches' in window) {
      try {
        const cache = await window.caches.open(ADHAN_AUDIO_CACHE_NAME);
        const cached = await matchRepoDataCache(cache, voice.audioUrl);
        if (cached) {
          const blob = await cached.blob();
          activeBlobUrl = URL.createObjectURL(blob);
          resolvedSrc = activeBlobUrl;
        }
      } catch {
        // fallback to direct network URL
      }
    }

    // أُوقف أو استُبدل أثناء جلب الكاش: لا تشغيل ولا إنهاء للاحق
    if (!isCurrent()) return;
    audio.src = resolvedSrc;
    audio.currentTime = 0;
    audio.play().catch(() => failPlayback(false));
    if (resolvedSrc === voice.audioUrl) {
      void precacheAdhanVoice(voice.id);
    }
  };

  void startPlayback();
  return audio;
}

