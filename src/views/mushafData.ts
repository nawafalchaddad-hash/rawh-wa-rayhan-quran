// الخطوة 24 — المرحلة الأولى: بيانات المصحف وثوابته ومساعداته النقية،
// منقولة حرفياً من MushafView دون تغيير سلوك أو أسماء أو مفاتيح أو أحداث.
import { ColoredBookmarkRecord } from '../utils/mushafBookmarks';
import { toArabicDigits } from '../utils/arabicNumbers';

export const ALL_30_JUZS = Array.from({ length: 30 }, (_, i) => i + 1);
export const ALL_604_PAGES = Array.from({ length: 604 }, (_, i) => i + 1);

/** علامة مصحف ملونة/مخصصة من المصدر الموحد (utils/mushafBookmarks) */
export type BookmarkRecord = ColoredBookmarkRecord;

export interface FavoriteAyahRecord {
  key: string; // `${surahNumber}:${ayahNumberInSurah}`
  surahNumber: number;
  surahName: string;
  ayahNumberInSurah: number;
  page: number;
  text: string;
  dateStr: string;
}

export interface AyahNoteRecord {
  id: string;
  key: string; // `${surahNumber}:${ayahNumberInSurah}`
  surahNumber: number;
  surahName: string;
  ayahNumberInSurah: number;
  page: number;
  ayahText: string;
  noteText: string;
  updatedAt: string;
}

export interface PageAyah {
  number: number; // global ayah number 1-6236
  numberInSurah: number;
  text: string;
  juz: number;
  hizbQuarter: number;
  surah: {
    number: number;
    name: string;
    englishName: string;
  };
  /** Exact line-by-line Uthmani text map (lineNumber 1..15 -> Uthmani words on that line) */
  byLine?: Record<number, string>;
}

/**
 * Exact Per-Line, Per-Ayah Bounding Segment on the 15-Line Madinah Mushaf Page.
 * Ensures that:
 * - A 1-line Ayah highlights only its exact start-to-end span on that line.
 * - A 2-line or 3-line Ayah highlights each of its line segments without touching neighboring Ayahs.
 * - A short Ayah in the middle of a line highlights ONLY itself and never the rest of the line.
 */
export interface AyahLineSegment {
  key: string;
  verseKey: string; // `${surahNumber}:${ayahNumberInSurah}`
  surahNumber: number;
  ayahNumberInSurah: number;
  lineNumber: number; // 1..15
  topPct: number;
  heightPct: number;
  rightPct: number;
  widthPct: number;
  textUthmani: string;
  ayah: PageAyah;
}

/**
 * Canonical Mushaf Page Number Formatter (1 .. 604):
 * Guarantees sequential Western Arabic Numerals (1, 2, 3, 4, 5 ... 604) across all 604 pages,
 * converting any Eastern Arabic-Indic digits if ever present and preventing any ornate circle ligatures.
 */
export function toWesternPageNumber(page: number | string): string {
  const normalized = String(page)
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\d]/g, '');
  const parsed = parseInt(normalized, 10);
  const validPage = !isNaN(parsed) ? Math.max(1, Math.min(604, parsed)) : 1;
  return String(validPage);
}

/**
 * Canonical Hizb Number Formatter (1 .. 60):
 * Guarantees clean English Numerals (1, 2, 3, 4 ... 60) across all 604 pages.
 */
export function toEnglishHizbNumber(hizb: number | string): string {
  const normalized = String(hizb)
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\d]/g, '');
  const parsed = parseInt(normalized, 10);
  const validHizb = !isNaN(parsed) ? Math.max(1, Math.min(60, parsed)) : 1;
  return String(validHizb);
}

// Arabic Juz verbal names (الجزء الأول ... الجزء الثلاثون) matching the Madinah Mushaf header
export const ARABIC_JUZ_NAMES: string[] = [
  'الجزء الأول',
  'الجزء الثاني',
  'الجزء الثالث',
  'الجزء الرابع',
  'الجزء الخامس',
  'الجزء السادس',
  'الجزء السابع',
  'الجزء الثامن',
  'الجزء التاسع',
  'الجزء العاشر',
  'الجزء الحادي عشر',
  'الجزء الثاني عشر',
  'الجزء الثالث عشر',
  'الجزء الرابع عشر',
  'الجزء الخامس عشر',
  'الجزء السادس عشر',
  'الجزء السابع عشر',
  'الجزء الثامن عشر',
  'الجزء التاسع عشر',
  'الجزء العشرون',
  'الجزء الحادي والعشرون',
  'الجزء الثاني والعشرون',
  'الجزء الثالث والعشرون',
  'الجزء الرابع والعشرون',
  'الجزء الخامس والعشرون',
  'الجزء السادس والعشرون',
  'الجزء السابع والعشرون',
  'الجزء الثامن والعشرون',
  'الجزء التاسع والعشرون',
  'الجزء الثلاثون'
];

