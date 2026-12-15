import { PageTafsirItem } from '../types/quran';

let fullTafsirCache: Record<number, PageTafsirItem[]> | null = null;
let loadingPromise: Promise<Record<number, PageTafsirItem[]>> | null = null;

export async function getPageTafsir(pageNumber: number): Promise<PageTafsirItem[]> {
  if (fullTafsirCache && fullTafsirCache[pageNumber]) {
    return fullTafsirCache[pageNumber];
  }

  // 1. محاولة جلب من الملف المحلي الكامل
  try {
    if (!loadingPromise) {
      loadingPromise = fetch('/data/tafsir-by-page.json')
        .then((res) => {
          if (!res.ok) throw new Error('Failed to fetch tafsir');
          return res.json();
        })
        .then((data) => {
          fullTafsirCache = data;
          return data;
        });
    }

    const allData = await loadingPromise;
    if (allData && allData[pageNumber]) {
      return allData[pageNumber];
    }
  } catch (err) {
    console.warn('Local tafsir load error:', err);
  }

  // لا احتياطي خارجي هنا: الاحتياطي السابق كان يعرض نص الآية نفسه بوصفه
  // تفسيراً، وهو نسبة غير صحيحة. عند تعذر الملف المحلي تعود قائمة فارغة
  // ويعرض المستدعي رسالة تعذر صريحة.
  return [];
}
