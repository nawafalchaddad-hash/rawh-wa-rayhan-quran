import { PrayerTimeItem } from '../types/quran';

export interface LocationCity {
  id: string;
  name: string;
  country: string;
  region: string;
  lat: number;
  lng: number;
  /** المنطقة الزمنية IANA للمدينة؛ المواقيت بتوقيت المدينة لا جهاز المستخدم (إصلاح بقايا 18) */
  timeZone?: string;
}

export type CalculationMethodId =
  | 'umm_al_qura'
  | 'jordan_awqaf'
  | 'mwl'
  | 'egyptian'
  | 'karachi'
  | 'isna'
  | 'gulf'
  | 'kuwait'
  | 'qatar'
  | 'dubai'
  | 'diyanet'
  | 'france_uoif'
  | 'russia'
  | 'singapore'
  | 'jakim'
  | 'kemenag'
  | 'tunisia'
  | 'algeria'
  | 'morocco'
  | 'portugal'
  | 'tehran'
  | 'jafari';
export type AsrMethodId = 'standard' | 'hanafi';

/**
 * تعديلات دقائق ثابتة تضاف إلى الوقت الفلكي لكل صلاة (اختيارية).
 * لا تستخدمها إلا طريقة موثقة تعتمدها جهة رسمية في جدولها المنشور،
 * ويُذكر سبب كل تعديل في تعليق الطريقة وفي docs/SOURCES.md (الخطوة 18).
 */
export type PrayerMinuteAdjustments = Partial<
  Record<'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha', number>
>;

export interface CalculationMethodMeta {
  id: CalculationMethodId;
  nameAr: string;
  subnameAr: string;
  fajrAngle: number;
  ishaAngle?: number;
  ishaIntervalMinutes?: number;
  /** زاوية المغرب تحت الأفق (طهران ٤.٥°، الجعفري ٤°)؛ غيابها = الغروب */
  maghribAngle?: number;
  /** دقائق المغرب بعد الغروب (البرتغال ٣) */
  maghribIntervalMinutes?: number;
  adjustmentsMinutes?: PrayerMinuteAdjustments;
}

export const CALCULATION_METHODS: CalculationMethodMeta[] = [
  {
    id: 'umm_al_qura',
    nameAr: 'تقويم أم القرى (مكة المكرمة)',
    subnameAr: 'الفجر ١٨.٥° • العشاء بعد المغرب بـ ٩٠ دقيقة',
    fajrAngle: 18.5,
    ishaIntervalMinutes: 90
  },
  // طريقة وزارة الأوقاف الأردنية (الخطوة 18، 2026-12-15):
  // موثقة في Aladhan برقم الطريقة 23: الفجر 18°، العشاء 18°،
  // والمغرب بعد غروب الشمس الفلكي بـ 5 دقائق. والجدول الرسمي المنشور
  // لعمّان 2026-12-15 (فجر 06:02، شروق 07:23، ظهر 12:31، عصر 15:15،
  // مغرب 17:41، عشاء 19:01) شروقه أبكر من الشروق الفلكي بنحو 6 دقائق
  // ومغربه بعده بنحو 6 دقائق، فاعتمد تعديل الشروق −6 دقائق والمغرب
  // +5 دقائق كما في الطريقة الموثقة، وبقية الصلوات بلا تعديل.
  // هذه الطريقة خيار ظاهر في الإعدادات فقط؛ الافتراضي الحالي
  // (أم القرى) لم يتغير، وتغيير الافتراضي قرار صاحب المشروع.
  {
    id: 'jordan_awqaf',
    nameAr: 'وزارة الأوقاف الأردنية',
    subnameAr: 'الفجر ١٨.٠° • العشاء ١٨.٠° • الشروق −٦ دقائق والمغرب +٥ دقائق عن الفلكي',
    fajrAngle: 18.0,
    ishaAngle: 18.0,
    adjustmentsMinutes: { sunrise: -6, maghrib: 5 }
  },
  {
    id: 'mwl',
    nameAr: 'رابطة العالم الإسلامي (MWL)',
    subnameAr: 'الفجر ١٨.٠° • العشاء ١٧.٠°',
    fajrAngle: 18.0,
    ishaAngle: 17.0
  },
  {
    id: 'egyptian',
    nameAr: 'الهيئة المصرية العامة للمساحة',
    subnameAr: 'الفجر ١٩.٥° • العشاء ١٧.٥°',
    fajrAngle: 19.5,
    ishaAngle: 17.5
  },
  {
    id: 'karachi',
    nameAr: 'جامعة العلوم الإسلامية بكراتشي',
    subnameAr: 'الفجر ١٨.٠° • العشاء ١٨.٠°',
    fajrAngle: 18.0,
    ishaAngle: 18.0
  },
  {
    id: 'isna',
    nameAr: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)',
    subnameAr: 'الفجر ١٥.٠° • العشاء ١٥.٠°',
    fajrAngle: 15.0,
    ishaAngle: 15.0
  },
  // طرق العالم الموثقة بمعاملات Aladhan الرسمية (فحص 2026-12-17):
  // كل طريقة بزواياها المنشورة، والمستخدم يختار طريقة بلده/مسجده.
  { id: 'gulf', nameAr: 'منطقة الخليج', subnameAr: 'الفجر ١٩.٥° • العشاء بعد المغرب بـ ٩٠ دقيقة', fajrAngle: 19.5, ishaIntervalMinutes: 90 },
  { id: 'kuwait', nameAr: 'الكويت', subnameAr: 'الفجر ١٨.٠° • العشاء ١٧.٥°', fajrAngle: 18.0, ishaAngle: 17.5 },
  { id: 'qatar', nameAr: 'قطر', subnameAr: 'الفجر ١٨.٠° • العشاء بعد المغرب بـ ٩٠ دقيقة', fajrAngle: 18.0, ishaIntervalMinutes: 90 },
  { id: 'dubai', nameAr: 'دبي (الإمارات)', subnameAr: 'الفجر ١٨.٢° • العشاء ١٨.٢°', fajrAngle: 18.2, ishaAngle: 18.2 },
  { id: 'diyanet', nameAr: 'الشؤون الدينية التركية (ديانت)', subnameAr: 'الفجر ١٨.٠° • العشاء ١٧.٠°', fajrAngle: 18.0, ishaAngle: 17.0 },
  { id: 'france_uoif', nameAr: 'اتحاد المنظمات الإسلامية بفرنسا', subnameAr: 'الفجر ١٢.٠° • العشاء ١٢.٠°', fajrAngle: 12.0, ishaAngle: 12.0 },
  { id: 'russia', nameAr: 'الإدارة الدينية لمسلمي روسيا', subnameAr: 'الفجر ١٦.٠° • العشاء ١٥.٠°', fajrAngle: 16.0, ishaAngle: 15.0 },
  { id: 'singapore', nameAr: 'مجلس الشؤون الإسلامية بسنغافورة', subnameAr: 'الفجر ٢٠.٠° • العشاء ١٨.٠°', fajrAngle: 20.0, ishaAngle: 18.0 },
  { id: 'jakim', nameAr: 'جاكيم (ماليزيا)', subnameAr: 'الفجر ٢٠.٠° • العشاء ١٨.٠°', fajrAngle: 20.0, ishaAngle: 18.0 },
  { id: 'kemenag', nameAr: 'وزارة الشؤون الدينية الإندونيسية', subnameAr: 'الفجر ٢٠.٠° • العشاء ١٨.٠°', fajrAngle: 20.0, ishaAngle: 18.0 },
  { id: 'tunisia', nameAr: 'تونس', subnameAr: 'الفجر ١٨.٠° • العشاء ١٨.٠°', fajrAngle: 18.0, ishaAngle: 18.0 },
  { id: 'algeria', nameAr: 'الجزائر', subnameAr: 'الفجر ١٨.٠° • العشاء ١٧.٠°', fajrAngle: 18.0, ishaAngle: 17.0 },
  { id: 'morocco', nameAr: 'المغرب', subnameAr: 'الفجر ١٩.٠° • العشاء ١٧.٠°', fajrAngle: 19.0, ishaAngle: 17.0 },
  { id: 'portugal', nameAr: 'الجالية الإسلامية بلشبونة (البرتغال)', subnameAr: 'الفجر ١٨.٠° • المغرب بعد الغروب بـ ٣ دقائق • العشاء بعد المغرب بـ ٧٧ دقيقة', fajrAngle: 18.0, maghribIntervalMinutes: 3, ishaIntervalMinutes: 77 },
  { id: 'tehran', nameAr: 'معهد الجيوفيزياء بطهران', subnameAr: 'الفجر ١٧.٧° • المغرب ٤.٥° • العشاء ١٤.٠°', fajrAngle: 17.7, maghribAngle: 4.5, ishaAngle: 14.0 },
  { id: 'jafari', nameAr: 'الشيعة الإثنا عشرية (قم)', subnameAr: 'الفجر ١٦.٠° • المغرب ٤.٠° • العشاء ١٤.٠°', fajrAngle: 16.0, maghribAngle: 4.0, ishaAngle: 14.0 }
];

