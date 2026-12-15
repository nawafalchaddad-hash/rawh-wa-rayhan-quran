export interface SurahMeta {
  number: number;
  name: string;
  fullName: string;
  englishName: string;
  englishTranslation: string;
  revelationType: 'مكية' | 'مدنية';
  revelationTypeEn?: string;
  numberOfAyahs: number;
  startPage: number;
  startJuz: number;
}

export interface PageMeta {
  page: number;
  juz: number;
  surahNumber: number;
  surahName: string;
  surahsDisplay: string;
  firstAyah: number;
  lastAyah: number;
  ayahsCount: number;
}

export interface JuzMeta {
  juzNumber: number;
  name: string;
  startPage: number;
  surahName: string;
  surahNumber: number;
  firstAyah: number;
}

export interface PageTafsirItem {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  ayahText: string;
  tafsir: string;
}

export interface Reciter {
  id: string;
  name: string;
  subname: string;
  category?: 'popular' | 'haramain' | 'pages' | 'mujawwad' | 'classic';
  moshafType?: string;
  riwayahName?: string;
  sourceName?: string;
  ayahAudioNote?: string;
  type: 'page' | 'surah';
  getPageAudioUrl: (pageNumber: number, surahNumber?: number) => string;
  getAyahAudioUrl?: (surahNumber: number, ayahNumber: number) => string;
}

export interface Bookmark {
  pageNumber: number;
  surahName: string;
  juzNumber: number;
  timestamp: number;
  title?: string;
  note?: string;
}

export interface PrayerTimeItem {
  id: string;
  nameAr: string;
  nameEn: string;
  timeStr: string; // HH:MM
  timestamp: number;
  isNext: boolean;
  isPast: boolean;
}

export interface DhikrItem {
  id: string;
  category:
    | 'morning' | 'evening' | 'sleep' | 'wake' | 'after_prayer' | 'general'
    | 'home' | 'mosque_adhan' | 'purity_clothing' | 'food_social'
    | 'nature' | 'illness_death' | 'farewell_travel' | 'family_occasions';
  /** مناسبة الذكر أو عنوانه المختصر، ظاهر قبل نصه */
  title?: string;
  text: string;
  count: number;
  fadl?: string;
  source?: string;
  /** موضع الذكر في حصن المسلم: الباب والرقم (الخطوة 14) */
  hisn?: string;
  /** التخريج الحديثي: الكتاب ورقم الحديث والدرجة عند الحاجة */
  takhrij?: string;
  /** تنبيه صريح: ضعف أو اختلاف في الحكم، أو اختصار نص، أو عدد بلا نص */
  note?: string;
}

export interface HadithItem {
  id: string;
  category: string;
  text: string;
  rawi: string;
  source: string;
  explanation?: string;
}

export interface SeerahChapter {
  id: string;
  title: string;
  period: string;
  summary: string;
  content: string[];
  /** مصدر كل فقرة، بموازاة content (الخطوة 16) */
  sources: string[];
  /** تنبيه صريح لما اختلف فيه أو لم يثبت، بموازاة content */
  notes: (string | null)[];
}

export interface AyahData {
  number: number;
  text: string;
  numberInSurah?: number;
  juz: number;
  page: number;
  hizbQuarter?: number;
}

export interface QuranSurah {
  number: number;
  name: string;
  englishName?: string;
  englishTranslation?: string;
  revelationType?: string;
  ayahs: AyahData[];
}
