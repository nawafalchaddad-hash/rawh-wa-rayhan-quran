/**
 * بطاقة المشاركة الصوتية الفورية (الخطوة 23 — بتوجيه صاحب المشروع
 * 2026-12-15): رابط يبثّ المقطع من مصدره الأصلي على حدود آيات كاملة
 * يختارها المستخدم، دون نسخ الصوت أو اقتطاع ملف أو إعادة استضافة.
 *
 * حدود المقطع دقيقة بنيوياً لا بتوقيت مخمّن:
 * - قارئ له ملفات آية مفردة موثقة في كتالوج 245 (everyAyahFolder):
 *   تُبثّ ملفات الآيات المختارة تباعاً من مصدرها، فيبدأ المقطع عند
 *   أول آية كاملة ويقف عند نهاية آخر آية كاملة.
 * - قارئ سورة فقط (MP3Quran): المقطع هو السورة كاملة من مصدرها،
 *   لأن لا بيانات توقيت حدود آيات موثقة لدينا لملف السورة، فلا
 *   يُدّعى بدء من آية بعينها داخل الملف.
 *
 * لا يُولَّد رابط إلا بعد التحقق: معرف القارئ في كتالوج 245، وحارس
 * توفر السورة عنده (فلا يحوّل CDN ملفاً مفقوداً إلى صوت قارئ آخر)،
 * واستبعاد التلاوة المنبّه على نسبتها (آية خالد الجليل المفردة بصوت
 * العفاسي) من وضع الآيات أبداً.
 */

import { RECITERS_LIST, getSurahAudioUrl } from '../data/recitersData';
import { SURAHS_LIST } from '../data/surahs-list';
import { Reciter } from '../types';
import { toArabicDigits } from './arabicNumbers';

export const AUDIO_SHARE_PATH = '/listen';
export const AUDIO_SHARE_APP_NAME = 'روح وريحان';
export const AUDIO_SHARE_LOGO_SRC = '/brand/logo.png';

/** سقف آيات المقطع في وضع ملفات الآيات، حتى يبقى المقطع مقطعاً */
export const AUDIO_SHARE_MAX_AYAHS = 100;

/**
 * قراء مستبعدون من وضع ملفات الآيات لأن تلاوة الآية المفردة المنسوبة
 * إليهم منبّه على أنها بصوت غيرهم (الخطوة 17): خالد الجليل
 * (mp3q_20) آيته المفردة في القائمة المختارة بصوت مشاري العفاسي،
 * ولا مجلد آيات له في كتالوج 245 أصلاً؛ يبقى الاستبعاد صريحاً حتى
 * لا يدخل وضع الآيات إن أضيف له مجلد يوماً دون تحقق نسبة.
 * سورة كاملة بصوته من MP3Quran ليست منبّهاً عليها وتبقى متاحة.
 */
export const MISATTRIBUTED_AYAH_RECITER_IDS: ReadonlySet<string> = new Set(['mp3q_20']);

export interface AudioShareParams {
  reciterId: string;
  surahNumber: number;
  fromAyah: number;
  toAyah: number;
}

export type AudioShareMode = 'ayahs' | 'surah';

export interface AudioShareSegment {
  params: AudioShareParams;
  reciter: Reciter;
  riwayahName: string;
  surahName: string;
  surahAyahCount: number;
  mode: AudioShareMode;
  /** روابط البث من المصدر الأصلي بترتيب التشغيل */
  streamUrls: string[];
  sourceName: string;
  sourceUrl: string;
}

export type AudioShareResolution =
  | { ok: true; segment: AudioShareSegment }
  | { ok: false; reason: string };

export function isAudioSharePathname(pathname: string): boolean {
  return pathname === AUDIO_SHARE_PATH || pathname === `${AUDIO_SHARE_PATH}/`;
}

export function buildAudioShareUrl(origin: string, params: AudioShareParams): string {
  const query = new URLSearchParams({
    r: params.reciterId,
    s: String(params.surahNumber),
    from: String(params.fromAyah),
    to: String(params.toAyah),
  });
  return `${origin.replace(/\/$/, '')}${AUDIO_SHARE_PATH}?${query.toString()}`;
}

export function parseAudioShareParams(search: string): AudioShareParams | null {
  const query = new URLSearchParams(search);
  const reciterId = (query.get('r') || '').trim();
  const surahNumber = Number(query.get('s'));
  const fromAyah = Number(query.get('from'));
  const toAyah = Number(query.get('to'));
  if (!reciterId) return null;
  if (![surahNumber, fromAyah, toAyah].every((n) => Number.isInteger(n) && n > 0)) return null;
  return { reciterId, surahNumber, fromAyah, toAyah };
}

function ayahStreamUrl(everyAyahFolder: string, surahNumber: number, ayahNumber: number): string {
  const s = String(surahNumber).padStart(3, '0');
  const a = String(ayahNumber).padStart(3, '0');
  return `https://everyayah.com/data/${everyAyahFolder}/${s}${a}.mp3`;
}

