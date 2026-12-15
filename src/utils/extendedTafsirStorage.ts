/**
 * إدارة وتوفير التفاسير المتعددة المعتمدة وأسباب النزول وإعراب الآيات
 * تشمل: السعدي، ابن كثير، الطبري، القرطبي، البغوي، أسباب النزول، وإعراب القرآن
 * السعدي وابن كثير والطبري والبغوي والإعراب وأسباب النزول ومعاني الكلمات من
 * قاعدة بيانات مركز تفسير للدراسات القرآنية (tafsir.net) بترخيص CC BY 4.0،
 * مخزنة في مستودع التطبيق. القرطبي غير موجود في قاعدة المركز المنشورة،
 * وهو متاح حياً في خدمة المركز الرسمية mcp.tafsir.net/mcp (أداة
 * fetch_tafsir بمصدر qurtubi، تحقق عملي 2026-12-15 لآيات 1:1 و2:255
 * و112:1 مع إسناد المركز)، لكن الخدمة لا ترسل ترويسات CORS وطلب
 * OPTIONS يعيد 405، فلا يستطيع عميل ويب في المتصفح قراءة ردها.
 * لذلك يبقى جلبه من api.alquran.cloud موثقاً في سجل المصادر حتى
 * يؤكد المركز كتابة شمول ترخيص CC BY 4.0 له أو ينشر قاعدة تشمله
 * أو يتيح CORS لتطبيقات الويب.
 */
import {
  getTafsirCenterText,
  getTafsirCenterWordMeanings,
} from '../services/tafsirCenterService';

export type TafsirSource =
  | 'muyassar'
  | 'saadi'
  | 'ibnkathir'
  | 'tabari'
  | 'qurtubi'
  | 'baghawi'
  | 'asbab_nuzul'
  | 'irab'
  | 'words';

export interface TafsirSourceInfo {
  id: TafsirSource;
  title: string;
  author: string;
  century: string;
  description: string;
  badgeColor: string;
}

export const TAFSIR_SOURCES: TafsirSourceInfo[] = [
  {
    id: 'saadi',
    title: 'تفسير السعدي',
    author: 'الشيخ عبد الرحمن بن ناصر السعدي',
    century: 'القرن 14 هـ',
    description: 'تيسير الكريم الرحمن؛ تفسير سلفي ميسر يبرز المعاني الإيمانية والمقاصد القرآنية بأسلوب بليغ وسهل.',
    badgeColor: 'bg-emerald-600 text-white',
  },
  {
    id: 'ibnkathir',
    title: 'تفسير ابن كثير',
    author: 'الإمام عماد الدين ابن كثير القرشي',
    century: 'القرن 8 هـ',
    description: 'تفسير القرآن العظيم؛ أشهر وأعظم تفاسير القرآن بالمأثور وبالأحاديث النبوية وأقوال الصحابة.',
    badgeColor: 'bg-amber-600 text-white',
  },
  {
    id: 'tabari',
    title: 'تفسير الطبري',
    author: 'الإمام محمد بن جرير الطبري',
    century: 'القرن 4 هـ',
    description: 'جامع البيان عن تأويل آي القرآن؛ إمام المفسرين وأجل كتب التفسير بالأسانيد والآثار واللغة.',
    badgeColor: 'bg-teal-700 text-white',
  },
  {
    id: 'qurtubi',
    title: 'تفسير القرطبي',
    author: 'الإمام أبو عبد الله القرطبي',
    century: 'القرن 7 هـ',
    description: 'الجامع لأحكام القرآن؛ مرجع أصيل في استنباط الأحكام الفقهية وتبيين لغات العرب ومسائل النحو.',
    badgeColor: 'bg-purple-700 text-white',
  },
  {
    id: 'baghawi',
    title: 'تفسير البغوي',
    author: 'الإمام الحسين بن مسعود البغوي',
    century: 'القرن 6 هـ',
    description: 'معالم التنزيل؛ كتاب جليل القدر ممتلئ بالآثار الصحيحة وتحقيق مسائل الاعتقاد وأسباب النزول.',
    badgeColor: 'bg-blue-700 text-white',
  },
  {
    id: 'asbab_nuzul',
    title: 'أسباب النزول',
    author: 'مركز تفسير للدراسات القرآنية',
    century: 'قاعدة بيانات موثقة',
    description: 'بيان الوقائع والمناسبات والأسئلة التي نزلت بسببها الآيات والسور الكريمة في عهد النبي ﷺ، من قاعدة بيانات مركز تفسير (تغطي 201 آية لها سبب موثق).',
    badgeColor: 'bg-rose-700 text-white',
  },
  {
    id: 'irab',
    title: 'إعراب الآية',
    author: 'مركز تفسير للدراسات القرآنية',
    century: 'علم النحو والبيان',
    description: 'تفصيل المواقع الإعرابية للكلمات والجمل، ودلالات الحروف وأوجه القراءات النحوية.',
    badgeColor: 'bg-indigo-700 text-white',
  },
  {
    id: 'words',
    title: 'معاني الكلمات',
    author: 'مركز تفسير للدراسات القرآنية',
    century: 'قاعدة بيانات موثقة',
    description: 'بيان معاني مفردات الآية كلمة كلمة من قاعدة بيانات مركز تفسير للدراسات القرآنية.',
    badgeColor: 'bg-cyan-700 text-white',
  },
  {
    id: 'muyassar',
    title: 'التفسير الميسر',
    author: 'نخبة من العلماء بإشراف مجمع الملك فهد',
    century: 'معاصر',
    description: 'بيان المعنى الإجمالي الصافي بعبارة موجزة متوافقة مع منهج السلف الصالح.',
    badgeColor: 'bg-emerald-700 text-white',
  },
];

