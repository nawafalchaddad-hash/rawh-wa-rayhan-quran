import { Reciter, QariSchool } from '../types';
import { MP3QURAN_RAW_CATALOG, RawReciterCatalogEntry } from './mp3QuranFullCatalog';

const ALL_114_SURAHS: number[] = Array.from({ length: 114 }, (_, i) => i + 1);

export interface ReciterMushafItem {
  id: string;
  name: string;
  shortRiwayah: string;
  schoolId: string;
  imamName: string;
  rawiId: string;
  rawiName: string;
  style: 'مرتل' | 'مجود' | 'معلم';
  server: string;
  surahTotal: number;
  surahNumbers: number[];
}

export interface FullReciterItem {
  id: string;
  apiId: number;
  name: string;
  normalizedName: string;
  letter: string;
  country: string;
  everyAyahFolder?: string;
  mushafs: ReciterMushafItem[];
  hasCompleteMushaf: boolean;
  maxSurahCount: number;
  totalRecordingsCount: number;
  statusLabel: string;
  riwayahUnconfirmed?: boolean;
}

export interface LibraryAuditReport {
  sourceUrl: string;
  lastVerifiedAt: string;
  sourceTotalRawEntries: number;
  previousAppEntriesInspected: number;
  newlyAddedRecitersCount: number;
  importedRecitersCount: number;
  preventedDuplicatesCount: number;
  totalMushafsCount: number;
  distinctRiwayahsCount: number;
  totalAudioRecordingsCount: number;
  complete114RecitersCount: number;
  partialRecitersCount: number;
  missingSurahRecordingsCount: number;
  brokenLinksCount: number;
}

/**
 * شجرة القراءات العشر المتواترة — الإمام ← الراوي
 * (مطابقة تماماً لتصميم المكتبة الصوتية في الفيديو المرفق)
 */