/** الطريقة المقترحة لبلد المدينة المختارة (اقتراح لا فرض؛ اختيار المستخدم المحفوظ يتقدم) */
export const SUGGESTED_METHOD_BY_COUNTRY: Record<string, CalculationMethodId> = {
  'السعودية': 'umm_al_qura', 'الأردن': 'jordan_awqaf', 'مصر': 'egyptian',
  'الكويت': 'kuwait', 'قطر': 'qatar', 'الإمارات': 'dubai', 'البحرين': 'gulf',
  'سلطنة عمان': 'gulf', 'اليمن': 'gulf', 'تركيا': 'diyanet', 'فرنسا': 'france_uoif',
  'روسيا': 'russia', 'سنغافورة': 'singapore', 'ماليزيا': 'jakim', 'إندونيسيا': 'kemenag',
  'تونس': 'tunisia', 'الجزائر': 'algeria', 'المغرب': 'morocco', 'البرتغال': 'portugal',
  'إيران': 'tehran', 'أمريكا': 'isna', 'كندا': 'isna', 'باكستان': 'karachi',
  'الهند': 'karachi', 'بنغلاديش': 'karachi', 'أفغانستان': 'karachi',
  'سوريا': 'egyptian', 'لبنان': 'egyptian', 'العراق': 'egyptian', 'فلسطين': 'egyptian',
  'ليبيا': 'egyptian', 'السودان': 'egyptian', 'بريطانيا': 'mwl', 'ألمانيا': 'mwl'
};

export function suggestedMethodForCity(city: LocationCity): CalculationMethodId | undefined {
  return SUGGESTED_METHOD_BY_COUNTRY[city.country];
}

