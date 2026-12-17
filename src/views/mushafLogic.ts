// الخطوة 24 المرحلة الثانية (2026-12-15): منطق المصحف النقي
// منقول حرفياً من MushafView: حساب مقاطع الأسطر ومحوّلات
// حمولات الصفحات وذاكرة التخزين المفردة والجلب وتحميل
// الصور وتفضيلات العرض، دون تغيير سلوك أو أسماء خصائص
// أو مفاتيح تخزين أو أحداث. ذاكرة التخزين هنا وحدها
// مفردة على مستوى الوحدة، لا نسخة ثانية في MushafView.
import { SURAHS_LIST } from '../data/quranData';
import {
  LINGUISTIC_OPTIONS,
  LinguisticOption,
} from '../data/quranLinguistics';
import { sanitizeQuranText } from '../utils/arabicTextSanitizer';
import { toArabicDigits } from '../utils/arabicNumbers';
import { apiUrl } from '../utils/apiBase';
import { getUnifiedQuranData } from '../utils/quranDataProvider';
import { MUSHAF_PAGE_IMAGES_HOLD } from '../utils/distributionRights';
import {
  PageAyah,
  AyahLineSegment,
  PREBUNDLED_MUSHAF_PAGES,
} from './mushafData';

// ============================================================================
// TWO-TIER MUSHAF PAGE CACHE (RAM LRU + localStorage) & IMAGE PRELOAD CACHE
// ============================================================================
const mushafPageMemoryCache = new Map<number, PageAyah[]>(
  Object.entries(PREBUNDLED_MUSHAF_PAGES).map(([k, v]) => [Number(k), v])
);
export const loadedPageImagesCache = new Set<number>();
const preloadedImageElements = new Map<number, HTMLImageElement>();
const inFlightPageFetchMap = new Map<number, Promise<PageAyah[]>>();

const PAGE_STORAGE_PREFIX = 'nur_mushaf_page_v5_';