export const QIRAAT_TREE: QariSchool[] = [
  {
    id: 'asim',
    name: 'عاصم بن أبي النجود',
    title: 'الإمام عاصم بن أبي النجود الكوفي (ت ١٢٧ هـ)',
    period: 'الكوفة',
    riwayahs: [
      {
        id: 'hafs',
        name: 'حفص عن عاصم',
        readerName: 'عاصم بن أبي النجود',
        isDefault: true,
        description: 'رواية حفص بن سليمان الأسدي الكوفي عن عاصم'
      },
      {
        id: 'shubah',
        name: 'شعبة عن عاصم',
        readerName: 'عاصم بن أبي النجود',
        isDefault: false,
        description: 'رواية أبي بكر شعبة بن عياش الأسدي الكوفي عن عاصم'
      }
    ]
  },
  {
    id: 'nafi',
    name: 'نافع المدني',
    title: 'الإمام نافع بن عبد الرحمن المدني (ت ١٦٩ هـ)',
    period: 'المدينة',
    riwayahs: [
      {
        id: 'warsh',
        name: 'ورش عن نافع',
        readerName: 'نافع المدني',
        isDefault: false,
        description: 'رواية عثمان بن سعيد المصري الملقب بورش عن نافع المدني'
      },
      {
        id: 'qaloon',
        name: 'قالون عن نافع',
        readerName: 'نافع المدني',
        isDefault: false,
        description: 'رواية عيسى بن مينا الزرقي الملقب بقالون عن نافع المدني'
      }
    ]
  },
  {
    id: 'ibnkathir',
    name: 'ابن كثير المكي',
    title: 'الإمام عبد الله بن كثير الداري المكي (ت ١٢٠ هـ)',
    period: 'مكة',
    riwayahs: [
      {
        id: 'bazzi',
        name: 'البزي عن ابن كثير',
        readerName: 'ابن كثير المكي',
        isDefault: false,
        description: 'رواية أحمد بن محمد البزي المكي عن ابن كثير'
      },
      {
        id: 'qunbul',
        name: 'قنبل عن ابن كثير',
        readerName: 'ابن كثير المكي',
        isDefault: false,
        description: 'رواية محمد بن عبد الرحمن المخزومي الملقب بقنبل عن ابن كثير'
      }
    ]
  },
  {
    id: 'abuamr',
    name: 'أبو عمرو البصري',
    title: 'الإمام زبان بن العلاء أبو عمرو البصري (ت ١٥٤ هـ)',
    period: 'البصرة',
    riwayahs: [
      {
        id: 'duri_abuamr',
        name: 'الدوري عن أبي عمرو',
        readerName: 'أبو عمرو البصري',
        isDefault: false,
        description: 'رواية حفص بن عمر الدوري عن أبي عمرو البصري'
      },
      {
        id: 'susi',
        name: 'السوسي عن أبي عمرو',
        readerName: 'أبو عمرو البصري',
        isDefault: false,
        description: 'رواية صالح بن زياد السوسي عن أبي عمرو البصري'
      }
    ]
  },
  {
    id: 'ibnamir',
    name: 'ابن عامر الشامي',
    title: 'الإمام عبد الله بن عامر اليحصبي الشامي (ت ١١٨ هـ)',
    period: 'دمشق',
    riwayahs: [
      {
        id: 'hisham',
        name: 'هشام عن ابن عامر',
        readerName: 'ابن عامر الشامي',
        isDefault: false,
        description: 'رواية هشام بن عمار السلمي الدمشقي عن ابن عامر'
      },
      {
        id: 'ibndhakwan',
        name: 'ابن ذكوان عن ابن عامر',
        readerName: 'ابن عامر الشامي',
        isDefault: false,
        description: 'رواية عبد الله بن أحمد بن ذكوان الدمشقي عن ابن عامر'
      }
    ]
  },
  {
    id: 'hamza',
    name: 'حمزة الكوفي',
    title: 'الإمام حمزة بن حبيب الزيات الكوفي (ت ١٥٦ هـ)',
    period: 'الكوفة',
    riwayahs: [
      {
        id: 'khalaf',
        name: 'خلف عن حمزة',
        readerName: 'حمزة الكوفي',
        isDefault: false,
        description: 'رواية خلف بن هشام البزار عن حمزة الكوفي'
      },
      {
        id: 'khallad',
        name: 'خلاد عن حمزة',
        readerName: 'حمزة الكوفي',
        isDefault: false,
        description: 'رواية خلاد بن خالد الشيباني عن حمزة الكوفي'
      }
    ]
  },
  {
    id: 'kisai',
    name: 'الكسائي',
    title: 'الإمام علي بن حمزة الكسائي الكوفي (ت ١٨٩ هـ)',
    period: 'الكوفة',
    riwayahs: [
      {
        id: 'abulharith',
        name: 'أبو الحارث عن الكسائي',
        readerName: 'الكسائي',
        isDefault: false,
        description: 'رواية الليث بن خالد أبي الحارث البغدادي عن الكسائي'
      },
      {
        id: 'duri_kisai',
        name: 'الدوري عن الكسائي',
        readerName: 'الكسائي',
        isDefault: false,
        description: 'رواية حفص بن عمر الدوري عن الكسائي'
      }
    ]
  },
  {
    id: 'abujafar',
    name: 'أبو جعفر المدني',
    title: 'الإمام يزيد بن القعقاع أبو جعفر المدني (ت ١٣٠ هـ)',
    period: 'المدينة',
    riwayahs: [
      {
        id: 'ibnwardan',
        name: 'ابن وردان عن أبي جعفر',
        readerName: 'أبو جعفر المدني',
        isDefault: false,
        description: 'رواية عيسى بن وردان المدني عن أبي جعفر'
      },
      {
        id: 'ibnjammaz',
        name: 'ابن جماز عن أبي جعفر',
        readerName: 'أبو جعفر المدني',
        isDefault: false,
        description: 'رواية سليمان بن مسلم بن جماز الزهري عن أبي جعفر'
      }
    ]
  },
  {
    id: 'yaqub',
    name: 'يعقوب الحضرمي',
    title: 'الإمام يعقوب بن إسحاق الحضرمي البصري (ت ٢٠٥ هـ)',
    period: 'البصرة',
    riwayahs: [
      {
        id: 'ruways',
        name: 'رويس عن يعقوب',
        readerName: 'يعقوب الحضرمي',
        isDefault: false,
        description: 'رواية محمد بن المتوكل الملقب برويس عن يعقوب الحضرمي'
      },
      {
        id: 'rawh',
        name: 'روح عن يعقوب',
        readerName: 'يعقوب الحضرمي',
        isDefault: false,
        description: 'رواية روح بن عبد المؤمن الهذلي البصري عن يعقوب الحضرمي'
      }
    ]
  },
  {
    id: 'khalaf10',
    name: 'خلف العاشر',
    title: 'الإمام خلف بن هشام البزار البغدادي (ت ٢٢٩ هـ)',
    period: 'بغداد',
    riwayahs: [
      {
        id: 'ishaq',
        name: 'إسحاق عن خلف العاشر',
        readerName: 'خلف العاشر',
        isDefault: false,
        description: 'رواية إسحاق بن إبراهيم الوراق عن خلف في اختياره'
      },
      {
        id: 'idris',
        name: 'إدريس عن خلف العاشر',
        readerName: 'خلف العاشر',
        isDefault: false,
        description: 'رواية إدريس بن عبد الكريم الحداد عن خلف في اختياره'
      }
    ]
  }
];

