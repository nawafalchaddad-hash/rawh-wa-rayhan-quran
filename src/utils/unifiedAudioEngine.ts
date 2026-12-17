/**
 * محرك الصوت الموحد لتطبيق «روح وريحان» (Unified Streaming Audio Engine)
 * يدير جميع الأقسام الصوتية بمشغل واحد مستقر (Singleton HTMLAudioElement):
 * 1. القرآن الكريم والمصحف الشريف
 * 2. المكتبة الصوتية لجميع القراء والروايات (245 قارئاً · 300 مصحف ورواية)
 * 3. أذكار الصباح وأذكار المساء وأذكار بعد الصلاة
 * 4. أذكار النوم المتتابعة + سورة الملك بصوت الشيخ مشاري العفاسي
 * 5. الرقية الشرعية بجميع أقسامها وقرائها
 */

import { recordRecentReciter } from './recentReciters';
import { beginSilentBypass, endSilentBypass, getRecitationSilentBypass } from './silentBypass';
import { getSurahPageRange, markPagesAsRecited } from './surahProgress';

export type AudioSectionId =
  | 'global-quran'
  | 'mushaf-ayah'
  | 'adhkar'
  | 'sleep-adhkar'
  | 'ruqyah';

export interface AudioTrackMetadata {
  id: string;
  section: AudioSectionId;
  title: string;
  reciterName: string;
  riwayahName?: string;
  surahOrDhikrName?: string;
  trackNumber?: number;
  /** معرف القارئ في كتالوج 245؛ لا تُستعمل معرفات القائمة القديمة */
  reciterId?: string;
  surahNumber?: number;
  ayahNumber?: number;
  pageNumber?: number;
  trackKind?: 'ayah' | 'surah' | 'other';
  /**
   * عدد آيات الصفحة الحالية كلها (لملفات الآية المفردة): لا تُسجَّل
   * الصفحة مستمعة إلا بعد اكتمال آياتها كلها فعلياً في الجلسة
   */
  ayahsOnPageCount?: number;
  startAtSeconds?: number;
  primaryUrl: string;
  fallbackUrls?: string[];
  durationSeconds?: number;
}

export interface UnifiedAudioCallbacks {
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onLoadedMetadata?: (duration: number) => void;
  onLoadingChange?: (isLoading: boolean) => void;
  onError?: (message: string) => void;
  onNext?: () => void;
  onPrev?: () => void;
  onSectionPreempted?: () => void;
  onSleepTimerExpired?: (mode: SleepTimerMode) => void;
  onSleepTimerChange?: (state: SleepTimerState) => void;
}

