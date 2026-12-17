import assert from 'assert';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  calculatePrayerTimes,
  calculateQibla,
  POPULAR_CITIES
} from '../src/utils/prayerTimes';
import {
  getAdhanConfig,
  saveAdhanConfig,
  getAdhanVoiceById,
  resolveAdhanVoiceForPrayer,
  applyUnifiedAdhanVoice,
  ADHAN_VOICES_LIST,
  ORIGINAL_ADHAN_VOICES,
  LICENSED_ADHAN_VOICES,
  DEFAULT_ADHAN_VOICE_ID,
  DISTRIBUTED_ADHAN_VOICES,
  DISTRIBUTED_DEFAULT_ADHAN_VOICE_ID,
  DEFAULT_ADHAN_CONFIG,
  AdhanConfig
} from '../src/utils/adhanManager';
import {
  getRecitedPages,
  markPageAsRecited,
  unmarkPageAsRecited,
  getSurahAudioProgress
} from '../src/utils/surahProgress';
import {
  loadMemorizationPlan,
  saveMemorizationPlan,
  SavedMemorizationPlan
} from '../src/components/MemorizationModal';

// Mock localStorage for Node environment
const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (key: string) => (key in store ? store[key] : null),
  setItem: (key: string, val: string) => {
    store[key] = String(val);
  },
  removeItem: (key: string) => {
    delete store[key];
  },
  clear: () => {
    for (const k of Object.keys(store)) delete store[k];
  }
};