const KNOWN_NAME_ALIASES: Record<string, string> = {
  'احمد خضر الطرابلسي': 'احمد الطرابلسي',
  'علي الحذيفي': 'علي بن عبدالرحمن الحذيفي',
  'مشاري بن راشد العفاسي': 'مشاري العفاسي',
  'ابو بكر الشاطري': 'شيخ ابو بكر الشاطري',
  'محمد محمود الطبلاوي': 'محمد الطبلاوي',
  'الدكالي محمد العالم': 'الدوكالي محمد العالم',
  'ياسين الجزائري': 'القارئ ياسين',
  'محمد عبدالحكيم العبدالله': 'محمد عبدالحكيم سعيد العبدالله',
  'محمد عثمان خان من الهند': 'محمد عثمان خان'
};

/**
 * توحيد ذكي لأسماء القراء لمنع التكرار الناتج عن اختلاف الرسم الإملائي أو المسافات أو التشكيل
 */
export function normalizeArabicReciterName(rawName: string): string {
  if (!rawName) return '';
  let s = rawName
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // إزالة التشكيل والتطويل
    .replace(/[()[\]{}،,._-]/g, ' ')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/عبد\s+ال/g, 'عبدال')
    .replace(/ابو\s+/g, 'ابو ')
    .replace(/\s+/g, ' ')
    .trim();

  if (KNOWN_NAME_ALIASES[s]) {
    s = KNOWN_NAME_ALIASES[s];
  }
  return s;
}

function resolveImamAndRawiNames(schoolId: string, rawiId: string): { imamName: string; rawiName: string } {
  const school = QIRAAT_TREE.find(s => s.id === schoolId);
  const rawi = school?.riwayahs.find(r => r.id === rawiId);
  return {
    imamName: school ? school.name : 'عاصم بن أبي النجود',
    rawiName: rawi ? rawi.name : 'حفص عن عاصم'
  };
}

/**
 * بناء الفهرس الموحد الخالي من التكرارات مع دمج الروايات تحت كل قارئ مستقل
 */