/**
 * نتيجة جلب التفسير مع إسناد صريح: actualSource هو صاحب النص المعروض فعلاً،
 * وقد يختلف عن requestedSource عند الاحتياطي. لا يُعرض أي تفسير تحت اسم غير اسمه.
 */
export interface AyahTafsirResult {
  text: string;
  requestedSource: TafsirSource;
  actualSource: TafsirSource | 'unavailable';
  isFallback: boolean;
  notice?: string;
}

// ذاكرة تخزين مؤقت للنتائج الصحيحة الإسناد فقط؛ الاحتياطي لا يُخزَّن باسم المطلوب
const tafsirCache = new Map<string, AyahTafsirResult>();

function sourceTitle(source: TafsirSource): string {
  return TAFSIR_SOURCES.find((s) => s.id === source)?.title || 'التفسير المطلوب';
}

/**
 * جلب نص التفسير أو أسباب النزول أو الإعراب لآية معينة مع إسناده الحقيقي
 */
export async function getAyahTafsirResult(
  surahNumber: number,
  ayahNumber: number,
  source: TafsirSource,
  fallbackText?: string
): Promise<AyahTafsirResult> {
  const cacheKey = `${surahNumber}:${ayahNumber}:${source}`;
  if (tafsirCache.has(cacheKey)) {
    return tafsirCache.get(cacheKey)!;
  }

  // 1. أسباب النزول من قاعدة مركز تفسير (تغطي 201 آية لها سبب موثق).
  // إن لم يكن للآية سبب موثق في القاعدة قيل ذلك صراحة، ولا يُختلق سبب.
  if (source === 'asbab_nuzul') {
    try {
      const centerText = await getTafsirCenterText('asbab', surahNumber, ayahNumber);
      const result: AyahTafsirResult = {
        text:
          centerText ??
          'لا يوجد سبب نزول موثق لهذه الآية في قاعدة بيانات مركز تفسير للدراسات القرآنية؛ فكثير من آيات القرآن نزلت ابتداءً لبيان هداية الخلق دون سبب حادث مخصوص، كما قرره أئمة علوم القرآن.',
        requestedSource: source,
        actualSource: 'asbab_nuzul',
        isFallback: false,
      };
      tafsirCache.set(cacheKey, result);
      return result;
    } catch {
      // ينتقل للاحتياطي الصريح الإسناد أدناه
    }
  }

  // 2. إعراب الآية من قاعدة مركز تفسير
  if (source === 'irab') {
    try {
      const centerText = await getTafsirCenterText('irab', surahNumber, ayahNumber);
      if (centerText) {
        const result: AyahTafsirResult = {
          text: centerText,
          requestedSource: source,
          actualSource: 'irab',
          isFallback: false,
        };
        tafsirCache.set(cacheKey, result);
        return result;
      }
    } catch {
      // ينتقل للاحتياطي الصريح الإسناد أدناه
    }
  }

  // 2ب. معاني الكلمات من قاعدة مركز تفسير
  if (source === 'words') {
    try {
      const meanings = await getTafsirCenterWordMeanings(surahNumber, ayahNumber);
      if (meanings && meanings.length > 0) {
        const result: AyahTafsirResult = {
          text: meanings.map(([word, meaning]) => `• ${word}: ${meaning}`).join('\n'),
          requestedSource: source,
          actualSource: 'words',
          isFallback: false,
        };
        tafsirCache.set(cacheKey, result);
        return result;
      }
    } catch {
      // ينتقل للاحتياطي الصريح الإسناد أدناه
    }
  }

  // 3. التفسير الميسر المضمن محلياً أولاً
  if (source === 'muyassar') {
    const muyassar = await getLocalMuyassarText(surahNumber, ayahNumber);
    if (muyassar) {
      const result: AyahTafsirResult = {
        text: muyassar,
        requestedSource: source,
        actualSource: 'muyassar',
        isFallback: false,
      };
      tafsirCache.set(cacheKey, result);
      return result;
    }
  }

  // 4. السعدي وابن كثير والطبري والبغوي من قاعدة مركز تفسير المخزنة في مستودعنا
  if (
    source === 'saadi' ||
    source === 'ibnkathir' ||
    source === 'tabari' ||
    source === 'baghawi'
  ) {
    try {
      const centerText = await getTafsirCenterText(source, surahNumber, ayahNumber);
      if (centerText) {
        const result: AyahTafsirResult = {
          text: centerText,
          requestedSource: source,
          actualSource: source,
          isFallback: false,
        };
        tafsirCache.set(cacheKey, result);
        return result;
      }
    } catch {
      // ينتقل للاحتياطي الصريح الإسناد أدناه
    }
  }

  // 4ب. القرطبي: خدمة مركز تفسير الرسمية mcp.tafsir.net/mcp تعيده حياً
  // آيةً آية (تحقق 2026-12-15)، لكن بلا ترويسات CORS فلا يقرأه المتصفح.
  // يبقى جلبه من api.alquran.cloud موثقاً في سجل المصادر حتى تأكيد
  // المركز كتابة أو نشر قاعدة تشمله أو إتاحة CORS.
  const apiMap: Record<string, string> = {
    qurtubi: 'ar.qurtubi',
  };

  const edition = apiMap[source];
  if (edition) {
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/ayah/${surahNumber}:${ayahNumber}/${edition}`);
      if (res.ok) {
        const json = await res.json();
        if (json?.data?.text) {
          const result: AyahTafsirResult = {
            text: json.data.text,
            requestedSource: source,
            actualSource: source,
            isFallback: false,
          };
          tafsirCache.set(cacheKey, result);
          return result;
        }
      }
    } catch {
      // Offline fallback
    }
  }

  // 5. احتياطي صريح الإسناد: النص المعروض من التفسير الميسر المحلي باسمه الحقيقي،
  // مع تنبيه أنه بديل لتعذر جلب التفسير المطلوب. لا يُخزَّن تحت مفتاح المطلوب،
  // فيُعاد طلب التفسير الأصلي عند المحاولة التالية وعودة الشبكة.
  const localText = await getLocalMuyassarText(surahNumber, ayahNumber);
  if (localText) {
    // يُخزَّن الميسر تحت مفتاحه هو فقط، لا تحت اسم التفسير المطلوب
    tafsirCache.set(`${surahNumber}:${ayahNumber}:muyassar`, {
      text: localText,
      requestedSource: 'muyassar',
      actualSource: 'muyassar',
      isFallback: false,
    });
    if (source === 'muyassar') {
      return {
        text: localText,
        requestedSource: source,
        actualSource: 'muyassar',
        isFallback: false,
      };
    }
    return {
      text: localText,
      requestedSource: source,
      actualSource: 'muyassar',
      isFallback: true,
      notice: `تعذّر جلب ${sourceTitle(source)} حالياً، والمعروض بديل احتياطي من التفسير الميسر.`,
    };
  }

  // لا نص متاحاً: رسالة تعذر صريحة، دون نسبة نص الآية أو غيره إلى أي تفسير
  return {
    text: `تعذّر جلب ${sourceTitle(source)} حالياً. تحقق من الاتصال ثم حاول مجدداً.`,
    requestedSource: source,
    actualSource: 'unavailable',
    isFallback: true,
    notice: `تعذّر جلب ${sourceTitle(source)} حالياً.`,
  };
}

/**
 * جلب نص التفسير كنص واحد مع إسناد صادق داخل النص نفسه عند الاحتياطي
 */
export async function getAyahTafsirContent(
  surahNumber: number,
  ayahNumber: number,
  source: TafsirSource,
  fallbackText?: string
): Promise<string> {
  const result = await getAyahTafsirResult(surahNumber, ayahNumber, source, fallbackText);
  if (result.isFallback && result.actualSource === 'muyassar') {
    return `[تنبيه: ${result.notice}]\n[التفسير الميسر]: ${result.text}`;
  }
  return result.text;
}

/**
 * جلب التفسير الميسر المحلي من ملف tafsir-by-page.json
 */
async function getLocalMuyassarText(surahNumber: number, ayahNumber: number): Promise<string | null> {
  try {
    const res = await fetch('/data/tafsir-by-page.json');
    if (res.ok) {
      const allPages = await res.json();
      for (const pageItems of Object.values(allPages) as any[]) {
        const match = pageItems.find(
          (i: any) => i.surahNumber === surahNumber && i.ayahNumber === ayahNumber
        );
        if (match && match.tafsir) {
          return match.tafsir;
        }
      }
    }
  } catch {}
  return null;
}