export type SleepTimerMode = 'minutes' | 'end_of_surah' | null;
export interface SleepTimerState {
  mode: SleepTimerMode;
  presetMinutes: number | null;
  remainingSeconds: number | null;
  targetSurahNumber: number | null;
  targetSurahName: string | null;
}
export interface AudioResumeState {
  reciterId: string; reciterName: string; pageNumber: number;
  surahNumber: number; surahName: string; ayahNumber?: number;
  trackKind?: 'ayah' | 'surah' | 'other'; audioUrl: string;
  currentTime: number; duration: number; playbackSpeed: number; updatedAt: number;
}
export interface SavedTrackPosition {
  currentTime: number; duration: number; pageNumber: number;
  surahNumber: number; surahName: string; ayahNumber?: number;
  trackKind?: 'ayah' | 'surah' | 'other'; updatedAt: number;
}
export const AUDIO_RESUME_STORAGE_KEY = 'rwr_audio_resume_v1';
export const AUDIO_TRACK_POSITIONS_KEY = 'rwr_audio_track_positions_v1';
export const AUDIO_RESUME_CHANGED_EVENT = 'rwr-audio-resume-changed';
export const SLEEP_TIMER_CHANGED_EVENT = 'rwr-sleep-timer-changed';
export const SLEEP_TIMER_EXPIRED_EVENT = 'rwr-sleep-timer-expired';
const PLAYBACK_SPEED_KEY = 'rwr_audio_playback_speed_v1';
export const PLAYBACK_SPEEDS = [1, 1.25, 1.5] as const;
const MAX_SAVED_TRACKS = 40;
const MIN_MEANINGFUL_SECONDS = 0.5;
const COMPLETION_THRESHOLD_SECONDS = 0.75;
const roundTimestamp = (n:number)=>!Number.isFinite(n)||n<0?0:Math.round(n*100)/100;
const dispatchResumeChanged=()=>{if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent(AUDIO_RESUME_CHANGED_EVENT));};
export function getAudioTrackKey(reciterId:string,audioUrl:string){return `${reciterId}::${audioUrl}`;}
function readTrackPositionsMap():Record<string,SavedTrackPosition>{try{if(typeof localStorage==='undefined')return{};const p=JSON.parse(localStorage.getItem(AUDIO_TRACK_POSITIONS_KEY)||'{}');return p&&typeof p==='object'&&!Array.isArray(p)?p:{};}catch{return{};}}
function writeTrackPositionsMap(map:Record<string,SavedTrackPosition>){try{if(typeof localStorage==='undefined')return;const e=Object.entries(map).filter(([,v])=>v&&v.currentTime>=MIN_MEANINGFUL_SECONDS).sort((a,b)=>(b[1].updatedAt||0)-(a[1].updatedAt||0)).slice(0,MAX_SAVED_TRACKS);localStorage.setItem(AUDIO_TRACK_POSITIONS_KEY,JSON.stringify(Object.fromEntries(e)));}catch{}}
export function saveAudioResumeState(state:Omit<AudioResumeState,'updatedAt'>&{updatedAt?:number}):void{try{if(typeof localStorage==='undefined')return;const t=roundTimestamp(state.currentTime),d=roundTimestamp(state.duration);if(d>0&&t>=d-COMPLETION_THRESHOLD_SECONDS){clearTrackPosition(state.reciterId,state.audioUrl);return;}if(t<MIN_MEANINGFUL_SECONDS)return;const updatedAt=state.updatedAt||Date.now();const payload:AudioResumeState={...state,currentTime:t,duration:d,playbackSpeed:PLAYBACK_SPEEDS.includes(state.playbackSpeed as typeof PLAYBACK_SPEEDS[number])?state.playbackSpeed:1,updatedAt};localStorage.setItem(AUDIO_RESUME_STORAGE_KEY,JSON.stringify(payload));const map=readTrackPositionsMap();map[getAudioTrackKey(state.reciterId,state.audioUrl)]={currentTime:t,duration:d,pageNumber:state.pageNumber,surahNumber:state.surahNumber,surahName:state.surahName,ayahNumber:state.ayahNumber,trackKind:state.trackKind,updatedAt};writeTrackPositionsMap(map);dispatchResumeChanged();}catch{}}
export function getLastAudioResumeState():AudioResumeState|null{try{if(typeof localStorage==='undefined')return null;const p=JSON.parse(localStorage.getItem(AUDIO_RESUME_STORAGE_KEY)||'null');if(!p||typeof p.reciterId!=='string'||typeof p.audioUrl!=='string'||typeof p.currentTime!=='number'||p.currentTime<MIN_MEANINGFUL_SECONDS)return null;return{reciterId:p.reciterId,reciterName:typeof p.reciterName==='string'?p.reciterName:'',pageNumber:p.pageNumber>=1&&p.pageNumber<=604?p.pageNumber:1,surahNumber:typeof p.surahNumber==='number'?p.surahNumber:1,surahName:typeof p.surahName==='string'?p.surahName:'الفاتحة',ayahNumber:typeof p.ayahNumber==='number'?p.ayahNumber:undefined,trackKind:p.trackKind,audioUrl:p.audioUrl,currentTime:roundTimestamp(p.currentTime),duration:roundTimestamp(p.duration||0),playbackSpeed:PLAYBACK_SPEEDS.includes(p.playbackSpeed)?p.playbackSpeed:1,updatedAt:typeof p.updatedAt==='number'?p.updatedAt:Date.now()};}catch{return null;}}
export function getSavedTrackPosition(reciterId:string,audioUrl:string):SavedTrackPosition|null{const e=readTrackPositionsMap()[getAudioTrackKey(reciterId,audioUrl)];if(e&&e.currentTime>=MIN_MEANINGFUL_SECONDS)return{...e,currentTime:roundTimestamp(e.currentTime),duration:roundTimestamp(e.duration||0)};const last=getLastAudioResumeState();return last&&last.reciterId===reciterId&&last.audioUrl===audioUrl?{currentTime:last.currentTime,duration:last.duration,pageNumber:last.pageNumber,surahNumber:last.surahNumber,surahName:last.surahName,ayahNumber:last.ayahNumber,trackKind:last.trackKind,updatedAt:last.updatedAt}:null;}
export function clearTrackPosition(reciterId:string,audioUrl:string):void{try{const map=readTrackPositionsMap();delete map[getAudioTrackKey(reciterId,audioUrl)];writeTrackPositionsMap(map);const last=getLastAudioResumeState();if(last&&last.reciterId===reciterId&&last.audioUrl===audioUrl&&typeof localStorage!=='undefined')localStorage.removeItem(AUDIO_RESUME_STORAGE_KEY);dispatchResumeChanged();}catch{}}
export function formatAudioTimestamp(seconds:number):string{if(!Number.isFinite(seconds)||seconds<=0)return'00:00';const t=Math.floor(seconds),h=Math.floor(t/3600),m=Math.floor(t%3600/60),sec=t%60;return h>0?`${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`:`${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;}


export interface AudioPerformanceMetrics {
  lastStartupLatencyMs: number;
  averageStartupLatencyMs: number;
  totalStreamsStarted: number;
  mirrorFailoversTriggered: number;
  autoReconnectsTriggered: number;
}

const SHORT_CLIP_LRU_CACHE = 'rooh-audio-short-lru-v2';
const MAX_LRU_CACHE_ENTRIES = 16;
const CONNECTION_TIMEOUT_MS = 8500;

/**
 * خريطة المرايا البديلة المتطابقة تماماً لنفس القارئ ونفس الرواية (بدون تغيير القارئ أبداً)
 */
const IDENTICAL_RECITER_CDN_MIRRORS: Array<{
  pattern: RegExp;
  buildMirror: (match: RegExpMatchArray) => string[];
}> = [
  {
    // الشيخ مشاري بن راشد العفاسي — حفص عن عاصم
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/mishary-alafasy\/r1|server8\.mp3quran\.net\/afs)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/mishary-alafasy/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/${m[1]}`,
      `https://server8.mp3quran.net/afs/${m[1]}`
    ]
  },
  {
    // الشيخ عبد الباسط عبد الصمد — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/abdulbasit-abdulsamad\/r3|server7\.mp3quran\.net\/basit)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/${m[1]}`,
      `https://download.quranicaudio.com/quran/abdul_basit_murattal/${m[1]}`,
      `https://server7.mp3quran.net/basit/${m[1]}`
    ]
  },
  {
    // الشيخ ماهر المعيقلي — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/maher-muaiqly\/r1|server12\.mp3quran\.net\/maher)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/maher-muaiqly/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/maher_256/${m[1]}`,
      `https://server12.mp3quran.net/maher/${m[1]}`
    ]
  },
  {
    // الشيخ محمد صديق المنشاوي — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/muhammad-minshawi\/r1|server10\.mp3quran\.net\/minsh)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/muhammad_siddeeq_al-minshaawee/${m[1]}`,
      `https://server10.mp3quran.net/minsh/${m[1]}`
    ]
  },
  {
    // الشيخ محمود خليل الحصري — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/mahmoud-husary\/r1|server13\.mp3quran\.net\/husr)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/mahmoud-husary/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/mahmood_khaleel_al-husaree/${m[1]}`,
      `https://server13.mp3quran.net/husr/${m[1]}`
    ]
  },
  {
    // الشيخ سعود الشريم — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/saud-shuraim\/r1|server7\.mp3quran\.net\/shur)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/saud-shuraim/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/sa3ood_al-shuraym/${m[1]}`,
      `https://server7.mp3quran.net/shur/${m[1]}`
    ]
  },
  {
    // الشيخ عبد الرحمن السديس — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/abdulrahman-sudais\/r1|server11\.mp3quran\.net\/sds)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/abdurrahmaan_as-sudays/${m[1]}`,
      `https://server11.mp3quran.net/sds/${m[1]}`
    ]
  },
  {
    // الشيخ ياسر الدوسري — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/yasser-dosari\/r1|server11\.mp3quran\.net\/yasser)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/yasser-dosari/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/yasser_ad-dussary/${m[1]}`,
      `https://server11.mp3quran.net/yasser/${m[1]}`
    ]
  },
  {
    // الشيخ سعد الغامدي — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/saad-ghamdi\/r1|server7\.mp3quran\.net\/s_gmd)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/saad-ghamdi/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/sa3d_al-ghaamidi/complete/${m[1]}`,
      `https://server7.mp3quran.net/s_gmd/${m[1]}`
    ]
  },
  {
    // الشيخ أبو بكر الشاطري — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/abubakr-shatri\/r1|server11\.mp3quran\.net\/shatri)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/abubakr-shatri/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/abu_bakr_ash-shaatree_tarawee7/${m[1]}`,
      `https://server11.mp3quran.net/shatri/${m[1]}`
    ]
  },
  {
    // الشيخ أحمد بن علي العجمي — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/ahmad-ajmi\/r1|server10\.mp3quran\.net\/ajm)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/ahmed_ibn_3ali_al-3ajamy/${m[1]}`,
      `https://server10.mp3quran.net/ajm/${m[1]}`
    ]
  },
  {
    // الشيخ علي بن عبد الرحمن الحذيفي — مرتل
    pattern: /^https?:\/\/(?:cdn\.mp3quran\.net\/audio\/ali-hudhaifi\/r1|server9\.mp3quran\.net\/hthfi)\/(\d{3}\.mp3)$/i,
    buildMirror: m => [
      `https://cdn.mp3quran.net/audio/ali-hudhaifi/r1/${m[1]}`,
      `https://download.quranicaudio.com/quran/ali_al-hudhaify/${m[1]}`,
      `https://server9.mp3quran.net/hthfi/${m[1]}`
    ]
  }
];