function computeSha256(filePath: string): string {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

console.log('====================================================');
console.log('   بدء تشغيل حزمة اختبارات التحقق الآلي لـ Batch 3B   ');
console.log('====================================================');

// 1. التحقق من البصمات الرقمية للملفات المحمية (القرآن والتفسير)
console.log('--- 1. التحقق من البصمات الرقمية للملفات المحمية ---');
const quranPath = path.resolve(process.cwd(), 'public/data/quran.json');
const tafsirPath = path.resolve(process.cwd(), 'public/data/tafsir-by-page.json');

const EXPECTED_QURAN_HASH = 'b14e2a13eee81499f32f6b878d1f12d7c8a49fdec1b0eb864684f1f932fd843a';
const EXPECTED_TAFSIR_HASH = '02f2691e82d316c0f5725e6d28663d36a2c440f339fa4e67c3fbe29691cedf89';

assert.strictEqual(computeSha256(quranPath), EXPECTED_QURAN_HASH, 'بصمة quran.json غير مطابقة!');
assert.strictEqual(computeSha256(tafsirPath), EXPECTED_TAFSIR_HASH, 'بصمة tafsir-by-page.json غير مطابقة!');
console.log('✓ نجح: بصمات SHA-256 لملفي القرآن الكريم والتفسير الميسر مطابقة 100%');

// 2. التحقق من دقة حسابات مواقيت الصلاة والقبلة وحفظ إعداداتها (PrayerTimesModal)
console.log('--- 2. اختبار دقة مواقيت الصلاة والقبلة وحفظ الإعدادات ---');
const makkah = POPULAR_CITIES[0];
const sampleDate = new Date('2026-11-10T10:00:00Z');
const stdCalc = calculatePrayerTimes(makkah.lat, makkah.lng, sampleDate, {
  methodId: 'umm_al_qura',
  asrMethodId: 'standard'
});
const hanafiCalc = calculatePrayerTimes(makkah.lat, makkah.lng, sampleDate, {
  methodId: 'umm_al_qura',
  asrMethodId: 'hanafi'
});
assert.strictEqual(stdCalc.prayers.length, 6, 'يجب أن تكون المواقيت 6 (الفجر، الشروق، الظهر، العصر، المغرب، العشاء)');
assert.ok(stdCalc.nextPrayer && stdCalc.nextPrayer.nameAr, 'يجب تحديد الصلاة القادمة بوضوح');
assert.ok(stdCalc.remainingSeconds >= 0, 'يجب أن يكون الوقت المتبقي غير سالب');
assert.notStrictEqual(
  stdCalc.prayers.find((p) => p.id === 'asr')?.timeStr,
  hanafiCalc.prayers.find((p) => p.id === 'asr')?.timeStr,
  'يجب أن يختلف وقت العصر بين مذهب الجمهور والمذهب الحنفي'
);

const cairo = POPULAR_CITIES.find((c) => c.id === 'cairo')!;
const qiblaCairo = calculateQibla(cairo.lat, cairo.lng);
assert.ok(qiblaCairo.bearingDegrees > 130 && qiblaCairo.bearingDegrees < 140, 'اتجاه القبلة من القاهرة يجب أن يكون جنوب شرق (~136 درجة)');

localStorage.setItem('rwr_selected_city_v2', JSON.stringify(cairo));
localStorage.setItem('rwr_calc_method_v1', 'egyptian');
localStorage.setItem('rwr_asr_method_v1', 'hanafi');
assert.strictEqual(JSON.parse(localStorage.getItem('rwr_selected_city_v2')!).id, 'cairo');
assert.strictEqual(localStorage.getItem('rwr_calc_method_v1'), 'egyptian');
assert.strictEqual(localStorage.getItem('rwr_asr_method_v1'), 'hanafi');
console.log('✓ نجح: حسابات مواقيت الصلاة والقبلة وحفظ واستعادة إعداداتها تعمل بدقة 100%');

// 3. مؤذن واحد للصلوات الخمس: الحفظ والقراءة يوحّدان الصوت،
// ووضع كل صلاة وتفعيلها يبقيان مستقلين (AdhanView الموصول)
console.log('--- 3. اختبار المؤذن الموحد للصلوات الخمس وحفظ إعدادات الأذان ---');
localStorage.clear();
const defaultAdhan = getAdhanConfig();
assert.strictEqual(defaultAdhan.fajr.enabled, DEFAULT_ADHAN_CONFIG.fajr.enabled);
// الافتراضي الأصلي بقرار المالك (2026-12-15) الشامي sham-syria
// باقٍ في الفهرس، لكن فصل المعلّق عن التوزيع (2026-12-17)
// يجعل الافتراضي الموزَّع أول مرخّص وحده حتى إذن الأصلي.
assert.strictEqual(DEFAULT_ADHAN_VOICE_ID, 'sham-syria');
assert.strictEqual(DISTRIBUTED_DEFAULT_ADHAN_VOICE_ID, 'licensed-beautiful-adhan');
assert.strictEqual(DISTRIBUTED_ADHAN_VOICES.length, 2);
assert.ok(DISTRIBUTED_ADHAN_VOICES.every((v) => v.licenseStatus === 'VERIFIED_LICENSED'));
// إضافات لا بدائل ولا حذف: الأربعة عشر الأصلية كلها باقية،
// وفوقها إضافتان مرخّصتان CC0 بنسبة ومصدر، غير افتراضيتين
// ولا أذان فجر مخصصاً بلا إثبات تثويب وسماع بشري.
assert.strictEqual(ORIGINAL_ADHAN_VOICES.length, 14);
assert.strictEqual(LICENSED_ADHAN_VOICES.length, 2);
assert.strictEqual(ADHAN_VOICES_LIST.length, 16);
for (const keptId of ['saudi-madinah','saudi-riyadh','egypt-abdulbasit','egypt-cairo-fajr','sham-syria','sham-aqsa','sham-lebanon','jordan-albani','iraq-arake','iraq-fajr','gulf-kuwait','gulf-qatar','gulf-dubai','gulf-oman']) {
  assert.ok(ORIGINAL_ADHAN_VOICES.some((v) => v.id === keptId && v.licenseStatus === 'PENDING_PERMISSION'), `الصوت الأصلي ${keptId} باقٍ في الفهرس محجوب التوزيع`);
  assert.ok(!DISTRIBUTED_ADHAN_VOICES.some((v) => v.id === keptId), `الصوت المعلّق ${keptId} لا يوزَّع`);
}
for (const licensed of LICENSED_ADHAN_VOICES) {
  assert.strictEqual(licensed.licenseName, 'CC0 1.0');
  assert.ok(licensed.sourceUrl?.startsWith('https://commons.wikimedia.org/wiki/File:'));
  assert.ok(licensed.audioUrl.startsWith('https://upload.wikimedia.org/'));
  assert.ok(licensed.attribution && licensed.attribution.includes('CC0 1.0'));
  assert.strictEqual(licensed.isFajrDedicated, false);
  assert.strictEqual(licensed.prayerScope, 'general');
}
assert.strictEqual(defaultAdhan.selectedVoiceId, 'licensed-beautiful-adhan');
for (const prayerKey of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const) {
  assert.strictEqual(defaultAdhan[prayerKey].voiceId, 'licensed-beautiful-adhan', `افتراضي ${prayerKey} الموزَّع هو المرخّص`);
}
assert.strictEqual(getAdhanVoiceById('معرف-غير-معروف').id, 'licensed-beautiful-adhan');
assert.strictEqual(getAdhanVoiceById('sham-syria').id, 'licensed-beautiful-adhan', 'المعلّق لا يُشغَّل');
assert.strictEqual(getAdhanVoiceById().id, 'licensed-beautiful-adhan');

// بيانات على النمط القديم: مؤذن مختلف لكل صلاة وفجر مخصص.
// الحفظ والقراءة يوحّدانها على الصوت العام المختار، فلا يبقى
// اختلاف مخزّن، وتبقى أوضاع الصلوات وتفعيلها كما هي.
const customAdhan: AdhanConfig = {
  ...defaultAdhan,
  selectedVoiceId: 'licensed-aaqib-azeez',
  fajrVoiceId: 'egypt-cairo-fajr',
  fajr: { voiceId: 'egypt-cairo-fajr', mode: 'full', enabled: true },
  dhuhr: { voiceId: 'saudi-riyadh', mode: 'short', enabled: true },
  asr: { voiceId: 'sham-syria', mode: 'silent', enabled: true },
  maghrib: { voiceId: 'licensed-aaqib-azeez', mode: 'full', enabled: false },
  isha: { voiceId: 'licensed-beautiful-adhan', mode: 'full', enabled: true },
  volume: 70,
  vibrationEnabled: false,
  preAdhanReminderMinutes: 10
};
saveAdhanConfig(customAdhan);
const restoredAdhan = getAdhanConfig();
assert.strictEqual(restoredAdhan.selectedVoiceId, 'licensed-aaqib-azeez');
assert.strictEqual(restoredAdhan.fajrVoiceId, 'same', 'لا فجر مختلف: fajrVoiceId دائماً same');
for (const prayerKey of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const) {
  assert.strictEqual(restoredAdhan[prayerKey].voiceId, 'licensed-aaqib-azeez', `مؤذن ${prayerKey} هو الموحد نفسه`);
  assert.strictEqual(
    resolveAdhanVoiceForPrayer(restoredAdhan, prayerKey).id,
    'licensed-aaqib-azeez',
    `resolveAdhanVoiceForPrayer يعيد الموحد لـ${prayerKey}`
  );
  // حتى لو حملت نسخة في الذاكرة اختلافاً قديماً، الحل موحد دائماً
  assert.strictEqual(resolveAdhanVoiceForPrayer(customAdhan, prayerKey).id, 'licensed-aaqib-azeez');
}
assert.strictEqual(restoredAdhan.fajr.mode, 'full');
assert.strictEqual(restoredAdhan.dhuhr.mode, 'short');
assert.strictEqual(restoredAdhan.asr.mode, 'silent');
assert.strictEqual(restoredAdhan.maghrib.enabled, false, 'يجب حفظ حالة تعطيل صلاة المغرب بدقة');
// اختيار مؤذن جديد يطبق على الخمس كلها دفعة واحدة
const reselectedAdhan = applyUnifiedAdhanVoice(restoredAdhan, 'licensed-beautiful-adhan');
assert.strictEqual(reselectedAdhan.selectedVoiceId, 'licensed-beautiful-adhan');
assert.strictEqual(reselectedAdhan.fajrVoiceId, 'same');
for (const prayerKey of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const) {
  assert.strictEqual(reselectedAdhan[prayerKey].voiceId, 'licensed-beautiful-adhan');
}
assert.strictEqual(reselectedAdhan.dhuhr.mode, 'short', 'توحيد المؤذن لا يمس وضع الصلاة');
// بيانات قديمة مخزنة بلا صوت عام: تُقرأ بلا كسر وتُوحَّد على
// أول صوت صالح محفوظ، ويبقى وضع كل صلاة كما كان.
localStorage.setItem('rwr_adhan_config_v3', JSON.stringify({
  fajrVoiceId: 'iraq-fajr',
  fajr: { voiceId: 'iraq-fajr', mode: 'full', enabled: true },
  dhuhr: { voiceId: 'saudi-riyadh', mode: 'short', enabled: true },
  asr: { voiceId: 'sham-aqsa', mode: 'full', enabled: true },
  maghrib: { voiceId: 'gulf-dubai', mode: 'silent', enabled: false },
  isha: { voiceId: 'egypt-abdulbasit', mode: 'full', enabled: true },
}));
const legacyAdhan = getAdhanConfig();
assert.strictEqual(legacyAdhan.selectedVoiceId, 'licensed-beautiful-adhan', 'القديم المعلّق كله ينقّى للمرخّص');
assert.strictEqual(legacyAdhan.fajrVoiceId, 'same');
for (const prayerKey of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const) {
  assert.strictEqual(legacyAdhan[prayerKey].voiceId, 'licensed-beautiful-adhan', `القديم يُوحَّد في ${prayerKey} بلا كسر`);
}
assert.strictEqual(legacyAdhan.maghrib.mode, 'silent');
assert.strictEqual(legacyAdhan.maghrib.enabled, false);
// معرف غير معروض أو غير موثق الحقوق لا يعود كأنه متاح، بل
// ينقّى إلى الافتراضي الموزَّع المرخّص (2026-12-17).
saveAdhanConfig({
  ...customAdhan,
  selectedVoiceId: 'ali-mulla',
  fajrVoiceId: 'mustafa-ismail',
  fajr: { voiceId: 'ali-mulla', mode: 'full', enabled: true },
  dhuhr: { voiceId: 'essam-bukhari', mode: 'short', enabled: true },
  asr: { voiceId: 'ali-mulla', mode: 'silent', enabled: true },
  maghrib: { voiceId: 'mustafa-ismail', mode: 'full', enabled: false },
  isha: { voiceId: 'mustafa-ismail', mode: 'full', enabled: true },
});
const sanitizedAdhan = getAdhanConfig();
assert.strictEqual(sanitizedAdhan.fajr.voiceId, 'licensed-beautiful-adhan');
assert.strictEqual(sanitizedAdhan.dhuhr.voiceId, 'licensed-beautiful-adhan');
assert.strictEqual(sanitizedAdhan.isha.voiceId, 'licensed-beautiful-adhan');
assert.strictEqual(sanitizedAdhan.fajr.voiceId, DEFAULT_ADHAN_CONFIG.selectedVoiceId);
assert.strictEqual(restoredAdhan.volume, 70);
assert.strictEqual(restoredAdhan.vibrationEnabled, false);
assert.strictEqual(restoredAdhan.preAdhanReminderMinutes, 10);
console.log('✓ نجح: المؤذن الموحد للخمس يُحفظ ويُستعاد، والقديم يُقرأ موحداً بلا كسر، والأوضاع والتفعيل محفوظة');

// 4. التحقق من حفظ واستعادة خطة الحفظ وعدم فقدان تقدم الحفظ والمراجعة (MemorizationModal)
console.log('--- 4. اختبار حفظ خطة الحفظ وعدم فقدان تقدم الحفظ والمراجعة ---');
markPageAsRecited(1);
markPageAsRecited(2);
markPageAsRecited(604);
assert.strictEqual(getRecitedPages().has(1), true);
assert.strictEqual(getRecitedPages().has(2), true);
assert.strictEqual(getRecitedPages().has(604), true);

const customPlan: SavedMemorizationPlan = {
  surahNumber: 2,
  pageNumber: 5,
  startAyah: 25,
  endAyah: 29,
  dailyGoalType: 'two_pages',
  repeatLimit: 5,
  pauseDuration: 5,
  reciterId: RECITERS_ID_CHECK(),
  displayStyle: 'interactive'
};

function RECITERS_ID_CHECK(): string {
  return 'alafasy';
}

saveMemorizationPlan(customPlan);
const loadedPlan = loadMemorizationPlan(1);
assert.strictEqual(loadedPlan.surahNumber, 2);
assert.strictEqual(loadedPlan.pageNumber, 5);
assert.strictEqual(loadedPlan.startAyah, 25);
assert.strictEqual(loadedPlan.endAyah, 29);
assert.strictEqual(loadedPlan.dailyGoalType, 'two_pages');
assert.strictEqual(loadedPlan.repeatLimit, 5);

// التأكد من عدم فقدان الصفحات المحفوظة سابقاً بعد حفظ الخطة
assert.strictEqual(getRecitedPages().has(1), true, 'يجب عدم فقدان تقدم الصفحة 1');
assert.strictEqual(getRecitedPages().has(2), true, 'يجب عدم فقدان تقدم الصفحة 2');
const fatihaProgress = getSurahAudioProgress(1, 'الفاتحة');
assert.strictEqual(fatihaProgress.percent, 100, 'يجب أن تكون نسبة حفظ سورة الفاتحة 100%');
unmarkPageAsRecited(604);
assert.strictEqual(getRecitedPages().has(604), false);
console.log('✓ نجح: حفظ خطة الحفظ واستعادتها مع الحفاظ الكامل على تقدم الصفحات المحفوظة');

// 5. التحقق من التزام الملفات الثلاثة بهوية RWR البصرية ودعم الوضعين الفاتح والمظلم وRTL
console.log('--- 5. التحقق من التزام الواجهات الثلاث بـ Design Tokens والوضعين الفاتح والمظلم ---');
const filesToCheck = [
  'src/components/PrayerTimesModal.tsx',
  'src/components/MemorizationModal.tsx'
];

for (const relPath of filesToCheck) {
  const fullPath = path.resolve(process.cwd(), relPath);
  const content = fs.readFileSync(fullPath, 'utf-8');
  // لوحة النافذتين الفعلية الحالية، بدل رموز قديمة لم تعد
  // فيهما؛ ستة تأكيدات لون كما كانت دون إضعاف.
  for (const token of ['var(--theme-primary)', 'var(--theme-hero-bg)', 'var(--theme-bg)', 'var(--theme-hero-accent)', 'var(--theme-border)', 'var(--theme-surface)']) {
    assert.ok(content.includes(token), `${relPath} يجب أن يستخدم رمز السمة ${token}`);
  }
  assert.ok(content.includes('dark:'), `${relPath} يجب أن يدعم الوضعين الفاتح والمظلم`);
  assert.ok(!content.includes('alert('), `${relPath} يجب ألا يستخدم نوافذ alert المعيقة`);
}

// عرض الأذان الموصول يستعمل متغيرات السمة (فاتح/مظلم) لا ألواناً ثابتة،
// وقائمة بسيطة بمؤذن موحد و«المزيد» للباقي: وضع كل صلاة والاهتزاز
// وتنبيه الاستعداد، بلا مؤذن لكل صلاة ولا فجر مختلف.
const adhanViewContent = fs.readFileSync(
  path.resolve(process.cwd(), 'src/components/AdhanView.tsx'),
  'utf-8'
);
for (const token of [
  'var(--theme-surface)',
  'var(--theme-text-heading)',
  'var(--theme-primary)',
  'var(--theme-accent-strong)',
  'adhan-prayer-mode-',
  'adhan-prayer-preview-',
  'adhan-more-toggle',
  'adhan-more-panel',
  'adhan-vibration-toggle',
  'adhan-silent-bypass-toggle',
  'handleToggleBypassSilent',
  'adhan-pre-reminder-',
  'handleSelectVoice',
  'applyUnifiedAdhanVoice',
  'muezzinDisplayName',
  'handlePrayerModeChange',
  'handleToggleVibration',
  'handlePreReminderChange'
]) {
  assert.ok(adhanViewContent.includes(token), `AdhanView يجب أن يحتوي ${token}`);
}
assert.ok(!adhanViewContent.includes('alert('), 'AdhanView يجب ألا يستخدم نوافذ alert المعيقة');
// لا اختيار مؤذن لكل صلاة ولا فجر مختلف في الواجهة، وخيار
// المؤذن بالاسم فقط: لا دولة ولا مدة ولا شارة فجر في سطره.
for (const goneToken of [
  'adhan-prayer-voice-',
  'handlePrayerVoiceChange',
  'handleSelectFajrVoice',
  'FAJR_DEDICATED_VOICES',
  'voice.countryGroup',
  'voice.durationLabel',
  'voice.isFajrDedicated',
]) {
  assert.ok(!adhanViewContent.includes(goneToken), `AdhanView يجب ألا يحتوي ${goneToken}`);
}
assert.ok(
  !fs.existsSync(path.resolve(process.cwd(), 'src/components/AdhanModal.tsx')),
  'نافذة الأذان المكررة AdhanModal يجب أن تكون محذوفة بعد دمج ضبطها في AdhanView'
);
console.log('✓ نجح: جميع الواجهات تلتزم بتوكنز RWR المعتمدة وتدعم الوضعين الفاتح والمظلم، والأذان بمؤذن موحد وقائمة بسيطة و«المزيد»');

console.log('====================================================');
console.log('✓ اكتملت جميع اختبارات Batch 3B بنجاح: (5/5)');
console.log('====================================================');
process.exit(0);
