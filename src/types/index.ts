export type Theme = 'dark' | 'light';
export interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan';
  juzStart: number;
  pageStart: number;
}

export interface RiwayahItem {
  id: string;
  name: string;
  readerName: string;
  isDefault?: boolean;
  description: string;
}

export interface QariSchool {
  id: string;
  name: string;
  title: string;
  period: string;
  riwayahs: RiwayahItem[];
}

export interface Reciter {
  id: string;
  name: string;
  style: 'مرتل' | 'مجود' | 'معلم';
  server: string;
  everyAyahFolder?: string;
  photo?: string;
  country: string;
  riwayahId?: string;
  riwayahName?: string;
  surahNumbers?: number[];
  sourceName?: string;
  // قارئ جُلب بمزامنة حية ولم تُراجع روايته بعد؛ تُعلن غير مؤكدة ولا تُنسب لحفص افتراضياً
  riwayahUnconfirmed?: boolean;
}

export type DhikrCategoryId =
  | 'morning'
  | 'evening'
  | 'sleep'
  | 'wake'
  | 'after-prayer'
  | 'in-prayer'
  | 'wudu'
  | 'mosque'
  | 'home'
  | 'food'
  | 'travel'
  | 'restroom'
  | 'distress'
  | 'istighfar'
  | 'ruqyah'
  | 'quranic'
  | 'various';

export type HadithGrade = 
  | 'قرآن كريم'
  | 'متفق عليه'
  | 'صحيح'
  | 'حسن صحيح'
  | 'حسن'
  | 'مختلف في تصحيحه'
  | 'صيغة دعاء وصلاة على النبي ﷺ';

export interface DhikrItem {
  id: string;
  category: DhikrCategoryId;
  subCategory?: 'أدعية من القرآن الكريم' | 'أدعية من السنة النبوية';
  topic?: string;          // موضوع الدعاء أو مناسبته المختصرة دون تكرار نص الذكر
  title?: string;
  text: string;
  count: number;
  source: string;          // المصدر المباشر أسفل الذكر
  sourceBook: string;      // اسم الكتاب التفصيلي
  hadithNumber?: string;   // رقم الحديث أو رقم الآية
  surahInfo?: string;      // اسم السورة ورقم الآية إن كان قرآناً
  narrator?: string;       // اسم الصحابي الراوي
  grade: HadithGrade;      // درجة الحديث
  takhrijDetails: string;  // تفاصيل التخريج والحكم الشرعي ومرجع حصن المسلم
  virtue?: string;         // الفضل الثابت بالحديث الصحيح
  timingType?: 'مقيّد بوقت' | 'مقيّد بمناسبة' | 'دعاء مطلق';
  audioUrl?: string;       // رابط ملف صوتي اختياري
  audioUrls?: string[];    // قائمة روابط التلاوة الكاملة للآيات أو السور المتعددة
  order?: number;          // ترتيب الذكر داخل القسم
  isActive?: boolean;      // تفعيل أو إخفاء الذكر في لوحة الإدارة
}