export const POPULAR_CITIES: LocationCity[] = [
  // الخليج والجزيرة
  { id: 'makkah', name: 'مكة المكرمة', country: 'السعودية', region: 'الشرق الأوسط', lat: 21.4225, lng: 39.8262, timeZone: 'Asia/Riyadh' },
  { id: 'madinah', name: 'المدينة المنورة', country: 'السعودية', region: 'الشرق الأوسط', lat: 24.4672, lng: 39.6111, timeZone: 'Asia/Riyadh' },
  { id: 'riyadh', name: 'الرياض', country: 'السعودية', region: 'الشرق الأوسط', lat: 24.7136, lng: 46.6753, timeZone: 'Asia/Riyadh' },
  { id: 'jeddah', name: 'جدة', country: 'السعودية', region: 'الشرق الأوسط', lat: 21.5433, lng: 39.1728, timeZone: 'Asia/Riyadh' },
  { id: 'dubai', name: 'دبي', country: 'الإمارات', region: 'الخليج', lat: 25.2048, lng: 55.2708, timeZone: 'Asia/Dubai' },
  { id: 'abudhabi', name: 'أبو ظبي', country: 'الإمارات', region: 'الخليج', lat: 24.4539, lng: 54.3773, timeZone: 'Asia/Dubai' },
  { id: 'kuwait', name: 'الكويت', country: 'الكويت', region: 'الخليج', lat: 29.3759, lng: 47.9774, timeZone: 'Asia/Kuwait' },
  { id: 'doha', name: 'الدوحة', country: 'قطر', region: 'الخليج', lat: 25.2854, lng: 51.5310, timeZone: 'Asia/Qatar' },
  { id: 'manama', name: 'المنامة', country: 'البحرين', region: 'الخليج', lat: 26.2285, lng: 50.5860, timeZone: 'Asia/Bahrain' },
  { id: 'muscat', name: 'مسقط', country: 'سلطنة عمان', region: 'الخليج', lat: 23.5880, lng: 58.3829, timeZone: 'Asia/Muscat' },
  { id: 'sanaa', name: 'صنعاء', country: 'اليمن', region: 'الشرق الأوسط', lat: 15.3694, lng: 44.1910, timeZone: 'Asia/Aden' },

  // الشام والعراق
  { id: 'jerusalem', name: 'القدس الشريف', country: 'فلسطين', region: 'بلاد الشام', lat: 31.7683, lng: 35.2137, timeZone: 'Asia/Jerusalem' },
  { id: 'gaza', name: 'غزة العزة', country: 'فلسطين', region: 'بلاد الشام', lat: 31.5017, lng: 34.4668, timeZone: 'Asia/Gaza' },
  { id: 'amman', name: 'عمّان', country: 'الأردن', region: 'بلاد الشام', lat: 31.9454, lng: 35.9284, timeZone: 'Asia/Amman' },
  { id: 'madaba', name: 'مادبا', country: 'الأردن', region: 'بلاد الشام', lat: 31.7167, lng: 35.8, timeZone: 'Asia/Amman' },
  { id: 'damascus', name: 'دمشق', country: 'سوريا', region: 'بلاد الشام', lat: 33.5138, lng: 36.2765, timeZone: 'Asia/Damascus' },
  { id: 'beirut', name: 'بيروت', country: 'لبنان', region: 'بلاد الشام', lat: 33.8938, lng: 35.5018, timeZone: 'Asia/Beirut' },
  { id: 'baghdad', name: 'بغداد', country: 'العراق', region: 'الشرق الأوسط', lat: 33.3152, lng: 44.3661, timeZone: 'Asia/Baghdad' },
  { id: 'erbil', name: 'أربيل', country: 'العراق', region: 'الشرق الأوسط', lat: 36.1901, lng: 43.9930, timeZone: 'Asia/Baghdad' },

  // شمال أفريقيا
  { id: 'cairo', name: 'القاهرة', country: 'مصر', region: 'شمال أفريقيا', lat: 30.0444, lng: 31.2357, timeZone: 'Africa/Cairo' },
  { id: 'alexandria', name: 'الإسكندرية', country: 'مصر', region: 'شمال أفريقيا', lat: 31.2001, lng: 29.9187, timeZone: 'Africa/Cairo' },
  { id: 'tripoli', name: 'طرابلس', country: 'ليبيا', region: 'شمال أفريقيا', lat: 32.8872, lng: 13.1913, timeZone: 'Africa/Tripoli' },
  { id: 'tunis', name: 'تونس', country: 'تونس', region: 'المغرب العربي', lat: 36.8065, lng: 10.1815, timeZone: 'Africa/Tunis' },
  { id: 'algiers', name: 'الجزائر', country: 'الجزائر', region: 'المغرب العربي', lat: 36.7538, lng: 3.0588, timeZone: 'Africa/Algiers' },
  { id: 'rabat', name: 'الرباط', country: 'المغرب', region: 'المغرب العربي', lat: 34.0209, lng: -6.8416, timeZone: 'Africa/Casablanca' },
  { id: 'casablanca', name: 'الدار البيضاء', country: 'المغرب', region: 'المغرب العربي', lat: 33.5731, lng: -7.5898, timeZone: 'Africa/Casablanca' },
  { id: 'khartoum', name: 'الخرطوم', country: 'السودان', region: 'أفريقيا', lat: 15.5007, lng: 32.5599, timeZone: 'Africa/Khartoum' },

  // تركيا وأوروبا وأمريكا وآسيا
  { id: 'istanbul', name: 'إسطنبول', country: 'تركيا', region: 'أوروبا/آسيا', lat: 41.0082, lng: 28.9784, timeZone: 'Europe/Istanbul' },
  { id: 'london', name: 'لندن', country: 'بريطانيا', region: 'أوروبا', lat: 51.5074, lng: -0.1278, timeZone: 'Europe/London' },
  { id: 'paris', name: 'باريس', country: 'فرنسا', region: 'أوروبا', lat: 48.8566, lng: 2.3522, timeZone: 'Europe/Paris' },
  { id: 'berlin', name: 'برلين', country: 'ألمانيا', region: 'أوروبا', lat: 52.5200, lng: 13.4050, timeZone: 'Europe/Berlin' },
  { id: 'newyork', name: 'نيويورك', country: 'أمريكا', region: 'أمريكا الشمالية', lat: 40.7128, lng: -74.0060, timeZone: 'America/New_York' },
  { id: 'toronto', name: 'تورونتو', country: 'كندا', region: 'أمريكا الشمالية', lat: 43.6532, lng: -79.3832, timeZone: 'America/Toronto' },
  { id: 'kualalumpur', name: 'كوالالمبور', country: 'ماليزيا', region: 'جنوب شرق آسيا', lat: 3.1390, lng: 101.6869, timeZone: 'Asia/Kuala_Lumpur' },
  { id: 'jakarta', name: 'جاكرتا', country: 'إندونيسيا', region: 'جنوب شرق آسيا', lat: -6.2088, lng: 106.8456, timeZone: 'Asia/Jakarta' },

  // محافظات الأردن الاثنتا عشرة (عواصمها) — اختلاف المدينة يغير الدقائق
  { id: 'irbid', name: 'إربد', country: 'الأردن', region: 'بلاد الشام', lat: 32.5556, lng: 35.85, timeZone: 'Asia/Amman' },
  { id: 'zarqa', name: 'الزرقاء', country: 'الأردن', region: 'بلاد الشام', lat: 32.0728, lng: 36.088, timeZone: 'Asia/Amman' },
  { id: 'salt', name: 'السلط (البلقاء)', country: 'الأردن', region: 'بلاد الشام', lat: 32.0392, lng: 35.7272, timeZone: 'Asia/Amman' },
  { id: 'mafraq', name: 'المفرق', country: 'الأردن', region: 'بلاد الشام', lat: 32.3429, lng: 36.208, timeZone: 'Asia/Amman' },
  { id: 'jerash', name: 'جرش', country: 'الأردن', region: 'بلاد الشام', lat: 32.2747, lng: 35.8961, timeZone: 'Asia/Amman' },
  { id: 'ajloun', name: 'عجلون', country: 'الأردن', region: 'بلاد الشام', lat: 32.3326, lng: 35.7517, timeZone: 'Asia/Amman' },
  { id: 'karak', name: 'الكرك', country: 'الأردن', region: 'بلاد الشام', lat: 31.1853, lng: 35.7048, timeZone: 'Asia/Amman' },
  { id: 'tafilah', name: 'الطفيلة', country: 'الأردن', region: 'بلاد الشام', lat: 30.8375, lng: 35.6042, timeZone: 'Asia/Amman' },
  { id: 'maan', name: 'معان', country: 'الأردن', region: 'بلاد الشام', lat: 30.1962, lng: 35.7341, timeZone: 'Asia/Amman' },
  { id: 'aqaba', name: 'العقبة', country: 'الأردن', region: 'بلاد الشام', lat: 29.5321, lng: 35.0063, timeZone: 'Asia/Amman' },

  // مدن عالمية إضافية بنصف الكرة الجنوبي وخطوط العرض العليا
  { id: 'karachi', name: 'كراتشي', country: 'باكستان', region: 'جنوب آسيا', lat: 24.8608, lng: 67.0011, timeZone: 'Asia/Karachi' },
  { id: 'dhaka', name: 'دكا', country: 'بنغلاديش', region: 'جنوب آسيا', lat: 23.8103, lng: 90.4125, timeZone: 'Asia/Dhaka' },
  { id: 'delhi', name: 'نيودلهي', country: 'الهند', region: 'جنوب آسيا', lat: 28.6139, lng: 77.209, timeZone: 'Asia/Kolkata' },
  { id: 'singapore', name: 'سنغافورة', country: 'سنغافورة', region: 'جنوب شرق آسيا', lat: 1.3521, lng: 103.8198, timeZone: 'Asia/Singapore' },
  { id: 'tehran', name: 'طهران', country: 'إيران', region: 'الشرق الأوسط', lat: 35.6892, lng: 51.389, timeZone: 'Asia/Tehran' },
  { id: 'ankara', name: 'أنقرة', country: 'تركيا', region: 'أوروبا/آسيا', lat: 39.9334, lng: 32.8597, timeZone: 'Europe/Istanbul' },
  { id: 'moscow', name: 'موسكو', country: 'روسيا', region: 'أوروبا', lat: 55.7558, lng: 37.6173, timeZone: 'Europe/Moscow' },
  { id: 'lisbon', name: 'لشبونة', country: 'البرتغال', region: 'أوروبا', lat: 38.7223, lng: -9.1393, timeZone: 'Europe/Lisbon' },
  { id: 'stockholm', name: 'ستوكهولم', country: 'السويد', region: 'أوروبا', lat: 59.3293, lng: 18.0686, timeZone: 'Europe/Stockholm' },
  { id: 'reykjavik', name: 'ريكيافيك', country: 'آيسلندا', region: 'أوروبا', lat: 64.1466, lng: -21.9426, timeZone: 'Atlantic/Reykjavik' },
  { id: 'losangeles', name: 'لوس أنجلوس', country: 'أمريكا', region: 'أمريكا الشمالية', lat: 34.0522, lng: -118.2437, timeZone: 'America/Los_Angeles' },
  { id: 'saopaulo', name: 'ساو باولو', country: 'البرازيل', region: 'أمريكا الجنوبية', lat: -23.5505, lng: -46.6333, timeZone: 'America/Sao_Paulo' },
  { id: 'lagos', name: 'لاغوس', country: 'نيجيريا', region: 'أفريقيا', lat: 6.5244, lng: 3.3792, timeZone: 'Africa/Lagos' },
  { id: 'johannesburg', name: 'جوهانسبرغ', country: 'جنوب أفريقيا', region: 'أفريقيا', lat: -26.2041, lng: 28.0473, timeZone: 'Africa/Johannesburg' },
  { id: 'sydney', name: 'سيدني', country: 'أستراليا', region: 'أوقيانيا', lat: -33.8688, lng: 151.2093, timeZone: 'Australia/Sydney' },
  { id: 'auckland', name: 'أوكلاند', country: 'نيوزيلندا', region: 'أوقيانيا', lat: -36.8485, lng: 174.7633, timeZone: 'Pacific/Auckland' }
];

