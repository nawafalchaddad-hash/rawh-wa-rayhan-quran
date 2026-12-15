/**
 * بطاقات استوديو النشر (الخطوة 23): نصوصها من مصادر التطبيق الموثقة
 * نفسها حصراً، لا نص مكتوب يدوياً في مكوّن الواجهة:
 * - الآية: من quran.json المصدّق (الخطوة 9) بمرجعها، وتُرسم بخط
 *   المصحف العثماني UthmanicHafs في الواجهة.
 * - الحديث: من مختارات CANONICAL_HADITHS بتخريجه ودرجته.
 * - الذكر: من AZKAR_DATA بمصدره وموضعه في حصن المسلم وتخريجه وتنبيهه.
 * - الإهداء: بالصيغة المعتمدة حرفياً إلى رمضان أحمد الشداد وحده،
 *   دون نسبة الإهداء لأي شخص آخر.
 */

import { CANONICAL_HADITHS } from '../data/canonicalHadiths';
import { AZKAR_DATA } from '../data/azkar';
import { QuranSurah } from '../types/quran';
import { toArabicDigits } from './arabicNumbers';

export type ShareCardCategory = 'ayah' | 'hadith' | 'zikr' | 'dedication';

export interface ShareCardItem {
  id: string;
  category: ShareCardCategory;
  header: string;
  body: string;
  /** أسطر العزو الظاهرة على البطاقة وفي النص المنسوخ/المشترك */
  sourceLines: string[];
  /** تنبيه صريح إن وجد (ضعف/اختلاف/اختصار) لا يُخفى عند النشر */
  note?: string;
  /** خط متن البطاقة: العثماني للآية حصراً */
  bodyFont: 'uthmani' | 'amiri';
  /** تسمية خيار المنتقي */
  selectorLabel: string;
}

/** صيغة الإهداء المعتمدة حرفياً (الخطوة 20) */
export const APPROVED_DEDICATION_TEXT =
  'إهداء ثواب هذا العمل، بإذن الله تعالى، إلى روح رمضان أحمد الشداد، اللهم ارحمه واغفر له، واجعل قبره روضة من رياض الجنة، واجمعنا به في مستقر رحمتك، وجميع موتى المسلمين';

export interface AyahCardReference {
  id: string;
  surahNumber: number;
  fromAyah: number;
  toAyah: number;
  header: string;
}

/** مراجع آيات البطاقات فقط؛ النص نفسه يُقرأ من quran.json المصدّق */
export const AYAH_CARD_REFERENCES: AyahCardReference[] = [
  { id: 'ayah-56-88-89', surahNumber: 56, fromAyah: 88, toAyah: 89, header: 'آية كريمة من القرآن العظيم' },
  { id: 'ayah-13-28', surahNumber: 13, fromAyah: 28, toAyah: 28, header: 'آية الطمأنينة والسكينة' },
  { id: 'ayah-2-152', surahNumber: 2, fromAyah: 152, toAyah: 152, header: 'فاذكروني أذكركم' },
  { id: 'ayah-2-286', surahNumber: 2, fromAyah: 286, toAyah: 286, header: 'لا يكلف الله نفساً إلا وسعها' },
  { id: 'ayah-94-5-6', surahNumber: 94, fromAyah: 5, toAyah: 6, header: 'إن مع العسر يسراً' },
  { id: 'ayah-65-3', surahNumber: 65, fromAyah: 3, toAyah: 3, header: 'ومن يتوكل على الله فهو حسبه' },
  { id: 'ayah-40-60', surahNumber: 40, fromAyah: 60, toAyah: 60, header: 'ادعوني أستجب لكم' },
  { id: 'ayah-14-7', surahNumber: 14, fromAyah: 7, toAyah: 7, header: 'لئن شكرتم لأزيدنكم' },
];

/**
 * بناء بطاقة آية من بيانات quran.json المصدّقة؛ يعيد null إن غاب
 * المرجع، فلا يُرسم نص بديل مكتوب يدوياً أبداً.
 */
export function buildAyahCardItem(
  quran: QuranSurah[],
  reference: AyahCardReference
): ShareCardItem | null {
  const surah = quran.find((s) => s.number === reference.surahNumber);
  if (!surah) return null;
  const ayahs = surah.ayahs.filter(
    (a) => a.number >= reference.fromAyah && a.number <= reference.toAyah
  );
  if (ayahs.length !== reference.toAyah - reference.fromAyah + 1) return null;

  const body = `﴿ ${ayahs.map((a) => a.text).join(' ۝ ')} ۝ ﴾`;
  const rangeLabel =
    reference.fromAyah === reference.toAyah
      ? `الآية ${toArabicDigits(reference.fromAyah)}`
      : `الآيات ${toArabicDigits(reference.fromAyah)} - ${toArabicDigits(reference.toAyah)}`;

  return {
    id: reference.id,
    category: 'ayah',
    header: reference.header,
    body,
    sourceLines: [`سورة ${surah.name} — ${rangeLabel}`],
    bodyFont: 'uthmani',
    selectorLabel: `${reference.header} — سورة ${surah.name} ${rangeLabel}`,
  };
}