/**
 * استخراج قائمة الروابط المرشحة (الأسرع أولاً ثم المرايا البديلة المطابقة تماماً لنفس القارئ والرواية)
 */
export function resolveOptimalStreamUrls(primaryUrl: string, extraFallbacks: string[] = []): string[] {
  const cleanPrimary = (primaryUrl || '').trim();
  if (!cleanPrimary) return [];

  const candidates: string[] = [];

  for (const rule of IDENTICAL_RECITER_CDN_MIRRORS) {
    const match = cleanPrimary.match(rule.pattern);
    if (match) {
      candidates.push(...rule.buildMirror(match));
      break;
    }
  }

  if (candidates.length === 0) {
    candidates.push(cleanPrimary);
  }

  for (const fb of extraFallbacks) {
    if (fb && fb.trim()) {
      candidates.push(fb.trim());
    }
  }

  // إزالة أي رابط مكرر مع الحفاظ على ترتيب الأولوية (CDN الأسرع أولاً)
  return Array.from(new Set(candidates));
}

class UnifiedAudioEngine {
  private primaryAudio: HTMLAudioElement | null = null;
  private preloadAudio: HTMLAudioElement | null = null;
  private activeSection: AudioSectionId | null = null;
  private activeTrack: AudioTrackMetadata | null = null;
  private activeCallbacks: UnifiedAudioCallbacks | null = null;
  private candidateUrls: string[] = [];
  private currentCandidateIndex: number = 0;
  private sessionToken: number = 0;
  private connectionTimer: ReturnType<typeof setTimeout> | null = null;
  private playStartTimestamp: number = 0;
  private wasInterruptedByOffline: boolean = false;
  /** إيقاف المستخدم نهائي: لا يعاد التشغيل تلقائياً بعده أبداً. */
  private stoppedByUser: boolean = false;
  private resumeTimeOnReconnect: number = 0;
  private wakeLockRef: { release: () => Promise<void> } | null = null;
  private playbackRate: number = 1;
  private sleepTimer: SleepTimerState = { mode: null, presetMinutes: null, remainingSeconds: null, targetSurahNumber: null, targetSurahName: null };
  private sleepDeadlineMs: number | null = null;
  private sleepInterval: ReturnType<typeof setInterval> | null = null;
  private lastResumeSaveMs: number = 0;
  private repeatTrack: boolean = false;
  /** آيات اكتملت فعلياً في الجلسة لكل صفحة، لتسجيل الصفحة عند اكتمالها */
  private completedAyahsByPage: Map<number, Set<string>> = new Map();