export interface AdhanVoice {
  id: string;
  name: string;
  subname: string;
  audioUrl: string;
}

/**
 * صوتا أذان فريدان محفوظان موثقين دون عرض — الخطوة 23
 * (2026-12-15): رابطاهما على cdn.islamic.network أعادا 403 عند
 * الفحص، وصفحة اعتمادات AlAdhan الرسمية (Islamic Network) لا
 * تذكرهما في قائمة أذاناتها وتنص على بقاء حقوق الملفات الصوتية
 * لأصحابها، فلا مصدر موثق الحقوق يثبت عرضهما أو بثهما. يبقيان
 * هنا وفي سجل المصادر توثيقاً، ولا يدخلان قائمة الأذان الحية
 * ولا يعرضان للمستخدم حتى يثبت مصدر مرخص، فلا يُدّعى مصدر
 * غير مثبت.
 */
export const ADHAN_VOICES: AdhanVoice[] = [
  {
    id: 'ali-mulla',
    name: 'الشيخ علي بن أحمد ملا',
    subname: 'أذان الحرم المكي الشريف',
    audioUrl: 'https://cdn.islamic.network/audio/adhan/regular/ali-mulla.mp3'
  },
  {
    id: 'mustafa-ismail',
    name: 'الشيخ مصطفى إسماعيل',
    subname: 'أذان مصر التاريخي الخاشع',
    audioUrl: 'https://cdn.islamic.network/audio/adhan/regular/mustafa-ismail.mp3'
  }
];