export function buildHadithCardItems(): ShareCardItem[] {
  return CANONICAL_HADITHS.map((h) => ({
    id: `hadith-${h.id}`,
    category: 'hadith' as const,
    header: 'من جوامع الكلم النبوي الشريف',
    body: h.matn,
    sourceLines: [
      `الراوي: ${h.narrator}`,
      `${h.bookNameAr} — ${h.chapter}${
        typeof h.hadithNumber === 'number'
          ? ` — حديث رقم ${toArabicDigits(h.hadithNumber)}`
          : ''
      }`,
      `الدرجة: ${h.grading} — التخريج: ${h.takhrij}`,
    ],
    bodyFont: 'amiri' as const,
    selectorLabel: `${h.bookNameAr} — ${h.topic} — عن ${h.narrator}`,
  }));
}

const ZIKR_CATEGORY_LABELS: Record<string, string> = {
  morning: 'أذكار الصباح',
  evening: 'أذكار المساء',
  sleep: 'أذكار النوم',
  after_prayer: 'بعد الصلاة',
  wake: 'الاستيقاظ',
  general: 'أذكار مأثورة',
  home: 'المنزل',
  mosque_adhan: 'المسجد والأذان',
  purity_clothing: 'الخلاء والوضوء واللباس',
  food_social: 'الطعام والمجلس والمعروف',
  nature: 'الريح والمطر والرعد والهلال',
  illness_death: 'المرض والمصيبة والجنائز والقبور',
  farewell_travel: 'الوداع والسفر',
  family_occasions: 'الأسرة والمناسبات والاستخارة',
};

export function buildZikrCardItems(): ShareCardItem[] {
  return AZKAR_DATA.map((z) => {
    const categoryLabel = ZIKR_CATEGORY_LABELS[z.category] || z.category;
    const sourceLines: string[] = [];
    if (z.source) sourceLines.push(`المصدر: ${z.source}`);
    if (z.hisn) sourceLines.push(z.hisn);
    if (z.takhrij) sourceLines.push(`التخريج: ${z.takhrij}`);
    sourceLines.push(
      z.count > 1 ? `يُقال ${toArabicDigits(z.count)} مرات` : 'يُقال مرة واحدة'
    );
    const snippet = z.text.replace(/\s+/g, ' ').slice(0, 60);
    return {
      id: `zikr-${z.id}`,
      category: 'zikr' as const,
      header: z.title ? `${categoryLabel} — ${z.title}` : categoryLabel,
      body: z.text,
      sourceLines,
      note: z.note,
      bodyFont: 'amiri' as const,
      selectorLabel: `${categoryLabel}${z.title ? ` — ${z.title}` : ''} — ${snippet}…`,
    };
  });
}

export function buildDedicationCardItem(): ShareCardItem {
  return {
    id: 'dedication-approved',
    category: 'dedication',
    header: 'إهداء وصدقة جارية',
    body: APPROVED_DEDICATION_TEXT,
    sourceLines: ['وقف لوجه الله تعالى • تطبيق رَوْحٌ وَرَيْحَانٌ'],
    bodyFont: 'amiri',
    selectorLabel: 'بطاقة الإهداء بالصيغة المعتمدة',
  };
}

/** هوية التطبيق في تذييل بطاقة الصورة نفسها (الخطوة 23) */
export const APP_CARD_FOOTER_NAME = 'روح وريحان';
export const APP_CARD_FOOTER_TAGLINE = 'وقف لوجه الله تعالى • صدقة جارية';
export const APP_CARD_LOGO_SRC = '/brand/logo.png';

/**
 * رابط التذييل المرسوم على الصورة: رابط التطبيق، ولبطاقة الإهداء
 * رابط صفحة الإهداء. اسم التطبيق في التذييل فقط، فلا يُنسب
 * الإهداء لأي شخص.
 */
export function shareCardFooterLink(item: ShareCardItem, origin: string): string {
  if (!origin) return '';
  return item.category === 'dedication' ? `${origin}/dedication` : origin;
}

/** نص النسخ/المشاركة: المتن مع عزوه الكامل وتنبيهه إن وجد */
export function formatShareCardText(item: ShareCardItem, origin: string): string {
  const link = shareCardFooterLink(item, origin);
  const lines = [item.header, '', item.body, '', ...item.sourceLines];
  if (item.note) lines.push(item.note);
  lines.push('', `رَوْحٌ وَرَيْحَانٌ — ${link}`);
  return lines.join('\n');
}