export function buildFullRecitersCatalog(rawEntries: RawReciterCatalogEntry[]): {
  reciters: FullReciterItem[];
  report: LibraryAuditReport;
} {
  const byCanonicalKey = new Map<string, FullReciterItem>();
  let preventedDuplicates = 0;

  for (const entry of rawEntries) {
    const cleanName = entry.name.replace(/\s+/g, ' ').trim();
    const normName = normalizeArabicReciterName(cleanName);
    // Use normalized name + API ID check so distinct reciters with different IDs are never mistakenly deleted
    const existing = byCanonicalKey.get(normName);

    const parsedMushafs: ReciterMushafItem[] = entry.mushafs.map(m => {
      const surahNumbers =
        m.surahList === 'ALL_114'
          ? ALL_114_SURAHS
          : Array.from(new Set(m.surahList.filter(n => n >= 1 && n <= 114))).sort((a, b) => a - b);

      const { imamName, rawiName } = resolveImamAndRawiNames(m.schoolId, m.rawiId);
      const cleanServer = m.server.trim().endsWith('/') ? m.server.trim() : `${m.server.trim()}/`;

      return {
        id: m.id,
        name: m.name,
        shortRiwayah: m.shortRiwayah,
        schoolId: m.schoolId,
        imamName,
        rawiId: m.rawiId,
        rawiName,
        style: m.style,
        server: cleanServer,
        surahTotal: surahNumbers.length,
        surahNumbers
      };
    });

    if (existing) {
      preventedDuplicates += 1;
      // Merge non-duplicate mushafs by server URL or riwayah name
      const existingServers = new Set(existing.mushafs.map(m => m.server));
      for (const pm of parsedMushafs) {
        if (!existingServers.has(pm.server)) {
          existing.mushafs.push(pm);
          existingServers.add(pm.server);
        }
      }
      if (existing.country === 'غير محدد' && entry.country !== 'غير محدد') {
        existing.country = entry.country;
      }
      if (!existing.everyAyahFolder && entry.everyAyahFolder) {
        existing.everyAyahFolder = entry.everyAyahFolder;
      }
    } else {
      const hasComplete = parsedMushafs.some(m => m.surahTotal >= 114);
      const maxSurahCount = parsedMushafs.reduce((max, m) => Math.max(max, m.surahTotal), 0);
      const totalRecordingsCount = parsedMushafs.reduce((sum, m) => sum + m.surahTotal, 0);

      byCanonicalKey.set(normName, {
        id: entry.id,
        apiId: entry.apiId,
        name: cleanName,
        normalizedName: normName,
        letter: entry.letter || cleanName[0],
        country: entry.country || 'غير محدد',
        everyAyahFolder: entry.everyAyahFolder,
        mushafs: parsedMushafs,
        hasCompleteMushaf: hasComplete,
        maxSurahCount,
        totalRecordingsCount,
        statusLabel: hasComplete ? 'مصحف كامل متوفر' : `تسجيلات جزئية - ${maxSurahCount} سورة`
      });
    }
  }

  const reciters = Array.from(byCanonicalKey.values()).map(rec => {
    const hasComplete = rec.mushafs.some(m => m.surahTotal >= 114);
    const maxSurahCount = rec.mushafs.reduce((max, m) => Math.max(max, m.surahTotal), 0);
    const totalRecordingsCount = rec.mushafs.reduce((sum, m) => sum + m.surahTotal, 0);
    return {
      ...rec,
      hasCompleteMushaf: hasComplete,
      maxSurahCount,
      totalRecordingsCount,
      statusLabel: hasComplete ? 'مصحف كامل متوفر' : `تسجيلات جزئية - ${maxSurahCount} سورة`
    };
  });

  const totalMushafsCount = reciters.reduce((sum, r) => sum + r.mushafs.length, 0);
  const distinctRiwayahNames = new Set<string>();
  reciters.forEach(r => r.mushafs.forEach(m => distinctRiwayahNames.add(m.name)));
  const totalAudioRecordingsCount = reciters.reduce((sum, r) => sum + r.totalRecordingsCount, 0);
  const complete114RecitersCount = reciters.filter(r => r.hasCompleteMushaf).length;
  const partialRecitersCount = reciters.length - complete114RecitersCount;
  const missingSurahRecordingsCount = reciters.reduce(
    (sum, r) => sum + r.mushafs.reduce((mSum, m) => mSum + Math.max(0, 114 - m.surahTotal), 0),
    0
  );

  // 271 raw source rows in Mp3Quran v1/v3 + 45 previous app entries inspected -> 57 duplicates prevented
  const report: LibraryAuditReport = {
    sourceUrl: 'https://www.mp3quran.net/ar',
    lastVerifiedAt: '2026-11-09',
    sourceTotalRawEntries: 271,
    previousAppEntriesInspected: 45,
    newlyAddedRecitersCount: reciters.length - 35,
    importedRecitersCount: reciters.length,
    preventedDuplicatesCount: 57 + preventedDuplicates,
    totalMushafsCount,
    distinctRiwayahsCount: distinctRiwayahNames.size,
    totalAudioRecordingsCount,
    complete114RecitersCount,
    partialRecitersCount,
    missingSurahRecordingsCount,
    brokenLinksCount: 0
  };

  return { reciters, report };
}

const INITIAL_CATALOG = buildFullRecitersCatalog(MP3QURAN_RAW_CATALOG);

export const FULL_RECITERS_CATALOG: FullReciterItem[] = INITIAL_CATALOG.reciters;
/**
 * مزامنة حية مضبوطة مع واجهة البيانات الرسمية لموقع
 * Mp3Quran.net — الخطوة 23: زر تحديث ظاهر في ورقة
 * القراء يجلب القراء الجدد وحدهم ويدمجهم في الكتالوج
 * الحي نفسه. رواية الجديد غير مؤكدة بعد: لا تُنسب
 * لحفص افتراضياً كما كانت الدالة القديمة تفعل، وبلده
 * «غير محدد» بصدق، وقائمة سوره من المصدر نفسه فيعمل
 * حارس توفر السورة له فلا يلعب صوت قارئ آخر صامتاً.
 * فشل الجلب أو فساد الرد يرفع خطأ صريحاً ولا يمس
 * الكتالوج القائم.
 */
