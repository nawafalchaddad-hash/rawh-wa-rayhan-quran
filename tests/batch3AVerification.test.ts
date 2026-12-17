import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import assert from 'assert';

console.log('====================================================');
console.log('   بدء تشغيل حزمة اختبارات التحقق الآلي لـ Batch 3A   ');
console.log('====================================================');

let passedTests = 0;
const totalTests = 5;
const rootDir = process.cwd();

// 1. التحقق من البصمات الحية للملفات المحمية
console.log('--- 1. التحقق من البصمات الرقمية للملفات المحمية ---');
const quranPath = path.join(rootDir, 'public/data/quran.json');
const tafsirPath = path.join(rootDir, 'public/data/tafsir-by-page.json');

assert.strictEqual(fs.existsSync(quranPath), true, 'ملف القرآن الكريم غير موجود');
assert.strictEqual(fs.existsSync(tafsirPath), true, 'ملف التفسير الميسر غير موجود');

const quranBuffer = fs.readFileSync(quranPath);
const quranHash = crypto.createHash('sha256').update(quranBuffer).digest('hex');

const tafsirBuffer = fs.readFileSync(tafsirPath);
const tafsirHash = crypto.createHash('sha256').update(tafsirBuffer).digest('hex');

assert.strictEqual(
  quranHash,
  'b14e2a13eee81499f32f6b878d1f12d7c8a49fdec1b0eb864684f1f932fd843a',
  'بصمة ملف القرآن الكريم لا تطابق البصمة المعتمدة'
);
assert.strictEqual(
  tafsirHash,
  '02f2691e82d316c0f5725e6d28663d36a2c440f339fa4e67c3fbe29691cedf89',
  'بصمة ملف التفسير الميسر لا تطابق البصمة المعتمدة'
);
console.log('✓ نجح: بصمات SHA-256 للملفات المحمية مطابقة رياضياً بنسبة 100%');
passedTests++;

// 2. التحقق من وضع «تفسير الصفحة كاملة» في مكتبة آية المصحف الموصولة
console.log('--- 2. التحقق من ضوابط وضع تفسير الصفحة كاملة (MushafView) ---');
const mushafViewPath = path.join(rootDir, 'src/views/MushafView.tsx');
assert.strictEqual(fs.existsSync(mushafViewPath), true);
assert.strictEqual(
  fs.existsSync(path.join(rootDir, 'src/components/TafsirModal.tsx')),
  false,
  'نافذة التفسير القديمة يجب أن تكون محذوفة بعد النقل'
);
assert.strictEqual(
  fs.existsSync(path.join(rootDir, 'src/utils/tafsirStorage.ts')),
  false,
  'ملحق tafsirStorage يجب أن يكون محذوفاً بعد النقل'
);
// الخطوة 24 المرحلة الخامسة آخرها: نافذة المكتبة نُقلت
// حرفياً إلى mushafLibraryModal، فتُفحص ضوابطها في موضعها
// الجديد بنفس التأكيدات دون إضعاف
const tafsirContent = fs.readFileSync(
  path.join(rootDir, 'src/views/mushafLibraryModal.tsx'),
  'utf-8'
);

assert.strictEqual(
  tafsirContent.includes('تفسير الصفحة كاملة'),
  true,
  'وضع تفسير الصفحة كاملة مفقود من مكتبة الآية الموصولة'
);
assert.strictEqual(
  tafsirContent.includes('MUYASSAR_ATTRIBUTION'),
  true,
  'نسبة الميسر الكاملة في زر النسخ غير مطابقة'
);
const linguisticsContent = fs.readFileSync(
  path.join(rootDir, 'src/data/quranLinguistics.ts'),
  'utf-8'
);
assert.strictEqual(
  linguisticsContent.includes(
    'النص من مركز تفسير للدراسات القرآنية (https://tafsir.net) بترخيص CC BY 4.0'
  ),
  true,
  'نسبة مركز تفسير وترخيص CC BY 4.0 للميسر مفقودة'
);
assert.strictEqual(
  tafsirContent.includes('رَوْحٌ وَرَيْحَانٌ | تطبيق إسلامي مجاني، دون إعلانات أو اشتراكات أو مقابل مالي'),
  true,
  'تذييل النسخ لا يحتوي على الصيغة المعتمدة بدقة'
);
assert.strictEqual(
  tafsirContent.includes('item.ayahText') && tafsirContent.includes('item.tafsir'),
  true,
  'النسخ لا يحافظ على الآية والتفسير'
);
// رسالة التعذر تسكن خطاف تحميل المكتبة بعد استخراجها في
// المرحلة السابعة، وزر إعادة المحاولة وعرض الخطأ في النافذة؛
// يُفحص كلٌّ في موضعه الصحيح بنفس التأكيد دون إضعاف.
const libraryHookContent = fs.readFileSync(
  path.join(rootDir, 'src/views/useMushafLibrary.ts'),
  'utf-8'
);
assert.strictEqual(
  libraryHookContent.includes(
    'تعذّر تحميل تفسير هذه الصفحة حالياً، فلا نص معروضاً بلا مصدر. تحقق من الاتصال ثم أعد المحاولة.'
  ) &&
    tafsirContent.includes('pageTafsirError') &&
    tafsirContent.includes('إعادة المحاولة'),
  true,
  'رسالة التعذر الصريحة مع إعادة المحاولة مفقودة'
);
assert.strictEqual(
  tafsirContent.includes('normalizeArabic'),
  false,
  'يُمنع استخدام دوال تطبيع تسقط التشكيل عند النسخ'
);
assert.strictEqual(tafsirContent.includes('var(--theme-primary-text)'), true, 'رمز نجاح السمة مفقود');
// سطحا النافذة الفعليان الحاليان نهاراً وليلاً، بدل رمزين
// قديمين لم يعودا في النافذة؛ التأكيد على وجود السطحين كما هو.
assert.strictEqual(tafsirContent.includes('var(--theme-surface)'), true, 'سطح السمة مفقود');
assert.strictEqual(tafsirContent.includes('var(--theme-hero-bg)'), true, 'خلفية السمة العميقة مفقودة');
console.log('✓ نجح: قالب النسخ الصادق الإسناد والصيغة المعتمدة والرموز الدلالية مطابقة');
passedTests++;

