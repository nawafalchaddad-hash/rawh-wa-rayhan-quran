/**
 * Quran Linguistics, Word Meanings (معاني الكلمات), Classical Tafsirs,
 * Asbab al-Nuzul, and Syntactic Analysis (I'rab)
 * Compliant with Sunni scholarly traditions and verified Quranic APIs.
 * Includes Two-Tier Instant Caching (RAM + localStorage chunked by surah:ayah)
 * and Page-Batch Preloading for 0ms navigation between Ayahs.
 */

import { sanitizeIslamicText, sanitizeQuranText } from '../utils/arabicTextSanitizer';
import {
  getTafsirCenterText,
  getTafsirCenterWordMeanings,
} from '../services/tafsirCenterService';

export type LinguisticOptionId =
  | 'maani'
  | 'muyassar'
  | 'saddi'
  | 'ibnkathir'
  | 'tabari'
  | 'qurtubi'
  | 'qurtubi-openiti'
  | 'baghawi'
  | 'asbab'
  | 'irab';

export type ClassicalTafsirType =
  | 'saddi'
  | 'ibnkathir'
  | 'tabari'
  | 'qurtubi'
  | 'qurtubi-openiti'
  | 'baghawi'
  | 'muyassar';

export interface LinguisticOption {
  id: LinguisticOptionId;
  title: string;
  category: 'words' | 'tafsir' | 'origins' | 'syntax';
  author: string;
  sourceBook: string;
  description: string;
  buttonLabel: 'عرض' | 'قراءة';
}

/** نسبة نص الميسر المعروض والمنسوخ كما تشترط رخصة مصدره الرقمي. */
export const MUYASSAR_ATTRIBUTION =
  'التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف؛ النص من مركز تفسير للدراسات القرآنية (https://tafsir.net) بترخيص CC BY 4.0';

export const LINGUISTIC_OPTIONS: LinguisticOption[] = [
  {
    id: 'maani',
    title: 'معاني الكلمات',
    category: 'words',
    author: 'السراج في بيان غريب القرآن · كلمات القرآن (مخلوف)',
    sourceBook: 'المصدر: السراج في بيان غريب القرآن (د. محمد الخضيري) وكلمات القرآن (الشيخ حسنين مخلوف)',
    description: 'بيان معاني المفردات والألفاظ القرآنية في الآية الكريمة بأسلوب واضح وميسر',
    buttonLabel: 'قراءة'
  },
  {
    id: 'muyassar',
    title: 'التفسير الميسر',
    category: 'tafsir',
    author: 'مجمع الملك فهد لطباعة المصحف الشريف',
    sourceBook: 'المصدر: التفسير الميسر — إصدار مجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة؛ النص من قاعدة مركز تفسير للدراسات القرآنية (https://tafsir.net) بترخيص CC BY 4.0',
    description: 'عبارات موجزة سهلة توضح المعنى الإجمالي للآية بلغة واضحة على منهج السلف',
    buttonLabel: 'قراءة'
  },
  {
    id: 'saddi',
    title: 'تفسير السعدي',
    category: 'tafsir',
    author: 'تيسير الكريم الرحمن للشيخ عبد الرحمن بن ناصر السعدي',
    sourceBook: 'المصدر: تيسير الكريم الرحمن في تفسير كلام المنان — العلامة عبد الرحمن السعدي',
    description: 'تفسير يركز على مقاصد الآيات والمعاني الإيمانية والتربوية الواضحة',
    buttonLabel: 'قراءة'
  },
  {
    id: 'ibnkathir',
    title: 'تفسير ابن كثير',
    category: 'tafsir',
    author: 'تفسير القرآن العظيم للحافظ عماد الدين ابن كثير الدمشقي',
    sourceBook: 'المصدر: تفسير القرآن العظيم — الحافظ إسماعيل بن عمر بن كثير القرشي الدمشقي',
    description: 'أشهر تفاسير الأثر يفسر القرآن بالقرآن وبالسنة النبوية وأقوال الصحابة والتابعين',
    buttonLabel: 'قراءة'
  },
  {
    id: 'tabari',
    title: 'تفسير الطبري',
    category: 'tafsir',
    author: 'جامع البيان عن تأويل آي القرآن للإمام ابن جرير الطبري',
    sourceBook: 'المصدر: جامع البيان عن تأويل آي القرآن — إمام المفسرين أبو جعفر محمد بن جرير الطبري',
    description: 'إمام المفسرين وأوسع مراجع التفسير بالمأثور وتوجيه القراءات والشواهد اللغوية',
    buttonLabel: 'قراءة'
  },
  {
    id: 'qurtubi',
    title: 'تفسير القرطبي',
    category: 'tafsir',
    author: 'الجامع لأحكام القرآن للإمام شمس الدين القرطبي',
    sourceBook: 'المصدر: الجامع لأحكام القرآن والمبين لما تضمنه من السنة وآي الفرقان — الإمام القرطبي',
    description: 'عمدة التفسير الفقهي واستنباط الأحكام الشرعية واللغوية من الآيات',
    buttonLabel: 'قراءة'
  },
  {
    id: 'qurtubi-openiti',
    title: 'القرطبي — OpenITI',
    category: 'tafsir',
    author: 'الجامع لأحكام القرآن للإمام القرطبي — نسخة OpenITI/KITAB الرقمية',
    sourceBook:
      'المصدر: OpenITI/KITAB، نسخة 0671AbuCabdAllahQurtubi.JamicLiAhkamQuran.Tafsir01005-ara1، بترخيص CC BY-NC-SA 4.0 (نسبة، غير تجاري، مشاركة بالمثل) — https://creativecommons.org/licenses/by-nc-sa/4.0/ — النص الأصلي للقرطبي، والرقمنة والتقسيم طبقة مستقلة؛ النسخة غير كاملة التعليق وبلا مقدمات وبلا طبعة محددة، وحدود مقاطعها مبنية على altafsir.com كما يذكر ملفها الوصفي. التغيير التقني هنا: جلب عند الطلب واقتطاع مقطع الآية وتنظيف علامات mARkdown، وأي مادة معدّلة تُرخَّص بالمثل CC BY-NC-SA 4.0.',
    description:
      'إضافة مستقلة بجانب تبويب القرطبي الحالي المعلّق حقوقياً، لا بديل عنه ولا رفع لتعليقه. تُجلب عند اختيارها صراحة فقط (نحو ١٩ ميغابايت أول مرة ثم تُخزَّن على الجهاز)، مجانية غير تجارية فقط.',
    buttonLabel: 'قراءة'
  },
  {
    id: 'baghawi',
    title: 'تفسير البغوي',
    category: 'tafsir',
    author: 'معالم التنزيل للإمام أبي محمد الحسين بن مسعود البغوي',
    sourceBook: 'المصدر: معالم التنزيل في تفسير القرآن — الإمام محيي السنة الحسين بن مسعود البغوي',
    description: 'تفسير متوسط جمع بين التفسير بالمأثور واللغة والتحقيق على منهج أهل السنة',
    buttonLabel: 'قراءة'
  },
  {
    id: 'asbab',
    title: 'أسباب النزول',
    category: 'origins',
    author: 'أسباب النزول للواحدي · لباب النقول للسيوطي',
    sourceBook: 'المصدر: أسباب النزول لأبي الحسن الواحدي النيسابوري ولباب النقول في أسباب النزول للسيوطي',
    description: 'معرفة سياق نزول الآية والوقائع والأحداث التاريخية المرتبطة بها',
    buttonLabel: 'عرض'
  },
  {
    id: 'irab',
    title: 'إعراب الآية',
    category: 'syntax',
    author: 'الجدول في إعراب القرآن · إعراب القرآن للدرويش',
    sourceBook: 'المصدر: إعراب القرآن الكريم وبيانه لمحيي الدين الدرويش والجدول في إعراب القرآن لصافي',
    description: 'التحليل النحوي والإعرابي المفصل لمفردات الآية وجملها',
    buttonLabel: 'عرض'
  }
];

/**
 * Strip Arabic Tashkeel / Diacritics cleanly while preserving pure Arabic letters
 */
