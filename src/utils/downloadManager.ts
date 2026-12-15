/**
 * إدارة حزم العمل دون إنترنت (الخطوة 21).
 *
 * لا محاكاة هنا: حالة كل حزمة تُفحص من Cache Storage فعلياً، والتنزيل
 * يجلب الملفات ويتحقق منها ثم يخزنها في الكاش نفسه الذي تقرأ منه
 * الخدمات. لا يبدأ أي تنزيل إلا بفعل صريح من المستخدم بعد بيان الحجم.
 * التلاوات الخارجية غير المرخصة للتخزين تبقى بثاً ولا تدخل أي حزمة.
 */
import { gunzipSync } from 'fflate';
import { AZKAR_DATA } from '../data/azkar';
import duasData from '../../data/duas.json';
import asmaData from '../../data/asma-allah.json';
import {
  LICENSED_HADITH_ASSEMBLED_SHA256,
  LICENSED_HADITH_CACHE_NAME,
  LICENSED_HADITH_PACK_PARTS,
  licensedHadithPackUrl,
  licensedHadithPackUrls,
} from '../services/licensedHadithService';
import {
  deleteRepoDataCache,
  fetchRepoData,
  matchRepoDataCache,
  repoDataUrl,
} from '../services/repoDataSource';

export { LICENSED_HADITH_CACHE_NAME };

/** إعلان صريح يظهر مع كل حزمة متون حديث مرخصة قبل التنزيل وبعده */
export const HADITH_PACK_NOTICE =
  'هذه الحزمة متون مرخصة بترقيم مصدرها بلا أبواب ولا درجات، وليست بديلاً مطابقاً لكتب التطبيق الحالية الباقية كما هي دون حذف. الدرجات والأبواب بانتظار إذن أصحابها أو مصدر مرخّص، والبنية جاهزة لإضافتها لاحقاً دون إعادة بناء. النسبة: Sanadset 650K (Mghari وBouras وEl Hibaoui)، DOI: 10.17632/5xth87zwb5.5، الإصدار 5، CC BY 4.0؛ والنسائي الصغرى من Open-Hadith-Data بترخيص ODbL 1.0 + DbCL 1.0 مع المشاركة بالمثل. التغييرات: استخراج الكتاب وحده وحذف وسوم المصدر دون تغيير لفظ أي حديث.';

export type AppConnectivityMode = 'online' | 'offline' | 'auto';
export type ConnectivityMode = AppConnectivityMode;

export type OfflinePackCategory = 'quran' | 'tafsir' | 'adhkar' | 'tafsir-center' | 'hadith-licensed';

export interface OfflinePackAsset {
  url: string;
  sha256?: string;
  /**
   * b64-gz-json-part: جزء نصي من ملف .json.gz.b64 مقسم لضخامته
   * (مسند أحمد)، لا يُفك وحده؛ تُجمع الأجزاء بترتيب assets ويُتحقق
   * من بصمة الكل assembledSha256 ومن فكّ المجموع بعد اكتمال التنزيل.
   */
  kind: 'binary' | 'json' | 'b64-gz-json' | 'b64-gz-json-part';
}

export interface OfflinePack {
  id: string;
  title: string;
  description: string;
  category: OfflinePackCategory;
  /** الحجم الدقيق لمجموع ملفات الحزمة كما في المستودع */
  sizeBytes: number;
  assets: OfflinePackAsset[];
  cacheName: string;
  /** مضمنة في كود التطبيق نفسه، فلا ملف منفصلاً يُنزَّل */
  bundled?: boolean;
  /** إعلان مصدر وترخيص يظهر للمستخدم مع الحزمة */
  notice?: string;
  /** لا تُحذف: جزء من التثبيت الأساسي أو من كود التطبيق */
  essential?: boolean;
  /**
   * بصمة SHA-256 للملف الكامل بعد جمع أجزائه بترتيب assets، للحزم
   * المقسمة أجزاءً (مسند أحمد). يُتحقق منها ومن فكّ المجموع
   * base64/gzip/JSON قبل إعلان اكتمال التنزيل.
   */
  assembledSha256?: string;
}