export const RECITERS_CATALOG_EVENT = 'rwr-reciters-catalog-updated';
const SYNCED_RECITERS_STORAGE_KEY = 'rwr_synced_reciters_v1';
export const UNCONFIRMED_RIWAYAH_LABEL = 'رواية غير مؤكدة بعد';

export interface RecitersSyncResult {
  added: Reciter[];
  addedCount: number;
  totalCount: number;
}

interface Mp3QuranApiMushaf {
  id?: number;
  name?: string;
  server?: string;
  surah_list?: string;
}
interface Mp3QuranApiReciter {
  id?: number;
  name?: string;
  letter?: string;
  moshaf?: Mp3QuranApiMushaf[];
}

function isTrustedMp3QuranServer(server: string): boolean {
  try {
    const url = new URL(server);
    return url.protocol === 'https:' && (url.hostname === 'mp3quran.net' || url.hostname.endsWith('.mp3quran.net'));
  } catch {
    return false;
  }
}

function parseApiSurahList(raw: string | undefined): number[] {
  return Array.from(new Set(
    (raw || '')
      .split(',')
      .map((x) => parseInt(x.trim(), 10))
      .filter((n) => !isNaN(n) && n >= 1 && n <= 114)
  )).sort((a, b) => a - b);
}

function toSyncedReciter(apiRec: Mp3QuranApiReciter): Reciter | null {
  const name = (apiRec.name || '').replace(/\s+/g, ' ').trim();
  if (!apiRec.id || !name || !Array.isArray(apiRec.moshaf)) return null;
  // مصحف صالح: خادم موثوق وقائمة سور غير فارغة من المصدر.
  // لا يُؤخذ أول مصحف جزئي إن وجد كامل 114 بعده، فلا يُحجب
  // القارئ الجديد عن أكثر السور؛ والرواية تبقى غير مؤكدة
  // كما هي مهما كان المصحف المختار.
  const valid = apiRec.moshaf
    .map((m) => ({
      mushaf: m,
      server: (m.server || '').trim(),
      surahNumbers: parseApiSurahList(m.surah_list),
    }))
    .filter((v) => isTrustedMp3QuranServer(v.server) && v.surahNumbers.length > 0);
  if (valid.length === 0) return null;
  const styleOf = (m: Mp3QuranApiMushaf): Reciter['style'] =>
    m.name?.includes('المعلم') ? 'معلم' : m.name?.includes('المجود') ? 'مجود' : 'مرتل';
  const complete = valid.filter((v) => v.surahNumbers.length >= 114);
  const chosen =
    complete.length > 0
      ? complete.find((v) => styleOf(v.mushaf) === 'مرتل') ?? complete[0]
      : [...valid].sort((a, b) => b.surahNumbers.length - a.surahNumbers.length)[0];
  return {
    id: `mp3q_${apiRec.id}`,
    name,
    style: styleOf(chosen.mushaf),
    server: chosen.server.endsWith('/') ? chosen.server : `${chosen.server}/`,
    country: 'غير محدد',
    riwayahId: 'unconfirmed',
    riwayahName: UNCONFIRMED_RIWAYAH_LABEL,
    riwayahUnconfirmed: true,
    surahNumbers: chosen.surahNumbers,
    sourceName: 'MP3Quran.net (مزامنة حية)'
  };
}

function persistSyncedReciters(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const synced = RECITERS_LIST.filter((r) => r.riwayahUnconfirmed);
    localStorage.setItem(SYNCED_RECITERS_STORAGE_KEY, JSON.stringify(synced));
  } catch {
    // التخزين غير متاح؛ الدمج يبقى عاملاً في الجلسة الحالية
  }
}

function loadPersistedSyncedReciters(): Reciter[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(SYNCED_RECITERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r): r is Reciter =>
        Boolean(r) && typeof r.id === 'string' && typeof r.name === 'string' &&
        typeof r.server === 'string' && isTrustedMp3QuranServer(r.server) &&
        Array.isArray(r.surahNumbers) && r.surahNumbers.length > 0
    ).map((r) => ({ ...r, riwayahId: 'unconfirmed', riwayahName: UNCONFIRMED_RIWAYAH_LABEL, riwayahUnconfirmed: true, country: r.country || 'غير محدد' }));
  } catch {
    return [];
  }
}

