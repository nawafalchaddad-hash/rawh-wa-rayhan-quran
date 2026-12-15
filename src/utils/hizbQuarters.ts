import { HIZB_QUARTERS, HizbQuarterEntry } from '../data/hizb-quarters';
import { toArabicDigits } from './arabicNumbers';

/**
 * الواجهة الموحدة الوحيدة لبيانات أرباع الأحزاب (الخطوة 23،
 * 2026-12-15). كانت واجهتان تحملان الاسم نفسه PageHizbInfo
 * بشكلين مختلفين في hizbData.ts وarabicNumbers.ts، ودالتان
 * مكررتان لربع الصفحة ولتسمية الربع؛ حُذف hizbData والدالة
 * المكررة في arabicNumbers، وبقيت هذه الواجهة وحدها فوق
 * بيانات الأرباع الـ240 الموثقة في src/data/hizb-quarters.ts
 * والمسجلة في قسم القرآن في data/manifest.json.
 */
export interface PageHizbInfo {
  juz: number;
  hizb: number;
  quarter: 1 | 2 | 3 | 4;
  /** كسر الربع كما تعرضه شارة المصحف: null لبداية الحزب */
  quarterFraction: '1/4' | '1/2' | '3/4' | null;
  /** تسمية قصيرة: «بداية الحزب» / «ربع الحزب» / ... */
  quarterLabel: string;
  /** تسمية كاملة برقم الحزب بالأرقام المشرقية */
  quarterArabicLabel: string;
  fullLabel: string;
  /** هل يبدأ ربع على هذه الصفحة نفسها */
  startsOnThisPage: boolean;
  /** الأرباع التي تبدأ على هذه الصفحة نفسها */
  pageQuarters: HizbQuarterEntry[];
  /** آخر ربع يبدأ في الصفحة أو قبلها، وهو ربع الصفحة المعروض */
  entry: HizbQuarterEntry;
}

export interface HizbStart {
  hizb: number;
  page: number;
  surah: number;
  ayah: number;
  juz: number;
}

/**
 * بدايات الأحزاب الستين مشتقة من بيانات الأرباع نفسها
 * (الربع الأول من كل حزب)، فلا قائمة موازية مكتوبة يدوياً
 * تتباعد عنها. وبذلك بداية الحزب 52 هي الفتح 1 صفحة 511،
 * بعد أن كانت القائمة اليدوية في MushafView تجعلها الفتح 18
 * صفحة 513، وهي الربع الثاني من الحزب.
 */
export const MUSHAF_60_HIZBS: HizbStart[] = HIZB_QUARTERS.filter(
  (entry) => entry.quarter === 1
).map((entry) => ({
  hizb: entry.hizb,
  page: entry.page,
  surah: entry.surahNumber,
  ayah: entry.ayahNumber,
  juz: entry.juz,
}));

export function getQuarterArabicLabel(
  quarter: 1 | 2 | 3 | 4,
  hizb: number
): string {
  const h = toArabicDigits(hizb);
  switch (quarter) {
    case 1:
      return `الحزب ${h}`;
    case 2:
      return `ربع الحزب ${h}`;
    case 3:
      return `نصف الحزب ${h}`;
    case 4:
      return `ثلاثة أرباع الحزب ${h}`;
  }
}

export function getQuarterShortLabel(quarter: 1 | 2 | 3 | 4): string {
  switch (quarter) {
    case 1:
      return 'بداية الحزب';
    case 2:
      return 'ربع الحزب';
    case 3:
      return 'نصف الحزب';
    case 4:
      return 'ثلاثة أرباع الحزب';
  }
}

/**
 * ربع أي صفحة في مصحف المدينة (1..604) من البيانات الدقيقة:
 * آخر ربع يبدأ في الصفحة أو قبلها. لا تقدير نسبياً بموضع
 * الصفحة داخل مدى الحزب، فالشارة دقيقة دون آيات صفحة قادمة
 * من واجهة خارجية ودون إنترنت.
 */
export function getPageHizbInfo(page: number): PageHizbInfo {
  const clamped = Number.isFinite(page)
    ? Math.max(1, Math.min(604, Math.trunc(page)))
    : 1;
  let matched = HIZB_QUARTERS[0];
  const pageQuarters: HizbQuarterEntry[] = [];

  for (const entry of HIZB_QUARTERS) {
    if (entry.page > clamped) break;
    matched = entry;
    if (entry.page === clamped) {
      pageQuarters.push(entry);
    }
  }

  const quarterFraction =
    matched.quarter === 2
      ? '1/4'
      : matched.quarter === 3
        ? '1/2'
        : matched.quarter === 4
          ? '3/4'
          : null;
  const fullLabel = getQuarterArabicLabel(matched.quarter, matched.hizb);

  return {
    juz: matched.juz,
    hizb: matched.hizb,
    quarter: matched.quarter,
    quarterFraction,
    quarterLabel: getQuarterShortLabel(matched.quarter),
    quarterArabicLabel: fullLabel,
    fullLabel,
    startsOnThisPage: pageQuarters.length > 0,
    pageQuarters,
    entry: matched,
  };
}

/** جميع أرباع حزب معين (4 أرباع) */
export function getQuartersForHizb(hizbNumber: number): HizbQuarterEntry[] {
  return HIZB_QUARTERS.filter((entry) => entry.hizb === hizbNumber);
}

/** جميع الأرباع داخل جزء معين (حزبان = 8 أرباع) */
export function getQuartersForJuz(juzNumber: number): HizbQuarterEntry[] {
  return HIZB_QUARTERS.filter((entry) => entry.juz === juzNumber);
}

/**
 * اسم سورة الربع يُشتق برقمها عند الحاجة، لا يُخزَّن في
 * بيانات الأرباع مكرراً من المصحف. مرّر قائمة السور الموصولة
 * (SURAHS_LIST) أو أي قائمة تحمل الرقم والاسم.
 */
export function resolveHizbQuarterSurahName(
  entry: HizbQuarterEntry,
  surahs: ReadonlyArray<{ number: number; name: string }>
): string {
  return surahs.find((surah) => surah.number === entry.surahNumber)?.name ?? '';
}

/**
 * مقتطف الربع يُشتق عند الحاجة من نص الآية في quran.json
 * المصدّق: أول خمس كلمات منه دون علامة ۞، وهو ما كانت
 * المقتطفات المخزنة سابقاً عليه حرفياً في المداخل الـ240
 * كلها بفحص آلي قبل تقليص البيانات. لا نص قرآني مخزناً هنا.
 */
export function deriveHizbQuarterSnippet(
  ayahText: string,
  wordCount = 5
): string {
  return ayahText
    .replace(/۞/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, Math.max(0, wordCount))
    .join(' ');
}