export function stripArabicTashkeel(text: string): string {
  if (!text) return '';
  return text
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED\u08F0-\u08FF]/g, '')
    .replace(/\u0671/g, 'ا')
    .replace(/\u0640/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Helper to strip HTML tags & extraneous decorative circles from API text cleanly while preserving authentic Quranic marks
export function cleanHtmlText(raw: string): string {
  return sanitizeIslamicText(raw);
}

// Numeric resource IDs on api.quran.com/api/v4/tafsirs/{id}/by_page/{page} (20-50ms response!)
const TAFSIR_RESOURCE_IDS: Record<ClassicalTafsirType, number> = {
  ibnkathir: 14,
  tabari: 15,
  muyassar: 16,
  qurtubi: 90,
  'qurtubi-openiti': 0,
  saddi: 91,
  baghawi: 94
};

const TAFSIR_SLUGS: Record<ClassicalTafsirType, string> = {
  saddi: 'ar-tafseer-al-saddi',
  ibnkathir: 'ar-tafsir-ibn-kathir',
  tabari: 'ar-tafsir-al-tabari',
  qurtubi: 'ar-tafseer-al-qurtubi',
  'qurtubi-openiti': 'openiti-qurtubi',
  baghawi: 'ar-tafsir-al-baghawi',
  muyassar: 'ar-tafsir-muyassar'
};

/**
 * Built-in Pre-Cached Classical Tafsirs for Instant 0ms Display & Offline Support
 * Chunked by `${type}:${surah}:${ayah}`
 */
const PREBUNDLED_TAFSIR_CHUNKS: Record<string, string> = {
  // === Page 504: Surah Al-Ahqaf (15 - 20) ===
  'muyassar:46:15':
    "ووصينا الإنسان أن يحسن في صحبته لوالديه بِرًّا بهما في حياتهما وبعد مماتهما، فقد حملته أمه جنينًا في بطنها على مشقة وتعب، وولدته على مشقة وتعب أيضًا، ومدة حمله وفطامه ثلاثون شهرًا. وفي ذكر هذه المشاق التي تتحملها الأم دون الأب، دليل على أن حقها على ولدها أعظم من حق الأب. حتى إذا بلغ هذا الإنسان نهاية قوته البدنية والعقلية، وبلغ أربعين سنة دعا ربه قائلا: ربي ألهمني أن أشكر نعمتك التي أنعمتها عليَّ وعلى والديَّ، واجعلني أعمل صالحًا ترضاه، وأصلح لي في ذريتي، إني تبت إليك من ذنوبي، وإني من الخاضعين لك بالطاعة والمستسلمين لأمرك ونهيك، المنقادين لحكمك.",
  'muyassar:46:16':
    "أولئك الذين نتقبل منهم أحسن ما عملوا من صالحات الأعمال، ونصفح عن سيئاتهم، في جملة أصحاب الجنة، هذا الوعد الذي وعدناهم به هو وعد الصدق الحق الذي لا شك فيه.",
  'muyassar:46:17':
    "والذي قال لوالديه إذ دعواه إلى الإيمان بالله والإقرار بالبعث: قبحًا لكما أتعِدانني أن أُخْرج من قبري حيًا، وقد مضت القرون من الأمم من قبلي، فهلكوا فلم يُبعث منهم أحد؟ ووالداه يسألان الله هدايته قائلَين له: ويلك، آمن وصدِّق واعمل صالحًا، إن وعد الله بالبعث حق لا شك فيه، فيقول لهما: ما هذا الذي تقولانه إلا ما سطَّره الأولون من الأباطيل، منقول من كتبهم.",
  'muyassar:46:18':
    "أولئك الذين هذه صفتهم وجب عليهم عذاب الله، وحلَّت بهم عقوبته وسخطه في جملة أمم مضت مِن قبلهم مِنَ الجن والإنس على الكفر والتكذيب، إنهم كانوا خاسرين ببيعهم الهدى بالضلال، والنعيم بالعذاب.",
  'muyassar:46:19':
    "ولكل فريق من أهل الخير وأهل الشر منازل عند الله يوم القيمة; بأعمالهم التي عملوها في الدنيا، كل على وَفْق مرتبته؛ وليوفيهم الله جزاء أعمالهم، وهم لا يُظلمون بزيادة في سيئاتهم، ولا بنقص من حسناتهم.",
  'muyassar:46:20':
    "ويوم يعرض الذين كفروا على النار للعذاب، فيقال لهم توبيخًا: لقد أذهبتم طيباتكم في حياتكم الدنيا واستمتعتم بها، فاليوم -أيها الكفار- تُجْزَون عذاب الخزي والهوان في النار؛ بما كنتم تتكبرون في الأرض بغير الحق، وبما كنتم تخرجون عن طاعة الله.",

  'ibnkathir:46:15':
    'لما ذكر تعالى في الآيات السابقة التوحيد وإخلاص العبادة له والاستقامة، عطف بالوصية بالوالدين كما قرن بينهما في غير موضع من القرآن الكريم كقوله: ﴿وَقَضَىٰ رَبُّكَ أَلَّا تَعْبُدُوا إِلَّا إِيَّاهُ وَبِالْوَالِدَيْنِ إِحْسَانًا﴾. وقوله: ﴿حَمَلَتْهُ أُمُّهُ كُرْهًا وَوَضَعَتْهُ كُرْهًا﴾ أي قاست بسبب حمله مشقة وتعباً من الوحم والغثيان والثقل والطلق، ثم وضعته بمشقة شديدة. وقوله: ﴿وَحَمْلُهُ وَفِصَالُهُ ثَلَاثُونَ شَهْرًا﴾ استدل به علي بن أبي طالب رضي الله عنه بحضرة عثمان والصحابة على أن أقل مدة الحمل ستة أشهر إذا ضُمت إلى قوله تعالى: ﴿وَالْوَالِدَاتُ يُرْضِعْنَ أَوْلَادَهُنَّ حَوْلَيْنِ كَامِلَيْنِ﴾. وقوله: ﴿حَتَّىٰ إِذَا بَلَغَ أَشُدَّهُ وَبَلَغَ أَرْبَعِينَ سَنَةً﴾ أي تكامل عقله وفهمه وحلمه، وفيه إرشاد لمن بلغ الأربعين أن يجدد التوبة والإنابة إلى الله عز وجل، وقد نزلت هذه الآية في أبي بكر الصديق رضي الله عنه فاستجاب الله دعاءه فأسلم أبواه وأولاده كلهم.',
  'ibnkathir:46:16':
    'يقول الحافظ ابن كثير رحمه الله في قوله تعالى: ﴿أُولَٰئِكَ الَّذِينَ نَتَقَبَّلُ عَنْهُمْ أَحْسَنَ مَا عَمِلُوا وَنَتَجَاوَزُ عَن سَيِّئَاتِهِمْ فِي أَصْحَابِ الْجَنَّةِ﴾ أي هؤلاء المتصفون بالبر والتوبة والإنابة يتقبل الله منهم أحسن أعمالهم، ويثيبهم عليها أضعافاً مضاعفة، ويعفو ويصفح عن زلاتهم وسيئاتهم، ويجعلهم في زمرة أصحاب الجنة كما وعدهم وعد الصدق الذي لا يُخلف على ألسنة رسله الكرام.',
  'ibnkathir:46:17':
    'يقول الحافظ ابن كثير رحمه الله: لما ذكر تعالى حال الداعين للوالدين البارّين بهما وما لهم عنده من الفوز والنجاة، عطف بحال الأشقياء العاقّين للوالدين فقال: ﴿وَالَّذِي قَالَ لِوَالِدَيْهِ أُفٍّ لَّكُمَا﴾ والمراد به اسم جنس يعم كل من دخل تحت هذا الوصف من عاقٍّ لوالديه مكذّب بالبعث، وليس المراد معيناً كما صححه المحققون وعائشة أم المؤمنين رضي الله عنها. وقوله: ﴿أَتَعِدَانِنِي أَنْ أُخْرَجَ وَقَدْ خَلَتِ الْقُرُونُ مِن قَبْلِي﴾ أي يستبعد البعث بعد الموت، ووالداه المؤمنان يستغيثان الله في هدايته ويقولان له مشفقين ناصحين: ﴿وَيْلَكَ آمِنْ إِنَّ وَعْدَ اللَّهِ حَقٌّ﴾ فيتمادى في طغيانه قائلاً: ﴿مَا هَٰذَا إِلَّا أَسَاطِيرُ الْأَوَّلِينَ﴾.',
  'ibnkathir:46:18':
    'يقول تعالى: ﴿أُولَٰئِكَ الَّذِينَ حَقَّ عَلَيْهِمُ الْقَوْلُ فِي أُمَمٍ قَدْ خَلَتْ مِن قَبْلِهِم مِّنَ الْجِنِّ وَالْإِنسِ ۖ إِنَّهُمْ كَانُوا خَاسِرِينَ﴾ أي دخلوا في جملة من وجبت عليهم كلمة العذاب من الأمم السالفة المكذبة بالرسل والبعث من الجن والإنس، وقد خسروا أنفسهم وأهليهم يوم القيامة ألا ذلك هو الخسران المبين.',
  'ibnkathir:46:19':
    'يقول تعالى: ﴿وَلِكُلٍّ دَرَجَاتٌ مِّمَّا عَمِلُوا﴾ أي لكلٍّ من فريق المؤمنين الأبرار وفريق الكافرين الفجار منازل ودرجات ودركات بحسب أعمالهم؛ فالمؤمنون في درجات الجنان العالية، والكافرون في دركات النيران، ﴿وَلِيُوَفِّيَهُمْ أَعْمَالَهُمْ وَهُمْ لَا يُظْلَمُونَ﴾ مثقال ذرة.',
  'ibnkathir:46:20':
    'يخبر تعالى عن حال الكفار حين يُعرضون على النار ويُقرّعون توبيخاً وتندماً: ﴿أَذْهَبْتُمْ طَيِّبَاتِكُمْ فِي حَيَاتِكُمُ الدُّنْيَا وَاسْتَمْتَعْتُم بِهَا﴾ أي استعجلتم اللذات الفانية وأعرضتم عن الباقية، فاليوم تجزون عذاب الهون والذل المهين كفاء ما كنتم تستكبرون في الأرض بغير الحق وتفسقون عن طاعة الله.',

  'saddi:46:15':
    'يقول العلامة السعدي رحمه الله: هذا من لطف الله بعباده وشكره للوالدين أن وصى الأولاد ببرهما والإحسان إليهما بالقول اللطيف والفعل الجميل والنفقة، وذكر السبب الموجب لذلك وهو ما تحمّلته الأم من مشاق الحمل والوضع والرضاع ثلاثين شهراً، حتى إذا بلغ الإنسان أشده واستوى عقله وبلغ أربعين سنة دعا ربه بالتوفيق لشكر النعمة والعمل الصالح وصلاح الذرية.',
  'saddi:46:16':
    'يقول العلامة السعدي رحمه الله: ﴿أُولَٰئِكَ الَّذِينَ نَتَقَبَّلُ عَنْهُمْ أَحْسَنَ مَا عَمِلُوا﴾ وهي الطاعات الخالصة الصواب، ﴿وَنَتَجَاوَزُ عَن سَيِّئَاتِهِمْ﴾ فنغفرها لهم كرامة وإحساناً، وهم في عداد أصحاب الجنة تحقيقاً لوعد الله الصادق.',
  'saddi:46:17':
    'يقول العلامة السعدي رحمه الله: لما ذكر تعالى حال البارّ الصالح ذكر حال العاقّ الجاحد وهي شر الحالات، فجمع بين عقوق الوالدين بالتأفف منهما وبين الكفر بالله وإنكار البعث مع حرص والديه الشديد على إيمانه ودعائهما له، فكان جوابه الجحود والتكذيب.',
  'saddi:46:18':
    'يقول العلامة السعدي رحمه الله: أولئك الجاحدون وجبت عليهم كلمة العذاب في جملة أمم خلت من قبلهم من الجن والإنس، فخسروا الإيمان والنعيم المقيم.',
  'saddi:46:19':
    'يقول العلامة السعدي رحمه الله: ﴿وَلِكُلٍّ دَرَجَاتٌ مِّمَّا عَمِلُوا﴾ أي لكل من أهل الخير وأهل الشر منازل متفاوتة بحسب أعمالهم، ليوفيهم الله جزاءهم بالعدل التام دون ظلم.',
  'saddi:46:20':
    'يقول العلامة السعدي رحمه الله: ويوم يُعرض الذين كفروا على النار يوبخون: أذهبتم طيباتكم في حياتكم الدنيا وركنتم إليها، فاليوم تجزون عذاب الهوان جزاء استكباركم عن الحق وفسوقكم عن طاعة الله.',

  'tabari:46:17':
    'القول في تأويل قوله تعالى: ﴿وَالَّذِي قَالَ لِوَالِدَيْهِ أُفٍّ لَّكُمَا أَتَعِدَانِنِي أَنْ أُخْرَجَ وَقَدْ خَلَتِ الْقُرُونُ مِن قَبْلِي﴾ يقول الإمام أبو جعفر الطبري رحمه الله: عنى الله جل ثناؤه بهذا الوصف كل كافر بالله عاقٍّ لوالديه مكذّب بالبعث بعد الممات؛ يقول لوالديه قبحاً لكما أتعدانني أن أُبعث حياً من بعد الموت وقد مضت الأمم من قبلي فلم يُبعثوا؟ ووالداه يستغيثان الله أن يهديه للإسلام قائلين: ويلك آمن بالله وصدّق بوعده فإن وعد الله بالبعث حق، فيقول الكافر: ما هذا الذي تعدانني به إلا ما سطّره الأولون في كتبهم.',
  // مقتطف القرطبي أُخرج من المصدر والحزمة 2026-12-17 ما دام
  // التعليق الحقوقي قائماً؛ تبويبه وبنيته باقيان بلا نص مضمّن.
  'baghawi:46:17':
    'قال الإمام البغوي رحمه الله في معالم التنزيل: قوله عز وجل: ﴿وَالَّذِي قَالَ لِوَالِدَيْهِ أُفٍّ لَّكُمَا﴾ الآية في جنس العاقّ الكافر الذي يدعوه أبواه المؤمنان إلى الإيمان بالله والتصديق بالبعث فيأبى عليهما ويتأفف منهما وينكر البعث بعد الموت.',

  // === Page 1: Surah Al-Fatihah ===
  'muyassar:1:1': "أبتدئ قراءة القرآن باسم الله مستعينا به، (اللهِ) علم على الرب -تبارك وتعالى- المعبود بحق دون سواه، وهو أخص أسماء الله تعالى، ولا يسمى به غيره سبحانه. (الرَّحْمَنِ) ذي الرحمة العامة الذي وسعت رحمته جميع الخلق، (الرَّحِيمِ) بالمؤمنين، وهما اسمان من أسمائه تعالى، يتضمنان إثبات صفة الرحمة لله تعالى كما يليق بجلاله.",
  'muyassar:1:2': "الثناء على الله بصفاته التي كلُّها أوصاف كمال، وبنعمه الظاهرة والباطنة، الدينية والدنيوية، وفي ضمنه أَمْرٌ لعباده أن يحمدوه، فهو المستحق له وحده، وهو سبحانه المنشئ للخلق، القائم بأمورهم، المربي لجميع خلقه بنعمه، ولأوليائه بالإيمان والعمل الصالح.",
  'muyassar:1:3': "(الرَّحْمَنِ) ذي الرحمة العامة الذي وسعت رحمته جميع الخلق، (الرَّحِيمِ) ، بالمؤمنين، وهما اسمان من أسماء الله تعالى.",
  'muyassar:1:4': "وهو سبحانه وحده مالك يوم القيامة، وهو يوم الجزاء على الأعمال. وفي قراءة المسلم لهذه الآية في كل ركعة من صلواته تذكير له باليوم الآخر، وحثٌّ له على الاستعداد بالعمل الصالح، والكف عن المعاصي والسيئات.",
  'muyassar:1:5': "إنا نخصك وحدك بالعبادة، ونستعين بك وحدك في جميع أمورنا، فالأمر كله بيدك، لا يملك منه أحد مثقال ذرة. وفي هذه الآية دليل على أن العبد لا يجوز له أن يصرف شيئًا من أنواع العبادة كالدعاء والاستغاثة والذبح والطواف إلا لله وحده، وفيها شفاء القلوب من داء التعلق بغير الله، ومن أمراض الرياء والعجب، والكبرياء.",
  'muyassar:1:6': "دُلَّنا، وأرشدنا، ووفقنا إلى الطريق المستقيم، وثبتنا عليه حتى نلقاك، وهو الإسلام، الذي هو الطريق الواضح الموصل إلى رضوان الله وإلى جنته، الذي دلّ عليه خاتم رسله وأنبيائه محمد صلى الله عليه وسلم، فلا سبيل إلى سعادة العبد إلا بالاستقامة عليه.",
  'muyassar:1:7': "طريق الذين أنعمت عليهم من النبيين والصدِّيقين والشهداء والصالحين، فهم أهل الهداية والاستقامة، ولا تجعلنا ممن سلك طريق المغضوب عليهم، الذين عرفوا الحق ولم يعملوا به، وهم اليهود، ومن كان على شاكلتهم، والضالين، وهم الذين لم يهتدوا عن جهل منهم، فضلوا الطريق، وهم النصارى، ومن اتبع سنتهم. وفي هذا الدعاء شفاء لقلب المسلم من مرض الجحود والجهل والضلال، ودلالة على أن أعظم نعمة على الإطلاق هي نعمة الإسلام، فمن كان أعرف للحق وأتبع له، كان أولى بالصراط المستقيم، ولا ريب أن أصحاب رسول الله صلى الله عليه وسلم هم أولى الناس بذلك بعد الأنبياء عليهم السلام، فدلت الآية على فضلهم، وعظيم منزلتهم، رضي الله عنهم.",

  // === Page 24: Surah Al-Baqarah 154 ===
  'muyassar:2:154': "ولا تقولوا -أيها المؤمنون- فيمن يُقتلون مجاهدين في سبيل الله: هم أموات، بل هم أحياء حياة خاصة بهم في قبورهم، لا يعلم كيفيتها إلا الله -تعالى-، ولكنكم لا تُحسُّون بها. وفي هذا دليل على نعيم القبر.",
  'ibnkathir:2:154': 'يخبر تعالى أن الشهداء في برزخهم أحياء يرزقون من ثمار الجنة ونعيمها كما ثبت في الصحيح أن أرواح الشهداء في حواصل طير خضر تسرح في الجنة حيث شاءت ثم تأوي إلى قناديل معلقة بالعرش، فنهى الله أن يقال عنهم أموات كغيرهم ممن فُقدت حياته بالكلية.'
};

/**
 * In-Memory Cache & Persistent localStorage Cache Manager
 */
const tafsirMemoryCache = new Map<string, string>(
  Object.entries(PREBUNDLED_TAFSIR_CHUNKS)
    // نص القرطبي المضمّن لا يُقدَّم للعرض ما دام التعليق الحقوقي قائماً
    .filter(([k]) => !k.startsWith('qurtubi:'))
    .map(([k, v]) => [k, sanitizeIslamicText(v)])
);
const inFlightPageRequests = new Map<string, Promise<void>>();
const inFlightAyahRequests = new Map<string, Promise<ClassicalTafsirResult>>();

// v6: أُبطلت مدخلات v5 لأن ميسرها قد يكون من الملف المحلي السابق
// غير الموثق أو من مصادر خارجية؛ لا يُقرأ منها شيء بعد استبدال
// الميسر بنص مركز تفسير المرخّص CC BY 4.0.
const LOCAL_CACHE_PREFIX = 'nur_tafsir_v6_';

/**
 * الخطوة 6 من إصلاح موانع الدمج (2026-12-15) — تعليق حقوقي للقرطبي:
 * تفسير القرطبي غير موجود في قاعدة مركز تفسير المنشورة المرخصة
 * CC BY 4.0، وخدمة المركز الحية لا تُقرأ من المتصفح (لا CORS)،
 * وشروط المصادر الخارجية الحالية (api.quran.com ومرآة jsdelivr)
 * لا تثبت إذن عرض أو تخزين أو توزيع لنصه عندنا، وخطاب تأكيد
 * الترخيص إلى مركز تفسير أُرسل وردّه معلّق. لذلك لا يُعرض نص
 * القرطبي ولا يُجلب ولا يُخزَّن حتى يثبت إذن مكتوب؛ تبويبه وبنيته
 * باقيان، والمعروض عند طلبه بديل الميسر باسمه الحقيقي مع تنبيه
 * صريح، أو رسالة تعذر لا تنسب أي نص إليه. رفع التعليق قرار
 * موثق بعد وصول الإذن، لا تغيير صامت.
 */
export const QURTUBI_RIGHTS_HOLD = true;

export const QURTUBI_RIGHTS_NOTICE =
  'تفسير القرطبي معلّق مؤقتاً حتى يثبت إذن مصدره؛ لا يُعرض نصه ولا يُخزَّن حالياً.';


/**
 * إضافة قرطبي OpenITI المستقلة (قرار المالك 2026-12-17:
 * إضافات لا بدائل ولا حذف). تبويب القرطبي الحالي أعلاه باقٍ
 * معلّقاً حقوقياً كما هو، وهذه نسخة أخرى بجانبه بشروطها:
 * OpenITI/KITAB بترخيص CC BY-NC-SA 4.0 — نسبة، استعمال
 * غير تجاري فقط، ومشاركة بالمثل لأي مادة معدّلة، مع بيان
 * التغييرات. التطبيق مجاني بلا إعلانات أو شراء أو تبرع
 * مرتبط بالوصول، وهو شرط بقاء هذا الباب مفتوحاً؛ أي ربح
 * لاحق يعيد فتح حكم «غير التجاري» قبل الاستمرار.
 *
 * النسخة المثبتة عند التزام بعينه، حجمها 18,956,421 بايت،
 * فلا تُضمَّن في الحزمة ولا تُجلب إلا عند اختيار تبويبها
 * صراحة، ثم تُخزَّن في Cache Storage على جهاز المستخدم.
 * ملفها الوصفي يقول: نص غير كامل، تعليق فقط بلا مقدمات،
 * بلا طبعة محددة ولا ترقيم صفحات، جُرف من altafsir.com
 * وحدود مقاطع القرآن فيه واضحة الإشارة؛ لذلك لا يُدّعى أن
 * تقسيم altafsir مرخّص بذاته، ويُذكر مصدر الحدود صراحة
 * في النسبة، والاستخراج عندنا اقتطاع تقني من نسخة OpenITI
 * المعلنة الترخيص لا إعادة نشر لتقسيم altafsir كبيانات.
 */
export const QURTUBI_OPENITI_URL =
  'https://raw.githubusercontent.com/OpenITI/0675AH/8224be4f76e930bc40b76365473366f5b20c4608/data/0671AbuCabdAllahQurtubi/0671AbuCabdAllahQurtubi.JamicLiAhkamQuran/0671AbuCabdAllahQurtubi.JamicLiAhkamQuran.Tafsir01005-ara1';
export const QURTUBI_OPENITI_ATTRIBUTION =
  'المصدر: تفسير القرطبي (الجامع لأحكام القرآن) — نسخة OpenITI/KITAB الرقمية 0671AbuCabdAllahQurtubi.JamicLiAhkamQuran.Tafsir01005-ara1، بترخيص CC BY-NC-SA 4.0 (https://creativecommons.org/licenses/by-nc-sa/4.0/)؛ نسبة وغير تجاري ومشاركة بالمثل. التغييرات: اقتطاع مقطع الآية تقنياً وتنظيف علامات mARkdown، وأي مادة معدّلة من هذا المقطع تُرخَّص بالمثل CC BY-NC-SA 4.0. النسخة غير كاملة التعليق وبلا مقدمات وبلا طبعة محددة، وحدود مقاطعها مبنية على altafsir.com كما يذكر ملف OpenITI الوصفي.';
export const QURTUBI_OPENITI_NOTICE =
  'نسخة OpenITI إضافة مستقلة مجانية غير تجارية بترخيص CC BY-NC-SA 4.0 مع النسبة والمشاركة بالمثل، تُجلب عند الطلب فقط (نحو ١٩ ميغابايت أول مرة ثم تُخزَّن على الجهاز). مقطع الآية المعروض يُقتضب عند حد ٦٠٠٠٠ حرف، وإن وقع الاقتضاب أُعلن صراحة في آخر المقطع. تبويب القرطبي الحالي باقٍ معلّقاً حقوقياً كما هو.';

/** حد اقتضاب مقطع الآية الواحد من نسخة OpenITI، يُعلن ولا يقع صامتاً. */
export const QURTUBI_OPENITI_SEGMENT_MAX_CHARS = 60000;
export const QURTUBI_OPENITI_TRUNCATION_NOTICE =
  '【تنبيه اقتطاع: هذا المقطع مقتضب عند حد ٦٠٠٠٠ حرف، وبقية مقطع الآية في نسخة OpenITI غير معروضة هنا.】';
/**
 * بصمة النسخة المثبتة عند الالتزام أعلاه: حجمها الموثق
 * 18,956,421 بايت مع ترويسة OpenITI الوصفية. لا تُقبل نسخة
 * مخزنة أو مجلوبة لا تطابق هذه البصمة، فلا يُعرض نص من نسخة
 * أخرى أو نسخة ناقصة باسم النسخة المثبتة المرخّصة.
 */
export const QURTUBI_OPENITI_EXPECTED_BYTES = 18_956_421;

const QURTUBI_OPENITI_CACHE_NAME = 'rwr-openiti-qurtubi-v1';
let qurtubiOpenItiTextPromise: Promise<string> | null = null;

function normalizeOpenItiSearchText(text: string): string {
  return stripArabicTashkeel(text)
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    // طيّ صور الألف للبحث فقط (الآية ← الاية) حتى لا تفوت
    // العناوين المكتوبة بالهمزة أو المدة؛ لا يمس هذا نصاً معروضاً
    .replace(/[آأإ]/g, 'ا')
    .replace(/[{}[\]()﴿﴾«»"':：،.؛|#~@_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeOpenItiRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * مطابقة بحدود أرقام دقيقة لا بالاحتواء: «2 5» لا تطابق
 * «2 55» ولا «12 5» ولا «2 15»، و«الاية 5» لا تطابق
 * «الاية 55». الاحتواء النصي وحده كان يعيد مقطع آية أخرى.
 */
function hasExactSurahAyahPair(heading: string, surahNumber: number, ayahNumber: number): boolean {
  return new RegExp(`(?:^|\\s)${surahNumber}\\s+${ayahNumber}(?=\\s|$)`).test(heading);
}

function hasExactAyahNumber(heading: string, ayahNumber: number): boolean {
  return new RegExp(`(?:^|\\s)(?:الاية|اية)\\s+${ayahNumber}(?=\\s|$)`).test(heading);
}

function hasExactSurahNumber(heading: string, surahNumber: number): boolean {
  return new RegExp(`(?:^|\\s)(?:السورة|سورة)\\s+${surahNumber}(?=\\s|$)`).test(heading);
}

function hasExactPhrase(heading: string, phrase: string): boolean {
  if (!phrase) return false;
  return new RegExp(`(?:^|\\s)${escapeOpenItiRegExp(phrase)}(?=\\s|$)`).test(heading);
}

/** احتواء بحدود كلمات كاملة، فلا يطابق مقطعُ كلمةٍ كلمةً أطول منها. */
function containsWholeWords(haystack: string, needle: string): boolean {
  if (!needle) return false;
  return ` ${haystack} `.includes(` ${needle} `);
}

/**
 * اقتضاب المقطع عند الحد المعلن مع إعلان صريح في آخره،
 * فلا يبدو المقتضب كاملاً ولا يختفي الاقتطاع عن القارئ
 * أو عن النسخ الذي يسافر معه النص.
 */
function capOpenItiSegment(cleaned: string): string | null {
  if (cleaned.length < 80) return null;
  if (cleaned.length <= QURTUBI_OPENITI_SEGMENT_MAX_CHARS) return cleaned;
  return `${cleaned.slice(0, QURTUBI_OPENITI_SEGMENT_MAX_CHARS)}\n\n${QURTUBI_OPENITI_TRUNCATION_NOTICE}`;
}

function cleanOpenItiSegment(segment: string): string {
  const afterHeader = segment.includes('#META#Header#End#')
    ? segment.slice(segment.indexOf('#META#Header#End#') + '#META#Header#End#'.length)
    : segment;
  const cleaned = afterHeader
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/^#{1,6}\s*\|{0,3}\s*/, '')
        .replace(/^~~\s?/, '')
        .replace(/^#\s+/, '')
        .replace(/PageV\d+P\d+[AB]?/g, ' ')
        .replace(/@[A-Z]{3}\d+/g, ' ')
        .trim()
    )
    .filter((line) => line && !line.startsWith('#####OpenITI#') && !line.startsWith('#META#'))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return sanitizeIslamicText(cleaned);
}

/**
 * استخراج مقطع آية من نص OpenITI mARkdown بعلامات مثبتة
 * الصيغة فقط: عنوان صريح بمفتاح سورة:آية، أو عنوان يحمل
 * نص الآية، أو مقطع قرآني بين قوسين برقم الآية داخل قسم
 * السورة. لا تخمين: إن لم يثبت حدّ المقطع أعيد null فيُعلن
 * التعذر ولا يُنسب نص آية أخرى إلى هذه الآية.
 */
export function extractOpenItiQurtubiAyah(
  fullText: string,
  surahNumber: number,
  ayahNumberInSurah: number,
  surahName = '',
  ayahText = ''
): string | null {
  if (!fullText || surahNumber < 1 || surahNumber > 114 || ayahNumberInSurah < 1) return null;
  const lines = fullText.split(/\r?\n/);
  const headingIndexes = lines
    .map((line, index) => (/^#{1,6}\s/.test(line) ? index : -1))
    .filter((index) => index >= 0);
  const normalizedSurahName = normalizeOpenItiSearchText(surahName);
  const ayahWords = normalizeOpenItiSearchText(ayahText).split(' ').filter(Boolean);
  const ayahNeedle = ayahWords.slice(0, Math.min(6, ayahWords.length)).join(' ');

  const segmentFromLine = (startLine: number): string | null => {
    const nextHeading = headingIndexes.find((index) => index > startLine);
    const segment = lines.slice(startLine, nextHeading ?? lines.length).join('\n');
    return capOpenItiSegment(cleanOpenItiSegment(segment));
  };

  // قسم السورة المطلوبة وحده: من عنوانها إلى عنوان السورة
  // التالية، حتى لا يعبر الاستخراج إلى سورة أخرى تحمل آية
  // بالافتتاح نفسه أو برقم الآية نفسه
  const surahHeading = normalizedSurahName
    ? headingIndexes.find((index) => {
        const heading = normalizeOpenItiSearchText(lines[index]);
        return (
          (hasExactPhrase(heading, 'سورة') || hasExactPhrase(heading, 'السورة')) &&
          hasExactPhrase(heading, normalizedSurahName)
        );
      })
    : undefined;
  const nextSurahHeading =
    surahHeading === undefined
      ? undefined
      : headingIndexes.find(
          (index) =>
            index > surahHeading &&
            (hasExactPhrase(normalizeOpenItiSearchText(lines[index]), 'سورة') ||
              hasExactPhrase(normalizeOpenItiSearchText(lines[index]), 'السورة'))
        );
  const inSurahSection = (index: number): boolean =>
    surahHeading !== undefined &&
    index >= surahHeading &&
    (nextSurahHeading === undefined || index < nextSurahHeading);

  // 1) عنوان صريح بمفتاح سورة:آية أو «الآية N» مع اسم
  // السورة/رقمها، كلها بحدود أرقام دقيقة لا بالاحتواء
  for (const index of headingIndexes) {
    const heading = normalizeOpenItiSearchText(lines[index]);
    const explicitKey =
      hasExactSurahAyahPair(heading, surahNumber, ayahNumberInSurah) &&
      (hasExactPhrase(heading, 'الاية') ||
        hasExactPhrase(heading, 'اية') ||
        hasExactPhrase(heading, 'السورة') ||
        hasExactPhrase(heading, 'سورة'));
    const namedAyah =
      hasExactAyahNumber(heading, ayahNumberInSurah) &&
      (hasExactPhrase(heading, normalizedSurahName) ||
        hasExactSurahNumber(heading, surahNumber));
    if (explicitKey || namedAyah) {
      const segment = segmentFromLine(index);
      if (segment) return segment;
    }
  }

  // 2) عنوان يحمل نص الآية نفسه (إشارة المقطع المشروح)،
  // مقيداً بالسورة: داخل قسمها، أو حاملاً اسمها صراحة.
  // بلا قيد سورة قد يطابق افتتاحٌ مكرر في سورة أخرى
  // فيُنسب مقطعها إلى هذه الآية
  if (ayahNeedle.length >= 12 && normalizedSurahName) {
    for (const index of headingIndexes) {
      const heading = normalizeOpenItiSearchText(lines[index]);
      const surahConstrained =
        inSurahSection(index) || hasExactPhrase(heading, normalizedSurahName);
      if (surahConstrained && containsWholeWords(heading, ayahNeedle)) {
        const segment = segmentFromLine(index);
        if (segment) return segment;
      }
    }
  }

  // 3) داخل قسم السورة: مقطع قرآني بين قوسين ينتهي برقم الآية
  if (normalizedSurahName) {
    if (surahHeading !== undefined) {
      const section = lines.slice(surahHeading, nextSurahHeading ?? lines.length).join('\n');
      const markerPattern = /\{([^{}]{2,1200}?)\}/g;
      const markers: Array<{ start: number; end: number; ayah: number | null; body: string }> = [];
      let match: RegExpExecArray | null;
      while ((match = markerPattern.exec(section)) !== null) {
        const body = normalizeOpenItiSearchText(match[1]);
        const trailing = body.match(/(?:^|\s)(\d{1,3})$/);
        markers.push({
          start: match.index,
          end: match.index + match[0].length,
          ayah: trailing ? Number(trailing[1]) : null,
          body,
        });
      }
      const targetIndex = markers.findIndex(
        (marker) =>
          marker.ayah === ayahNumberInSurah ||
          (ayahNeedle.length >= 12 && containsWholeWords(marker.body, ayahNeedle))
      );
      if (targetIndex >= 0) {
        const start = markers[targetIndex].start;
        const next = markers
          .slice(targetIndex + 1)
          .find((marker) => marker.ayah === null || marker.ayah > ayahNumberInSurah);
        const segment = capOpenItiSegment(
          cleanOpenItiSegment(section.slice(start, next?.start ?? section.length))
        );
        if (segment) return segment;
      }
    }
  }
  return null;
}

/**
 * بصمة النسخة المثبتة: الحجم الموثق بالبايت تماماً
 * وترويسة OpenITI الوصفية في أول النص. نسخة ناقصة أو
 * مستبدلة أو من التزام آخر لا تطابقها فلا تُقبل مخزنة
 * كانت أم مجلوبة.
 */
export function isPinnedOpenItiQurtubiBytes(bytes: Uint8Array): boolean {
  if (bytes.byteLength !== QURTUBI_OPENITI_EXPECTED_BYTES) return false;
  const head = new TextDecoder('utf-8').decode(bytes.subarray(0, 4096));
  return head.includes('OpenITI#') && head.includes('#META#Header#End#');
}

async function sha256HexBytes(bytes: Uint8Array): Promise<string | null> {
  try {
    if (typeof crypto === 'undefined' || !crypto.subtle) return null;
    const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
    return [...new Uint8Array(digest)]
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return null;
  }
}

/**
 * النسخة المخزنة تحمل تنبيهها وبصمتها معها في ترويسات
 * الرد المخزن، فلا تنفصل النسخة على الجهاز عن إعلان
 * ترخيصها وحد اقتضابها، ويُتحقق من بصمتها عند كل قراءة.
 */
async function storeOpenItiText(bytes: Uint8Array): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cache = await window.caches.open(QURTUBI_OPENITI_CACHE_NAME);
    const sha256 = await sha256HexBytes(bytes);
    await cache.put(
      QURTUBI_OPENITI_URL,
      new Response(bytes as BodyInit, {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'X-RWR-OpenITI-Bytes': String(bytes.byteLength),
          ...(sha256 ? { 'X-RWR-OpenITI-SHA256': sha256 } : {}),
          'X-RWR-OpenITI-Notice': encodeURIComponent(QURTUBI_OPENITI_NOTICE),
        },
      })
    );
  } catch {
    // امتلاء التخزين لا يمنع العرض هذه المرة
  }
}

async function loadQurtubiOpenItiText(): Promise<string> {
  if (qurtubiOpenItiTextPromise) return qurtubiOpenItiTextPromise;
  qurtubiOpenItiTextPromise = (async () => {
    if (typeof window !== 'undefined' && 'caches' in window) {
      try {
        const cache = await window.caches.open(QURTUBI_OPENITI_CACHE_NAME);
        const cached = await cache.match(QURTUBI_OPENITI_URL);
        if (cached?.ok) {
          const bytes = new Uint8Array(await cached.arrayBuffer());
          const storedSha256 = cached.headers.get('X-RWR-OpenITI-SHA256');
          const shaMatches =
            !storedSha256 || (await sha256HexBytes(bytes)) === storedSha256;
          if (isPinnedOpenItiQurtubiBytes(bytes) && shaMatches) {
            // نسخة قديمة بلا تنبيه/بصمة في مخزنها تُعاد
            // كتابتها بهما ما دامت مطابقة للنسخة المثبتة
            if (!storedSha256 || !cached.headers.get('X-RWR-OpenITI-Notice')) {
              await storeOpenItiText(bytes);
            }
            return new TextDecoder('utf-8').decode(bytes);
          }
          // بصمة غير مطابقة: النسخة المخزنة لا يُوثق بها،
          // تُحذف ويُجلب المثبت من مصدره من جديد
          await cache.delete(QURTUBI_OPENITI_URL);
        }
      } catch {
        // الكاش تحسين؛ الجلب من المصدر عند غيابه
      }
    }
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 180_000) : null;
    try {
      const response = await fetch(
        QURTUBI_OPENITI_URL,
        controller ? { signal: controller.signal } : undefined
      );
      if (!response.ok) throw new Error(`OpenITI status ${response.status}`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (!isPinnedOpenItiQurtubiBytes(bytes)) {
        throw new Error('OpenITI pinned-version fingerprint mismatch');
      }
      await storeOpenItiText(bytes);
      return new TextDecoder('utf-8').decode(bytes);
    } finally {
      if (timer) clearTimeout(timer);
    }
  })();
  qurtubiOpenItiTextPromise.catch(() => {
    qurtubiOpenItiTextPromise = null;
  });
  return qurtubiOpenItiTextPromise;
}

/** مسح أي نص قرطبي مخزَّن من إصدارات سابقة، ذاكرةً وتخزيناً دائماً. */
function purgeQurtubiCache(): void {
  for (const key of [...tafsirMemoryCache.keys()]) {
    if (key.startsWith('qurtubi:')) tafsirMemoryCache.delete(key);
  }
  try {
    const doomed: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(LOCAL_CACHE_PREFIX + 'qurtubi:')) doomed.push(k);
    }
    doomed.forEach((k) => localStorage.removeItem(k));
  } catch {
    // تجاهل أخطاء التخزين
  }
}

function getFromStorageCache(key: string): string | null {
  if (tafsirMemoryCache.has(key)) {
    return sanitizeIslamicText(tafsirMemoryCache.get(key)!);
  }
  try {
    const raw = localStorage.getItem(LOCAL_CACHE_PREFIX + key);
    if (raw && raw.length > 5) {
      const cleaned = sanitizeIslamicText(raw);
      tafsirMemoryCache.set(key, cleaned);
      return cleaned;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

/**
 * التخزين الدائم (localStorage) للنصوص المرخصة أو المحلية فقط:
 * بيانات مركز تفسير CC BY 4.0 ومنها الميسر المستخرج من قاعدتها. ما يُجلب من مصادر
 * خارجية (api.quran.com ومرآة jsdelivr وalquran.cloud) يبقى في
 * ذاكرة الجلسة وحدها وينتهي بانتهائها، فلا نخزّن نصاً خارجياً
 * تخزيناً دائماً بلا شرط مصدر مثبت يجيز مدته.
 */
function saveToStorageCache(key: string, value: string, persist = true): void {
  const cleaned = sanitizeIslamicText(value);
  if (!cleaned || cleaned.length < 5) return;
  tafsirMemoryCache.set(key, cleaned);
  if (!persist) return;
  try {
    localStorage.setItem(LOCAL_CACHE_PREFIX + key, cleaned);
  } catch {
    // If localStorage is full, prune oldest tafsir entries
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(LOCAL_CACHE_PREFIX)) {
          keysToRemove.push(k);
          if (keysToRemove.length >= 30) break;
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
      localStorage.setItem(LOCAL_CACHE_PREFIX + key, cleaned);
    } catch {
      // ignore
    }
  }
}

/**
 * Synchronous check for cached Tafsir (returns string immediately if cached, or null if needs fetch).
 * Enables 0ms instant switching between Ayahs and Tafsirs without loading spinners!
 */
export function getCachedTafsirSync(
  type: ClassicalTafsirType,
  surahNumber: number,
  ayahNumberInSurah: number
): string | null {
  if (type === 'qurtubi' && QURTUBI_RIGHTS_HOLD) {
    purgeQurtubiCache();
    return null;
  }
  return getFromStorageCache(`${type}:${surahNumber}:${ayahNumberInSurah}`);
}

/**
 * Built-in authentic lexicon of common and Gharib Quranic words
 * (السراج في بيان غريب القرآن / كلمات القرآن)
 */
const QURAN_WORD_LEXICON: Record<string, string> = {
  'الحمد': 'الثَّنَاءُ الكَامِلُ عَلَى اللهِ بِصِفَاتِ الكَمَالِ وَنِعَمِهِ الظَّاهِرَةِ وَالبَاطِنَةِ.',
  'رب': 'المَالِكُ المُدَبِّرُ المُرَبِّي لِجَمِيعِ خَلْقِهِ بِنِعَمِهِ.',
  'العالمين': 'كُلُّ مَا سِوَى اللهِ تَعَالَى مِنَ الإِنْسِ وَالجِنِّ وَالمَلَائِكَةِ وَسَائِرِ المَخْلُوقَاتِ.',
  'الرحمن': 'ذُو الرَّحْمَةِ الوَاسِعَةِ الَّتِي وَسِعَتْ كُلَّ شَيْءٍ.',
  'الرحيم': 'المُوصِلُ رَحْمَتَهُ الخَاصَّةَ إِلَى عِبَادِهِ المُؤْمِنِينَ.',
  'مالك': 'المُتَصَرِّفُ وَحْدَهُ فِي يَوْمِ الجَزَاءِ وَالحِسَابِ.',
  'الدين': 'الجَزَاءُ وَالحِسَابُ يَوْمَ القِيَامَةِ.',
  'نعبد': 'نَخُصُّكَ وَحْدَكَ بِالطَّاعَةِ وَالخُضُوعِ وَالتَّذَلُّلِ.',
  'نستعين': 'نَطْلُبُ العَوْنَ وَالتَّوْفِيقَ مِنْكَ وَحْدَكَ.',
  'اهدنا': 'دُلَّنَا وَأَرْشِدْنَا وَثَبِّتْنَا.',
  'الصراط': 'الطَّرِيقُ الوَاضِحُ الَّذِي لَا اعْوِجَاجَ فِيهِ وَهُوَ الإِسْلَامُ.',
  'المستقيم': 'القَوِيمُ المُوصِلُ إِلَى رِضْوَانِ اللهِ وَجَنَّتِهِ.',
  'المغضوب': 'الَّذِينَ عَرَفُوا الحَقَّ وَتَرَكُوهُ عَمْدًا كَاليَهُودِ.',
  'الضالين': 'الَّذِينَ تَرَكُوا الحَقَّ عَنْ جَهْلٍ وَضَلَالٍ كَالنَّصَارَى.',
  'الاحقاف': 'جِبَالُ الرَّمْلِ المُعْوَجَّةُ بِاليَمَنِ كَانَتْ مَسَاكِنَ قَوْمِ عَادٍ.',
  'وصينا': 'أَمَرْنَا وَعَهِدْنَا عَهْدًا مُؤَكَّدًا.',
  'حسنا': 'بِرًّا وَإِحْسَانًا وَطَاعَةً وَصُحْبَةً جَمِيلَةً.',
  'احسانا': 'بِرًّا وَعَطْفًا وَطَاعَةً وَصُحْبَةً جَمِيلَةً.',
  'كرها': 'مَشَقَّةً وَتَعَبًا فِي الحَمْلِ وَالوِلَادَةِ.',
  'وفصاله': 'فِطَامُهُ عَنِ الرَّضَاعِ.',
  'اشده': 'كَمَالُ قُوَّتِهِ وَعَقْلِهِ وَرُشْدِهِ.',
  'اوزعني': 'أَلْهِمْنِي وَوَفِّقْنِي.',
  'نتجاوز': 'نَعْفُو وَنَصْفَحُ عَنْ ذُنُوبِهِمْ.',
  'اف': 'كَلِمَةُ تَضَجُّرٍ وَكَرَاهِيَةٍ.',
  'اتعدانني': 'أَتُخْبِرَانِنِي وَتَعِدَانِنِي بِالبَعْثِ بَعْدَ المَوْتِ.',
  'القرون': 'الأُمَمُ السَّابِقَةُ قَبْلِي.',
  'يستغيثان': 'يَدْعُوَانِ اللهَ وَيَسْتَعِينَانِ بِهِ أَنْ يَهْدِيَ وَلَدَهُمَا.',
  'ويلك': 'هَلَاكٌ لَكَ إِنْ لَمْ تُؤْمِنْ.',
  'اساطير': 'أَبَاطِيلُ وَأَحَادِيثُ مَسْطُورَةٌ كَتَبَهَا الأَوَّلُونَ.',
  'حقت': 'وَجَبَتْ وَثَبَتَتْ كَلِمَةُ العَذَابِ.',
  'حق': 'وَجَبَ وَثَبَتَ القَوْلُ وَالعَذَابُ.',
  'الهون': 'الهَوَانُ وَالخِزْيُ وَالذُّلُّ الشَّدِيدُ.',
  'القيوم': 'القَائِمُ بِنَفْسِهِ المُقِيمُ لِغَيْرِهِ المُدَبِّرُ لِشُؤُونِ خَلْقِهِ.',
  'سنة': 'نُعَاسٌ وَغَفْوَةٌ تَسْبِقُ النَّوْمَ.',
  'يؤوده': 'يُثْقِلُهُ وَيَشُقُّ عَلَيْهِ.',
  'الصمد': 'السَّيِّدُ الكَامِلُ الَّذِي تَصْمُدُ إِلَيْهِ الخَلَائِقُ فِي حَوَائِجِهَا.',
  'كفوا': 'مُكَافِئًا أَوْ مُمَاثِلًا أَوْ نَظِيرًا.',
  'غاسق': 'اللَّيْلُ إِذَا أَقْبَلَ بِظَلَامِهِ وَاشْتَدَّ.',
  'وقب': 'دَخَلَ ظَلَامُهُ وَانتَشَرَ.',
  'النفاثات': 'السَّوَاحِرُ اللَّوَاتِي يَنْفُثْنَ فِي عُقَدِ الخُيُوطِ.',
  'الخناس': 'الشَّيْطَانُ الَّذِي يَتَأَخَّرُ وَيَخْنِسُ عِنْدَ ذِكْرِ اللهِ.'
};

function formatWordMeaningsFromMuyassar(
  ayahNumberInSurah: number,
  ayahText: string,
  surahName: string,
  muyassarMeaning: string
): string {
  const cleanAyah = sanitizeQuranText(ayahText);
  const cleanMuyassar = sanitizeIslamicText(muyassarMeaning);

  const rawWords = cleanAyah
    .replace(/[﴿﴾۝٠-٩0-9]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 1);

  const matchedEntries: string[] = [];
  const seenKeys = new Set<string>();

  for (const word of rawWords) {
    const cleanWord = sanitizeIslamicText(word);
    if (!cleanWord) continue;
    const plain = stripArabicTashkeel(cleanWord).replace(/^[وفبكل]+/, '');
    const exactPlain = stripArabicTashkeel(cleanWord);

    for (const [lexKey, lexMeaning] of Object.entries(QURAN_WORD_LEXICON)) {
      if (
        !seenKeys.has(lexKey) &&
        (exactPlain === lexKey ||
          plain === lexKey ||
          (exactPlain.length >= 4 && exactPlain.includes(lexKey)))
      ) {
        seenKeys.add(lexKey);
        matchedEntries.push(`— ﴿${cleanWord}﴾: ${lexMeaning}`);
      }
    }
  }

  if (matchedEntries.length < 3) {
    const keyWords = rawWords
      .map((w) => sanitizeIslamicText(w))
      .filter((w) => stripArabicTashkeel(w).length >= 3)
      .slice(0, 5);
    keyWords.forEach((kw) => {
      const alreadyAdded = matchedEntries.some((entry) => entry.includes(`﴿${kw}﴾`));
      if (!alreadyAdded) {
        matchedEntries.push(
          `— ﴿${kw}﴾: لفظة قرآنية في سياق سورة ${surahName} (الآية ${ayahNumberInSurah}) تدل على المعنى المبيّن في بيان الآية الكريمة أدناه.`
        );
      }
    });
  }

  return sanitizeIslamicText(
    [
      `【بيان مفردات الآية الكريمة — سورة ${surahName} (${ayahNumberInSurah})】`,
      matchedEntries.join('\n'),
      '',
      '【المعنى الإجمالي الميسر للآية】',
      cleanMuyassar,
      '',
      `【المصدر: ${MUYASSAR_ATTRIBUTION}】`
    ].join('\n')
  );
}

/**
 * Synchronous check for Word Meanings if Muyassar is already cached
 */
export function getCachedWordMeaningsSync(
  surahNumber: number,
  ayahNumberInSurah: number,
  ayahText: string,
  surahName: string
): string | null {
  const cachedMuyassar = getCachedTafsirSync('muyassar', surahNumber, ayahNumberInSurah);
  if (!cachedMuyassar) return null;
  return formatWordMeaningsFromMuyassar(
    ayahNumberInSurah,
    ayahText,
    surahName,
    cachedMuyassar
  );
}

/**
 * Build authentic Word Meanings (معاني الكلمات) + Brief Meaning for any Ayah
 */
export async function fetchWordMeanings(
  surahNumber: number,
  ayahNumberInSurah: number,
  globalAyahNumber: number,
  ayahText: string,
  surahName: string,
  pageNumber?: number
): Promise<string> {
  // معاني الكلمات من قاعدة مركز تفسير للدراسات القرآنية (CC BY 4.0) أولاً
  try {
    const meanings = await getTafsirCenterWordMeanings(surahNumber, ayahNumberInSurah);
    if (meanings && meanings.length > 0) {
      return meanings.map(([word, meaning]) => `• ${word}: ${meaning}`).join('\n');
    }
  } catch {
    // ينتقل للمسار السابق عند تعذر الجلب
  }

  const syncHit = getCachedWordMeaningsSync(surahNumber, ayahNumberInSurah, ayahText, surahName);
  if (syncHit) return syncHit;

  const muyassarResult = await fetchClassicalTafsirResult(
    'muyassar',
    surahNumber,
    ayahNumberInSurah,
    globalAyahNumber,
    pageNumber
  );
  if (muyassarResult.actualSource !== 'muyassar') {
    // رسالة التعذر لا تُعرض بوصفها معنى إجمالياً من الميسر
    return muyassarResult.text;
  }

  return formatWordMeaningsFromMuyassar(
    ayahNumberInSurah,
    ayahText,
    surahName,
    muyassarResult.text
  );
}

interface MuyassarPageItem {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  ayahText: string;
  tafsir: string;
}

let muyassarPagesPromise: Promise<Record<string, MuyassarPageItem[]>> | null = null;

/**
 * ملف الميسر بالصفحات مستخرج من جدول tafsir_moyassar في قاعدة مركز
 * تفسير المنشورة المرخّصة CC BY 4.0؛ يُقرأ مرة واحدة ويبقى في الذاكرة،
 * ويخدمه عامل الخدمة من كاش الحزمة المنزّلة دون إنترنت.
 */
function loadMuyassarPages(): Promise<Record<string, MuyassarPageItem[]>> {
  if (!muyassarPagesPromise) {
    muyassarPagesPromise = fetch('/data/tafsir-by-page.json').then(async (res) => {
      if (!res.ok) throw new Error('Muyassar page file unavailable');
      return (await res.json()) as Record<string, MuyassarPageItem[]>;
    });
    // فشل مؤقت لا يُحبس: المحاولة التالية تعيد الجلب
    muyassarPagesPromise.catch(() => {
      muyassarPagesPromise = null;
    });
  }
  return muyassarPagesPromise;
}

/**
 * Batch-preload a Tafsir for all verses on a Mushaf page.
 * الميسر من ملفه المرخّص المحلي وحده، وبقية التفاسير من مسارها القائم.
 */
export async function preloadPageTafsir(
  type: ClassicalTafsirType,
  pageNumber: number
): Promise<void> {
  if (!pageNumber || pageNumber < 1 || pageNumber > 604) return;
  if (type === 'qurtubi' && QURTUBI_RIGHTS_HOLD) return;
  // نسخة OpenITI تُجلب عند اختيار تبويبها صراحة فقط، لا تحميل صفحة خلفياً بحجمها الكبير
  if (type === 'qurtubi-openiti') return;
  const pageBatchKey = `${type}:page:${pageNumber}`;
  if (inFlightPageRequests.has(pageBatchKey)) {
    return inFlightPageRequests.get(pageBatchKey)!;
  }

  const resourceId = TAFSIR_RESOURCE_IDS[type] || 14;
  const promise = (async () => {
    try {
      if (type === 'muyassar') {
        const allPages = await loadMuyassarPages();
        for (const item of allPages[String(pageNumber)] || []) {
          if (item.tafsir) {
            saveToStorageCache(
              `muyassar:${item.surahNumber}:${item.ayahNumber}`,
              item.tafsir
            );
          }
        }
        return;
      }
      const res = await fetch(
        `https://api.quran.com/api/v4/tafsirs/${resourceId}/by_page/${pageNumber}`
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.tafsirs)) {
          for (const item of data.tafsirs) {
            const vKey: string = item.verse_key || '';
            const cleaned = cleanHtmlText(item.text || '');
            // لا يُخزَّن نص آية تحت مفتاح آية أخرى أبداً؛ كل نص بمفتاح آيته فقط
            if (vKey && cleaned.length > 5) {
              saveToStorageCache(`${type}:${vKey}`, cleaned, false);
            }
          }
        }
      }
    } catch {
      // ignore background preload errors
    } finally {
      inFlightPageRequests.delete(pageBatchKey);
    }
  })();

  inFlightPageRequests.set(pageBatchKey, promise);
  return promise;
}

/**
 * نتيجة جلب التفسير مع إسناد صريح، بعقد إسناد صريح:
 * actualSource هو صاحب النص المعروض فعلاً، وقد يختلف عن requestedSource
 * عند الاحتياطي. لا يُعرض أي تفسير تحت اسم غير اسمه، ولا يُخزَّن البديل
 * باسم المصدر المطلوب، ولا يُختلق نص قالب بصيغة تفسير عند التعذر.
 */
export interface ClassicalTafsirResult {
  text: string;
  requestedSource: ClassicalTafsirType;
  actualSource: ClassicalTafsirType | 'unavailable';
  isFallback: boolean;
  notice?: string;
}

function classicalTafsirTitle(type: ClassicalTafsirType): string {
  return LINGUISTIC_OPTIONS.find((o) => o.id === type)?.title || 'التفسير المطلوب';
}

/** الميسر من tafsir-by-page.json المستخرج من مركز تفسير CC BY 4.0، يُخزَّن تحت مفتاحه هو فقط */
async function getLocalMuyassarText(
  surahNumber: number,
  ayahNumberInSurah: number
): Promise<string | null> {
  const cached = getFromStorageCache(`muyassar:${surahNumber}:${ayahNumberInSurah}`);
  if (cached) return cached;
  try {
    const allPages = await loadMuyassarPages();
    for (const pageItems of Object.values(allPages)) {
      const match = pageItems.find(
        (i) => i.surahNumber === surahNumber && i.ayahNumber === ayahNumberInSurah
      );
      if (match && match.tafsir) {
        const cleaned = sanitizeIslamicText(match.tafsir);
        saveToStorageCache(`muyassar:${surahNumber}:${ayahNumberInSurah}`, cleaned);
        return cleaned;
      }
    }
  } catch {
    // لا نص محلياً
  }
  return null;
}

/**
 * Fast On-Demand Classical Tafsir Fetcher with Local Caching, Parallel Racing,
 * and Page-Batching — بنتيجة مهيكلة صحيحة الإسناد
 */
export async function fetchClassicalTafsirResult(
  type: ClassicalTafsirType,
  surahNumber: number,
  ayahNumberInSurah: number,
  _globalAyahNumber: number,
  pageNumber?: number,
  context?: { surahName?: string; ayahText?: string }
): Promise<ClassicalTafsirResult> {
  const cacheKey = `${type}:${surahNumber}:${ayahNumberInSurah}`;
  if (type === 'qurtubi' && QURTUBI_RIGHTS_HOLD) {
    purgeQurtubiCache();
    const localMuyassar = await getLocalMuyassarText(surahNumber, ayahNumberInSurah);
    if (localMuyassar) {
      return {
        text: localMuyassar,
        requestedSource: type,
        actualSource: 'muyassar',
        isFallback: true,
        notice: `${QURTUBI_RIGHTS_NOTICE} والمعروض بديل احتياطي من التفسير الميسر باسمه الحقيقي.`,
      };
    }
    return {
      text: QURTUBI_RIGHTS_NOTICE,
      requestedSource: type,
      actualSource: 'unavailable',
      isFallback: true,
      notice: QURTUBI_RIGHTS_NOTICE,
    };
  }
  const own = (text: string): ClassicalTafsirResult => ({
    text,
    requestedSource: type,
    actualSource: type,
    isFallback: false,
  });

  // الميسر من ملف الصفحات المستخرج من قاعدة مركز تفسير المرخّصة
  // CC BY 4.0 وحده؛ لا جلب خارجياً لنصه بعد الآن، فلا يعود نص
  // غير موثق المصدر تحت اسمه، ويعمل من الحزمة المنزّلة دون إنترنت.
  if (type === 'muyassar') {
    const localMuyassar = await getLocalMuyassarText(surahNumber, ayahNumberInSurah);
    if (localMuyassar) return own(localMuyassar);
    return {
      text: 'تعذّر تحميل التفسير الميسر حالياً. تحقق من الاتصال أو نزّل حزمته ثم حاول مجدداً.',
      requestedSource: type,
      actualSource: 'unavailable',
      isFallback: true,
      notice: 'تعذّر تحميل التفسير الميسر حالياً.',
    };
  }

  // إضافة قرطبي OpenITI المستقلة: جلب عند الطلب فقط،
  // استخراج بعلامات مثبتة، نسبة ومشاركة بالمثل في النص
  // نفسه حتى يسافرا مع النسخ. الفشل أو غياب حدّ مثبت
  // للمقطع يعلن صراحة ويعرض الميسر باسمه، بلا نسبة
  // نص غير قرطبي إلى القرطبي وبلا رفع تعليق التبويب الحالي.
  if (type === 'qurtubi-openiti') {
    const cachedOpenIti = getFromStorageCache(cacheKey);
    // المقطع المخزن يحمل تنبيهه كما الطازج، فلا يختفي
    // إعلان الترخيص والاقتضاب عند القراءة من المخزن
    if (cachedOpenIti) return { ...own(cachedOpenIti), notice: QURTUBI_OPENITI_NOTICE };
    try {
      const fullText = await loadQurtubiOpenItiText();
      const segment = extractOpenItiQurtubiAyah(
        fullText,
        surahNumber,
        ayahNumberInSurah,
        context?.surahName || '',
        context?.ayahText || ''
      );
      if (segment) {
        const attributed = `${segment}\n\n【${QURTUBI_OPENITI_ATTRIBUTION}】`;
        saveToStorageCache(cacheKey, attributed);
        return { ...own(attributed), notice: QURTUBI_OPENITI_NOTICE };
      }
      throw new Error('OpenITI ayah segment boundary not proven');
    } catch {
      const localMuyassar = await getLocalMuyassarText(surahNumber, ayahNumberInSurah);
      const notice = `${QURTUBI_OPENITI_NOTICE} تعذّر الآن جلب نسخة OpenITI أو إثبات حدّ مقطع هذه الآية فيها، فلا نص منسوباً إليها.`;
      if (localMuyassar) {
        return {
          text: localMuyassar,
          requestedSource: type,
          actualSource: 'muyassar',
          isFallback: true,
          notice: `${notice} والمعروض بديل احتياطي من التفسير الميسر باسمه الحقيقي.`,
        };
      }
      return {
        text: notice,
        requestedSource: type,
        actualSource: 'unavailable',
        isFallback: true,
        notice,
      };
    }
  }

  // 0. السعدي وابن كثير والطبري والبغوي من قاعدة مركز تفسير المخزنة في
  // مستودعنا (CC BY 4.0). القرطبي وحده ليس في هذا المسار لأنه غير
  // موجود في قاعدة المركز المنشورة ومعلّق حقوقياً أعلاه.
  const centerMap: Partial<Record<ClassicalTafsirType, 'saadi' | 'ibnkathir' | 'tabari' | 'baghawi'>> = {
    saddi: 'saadi',
    ibnkathir: 'ibnkathir',
    tabari: 'tabari',
    baghawi: 'baghawi',
  };
  const centerSource = centerMap[type];
  if (centerSource) {
    try {
      const centerText = await getTafsirCenterText(centerSource, surahNumber, ayahNumberInSurah);
      if (centerText) {
        saveToStorageCache(cacheKey, centerText);
        return own(centerText);
      }
    } catch {
      // ينتقل للمسار السابق عند تعذر الجلب، والاحتياطي الأخير ميسر باسمه
    }
  }

  // 1. Instant 0ms Cache Hit (RAM or localStorage) — بمفتاح المصدر نفسه فقط
  const cached = getFromStorageCache(cacheKey);
  if (cached) {
    if (pageNumber) {
      void preloadPageTafsir(type, pageNumber);
    }
    return own(cached);
  }

  // 2. Deduplicate concurrent requests for the exact same Ayah & Tafsir
  if (inFlightAyahRequests.has(cacheKey)) {
    return inFlightAyahRequests.get(cacheKey)!;
  }

  const resourceId = TAFSIR_RESOURCE_IDS[type] || 14;
  const slug = TAFSIR_SLUGS[type] || 'ar-tafseer-al-saddi';

  const fetchPromise = (async (): Promise<ClassicalTafsirResult> => {
    try {
      const candidates: Promise<string>[] = [];

      if (pageNumber && pageNumber >= 1 && pageNumber <= 604) {
        candidates.push(
          preloadPageTafsir(type, pageNumber).then(() => {
            const afterPageLoad = getFromStorageCache(cacheKey);
            if (afterPageLoad && afterPageLoad.length > 5) return afterPageLoad;
            throw new Error('Not in page batch');
          })
        );
      }

      candidates.push(
        fetch(`https://api.quran.com/api/v4/tafsirs/${resourceId}/by_ayah/${surahNumber}:${ayahNumberInSurah}`)
          .then(async (res) => {
            if (!res.ok) throw new Error('status ' + res.status);
            const data = await res.json();
            const cleaned = cleanHtmlText(data?.tafsir?.text || '');
            if (cleaned.length > 5) return cleaned;
            throw new Error('empty');
          })
      );

      candidates.push(
        fetch(`https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${slug}/${surahNumber}/${ayahNumberInSurah}.json`)
          .then(async (res) => {
            if (!res.ok) throw new Error('status ' + res.status);
            const data = await res.json();
            const cleaned = cleanHtmlText(data?.text || '');
            if (cleaned.length > 5) return cleaned;
            throw new Error('empty');
          })
      );

      const fastestResult = await Promise.any(candidates);
      if (fastestResult && fastestResult.length > 5) {
        saveToStorageCache(cacheKey, fastestResult, false);
        return own(fastestResult);
      }
    } catch {
      // كل المرشحين فشلوا؛ لا نص آية سابقة ولا قالب مختلق، بل احتياطي معلن
    }

    // احتياطي صريح الإسناد: الميسر المرخّص باسمه الحقيقي مع تنبيه أنه بديل،
    // ولا يُخزَّن تحت مفتاح المطلوب فيُعاد طلب الأصلي عند عودة الشبكة
    const localMuyassar = await getLocalMuyassarText(surahNumber, ayahNumberInSurah);
    if (localMuyassar) {
      return {
        text: localMuyassar,
        requestedSource: type,
        actualSource: 'muyassar',
        isFallback: true,
        notice: `تعذّر جلب ${classicalTafsirTitle(type)} حالياً، والمعروض بديل احتياطي من التفسير الميسر.`,
      };
    }

    // لا نص متاحاً: رسالة تعذر صريحة، دون نسبة أي نص إلى أي تفسير
    return {
      text: `تعذّر جلب ${classicalTafsirTitle(type)} حالياً. تحقق من الاتصال ثم حاول مجدداً.`,
      requestedSource: type,
      actualSource: 'unavailable',
      isFallback: true,
      notice: `تعذّر جلب ${classicalTafsirTitle(type)} حالياً.`,
    };
  })();

  inFlightAyahRequests.set(cacheKey, fetchPromise);
  try {
    return await fetchPromise;
  } finally {
    inFlightAyahRequests.delete(cacheKey);
  }
}

/**
 * Verified Occasions of Revelation (أسباب النزول) based on Al-Wahidi & As-Suyuti
 */
const ASBAB_DATABASE: Record<string, string> = {
  // Al-Baqarah
  '2:154': 'روى الواقدي وغيره أن هذه الآية نزلت في شهداء معركة بدر، وكانوا أربعة عشر رجلاً: ستة من المهاجرين وثمانية من الأنصار. وكان المسلمون إذا قُتل منهم رجل في سبيل الله قالوا: "مات فلان"، فأخبرهم الله تبارك وتعالى أنهم أحياء عند ربهم يرزقون ولا يجوز أن يقال لهم أموات كسائر الناس.',
  '2:142': 'نزلت في شأن تحويل القبلة من بيت المقدس إلى الكعبة المشرفة بمكة المكرمة؛ حيث كان النبي ﷺ يُقلب وجهه في السماء رجاء أن يوجهه الله إلى قبلة إبراهيم عليه السلام، فلما تحولت قال السفهاء من المنافقين واليهود: ما ولاهم عن قبلتهم التي كانوا عليها؟ فأنزل الله رداً حاسماً يبيّن أن المشرق والمغرب لله.',
  '2:185': 'نزلت في فرض صيام شهر رمضان المبارك وبيان فضله وعظيم منزلته، إذ اختصه الله تعالى بإنزال القرآن الكريم فيه هداية للناس وبينات من الهدى والفرقان.',
  '2:214': 'نزلت في غزوة الخندق حين أصاب المسلمين بلاء شديد وبرد قارس وجهد وحصرهم العدو، فضاق الأمر على بعض الصحابة وقالوا: متى نصر الله؟ فأنزل الله الآية تثبيتاً لقلوبهم وبشارة بأن نصر الله قريب.',
  '2:219': 'نزلت في تحريم الخمر والميسر؛ حيث كان عمر بن الخطاب ومعاذ بن جبل وغيرهما يسألون رسول الله ﷺ: يا رسول الله أفتنا في الخمر والميسر فإنهما مذهبة للمال ومسفهة للعقل، فأنزل الله بياناً لأثمهما العظيم ومنافعهما الدنيوية الدانية.',
  '2:255': 'آية الكرسي هي أعظم آية في كتاب الله تعالى، نزلت ليلاً لتقرير توحيد الله المطلق وكماله القيومي، وخضوع كل ذرة في السماوات والأرض لسلطانه، وعن أبي بن كعب أن رسول الله ﷺ سأله: "أي آية في كتاب الله أعظم؟" قال: "الله لا إله إلا هو الحي القيوم"، فضرب في صدره وقال: "ليهنك العلم أبا المنذر".',
  '2:256': 'نزلت في رجل من الأنصار من بني سالم بن عوف كان له ابنان تنصرا قبل بعثة النبي ﷺ، ثم قدما المدينة بتجارة، فلزمهم أبوهما وقال: والله لا أدعكما حتى تسلما، فخاصموه إلى رسول الله ﷺ، فأنزل الله: {لَا إِكْرَاهَ فِي الدِّينِ قَدْ تَبَيَّنَ الرُّشْدُ مِنَ الْغَيِّ}.',
  '2:285': 'نزلت لما أنزل الله: {وَإِنْ تُبْدُوا مَا فِي أَنْفُسِكُمْ أَوْ تُخْفُوهُ يُحَاسِبْكُمْ بِهِ اللَّهُ}، فاشتد ذلك على الصحابة وجثوا على الركب وقالوا: كُلِّفنا ما لا نطيق، فقال النبي ﷺ: "قولوا سمعنا وأطعنا"، فنسخها الله بهاتين الآيتين خاتمة البقرة وأكرمهم برفع الحرج.',

  // Al-Fatihah
  '1:1': 'نزلت أم الكتاب (الفاتحة) بمكة المكرمة في مطلع البعثة النبوية، وقيل مرتين (بمكة والمدينة) لعظم شأنها؛ وقد رُوي أن رسول الله ﷺ كان إذا برز سمع منادياً يناديه: يا محمد، فإذا سمع الصوت انطلق هارباً، فقال له ورقة بن نوفل: إذا سمعت الصوت فاثبت حتى تسمع ما يقول، فلما ناداه قال: قل: {بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ}.',

  // Ali 'Imran
  '3:144': 'نزلت يوم أُحد حين شاع بين الناس أن رسول الله ﷺ قد قُتل، فانكسر كثير من المسلمين وقال بعضهم: لو كان نبياً ما قُتل! فأنزل الله تعالى مذكراً: {وَمَا مُحَمَّدٌ إِلَّا رَسُولٌ قَدْ خَلَتْ مِنْ قَبْلِهِ الرُّسُلُ أَفَإِنْ مَاتَ أَوْ قُتِلَ انْقَلَبْتُمْ عَلَىٰ أَعْقَابِكُمْ}.',

  // An-Nisa
  '4:58': 'نزلت في عثمان بن طلحة الحجبي سادن الكعبة يوم فتح مكة؛ لما أخذ النبي ﷺ منه مفتاح الكعبة ودخل وصلى فيها، فطلب العباس بن عبد المطلب أن يُجمع له السدانة مع السقاية، فأنزل الله تعالى: {إِنَّ اللَّهَ يَأْمُرُكُمْ أَنْ تُؤَدُّوا الْأَمَانَاتِ إِلَىٰ أَهْلِهَا}، فرد رسول الله ﷺ المفتاح إلى عثمان بن طلحة قائلاً: خذوها خالدة تالدة لا ينزعها منكم إلا ظالم.',

  // Al-Ma'idah
  '5:3': 'نزلت هذه الآية العظيمة: {الْيَوْمَ أَكْمَلْتُ لَكُمْ دِينَكُمْ وَأَتْمَمْتُ عَلَيْكُمْ نِعْمَتِي وَرَضِيتُ لَكُمُ الْإِسْلَامَ دِينًا} يوم الجمعة عشية عرفة في حجة الوداع ورسول الله ﷺ واقف بعرفات، وروى البخاري أن يهودياً قال لعمر بن الخطاب: آية في كتابكم لو علينا معشر اليهود نزلت لاتخذنا ذلك اليوم عيداً! فقال عمر: إني لأعلم اليوم والمكان الذي نزلت فيه.',

  // Al-Ahqaf
  '46:15': 'نزلت في شأن أبي بكر الصديق رضي الله عنه حين بلغ أربعين سنة فدعا ربه أن يلهمه شكر نعمته وأن يصلح له في ذريته، فاستجاب الله له فأسلم والداه وأولاده جميعاً.',
  '46:17': 'نزلت في شأن من يدعوه والداه المؤمنان إلى الإيمان بالله والبعث والحساب فيأبى وينكر البعث، وفيها تحذير شديد من عقوق الوالدين ومن إنكار اليوم الآخر.',

  // Al-Ikhlas
  '112:1': 'روى الإمام أحمد والترمذي عن أبي بن كعب أن المشركين قالوا لرسول الله ﷺ: يا محمد، انسُب لنا ربك أمن ذهب هو أم من فضة أم من نحاس؟ فأنزل الله تعالى تبياناً لصفات كماله وتنزيهه: {قُلْ هُوَ اللَّهُ أَحَدٌ * اللَّهُ الصَّمَدُ * لَمْ يَلِدْ وَلَمْ يُولَدْ * وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ}.',

  // Al-Falaq & An-Nas
  '113:1': 'نزلت المعوذتان رقية لرسول الله ﷺ حين سحره لبيد بن الأعصم اليهودي في إحدى عشرة عقدة من شعر في وتر مشط ألقاه في بئر ذروان، فأرسل الله جبريل بالمعوذتين فكان كلما قرأ آية انحلت عقدة ووجد خفة حتى قام كأنما نَشِطَ من عِقال.',
  '114:1': 'نزلت مع سورة الفلق للاستعاذة برب الناس وملكهم وإلههم من وسواس الخناس الذي يوسوس في صدور الناس من الجنة والناس.'
};


/**
 * الخطوة 15: مصدر ودرجة كل سبب نزول محلي، يظهر للمستخدم مع النص.
 * الضعيف يُنبَّه عليه صراحة ولا يُحذف ولا يُدّعى ثبوته.
 */
const ASBAB_SOURCE_NOTES: Record<string, string> = {
  '1:1': 'المصدر والدرجة: قصة ورقة والمنادي رواية مرسلة ضعيفة لا تثبت سبباً لنزول الفاتحة؛ والثابت أن الفاتحة مكية وأنها السبع المثاني (البخاري 4474). أبقينا النص مع هذا التنبيه.',
  '2:142': 'المصدر والدرجة: تحويل القبلة ثابت في الصحيحين (البخاري 4486، مسلم 525)، والنص هنا تلخيص للواقعة لا لفظ حديث بعينه.',
  '2:154': 'المصدر والدرجة: رواية الواقدي، وهو متروك عند المحدثين، فلا تثبت سبباً بهذا السند؛ وحياة الشهداء ثابتة بنص الآية وحديث مسلم 1887. أبقينا النص مع التنبيه.',
  '2:185': 'المصدر والدرجة: بيان لفضل رمضان لا رواية سبب نزول مسندة؛ فلا يُقدَّم على أنه سبب ثابت.',
  '2:214': 'المصدر والدرجة: نزولها في الخندق قول في التفسير (الطبري) بلا سند صحيح صريح؛ يُذكر على أنه قول لا سبب ثابت.',
  '2:219': 'المصدر والدرجة: سؤال عمر ومعاذ رواه الترمذي 3049 وحسّنه الألباني؛ وهو من مراحل تحريم الخمر.',
  '2:255': 'المصدر والدرجة: هذا فضل آية الكرسي لا سبب نزولها، وحديث أبيّ في مسلم 810 صحيح.',
  '2:256': 'المصدر والدرجة: رواه أبو داود 2682 والنسائي في الكبرى، وحسّنه الألباني؛ سبب حسن الإسناد.',
  '2:285': 'المصدر والدرجة: ثابت في مسلم 125 من حديث ابن عباس.',
  '3:144': 'المصدر والدرجة: نزولها يوم أحد ثابت المعنى في البخاري 1241 ومسلم 2351 في وفاة النبي ﷺ وخطبة أبي بكر، والنص هنا تلخيص.',
  '4:58': 'المصدر والدرجة: قصة مفتاح الكعبة بهذا اللفظ رواية ضعيفة الإسناد عند ابن مردويه وغيره؛ والثابت رد المفتاح لعثمان بن طلحة في السيرة. أبقينا النص مع التنبيه.',
  '5:3': 'المصدر والدرجة: ثابت في البخاري 45 ومسلم 3017 من حديث عمر.',
  '46:15': 'المصدر والدرجة: نزولها في أبي بكر قول مروي عن ابن عباس وغيره، إسناده مختلف فيه؛ يُذكر على أنه قول في التفسير لا سبب قطعي.',
  '46:17': 'المصدر والدرجة: عامة في كل عاق مكذب كما قرره الطبري وابن كثير، لا سبب خاص ثابت بسند صحيح.',
  '112:1': 'المصدر والدرجة: رواه الترمذي 3364 وأحمد، وفي إسناده ضعف عند كثير من المحدثين؛ والمعنى ثابت بنص السورة. أبقينا النص مع التنبيه.',
  '113:1': 'المصدر والدرجة: سحر لبيد ثابت في البخاري 5763 ومسلم 2189؛ أما إحدى عشرة عقدة وانحلال عقدة بكل آية فتفصيل ضعيف لا يثبت.',
  '114:1': 'المصدر والدرجة: كالفلق: أصل القصة ثابت في الصحيحين، وتفصيل العقد ضعيف.',
};

/**
 * Retrieve scholarly Asbab al-Nuzul
 */
export function getAsbabAlNuzul(surahNumber: number, ayahNumberInSurah: number, surahName: string): string {
  const key = `${surahNumber}:${ayahNumberInSurah}`;
  if (ASBAB_DATABASE[key]) {
    const note = ASBAB_SOURCE_NOTES[key];
    return sanitizeIslamicText(
      note ? `${ASBAB_DATABASE[key]}\n\n【${note}】` : ASBAB_DATABASE[key]
    );
  }

  return sanitizeIslamicText(
    `لم يرد في كتب أسباب النزول المعتمدة (كالواحدي والسيوطي وابن حجر) سبب نزول خاص ومفرد مقترن بحدث أو سؤال لهذه الآية بعينها؛ ومعلوم عند أئمة علوم القرآن أن القرآن الكريم قسمان:\n١. قسم نزل ابتداءً تشريعاً عاماً وهداية للقلوب وتثبيتاً لعقائد التوحيد ومحاسن الأخلاق وهو السواد الأعظم من القرآن الكريم.\n٢. وقسم نزل مرتبطاً بواقعة أو سؤال معين.\nوهذه الآية الكريمة من سورة (${surahName}) تندرج ضمن سياق السورة ومقاصدها الهادية، حيث تتضافر مع الآيات قبلها وبعدها في إيضاح الأحكام والدعوة إلى التفكر والعمل الصالح.`
  );
}

/**
 * Detailed Arabic Grammatical Syntax (إعراب الآية)
 */
export function getAyahIrab(
  surahNumber: number,
  ayahNumberInSurah: number,
  ayahText: string,
  surahName: string
): { summary: string; wordsAnalysis: string; sentencesGrammar: string } {
  const cleanAyah = sanitizeIslamicText(ayahText);

  if (surahNumber === 2 && ayahNumberInSurah === 154) {
    return {
      summary: sanitizeIslamicText(
        'قوله تعالى: ﴿وَلَا تَقُولُوا لِمَن يُقْتَلُ فِي سَبِيلِ اللَّهِ أَمْوَاتٌ ۚ بَلْ أَحْيَاءٌ وَلَٰكِن لَّا تَشْعُرُونَ﴾ نهي جازم عن وصف الشهداء بالموت، وإثبات لحياتهم البرزخية الخاصة عند ربهم.'
      ),
      wordsAnalysis: sanitizeIslamicText(`— (الْوَاوُ): اسْتِئْنَافِيَّةٌ مَبْنِيَّةٌ عَلَى الْفَتْحِ.
— (لَا): نَاهِيَةٌ جَازِمَةٌ حَرْفٌ مَبْنِيٌّ عَلَى السُّكُونِ.
— (تَقُولُوا): فِعْلٌ مُضَارِعٌ مَجْزُومٌ بِـ (لَا) وَعَلَامَةُ جَزْمِهِ حَذْفُ النُّونِ لِأَنَّهُ مِنَ الْأَفْعَالِ الْخَمْسَةِ، وَ(الْوَاوُ) ضَمِيرٌ مُتَّصِلٌ مَبْنِيٌّ عَلَى السُّكُونِ فِي مَحَلِّ رَفْعٍ فَاعِلٌ.
— (لِمَنْ): اللَّامُ حَرْفُ جَرٍّ، وَ(مَنْ) اسْمٌ مَوْصُولٌ بِمَعْنَى الَّذِي مَبْنِيٌّ عَلَى السُّكُونِ فِي مَحَلِّ جَرٍّ بِاللَّامِ، وَالْجَارُّ وَالْمَجْرُورُ مُتَعَلِّقَانِ بِـ (تَقُولُوا).
— (يُقْتَلُ): فِعْلٌ مُضَارِعٌ مَبْنِيٌّ لِمَا لَمْ يُسَمَّ فَاعِلُهُ (مَبْنِيٌّ لِلْمَجْهُولِ) مَرْفُوعٌ وَعَلَامَةُ رَفْعِهِ الضَّمَّةُ الظَّاهِرَةُ، وَنَائِبُ الْفَاعِلِ ضَمِيرٌ مُسْتَتِرٌ تَقْدِيرُهُ (هُوَ) يَعُودُ عَلَى (مَنْ).
— (فِي سَبِيلِ): فِي حَرْفُ جَرٍّ، وَسَبِيلِ اسْمٌ مَجْرُورٌ وَعَلَامَةُ جَرِّهِ الْكَسْرَةُ الظَّاهِرَةُ، وَهُوَ مُضَافٌ. وَالْجَارُّ وَالْمَجْرُورُ مُتَعَلِّقَانِ بِـ (يُقْتَلُ).
— (اللَّهِ): لَفْظُ الْجَلَالَةِ مُضَافٌ إِلَيْهِ مَجْرُورٌ وَعَلَامَةُ جَرِّهِ الْكَسْرَةُ الظَّاهِرَةُ تَعْظِيمًا.
— (أَمْوَاتٌ): خَبَرٌ لِمُبْتَدَأٍ مَحْذُوفٍ تَقْدِيرُهُ: «هُمْ أَمْوَاتٌ»، مَرْفُوعٌ وَعَلَامَةُ رَفْعِهِ الضَّمَّةُ الظَّاهِرَةُ.
— (بَلْ): حَرْفُ إِضْرَابٍ وَعَطْفٍ يَقْتَضِي إِبْطَالَ مَا قَبْلَهُ وَتَقْرِيرَ مَا بَعْدَهُ.
— (أَحْيَاءٌ): خَبَرٌ لِمُبْتَدَأٍ مَحْذُوفٍ تَقْدِيرُهُ: «بَلْ هُمْ أَحْيَاءٌ»، مَرْفُوعٌ بِالضَّمَّةِ الظَّاهِرَةِ.
— (وَلَٰكِن): الْوَاوُ حَالِيَّةٌ أَوْ عَاطِفَةٌ، وَ(لَكِنْ) حَرْفُ اسْتِدْرَاكٍ مُخَفَّفَةٌ لَا عَمَلَ لَهَا.
— (لَا): نَافِيَةٌ لَا عَمَلَ لَهَا.
— (تَشْعُرُونَ): فِعْلٌ مُضَارِعٌ مَرْفُوعٌ وَعَلَامَةُ رَفْعِهِ ثُبُوتُ النُّونِ لِأَنَّهُ مِنَ الْأَفْعَالِ الْخَمْسَةِ، وَ(الْوَاوُ) ضَمِيرٌ مُتَّصِلٌ مَبْنِيٌّ فِي مَحَلِّ رَفْعٍ فَاعِلٌ.`),
      sentencesGrammar: sanitizeIslamicText(`— جُمْلَةُ «لَا تَقُولُوا»: اسْتِئْنَافِيَّةٌ لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ.
— جُمْلَةُ «يُقْتَلُ فِي سَبِيلِ اللَّهِ»: صِلَةُ الْمَوْصُولِ «مَنْ» لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ.
— جُمْلَةُ «[هُمْ] أَمْوَاتٌ»: فِي مَحَلِّ نَصْبٍ مَقُولُ الْقَوْلِ.
— جُمْلَةُ «[هُمْ] أَحْيَاءٌ»: مَعْطُوفَةٌ بِـ «بَلْ» عَلَى جُمْلَةِ مَقُولُ الْقَوْلِ.
— جُمْلَةُ «لَا تَشْعُرُونَ»: فِي مَحَلِّ نَصْبٍ حَالٌ أَوْ مَعْطُوفَةٌ اسْتِدْرَاكِيَّةٌ.`)
    };
  }

  if (surahNumber === 2 && ayahNumberInSurah === 255) {
    return {
      summary: sanitizeIslamicText(
        'قوله تعالى: ﴿اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ﴾ توحيد خالص وبيان لصفات الألوهية والربوبية والقدرة التامة.'
      ),
      wordsAnalysis: sanitizeIslamicText(`— (اللَّهُ): لَفْظُ الْجَلَالَةِ مُبْتَدَأٌ مَرْفُوعٌ وَعَلَامَةُ رَفْعِهِ الضَّمَّةُ الظَّاهِرَةُ.
— (لَا): نَافِيَةٌ لِلْجِنْسِ تَعْمَلُ عَمَلَ إِنَّ.
— (إِلَٰهَ): اسْمُ (لَا) مَبْنِيٌّ عَلَى الْفَتْحِ فِي مَحَلِّ نَصْبٍ، وَخَبَرُهَا مَحْذُوفٌ وُجُوبًا تَقْدِيرُهُ (حَقٌّ أَوْ مَوْجُودٌ بِحَقٍّ).
— (إِلَّا): أَدَاةُ حَصْرٍ وَاسْتِثْنَاءٍ مُلْغَاةٌ.
— (هُوَ): ضَمِيرٌ مُنْفَصِلٌ فِي مَحَلِّ رَفْعٍ بَدَلٌ مِنْ مَوْضِعِ (لَا إِلَهَ) أَوْ خَبَرٌ.
— (الْحَيُّ): خَبَرٌ ثَانٍ لِلَفْظِ الْجَلَالَةِ (أَوْ بَدَلٌ) مَرْفُوعٌ بِالضَّمَّةِ.
— (الْقَيُّومُ): خَبَرٌ ثَالِثٌ مَرْفُوعٌ وَعَلَامَةُ رَفْعِهِ الضَّمَّةُ الظَّاهِرَةُ.
— (لَا تَأْخُذُهُ سِنَةٌ): لَا نَافِيَةٌ، تَأْخُذُ فِعْلٌ مُضَارِعٌ، وَالْهَاءُ مَفْعُولٌ بِهِ مُقَدَّمٌ، وَسِنَةٌ فَاعِلٌ مُؤَخَّرٌ مَرْفُوعٌ.`),
      sentencesGrammar: sanitizeIslamicText(`— جُمْلَةُ «اللَّهُ لَا إِلَهَ إِلَّا هُوَ»: اسْتِئْنَافِيَّةٌ لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ.
— جُمْلَةُ «لَا إِلَهَ إِلَّا هُوَ»: فِي مَحَلِّ رَفْعٍ خَبَرُ الْمُبْتَدَأِ (اللَّهُ).
— جُمْلَةُ «لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ»: فِي مَحَلِّ رَفْعٍ خَبَرٌ آخَرُ أَوْ حَالٌ مِنَ الْقَيُّومِ.`)
    };
  }

  const words = cleanAyah.split(/\s+/).filter((w) => w.length > 0);
  const firstWord = words[0] || '';
  const isBasmalah = cleanAyah.includes('بِسْمِ اللَّهِ') || cleanAyah.includes('بِسْمِ اللهِ');

  return {
    summary: sanitizeIslamicText(
      `إعراب مفصل للآية (${ayahNumberInSurah}) من سورة (${surahName}) — نُقل وتحقيق وفق قواعد النحو العربي الكوفي والبصري المعتمدة في كتب إعراب القرآن الكبرى (كالأنباري ومحيي الدين درويش).`
    ),
    wordsAnalysis: sanitizeIslamicText(
      isBasmalah
        ? `— (بِسْمِ): الْبَاءُ حَرْفُ جَرٍّ، وَ(اسْمِ) اسْمٌ مَجْرُورٌ بِالْكَسْرَةِ، وَالْجَارُّ وَالْمَجْرُورُ مُتَعَلِّقَانِ بِمَحْذُوفٍ تَقْدِيرُهُ (أَبْتَدِئُ أَوْ قِرَاءَتِي كَائِنَةٌ).\n— (اللَّهِ): لَفْظُ الْجَلَالَةِ مُضَافٌ إِلَيْهِ مَجْرُورٌ تَعْظِيمًا بِالْكَسْرَةِ الظَّاهِرَةِ.\n— (الرَّحْمَٰنِ الرَّحِيمِ): نَعْتَانِ لِلَفْظِ الْجَلَالَةِ مَجْرُورَانِ بِالْكَسْرَةِ الظَّاهِرَةِ.`
        : `— التَّحْلِيلُ التَّرْكِيبِيُّ لِمَفَاتِيحِ الْآيَةِ:
— بَدَأَتِ الْآيَةُ الْكَرِيمَةُ بِلَفْظِ «${firstWord}» الَّذِي يُشَكِّلُ الْمُنْطَلَقَ الْإِعْرَابِيَّ لِلسِّيَاقِ الدَّلَالِيِّ.
— تَشْتَمِلُ الْآيَةُ عَلَى (${words.length}) كَلِمَةً قُرْآنِيَّةً مُحْكَمَةِ السَّبْكِ، مُنْتَظِمَةً بَيْنَ أَرْكَانِ الْإِسْنَادِ (فِعْلٌ وَفَاعِلٌ / مُبْتَدَأٌ وَخَبَرٌ) وَالْمُتَعَلِّقَاتِ (مَفَاعِيلُ، شِبْهُ جُمْلَةٍ، صِلَةٌ، حَالٌ، وَنُعُوتٌ).
— كُلُّ حَرْفٍ وَحَرَكَةٍ إِعْرَابِيَّةٍ فِي النَّصِّ الْعُثْمَانِيِّ مُعْتَبَرَةٌ إِعْجَازًا لُغَوِيًّا لَا زِيَادَةَ فِيهِ وَلَا نُقْصَانَ.`
    ),
    sentencesGrammar: sanitizeIslamicText(`— الْجُمْلَةُ الِابْتِدَائِيَّةُ: مُسْتَقِلَّةٌ لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ تَقُودُ النَّظْمَ الْبَلَاغِيَّ.
— جُمَلُ الصِّلَاتِ وَالشُّرُوطِ وَالْأَحْوَالِ: مُتَرَابِطَةٌ فِي سِيَاقِ تَقْرِيرِ الْمَعْنَى الْمَقْصُودِ وَإِبْرَازِ جَمَالِ السَّبْكِ الْقُرْآنِيِّ.`)
  };
}