export interface OfflinePackStatus {
  pack: OfflinePack;
  state: 'bundled' | 'complete' | 'partial' | 'missing' | 'unavailable';
  cachedFiles: number;
  totalFiles: number;
  progress: number;
  downloadDate?: string;
}

export interface DownloadItem {
  id: string;
  title: string;
  category: string;
  sizeBytes: number;
  sizeFormatted: string;
  progress: number;
  isCompleted: boolean;
  downloadDate?: string;
  url?: string;
}

export const OFFLINE_PACK_CACHE_NAME = 'rooh-offline-packs-v1';
export const TAFSIR_CENTER_CACHE_NAME = 'rooh-wa-rayhan-tafsir-center-v2';

const TAFSIR_CENTER_BASE_URL = repoDataUrl('data/tafsir');

const STORAGE_KEYS = {
  CONNECTIVITY_MODE: 'rwr_connectivity_mode_v1',
  PACK_STATE: 'rwr_offline_packs_state_v2',
  LEGACY_DOWNLOADED_ITEMS: 'rwr_downloaded_items_v1',
};

function centerAssets(source: string): OfflinePackAsset[] {
  if (source === 'asbab') {
    return [{ url: `${TAFSIR_CENTER_BASE_URL}/asbab/all.json.gz.b64`, kind: 'b64-gz-json' }];
  }
  return Array.from({ length: 114 }, (_, i) => ({
    url: `${TAFSIR_CENTER_BASE_URL}/${source}/${i + 1}.json.gz.b64`,
    kind: 'b64-gz-json' as const,
  }));
}

/**
 * الأحجام دقيقة من ملفات المستودع بتاريخ 2026-12-15:
 * quran.json ‏1,648,564 + surahs.json ‏36,970 + الخط 87,760؛
 * الميسر 4,443,409؛ الأذكار والأدعية والأسماء مضمنة في الكود
 * (azkar.ts ‏65,715 + duas.json ‏82,009 + asma-allah.json ‏55,926)؛
 * ملفات مركز تفسير 685 ملفاً مجموعها 31,547,741 بايت.
 */
