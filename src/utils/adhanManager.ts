import {
  fetchRepoData,
  matchRepoDataCache,
  repoDataUrl,
} from '../services/repoDataSource';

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
  fajrVoiceId: string; // 'same' أو أحد أصوات الأذان (مثل egypt-cairo-fajr أو iraq-fajr)
  fajr: PrayerAdhanSetting;
  dhuhr: PrayerAdhanSetting;
  asr: PrayerAdhanSetting;
  maghrib: PrayerAdhanSetting;
  isha: PrayerAdhanSetting;
  volume: number; // 0 to 100
  vibrationEnabled: boolean;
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
  };
}

function buildLicensedVoice(
  voice: Omit<AdhanVoiceItem, 'countryGroup' | 'localFallbackUrl' | 'isFajrDedicated' | 'isLicensedAddition' | 'prayerScope'>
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
 * الصوت الافتراضي بقرار المالك (2026-12-15): الصوت الشامي
 * «سوريا» من مجموعة الشام، بدل «الحرم المدني» سابقاً. الأصوات
 * الأربعة عشر كلها باقية في القائمة، واختيار المستخدم المحفوظ
 * لا يُطمس؛ الافتراضي لمن لا اختيار محفوظاً له ولتنقية المعرفات
 * غير المعروضة.
 */
export const DEFAULT_ADHAN_VOICE_ID = 'sham-syria';

export const FAJR_DEDICATED_VOICES: AdhanVoiceItem[] = ADHAN_VOICES_LIST.filter(
  (v) => v.isFajrDedicated
);

// للتوافق مع أي مكونات أخرى تستخدم قائمة MUEZZINS
export const MUEZZINS: Muezzin[] = ADHAN_VOICES_LIST.map((v) => ({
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
    ADHAN_VOICES_LIST.find((v) => v.id === voiceId) ||
    ADHAN_VOICES_LIST.find((v) => v.id === DEFAULT_ADHAN_VOICE_ID) ||
    ADHAN_VOICES_LIST[0]
  );
}

const ADHAN_SETTINGS_KEY = 'rwr_adhan_config_v3';

export const DEFAULT_ADHAN_CONFIG: AdhanConfig = {
  masterEnabled: true,
  selectedVoiceId: DEFAULT_ADHAN_VOICE_ID,
  fajrVoiceId: 'same',
  fajr: { voiceId: DEFAULT_ADHAN_VOICE_ID, mode: 'full', enabled: true },
  dhuhr: { voiceId: DEFAULT_ADHAN_VOICE_ID, mode: 'full', enabled: true },
  asr: { voiceId: DEFAULT_ADHAN_VOICE_ID, mode: 'full', enabled: true },
  maghrib: { voiceId: DEFAULT_ADHAN_VOICE_ID, mode: 'full', enabled: true },
  isha: { voiceId: DEFAULT_ADHAN_VOICE_ID, mode: 'full', enabled: true },
  volume: 90,
  vibrationEnabled: true,
  preAdhanReminderMinutes: 0,
};

function sanitizeVoiceId(voiceId?: string): string {
  return ADHAN_VOICES_LIST.some((v) => v.id === voiceId)
    ? (voiceId as string)
    : DEFAULT_ADHAN_CONFIG.selectedVoiceId;
}

export function getAdhanConfig(): AdhanConfig {
  try {
    const raw = localStorage.getItem(ADHAN_SETTINGS_KEY);
    if (!raw) {
      return {
        ...DEFAULT_ADHAN_CONFIG,
        fajr: { ...DEFAULT_ADHAN_CONFIG.fajr },
        dhuhr: { ...DEFAULT_ADHAN_CONFIG.dhuhr },
        asr: { ...DEFAULT_ADHAN_CONFIG.asr },
        maghrib: { ...DEFAULT_ADHAN_CONFIG.maghrib },
        isha: { ...DEFAULT_ADHAN_CONFIG.isha },
      };
    }
    const parsed = JSON.parse(raw) as Partial<AdhanConfig>;
    const selectedVoiceId = sanitizeVoiceId(parsed.selectedVoiceId || parsed.dhuhr?.voiceId);
    const fajrVoiceId =
      parsed.fajrVoiceId === 'same'
        ? 'same'
        : parsed.fajrVoiceId && ADHAN_VOICES_LIST.some((v) => v.id === parsed.fajrVoiceId)
          ? parsed.fajrVoiceId
          : 'same';

    return {
      ...DEFAULT_ADHAN_CONFIG,
      ...parsed,
      masterEnabled: parsed.masterEnabled !== false,
      selectedVoiceId,
      fajrVoiceId,
      // إصلاح بقايا 18: صوت كل صلاة ووضعها مستقلان كما اختارهما
      // المستخدم؛ كان التحميل يطمسهما بالصوت العام فلا يعمل الخيار.
      fajr: {
        ...DEFAULT_ADHAN_CONFIG.fajr,
        ...(parsed.fajr || {}),
        voiceId: sanitizeVoiceId(parsed.fajr?.voiceId || (fajrVoiceId === 'same' ? selectedVoiceId : fajrVoiceId)),
      },
      dhuhr: { ...DEFAULT_ADHAN_CONFIG.dhuhr, ...(parsed.dhuhr || {}), voiceId: sanitizeVoiceId(parsed.dhuhr?.voiceId || selectedVoiceId) },
      asr: { ...DEFAULT_ADHAN_CONFIG.asr, ...(parsed.asr || {}), voiceId: sanitizeVoiceId(parsed.asr?.voiceId || selectedVoiceId) },
      maghrib: { ...DEFAULT_ADHAN_CONFIG.maghrib, ...(parsed.maghrib || {}), voiceId: sanitizeVoiceId(parsed.maghrib?.voiceId || selectedVoiceId) },
      isha: { ...DEFAULT_ADHAN_CONFIG.isha, ...(parsed.isha || {}), voiceId: sanitizeVoiceId(parsed.isha?.voiceId || selectedVoiceId) },
    };
  } catch {
    return {
      ...DEFAULT_ADHAN_CONFIG,
      fajr: { ...DEFAULT_ADHAN_CONFIG.fajr },
      dhuhr: { ...DEFAULT_ADHAN_CONFIG.dhuhr },
      asr: { ...DEFAULT_ADHAN_CONFIG.asr },
      maghrib: { ...DEFAULT_ADHAN_CONFIG.maghrib },
      isha: { ...DEFAULT_ADHAN_CONFIG.isha },
    };
  }
}

export function saveAdhanConfig(config: AdhanConfig): void {
  try {
    localStorage.setItem(ADHAN_SETTINGS_KEY, JSON.stringify(config));
  } catch (err) {
    console.error('Failed to save adhan config', err);
  }
  // تخزين ملفات الأذان المختارة مؤقتاً لسرعة التشغيل حتى في وضع السكون
  const voiceIds = new Set<string>([
    config.selectedVoiceId,
    config.fajr.voiceId, config.dhuhr.voiceId, config.asr.voiceId,
    config.maghrib.voiceId, config.isha.voiceId,
  ]);
  if (config.fajrVoiceId && config.fajrVoiceId !== 'same') voiceIds.add(config.fajrVoiceId);
  for (const id of voiceIds) void precacheAdhanVoice(id);
}

/**
 * تحديد صوت الأذان الفعلي لصلاة معينة (مع احترام أذان الفجر المخصص إذا اختاره المستخدم)
 */
export function resolveAdhanVoiceForPrayer(
  config: AdhanConfig,
  prayerKey: PrayerKey
): AdhanVoiceItem {
  if (prayerKey === 'fajr' && config.fajrVoiceId && config.fajrVoiceId !== 'same') {
    return getAdhanVoiceById(config.fajrVoiceId);
  }
  // صوت هذه الصلاة المستقل أولاً، والعام احتياط فقط
  return getAdhanVoiceById(config[prayerKey]?.voiceId || config.selectedVoiceId);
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
  const voice = getAdhanVoiceById(voiceId);
  const audio = ensureDomAdhanAudioElement();
  audio.volume = Math.max(0, Math.min(1, volume / 100));

  let usedFallback = false;

  audio.onended = () => {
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
    if (!usedFallback) {
      usedFallback = true;
      audio.src = voice.localFallbackUrl;
      audio.play().catch(() => {
        options?.onError?.();
        onEnded?.();
      });
      return;
    }
    options?.onError?.();
    onEnded?.();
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

    audio.src = resolvedSrc;
    audio.currentTime = 0;
    audio.play().catch(() => {
      options?.onError?.();
    });
    if (resolvedSrc === voice.audioUrl) {
      void precacheAdhanVoice(voice.id);
    }
  };

  void startPlayback();
  return audio;
}

