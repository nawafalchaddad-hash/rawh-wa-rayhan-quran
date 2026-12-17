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
  | 'isna';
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
  }
];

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
  { id: 'jakarta', name: 'جاكرتا', country: 'إندونيسيا', region: 'جنوب شرق آسيا', lat: -6.2088, lng: 106.8456, timeZone: 'Asia/Jakarta' }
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

/**
 * حساب مواقيت الصلاة فلكياً بدقة عالية مع دعم المذاهب وطرق الحساب الست المعلنة
 * (أم القرى افتراضياً، ووزارة الأوقاف الأردنية، وMWL، والمصرية، وكراتشي، وISNA).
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

  const D = jd - 2451545.0; // days since J2000.0
  const g = (357.529 + 0.98560028 * D) % 360;
  const q = (280.459 + 0.98564736 * D) % 360;
  const L = (q + 1.915 * Math.sin((g * Math.PI) / 180) + 0.02 * Math.sin((2 * g * Math.PI) / 180)) % 360;

  const e = 23.439 - 0.00000036 * D;
  const decRad = Math.asin(Math.sin((e * Math.PI) / 180) * Math.sin((L * Math.PI) / 180));
  const RA = (Math.atan2(Math.cos((e * Math.PI) / 180) * Math.sin((L * Math.PI) / 180), Math.cos((L * Math.PI) / 180)) * 180) / Math.PI;

  const eqt = (q / 15 - (RA < 0 ? RA + 360 : RA) / 15) * 60; // Equation of time in minutes
  // إصلاح بقايا الخطوة 18 بتوجيه صاحب المشروع: المنطقة الزمنية من
  // المدينة المختارة (IANA مع التوقيت الصيفي) لا من جهاز المستخدم،
  // فاختيار مدينة في بلد آخر لا يزيح مواقيتها. غيابها (GPS) = الجهاز.
  const timezone = timeZone
    ? getTimeZoneOffsetMinutes(timeZone, d) / 60
    : -date.getTimezoneOffset() / 60;
  const noonMinutes = 12 * 60 + timezone * 60 - (lng * 4) - eqt;

  const latRad = (lat * Math.PI) / 180;

  const hourAngleRaw = (angle: number): number | null => {
    const angleRad = (angle * Math.PI) / 180;
    const cosHA = (Math.sin(angleRad) - Math.sin(latRad) * Math.sin(decRad)) / (Math.cos(latRad) * Math.cos(decRad));
    if (cosHA > 1 || cosHA < -1) return null; // الشمس لا تبلغ هذه الزاوية اليوم
    return (Math.acos(cosHA) * 180) / Math.PI / 15 * 60; // in minutes
  };
  const hourAngle = (angle: number): number => hourAngleRaw(angle) ?? 0;

  // Fajr based on selected calculation method angle
  let fajrHA = hourAngle(-method.fajrAngle);
  const fajrAngleUnreachable = hourAngleRaw(-method.fajrAngle) === null;
  // Sunrise: sun at -0.833 deg
  const sunriseHA = hourAngle(-0.833);
  const sunsetHA = sunriseHA;

  // Asr: standard = 1 shadow, hanafi = 2 shadow
  const shadowMultiplier = asrMethod === 'hanafi' ? 2 : 1;
  const asrAlt = (Math.atan(1 / (shadowMultiplier + Math.tan(Math.abs(latRad - decRad)))) * 180) / Math.PI;
  const asrHA = hourAngle(asrAlt);

  // Isha
  let ishaHA: number;
  let ishaAngleUnreachable = false;
  if (method.ishaIntervalMinutes !== undefined) {
    ishaHA = sunsetHA + method.ishaIntervalMinutes;
  } else {
    ishaAngleUnreachable = hourAngleRaw(-(method.ishaAngle || 17.5)) === null;
    ishaHA = hourAngle(-(method.ishaAngle || 17.5));
  }

  // تقدير خطوط العرض العليا (إصلاح بقايا 18): إذا لم تبلغ الشمس زاوية
  // الفجر أو العشاء (صيف لندن ونحوها) فلا وقت فلكياً، ويُقدَّر بقاعدة
  // الزاوية من الليل (Angle-Based) المعتمدة في PrayTimes وتطبيقات
  // المواقيت: الفجر قبل الشروق بنسبة زاويته من مدة الليل، والعشاء بعد
  // المغرب بنسبة زاويته منها. وهو تقدير شرعي معلن للمستخدم لا وقت قطعي،
  // ويظهر تنبيهه في الواجهة. لا يمس هذا المدن التي تبلغ الشمس زاويتها.
  const nightMinutes = 1440 - 2 * sunsetHA;
  let highLatitudeAdjusted = false;
  if (fajrAngleUnreachable && nightMinutes > 0) {
    fajrHA = sunriseHA + (method.fajrAngle / 60) * nightMinutes;
    highLatitudeAdjusted = true;
  }
  if (ishaAngleUnreachable && nightMinutes > 0 && method.ishaAngle) {
    ishaHA = sunsetHA + (method.ishaAngle / 60) * nightMinutes;
    highLatitudeAdjusted = true;
  }

  // تعديلات الدقائق الموثقة للطريقة إن وجدت (الأردنية: شروق −6، مغرب +5)؛
  // بقية الطرق بلا تعديلات فلا تتغير مواقيتها.
  const adj = method.adjustmentsMinutes ?? {};
  const fajrMin = noonMinutes - fajrHA + (adj.fajr ?? 0);
  const sunriseMin = noonMinutes - sunriseHA + (adj.sunrise ?? 0);
  const dhuhrMin = noonMinutes + (adj.dhuhr ?? 0);
  const asrMin = noonMinutes + asrHA + (adj.asr ?? 0);
  const maghribMin = noonMinutes + sunsetHA + (adj.maghrib ?? 0);
  const ishaMin =
    (method.ishaIntervalMinutes
      ? noonMinutes + sunsetHA + method.ishaIntervalMinutes
      : noonMinutes + ishaHA) + (adj.isha ?? 0);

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
      ? 'تنبيه: الشمس لا تبلغ زاوية الفجر/العشاء اليوم في هذا الموقع، فالوقتان مقدّران بقاعدة الزاوية من مدة الليل (تقدير خطوط العرض العليا)، فراجع جدول مسجدك المحلي.'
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

function formatDateTo12HourAr(d: Date): string {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return formatTime12HourAr(`${hh}:${mm}`);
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
  const tomorrowDate = new Date(date);
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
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
    nightStartStr: formatDateTo12HourAr(new Date(maghribTs)),
    firstThirdEndStr: formatDateTo12HourAr(firstThirdEnd),
    midnightStr: formatDateTo12HourAr(midnight),
    lastThirdStartStr: formatDateTo12HourAr(lastThirdStart),
    nightEndStr: formatDateTo12HourAr(new Date(fajrTs)),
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

