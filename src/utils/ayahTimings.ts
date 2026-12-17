/**
 * توقيتات الآيات داخل ملف السورة الكاملة من MP3Quran.net (واجهة v4).
 *
 * قارئ ملف السورة (بلا ملفات آية مفردة) لا يمكن أن يبدأ من آية
 * مضغوطة إلا بتقديم موضع الصوت إلى بداية تلك الآية داخل الملف.
 * التوقيتات هنا من مصدر التسجيل نفسه: رمز التلاوة مشتق من مسار
 * خادم القارئ في الكتالوج (audio/<code>/<rN>/)، والرد مدخلاته
 * [ayah, start_ms, end_ms] وآية 0 هي البسملة و-1 الاستعاذة.
 * عند غياب التوقيتات أو فشل جلبها نعيد null صراحة، فلا يدعي
 * المشغل بدءاً من الآية وهو يبدأ من أول السورة.
 */

export interface AyahTiming {
  ayah: number;
  startSeconds: number;
  endSeconds: number;
}

const timingsCache = new Map<string, Promise<AyahTiming[] | null>>();

/** رمز تلاوة MP3Quran من مسار خادم القارئ، أو null إن لم يطابق. */
export function mp3QuranRecitationCode(serverUrl: string): string | null {
  try {
    const { pathname } = new URL(serverUrl);
    const match = pathname.match(/\/audio\/([^/]+)\/(r\d+)\/?$/);
    return match ? `${match[1]}/${match[2]}` : null;
  } catch {
    return null;
  }
}

function parseTimings(payload: unknown): AyahTiming[] | null {
  const data = (payload as { data?: unknown })?.data ?? payload;
  const entries: unknown[] | null = Array.isArray(data)
    ? data
    : Array.isArray((data as { ayahs?: unknown })?.ayahs)
      ? ((data as { ayahs: unknown[] }).ayahs)
      : null;
  if (!entries) return null;
  const timings: AyahTiming[] = [];
  for (const entry of entries) {
    let ayah: number;
    let startMs: number;
    let endMs: number;
    if (Array.isArray(entry)) {
      [ayah, startMs, endMs] = entry as [number, number, number];
    } else if (entry && typeof entry === 'object') {
      const e = entry as Record<string, unknown>;
      ayah = Number(e.ayah);
      startMs = Number(e.start_ms ?? e.start_time);
      endMs = Number(e.end_ms ?? e.end_time);
    } else {
      continue;
    }
    if (
      Number.isInteger(ayah) &&
      ayah >= 1 &&
      Number.isFinite(startMs) &&
      Number.isFinite(endMs) &&
      startMs >= 0 &&
      endMs > startMs
    ) {
      timings.push({ ayah, startSeconds: startMs / 1000, endSeconds: endMs / 1000 });
    }
  }
  if (timings.length === 0) return null;
  timings.sort((a, b) => a.ayah - b.ayah);
  return timings;
}

/**
 * توقيتات آيات سورة لقارئ ملف السورة، مخزنة مؤقتاً في الجلسة.
 * null تعني لا توقيتات موثقة متاحة لهذه التلاوة/السورة الآن.
 */
export function fetchSurahAyahTimings(
  serverUrl: string,
  surahNumber: number,
  fetchFn: typeof fetch = fetch
): Promise<AyahTiming[] | null> {
  const code = mp3QuranRecitationCode(serverUrl);
  if (!code || surahNumber < 1 || surahNumber > 114) return Promise.resolve(null);
  const key = `${code}:${surahNumber}`;
  const cached = timingsCache.get(key);
  if (cached) return cached;
  const request = (async (): Promise<AyahTiming[] | null> => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
    try {
      const response = await fetchFn(
        `https://api.mp3quran.net/v4/recitations/${code}/surahs/${surahNumber}/ayah-timings`,
        controller ? { signal: controller.signal } : undefined
      );
      if (!response.ok) return null;
      return parseTimings(await response.json());
    } catch {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  })();
  timingsCache.set(key, request);
  // فشل عابر لا يسمم الجلسة كلها: أعد المحاولة في الضغطة التالية
  void request.then((result) => {
    if (!result && timingsCache.get(key) === request) timingsCache.delete(key);
  });
  return request;
}

export function timingForAyah(
  timings: AyahTiming[] | null,
  ayahNumberInSurah: number
): AyahTiming | null {
  return timings?.find((t) => t.ayah === ayahNumberInSurah) ?? null;
}

/** الآية الجارية عند موضع صوت معين داخل ملف السورة. */
export function ayahAtTime(
  timings: AyahTiming[] | null,
  currentSeconds: number
): number | null {
  if (!timings || !Number.isFinite(currentSeconds)) return null;
  let current: number | null = null;
  for (const timing of timings) {
    if (currentSeconds >= timing.startSeconds) current = timing.ayah;
    else break;
  }
  return current;
}