export const OFFLINE_PACKS: OfflinePack[] = [
  {
    id: 'quran-font-core',
    title: 'نص القرآن وفهرس السور وخط المصحف',
    description: 'يُثبَّت مع التطبيق من أول تشغيل ويُتحقق من بصمته SHA-256',
    category: 'quran',
    sizeBytes: 1648564 + 36970 + 87760,
    cacheName: OFFLINE_PACK_CACHE_NAME,
    essential: true,
    assets: [
      {
        url: '/data/quran.json',
        kind: 'json',
        sha256: 'b14e2a13eee81499f32f6b878d1f12d7c8a49fdec1b0eb864684f1f932fd843a',
      },
      {
        url: '/data/surahs.json',
        kind: 'json',
        sha256: '96223975e0df61975110d3d7a95eb2b998da332775448e5ffd61be02a10c8ab2',
      },
      {
        url: '/fonts/UthmanicHafs1Ver18.woff2',
        kind: 'binary',
        sha256: '8c00e7a7d5f773bcfb1642fdcfba505dbd81975fef39f14718827a32d075020c',
      },
    ],
  },
  {
    id: 'tafsir-muyassar',
    title: 'التفسير الميسر (604 صفحات)',
    description: 'ملف واحد مستخرج من قاعدة مركز تفسير المرخّصة CC BY 4.0، يُتحقق من بصمته SHA-256 قبل تخزينه',
    category: 'tafsir',
    sizeBytes: 4443409,
    cacheName: OFFLINE_PACK_CACHE_NAME,
    assets: [
      {
        url: '/data/tafsir-by-page.json',
        kind: 'json',
        sha256: '02f2691e82d316c0f5725e6d28663d36a2c440f339fa4e67c3fbe29691cedf89',
      },
    ],
  },
  {
    id: 'adhkar-duas-names',
    title: 'الأذكار والأدعية وأسماء الله الحسنى',
    description: 'مضمنة في كود التطبيق نفسه (94 ذكراً و123 دعاءً و99 اسماً)، فلا تنزيل منفصلاً لها',
    category: 'adhkar',
    sizeBytes: 65715 + 82009 + 55926,
    cacheName: OFFLINE_PACK_CACHE_NAME,
    bundled: true,
    essential: true,
    assets: [],
  },
  {
    id: 'center-saadi',
    title: 'تفسير السعدي — مركز تفسير',
    description: '114 ملفاً، بترخيص CC BY 4.0 مع النسبة لمركز تفسير',
    category: 'tafsir-center',
    sizeBytes: 2906144,
    cacheName: TAFSIR_CENTER_CACHE_NAME,
    assets: centerAssets('saadi'),
  },
  {
    id: 'center-ibnkathir',
    title: 'تفسير ابن كثير — مركز تفسير',
    description: '114 ملفاً، بترخيص CC BY 4.0 مع النسبة لمركز تفسير',
    category: 'tafsir-center',
    sizeBytes: 7311638,
    cacheName: TAFSIR_CENTER_CACHE_NAME,
    assets: centerAssets('ibnkathir'),
  },
  {
    id: 'center-tabari',
    title: 'تفسير الطبري — مركز تفسير',
    description: '114 ملفاً، بترخيص CC BY 4.0 مع النسبة لمركز تفسير',
    category: 'tafsir-center',
    sizeBytes: 11819922,
    cacheName: TAFSIR_CENTER_CACHE_NAME,
    assets: centerAssets('tabari'),
  },
  {
    id: 'center-baghawi',
    title: 'تفسير البغوي — مركز تفسير',
    description: '114 ملفاً، بترخيص CC BY 4.0 مع النسبة لمركز تفسير',
    category: 'tafsir-center',
    sizeBytes: 4673204,
    cacheName: TAFSIR_CENTER_CACHE_NAME,
    assets: centerAssets('baghawi'),
  },
  {
    id: 'center-irab',
    title: 'إعراب الآيات — مركز تفسير',
    description: '114 ملفاً، بترخيص CC BY 4.0 مع النسبة لمركز تفسير',
    category: 'tafsir-center',
    sizeBytes: 2542186,
    cacheName: TAFSIR_CENTER_CACHE_NAME,
    assets: centerAssets('irab'),
  },
  {
    id: 'center-words',
    title: 'معاني الكلمات — مركز تفسير',
    description: '114 ملفاً، بترخيص CC BY 4.0 مع النسبة لمركز تفسير',
    category: 'tafsir-center',
    sizeBytes: 2096578,
    cacheName: TAFSIR_CENTER_CACHE_NAME,
    assets: centerAssets('words'),
  },
  {
    id: 'center-asbab',
    title: 'أسباب النزول — مركز تفسير',
    description: 'ملف واحد (201 آية)، بترخيص CC BY 4.0 مع النسبة لمركز تفسير',
    category: 'tafsir-center',
    sizeBytes: 198069,
    cacheName: TAFSIR_CENTER_CACHE_NAME,
    assets: centerAssets('asbab'),
  },
  {
    id: 'hadith-bukhari',
    title: 'متون صحيح البخاري — حزمة مرخصة',
    description: '6,977 حديثاً من Sanadset 650K بترخيص CC BY 4.0، بترقيم المصدر بلا أبواب ولا درجات',
    category: 'hadith-licensed',
    sizeBytes: 2136045,
    cacheName: LICENSED_HADITH_CACHE_NAME,
    notice: HADITH_PACK_NOTICE,
    assets: [{ url: licensedHadithPackUrl('bukhari'), kind: 'b64-gz-json', sha256: '7edcbbbd1f60434f01f3a964a01c7075051af50e7e9564ae00bae47d542bab14' }],
  },
  {
    id: 'hadith-muslim',
    title: 'متون صحيح مسلم — حزمة مرخصة',
    description: '5,348 حديثاً من Sanadset 650K بترخيص CC BY 4.0، بترقيم المصدر بلا أبواب ولا درجات',
    category: 'hadith-licensed',
    sizeBytes: 1750624,
    cacheName: LICENSED_HADITH_CACHE_NAME,
    notice: HADITH_PACK_NOTICE,
    assets: [{ url: licensedHadithPackUrl('muslim'), kind: 'b64-gz-json', sha256: '0cffc23e5d181023d33a2d90418fb263ed53812c98e5146b7557a2c3eb8bfbdd' }],
  },
  {
    id: 'hadith-abu-dawud',
    title: 'متون سنن أبي داود — حزمة مرخصة',
    description: '4,569 حديثاً من Sanadset 650K بترخيص CC BY 4.0، بترقيم المصدر بلا أبواب ولا درجات',
    category: 'hadith-licensed',
    sizeBytes: 1342791,
    cacheName: LICENSED_HADITH_CACHE_NAME,
    notice: HADITH_PACK_NOTICE,
    assets: [{ url: licensedHadithPackUrl('abu-dawud'), kind: 'b64-gz-json', sha256: 'da57945007b2dfa65d9a32eb0d198407d9d6abf85eb9d50e3b1e515eaaec4f04' }],
  },
  {
    id: 'hadith-tirmidhi',
    title: 'متون جامع الترمذي — حزمة مرخصة',
    description: '3,814 حديثاً من Sanadset 650K بترخيص CC BY 4.0، بترقيم المصدر بلا أبواب ولا درجات',
    category: 'hadith-licensed',
    sizeBytes: 1322208,
    cacheName: LICENSED_HADITH_CACHE_NAME,
    notice: HADITH_PACK_NOTICE,
    assets: [{ url: licensedHadithPackUrl('tirmidhi'), kind: 'b64-gz-json', sha256: '65138496f79d0c35b54a647eb174cb46f25a529a4b5ef5d95d127bec19994fa8' }],
  },
  {
    id: 'hadith-nasai',
    title: 'متون سنن النسائي الصغرى — حزمة مرخصة',
    description: '5,662 حديثاً من Open-Hadith-Data بترخيص ODbL 1.0 + DbCL 1.0، بترقيم المصدر بلا أبواب ولا درجات',
    category: 'hadith-licensed',
    sizeBytes: 715557,
    cacheName: LICENSED_HADITH_CACHE_NAME,
    notice: HADITH_PACK_NOTICE,
    assets: [{ url: licensedHadithPackUrl('nasai'), kind: 'b64-gz-json', sha256: '6207910b2ba13ec10cb464b68c7643e7f0578873e34da998cd712fd1a8a88686' }],
  },
  {
    id: 'hadith-ibn-majah',
    title: 'متون سنن ابن ماجه — حزمة مرخصة',
    description: '4,336 حديثاً من Sanadset 650K بترخيص CC BY 4.0، بترقيم المصدر بلا أبواب ولا درجات',
    category: 'hadith-licensed',
    sizeBytes: 935072,
    cacheName: LICENSED_HADITH_CACHE_NAME,
    notice: HADITH_PACK_NOTICE,
    assets: [{ url: licensedHadithPackUrl('ibn-majah'), kind: 'b64-gz-json', sha256: 'a6c8b4e3bb4f2d02a3fc0582ce5a6628086896127174a1af5689c8ea27be0e65' }],
  },
  {
    id: 'hadith-malik',
    title: 'متون موطأ مالك — حزمة مرخصة',
    description: '1,820 حديثاً من Sanadset 650K بترخيص CC BY 4.0، بترقيم المصدر بلا أبواب ولا درجات',
    category: 'hadith-licensed',
    sizeBytes: 488792,
    cacheName: LICENSED_HADITH_CACHE_NAME,
    notice: HADITH_PACK_NOTICE,
    assets: [{ url: licensedHadithPackUrl('malik'), kind: 'b64-gz-json', sha256: 'ddb35b33610c3dfdde0ee99e22d818cb0d7acd4f21d4dd9bfa89231e38a2cbd9' }],
  },
  {
    id: 'hadith-ahmad',
    title: 'متون مسند أحمد — حزمة مرخصة',
    description: '26,927 حديثاً من Sanadset 650K بترخيص CC BY 4.0، بترقيم المصدر بلا أبواب ولا درجات، في ثمانية أجزاء تُجمع ويُتحقق من بصمة الكل',
    category: 'hadith-licensed',
    sizeBytes: 6293510,
    cacheName: LICENSED_HADITH_CACHE_NAME,
    notice: HADITH_PACK_NOTICE,
    assembledSha256: LICENSED_HADITH_ASSEMBLED_SHA256.ahmad,
    assets: (LICENSED_HADITH_PACK_PARTS.ahmad ?? []).map((part, index) => ({
      url: licensedHadithPackUrls('ahmad')[index],
      kind: 'b64-gz-json-part' as const,
      sha256: part.sha256,
    })),
  },
];

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} بايت`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} كيلوبايت`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} ميجابايت`;
}

export function getConnectivityMode(): AppConnectivityMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.CONNECTIVITY_MODE);
    return saved === 'online' || saved === 'offline' || saved === 'auto'
      ? saved
      : 'auto';
  } catch {
    return 'auto';
  }
}

/**
 * نطاق العمل دون إنترنت بدقة (الخطوة 4 من إصلاح موانع الدمج،
 * 2026-12-15): ما يعمل بعد أول فتح وتثبيت القشرة، وما يعمل
 * للحزم المنزّلة فقط، وما يحتاج اتصالاً ويعلن ذلك. هذا هو
 * الوعد المعلن للمستخدم في الإعدادات حرفياً، بلا تعميم.
 */
export const OFFLINE_SCOPE_ROWS: {feature: string; state: string}[] = [
  {feature: 'قراءة القرآن وصفحات المصحف والفهرس', state: 'تعمل دون إنترنت بعد أول فتح'},
  {feature: 'آخر صفحة وعلامات القراءة والبحث القرآني المحلي', state: 'تعمل دون إنترنت'},
  {feature: 'الأذكار والأدعية وأسماء الله الحسنى ومواقيت الصلاة والقبلة', state: 'تعمل دون إنترنت، مضمنة أو محسوبة محلياً'},
  {feature: 'الحديث والتفسير', state: 'للحزم المنزّلة على جهازك فقط'},
  {feature: 'القرطبي والمحتوى الخارجي', state: 'يحتاج اتصالاً ويعلن ذلك عند غيابه'},
  {feature: 'التلاوات الصوتية', state: 'بث يحتاج اتصالاً، عدا ما خُزّن على جهازك'},
  {feature: 'الأذان', state: 'الصوت المنزّل على جهازك يعمل، وحقوق التسجيلات غير موثقة بعد'},
  {feature: 'تحديث التطبيق والمحتوى وتنزيل حزم جديدة', state: 'يحتاج اتصالاً'},
];

export function setConnectivityMode(mode: AppConnectivityMode): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEYS.CONNECTIVITY_MODE, mode);
  } catch {}
  window.dispatchEvent(new CustomEvent('rwr-connectivity-mode-changed', { detail: mode }));
}

interface StoredPackState {
  cachedFiles: number;
  totalFiles: number;
  complete: boolean;
  downloadDate?: string;
}

function readStoredState(): Record<string, StoredPackState> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PACK_STATE);
    return raw ? (JSON.parse(raw) as Record<string, StoredPackState>) : {};
  } catch {
    return {};
  }
}

function writeStoredState(state: Record<string, StoredPackState>): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PACK_STATE, JSON.stringify(state));
  } catch {}
}

function bundledCountsOk(): boolean {
  const duas = (duasData as { duas?: unknown[] }).duas;
  const names = (asmaData as { names?: unknown[] }).names;
  return AZKAR_DATA.length === 94 && Array.isArray(duas) && duas.length === 123 &&
    Array.isArray(names) && names.length === 99;
}

/** فحص حالة كل حزمة من الكاش فعلياً، لا من سجل محلي وحده. */
export async function getOfflinePackStatuses(): Promise<OfflinePackStatus[]> {
  const stored = readStoredState();
  const nextStored: Record<string, StoredPackState> = {};
  const statuses: OfflinePackStatus[] = [];

  for (const pack of OFFLINE_PACKS) {
    if (pack.bundled) {
      const ok = bundledCountsOk();
      statuses.push({
        pack,
        state: ok ? 'bundled' : 'unavailable',
        cachedFiles: ok ? 1 : 0,
        totalFiles: 1,
        progress: ok ? 100 : 0,
        downloadDate: 'مضمنة في التطبيق',
      });
      nextStored[pack.id] = { cachedFiles: ok ? 1 : 0, totalFiles: 1, complete: ok };
      continue;
    }

    let cachedFiles = 0;
    let cacheAvailable = typeof window !== 'undefined' && 'caches' in window;
    if (cacheAvailable) {
      try {
        for (const asset of pack.assets) {
          // الحزم الأساسية قد تكون في كاش التثبيت، وحزم المركز في كاشها
          const packCache = await window.caches.open(pack.cacheName);
          let hit = await matchRepoDataCache(packCache, asset.url);
          if ((!hit || !hit.ok) && pack.cacheName === OFFLINE_PACK_CACHE_NAME) {
            // الحزم الأساسية قد تكون في كاش التثبيت لا كاش الحزم
            hit = await window.caches.match(asset.url);
          }
          if (hit && hit.ok) {
            // حزمة الميسر لا تُحسب مكتملة بنسخة سابقة لاستبدال مصدره:
            // بصمة المخزن يجب أن تطابق بصمة الملف المرخّص الحالي
            if (pack.id === 'tafsir-muyassar' && asset.sha256) {
              const bytes = new Uint8Array(await hit.clone().arrayBuffer());
              if ((await sha256Hex(bytes)) === asset.sha256) cachedFiles += 1;
            } else {
              cachedFiles += 1;
            }
          }
        }
      } catch {
        cacheAvailable = false;
      }
    }

    const totalFiles = pack.assets.length;
    const complete = cacheAvailable && cachedFiles === totalFiles;
    statuses.push({
      pack,
      state: !cacheAvailable
        ? 'unavailable'
        : complete
          ? 'complete'
          : cachedFiles > 0
            ? 'partial'
            : 'missing',
      cachedFiles,
      totalFiles,
      progress: totalFiles ? Math.round((cachedFiles / totalFiles) * 100) : 0,
      downloadDate: stored[pack.id]?.downloadDate,
    });
    nextStored[pack.id] = {
      cachedFiles,
      totalFiles,
      complete,
      downloadDate: stored[pack.id]?.downloadDate,
    };
  }

  writeStoredState(nextStored);
  return statuses;
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function validateAsset(asset: OfflinePackAsset, bytes: Uint8Array): void {
  if (bytes.byteLength === 0) throw new Error(`ملف فارغ: ${asset.url}`);
  if (asset.kind === 'json') {
    JSON.parse(new TextDecoder().decode(bytes));
  } else if (asset.kind === 'b64-gz-json') {
    const binary = atob(new TextDecoder().decode(bytes).replace(/\s+/g, ''));
    const gz = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) gz[i] = binary.charCodeAt(i);
    JSON.parse(new TextDecoder().decode(gunzipSync(gz)));
  } else if (asset.kind === 'b64-gz-json-part') {
    // جزء من ملف مقسم: لا يُفك وحده، ويُتحقق من بصمته عند الجلب ومن
    // بصمة الكل وفكّه بعد الجمع. هنا سلامة حروف base64 فقط.
    if (!/^[A-Za-z0-9+/=\s]+$/.test(new TextDecoder().decode(bytes))) {
      throw new Error(`جزء حزمة غير سليم: ${asset.url}`);
    }
  }
}

/**
 * التحقق من حزمة مقسمة بعد تنزيل أجزائها: جمعها من الكاش بترتيب
 * assets، ومطابقة بصمة SHA-256 للكل، وفكّ المجموع base64/gzip
 * وتحليل JSON. أي نقص أو تبديل أجزاء يفشل هنا فلا تُعلن مكتملة.
 */
async function verifyAssembledPack(pack: OfflinePack, cache: Cache): Promise<void> {
  if (!pack.assembledSha256) return;
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (const asset of pack.assets) {
    const hit = await matchRepoDataCache(cache, asset.url);
    if (!hit || !hit.ok) throw new Error(`جزء مفقود من الكاش: ${asset.url}`);
    const bytes = new Uint8Array(await hit.arrayBuffer());
    chunks.push(bytes);
    total += bytes.byteLength;
  }
  const assembled = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    assembled.set(chunk, offset);
    offset += chunk.byteLength;
  }
  if ((await sha256Hex(assembled)) !== pack.assembledSha256) {
    throw new Error(`بصمة حزمة «${pack.title}» الكاملة بعد جمع أجزائها غير مطابقة`);
  }
  validateAsset({ url: pack.assets[0]?.url ?? pack.id, kind: 'b64-gz-json' }, assembled);
}

/**
 * تنزيل حزمة حقيقي: جلب كل ملف، التحقق من بصمته إن وجدت ومن سلامة
 * فكّه، ثم تخزينه في الكاش الذي تقرأ منه الخدمة. التقدم بالبايتات
 * الفعلية المستلمة مقابل الحجم الدقيق المعلن.
 */
export async function downloadOfflinePack(
  packId: string,
  onProgress?: (percent: number, doneFiles: number, totalFiles: number) => void,
  signal?: AbortSignal
): Promise<OfflinePackStatus> {
  const pack = OFFLINE_PACKS.find((p) => p.id === packId);
  if (!pack) throw new Error(`حزمة غير معروفة: ${packId}`);
  if (pack.bundled) {
    const statuses = await getOfflinePackStatuses();
    return statuses.find((s) => s.pack.id === packId)!;
  }
  if (typeof window === 'undefined' || !('caches' in window)) {
    throw new Error('التخزين دون إنترنت غير متاح في هذا المتصفح');
  }
  if (getConnectivityMode() === 'offline') {
    throw new Error(
      'وضع دون إنترنت مفعّل؛ عطّله مؤقتاً لتنزيل حزمة جديدة، فالتنزيل يحتاج اتصالاً'
    );
  }

  const targetPack = pack;
  const cache = await window.caches.open(targetPack.cacheName);
  let doneFiles = 0;
  let receivedBytes = 0;
  const queue = [...pack.assets];
  const errors: string[] = [];

  async function worker(): Promise<void> {
    for (;;) {
      const asset = queue.shift();
      if (!asset) return;
      try {
        const bytes = new Uint8Array(
          await fetchRepoData(asset.url, (response) => response.arrayBuffer(), {
            cache: 'no-store',
            signal,
            label: `حزمة «${targetPack.title}»`,
          })
        );
        if (asset.sha256) {
          const actual = await sha256Hex(bytes);
          if (actual !== asset.sha256) {
            throw new Error(`بصمة غير مطابقة لـ ${asset.url}`);
          }
        }
        validateAsset(asset, bytes);
        await cache.put(
          asset.url,
          new Response(bytes as BufferSource, {
            status: 200,
            headers: {
              'Content-Type': asset.url.endsWith('.woff2')
                ? 'font/woff2'
                : asset.kind === 'b64-gz-json' || asset.kind === 'b64-gz-json-part'
                  ? 'text/plain; charset=utf-8'
                  : 'application/json; charset=utf-8',
            },
          })
        );
        receivedBytes += bytes.byteLength;
      } catch (err) {
        if (signal?.aborted) throw err;
        errors.push(`${asset.url}: ${err instanceof Error ? err.message : String(err)}`);
      }
      doneFiles += 1;
      const percent = doneFiles >= targetPack.assets.length
        ? 100
        : Math.min(99, Math.floor((receivedBytes / targetPack.sizeBytes) * 100));
      onProgress?.(percent, doneFiles, targetPack.assets.length);
    }
  }

  const workers = Array.from({ length: Math.min(6, pack.assets.length) }, () => worker());
  await Promise.all(workers);

  if (errors.length === 0) {
    try {
      await verifyAssembledPack(targetPack, cache);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  const statuses = await getOfflinePackStatuses();
  const status = statuses.find((s) => s.pack.id === packId)!;
  if (errors.length > 0 || status.state !== 'complete') {
    throw new Error(
      `لم يكتمل تنزيل «${pack.title}»: ${status.cachedFiles}/${status.totalFiles} ملفاً في الكاش` +
        (errors.length ? ` — أول خطأ: ${errors[0]}` : '')
    );
  }

  const stored = readStoredState();
  stored[packId] = {
    cachedFiles: status.cachedFiles,
    totalFiles: status.totalFiles,
    complete: true,
    downloadDate: new Date().toLocaleDateString('ar-SA'),
  };
  writeStoredState(stored);
  onProgress?.(100, status.totalFiles, status.totalFiles);
  return { ...status, downloadDate: stored[packId].downloadDate };
}

/** حذف ملفات حزمة من كاشها فعلاً. الأساسية والمضمنة لا تُحذف. */
export async function removeOfflinePack(packId: string): Promise<OfflinePackStatus> {
  const pack = OFFLINE_PACKS.find((p) => p.id === packId);
  if (!pack) throw new Error(`حزمة غير معروفة: ${packId}`);
  if (pack.essential || pack.bundled) {
    throw new Error('هذه الحزمة أساسية ولا تُحذف');
  }
  if (typeof window !== 'undefined' && 'caches' in window) {
    const targetPack = pack;
  const cache = await window.caches.open(targetPack.cacheName);
    for (const asset of pack.assets) {
      await deleteRepoDataCache(cache, asset.url);
    }
  }
  const stored = readStoredState();
  delete stored[packId];
  writeStoredState(stored);
  const statuses = await getOfflinePackStatuses();
  return statuses.find((s) => s.pack.id === packId)!;
}

/** قائمة متوافقة مع المستهلكين القدامى، من حالة موثقة لا افتراضية. */
export function getDownloadedItems(): DownloadItem[] {
  const stored = readStoredState();
  return OFFLINE_PACKS.map((pack) => {
    const s = stored[pack.id];
    const complete = pack.bundled ? bundledCountsOk() : Boolean(s?.complete);
    return {
      id: pack.id,
      title: pack.title,
      category: pack.category,
      sizeBytes: pack.sizeBytes,
      sizeFormatted: formatBytes(pack.sizeBytes),
      progress: complete
        ? 100
        : s && s.totalFiles
          ? Math.round((s.cachedFiles / s.totalFiles) * 100)
          : 0,
      isCompleted: complete,
      downloadDate: pack.bundled ? 'مضمنة في التطبيق' : s?.downloadDate,
    };
  });
}

export function calculateTotalStorageBytes(): { bytes: number; formatted: string } {
  const bytes = getDownloadedItems()
    .filter((i) => i.isCompleted)
    .reduce((sum, item) => sum + item.sizeBytes, 0);
  return { bytes, formatted: formatBytes(bytes) };
}

export function calculateStorageUsage(): { usedMB: number; maxMB: number; percent: number } {
  const { bytes } = calculateTotalStorageBytes();
  const usedMB = bytes / (1024 * 1024);
  // لا سقف مختلق: الحصة الفعلية من navigator.storage.estimate في الواجهة
  return { usedMB, maxMB: 0, percent: 0 };
}

export async function getStorageEstimate(): Promise<{ usage: number; quota: number } | null> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      return { usage: est.usage ?? 0, quota: est.quota ?? 0 };
    }
  } catch {}
  return null;
}

/**
 * تفريغ حقيقي: حذف حزم التنزيل الاختيارية من الكاش (الميسر ومركز
 * تفسير وحزم متون الحديث المرخصة) دون المساس بالمصحف والخط الأساسيين ولا ببيانات المستخدم.
 */
export async function clearDownloadedData(): Promise<void> {
  if (typeof window !== 'undefined' && 'caches' in window) {
    await window.caches.delete(TAFSIR_CENTER_CACHE_NAME);
    await window.caches.delete(LICENSED_HADITH_CACHE_NAME);
    const offlineCache = await window.caches.open(OFFLINE_PACK_CACHE_NAME);
    await offlineCache.delete('/data/tafsir-by-page.json');
  }
  try {
    localStorage.removeItem(STORAGE_KEYS.PACK_STATE);
    localStorage.removeItem(STORAGE_KEYS.LEGACY_DOWNLOADED_ITEMS);
  } catch {}
  await getOfflinePackStatuses();
}