export interface PrayerCalculationOptions {
  methodId?: CalculationMethodId;
  asrMethodId?: AsrMethodId;
  hijriOffsetDays?: number;
  /** منطقة المدينة الزمنية IANA؛ غيابها = توقيت الجهاز (GPS) */
  timeZone?: string;
  /** ارتفاع الموقع بالمتر؛ يصحح انخفاض الأفق للشروق والغروب فقط */
  elevationMeters?: number;
  /** تجاوز كشف رمضان لعشاء أم القرى (١٢٠ دقيقة في رمضان) */
  isRamadan?: boolean;
}


/** إزاحة منطقة زمنية IANA بالدقائق عن UTC في لحظة معينة (تشمل التوقيت الصيفي) */
export function getTimeZoneOffsetMinutes(timeZone: string, date: Date): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).formatToParts(date);
    const v: Record<string, number> = {};
    for (const part of parts) if (part.type !== 'literal') v[part.type] = Number(part.value);
    const asUTC = Date.UTC(v.year, v.month - 1, v.day, v.hour % 24, v.minute, v.second);
    return Math.round((asUTC - Math.floor(date.getTime() / 1000) * 1000) / 60000);
  } catch {
    return -date.getTimezoneOffset();
  }
}

/** تاريخ اليوم كما هو في مدينة المنطقة الزمنية، لا في جهاز المستخدم */
export function getDatePartsInTimeZone(timeZone: string | undefined, date: Date): { year: number; month: number; day: number } {
  if (!timeZone) return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
    const v: Record<string, number> = {};
    for (const part of parts) if (part.type !== 'literal') v[part.type] = Number(part.value);
    return { year: v.year, month: v.month, day: v.day };
  } catch {
    return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
  }
}

/** منطقة مدينة محفوظة قديماً بلا حقل timeZone: تُستكمل من قائمة المدن بالمعرف أو الاسم */
export function resolveCityTimeZone(city: LocationCity): string | undefined {
  if (city.timeZone) return city.timeZone;
  return POPULAR_CITIES.find((c) => c.id === city.id || c.name === city.name)?.timeZone;
}

/** هل التاريخ الميلادي في رمضان بتقويم أم القرى؟ لعشاء أم القرى ١٢٠ دقيقة */
export function isRamadanDate(year: number, month: number, day: number): boolean {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      timeZone: 'UTC', month: 'numeric',
    }).formatToParts(new Date(Date.UTC(year, month - 1, day, 12)));
    return Number(parts.find((p) => p.type === 'month')?.value) === 9;
  } catch {
    return false;
  }
}

/**
 * حساب مواقيت الصلاة فلكياً بدقة عالية مع دعم المذاهب وطرق حساب العالم المعلنة
 * (أم القرى افتراضياً، والأردنية، وMWL، والمصرية، وكراتشي، وISNA، والخليج والكويت وقطر ودبي وديانت وفرنسا وروسيا وسنغافورة وجاكيم وكمناغ وتونس والجزائر والمغرب والبرتغال وطهران والجعفرية).
 * تغيير الطريقة الافتراضية قرار صاحب المشروع، لا يغير صامتاً (الخطوة 18).
 */
