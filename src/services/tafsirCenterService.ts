import { gunzipSync } from 'fflate';

/**
 * بيانات مركز تفسير للدراسات القرآنية (tafsir.net) بترخيص CC BY 4.0،
 * مستخرجة من قاعدة بيانات المركز المنشورة ومخزنة في مستودع التطبيق نفسه
 * تحت data/tafsir، على نمط بيانات الحديث. الإسناد: مركز تفسير للدراسات
 * القرآنية (https://tafsir.net).
 *
 * صيغة الملفات: كل ملف .json.gz.b64 نص base64 (أسطر 76 حرفاً) لبايتات
 * gzip نفسها، حتى تكون البيانات قابلة للدفع بأدوات نصية فقط. عند الجلب
 * يفك base64 أولاً ثم يفك ضغط gzip كما كان، دون أي تغيير في نص التفسير.
 */
const TAFSIR_CENTER_BASE_URL =
  'https://raw.githubusercontent.com/nawafalchaddad-hash/rawh-wa-rayhan-quran/cleanup/public-release/data/tafsir';

const TAFSIR_CACHE_NAME = 'rooh-wa-rayhan-tafsir-center-v2';

export type TafsirCenterSource =
  | 'saadi'
  | 'ibnkathir'
  | 'tabari'
  | 'baghawi'
  | 'irab'
  | 'asbab'
  | 'words';

const memoryCache = new Map<string, unknown>();

function decodeBase64GzJson<T>(base64Text: string): T {
  const binary = atob(base64Text.replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return JSON.parse(new TextDecoder().decode(gunzipSync(bytes))) as T;
}

async function fetchB64GzJson<T>(url: string): Promise<T> {
  if (memoryCache.has(url)) return memoryCache.get(url) as T;

  let cache: Cache | null = null;
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      cache = await window.caches.open(TAFSIR_CACHE_NAME);
      const cachedRes = await cache.match(url);
      if (cachedRes && cachedRes.ok) {
        const parsed = decodeBase64GzJson<T>(await cachedRes.text());
        memoryCache.set(url, parsed);
        return parsed;
      }
    } catch {
      // تجاهل أخطاء التخزين المؤقت والانتقال للجلب من الشبكة
    }
  }

  const response = await fetch(url, { mode: 'cors', cache: 'force-cache' });
  if (!response.ok) {
    throw new Error(`تعذّر تحميل بيانات التفسير (${response.status})`);
  }
  const base64Text = await response.text();
  if (cache) {
    try {
      await cache.put(
        url,
        new Response(base64Text, {
          status: 200,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        })
      );
    } catch {
      // وضع خاص أو مساحة ممتلئة: الجلب نفسه نجح
    }
  }
  const parsed = decodeBase64GzJson<T>(base64Text);
  memoryCache.set(url, parsed);
  return parsed;
}

/**
 * نص تفسير/إعراب/سبب نزول لآية من بيانات مركز تفسير المخزنة في مستودعنا.
 * يعيد null إن لم تغطِّ القاعدة الآية (أسباب النزول تغطي 201 آية فقط).
 */
export async function getTafsirCenterText(
  source: Exclude<TafsirCenterSource, 'words'>,
  surahNumber: number,
  ayahNumber: number
): Promise<string | null> {
  let text: string | null;
  if (source === 'asbab') {
    const all = await fetchB64GzJson<Record<string, Record<string, string>>>(
      `${TAFSIR_CENTER_BASE_URL}/asbab/all.json.gz.b64`
    );
    text = all[String(surahNumber)]?.[String(ayahNumber)] ?? null;
  } else {
    const surah = await fetchB64GzJson<Record<string, string>>(
      `${TAFSIR_CENTER_BASE_URL}/${source}/${surahNumber}.json.gz.b64`
    );
    text = surah[String(ayahNumber)] ?? null;
  }
  if (!text) return null;
  // تطبيع عرضي فقط موثق في سجل المصادر: وسوم <br> في نص الطبري وبعض
  // المواضع تصبح أسطراً جديدة، ووسوم div تحذف، دون تغيير أي كلمة.
  return text.replace(/<br\s*\/?>/gi, '\n').replace(/<\/?div[^>]*>/gi, '');
}

/** معاني كلمات الآية من مركز تفسير: أزواج [الكلمة، المعنى] بترتيب الآية. */
export async function getTafsirCenterWordMeanings(
  surahNumber: number,
  ayahNumber: number
): Promise<Array<[string, string]> | null> {
  const surah = await fetchB64GzJson<Record<string, Array<[string, string]>>>(
    `${TAFSIR_CENTER_BASE_URL}/words/${surahNumber}.json.gz.b64`
  );
  return surah[String(ayahNumber)] ?? null;
}