// تطبيع بحث فهرس السور فقط (الخطوة 23): يزيل التشكيل ويوحد
// الهمزات والألف والياء والتاء المربوطة لمطابقة اسم السورة، ولا
// يستعمل في نسخ أي نص قرآني أو تفسيري، فالنسخ يبقى حرفياً كاملاً
export function normalizeSurahSearchText(text: string): string {
  if (!text) return '';
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

// الكلمة الافتتاحية التقليدية لكل جزء، منقولة من نافذة الفهرس القديمة
// (الخطوة 23)؛ أما سورة البدء وآيتها وصفحتها فمن MUSHAF_60_HIZBS
// المشتقة من بيانات أرباع الأحزاب الـ240 الموثقة المقابلة للمصدّق
// (src/data/hizb-quarters.ts)، لا من بيانات الأجزاء القديمة
// الخاطئة في أربعة مواضع ولا من قائمة أحزاب مكتوبة يدوياً
export const JUZ_OPENING_WORDS: string[] = [
  'الم',
  'سيقول',
  'تلك الرسل',
  'لن تنالوا',
  'والمحصنات',
  'لا يحب الله',
  'وإذا سمعوا',
  'ولو أننا',
  'قال الملأ',
  'واعلموا',
  'يعتذرون',
  'وما من دابة',
  'وما أبرئ',
  'ربما',
  'سبحان',
  'قال ألم',
  'اقترب',
  'قد أفلح',
  'وقال الذين',
  'أمن خلق',
  'اتل ما أوحي',
  'ومن يقنت',
  'وما أنزلنا',
  'فمن أظلم',
  'إليه يرد',
  'حم',
  'قال فما خطبكم',
  'قد سمع',
  'تبارك',
  'عم يتساءلون'
];

// بدايات الأحزاب الستين MUSHAF_60_HIZBS مستوردة مشتقة من
// بيانات أرباع الأحزاب الموثقة (src/utils/hizbQuarters.ts)؛
// كانت قائمة مكتوبة يدوياً هنا أخطأت بداية الحزب 52 فجعلتها
// الفتح 18 صفحة 513، وهي الربع الثاني، وبدايتها الصحيحة
// الفتح 1 صفحة 511 (الخطوة 23)

export function getArabicDate(): string {
  try {
    const today = new Date();
    const y = today.getFullYear();
    const m = today.getMonth() + 1;
    const d = today.getDate();
    return `${toArabicDigits(y)}/${toArabicDigits(m)}/${toArabicDigits(d)}`;
  } catch {
    return '٢٠٢٦/٩/٦';
  }
}

// ============================================================================
// PREBUNDLED INSTANT MUSHAF PAGES WITH EXACT KING FAHD COMPLEX LINE COORDINATES
// (Pages 1, 24, 504, 604 load in 0ms with 100% exact word & line coordinates)
// ============================================================================
export const PREBUNDLED_MUSHAF_PAGES: Record<number, PageAyah[]> = {
  1: [
    {
      number: 1,
      numberInSurah: 1,
      text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' },
      byLine: { 2: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ ١' }
    },
    {
      number: 2,
      numberInSurah: 2,
      text: 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' },
      byLine: { 3: 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ ٢' }
    },
    {
      number: 3,
      numberInSurah: 3,
      text: 'ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' },
      byLine: { 4: 'ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ ٣' }
    },
    {
      number: 4,
      numberInSurah: 4,
      text: 'مَـٰلِكِ يَوْمِ ٱلدِّينِ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' },
      byLine: { 4: 'مَـٰلِكِ يَوْمِ ٱلدِّينِ ٤' }
    },
    {
      number: 5,
      numberInSurah: 5,
      text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' },
      byLine: { 5: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ٥' }
    },
    {
      number: 6,
      numberInSurah: 6,
      text: 'ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' },
      byLine: { 5: 'ٱهْدِنَا', 6: 'ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ ٦' }
    },
    {
      number: 7,
      numberInSurah: 7,
      text: 'صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ',
      juz: 1,
      hizbQuarter: 1,
      surah: { number: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' },
      byLine: {
        6: 'صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ',
        7: 'عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ',
        8: 'وَلَا ٱلضَّآلِّينَ ٧'
      }
    }
  ],
  24: [
    {
      number: 161,
      numberInSurah: 154,
      text: 'وَلَا تَقُولُوا۟ لِمَن يُقْتَلُ فِى سَبِيلِ ٱللَّهِ أَمْوَٰتٌۢ ۚ بَلْ أَحْيَآءٌۭ وَلَـٰكِن لَّا تَشْعُرُونَ',
      juz: 2,
      hizbQuarter: 10,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        1: 'وَلَا تَقُولُوا۟ لِمَن يُقْتَلُ فِى سَبِيلِ ٱللَّهِ أَمْوَٰتٌۢ ۚ بَلْ أَحْيَآءٌۭ وَلَـٰكِن',
        2: 'لَّا تَشْعُرُونَ ١٥٤'
      }
    },
    {
      number: 162,
      numberInSurah: 155,
      text: 'وَلَنَبْلُوَنَّكُم بِشَىْءٍۢ مِّنَ ٱلْخَوْفِ وَٱلْجُوعِ وَنَقْصٍۢ مِّنَ ٱلْأَمْوَٰلِ وَٱلْأَنفُسِ وَٱلثَّمَرَٰتِ ۗ وَبَشِّرِ ٱلصَّـٰبِرِينَ',
      juz: 2,
      hizbQuarter: 10,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        2: 'وَلَنَبْلُوَنَّكُم بِشَىْءٍۢ مِّنَ ٱلْخَوْفِ وَٱلْجُوعِ',
        3: 'وَنَقْصٍۢ مِّنَ ٱلْأَمْوَٰلِ وَٱلْأَنفُسِ وَٱلثَّمَرَٰتِ ۗ وَبَشِّرِ ٱلصَّـٰبِرِينَ ١٥٥'
      }
    },
    {
      number: 163,
      numberInSurah: 156,
      text: 'ٱلَّذِينَ إِذَآ أَصَـٰبَتْهُم مُّصِيبَةٌۭ قَالُوٓا۟ إِنَّا لِلَّهِ وَإِنَّآ إِلَيْهِ رَٰجِعُونَ',
      juz: 2,
      hizbQuarter: 10,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        4: 'ٱلَّذِينَ إِذَآ أَصَـٰبَتْهُم مُّصِيبَةٌۭ قَالُوٓا۟ إِنَّا لِلَّهِ وَإِنَّآ إِلَيْهِ رَٰجِعُونَ ١٥٦'
      }
    },
    {
      number: 164,
      numberInSurah: 157,
      text: 'أُو۟لَـٰٓئِكَ عَلَيْهِمْ صَلَوَٰتٌۭ مِّن رَّبِّهِمْ وَرَحْمَةٌۭ ۖ وَأُو۟لَـٰٓئِكَ هُمُ ٱلْمُهْتَدُونَ',
      juz: 2,
      hizbQuarter: 10,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        5: 'أُو۟لَـٰٓئِكَ عَلَيْهِمْ صَلَوَٰتٌۭ مِّن رَّبِّهِمْ وَرَحْمَةٌۭ ۖ وَأُو۟لَـٰٓئِكَ',
        6: 'هُمُ ٱلْمُهْتَدُونَ ١٥٧'
      }
    },
    {
      number: 165,
      numberInSurah: 158,
      text: '۞ إِنَّ ٱلصَّفَا وَٱلْمَرْوَةَ مِن شَعَآئِرِ ٱللَّهِ ۖ فَمَنْ حَجَّ ٱلْبَيْتَ أَوِ ٱعْتَمَرَ فَلَا جُنَاحَ عَلَيْهِ أَن يَطَّوَّفَ بِهِمَا ۚ وَمَن تَطَوَّعَ خَيْرًۭا فَإِنَّ ٱللَّهَ شَاكِرٌ عَلِيمٌ',
      juz: 2,
      hizbQuarter: 11,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        6: '۞ إِنَّ ٱلصَّفَا وَٱلْمَرْوَةَ مِن شَعَآئِرِ ٱللَّهِ ۖ',
        7: 'فَمَنْ حَجَّ ٱلْبَيْتَ أَوِ ٱعْتَمَرَ فَلَا جُنَاحَ عَلَيْهِ أَن يَطَّوَّفَ',
        8: 'بِهِمَا ۚ وَمَن تَطَوَّعَ خَيْرًۭا فَإِنَّ ٱللَّهَ شَاكِرٌ عَلِيمٌ ١٥٨'
      }
    },
    {
      number: 166,
      numberInSurah: 159,
      text: 'إِنَّ ٱلَّذِينَ يَكْتُمُونَ مَآ أَنزَلْنَا مِنَ ٱلْبَيِّنَـٰتِ وَٱلْهُدَىٰ مِنۢ بَعْدِ مَا بَيَّنَّـٰهُ لِلنَّاسِ فِى ٱلْكِتَـٰبِ ۙ أُو۟لَـٰٓئِكَ يَلْعَنُهُمُ ٱللَّهُ وَيَلْعَنُهُمُ ٱللَّـٰعِنُونَ',
      juz: 2,
      hizbQuarter: 11,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        8: 'إِنَّ ٱلَّذِينَ',
        9: 'يَكْتُمُونَ مَآ أَنزَلْنَا مِنَ ٱلْبَيِّنَـٰتِ وَٱلْهُدَىٰ مِنۢ بَعْدِ مَا بَيَّنَّـٰهُ',
        10: 'لِلنَّاسِ فِى ٱلْكِتَـٰبِ ۙ أُو۟لَـٰٓئِكَ يَلْعَنُهُمُ ٱللَّهُ وَيَلْعَنُهُمُ ٱللَّـٰعِنُونَ ١٥٩'
      }
    },
    {
      number: 167,
      numberInSurah: 160,
      text: 'إِلَّا ٱلَّذِينَ تَابُوا۟ وَأَصْلَحُوا۟ وَبَيَّنُوا۟ فَأُو۟لَـٰٓئِكَ أَتُوبُ عَلَيْهِمْ ۚ وَأَنَا ٱلتَّوَّابُ ٱلرَّحِيمُ',
      juz: 2,
      hizbQuarter: 11,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        11: 'إِلَّا ٱلَّذِينَ تَابُوا۟ وَأَصْلَحُوا۟ وَبَيَّنُوا۟ فَأُو۟لَـٰٓئِكَ أَتُوبُ',
        12: 'عَلَيْهِمْ ۚ وَأَنَا ٱلتَّوَّابُ ٱلرَّحِيمُ ١٦٠'
      }
    },
    {
      number: 168,
      numberInSurah: 161,
      text: 'إِنَّ ٱلَّذِينَ كَفَرُوا۟ وَمَاتُوا۟ وَهُمْ كُفَّارٌ أُو۟لَـٰٓئِكَ عَلَيْهِمْ لَعْنَةُ ٱللَّهِ وَٱلْمَلَـٰٓئِكَةِ وَٱلنَّاسِ أَجْمَعِينَ',
      juz: 2,
      hizbQuarter: 11,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        12: 'إِنَّ ٱلَّذِينَ كَفَرُوا۟ وَمَاتُوا۟ وَهُمْ',
        13: 'كُفَّارٌ أُو۟لَـٰٓئِكَ عَلَيْهِمْ لَعْنَةُ ٱللَّهِ وَٱلْمَلَـٰٓئِكَةِ وَٱلنَّاسِ أَجْمَعِينَ ١٦١'
      }
    },
    {
      number: 169,
      numberInSurah: 162,
      text: 'خَـٰلِدِينَ فِيهَا ۖ لَا يُخَفَّفُ عَنْهُمُ ٱلْعَذَابُ وَلَا هُمْ يُنظَرُونَ',
      juz: 2,
      hizbQuarter: 11,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        14: 'خَـٰلِدِينَ فِيهَا ۖ لَا يُخَفَّفُ عَنْهُمُ ٱلْعَذَابُ وَلَا هُمْ يُنظَرُونَ ١٦٢'
      }
    },
    {
      number: 170,
      numberInSurah: 163,
      text: 'وَإِلَـٰهُكُمْ إِلَـٰهٌۭ وَٰحِدٌۭ ۖ لَّآ إِلَـٰهَ إِلَّا هُوَ ٱلرَّحْمَـٰنُ ٱلرَّحِيمُ',
      juz: 2,
      hizbQuarter: 11,
      surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
      byLine: {
        15: 'وَإِلَـٰهُكُمْ إِلَـٰهٌۭ وَٰحِدٌۭ ۖ لَّآ إِلَـٰهَ إِلَّا هُوَ ٱلرَّحْمَـٰنُ ٱلرَّحِيمُ ١٦٣'
      }
    }
  ],
  504: [
    {
      number: 4525,
      numberInSurah: 15,
      text: 'وَوَصَّيْنَا ٱلْإِنسَـٰنَ بِوَٰلِدَيْهِ إِحْسَـٰنًا ۖ حَمَلَتْهُ أُمُّهُۥ كُرْهًۭا وَوَضَعَتْهُ كُرْهًۭا ۖ وَحَمْلُهُۥ وَفِصَـٰلُهُۥ ثَلَـٰثُونَ شَهْرًا ۚ حَتَّىٰٓ إِذَا بَلَغَ أَشُدَّهُۥ وَبَلَغَ أَرْبَعِينَ سَنَةًۭ قَالَ رَبِّ أَوْزِعْنِىٓ أَنْ أَشْكُرَ نِعْمَتَكَ ٱلَّتِىٓ أَنْعَمْتَ عَلَىَّ وَعَلَىٰ وَٰلِدَىَّ وَأَنْ أَعْمَلَ صَـٰلِحًۭا تَرْضَىٰهُ وَأَصْلِحْ لِى فِى ذُرِّيَّتِىٓ ۖ إِنِّى تُبْتُ إِلَيْكَ وَإِنِّى مِنَ ٱلْمُسْلِمِينَ',
      juz: 26,
      hizbQuarter: 201,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        1: 'وَوَصَّيْنَا ٱلْإِنسَـٰنَ بِوَٰلِدَيْهِ إِحْسَـٰنًا ۖ حَمَلَتْهُ أُمُّهُۥ كُرْهًۭا وَوَضَعَتْهُ',
        2: 'كُرْهًۭا ۖ وَحَمْلُهُۥ وَفِصَـٰلُهُۥ ثَلَـٰثُونَ شَهْرًا ۚ حَتَّىٰٓ إِذَا بَلَغَ أَشُدَّهُۥ وَبَلَغَ',
        3: 'أَرْبَعِينَ سَنَةًۭ قَالَ رَبِّ أَوْزِعْنِىٓ أَنْ أَشْكُرَ نِعْمَتَكَ ٱلَّتِىٓ أَنْعَمْتَ',
        4: 'عَلَىَّ وَعَلَىٰ وَٰلِدَىَّ وَأَنْ أَعْمَلَ صَـٰلِحًۭا تَرْضَىٰهُ وَأَصْلِحْ لِى فِى',
        5: 'ذُرِّيَّتِىٓ ۖ إِنِّى تُبْتُ إِلَيْكَ وَإِنِّى مِنَ ٱلْمُسْلِمِينَ ١٥'
      }
    },
    {
      number: 4526,
      numberInSurah: 16,
      text: 'أُو۟لَـٰٓئِكَ ٱلَّذِينَ نَتَقَبَّلُ عَنْهُمْ أَحْسَنَ مَا عَمِلُوا۟ وَنَتَجَاوَزُ عَن سَيِّـَٔاتِهِمْ فِىٓ أَصْحَـٰبِ ٱلْجَنَّةِ ۖ وَعْدَ ٱلصِّدْقِ ٱلَّذِى كَانُوا۟ يُوعَدُونَ',
      juz: 26,
      hizbQuarter: 201,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        5: 'أُو۟لَـٰٓئِكَ ٱلَّذِينَ',
        6: 'نَتَقَبَّلُ عَنْهُمْ أَحْسَنَ مَا عَمِلُوا۟ وَنَتَجَاوَزُ عَن سَيِّـَٔاتِهِمْ فِىٓ أَصْحَـٰبِ',
        7: 'ٱلْجَنَّةِ ۖ وَعْدَ ٱلصِّدْقِ ٱلَّذِى كَانُوا۟ يُوعَدُونَ ١٦'
      }
    },
    {
      number: 4527,
      numberInSurah: 17,
      text: 'وَٱلَّذِى قَالَ لِوَٰلِدَيْهِ أُفٍّۢ لَّكُمَآ أَتَعِدَانِنِىٓ أَنْ أُخْرَجَ وَقَدْ خَلَتِ ٱلْقُرُونُ مِن قَبْلِى وَهُمَا يَسْتَغِيثَانِ ٱللَّهَ وَيْلَكَ ءَامِنْ إِنَّ وَعْدَ ٱللَّهِ حَقٌّۭ فَيَقُولُ مَا هَـٰذَآ إِلَّآ أَسَـٰطِيرُ ٱلْأَوَّلِينَ',
      juz: 26,
      hizbQuarter: 201,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        7: 'وَٱلَّذِى قَالَ',
        8: 'لِوَٰلِدَيْهِ أُفٍّۢ لَّكُمَآ أَتَعِدَانِنِىٓ أَنْ أُخْرَجَ وَقَدْ خَلَتِ ٱلْقُرُونُ مِن',
        9: 'قَبْلِى وَهُمَا يَسْتَغِيثَانِ ٱللَّهَ وَيْلَكَ ءَامِنْ إِنَّ وَعْدَ ٱللَّهِ حَقٌّۭ فَيَقُولُ',
        10: 'مَا هَـٰذَآ إِلَّآ أَسَـٰطِيرُ ٱلْأَوَّلِينَ ١٧'
      }
    },
    {
      number: 4528,
      numberInSurah: 18,
      text: 'أُو۟لَـٰٓئِكَ ٱلَّذِينَ حَقَّ عَلَيْهِمُ ٱلْقَوْلُ فِىٓ أُمَمٍۢ قَدْ خَلَتْ مِن قَبْلِهِم مِّنَ ٱلْجِنِّ وَٱلْإِنسِ ۖ إِنَّهُمْ كَانُوا۟ خَـٰسِرِينَ',
      juz: 26,
      hizbQuarter: 201,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        10: 'أُو۟لَـٰٓئِكَ ٱلَّذِينَ حَقَّ عَلَيْهِمُ',
        11: 'ٱلْقَوْلُ فِىٓ أُمَمٍۢ قَدْ خَلَتْ مِن قَبْلِهِم مِّنَ ٱلْجِنِّ وَٱلْإِنسِ ۖ إِنَّهُمْ كَانُوا۟',
        12: 'خَـٰسِرِينَ ١٨'
      }
    },
    {
      number: 4529,
      numberInSurah: 19,
      text: 'وَلِكُلٍّۢ دَرَجَـٰتٌۭ مِّمَّا عَمِلُوا۟ ۖ وَلِيُوَفِّيَهُمْ أَعْمَـٰلَهُمْ وَهُمْ لَا يُظْلَمُونَ',
      juz: 26,
      hizbQuarter: 201,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        12: 'وَلِكُلٍّۢ دَرَجَـٰتٌۭ مِّمَّا عَمِلُوا۟ ۖ وَلِيُوَفِّيَهُمْ أَعْمَـٰلَهُمْ وَهُمْ',
        13: 'لَا يُظْلَمُونَ ١٩'
      }
    },
    {
      number: 4530,
      numberInSurah: 20,
      text: 'وَيَوْمَ يُعْرَضُ ٱلَّذِينَ كَفَرُوا۟ عَلَى ٱلنَّارِ أَذْهَبْتُمْ طَيِّبَـٰتِكُمْ فِى حَيَاتِكُمُ ٱلدُّنْيَا وَٱسْتَمْتَعْتُم بِهَا فَٱلْيَوْمَ تُجْزَوْنَ عَذَابَ ٱلْهُونِ بِمَا كُنتُمْ تَسْتَكْبِرُونَ فِى ٱلْأَرْضِ بِغَيْرِ ٱلْحَقِّ وَبِمَا كُنتُمْ تَفْسُقُونَ',
      juz: 26,
      hizbQuarter: 201,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        13: 'وَيَوْمَ يُعْرَضُ ٱلَّذِينَ كَفَرُوا۟ عَلَى ٱلنَّارِ أَذْهَبْتُمْ طَيِّبَـٰتِكُمْ',
        14: 'فِى حَيَاتِكُمُ ٱلدُّنْيَا وَٱسْتَمْتَعْتُم بِهَا فَٱلْيَوْمَ تُجْزَوْنَ عَذَابَ ٱلْهُونِ',
        15: 'بِمَا كُنتُمْ تَسْتَكْبِرُونَ فِى ٱلْأَرْضِ بِغَيْرِ ٱلْحَقِّ وَبِمَا كُنتُمْ تَفْسُقُونَ ٢٠'
      }
    }
  ],
  505: [
    {
      number: 4531,
      numberInSurah: 21,
      text: '۞ وَٱذْكُرْ أَخَا عَادٍ إِذْ أَنذَرَ قَوْمَهُۥ بِٱلْأَحْقَافِ وَقَدْ خَلَتِ ٱلنُّذُرُ مِنۢ بَيْنِ يَدَيْهِ وَمِنْ خَلْفِهِۦٓ أَلَّا تَعْبُدُوٓا۟ إِلَّا ٱللَّهَ إِنِّىٓ أَخَافُ عَلَيْكُمْ عَذَابَ يَوْمٍ عَظِيمٍۢ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        1: '۞ وَٱذْكُرْ أَخَا عَادٍ إِذْ أَنذَرَ قَوْمَهُۥ بِٱلْأَحْقَافِ وَقَدْ خَلَتِ ٱلنُّذُرُ',
        2: 'مِنۢ بَيْنِ يَدَيْهِ وَمِنْ خَلْفِهِۦٓ أَلَّا تَعْبُدُوٓا۟ إِلَّا ٱللَّهَ إِنِّىٓ أَخَافُ عَلَيْكُمْ',
        3: 'عَذَابَ يَوْمٍ عَظِيمٍۢ ٢١'
      }
    },
    {
      number: 4532,
      numberInSurah: 22,
      text: 'قَالُوٓا۟ أَجِئْتَنَا لِتَأْفِكَنَا عَنْ ءَالِهَتِنَا فَأْتِنَا بِمَا تَعِدُنَآ إِن كُنتَ مِنَ ٱلصَّـٰدِقِينَ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        3: 'قَالُوٓا۟ أَجِئْتَنَا لِتَأْفِكَنَا عَنْ ءَالِهَتِنَا فَأْتِنَا',
        4: 'بِمَا تَعِدُنَآ إِن كُنتَ مِنَ ٱلصَّـٰدِقِينَ ٢٢'
      }
    },
    {
      number: 4533,
      numberInSurah: 23,
      text: 'قَالَ إِنَّمَا ٱلْعِلْمُ عِندَ ٱللَّهِ وَأُبَلِّغُكُم مَّآ أُرْسِلْتُ بِهِۦ وَلَـٰكِنِّىٓ أَرَىٰكُمْ قَوْمًۭا تَجْهَلُونَ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        4: 'قَالَ إِنَّمَا ٱلْعِلْمُ عِندَ ٱللَّهِ',
        5: 'وَأُبَلِّغُكُم مَّآ أُرْسِلْتُ بِهِۦ وَلَـٰكِنِّىٓ أَرَىٰكُمْ قَوْمًۭا تَجْهَلُونَ ٢٣'
      }
    },
    {
      number: 4534,
      numberInSurah: 24,
      text: 'فَلَمَّا رَأَوْهُ عَارِضًۭا مُّسْتَقْبِلَ أَوْدِيَتِهِمْ قَالُوا۟ هَـٰذَا عَارِضٌۭ مُّمْطِرُنَا ۚ بَلْ هُوَ مَا ٱسْتَعْجَلْتُم بِهِۦ ۖ رِيحٌۭ فِيهَا عَذَابٌ أَلِيمٌۭ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        5: 'فَلَمَّا',
        6: 'رَأَوْهُ عَارِضًۭا مُّسْتَقْبِلَ أَوْدِيَتِهِمْ قَالُوا۟ هَـٰذَا عَارِضٌۭ مُّمْطِرُنَا ۚ',
        7: 'بَلْ هُوَ مَا ٱسْتَعْجَلْتُم بِهِۦ ۖ رِيحٌۭ فِيهَا عَذَابٌ أَلِيمٌۭ ٢٤'
      }
    },
    {
      number: 4535,
      numberInSurah: 25,
      text: 'تُدَمِّرُ كُلَّ شَىْءٍۭ بِأَمْرِ رَبِّهَا فَأَصْبَحُوا۟ لَا يُرَىٰٓ إِلَّا مَسَـٰكِنُهُمْ ۚ كَذَٰلِكَ نَجْزِى ٱلْقَوْمَ ٱلْمُجْرِمِينَ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        7: 'تُدَمِّرُ كُلَّ',
        8: 'شَىْءٍۭ بِأَمْرِ رَبِّهَا فَأَصْبَحُوا۟ لَا يُرَىٰٓ إِلَّا مَسَـٰكِنُهُمْ ۚ كَذَٰلِكَ نَجْزِى',
        9: 'ٱلْقَوْمَ ٱلْمُجْرِمِينَ ٢٥'
      }
    },
    {
      number: 4536,
      numberInSurah: 26,
      text: 'وَلَقَدْ مَكَّنَّـٰهُمْ فِيمَآ إِن مَّكَّنَّـٰكُمْ فِيهِ وَجَعَلْنَا لَهُمْ سَمْعًۭا وَأَبْصَـٰرًۭا وَأَفْـِٔدَةًۭ فَمَآ أَغْنَىٰ عَنْهُمْ سَمْعُهُمْ وَلَآ أَبْصَـٰرُهُمْ وَلَآ أَفْـِٔدَتُهُم مِّن شَىْءٍ إِذْ كَانُوا۟ يَجْحَدُونَ بِـَٔايَـٰتِ ٱللَّهِ وَحَاقَ بِهِم مَّا كَانُوا۟ بِهِۦ يَسْتَهْزِءُونَ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        9: 'وَلَقَدْ مَكَّنَّـٰهُمْ فِيمَآ إِن مَّكَّنَّـٰكُمْ فِيهِ',
        10: 'وَجَعَلْنَا لَهُمْ سَمْعًۭا وَأَبْصَـٰرًۭا وَأَفْـِٔدَةًۭ فَمَآ أَغْنَىٰ عَنْهُمْ سَمْعُهُمْ',
        11: 'وَلَآ أَبْصَـٰرُهُمْ وَلَآ أَفْـِٔدَتُهُم مِّن شَىْءٍ إِذْ كَانُوا۟ يَجْحَدُونَ بِـَٔايَـٰتِ',
        12: 'ٱللَّهِ وَحَاقَ بِهِم مَّا كَانُوا۟ بِهِۦ يَسْتَهْزِءُونَ ٢٦'
      }
    },
    {
      number: 4537,
      numberInSurah: 27,
      text: 'وَلَقَدْ أَهْلَكْنَا مَا حَوْلَكُم مِّنَ ٱلْقُرَىٰ وَصَرَّفْنَا ٱلْءَايَـٰتِ لَعَلَّهُمْ يَرْجِعُونَ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        12: 'وَلَقَدْ أَهْلَكْنَا',
        13: 'مَا حَوْلَكُم مِّنَ ٱلْقُرَىٰ وَصَرَّفْنَا ٱلْءَايَـٰتِ لَعَلَّهُمْ يَرْجِعُونَ ٢٧'
      }
    },
    {
      number: 4538,
      numberInSurah: 28,
      text: 'فَلَوْلَا نَصَرَهُمُ ٱلَّذِينَ ٱتَّخَذُوا۟ مِن دُونِ ٱللَّهِ قُرْبَانًا ءَالِهَةًۢ ۖ بَلْ ضَلُّوا۟ عَنْهُمْ ۚ وَذَٰلِكَ إِفْكُهُمْ وَمَا كَانُوا۟ يَفْتَرُونَ',
      juz: 26,
      hizbQuarter: 202,
      surah: { number: 46, name: 'الأحقاف', englishName: 'Al-Ahqaf' },
      byLine: {
        14: 'فَلَوْلَا نَصَرَهُمُ ٱلَّذِينَ ٱتَّخَذُوا۟ مِن دُونِ ٱللَّهِ قُرْبَانًا ءَالِهَةًۢ ۖ',
        15: 'بَلْ ضَلُّوا۟ عَنْهُمْ ۚ وَذَٰلكَ إِفْكُهُمْ وَمَا كَانُوا۟ يَفْتَرُونَ ٢٨'
      }
    }
  ],
  604: [
    {
      number: 6222,
      numberInSurah: 1,
      text: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 112, name: 'الإخلاص', englishName: 'Al-Ikhlas' },
      byLine: { 3: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ ١' }
    },
    {
      number: 6223,
      numberInSurah: 2,
      text: 'ٱللَّهُ ٱلصَّمَدُ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 112, name: 'الإخلاص', englishName: 'Al-Ikhlas' },
      byLine: { 3: 'ٱللَّهُ ٱلصَّمَدُ ٢' }
    },
    {
      number: 6224,
      numberInSurah: 3,
      text: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 112, name: 'الإخلاص', englishName: 'Al-Ikhlas' },
      byLine: { 3: 'لَمْ يَلِدْ', 4: 'وَلَمْ يُولَدْ ٣' }
    },
    {
      number: 6225,
      numberInSurah: 4,
      text: 'وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 112, name: 'الإخلاص', englishName: 'Al-Ikhlas' },
      byLine: { 4: 'وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ ٤' }
    },
    {
      number: 6226,
      numberInSurah: 1,
      text: 'قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 113, name: 'الفلق', englishName: 'Al-Falaq' },
      byLine: { 7: 'قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ ١' }
    },
    {
      number: 6227,
      numberInSurah: 2,
      text: 'مِن شَرِّ مَا خَلَقَ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 113, name: 'الفلق', englishName: 'Al-Falaq' },
      byLine: { 7: 'مِن شَرِّ مَا خَلَقَ ٢' }
    },
    {
      number: 6228,
      numberInSurah: 3,
      text: 'وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 113, name: 'الفلق', englishName: 'Al-Falaq' },
      byLine: { 7: 'وَمِن', 8: 'شَرِّ غَاسِقٍ إِذَا وَقَبَ ٣' }
    },
    {
      number: 6229,
      numberInSurah: 4,
      text: 'وَمِن شَرِّ ٱلنَّفَّـٰثَـٰتِ فِى ٱلْعُقَدِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 113, name: 'الفلق', englishName: 'Al-Falaq' },
      byLine: { 8: 'وَمِن شَرِّ ٱلنَّفَّـٰثَـٰتِ فِى', 9: 'ٱلْعُقَدِ ٤' }
    },
    {
      number: 6230,
      numberInSurah: 5,
      text: 'وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 113, name: 'الفلق', englishName: 'Al-Falaq' },
      byLine: { 9: 'وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ ٥' }
    },
    {
      number: 6231,
      numberInSurah: 1,
      text: 'قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 114, name: 'الناس', englishName: 'An-Nas' },
      byLine: { 12: 'قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ ١' }
    },
    {
      number: 6232,
      numberInSurah: 2,
      text: 'مَلِكِ ٱلنَّاسِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 114, name: 'الناس', englishName: 'An-Nas' },
      byLine: { 12: 'مَلِكِ ٱلنَّاسِ ٢' }
    },
    {
      number: 6233,
      numberInSurah: 3,
      text: 'إِلَـٰهِ ٱلنَّاسِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 114, name: 'الناس', englishName: 'An-Nas' },
      byLine: { 12: 'إِلَـٰهِ', 13: 'ٱلنَّاسِ ٣' }
    },
    {
      number: 6234,
      numberInSurah: 4,
      text: 'مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 114, name: 'الناس', englishName: 'An-Nas' },
      byLine: { 13: 'مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ ٤' }
    },
    {
      number: 6235,
      numberInSurah: 5,
      text: 'ٱلَّذِى يُوَسْوِسُ فِى صُدُورِ ٱلنَّاسِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 114, name: 'الناس', englishName: 'An-Nas' },
      byLine: { 13: 'ٱلَّذِى', 14: 'يُوَسْوِسُ فِى صُدُورِ ٱلنَّاسِ ٥' }
    },
    {
      number: 6236,
      numberInSurah: 6,
      text: 'مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ',
      juz: 30,
      hizbQuarter: 240,
      surah: { number: 114, name: 'الناس', englishName: 'An-Nas' },
      byLine: { 15: 'مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ ٦' }
    }
  ]
};