export function calculatePrayerTimes(
  lat: number,
  lng: number,
  date: Date = new Date(),
  options?: PrayerCalculationOptions
): {
  prayers: PrayerTimeItem[];
  nextPrayer: PrayerTimeItem;
  remainingSeconds: number;
  /** طُبّق تقدير خطوط العرض العليا لأن الشمس لا تبلغ زاوية الفجر/العشاء */
  highLatitudeAdjusted: boolean;
  highLatitudeNoteAr?: string;
  /** المنطقة الزمنية التي حُسبت بها المواقيت فعلاً */
  timeZoneUsed?: string;
} {
  const methodId = options?.methodId || 'umm_al_qura';
  const asrMethod = options?.asrMethodId || 'standard';
  const method = CALCULATION_METHODS.find(m => m.id === methodId) || CALCULATION_METHODS[0];

  const d = new Date(date);
  const timeZone = options?.timeZone;
  const { year, month, day } = getDatePartsInTimeZone(timeZone, d);

  // Julian Date calculation
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  const jd =
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045;

  // إصلاح فحص المواقيت 2026-12-17: موقع الشمس يُحسب عند لحظة كل
  // صلاة بتكرارين لا مرة واحدة عند منتصف الليل، ومعادلة الزمن
  // تُطبَّع إلى ±12 ساعة (كان التفافها قرب الاعتدال الربيعي يزيح
  // لحظات اليوم كله 24 ساعة فينهار العد والأذان وإن صح العرض).
  const timezone = timeZone
    ? getTimeZoneOffsetMinutes(timeZone, new Date(Date.UTC(year, month - 1, day, 12))) / 60
    : -date.getTimezoneOffset() / 60;

  const sunAt = (localMinutes: number): { decRad: number; eqtMinutes: number } => {
    const D = jd - 2451545.0 + (localMinutes - timezone * 60 - 720) / 1440;
    const g = ((357.529 + 0.98560028 * D) % 360 + 360) % 360;
    const q = ((280.459 + 0.98564736 * D) % 360 + 360) % 360;
    const L = ((q + 1.915 * Math.sin((g * Math.PI) / 180) + 0.02 * Math.sin((2 * g * Math.PI) / 180)) % 360 + 360) % 360;
    const e = 23.439 - 0.00000036 * D;
    const decRad = Math.asin(Math.sin((e * Math.PI) / 180) * Math.sin((L * Math.PI) / 180));
    let RA = (Math.atan2(Math.cos((e * Math.PI) / 180) * Math.sin((L * Math.PI) / 180), Math.cos((L * Math.PI) / 180)) * 180) / Math.PI;
    if (RA < 0) RA += 360;
    let eqtMinutes = (q / 15 - RA / 15) * 60;
    if (eqtMinutes > 720) eqtMinutes -= 1440;
    if (eqtMinutes < -720) eqtMinutes += 1440;
    return { decRad, eqtMinutes };
  };
  const noonAt = (guess: number): number => 720 + timezone * 60 - lng * 4 - sunAt(guess).eqtMinutes;
  let noonMinutes = noonAt(720);
  noonMinutes = noonAt(noonMinutes);

  // انخفاض الأفق بالارتفاع للشروق والغروب والمغرب الزاوي فقط
  const dipDegrees = 0.0347 * Math.sqrt(Math.max(0, options?.elevationMeters ?? 0));
  const horizonAngle = -(0.833 + dipDegrees);

  // القطب: الشمس لا تشرق أو لا تغرب اليوم، فلا وقت فلكي أصلاً؛
  // يُقدَّر بأقرب بلد معتدل (خط عرض 48.5) مع تنبيه صريح، بدل
  // انهيار كل المواقيت إلى الظهر كما كان.
  const hourAngleWithLat = (latDeg: number, angle: number, guess: number): number | null => {
    const latRad = (latDeg * Math.PI) / 180;
    const { decRad } = sunAt(guess);
    const cosHA = (Math.sin((angle * Math.PI) / 180) - Math.sin(latRad) * Math.sin(decRad)) / (Math.cos(latRad) * Math.cos(decRad));
    if (cosHA > 1 || cosHA < -1) return null;
    return (Math.acos(cosHA) * 180) / Math.PI / 15 * 60;
  };
  const polarDayOrNight = hourAngleWithLat(lat, horizonAngle, noonMinutes) === null;
  const effectiveLat = polarDayOrNight ? Math.sign(lat || 1) * 48.5 : lat;
  const latRad = (effectiveLat * Math.PI) / 180;

  /** وقت صلاة بزاوية شمس، بموقع شمس لحظتها (تكراران)؛ null إن لم تبلغها */
  const timeAtAngle = (angle: number, beforeNoon: boolean): number | null => {
    let guess = noonMinutes + (beforeNoon ? -360 : 360);
    for (let i = 0; i < 3; i++) {
      const ha = hourAngleWithLat(effectiveLat, angle, guess);
      if (ha === null) return null;
      guess = noonAt(guess) + (beforeNoon ? -ha : ha);
    }
    return guess;
  };

  const sunriseRaw = timeAtAngle(horizonAngle, true);
  const sunsetRaw = timeAtAngle(horizonAngle, false);
  const sunriseMin0 = sunriseRaw ?? noonMinutes - 360;
  const sunsetMin0 = sunsetRaw ?? noonMinutes + 360;
  const nightMinutes = 1440 - (sunsetMin0 - sunriseMin0);

  let highLatitudeAdjusted = polarDayOrNight;
  let fajrMin0 = timeAtAngle(-method.fajrAngle, true);
  if (fajrMin0 === null) {
    fajrMin0 = sunriseMin0 - (method.fajrAngle / 60) * nightMinutes;
    highLatitudeAdjusted = true;
  }
  let maghribMin0: number;
  if (method.maghribAngle !== undefined) {
    maghribMin0 = timeAtAngle(-(method.maghribAngle + dipDegrees), false)
      ?? sunsetMin0 + (method.maghribAngle / 60) * nightMinutes;
    if (timeAtAngle(-(method.maghribAngle + dipDegrees), false) === null) highLatitudeAdjusted = true;
  } else {
    maghribMin0 = sunsetMin0 + (method.maghribIntervalMinutes ?? 0);
  }
  let ishaMin0: number;
  if (method.ishaIntervalMinutes !== undefined) {
    // أم القرى: العشاء بعد المغرب 90 دقيقة و120 في رمضان
    let interval = method.ishaIntervalMinutes;
    if (method.id === 'umm_al_qura') {
      const ramadan = options?.isRamadan ?? isRamadanDate(year, month, day);
      if (ramadan) interval = 120;
    }
    ishaMin0 = maghribMin0 + interval;
  } else {
    const ishaRaw = timeAtAngle(-(method.ishaAngle || 17.5), false);
    if (ishaRaw === null) {
      ishaMin0 = sunsetMin0 + ((method.ishaAngle || 17.5) / 60) * nightMinutes;
      highLatitudeAdjusted = true;
    } else {
      ishaMin0 = ishaRaw;
    }
  }

  // العصر بظل مثل (الجمهور) أو مثلين (الحنفية)، بموقع شمس لحظته
  const shadowMultiplier = asrMethod === 'hanafi' ? 2 : 1;
  let asrGuess = noonMinutes + 180;
  let asrMin0 = asrGuess;
  for (let i = 0; i < 3; i++) {
    const { decRad } = sunAt(asrGuess);
    const asrAlt = (Math.atan(1 / (shadowMultiplier + Math.tan(Math.abs(latRad - decRad)))) * 180) / Math.PI;
    const ha = hourAngleWithLat(effectiveLat, asrAlt, asrGuess);
    if (ha === null) { highLatitudeAdjusted = true; break; }
    asrGuess = noonAt(asrGuess) + ha;
    asrMin0 = asrGuess;
  }

  const adj = method.adjustmentsMinutes ?? {};
  const fajrMin = fajrMin0 + (adj.fajr ?? 0);
  const sunriseMin = sunriseMin0 + (adj.sunrise ?? 0);
  const dhuhrMin = noonMinutes + (adj.dhuhr ?? 0);
  const asrMin = asrMin0 + (adj.asr ?? 0);
  const maghribMin = maghribMin0 + (adj.maghrib ?? 0);
  const ishaMin = ishaMin0 + (adj.isha ?? 0);

  const toTimeString = (totalMinutes: number): string => {
    let mins = Math.round(totalMinutes);
    if (mins < 0) mins += 1440;
    mins = mins % 1440;
    const h = Math.floor(mins / 60);
    const min = mins % 60;
    return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  };

  const toTimestamp = (totalMinutes: number): number => {
    // لحظة حقيقية: وقت المدينة الجداري محوّلاً بإزاحة منطقتها،
    // فيصح العد التنازلي وإطلاق الأذان مهما كانت منطقة جهاز المستخدم.
    const mins = Math.round(totalMinutes);
    return Date.UTC(year, month - 1, day, 0, mins) - timezone * 3600 * 1000;
  };

  const rawPrayers = [
    { id: 'fajr', nameAr: 'الفجر', nameEn: 'Fajr', min: fajrMin },
    { id: 'sunrise', nameAr: 'الشروق', nameEn: 'Sunrise', min: sunriseMin },
    { id: 'dhuhr', nameAr: 'الظهر', nameEn: 'Dhuhr', min: dhuhrMin },
    { id: 'asr', nameAr: 'العصر', nameEn: 'Asr', min: asrMin },
    { id: 'maghrib', nameAr: 'المغرب', nameEn: 'Maghrib', min: maghribMin },
    { id: 'isha', nameAr: 'العشاء', nameEn: 'Isha', min: ishaMin }
  ];

  const now = date.getTime();
  let nextIndex = 0;
  let minDiff = Infinity;

  for (let i = 0; i < rawPrayers.length; i++) {
    if (rawPrayers[i].id === 'sunrise') continue; // الشروق ليس صلاة قادمة
    const ts = toTimestamp(rawPrayers[i].min);
    const diff = ts - now;
    if (diff > 0 && diff < minDiff) {
      minDiff = diff;
      nextIndex = i;
    }
  }

  if (minDiff === Infinity) {
    const tomorrowFajrTS = toTimestamp(rawPrayers[0].min) + 24 * 3600 * 1000;
    minDiff = tomorrowFajrTS - now;
    nextIndex = 0;
  }

  const prayers: PrayerTimeItem[] = rawPrayers.map((p, idx) => {
    const ts = toTimestamp(p.min);
    return {
      id: p.id,
      nameAr: p.nameAr,
      nameEn: p.nameEn,
      timeStr: toTimeString(p.min),
      timestamp: ts,
      isNext: idx === nextIndex,
      isPast: ts < now
    };
  });

  return {
    prayers,
    nextPrayer: prayers[nextIndex],
    remainingSeconds: Math.max(0, Math.floor(minDiff / 1000)),
    highLatitudeAdjusted,
    highLatitudeNoteAr: highLatitudeAdjusted
      ? 'تنبيه: الشمس لا تبلغ زاوية الفجر/العشاء اليوم في هذا الموقع (أو لا تشرق/تغرب أصلاً قرب القطبين)، فالأوقات مقدّرة بقاعدة الزاوية من مدة الليل أو بأقرب بلد معتدل، فراجع جدول مسجدك المحلي.'
      : undefined,
    timeZoneUsed: timeZone,
  };
}