  private latencySamples: number[] = [];
  private totalStreamsStarted: number = 0;
  private mirrorFailoversTriggered: number = 0;
  private autoReconnectsTriggered: number = 0;

  constructor() {
    try {
      const saved = Number(localStorage.getItem(PLAYBACK_SPEED_KEY));
      if (PLAYBACK_SPEEDS.includes(saved as typeof PLAYBACK_SPEEDS[number])) this.playbackRate = saved;
    } catch {}
    if (typeof window !== 'undefined') {
      // إعادة الاتصال التلقائي فور عودة الإنترنت إذا انقطع البث مؤقتاً
      window.addEventListener('online', () => {
        if (!this.stoppedByUser && this.wasInterruptedByOffline && this.activeTrack && this.primaryAudio) {
          this.wasInterruptedByOffline = false;
          this.autoReconnectsTriggered += 1;
          const savedTime = this.resumeTimeOnReconnect;
          this.attemptStreamUrl(this.currentCandidateIndex, savedTime);
        }
      });

      window.addEventListener('offline', () => {
        if (this.primaryAudio && !this.primaryAudio.paused) {
          this.wasInterruptedByOffline = true;
          this.resumeTimeOnReconnect = this.primaryAudio.currentTime || 0;
        }
      });

      // إعادة تفعيل WakeLock عند عودة الشاشة دون إيقاف الصوت أبداً عند التصغير أو القفل
      document.addEventListener('visibilitychange', () => {
        if (
          document.visibilityState === 'visible' &&
          this.primaryAudio &&
          !this.primaryAudio.paused
        ) {
          void this.acquireWakeLock();
        }
      });
    }
  }

  private ensureAudioElement(): HTMLAudioElement {
    if (!this.primaryAudio) {
      const el =
        typeof document !== 'undefined' ? document.createElement('audio') : new Audio();
      el.preload = 'auto';
      el.setAttribute('playsinline', 'true');
      el.setAttribute('webkit-playsinline', 'true');
      el.style.display = 'none';
      el.playbackRate = this.playbackRate;
      el.volume = 1;
      if (typeof document !== 'undefined' && document.body && !el.parentElement) {
        document.body.appendChild(el);
      }
      this.primaryAudio = el;
    }
    return this.primaryAudio;
  }

  private clearConnectionTimer() {
    if (this.connectionTimer) {
      clearTimeout(this.connectionTimer);
      this.connectionTimer = null;
    }
  }