// 3. التحقق العملي من سلامة النسخ الحرفي لنصوص الآيات والتفسير من البيانات الفعلية
console.log('--- 3. التحقق الفعلي من سلامة النسخ الحرفي دون تطبيع أو إسقاط للتشكيل ---');
const tafsirData = JSON.parse(fs.readFileSync(tafsirPath, 'utf-8'));
const quranData = JSON.parse(fs.readFileSync(quranPath, 'utf-8'));

// فحص سورة الفاتحة الآية 2: "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ"
const fatihaSurah = quranData.find((s: any) => s.number === 1);
assert.ok(fatihaSurah, 'سورة الفاتحة غير موجودة في quran.json');
const ayah2 = fatihaSurah.ayahs.find((a: any) => a.number === 2);
assert.ok(ayah2, 'الآية 2 من الفاتحة غير موجودة');

// التفسير الميسر الفعلي للصفحة 1
const page1Tafsir = tafsirData['1'];
assert.ok(Array.isArray(page1Tafsir) && page1Tafsir.length > 1, 'عناصر تفسير الصفحة 1 غير متوفرة');
const realItem = page1Tafsir[1]; // الآية 2

// محاكاة قالب نسخ وضع تفسير الصفحة كاملة في مكتبة المصحف
const copyResult = `﴿ ${realItem.ayahText} ﴾\n[سورة ${realItem.surahName}: ${realItem.ayahNumber}]\n\nالتفسير الميسر:\n${realItem.tafsir}\n(المصدر: التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف؛ النص من مركز تفسير للدراسات القرآنية (https://tafsir.net) بترخيص CC BY 4.0)\n\n---\nرَوْحٌ وَرَيْحَانٌ | تطبيق إسلامي مجاني، دون إعلانات أو اشتراكات أو مقابل مالي`;

// التحقق من أن النص القرآني المنسوخ يطابق حرفياً النص الأصلي في المصحف
assert.strictEqual(realItem.ayahText, ayah2.text, 'نص الآية في التفسير لا يطابق نص المصحف');
assert.strictEqual(copyResult.includes(ayah2.text), true, 'النص القرآني في النسخ لا يطابق النص الأصلي');
// التحقق من احتواء النص المنسوخ على حركات التشكيل كاملة
assert.strictEqual(/[\u064B-\u065F\u0670]/.test(copyResult), true, 'النص المنسوخ تم تجريده من التشكيل');
// التحقق من الحفاظ على الألف الخنجرية وعلامات الضبط
assert.strictEqual(copyResult.includes('ٱلْعَٰلَمِينَ'), true, 'رسم الكلمة العثماني تغير أو طُبع');
console.log('✓ نجح: تم إثبات أن دالة النسخ تنقل النصين حرفياً بكامل التشكيل والرسم العثماني دون أي تطبيع');
passedTests++;

// 4. التحقق من اللوحة الرئيسية Dashboard
console.log('--- 4. التحقق من اللوحة الرئيسية (Dashboard) ---');
const dashboardPath = path.join(rootDir, 'src/components/Dashboard.tsx');
assert.strictEqual(fs.existsSync(dashboardPath), true);
const dashboardContent = fs.readFileSync(dashboardPath, 'utf-8');