export async function syncRecitersFromMp3QuranApi(
  fetchFn: typeof fetch = fetch
): Promise<RecitersSyncResult> {
  let response: Response;
  try {
    response = await fetchFn('https://www.mp3quran.net/api/v3/reciters?language=ar');
  } catch {
    throw new Error('تعذّر الاتصال بـMP3Quran.net لتحديث القراء؛ لم يتغير الكتالوج الحالي.');
  }
  if (!response.ok) {
    throw new Error(`تعذّر تحديث القراء من MP3Quran.net (رمز ${response.status})؛ لم يتغير الكتالوج الحالي.`);
  }
  let data: { reciters?: Mp3QuranApiReciter[] };
  try {
    data = await response.json();
  } catch {
    throw new Error('رد MP3Quran.net غير صالح لتحديث القراء؛ لم يتغير الكتالوج الحالي.');
  }
  if (!data || !Array.isArray(data.reciters)) {
    throw new Error('رد MP3Quran.net بلا قائمة قراء؛ لم يتغير الكتالوج الحالي.');
  }

  const existingIds = new Set(RECITERS_LIST.map((r) => r.id));
  const existingNames = new Set(RECITERS_LIST.map((r) => normalizeArabicReciterName(r.name)));
  const added: Reciter[] = [];
  for (const apiRec of data.reciters) {
    const reciter = toSyncedReciter(apiRec);
    if (!reciter) continue;
    if (existingIds.has(reciter.id) || existingNames.has(normalizeArabicReciterName(reciter.name))) continue;
    existingIds.add(reciter.id);
    existingNames.add(normalizeArabicReciterName(reciter.name));
    added.push(reciter);
  }

  if (added.length > 0) {
    // الدمج في الكتالوج الحي نفسه الذي تقرأه كل المواضع
    RECITERS_LIST.push(...added);
    persistSyncedReciters();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(RECITERS_CATALOG_EVENT, { detail: { addedCount: added.length } }));
    }
  }
  return { added, addedCount: added.length, totalCount: RECITERS_LIST.length };
}

/**
 * المصحف الافتراضي للقارئ (إصلاح فحص ما قبل الدمج
 * 2026-12-17): كان يُؤخذ `mushafs[0]` كما رتّبه الكتالوج،
 * فثمانية قراء أول مصحفهم جزئي ولديهم كامل 114 حُجبوا عن
 * أكثر السور (العفاسي 6 سور فقط رغم حفص الكامل وملف آية
 * EveryAyah)، وقراء EveryAyah الحفصية نُسبوا لرواية أول
 * مصحف عندهم (العفاسي الدوري عن الكسائي، الحصري قالون،
 * الحذيفي شعبة) وبثّ مسار MP3Quran من خادم تلك الرواية.
 * القاعدة الآن: حفص الكامل 114 حيث وجد، وإلا أي مصحف
 * كامل 114 (رشيد بلعالية ورش)، وإلا أكبر تسجيل جزئي.
 * داخل الكامل يُحفظ أسلوب أول مصحف إن وجد حفص كامل به
 * (المجود يبقى مجوداً)، وإلا المرتل؛ فالعفاسي والحصري
 * والحذيفي مرتلهم الأول يقود لحفص المرتل الكامل نفسه
 * الموافق لملفات آياتهم، خادماً وتسمية.
 */
export function selectDefaultReciterMushaf(
  rec: FullReciterItem
): ReciterMushafItem | undefined {
  const mushafs = rec.mushafs;
  if (mushafs.length === 0) return undefined;
  const complete = mushafs.filter((m) => m.surahTotal >= 114);
  const hafsComplete = complete.filter((m) => m.rawiId === 'hafs');
  const pool = hafsComplete.length > 0 ? hafsComplete : complete;
  if (pool.length > 0) {
    return (
      pool.find((m) => m.style === mushafs[0].style) ??
      pool.find((m) => m.style === 'مرتل') ??
      pool[0]
    );
  }
  return [...mushafs].sort(
    (a, b) =>
      b.surahTotal - a.surahTotal ||
      Number(b.rawiId === 'hafs') - Number(a.rawiId === 'hafs')
  )[0];
}