/**
 * حساب زاوية القبلة الدقيقة من أي موقع على الكرة الأرضية نحو الكعبة المشرفة في مكة
 * الكعبة المشرفة: 21.422487° N, 39.826206° E
 */
export function calculateQibla(
  lat: number,
  lng: number
): {
  bearingDegrees: number;
  distanceKm: number;
  directionLabel: string;
} {
  const kaabaLat = 21.422487;
  const kaabaLng = 39.826206;

  const lat1 = (lat * Math.PI) / 180;
  const lat2 = (kaabaLat * Math.PI) / 180;
  const deltaLng = ((kaabaLng - lng) * Math.PI) / 180;

  const y = Math.sin(deltaLng);
  const x = Math.cos(lat1) * Math.tan(lat2) - Math.sin(lat1) * Math.cos(deltaLng);

  let qiblaRad = Math.atan2(y, x);
  let qiblaDeg = (qiblaRad * 180) / Math.PI;
  qiblaDeg = (qiblaDeg + 360) % 360;

  // Haversine distance
  const R = 6371; // Earth radius in km
  const deltaLat = lat2 - lat1;
  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = Math.round(R * c);

  let directionLabel = 'شمال';
  if (qiblaDeg >= 22.5 && qiblaDeg < 67.5) directionLabel = 'شمال شرق';
  else if (qiblaDeg >= 67.5 && qiblaDeg < 112.5) directionLabel = 'شرق';
  else if (qiblaDeg >= 112.5 && qiblaDeg < 157.5) directionLabel = 'جنوب شرق';
  else if (qiblaDeg >= 157.5 && qiblaDeg < 202.5) directionLabel = 'جنوب';
  else if (qiblaDeg >= 202.5 && qiblaDeg < 247.5) directionLabel = 'جنوب غرب';
  else if (qiblaDeg >= 247.5 && qiblaDeg < 292.5) directionLabel = 'غرب';
  else if (qiblaDeg >= 292.5 && qiblaDeg < 337.5) directionLabel = 'شمال غرب';

  return {
    bearingDegrees: Math.round(qiblaDeg),
    distanceKm,
    directionLabel
  };
}

export function formatRemainingTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * تحويل وقت 24 ساعة (مثل "05:21" أو "14:38") إلى صيغة 12 ساعة عربية واضحة ("05:21 ص" / "02:38 م")
 */
/** خيار الساعة المحفوظ: 24 ساعة (الافتراضي كما كانت شاشة المواقيت) أو 12 ساعة بص/م. */
export type ClockFormat = '24' | '12';
const CLOCK_FORMAT_STORAGE_KEY = 'rwr_clock_format_v1';
export const CLOCK_FORMAT_CHANGED_EVENT = 'rwr-clock-format-changed';

export function getSavedClockFormat(): ClockFormat {
  try {
    return localStorage.getItem(CLOCK_FORMAT_STORAGE_KEY) === '12' ? '12' : '24';
  } catch {
    return '24';
  }
}

export function saveClockFormat(format: ClockFormat): void {
  try {
    localStorage.setItem(CLOCK_FORMAT_STORAGE_KEY, format);
  } catch {
    // Ignore storage access failures
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<ClockFormat>(CLOCK_FORMAT_CHANGED_EVENT, { detail: format }));
  }
}