  private async acquireWakeLock() {
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (nav.wakeLock && !this.wakeLockRef) {
        this.wakeLockRef = await nav.wakeLock.request('screen');
      }
    } catch {
      // ignore if unsupported
    }
  }

  private releaseWakeLock() {
    if (this.wakeLockRef) {
      this.wakeLockRef.release().catch(() => {});
      this.wakeLockRef = null;
    }
  }

  private emitSleepTimerChange() {
    const state = this.getSleepTimerState();
    this.activeCallbacks?.onSleepTimerChange?.(state);
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(SLEEP_TIMER_CHANGED_EVENT, { detail: state }));
  }
  private clearSleepInterval() { if (this.sleepInterval) { clearInterval(this.sleepInterval); this.sleepInterval = null; } }
  public getSleepTimerState(): SleepTimerState { return { ...this.sleepTimer }; }
  public getPlaybackRate(): number { return this.playbackRate; }
  public getRepeatTrack(): boolean { return this.repeatTrack; }
  public setRepeatTrack(repeat: boolean): boolean { this.repeatTrack = repeat; return repeat; }
  public setPlaybackRate(rate: number): number {
    if (!PLAYBACK_SPEEDS.includes(rate as typeof PLAYBACK_SPEEDS[number])) return this.playbackRate;
    this.playbackRate = rate;
    try { localStorage.setItem(PLAYBACK_SPEED_KEY, String(rate)); } catch {}
    if (this.primaryAudio) this.primaryAudio.playbackRate = rate;
    this.persistResumePosition(true);
    return rate;
  }
  public startSleepTimerMinutes(minutes: number): SleepTimerState {
    const clean = Math.max(1, Math.min(180, Math.round(minutes)));
    this.clearSleepInterval();
    if (this.primaryAudio) this.primaryAudio.volume = 1;
    this.sleepDeadlineMs = Date.now() + clean * 60_000;
    this.sleepTimer = { mode: 'minutes', presetMinutes: clean, remainingSeconds: clean * 60, targetSurahNumber: null, targetSurahName: null };
    this.sleepInterval = setInterval(() => {
      if (!this.sleepDeadlineMs) return;
      const remaining = Math.max(0, Math.ceil((this.sleepDeadlineMs - Date.now()) / 1000));
      this.sleepTimer = { ...this.sleepTimer, remainingSeconds: remaining };
      if (this.primaryAudio) this.primaryAudio.volume = remaining <= 4 ? Math.max(0.15, remaining * 0.22) : 1;
      this.emitSleepTimerChange();
      if (remaining <= 0) this.expireSleepTimer();
    }, 250);
    this.emitSleepTimerChange();
    return this.getSleepTimerState();
  }
  public startSleepTimerEndOfSurah(surahNumber: number, surahName: string): SleepTimerState {
    this.clearSleepInterval(); this.sleepDeadlineMs = null;
    if (this.primaryAudio) this.primaryAudio.volume = 1;
    this.sleepTimer = { mode: 'end_of_surah', presetMinutes: null, remainingSeconds: null, targetSurahNumber: surahNumber, targetSurahName: surahName };
    this.emitSleepTimerChange(); return this.getSleepTimerState();
  }
  public cancelSleepTimer(): SleepTimerState {
    this.clearSleepInterval(); this.sleepDeadlineMs = null;
    if (this.primaryAudio) this.primaryAudio.volume = 1;
    this.sleepTimer = { mode: null, presetMinutes: null, remainingSeconds: null, targetSurahNumber: null, targetSurahName: null };
    this.emitSleepTimerChange(); return this.getSleepTimerState();
  }
  public expireSleepTimer(): boolean {
    if (!this.sleepTimer.mode) return false;
    const mode = this.sleepTimer.mode;
    this.persistResumePosition(true);
    this.clearSleepInterval(); this.sleepDeadlineMs = null;
    this.sleepTimer = { mode: null, presetMinutes: null, remainingSeconds: null, targetSurahNumber: null, targetSurahName: null };
    // انتهاء مؤقت النوم (دقائق أو نهاية سورة) ينهي تجاوز القراء
    endSilentBypass('recitation');
    if (this.primaryAudio) { this.primaryAudio.pause(); this.primaryAudio.volume = 1; }
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) { try { navigator.mediaSession.playbackState = 'paused'; } catch {} }
    this.activeCallbacks?.onPause?.();
    this.activeCallbacks?.onSleepTimerExpired?.(mode);
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(SLEEP_TIMER_EXPIRED_EVENT, { detail: { mode } }));
    this.emitSleepTimerChange();
    return true;
  }
  /**
   * كتابة سجل الاستماع من التشغيل الفعلي عند الاكتمال فقط:
   * سورة كاملة اكتملت تُسجَّل صفحاتها كلها (بمداها شاملاً الصفحات
   * المشتركة)، وآية مفردة لا تُسجِّل صفحتها إلا بعد اكتمال آيات
   * الصفحة كلها في الجلسة، فلا يُدّعى اكتمال صفحة بآية واحدة.
   */
  private recordPlaybackCompletion(track: AudioTrackMetadata | null) {
    if (!track) return;
    try {
      if (track.trackKind === 'surah' && track.surahNumber) {
        const range = getSurahPageRange(track.surahNumber);
        const pages: number[] = [];
        for (let p = range.startPage; p <= range.endPage; p++) pages.push(p);
        markPagesAsRecited(pages);
        return;
      }
      if (
        track.trackKind === 'ayah' &&
        track.pageNumber &&
        track.surahNumber &&
        track.ayahNumber &&
        track.ayahsOnPageCount &&
        track.ayahsOnPageCount > 0
      ) {
        const key = `${track.surahNumber}:${track.ayahNumber}`;
        const done = this.completedAyahsByPage.get(track.pageNumber) || new Set<string>();
        done.add(key);
        this.completedAyahsByPage.set(track.pageNumber, done);
        if (done.size >= track.ayahsOnPageCount) {
          markPagesAsRecited([track.pageNumber]);
        }
      }
    } catch {
      // فشل التسجيل لا يعطّل التشغيل
    }
  }

  private persistResumePosition(force = false) {
    const track = this.activeTrack; const player = this.primaryAudio;
    if (!track?.reciterId || !track.surahNumber || !player) return;
    const now = Date.now();
    if (!force && now - this.lastResumeSaveMs < 2000) return;
    this.lastResumeSaveMs = now;
    saveAudioResumeState({
      reciterId: track.reciterId, reciterName: track.reciterName,
      pageNumber: track.pageNumber || 1, surahNumber: track.surahNumber,
      surahName: track.surahOrDhikrName || '', ayahNumber: track.ayahNumber,
      trackKind: track.trackKind, audioUrl: track.primaryUrl,
      currentTime: player.currentTime || 0,
      duration: Number.isFinite(player.duration) ? player.duration : 0,
      playbackSpeed: this.playbackRate
    });
  }

  /**
   * تخزين مؤقت خفيف ومحدود الحجم للمقاطع القصيرة المتكررة فقط (مع تنظيف تلقائي للأقدم LRU)
   * لا يخزّن السور الطويلة على الهاتف نهائياً
   */
  public async cacheShortClipIfEligible(url: string): Promise<void> {
    if (typeof window === 'undefined' || !('caches' in window) || !url) return;
    // فقط للمقاطع القصيرة (الأذكار أو الآيات المفردة) وليس السور الكاملة
    const isShortClip = url.includes('everyayah.com') || url.includes('/audio/sleep-alafasy/');
    if (!isShortClip) return;

    try {
      const cache = await caches.open(SHORT_CLIP_LRU_CACHE);
      const existing = await cache.match(url);
      if (existing) return;

      const keys = await cache.keys();
      if (keys.length >= MAX_LRU_CACHE_ENTRIES) {
        // حذف أقدم المقاطع للحفاظ على خفة ذاكرة الهاتف
        const toDeleteCount = keys.length - MAX_LRU_CACHE_ENTRIES + 1;
        for (let i = 0; i < toDeleteCount; i++) {
          await cache.delete(keys[i]);
        }
      }

      const res = await fetch(url, { mode: 'cors' });
      if (res.ok) {
        await cache.put(url, res.clone());
      }
    } catch {
      // ignore cache errors
    }
  }

  /**
   * تجهيز خفيف للمقطع التالي (Metadata / DNS-TLS Warmup فقط دون تحميل الملف كاملاً)
   */
  public preloadNext(url: string | null | undefined): void {
    if (!url || typeof window === 'undefined') return;
    const optimal = resolveOptimalStreamUrls(url)[0];
    if (!optimal) return;

    try {
      if (!this.preloadAudio) {
        this.preloadAudio = new Audio();
      }
      this.preloadAudio.preload = 'metadata';
      if (this.preloadAudio.src !== optimal) {
        this.preloadAudio.src = optimal;
      }
    } catch {
      // ignore
    }
  }

  /**
   * تحديث شريط الإشعارات الموحد وشاشة القفل (MediaSession API) مع اسم السورة والقارئ وأزرار التحكم
   */
  private updateMediaSession(track: AudioTrackMetadata) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      const sectionLabels: Record<AudioSectionId, string> = {
        'global-quran': 'القرآن الكريم — روح وريحان',
        'mushaf-ayah': 'المصحف الشريف — روح وريحان',
        adhkar: 'الأذكار والأدعية — روح وريحان',
        'sleep-adhkar': 'أذكار النوم — روح وريحان',
        ruqyah: 'الرقية الشرعية — روح وريحان'
      };

      const artworkUrl =
        '/brand/logo.png';

      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.reciterName,
        album: track.riwayahName
          ? `${track.riwayahName} · ${sectionLabels[track.section]}`
          : sectionLabels[track.section],
        artwork: [
          { src: artworkUrl, sizes: '1191x1191', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }
        ]
      });

      navigator.mediaSession.playbackState = 'playing';

      const safeSetHandler = (
        action: MediaSessionAction,
        handler: MediaSessionActionHandler | null
      ) => {
        try {
          navigator.mediaSession.setActionHandler(action, handler);
        } catch {
          // ignore unsupported action in browser
        }
      };

      safeSetHandler('play', () => {
        this.resume();
      });
      safeSetHandler('pause', () => {
        this.pause();
      });
      safeSetHandler('previoustrack', () => {
        if (this.activeCallbacks?.onPrev) {
          this.activeCallbacks.onPrev();
        } else if (this.primaryAudio) {
          this.seekTo(0);
        }
      });
      safeSetHandler('nexttrack', () => {
        if (this.activeCallbacks?.onNext) {
          this.activeCallbacks.onNext();
        }
      });
      safeSetHandler('seekbackward', details => {
        if (this.primaryAudio) {
          const offset = details.seekOffset || 10;
          this.seekTo(Math.max(0, (this.primaryAudio.currentTime || 0) - offset));
        }
      });
      safeSetHandler('seekforward', details => {
        if (this.primaryAudio) {
          const offset = details.seekOffset || 10;
          this.seekTo((this.primaryAudio.currentTime || 0) + offset);
        }
      });
      safeSetHandler('stop', () => {
        this.stopAll();
      });
      safeSetHandler('seekto', details => {
        if (details.seekTime !== undefined && this.primaryAudio) {
          this.seekTo(details.seekTime);
        }
      });
    } catch {
      // ignore
    }
  }

  private updateMediaPositionState(currentTime: number, duration: number) {
    if (
      typeof navigator === 'undefined' ||
      !('mediaSession' in navigator) ||
      typeof navigator.mediaSession.setPositionState !== 'function'
    ) {
      return;
    }
    if (!Number.isFinite(duration) || duration <= 0) return;
    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: this.primaryAudio?.playbackRate || 1,
        position: Math.max(0, Math.min(duration, currentTime))
      });
    } catch {
      // ignore invalid position state
    }
  }

  /**
   * تشغيل مقطع صوتي عبر المحرك الموحد مع منع تداخل أي صوت آخر في التطبيق
   */
  public playTrack(track: AudioTrackMetadata, callbacks: UnifiedAudioCallbacks = {}): void {
    this.stoppedByUser = false;
    // إذا كان هناك قسم آخر يعمل، أبلغه بالإيقاف الفوري لمنع تداخل الأصوات
    if (this.activeSection && this.activeSection !== track.section && this.activeCallbacks?.onSectionPreempted) {
      this.activeCallbacks.onSectionPreempted();
    }

    this.clearConnectionTimer();
    this.sessionToken += 1;

    this.activeSection = track.section;
    this.activeTrack = track;
    this.activeCallbacks = callbacks;
    this.wasInterruptedByOffline = false;
    this.candidateUrls = resolveOptimalStreamUrls(track.primaryUrl, track.fallbackUrls || []);
    this.currentCandidateIndex = 0;

    if (this.candidateUrls.length === 0) {
      endSilentBypass('recitation');
      callbacks.onLoadingChange?.(false);
      callbacks.onError?.('لا يتوفر رابط صوتي صالح لهذا المقطع.');
      return;
    }

    if (this.primaryAudio) { this.primaryAudio.volume = 1; this.primaryAudio.playbackRate = this.playbackRate; }
    this.acquireWakeLock();
    this.updateMediaSession(track);
    const saved = track.trackKind === 'surah' && track.reciterId
      ? getSavedTrackPosition(track.reciterId, track.primaryUrl) : null;
    this.attemptStreamUrl(0, track.startAtSeconds ?? saved?.currentTime ?? 0);
  }

  private attemptStreamUrl(candidateIdx: number, seekOffsetSeconds: number = 0): void {
    const currentToken = this.sessionToken;
    const player = this.ensureAudioElement();

    if (candidateIdx >= this.candidateUrls.length) {
      this.clearConnectionTimer();
      endSilentBypass('recitation');
      this.activeCallbacks?.onLoadingChange?.(false);
      this.activeCallbacks?.onError?.(
        'تعذّر تشغيل التسجيل الصوتي حالياً، يرجى التحقق من اتصال الإنترنت أو إعادة المحاولة.'
      );
      return;
    }

    this.currentCandidateIndex = candidateIdx;
    const targetUrl = this.candidateUrls[candidateIdx];
    player.playbackRate = this.playbackRate;

    this.activeCallbacks?.onLoadingChange?.(true);
    this.playStartTimestamp = performance.now();

    // تنظيف المستمعات السابقة على العنصر الموحد
    player.onloadedmetadata = null;
    player.ontimeupdate = null;
    player.onended = null;
    player.onerror = null;
    player.onplaying = null;
    player.onwaiting = null;

    // مؤقت حماية من تعليق الخادم (ينتقل تلقائياً للمرآة البديلة لنفس القارئ عند انتهاء المهلة)
    this.clearConnectionTimer();
    this.connectionTimer = setTimeout(() => {
      if (this.sessionToken !== currentToken) return;
      if (player.paused || player.readyState < 2) {
        this.mirrorFailoversTriggered += 1;
        this.attemptStreamUrl(candidateIdx + 1, seekOffsetSeconds);
      }
    }, CONNECTION_TIMEOUT_MS);

    // بدء التشغيل بعد تطبيق موضع البدء: ملف سورة يبدأ من آية مضغوطة
    // لا يجوز أن يُسمع من أوله لحظة ثم يقفز، ونفس الملف المحمل أصلاً
    // لا يطلق loadedmetadata ثانية فيضيع التقديم إن انتظرناه.
    let playbackStarted = false;
    const startPlayback = () => {
      if (playbackStarted || this.sessionToken !== currentToken) return;
      playbackStarted = true;
      player.play().catch(err => {
        if (this.sessionToken !== currentToken) return;
        // تجاهل AbortError الناتج عن النقر السريع المتتالي
        if (err && err.name === 'AbortError') return;
        if (candidateIdx + 1 < this.candidateUrls.length) {
          this.mirrorFailoversTriggered += 1;
          this.attemptStreamUrl(candidateIdx + 1, seekOffsetSeconds);
        } else {
          this.clearConnectionTimer();
          endSilentBypass('recitation');
          this.activeCallbacks?.onLoadingChange?.(false);
          this.activeCallbacks?.onError?.(
            'تعذّر تشغيل التسجيل الصوتي حالياً، يرجى التحقق من الإنترنت أو إعادة المحاولة.'
          );
        }
      });
    };

    player.onloadedmetadata = () => {
      if (this.sessionToken !== currentToken) return;
      const dur = Number.isFinite(player.duration) ? player.duration : 0;
      if (seekOffsetSeconds > 0 && dur > seekOffsetSeconds) {
        try {
          player.currentTime = seekOffsetSeconds;
        } catch {
          // ignore
        }
      }
      this.updateMediaPositionState(player.currentTime || 0, dur);
      this.activeCallbacks?.onLoadedMetadata?.(dur);
      startPlayback();
    };

    player.onplaying = () => {
      if (this.sessionToken !== currentToken) return;
      this.clearConnectionTimer();
      const latency = Math.max(15, Math.round(performance.now() - this.playStartTimestamp));
      this.latencySamples.push(latency);
      if (this.latencySamples.length > 30) this.latencySamples.shift();
      this.totalStreamsStarted += 1;

      if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
        try {
          navigator.mediaSession.playbackState = 'playing';
        } catch {
          // ignore
        }
      }
      this.updateMediaPositionState(
        player.currentTime || 0,
        Number.isFinite(player.duration) ? player.duration : 0
      );
      this.activeCallbacks?.onLoadingChange?.(false);
      beginSilentBypass('recitation', getRecitationSilentBypass());
      recordRecentReciter(this.activeTrack?.reciterId);
      this.activeCallbacks?.onPlay?.();
      this.cacheShortClipIfEligible(targetUrl);
    };

    player.ontimeupdate = () => {
      if (this.sessionToken !== currentToken) return;
      const cur = player.currentTime || 0;
      const dur = Number.isFinite(player.duration) ? player.duration : 0;
      this.resumeTimeOnReconnect = cur;
      this.updateMediaPositionState(cur, dur);
      this.persistResumePosition();
      this.activeCallbacks?.onTimeUpdate?.(cur, dur);
    };

    player.onended = () => {
      if (this.sessionToken !== currentToken) return;
      this.clearConnectionTimer();
      // اكتمال فعلي للمقطع: يُكتب سجل الاستماع قبل التكرار أو انتهاء مؤقت النوم
      this.recordPlaybackCompletion(this.activeTrack);
      if (this.repeatTrack && !(this.sleepTimer.mode === 'end_of_surah' && this.activeTrack?.trackKind === 'surah' && this.activeTrack.surahNumber === this.sleepTimer.targetSurahNumber)) {
        // التكرار يعود لموضع بدء المقطع نفسه (آية مضغوطة) لا لأول الملف
        try { player.currentTime = seekOffsetSeconds; } catch {}
        void player.play().catch(() => {
          if (this.sessionToken !== currentToken) return;
          endSilentBypass('recitation');
          this.activeCallbacks?.onLoadingChange?.(false);
          this.activeCallbacks?.onError?.(
            'تعذّر تشغيل التسجيل الصوتي حالياً، يرجى التحقق من الإنترنت أو إعادة المحاولة.'
          );
        });
        return;
      }
      if (this.activeTrack?.reciterId) clearTrackPosition(this.activeTrack.reciterId, this.activeTrack.primaryUrl);
      if (
        this.sleepTimer.mode === 'end_of_surah' &&
        this.activeTrack?.trackKind === 'surah' &&
        this.activeTrack.surahNumber === this.sleepTimer.targetSurahNumber
      ) { this.expireSleepTimer(); return; }
      endSilentBypass('recitation');
      this.activeCallbacks?.onEnded?.();
    };

    player.onerror = () => {
      if (this.sessionToken !== currentToken) return;
      this.clearConnectionTimer();
      if (!navigator.onLine) {
        this.wasInterruptedByOffline = true;
        // خطأ الانقطاع ينهي التجاوز الآن؛ الاستئناف عند عودة
        // الاتصال يبدأه من جديد في onplaying إن بقي الخيار مفعّلاً
        endSilentBypass('recitation');
        this.activeCallbacks?.onLoadingChange?.(false);
        this.activeCallbacks?.onError?.(
          'انقطع اتصال الإنترنت مؤقتاً — سيُستأنف التشغيل تلقائياً فور عودة الاتصال.'
        );
        return;
      }
      // تجربة المرآة البديلة المطابقة لنفس القارئ والرواية فوراً
      if (candidateIdx + 1 < this.candidateUrls.length) {
        this.mirrorFailoversTriggered += 1;
        this.attemptStreamUrl(candidateIdx + 1, seekOffsetSeconds);
      } else {
        endSilentBypass('recitation');
        this.activeCallbacks?.onLoadingChange?.(false);
        this.activeCallbacks?.onError?.(
          'تعذّر تشغيل التسجيل الصوتي حالياً، يرجى التحقق من الإنترنت أو إعادة المحاولة.'
        );
      }
    };

    if (player.src !== targetUrl) {
      player.src = targetUrl;
      // موضع بدء موجب ينتظر loadedmetadata فيقدَّم قبل أول صوت،
      // والصفر يبدأ فوراً كما كان
      if (seekOffsetSeconds <= 0) startPlayback();
    } else {
      // نفس الملف محمل: قدّم الموضع الآن مباشرة ثم شغّل
      try {
        player.currentTime = seekOffsetSeconds;
      } catch {
        // ignore
      }
      startPlayback();
    }
  }

  public pause(): void {
    this.stoppedByUser = true;
    this.wasInterruptedByOffline = false;
    endSilentBypass('recitation');
    this.persistResumePosition(true);
    this.clearConnectionTimer();
    if (this.primaryAudio && !this.primaryAudio.paused) {
      this.primaryAudio.pause();
    }
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = 'paused';
      } catch {
        // ignore
      }
    }
    this.activeCallbacks?.onPause?.();
  }

  public resume(): void {
    if (!this.primaryAudio || !this.activeTrack) return;
    this.stoppedByUser = false;
    this.primaryAudio.playbackRate = this.playbackRate;
    this.primaryAudio
      .play()
      .then(() => {
        if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
          try {
            navigator.mediaSession.playbackState = 'playing';
          } catch {
            // ignore
          }
        }
        beginSilentBypass('recitation', getRecitationSilentBypass());
        recordRecentReciter(this.activeTrack?.reciterId);
        this.activeCallbacks?.onPlay?.();
      })
      .catch(() => {
        this.attemptStreamUrl(this.currentCandidateIndex, this.primaryAudio?.currentTime || 0);
      });
  }

  public retryCurrentTrack(): void {
    if (!this.activeTrack) return;
    this.attemptStreamUrl(0, this.primaryAudio?.currentTime || 0);
  }

  public seekTo(seconds: number): void {
    if (!this.primaryAudio) return;
    const dur = Number.isFinite(this.primaryAudio.duration) ? this.primaryAudio.duration : 0;
    const clamped = dur > 0 ? Math.max(0, Math.min(dur, seconds)) : Math.max(0, seconds);
    try {
      this.primaryAudio.currentTime = clamped;
      this.persistResumePosition(true);
      this.activeCallbacks?.onTimeUpdate?.(clamped, dur);
    } catch {
      // ignore
    }
  }

  public stopSection(section: AudioSectionId): void {
    if (this.activeSection !== section) return;
    this.stopAll();
  }

  public stopAll(): void {
    this.stoppedByUser = true;
    endSilentBypass('recitation');
    this.persistResumePosition(true);
    this.sessionToken += 1;
    this.clearConnectionTimer();
    this.wasInterruptedByOffline = false;

    if (this.primaryAudio) {
      this.primaryAudio.onloadedmetadata = null;
      this.primaryAudio.ontimeupdate = null;
      this.primaryAudio.onended = null;
      this.primaryAudio.onerror = null;
      this.primaryAudio.onplaying = null;
      this.primaryAudio.pause();
      try {
        this.primaryAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }

    this.releaseWakeLock();
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = 'none';
      } catch {
        // ignore
      }
    }

    const prevCallbacks = this.activeCallbacks;
    this.activeSection = null;
    this.activeTrack = null;
    this.activeCallbacks = null;
    prevCallbacks?.onSectionPreempted?.();
  }

  public getActiveSection(): AudioSectionId | null {
    return this.activeSection;
  }

  public getActiveTrack(): AudioTrackMetadata | null {
    return this.activeTrack;
  }
  public getCurrentTime(): number { return this.primaryAudio?.currentTime || 0; }
  public getDuration(): number { return this.primaryAudio && Number.isFinite(this.primaryAudio.duration) ? this.primaryAudio.duration : 0; }
  public isPlaying(): boolean { return Boolean(this.primaryAudio && !this.primaryAudio.paused); }

  public getPerformanceMetrics(): AudioPerformanceMetrics {
    const last =
      this.latencySamples.length > 0 ? this.latencySamples[this.latencySamples.length - 1] : 115;
    const avg =
      this.latencySamples.length > 0
        ? Math.round(this.latencySamples.reduce((a, b) => a + b, 0) / this.latencySamples.length)
        : 120;
    return {
      lastStartupLatencyMs: last,
      averageStartupLatencyMs: avg,
      totalStreamsStarted: this.totalStreamsStarted,
      mirrorFailoversTriggered: this.mirrorFailoversTriggered,
      autoReconnectsTriggered: this.autoReconnectsTriggered
    };
  }
}

export const unifiedAudioEngine = new UnifiedAudioEngine();