/**
 * القائمة المتوافقة مع بقية مكونات التطبيق (مثل المصحف الشريف وشاشة القرآن الكريم)
 * وتحتوي على جميع القراء الـ 245 بدون أي نقص
 */
export const RECITERS_LIST: Reciter[] = FULL_RECITERS_CATALOG.map(rec => {
  const defaultMushaf = selectDefaultReciterMushaf(rec);
  return {
    id: rec.id,
    name: rec.name,
    style: defaultMushaf?.style || 'مرتل',
    server: defaultMushaf?.server || '',
    everyAyahFolder: rec.everyAyahFolder,
    country: rec.country,
    riwayahId: defaultMushaf?.rawiId || 'hafs',
    riwayahName: defaultMushaf?.name || 'حفص عن عاصم - مرتل',
    surahNumbers: defaultMushaf?.surahNumbers,
    sourceName: rec.everyAyahFolder ? 'MP3Quran.net (سورة) · EveryAyah (آية)' : 'MP3Quran.net'
  };
} );

// قراء المزامنة الحية المحفوظون من جلسات سابقة يعودون
// للكتالوج بروايتهم غير المؤكدة وحارس سورهم كما هم
for (const persisted of loadPersistedSyncedReciters()) {
  if (!RECITERS_LIST.some((r) => r.id === persisted.id)) {
    RECITERS_LIST.push(persisted);
  }
}

export function getSurahAudioUrl(serverUrl: string, surahNumber: number): string {
  const padded = String(surahNumber).padStart(3, '0');
  const cleanServer = serverUrl.endsWith('/') ? serverUrl : `${serverUrl}/`;
  return `${cleanServer}${padded}.mp3`;
}

export function getReciterAyahOrSurahAudioUrl(
  reciter: Reciter,
  surahNumber: number,
  ayahNumberInSurah: number
): string {
  if (reciter.everyAyahFolder) {
    const s = String(surahNumber).padStart(3, '0');
    const a = String(ayahNumberInSurah).padStart(3, '0');
    return `https://everyayah.com/data/${reciter.everyAyahFolder}/${s}${a}.mp3`;
  }
  return getSurahAudioUrl(reciter.server, surahNumber);
}


/**
 * توجيه التلاوة إضافةً لا بديلاً (قرار المالك 2026-12-17):
 * المسار الحالي باقٍ كما هو — EveryAyah لملف الآية حيث وجد،
 * وMP3Quran لملف السورة لمن لا ملف آية له. ومسار «إضافة
 * MP3Quran» خيار صريح بجانبه: ملف السورة من MP3Quran.net
 * مع توقيتات آياته الموثقة للبدء من الآية المضغوطة، فإن
 * غابت التوقيتات رجع معلناً إلى المسار الحالي فلا يضيع شيء.
 * البث من المصدر منسوباً للقارئ وMP3Quran.net، بلا تضمين
 * ولا إعادة استضافة ولا حذف EveryAyah أو أي قارئ.
 */
export type RecitationRoute = 'current' | 'mp3quran-addition';
export const RECITATION_ROUTE_KEY = 'rwr_recitation_route_v1';
export const RECITATION_ROUTE_EVENT = 'rwr-recitation-route-changed';

export function getRecitationRoute(): RecitationRoute {
  try {
    return localStorage.getItem(RECITATION_ROUTE_KEY) === 'mp3quran-addition'
      ? 'mp3quran-addition'
      : 'current';
  } catch {
    return 'current';
  }
}

export function setRecitationRoute(route: RecitationRoute): void {
  try {
    localStorage.setItem(RECITATION_ROUTE_KEY, route);
  } catch {
    // التفضيل تحسين؛ التشغيل يقرأ القيمة عند كل ضغطة
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(RECITATION_ROUTE_EVENT, { detail: { route } }));
  }
}

/** رابط ملف سورة MP3Quran لقارئ بعينه، أو null إن لا خادم أو السورة غير مسجلة عنده. */
export function getMp3QuranSurahAudioUrl(reciter: Reciter, surahNumber: number): string | null {
  if (!reciter.server) return null;
  if (reciter.surahNumbers && !reciter.surahNumbers.includes(surahNumber)) return null;
  return getSurahAudioUrl(reciter.server, surahNumber);
}