/** تنسيق وقت 24 ساعة بحسب خيار الساعة المحفوظ أو الممرر صراحة. */
export function formatClockTime(time24: string, format: ClockFormat = getSavedClockFormat()): string {
  if (format === '12') return formatTime12HourAr(time24);
  const parts = time24.split(':');
  if (parts.length < 2) return time24;
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (isNaN(h) || isNaN(m)) return time24;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12HourAr(time24: string): string {
  const parts = time24.split(':');
  if (parts.length < 2) return time24;
  const rawHour = parseInt(parts[0], 10);
  const rawMin = parseInt(parts[1], 10);
  if (isNaN(rawHour) || isNaN(rawMin)) return time24;

  const period = rawHour >= 12 ? 'م' : 'ص';
  const hour12 = rawHour % 12 === 0 ? 12 : rawHour % 12;
  return `${String(hour12).padStart(2, '0')}:${String(rawMin).padStart(2, '0')} ${period}`;
}

/**
 * تنسيق الوقت المتبقي للأذان بعبارة عربية واضحة (مثل: "6 ساعة و 41 دقيقة")
 */
export function formatRemainingArabic(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const secs = safeSeconds % 60;

  if (hours > 0 && minutes > 0) {
    return `${hours} ساعة و ${minutes} دقيقة`;
  }
  if (hours > 0) {
    return `${hours} ساعة`;
  }
  if (minutes > 0) {
    return `${minutes} دقيقة و ${secs} ثانية`;
  }
  return `${secs} ثانية`;
}

export interface IslamicNightTimes {
  nightStartStr: string;      // بداية الليل (المغرب)
  firstThirdEndStr: string;   // نهاية الثلث الأول
  midnightStr: string;        // منتصف الليل الشرعي
  lastThirdStartStr: string;  // بداية الثلث الأخير
  nightEndStr: string;        // نهاية الليل (الفجر)
  nightDurationLabel: string; // مدة الليل الكلية
}

function formatDateTo12HourAr(d: Date, timeZone?: string): string {
  // بتوقيت مدينة المواقيت لا جهاز المستخدم (فحص 2026-12-17)
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit',
    }).formatToParts(d);
    const v: Record<string, string> = {};
    for (const part of parts) if (part.type !== 'literal') v[part.type] = part.value;
    return formatTime12HourAr(`${String(Number(v.hour) % 24).padStart(2, '0')}:${v.minute}`);
  } catch {
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return formatTime12HourAr(`${hh}:${mm}`);
  }
}

/**
 * حساب أقسام الليل الشرعي (بداية الليل من المغرب إلى الفجر التالي: الثلث الأول، منتصف الليل الشرعي، الثلث الأخير)
 */
export function calculateNightTimes(
  lat: number,
  lng: number,
  date: Date = new Date(),
  options?: PrayerCalculationOptions
): IslamicNightTimes {
  const todayCalc = calculatePrayerTimes(lat, lng, date, options);
  const tomorrowDate = new Date(date.getTime() + 24 * 3600 * 1000);
  const tomorrowCalc = calculatePrayerTimes(lat, lng, tomorrowDate, options);

  const maghribItem = todayCalc.prayers.find((p) => p.id === 'maghrib');
  const fajrTomorrowItem = tomorrowCalc.prayers.find((p) => p.id === 'fajr');

  const maghribTs = maghribItem ? maghribItem.timestamp : date.getTime();
  let fajrTs = fajrTomorrowItem
    ? fajrTomorrowItem.timestamp
    : maghribTs + 11 * 3600 * 1000;

  if (fajrTs <= maghribTs) {
    fajrTs += 24 * 3600 * 1000;
  }

  const nightDurationMs = fajrTs - maghribTs;
  const firstThirdEnd = new Date(maghribTs + nightDurationMs / 3);
  const midnight = new Date(maghribTs + nightDurationMs / 2);
  const lastThirdStart = new Date(maghribTs + (nightDurationMs * 2) / 3);

  const totalMins = Math.round(nightDurationMs / 60000);
  const durHours = Math.floor(totalMins / 60);
  const durMins = totalMins % 60;

  return {
    nightStartStr: formatDateTo12HourAr(new Date(maghribTs), options?.timeZone),
    firstThirdEndStr: formatDateTo12HourAr(firstThirdEnd, options?.timeZone),
    midnightStr: formatDateTo12HourAr(midnight, options?.timeZone),
    lastThirdStartStr: formatDateTo12HourAr(lastThirdStart, options?.timeZone),
    nightEndStr: formatDateTo12HourAr(new Date(fajrTs), options?.timeZone),
    nightDurationLabel: `${durHours} ساعة و ${durMins} دقيقة`,
  };
}

const ARABIC_WEEKDAYS = [
  'يوم الأحد',
  'يوم الاثنين',
  'يوم الثلاثاء',
  'يوم الأربعاء',
  'يوم الخميس',
  'يوم الجمعة',
  'يوم السبت',
];

const ARABIC_GREGORIAN_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

function toLatinDigits(str: string): string {
  return str
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

export interface ArabicFormattedDates {
  dayName: string;
  hijriDate: string;
  gregorianDate: string;
}

/**
 * تنسيق اليوم والتاريخ الهجري والميلادي بصيغة عربية واضحة
 * مثال: يوم الجمعة | 2 رجب 1448هـ | 11 ديسمبر 2026م
 */
export function formatArabicDates(
  date: Date = new Date(),
  hijriOffsetDays: number = 0
): ArabicFormattedDates {
  const dayName = ARABIC_WEEKDAYS[date.getDay()] || 'اليوم';
  const gDay = date.getDate();
  const gMonth = ARABIC_GREGORIAN_MONTHS[date.getMonth()] || '';
  const gYear = date.getFullYear();
  const gregorianDate = `${gDay} ${gMonth} ${gYear}م`;

  const hijriAdjusted = new Date(date);
  if (hijriOffsetDays !== 0) {
    hijriAdjusted.setDate(hijriAdjusted.getDate() + hijriOffsetDays);
  }

  let hijriDate = '';
  const calendarLocales = [
    'ar-SA-u-ca-islamic-umalqura-nu-latn',
    'ar-SA-u-ca-islamic-nu-latn',
    'ar-SA-u-ca-islamic',
  ];

  for (const locale of calendarLocales) {
    try {
      const parts = new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).formatToParts(hijriAdjusted);

      const hDay = toLatinDigits(parts.find((p) => p.type === 'day')?.value || '').trim();
      const hMonth = (parts.find((p) => p.type === 'month')?.value || '').trim();
      const hYear = toLatinDigits(parts.find((p) => p.type === 'year')?.value || '').replace(/[^\d]/g, '');

      if (hDay && hMonth && hYear) {
        hijriDate = `${hDay} ${hMonth} ${hYear}هـ`;
        break;
      }
    } catch {
      // try next fallback locale
    }
  }

  if (!hijriDate) {
    hijriDate = gregorianDate;
  }

  return {
    dayName,
    hijriDate,
    gregorianDate,
  };
}