/**
 * حسم مقطع المشاركة والتحقق منه قبل توليد الرابط أو تشغيله.
 * يفشل بصدق وسبب ظاهر بدل توليد بطاقة مكسورة أو منسوبة خطأً.
 */
export function resolveAudioShareSegment(params: AudioShareParams): AudioShareResolution {
  const reciter = RECITERS_LIST.find((r) => r.id === params.reciterId);
  if (!reciter) {
    return { ok: false, reason: 'القارئ المطلوب غير موجود في كتالوج القراء الحالي، فلا تُولَّد بطاقة منسوبة إلى غير صاحبها.' };
  }

  const surah = SURAHS_LIST.find((s) => s.number === params.surahNumber);
  if (!surah) {
    return { ok: false, reason: 'رقم السورة المطلوب غير صحيح.' };
  }

  const fromAyah = Math.min(params.fromAyah, params.toAyah);
  const toAyah = Math.max(params.fromAyah, params.toAyah);
  if (fromAyah < 1 || toAyah > surah.numberOfAyahs) {
    return {
      ok: false,
      reason: `نطاق الآيات المطلوب خارج سورة ${surah.name}، وآياتها ${toArabicDigits(surah.numberOfAyahs)}.`,
    };
  }

  // حارس توفر السورة: لا تشغيل لسورة غير مسجلة عند القارئ،
  // إذ يحوّل CDN الملف المفقود إلى صوت قارئ آخر دون تنبيه.
  if (reciter.surahNumbers && !reciter.surahNumbers.includes(params.surahNumber)) {
    return {
      ok: false,
      reason: `سورة ${surah.name} غير متوفرة في تسجيل ${reciter.name}، اختر قارئاً آخر.`,
    };
  }

  const isWholeSurah = fromAyah === 1 && toAyah === surah.numberOfAyahs;
  const ayahModeAllowed =
    Boolean(reciter.everyAyahFolder) && !MISATTRIBUTED_AYAH_RECITER_IDS.has(reciter.id);

  if (!isWholeSurah && !ayahModeAllowed) {
    return {
      ok: false,
      reason:
        `لا تتوفر ملفات آيات مفردة موثقة النسبة لـ${reciter.name}، ` +
        'فلا يُدّعى بدء المقطع من آية بعينها داخل ملف السورة. ' +
        'شارك السورة كاملة بصوته، أو اختر قارئاً له تلاوة بالآيات.',
    };
  }

  if (!isWholeSurah && toAyah - fromAyah + 1 > AUDIO_SHARE_MAX_AYAHS) {
    return {
      ok: false,
      reason: `المقطع أطول من ${toArabicDigits(AUDIO_SHARE_MAX_AYAHS)} آية؛ اختر نطاقاً أقصر أو شارك السورة كاملة.`,
    };
  }

  const normalized: AudioShareParams = {
    reciterId: reciter.id,
    surahNumber: params.surahNumber,
    fromAyah,
    toAyah,
  };

  if (isWholeSurah || !ayahModeAllowed) {
    return {
      ok: true,
      segment: {
        params: normalized,
        reciter,
        riwayahName: reciter.riwayahName || 'حفص عن عاصم',
        surahName: surah.name,
        surahAyahCount: surah.numberOfAyahs,
        mode: 'surah',
        streamUrls: [getSurahAudioUrl(reciter.server, params.surahNumber)],
        sourceName: 'MP3Quran.net',
        sourceUrl: 'https://www.mp3quran.net/ar',
      },
    };
  }

  const streamUrls: string[] = [];
  for (let ayah = fromAyah; ayah <= toAyah; ayah += 1) {
    streamUrls.push(ayahStreamUrl(reciter.everyAyahFolder!, params.surahNumber, ayah));
  }
  return {
    ok: true,
    segment: {
      params: normalized,
      reciter,
      riwayahName: reciter.riwayahName || 'حفص عن عاصم',
      surahName: surah.name,
      surahAyahCount: surah.numberOfAyahs,
      mode: 'ayahs',
      streamUrls,
      sourceName: 'EveryAyah',
      sourceUrl: 'https://everyayah.com',
    },
  };
}

export function audioShareRangeLabel(segment: AudioShareSegment): string {
  const { fromAyah, toAyah } = segment.params;
  if (segment.mode === 'surah') return `سورة ${segment.surahName} كاملة`;
  if (fromAyah === toAyah) return `سورة ${segment.surahName} — الآية ${toArabicDigits(fromAyah)}`;
  return `سورة ${segment.surahName} — الآيات ${toArabicDigits(fromAyah)} إلى ${toArabicDigits(toAyah)}`;
}

export function formatAudioShareText(segment: AudioShareSegment, url: string): string {
  return [
    audioShareRangeLabel(segment),
    `بصوت ${segment.reciter.name} — ${segment.riwayahName}`,
    `استمع إلى المقطع فوراً من بطاقة ${AUDIO_SHARE_APP_NAME}:`,
    url,
  ].join('\n');
}
