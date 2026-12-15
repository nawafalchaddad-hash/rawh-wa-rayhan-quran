import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();

function sha256File(relPath: string): string {
  const buf = fs.readFileSync(path.join(ROOT, relPath));
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function readText(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

async function runTests() {
  console.log('=== Running Batch 4B/C & Dedication Page Verification Suite ===\n');

  // 1. Verify Protected Sacred Data Files SHA-256 Integrity
  console.log('Test 1: Verifying SHA-256 integrity of sacred & protected data files...');
  assert.equal(
    sha256File('public/data/quran.json'),
    'b14e2a13eee81499f32f6b878d1f12d7c8a49fdec1b0eb864684f1f932fd843a',
    'quran.json SHA-256 must remain 100% untouched'
  );
  assert.equal(
    sha256File('public/data/surahs.json'),
    '96223975e0df61975110d3d7a95eb2b998da332775448e5ffd61be02a10c8ab2',
    'surahs.json SHA-256 must remain 100% untouched'
  );
  assert.equal(
    sha256File('public/data/tafsir-by-page.json'),
    '93bc94f82dfa9edbc0cb0ecae0fa4408272153a367e36745ae50f854221f96b8',
    'tafsir-by-page.json SHA-256 must remain 100% untouched'
  );
  console.log('  ✓ Sacred JSON files SHA-256 verified.');

  // 2. Verify Zero ✨ / Sparkles across codebase
  console.log('Test 2: Verifying zero ✨ and Sparkles across src/, public/, and index.html...');
  const filesToScan: string[] = ['index.html'];
  function walk(dir: string) {
    for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(rel);
      } else if (/\.(tsx?|jsx?|html|css|json)$/.test(entry.name) && !rel.startsWith('public/data/')) {
        filesToScan.push(rel);
      }
    }
  }
  walk('src');
  walk('public');

  for (const file of filesToScan) {
    const content = readText(file);
    assert.equal(content.includes('✨'), false, `Forbidden character ✨ found in ${file}`);
    assert.equal(content.includes('Sparkles'), false, `Forbidden icon Sparkles found in ${file}`);
  }
  console.log(`  ✓ Scanned ${filesToScan.length} files: 0 occurrences of ✨ or Sparkles.`);

  // 3. Verify Standalone /dedication Page & SEO Entry Point
  console.log('Test 3: Verifying standalone /dedication page, single-line endowment name, and share actions...');
  const dedicationPage = readText('src/components/DedicationPage.tsx');
  assert.ok(dedicationPage.includes('رَمَضَان أَحْمَد الشَّدَّاد'), 'DedicationPage must include vocalized endowment name');
  assert.ok(dedicationPage.includes('whitespace-nowrap'), 'DedicationPage must render endowment name on a single line (whitespace-nowrap)');
  assert.ok(dedicationPage.includes('مشاركة الإهداء'), 'DedicationPage must include Web Share button');
  assert.ok(dedicationPage.includes('نسخ الرابط'), 'DedicationPage must include Copy Link button');
  assert.ok(dedicationPage.includes('مشاركة عبر واتساب'), 'DedicationPage must include WhatsApp Share button');
  assert.ok(dedicationPage.includes('العودة إلى الشاشة الرئيسية'), 'DedicationPage must include Return to Main Screen button');

  const dedicationHtml = readText('dedication/index.html');
  assert.ok(dedicationHtml.includes('og:title'), 'dedication/index.html must include OpenGraph title');
  assert.ok(dedicationHtml.includes('/src/main.tsx'), 'dedication/index.html must mount the application');
  console.log('  ✓ Standalone /dedication page and SEO entry verified.');

  // 4. Verify Single-Line Mobile Endowment Name across Dashboard, SplashScreen, IslamicSettingsModal, DedicationModal
  console.log('Test 4: Verifying single-line mobile-safe rendering of endowment name across all components...');
  // الخطوة 20: لوحة التحكم لا تحمل اسم المرحوم؛ مدخلها بطاقة الإهداء الظاهرة
  const dashboard = readText('src/components/Dashboard.tsx');
  assert.ok(dashboard.includes('open-dedication-btn'), 'Dashboard must expose a visible dedication entry button');
  assert.ok(dashboard.includes('صفحة الإهداء والصدقة الجارية'), 'Dashboard dedication card must be labelled');
  for (const comp of [
    'src/components/SplashScreen.tsx',
    'src/components/IslamicSettingsModal.tsx',
    'src/components/DedicationModal.tsx',
  ]) {
    const text = readText(comp);
    assert.ok(text.includes('رَمَضَان أَحْمَد الشَّدَّاد'), `${comp} must contain vocalized endowment name`);
    assert.ok(text.includes('whitespace-nowrap'), `${comp} must enforce single-line rendering with whitespace-nowrap`);
  }
  console.log('  ✓ Name components enforce single-line rendering; Dashboard exposes dedication entry.');

  // 5. Verify Publishing Studio (ShareStudioModal) — الخطوة 23: موصول
  // ببطاقة لوحة وفتح سياقي، ونصوصه من مصادر التطبيق الموثقة حصراً
  console.log('Test 5: Verifying Publishing & Sharing Studio (ShareStudioModal.tsx)...');
  const shareStudio = readText('src/components/ShareStudioModal.tsx');
  assert.ok(shareStudio.includes('استوديو النشر والمشاركة الدعوية'), 'ShareStudioModal must include studio header');
  assert.ok(shareStudio.includes('1080'), 'ShareStudioModal must generate 1080px high-res cards');
  assert.ok(shareStudio.includes('9:16'), 'ShareStudioModal must support 9:16 Story format');
  assert.ok(shareStudio.includes('1:1'), 'ShareStudioModal must support 1:1 Square format');
  assert.ok(shareStudio.includes('share-studio-selector'), 'ShareStudioModal must expose a real content selector per category');
  assert.ok(shareStudio.includes('ensureCardFontsReady'), 'ShareStudioModal must wait for card fonts before drawing');
  assert.ok(shareStudio.includes('UthmanicHafs'), 'ShareStudioModal must draw ayah cards in the Uthmani Mushaf font');
  assert.ok(!shareStudio.includes('h_muslim_02'), 'ShareStudioModal must not reference the dead hadith id');
  const shareCards = readText('src/utils/shareStudioCards.ts');
  assert.ok(shareCards.includes('buildAyahCardItem'), 'Ayah cards must be built from certified quran.json data');
  assert.ok(shareCards.includes('CANONICAL_HADITHS'), 'Hadith cards must come from the documented selections');
  assert.ok(shareCards.includes('AZKAR_DATA'), 'Zikr cards must come from documented azkar data');
  assert.ok(
    shareCards.includes('إهداء ثواب هذا العمل، بإذن الله تعالى، إلى روح رمضان أحمد الشداد، اللهم ارحمه واغفر له، واجعل قبره روضة من رياض الجنة، واجمعنا به في مستقر رحمتك، وجميع موتى المسلمين'),
    'Dedication card must carry the approved wording verbatim'
  );
  assert.ok(!shareStudio.includes('نواف') && !shareCards.includes('نواف'), 'Share studio must not name Nawaf as giver or recipient');
  // تذييل الهوية على الصورة نفسها: شعار واسم ورابط، محجوز من
  // منطقة النص في المقاسين حتى لا يفيض النص عليه
  assert.ok(shareCards.includes("APP_CARD_FOOTER_NAME = 'روح وريحان'"), 'Card footer must carry the app name');
  assert.ok(shareCards.includes("APP_CARD_LOGO_SRC = '/brand/logo.png'"), 'Card footer must carry the app logo');
  assert.ok(shareCards.includes('shareCardFooterLink'), 'Card footer link must be built from the app origin');
  assert.ok(shareCards.includes('`${origin}/dedication`'), 'Dedication card footer must link to the dedication page');
  assert.ok(shareStudio.includes('loadAppLogo'), 'ShareStudioModal must load the app logo before drawing');
  assert.ok(shareStudio.includes('ctx.drawImage(appLogo'), 'ShareStudioModal must draw the logo on the card image itself');
  assert.ok(shareStudio.includes('shareCardFooterLink('), 'ShareStudioModal must draw the app link on the card image itself');
  assert.ok(shareStudio.includes('bodyBottomLimit = footerTop - 28'), 'Card body area must reserve the identity footer so text cannot overflow it');
  const dashboardForStudio = readText('src/components/Dashboard.tsx');
  assert.ok(dashboardForStudio.includes('open-share-studio-btn'), 'Dashboard must expose a visible share studio card');
  const appForStudio = readText('src/App.tsx');
  assert.ok(appForStudio.includes('<ShareStudioModal'), 'App must mount the share studio');
  assert.ok(appForStudio.includes("category: 'dedication'"), 'App must open the studio contextually from dedication');
  assert.ok(appForStudio.includes("category: 'hadith'"), 'App must open the studio contextually from hadith');
  assert.ok(appForStudio.includes("category: 'zikr'"), 'App must open the studio contextually from azkar');
  console.log('  ✓ ShareStudioModal verified.');

  // 6. Verify Batch B & C Stability Fixes (Dark Mode, Lazy Modals, Mushaf Audio/Page Sync, Tajweed & Bookmark Sync)
  console.log('Test 6: Verifying Batch B & C stability and synchronization fixes...');
  const indexCss = readText('src/index.css');
  assert.ok(indexCss.includes('@custom-variant dark'), 'src/index.css must define @custom-variant dark for Tailwind v4');

  const appTsx = readText('src/App.tsx');
  // الخطوة 20: مزامنة .dark تتم في themeSystem.applyThemeToDocument لا في App مباشرة
  const themeSystem = readText('src/utils/themeSystem.ts');
  assert.ok(themeSystem.includes("root.classList.toggle('dark', isNight)"), 'themeSystem must sync .dark class with night mode');
  assert.ok(appTsx.includes('applyThemeToDocument(colorTheme, isNightMode)'), 'App.tsx must apply theme with night mode');
  assert.ok(appTsx.includes('isDedicationPathname'), 'App.tsx must support standalone /dedication route state');
  assert.ok(appTsx.includes('<DedicationPage'), 'App.tsx must render DedicationPage for the dedication view');
  assert.ok(appTsx.includes('onOpenDedication'), 'App.tsx must wire the dashboard dedication entry');
  assert.ok(appTsx.includes('{isPrayerTimesOpen && ('), 'App.tsx must conditionally mount modals');

  // الخطوة 20: لا ملف MushafViewer؛ المصحف الفعلي src/views/MushafView.tsx
  const mushafView = readText('src/views/MushafView.tsx');
  assert.ok(mushafView.includes('pageAyahsPageNum'), 'MushafView must track displayed page ayahs separately');
  // الخطوة 23: فريد شريط الصوت القديم منقول إلى المحرك الموحد وواجهة المشغل، والثلاثة محذوفة
  const audioEngine = readText('src/utils/unifiedAudioEngine.ts');
  for (const token of ['startSleepTimerMinutes', 'startSleepTimerEndOfSurah', 'setPlaybackRate', 'saveAudioResumeState', 'getSavedTrackPosition', 'setRepeatTrack']) {
    assert.ok(audioEngine.includes(token), `Unified audio engine must provide ${token}`);
  }
  assert.ok(mushafView.includes('AudioResumeBanner'), 'MushafView must wire the unified resume banner');
  assert.ok(mushafView.includes('التمرير الزمني للتلاوة'), 'Mushaf player must expose a seek slider');
  assert.ok(mushafView.includes('مؤقت النوم'), 'Mushaf player must expose the sleep timer');
  const resumeBanner = readText('src/components/AudioResumeBanner.tsx');
  assert.ok(resumeBanner.includes('getUnifiedBookmarks'), 'Resume banner must use unified bookmarks');
  assert.ok(resumeBanner.includes('RECITERS_LIST.find'), 'Resume banner must validate reciter against the 245 catalog');
  assert.ok(resumeBanner.includes('surahNumbers.includes'), 'Resume banner must keep the surah availability guard');
  for (const gone of ['src/components/AudioBar.tsx', 'src/repositories/audioResumeRepository.ts', 'src/components/ResumeBookmarkBanner.tsx']) {
    assert.equal(fs.existsSync(path.join(process.cwd(), gone)), false, `${gone} must be deleted after transfer`);
  }

  const islamicSettings = readText('src/components/IslamicSettingsModal.tsx');
  assert.ok(islamicSettings.includes('rwr-tajweed-changed'), 'IslamicSettingsModal must broadcast Tajweed toggle synchronization');
  assert.equal(islamicSettings.includes('confirm('), false, 'IslamicSettingsModal.tsx must not use blocking window.confirm()');
  assert.equal(islamicSettings.includes('alert('), false, 'IslamicSettingsModal.tsx must not use blocking window.alert()');
  console.log('  ✓ Batch B & C stability fixes verified.');

  // 7. Verify Instant Audio Share Card (/listen) — الخطوة 23:
  // بطاقة رابط تبث من المصدر على حدود آيات كاملة، بمعاينة سوشال
  // ومشغل مضمّن وتشغيل فوري عند الفتح، دون ادعاء تشغيل داخل منصة
  console.log('Test 7: Verifying Instant Audio Share Card (/listen)...');
  const audioShare = readText('src/utils/audioShareCard.ts');
  assert.ok(audioShare.includes('RECITERS_LIST.find'), 'Audio share must validate reciter against the 245 catalog');
  assert.ok(audioShare.includes('surahNumbers.includes'), 'Audio share must keep the surah availability guard');
  assert.ok(audioShare.includes('MISATTRIBUTED_AYAH_RECITER_IDS'), 'Audio share must exclude misattributed ayah recitation');
  assert.ok(audioShare.includes("'mp3q_20'"), 'Khalid al-Jalil ayah mode must stay excluded');
  assert.ok(audioShare.includes('everyAyahFolder'), 'Ayah mode must require documented per-ayah files');
  assert.ok(audioShare.includes('getSurahAudioUrl'), 'Surah mode must stream the whole surah from MP3Quran');
  const audioPage = readText('src/components/AudioSharePage.tsx');
  assert.ok(audioPage.includes('AUDIO_SHARE_LOGO_SRC'), 'Audio card must show the app logo');
  assert.ok(audioPage.includes('getUnifiedQuranData'), 'Audio card ayah text must come from certified quran.json');
  assert.ok(audioPage.includes('MediaMetadata'), 'Audio card must set Media Session with logo and reciter');
  assert.ok(audioPage.includes('autoplayBlocked'), 'Audio card must honestly handle blocked autoplay');
  assert.ok(audioPage.includes('embed=1'), 'Audio card must offer an embeddable player for platforms that accept it');
  assert.ok(audioPage.includes('twitter:player'), 'Audio card must publish player card tags');
  assert.ok(audioPage.includes('og:audio'), 'Audio card must publish og:audio preview tags');
  const listenHtml = readText('listen/index.html');
  assert.ok(listenHtml.includes('og:image'), 'Static listen entry must carry OpenGraph preview for crawlers');
  assert.ok(listenHtml.includes('/brand/logo.png'), 'Static preview image must be the app logo');
  assert.ok(listenHtml.includes('twitter:card'), 'Static listen entry must carry Twitter Card preview');
  const viteConfig = readText('vite.config.ts');
  assert.ok(viteConfig.includes('listen/index.html'), 'Build must include the listen entry');
  assert.ok(appTsx.includes('isAudioSharePathname'), 'App must route /listen to the audio share card');
  assert.ok(appTsx.includes('<AudioSharePage'), 'App must render the audio share page');
  assert.ok(mushafView.includes('بطاقة مقطع صوتي فورية'), 'Mushaf share dialog must expose the audio segment card');
  assert.ok(mushafView.includes('resolveAudioShareSegment'), 'Mushaf must validate the segment before generating the link');
  // بطاقة نص المقطع: آية أو سورة أو صفحة بحسب النطاق، في الصفحة
  // والمضمّن وصورة المعاينة، بنص quran.json وخط المصحف وإبراز الجارية
  assert.ok(audioShare.includes('determineAudioShareDisplayKind'), 'Audio card must classify its text card as ayah, surah, or page by segment range');
  assert.ok(audioShare.includes('audioShareDisplayLabel'), 'Audio card text card must be labelled by its kind and mushaf page');
  assert.ok(audioPage.includes('SegmentTextCard'), 'Audio card must render a visual text card with the segment');
  assert.ok(audioPage.includes('compact'), 'Embedded player must carry the compact text card too');
  assert.ok(audioPage.includes('data-share-ayah'), 'Current ayah must be highlighted and scrolled into view during playback');
  assert.ok(audioPage.includes('font-quran'), 'Segment text must render in the mushaf font');
  assert.ok(audioPage.includes("document.fonts.load('44px UthmanicHafs')"), 'Preview image must await the mushaf font before drawing ayah text');
  assert.ok(audioPage.includes('النص الكامل يظهر في بطاقة الرابط'), 'Truncated preview text must honestly say the full text is in the link card');
  console.log('  ✓ Instant Audio Share Card verified.');

  console.log('\n=== ALL BATCH 4B/C & DEDICATION TESTS PASSED SUCCESSFULLY ===');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