function isFakePlaceholderPageAyahs(list: PageAyah[]): boolean {
  if (!Array.isArray(list) || list.length === 0) return true;
  const first = list[0];
  if (!first || typeof first.text !== 'string') return true;
  if (first.byLine) {
    const firstLineText = Object.values(first.byLine)[0] || '';
    if (/^آية\s+[\u0660-\u0669\d]+$/.test(firstLineText.trim())) {
      return true;
    }
  }
  return /^سورة\s+.+—\s+الآية\s+.+\(صفحة\s+/.test(first.text.trim());
}

function sanitizePageAyahsList(list: PageAyah[]): PageAyah[] {
  return list.map((a) => {
    const cleanByLine: Record<number, string> | undefined = a.byLine
      ? Object.fromEntries(
          Object.entries(a.byLine).map(([ln, seg]) => [Number(ln), sanitizeQuranText(seg)])
        )
      : undefined;
    return {
      ...a,
      text: sanitizeQuranText(a.text),
      ...(cleanByLine ? { byLine: cleanByLine } : {})
    };
  });
}

export function getCachedMushafPageSync(page: number): PageAyah[] | null {
  if (mushafPageMemoryCache.has(page)) {
    const mem = mushafPageMemoryCache.get(page)!;
    if (!isFakePlaceholderPageAyahs(mem)) return mem;
    mushafPageMemoryCache.delete(page);
  }
  try {
    const raw = localStorage.getItem(PAGE_STORAGE_PREFIX + page);
    if (raw) {
      const parsed = JSON.parse(raw) as PageAyah[];
      if (Array.isArray(parsed) && parsed.length > 0 && !isFakePlaceholderPageAyahs(parsed)) {
        const cleaned = sanitizePageAyahsList(parsed);
        mushafPageMemoryCache.set(page, cleaned);
        return cleaned;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export function getImmediateMushafPageSync(page: number): PageAyah[] {
  return getCachedMushafPageSync(page) || [];
}

function saveMushafPageToCache(page: number, ayahs: PageAyah[]): void {
  if (!ayahs || ayahs.length === 0) return;
  const cleanedAyahs = sanitizePageAyahsList(ayahs);
  // Refresh LRU order and properly evict oldest non-prebundled page when exceeding 80 pages
  if (mushafPageMemoryCache.has(page)) {
    mushafPageMemoryCache.delete(page);
  }
  mushafPageMemoryCache.set(page, cleanedAyahs);
  if (mushafPageMemoryCache.size > 80) {
    for (const k of mushafPageMemoryCache.keys()) {
      if (!PREBUNDLED_MUSHAF_PAGES[k] && k !== page) {
        mushafPageMemoryCache.delete(k);
        break;
      }
    }
  }

  // Persist to localStorage asynchronously off the critical swipe frame
  setTimeout(() => {
    try {
      localStorage.setItem(PAGE_STORAGE_PREFIX + page, JSON.stringify(cleanedAyahs));
    } catch {
      try {
        const toDelete: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith(PAGE_STORAGE_PREFIX)) {
            toDelete.push(k);
            if (toDelete.length >= 20) break;
          }
        }
        toDelete.forEach((k) => localStorage.removeItem(k));
        localStorage.setItem(PAGE_STORAGE_PREFIX + page, JSON.stringify(cleanedAyahs));
      } catch {
        // ignore
      }
    }
  }, 0);
}

/**
 * Select optimal high-clarity Madinah Mushaf page image URL for the user's device screen
 */
export function getOptimalMushafImageUrl(page: number): { primary: string; fallback: string } {
  // صور محلية مولّدة من النسخة الرقمية الرسمية لمجمع الملك
  // فهد (حفص، AI متجهات) بإذنه المنشور؛ لا صور مزوّد خارجي.
  if (MUSHAF_PAGE_IMAGES_HOLD || page < 1 || page > 604) {
    return { primary: '', fallback: '' };
  }
  const padPage = String(page).padStart(3, '0');
  const localUrl = `/mushaf-pages/page${padPage}.webp`;
  return { primary: localUrl, fallback: localUrl };
}

/**
 * Preload a Mushaf page image in the background (capped at 12 images in RAM with clean listener disposal)
 */
export function preloadMushafPageImage(page: number): void {
  if (MUSHAF_PAGE_IMAGES_HOLD) return;
  if (typeof window === 'undefined' || page < 1 || page > 604) return;
  if (loadedPageImagesCache.has(page) || preloadedImageElements.has(page)) return;

  if (preloadedImageElements.size >= 12) {
    const oldestKey = preloadedImageElements.keys().next().value;
    if (oldestKey !== undefined) {
      const oldImg = preloadedImageElements.get(oldestKey);
      if (oldImg) {
        oldImg.onload = null;
        oldImg.onerror = null;
      }
      preloadedImageElements.delete(oldestKey);
    }
  }

  const { primary, fallback } = getOptimalMushafImageUrl(page);
  const img = new Image();
  img.referrerPolicy = 'no-referrer';
  img.onload = () => {
    loadedPageImagesCache.add(page);
    img.onload = null;
    img.onerror = null;
  };
  img.onerror = () => {
    if (img.src !== fallback) {
      img.src = fallback;
    } else {
      img.onload = null;
      img.onerror = null;
    }
  };
  img.src = primary;
  preloadedImageElements.set(page, img);
}

/**
 * Helper to fetch with an AbortController timeout so stalled requests never block the queue
 */
async function fetchJsonWithTimeout(url: string, timeoutMs = 5500): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function mapServerQuranPagePayload(page: number, payload: any): PageAyah[] | null {
  if (!payload || !Array.isArray(payload.ayahs) || payload.ayahs.length === 0) return null;
  return payload.ayahs.map((a: any) => {
    const surahNum = Number(a.surahNumber || a.surah?.number) || 1;
    const surahMeta = SURAHS_LIST.find((s) => s.number === surahNum) || SURAHS_LIST[0];
    const rawByLine = a.byLine && typeof a.byLine === 'object' ? a.byLine : undefined;
    const cleanByLine = rawByLine
      ? Object.fromEntries(
          Object.entries(rawByLine).map(([ln, seg]) => [Number(ln), sanitizeQuranText(String(seg || ''))])
        )
      : undefined;
    return {
      number: Number(a.number) || (page - 1) * 10 + Number(a.numberInSurah || 1),
      numberInSurah: Number(a.numberInSurah) || 1,
      text: sanitizeQuranText(String(a.text || '')),
      juz: Number(a.juz) || Math.min(30, Math.floor((page - 1) / 20) + 1),
      hizbQuarter: Number(a.hizbQuarter) || 1,
      surah: {
        number: surahMeta.number,
        name: surahMeta.name,
        englishName: surahMeta.englishName
      },
      ...(cleanByLine && Object.keys(cleanByLine).length > 0 ? { byLine: cleanByLine } : {})
    };
  });
}

function mapQuranComPayload(page: number, qcomJson: any): PageAyah[] | null {
  if (!Array.isArray(qcomJson?.verses) || qcomJson.verses.length === 0) return null;
  return qcomJson.verses.map((v: any) => {
    const chapterId = Number(v.chapter_id) || Number(String(v.verse_key).split(':')[0]) || 1;
    const verseNum = Number(v.verse_number) || Number(String(v.verse_key).split(':')[1]) || 1;
    const surahMeta = SURAHS_LIST.find((s) => s.number === chapterId) || SURAHS_LIST[0];

    const byLine: Record<number, string> = {};
    const wordStrings: string[] = [];

    if (Array.isArray(v.words)) {
      let lastWordLine = 1;
      for (const w of v.words) {
        if (w.page_number && Number(w.page_number) !== page) continue;
        const rawLn = Number(w.line_number) || lastWordLine || 1;
        const txt = sanitizeQuranText(String(w.text_uthmani || ''));
        if (!txt) continue;
        if (w.char_type_name === 'end') {
          const targetLn = byLine[rawLn] ? rawLn : lastWordLine;
          byLine[targetLn] = byLine[targetLn] ? `${byLine[targetLn]} ${txt}` : txt;
        } else {
          lastWordLine = rawLn;
          byLine[rawLn] = byLine[rawLn] ? `${byLine[rawLn]} ${txt}` : txt;
          wordStrings.push(txt);
        }
      }
    }

    return {
      number: Number(v.id) || (page - 1) * 10 + verseNum,
      numberInSurah: verseNum,
      text: sanitizeQuranText(String(v.text_uthmani || wordStrings.join(' '))),
      juz: Number(v.juz_number) || Math.min(30, Math.floor((page - 1) / 20) + 1),
      hizbQuarter: Number(v.rub_el_hizb_number || v.hizb_number || 1),
      surah: {
        number: surahMeta.number,
        name: surahMeta.name,
        englishName: surahMeta.englishName
      },
      byLine
    };
  });
}

function mapAlQuranCloudPayload(cloudJson: any): PageAyah[] | null {
  if (!Array.isArray(cloudJson?.data?.ayahs) || cloudJson.data.ayahs.length === 0) return null;
  return (cloudJson.data.ayahs as PageAyah[]).map((a) => {
    const surahMeta = SURAHS_LIST.find((s) => s.number === a.surah.number);
    return {
      ...a,
      text: sanitizeQuranText(a.text),
      surah: {
        number: a.surah.number,
        name: surahMeta ? surahMeta.name : a.surah.name,
        englishName: surahMeta ? surahMeta.englishName : a.surah.englishName
      }
    };
  });
}

/**
 * صفحة من quran.json المحلي المصدّق وحده، بلا أي شبكة خارجية:
 * إصلاح موانع الدمج 2026-12-17 — صفحة غير مكيشة كانت تفشل
 * بلا إنترنت رغم وجود النص كاملاً محلياً. لا byLine هنا،
 * فيوزع النص على الأسطر تقديرياً كما في مسار alquran.cloud،
 * وتُرقّى الذاكرة لاحقاً ببيانات الأسطر الدقيقة عند عودة الشبكة.
 */
export async function fetchLocalMushafPage(page: number): Promise<PageAyah[]> {
  try {
    const surahs = await getUnifiedQuranData();
    const out: PageAyah[] = [];
    let global = 0;
    for (const surah of surahs) {
      for (const ayah of surah.ayahs) {
        global++;
        if (ayah.page !== page) continue;
        const meta = SURAHS_LIST.find((s) => s.number === surah.number);
        out.push({
          number: global,
          numberInSurah: ayah.number,
          text: sanitizeQuranText(ayah.text),
          juz: ayah.juz,
          hizbQuarter: 1,
          surah: {
            number: surah.number,
            name: meta ? meta.name : surah.name,
            englishName: meta ? meta.englishName : surah.englishName || '',
          },
        });
      }
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Fetch exact word-by-word & line_number (1..15) data across ALL 604 pages:
 * Races our cached server route (/api/quran/page/:page) with api.quran.com and api.alquran.cloud
 * so real Quran text renders immediately without ever falling back to placeholder text.
 * بلا شبكة أو عند فشل المصادر الخارجية: quran.json المحلي.
 */
export async function fetchAndCacheMushafPage(page: number): Promise<PageAyah[]> {
  const cached = getCachedMushafPageSync(page);
  if (cached && cached.some((a) => a.byLine && Object.keys(a.byLine).length > 0)) {
    return cached;
  }

  if (inFlightPageFetchMap.has(page)) {
    return inFlightPageFetchMap.get(page)!;
  }

  const promise = (async (): Promise<PageAyah[]> => {
    // دون شبكة: المحلي فوراً بلا انتظار مهلات خارجية
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      const local = await fetchLocalMushafPage(page);
      if (local.length > 0) {
        saveMushafPageToCache(page, local);
        return local;
      }
      if (cached && cached.length > 0) return cached;
      return [];
    }
    const serverAttempt = fetchJsonWithTimeout(apiUrl(`/api/quran/page/${page}`), 4500)
      .then((json) => mapServerQuranPagePayload(page, json))
      .catch(() => null);

    const qcomAttempt = fetchJsonWithTimeout(
      `https://api.quran.com/api/v4/verses/by_page/${page}?words=true&word_fields=text_uthmani,line_number,page_number,position,char_type_name&fields=text_uthmani,chapter_id,juz_number,hizb_number,rub_el_hizb_number&per_page=50`,
      5000
    )
      .then((json) => mapQuranComPayload(page, json))
      .catch(() => null);

    const cloudAttempt = fetchJsonWithTimeout(
      `https://api.alquran.cloud/v1/page/${page}/quran-uthmani`,
      5000
    )
      .then((json) => mapAlQuranCloudPayload(json))
      .catch(() => null);

    // Return the first valid real Quran response immediately
    const firstValid = await new Promise<PageAyah[] | null>((resolve) => {
      let settled = false;
      let remaining = 3;
      const onCandidate = (res: PageAyah[] | null) => {
        remaining--;
        if (!settled && res && res.length > 0) {
          settled = true;
          resolve(res);
          return;
        }
        if (!settled && remaining <= 0) {
          resolve(null);
        }
      };
      void serverAttempt.then(onCandidate);
      void qcomAttempt.then(onCandidate);
      void cloudAttempt.then(onCandidate);
    });

    if (firstValid && firstValid.length > 0) {
      saveMushafPageToCache(page, firstValid);
      // If alquran.cloud won first without byLine, upgrade cache silently when server/qcom finishes
      if (!firstValid.some((a) => a.byLine && Object.keys(a.byLine).length > 0)) {
        void Promise.all([serverAttempt, qcomAttempt]).then(([srvRes, qcRes]) => {
          const richer =
            (srvRes && srvRes.some((a) => a.byLine && Object.keys(a.byLine).length > 0) && srvRes) ||
            (qcRes && qcRes.some((a) => a.byLine && Object.keys(a.byLine).length > 0) && qcRes);
          if (richer) {
            saveMushafPageToCache(page, richer);
          }
        });
      }
      return firstValid;
    }

    // فشلت المصادر الخارجية كلها: النص المحلي المصدّق
    const local = await fetchLocalMushafPage(page);
    if (local.length > 0) {
      saveMushafPageToCache(page, local);
      return local;
    }
    if (cached && cached.length > 0) return cached;
    return [];
  })();

  inFlightPageFetchMap.set(page, promise);
  try {
    return await promise;
  } finally {
    inFlightPageFetchMap.delete(page);
  }
}

// Shared offscreen Canvas for exact typographical width measurement of Uthmani words on each line
let sharedMeasureCtx: CanvasRenderingContext2D | null = null;
function measureUthmaniSegmentWeight(text: string): number {
  if (!text) return 1;
  if (typeof document !== 'undefined') {
    if (!sharedMeasureCtx) {
      const c = document.createElement('canvas');
      sharedMeasureCtx = c.getContext('2d');
    }
    if (sharedMeasureCtx) {
      sharedMeasureCtx.font = '32px "UthmanicHafs", "Amiri Quran", "Amiri", serif';
      const w = sharedMeasureCtx.measureText(text).width;
      if (w > 0) return w;
    }
  }
  // Fallback proportional letter count (stripping zero-width harakat)
  const baseChars = text.replace(
    /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08FF]/g,
    ''
  );
  return Math.max(2, baseChars.length);
}

/**
 * Compute Exact Per-Line, Per-Ayah Bounding Segments (AyahLineSegment[]) for any Madinah Mushaf Page.
 * Uses the exact 15-line vertical grid of the locally generated King Fahd Complex page images (800x1294):
 * - Line L (1..15) topPct = 1.35 + (L - 1) * 6.585, heightPct = 6.45
 * - Active line horizontal span: rightMargin = 3.2%, activeWidth = 92.2%
 */
export function computePageLineSegments(
  page: number,
  ayahs: PageAyah[]
): AyahLineSegment[] {
  if (!ayahs || ayahs.length === 0) return [];

  const LINE_RIGHT_MARGIN_PCT = page <= 2 ? 14.0 : 3.2;
  const LINE_ACTIVE_WIDTH_PCT = page <= 2 ? 72.0 : 92.2;
  // الصفحتان 1-2 لوحة المجمع الرسمية في وسط الصورة المحلية،
  // فأسطرها أخفض من شبكة الصفحات العادية؛ المراكز مقاسة من
  // الصورة المولّدة نفسها حتى يصيب اللمس والتظليل الآية.
  const OPENING_LINE_CENTERS_PCT: Record<number, number> = {
    2: 32.1, 3: 38.2, 4: 44.8, 5: 50.9, 6: 56.9, 7: 63.1, 8: 69.8,
  };
  const getLineTopPct = (lineNum: number) =>
    page <= 2 && OPENING_LINE_CENTERS_PCT[lineNum] !== undefined
      ? OPENING_LINE_CENTERS_PCT[lineNum] - 2.6
      : 1.35 + (lineNum - 1) * 6.585;
  const LINE_HEIGHT_PCT = page <= 2 ? 5.2 : 6.45;

  // Check if ayahs have exact `byLine` data from api.quran.com
  const hasExactLineData = ayahs.some(
    (a) => a.byLine && Object.keys(a.byLine).length > 0
  );

  // Map: lineNumber (1..15) -> ordered array of { ayah, textUthmani }
  const linesMap = new Map<
    number,
    Array<{
      ayah: PageAyah;
      verseKey: string;
      textUthmani: string;
      weight: number;
    }>
  >();

  if (hasExactLineData) {
    for (const ayah of ayahs) {
      const verseKey = `${ayah.surah.number}:${ayah.numberInSurah}`;
      const byLine = ayah.byLine || {};
      for (const [lineStr, textSegment] of Object.entries(byLine)) {
        const ln = Number(lineStr);
        if (!ln || ln < 1 || ln > 15) continue;
        if (!linesMap.has(ln)) linesMap.set(ln, []);
        linesMap.get(ln)!.push({
          ayah,
          verseKey,
          textUthmani: textSegment,
          weight: measureUthmaniSegmentWeight(textSegment)
        });
      }
    }
  } else {
    // Fallback proportional distribution across the 15 lines if `byLine` not yet loaded
    const allWordRuns: Array<{ ayah: PageAyah; word: string }> = [];
    for (const ayah of ayahs) {
      const words = ayah.text.trim().split(/\s+/).filter(Boolean);
      for (const w of words) {
        allWordRuns.push({ ayah, word: w });
      }
      allWordRuns.push({
        ayah,
        word: toArabicDigits(ayah.numberInSurah)
      });
    }
    const totalWords = Math.max(1, allWordRuns.length);
    const totalLines = page <= 2 ? 7 : 15;
    const startLine = page === 1 ? 2 : page === 2 ? 3 : 1;

    for (let i = 0; i < allWordRuns.length; i++) {
      const item = allWordRuns[i];
      const relLine = Math.min(
        totalLines - 1,
        Math.floor((i / totalWords) * totalLines)
      );
      const ln = startLine + relLine;
      const verseKey = `${item.ayah.surah.number}:${item.ayah.numberInSurah}`;
      if (!linesMap.has(ln)) linesMap.set(ln, []);
      const arr = linesMap.get(ln)!;
      if (arr.length > 0 && arr[arr.length - 1].verseKey === verseKey) {
        arr[arr.length - 1].textUthmani += ` ${item.word}`;
        arr[arr.length - 1].weight = measureUthmaniSegmentWeight(
          arr[arr.length - 1].textUthmani
        );
      } else {
        arr.push({
          ayah: item.ayah,
          verseKey,
          textUthmani: item.word,
          weight: measureUthmaniSegmentWeight(item.word)
        });
      }
    }
  }

  const segments: AyahLineSegment[] = [];

  for (const [lineNumber, runs] of Array.from(linesMap.entries()).sort(
    (a, b) => a[0] - b[0]
  )) {
    const totalLineWeight = runs.reduce((acc, r) => acc + r.weight, 0) || 1;
    let cursorRightPct = LINE_RIGHT_MARGIN_PCT;

    runs.forEach((run, idx) => {
      const widthPct = (run.weight / totalLineWeight) * LINE_ACTIVE_WIDTH_PCT;
      segments.push({
        key: `${run.verseKey}-L${lineNumber}-${idx}`,
        verseKey: run.verseKey,
        surahNumber: run.ayah.surah.number,
        ayahNumberInSurah: run.ayah.numberInSurah,
        lineNumber,
        topPct: getLineTopPct(lineNumber),
        heightPct: LINE_HEIGHT_PCT,
        rightPct: cursorRightPct,
        widthPct,
        textUthmani: run.textUthmani,
        ayah: run.ayah
      });
      cursorRightPct += widthPct;
    });
  }

  return segments;
}

/**
 * Pure Coordinate Hit-Testing Helper:
 * Finds the exact PageAyah at (xPctFromLeft, yPctFromTop) (0..100) from computed AyahLineSegment[].
 * NEVER assumes or falls back to the first Ayah on the page (ayahs[0]).
 */
export function findAyahInSegments(
  segments: AyahLineSegment[],
  ayahs: PageAyah[],
  xPctFromLeft: number,
  yPctFromTop: number
): PageAyah | null {
  if (!ayahs || ayahs.length === 0 || !segments || segments.length === 0) return null;
  const rightPct = 100 - xPctFromLeft;

  // 1. Exact bounding segment hit
  const exactHit = segments.find(
    (seg) =>
      yPctFromTop >= seg.topPct - 0.6 &&
      yPctFromTop <= seg.topPct + seg.heightPct + 0.6 &&
      rightPct >= seg.rightPct - 1.2 &&
      rightPct <= seg.rightPct + seg.widthPct + 1.2
  );
  if (exactHit) {
    return (
      exactHit.ayah ||
      ayahs.find(
        (a) =>
          a.surah.number === exactHit.surahNumber &&
          a.numberInSurah === exactHit.ayahNumberInSurah
      ) ||
      null
    );
  }

  // 2. Nearest segment on the tapped line (heavily weighting vertical line proximity)
  let bestSeg: AyahLineSegment | null = null;
  let bestScore = Infinity;
  for (const seg of segments) {
    const centerY = seg.topPct + seg.heightPct / 2;
    const dy = Math.abs(yPctFromTop - centerY) * 5.0;
    const dx =
      rightPct >= seg.rightPct && rightPct <= seg.rightPct + seg.widthPct
        ? 0
        : Math.min(
            Math.abs(rightPct - seg.rightPct),
            Math.abs(rightPct - (seg.rightPct + seg.widthPct))
          );
    const score = dy + dx;
    if (score < bestScore) {
      bestScore = score;
      bestSeg = seg;
    }
  }

  if (bestSeg) {
    return (
      bestSeg.ayah ||
      ayahs.find(
        (a) =>
          a.surah.number === bestSeg!.surahNumber &&
          a.numberInSurah === bestSeg!.ayahNumberInSurah
      ) ||
      null
    );
  }

  return null;
}

export interface MushafDisplayPrefs {
  scrollMode: 'page-flip' | 'vertical-scroll';
  focusEnabled: boolean;
  tajweedEnabled: boolean;
  sideProgressEnabled: boolean;
  autoPlayNextPage: boolean;
  defaultTafsirId: string;
  /** إظهار أزرار التكبير دائماً لمن لا يستطيع القرص (افتراضياً كبسولة مؤقتة فقط) */
  showZoomButtons: boolean;
}

// استهلاك إعدادات عرض المصحف الموصولة (الخطوة 23): كانت مفاتيحها تحفظ
// وتبث أحداثها بلا مستهلك في المصحف، فصارت تقرأ هنا وتطبق فعلاً
export function readMushafDisplayPrefs(): MushafDisplayPrefs {
  try {
    const tajweedPrimary = localStorage.getItem('ruh_tajweed_coloring_v1');
    const focusPrimary = localStorage.getItem('rwr_mushaf_focus_mode_v1');
    const focusLegacy = localStorage.getItem('rwr_default_focus_mode_v1');
    return {
      scrollMode:
        localStorage.getItem('rwr_mushaf_scroll_mode_v1') === 'vertical-scroll'
          ? 'vertical-scroll'
          : 'page-flip',
      focusEnabled:
        focusPrimary !== null ? focusPrimary !== 'false' : focusLegacy !== null ? focusLegacy !== 'false' : true,
      // طبقة نص التجويد اختيار صريح فقط، فتبقى صورة الصفحة هي الافتراضية
      tajweedEnabled:
        tajweedPrimary !== null
          ? tajweedPrimary === 'true'
          : localStorage.getItem('rwr_tajweed_enabled_v1') === 'true',
      // الخط الجانبي بسماعته أزيل بطلب المالك: مطفأ افتراضياً
      // وللجميع بمفتاح جديد، وإظهاره خيار صريح من الإعدادات وحده
      sideProgressEnabled: false, // إزالة حاسمة بطلب المالك: الخط الجانبي لا يظهر مهما كان الاختيار القديم
      autoPlayNextPage: localStorage.getItem('rwr_auto_play_next_page_v1') !== 'false',
      // معرف الإعدادات saadi يقابل تبويب المكتبة saddi
      showZoomButtons: localStorage.getItem('rwr_show_zoom_buttons_v1') === 'true',
      defaultTafsirId: (() => {
        const raw = localStorage.getItem('rwr_default_tafsir_source_v1') || 'saadi';
        return raw === 'saadi' ? 'saddi' : raw;
      })(),
    };
  } catch {
    return {
      scrollMode: 'page-flip',
      focusEnabled: true,
      tajweedEnabled: false,
      sideProgressEnabled: false,
      autoPlayNextPage: true,
      defaultTafsirId: 'saddi',
      showZoomButtons: false,
    };
  }
}

export function defaultTafsirOption(id: string): LinguisticOption {
  return (
    LINGUISTIC_OPTIONS.find((o) => o.id === id) ||
    LINGUISTIC_OPTIONS.find((o) => o.id === 'saddi') ||
    LINGUISTIC_OPTIONS[0]
  );
}