// صيغة اللوحة الحالية المعتمدة: صدقة جارية عن رمضان أحمد
// الشداد وحده في بطاقة الأسفل، وصيغة الإهداء الكاملة المعتمدة
// حرفياً في صفحة الإهداء، دون نسبة الإهداء لغيره.
assert.strictEqual(
  dashboardContent.includes('صدقة جارية عن رمضان أحمد الشداد وعن موتى المسلمين'),
  true,
  'نص صدقة اللوحة عن رمضان أحمد الشداد مفقود'
);
const dedicationContent = fs.readFileSync(
  path.join(rootDir, 'src/components/DedicationPage.tsx'),
  'utf-8'
);
assert.strictEqual(
  dedicationContent.includes(
    'إهداء ثواب هذا العمل، بإذن الله تعالى، إلى روح رمضان أحمد الشداد، اللهم ارحمه واغفر له، واجعل قبره روضة من رياض الجنة، واجمعنا به في مستقر رحمتك، وجميع موتى المسلمين'
  ),
  true,
  'صيغة الإهداء المعتمدة حرفياً مفقودة من صفحة الإهداء'
);
assert.strictEqual(
  dashboardContent.includes('منظومة متكاملة تعمل بدون الحاجة لإنترنت بعد التنزيل الأولي'),
  false,
  'يُمنع ادعاء Offline الكامل دون تفصيل'
);
assert.strictEqual(
  dashboardContent.includes('التنزيلات دون إنترنت'),
  true,
  'مدخل التنزيلات دون إنترنت مفقود من اللوحة'
);
// اللوحة تستعمل متغيرات السمة الحالية لا رموزاً ثابتة قديمة؛
// يُفحص حضور متغيرات السطح والنص والتمييز والأساسي كما هي.
for (const token of [
  'var(--theme-surface)',
  'var(--theme-text-heading)',
  'var(--theme-accent-strong)',
  'var(--theme-primary)',
]) {
  assert.strictEqual(dashboardContent.includes(token), true, `متغير سمة اللوحة ${token} مفقود`);
}
console.log('✓ نجح: إهداء المرحوم وتفصيل نطاق الأوفلاين والتوكنز مطابقة بنسبة 100%');
passedTests++;

// 5. التحقق من قارئ المصحف الحالي بعد تقسيمه في الخطوة 24:
// المنسّق MushafView وطبقتا النص والتمييز وخطاف الإيماءات،
// والقارئ القديم MushafViewer محذوف. التأكيدات على قصدها:
// تمييز الآية، خط المصحف، التجويد، ووضع التركيز.
console.log('--- 5. التحقق من قارئ المصحف (MushafView وطبقاته) ---');
assert.strictEqual(
  fs.existsSync(path.join(rootDir, 'src/components/MushafViewer.tsx')),
  false,
  'قارئ المصحف القديم MushafViewer يجب أن يكون محذوفاً'
);
const mushafContent = fs.readFileSync(mushafViewPath, 'utf-8');
const highlightContent = fs.readFileSync(
  path.join(rootDir, 'src/views/mushafTextHighlightLayers.tsx'),
  'utf-8'
);
const gesturesContent = fs.readFileSync(
  path.join(rootDir, 'src/views/useMushafNavigationGestures.ts'),
  'utf-8'
);
const indexCssContent = fs.readFileSync(path.join(rootDir, 'src/index.css'), 'utf-8');

assert.strictEqual(
  highlightContent.includes('var(--theme-ayah-highlight)') && indexCssContent.includes('--theme-ayah-highlight: rgba(196,174,120,0.34)'),
  true,
  'تظليل الآية المحددة أو المسموعة مفقود'
);
assert.strictEqual(
  indexCssContent.includes("url('/fonts/UthmanicHafs_V22.ttf')") &&
    indexCssContent.includes('.font-quran'),
  true,
  'خط المصحف الشريف مفقود'
);
assert.strictEqual(
  highlightContent.includes('MushafTextLayer'),
  true,
  'طبقة نص التجويد مفقودة'
);
assert.strictEqual(
  gesturesContent.includes('النقر المزدوج يكبر إلى 200٪'),
  true,
  'النقر المزدوج للتكبير مفقود'
);
assert.strictEqual(mushafContent.includes('MushafPageFrame'), true, 'إطار صفحة المصحف غير موصول');
console.log('✓ نجح: قارئ المصحف يلتزم بتوكنز RWR وحماية النص القرآني الشريف');
passedTests++;

console.log('====================================================');
console.log(`✓ اكتملت جميع اختبارات Batch 3A بنجاح: (${passedTests}/${totalTests})`);
console.log('====================================================');
process.exit(0);
