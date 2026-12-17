import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { AZKAR_DATA } from '../src/data/azkar';
import { CANONICAL_HADITHS } from '../src/data/canonicalHadiths';
import { buildHadithCardItems } from '../src/utils/shareStudioCards';
import { searchUnifiedIslamicContent } from '../src/services/unifiedSearchService';
import { HIZB_QUARTERS } from '../src/data/hizb-quarters';
import {
  MUSHAF_60_HIZBS,
  deriveHizbQuarterSnippet,
  getPageHizbInfo,
  getQuartersForHizb,
  resolveHizbQuarterSurahName,
} from '../src/utils/hizbQuarters';
import {
  shouldShowSplashOnLaunch,
  shouldReshowSplashOnResume,
  SPLASH_MAX_DURATION_MS,
  SPLASH_RESUME_MIN_HIDDEN_MS,
} from '../src/components/SplashScreen';
import {
  getApprovedSurahScholarlyRecords,
  INITIAL_VERIFIED_SURAH_RECORDS,
  NO_AUTHENTIC_VIRTUE_MESSAGE,
  NO_AUTHENTIC_REASON_MESSAGE,
} from '../src/data/surahVirtuesAndReasonsDb';
import {
  COLOR_THEMES,
  applyThemeToDocument,
  getSavedColorTheme,
  getSavedNightMode,
  saveColorTheme,
  saveNightMode,
} from '../src/utils/themeSystem';
import {
  getWordMeaning,
  NO_DOCUMENTED_WORD_MEANING_MESSAGE,
} from '../src/utils/quranLexicon';
import {
  getLastTarteelPage,
  saveLastTarteelPage,
} from '../src/utils/tarteelRecitationEngine';
import { PREBUNDLED_MUSHAF_PAGES } from '../src/views/mushafData';
import {
  getCachedMushafPageSync,
  getOptimalMushafImageUrl,
  fetchAndCacheMushafPage,
  computePageLineSegments,
  findAyahInSegments,
  readMushafDisplayPrefs,
  loadedPageImagesCache,
} from '../src/views/mushafLogic';
import {
  OrnateSurahInfoCircle,
  MushafPageNumberBadge,
  UthmaniAyahMedallion,
  renderTextWithOrnateMedallions,
} from '../src/views/mushafOrnaments';
import {
  SurahIndexModal,
  JuzHizbIndexModal,
  JumpToPageModal,
} from '../src/views/mushafIndexes';
import { AyahBottomSheet } from '../src/views/mushafAyahSheet';
import { MushafShareDialog } from '../src/views/mushafShareDialog';
import { MushafBookmarksSheet } from '../src/views/mushafBookmarksSheet';
import { MushafNotesModal, MushafFavoritesModal } from '../src/views/mushafNotesFavorites';
import { MushafLibraryModal } from '../src/views/mushafLibraryModal';
import { MushafPageFrame } from '../src/views/mushafPageFrame';
import { MushafPlayerBar } from '../src/views/mushafPlayerBar';
import { MushafPageHeader } from '../src/views/mushafPageHeader';
import { MushafSideProgress } from '../src/views/mushafSideProgress';
import { MushafBottomBar } from '../src/views/mushafBottomBar';
import { MushafTextLayer, MushafAyahHighlightSegments } from '../src/views/mushafTextHighlightLayers';
import { MushafTarteelLayer, MushafLoadErrorLayer } from '../src/views/mushafTarteelLoadErrorLayers';
import { MushafPageSurface, MushafPageImage } from '../src/views/mushafPageSurface';
import { MushafPageViewport } from '../src/views/mushafPageViewport';
import {
  ayahAtTime,
  fetchSurahAyahTimings,
  mp3QuranRecitationCode,
  timingForAyah,
} from '../src/utils/ayahTimings';
import { useMushafAudio } from '../src/views/useMushafAudio';
import { useMushafNavigationGestures } from '../src/views/useMushafNavigationGestures';
import { useMushafLibrary } from '../src/views/useMushafLibrary';
import { unifiedAudioEngine } from '../src/utils/unifiedAudioEngine';
import { LINGUISTIC_OPTIONS } from '../src/data/quranLinguistics';
import {
  REPO_DATA_BASE_URL,
  REPO_DATA_COMMIT,
  fetchRepoData,
  legacyRepoDataCacheUrl,
  matchRepoDataCache,
  repoDataUrl,
} from '../src/services/repoDataSource';
import { getBookFileUrl, getBookIndexFileUrl, loadHadithBook, searchAcrossAllHadithBooks } from '../src/services/roohHadithService';
import { licensedHadithPackUrls, searchLicensedHadithBooks } from '../src/services/licensedHadithService';
import { OFFLINE_PACKS } from '../src/utils/downloadManager';
import { ADHAN_VOICES_LIST, ORIGINAL_ADHAN_VOICES, LICENSED_ADHAN_VOICES, DISTRIBUTED_ADHAN_VOICES, DISTRIBUTED_DEFAULT_ADHAN_VOICE_ID, DEFAULT_ADHAN_CONFIG, DEFAULT_ADHAN_VOICE_ID } from '../src/utils/adhanManager';
import { SEERAH_DATA } from '../src/data/seerah';
import { POPULAR_CITIES, calculatePrayerTimes, calculateQibla } from '../src/utils/prayerTimes';
import { normalizeSurahSearchText } from '../src/views/mushafData';
import {
  TANZIL_COPYRIGHT_NOTICE,
  TANZIL_SOURCE_URL,
} from '../src/data/tanzilNotice';
import { SourcesPage } from '../src/components/SourcesPage';
import { nextTabIndex } from '../src/utils/accessibility';
import { sanitizeQuranText } from '../src/utils/arabicTextSanitizer';
import {
  getLibraryFavorites,
  toggleLibraryFavorite,
  isLibraryItemFavorite,
  getLibraryBookmarks,
  addLibraryBookmark,
  removeLibraryBookmark,
} from '../src/repositories/libraryRepository';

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
    '02f2691e82d316c0f5725e6d28663d36a2c440f339fa4e67c3fbe29691cedf89',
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

  // 4. Verify Single-Line Mobile Endowment Name across SplashScreen, IslamicSettingsModal
  // الخطوة 23: حُذفت نافذة الإهداء القديمة DedicationModal وحدها بعد
  // إثبات تكرارها بالمحتوى؛ الأدعية الستة والتبويبات والنسخ والمشاركة
  // في صفحة الإهداء الموصولة بأرقى منها، والصيغة المعتمدة حرفياً في
  // الصفحة وشاشة البداية وبطاقة الاستوديو، فلا يضيع نص ولا وجهة.
  console.log('Test 4: Verifying single-line mobile-safe rendering of endowment name across all components...');
  // الخطوة 20: لوحة التحكم لا تحمل اسم المرحوم؛ مدخلها بطاقة الإهداء الظاهرة
  const dashboard = readText('src/components/Dashboard.tsx');
  assert.ok(dashboard.includes('open-dedication-btn'), 'Dashboard must expose a visible dedication entry button');
  assert.ok(dashboard.includes('صفحة الإهداء والصدقة الجارية'), 'Dashboard dedication card must be labelled');
  assert.ok(dashboard.includes('onClick={onOpenDedication}'), 'Dashboard dedication card must open the dedication page');
  for (const comp of [
    'src/components/SplashScreen.tsx',
    'src/components/IslamicSettingsModal.tsx',
  ]) {
    const text = readText(comp);
    assert.ok(text.includes('رَمَضَان أَحْمَد الشَّدَّاد'), `${comp} must contain vocalized endowment name`);
    assert.ok(text.includes('whitespace-nowrap'), `${comp} must enforce single-line rendering with whitespace-nowrap`);
  }
  assert.equal(
    fs.existsSync(path.join(ROOT, 'src/components/DedicationModal.tsx')),
    false,
    'Old DedicationModal must be deleted after proving content duplication'
  );
  // الصيغة المعتمدة حرفياً باقية في مواضعها الموصولة بعد الحذف
  const approvedWording =
    'إهداء ثواب هذا العمل، بإذن الله تعالى، إلى روح رمضان أحمد الشداد، اللهم ارحمه واغفر له، واجعل قبره روضة من رياض الجنة، واجمعنا به في مستقر رحمتك، وجميع موتى المسلمين';
  assert.ok(dedicationPage.includes(approvedWording), 'DedicationPage must carry the approved wording verbatim');
  assert.ok(dedicationHtml.includes(approvedWording), '/dedication entry must carry the approved wording verbatim');
  assert.equal(dedicationPage.includes('نواف'), false, 'DedicationPage must not name Nawaf as giver or recipient');
  console.log('  ✓ Name components enforce single-line rendering; Dashboard exposes dedication entry; old modal deleted.');

  // 4ب. شاشة البداية (الخطوة 23): موصولة كل فتح طبيعي مهما
  // كان مسار الاستضافة، بالصيغة المعتمدة حرفياً وحدها،
  // خمس ثوانٍ من ظهورها (قرار المالك 2026-12-17)
  console.log('Test 4b: Verifying splash dedication screen wiring and wording...');
  assert.equal(shouldShowSplashOnLaunch('/', ''), true, 'Splash must show on ordinary root launch');
  // إصلاح 2026-12-16: رابط المعاينة المشترك والاستضافة بمسار
  // فرعي فتحا على الرئيسية بلا دعاء ولا مصحف لأن الشرط كان
  // المسار '/' حرفياً؛ كل فتح طبيعي يبدأ بالدعاء والشعار
  assert.equal(shouldShowSplashOnLaunch('/s/rwh-wryhn-m-yn-xuxr6xszcxxxvxixhxi/xD1WVhzaxvwi4ZFXmq4Wo5qSaIT5cPeXRYc67-VKLZg', ''), true, 'Splash must show on the shared preview deep-link path');
  assert.equal(shouldShowSplashOnLaunch('/app/', ''), true, 'Splash must show under subpath hosting');
  assert.equal(shouldShowSplashOnLaunch('/index.html', ''), true, 'Splash must show on index.html launch');
  assert.equal(shouldShowSplashOnLaunch('/', '?adhan_prayer=fajr'), false, 'Splash must not show from adhan notification link');
  assert.equal(shouldShowSplashOnLaunch('/dedication', ''), false, 'Splash must not show on /dedication');
  assert.equal(shouldShowSplashOnLaunch('/dedication/', ''), false, 'Splash must not show on /dedication/');
  assert.equal(shouldShowSplashOnLaunch('/app/dedication/', ''), false, 'Splash must not show on subpath dedication');
  assert.equal(shouldShowSplashOnLaunch('/listen', ''), false, 'Splash must not show on /listen');
  assert.equal(shouldShowSplashOnLaunch('/app/listen', ''), false, 'Splash must not show on subpath listen');
  assert.equal(SPLASH_MAX_DURATION_MS, 7000, 'Splash duration is 7 seconds from appearance so the dua can be read and phone load time cannot eat it');
  const splash = readText('src/components/SplashScreen.tsx');
  assert.ok(splash.includes('إهداء ثواب هذا العمل، بإذن الله تعالى، إلى روح'), 'Splash must carry the approved wording opening verbatim');
  assert.ok(splash.includes('اللهم ارحمه واغفر له، واجعل قبره روضة من رياض الجنة، واجمعنا به في مستقر رحمتك، وجميع موتى المسلمين'), 'Splash must carry the approved wording closing verbatim');
  assert.ok(splash.includes('clamp('), 'Splash endowment name must be responsive with clamp');
  assert.equal(splash.includes('نواف'), false, 'Splash must not name Nawaf as giver or recipient');
  assert.equal(splash.includes('جاري فتح المصحف'), false, 'Splash must not claim a loading state');
  assert.equal(splash.includes('صَدَقَةٌ جَارِيَةٌ عَنْ رُوحِ المَرْحُومِ'), false, 'Splash must not carry a second unapproved wording');
  assert.ok(splash.includes('type="button"'), 'Splash continue control must be a real button');
  assert.ok(splash.includes('autoFocus'), 'Splash continue button must be keyboard reachable on open');
  assert.ok(splash.includes('role="dialog"'), 'Splash must expose dialog semantics to screen readers');
  assert.ok(splash.includes('prefers-reduced-motion'), 'Splash must respect reduced motion');
  assert.ok(splash.includes('var(--theme-bg)'), 'Splash must follow the selected theme colors');
  assert.ok(splash.includes('متابعة إلى المصحف'), 'Splash continue button must say متابعة إلى المصحف');
  assert.ok(splash.includes('min-h-[52px]'), 'Splash continue button must be a large touch target');
  assert.ok(splash.includes('onClick={pinSplash}'), 'Touching splash outside the button must pin it until continue');
  assert.ok(splash.includes("closest('button')"), 'Pin handler must not swallow the continue button');
  assert.ok(splash.includes('timersRef.current.forEach(clearTimeout)'), 'Pinning must cancel the auto-dismiss timers');
  assert.ok(splash.includes('src="/brand/logo-256.png"'), 'Splash must use the small transparent display logo like the header');
  assert.ok(splash.includes('w-28 h-28 object-contain'), 'Splash logo must have one fixed size from the first moment');
  assert.equal(splash.includes('RuhCardEmblem'), false, 'Splash must not use a second symbolic emblem above the dedication');
  const appForSplash = readText('src/App.tsx');
  assert.ok(appForSplash.includes('<SplashScreen'), 'App must mount the splash screen');
  assert.ok(appForSplash.includes('shouldShowSplashOnLaunch(window.location.pathname, window.location.search)'), 'App must gate splash to ordinary launch on any hosting path');
  assert.ok(appForSplash.includes('if (activeAdhanAlert) setIsSplashVisible(false)'), 'Splash must yield permanently to the adhan overlay');
  assert.ok(appForSplash.includes("? 'mushaf'"), 'Ordinary launch must land on the Mushaf after the splash');
  assert.ok(appForSplash.includes('getLastViewedPage()'), 'Launch Mushaf page must be the last saved reading position (page 1 first time)');
  // إصلاح 2026-12-17: ظهرت مرة واحدة على الهاتف لأن الإغلاق
  // والفتح يستعيد الصفحة مجمدة بلا إعادة تحميل؛ كل استئناف
  // حقيقي فتح جديد يعيدها، والانقطاع العابر لا يعيدها
  assert.equal(shouldReshowSplashOnResume({ persisted: true, hiddenMs: null }), true, 'BFCache restore is a new launch and must reshow the splash');
  assert.equal(shouldReshowSplashOnResume({ persisted: false, hiddenMs: SPLASH_RESUME_MIN_HIDDEN_MS }), true, 'Return after a real hide is a new launch and must reshow the splash');
  assert.equal(shouldReshowSplashOnResume({ persisted: false, hiddenMs: SPLASH_RESUME_MIN_HIDDEN_MS - 1 }), false, 'A transient interruption must not reshow the splash');
  assert.equal(shouldReshowSplashOnResume({ persisted: false, hiddenMs: null }), false, 'Initial visibility without a hide must not reshow the splash');
  assert.ok(appForSplash.includes("window.addEventListener('pageshow', onPageShow)"), 'App must reshow the splash on bfcache restore');
  assert.ok(appForSplash.includes("document.addEventListener('visibilitychange', onVisibilityChange)"), 'App must reshow the splash when reopened after a real hide');
  assert.ok(appForSplash.includes('key={splashLaunchKey}'), 'Each relaunch must remount the splash so pin/fade state cannot leak between launches');
  assert.equal(splash.includes('sessionStorage'), false, 'Splash must not be gated by a session flag');
  assert.equal(splash.includes('localStorage'), false, 'Splash must not be gated by a stored shown flag');
  // إصلاح تجمّد اللمس 2026-12-17: الشاشة مستثناة من مدير
  // النوافذ فلا inert ولا قفل تمرير ولا حارس تاريخ بسببها،
  // وعند الانتقال تُعطَّل عن اللمس فوراً ثم تُزال نهائياً
  assert.ok(splash.includes('data-launch-splash'), 'Splash must mark itself as the launch screen');
  const accessibilityForSplash = readText('src/utils/accessibility.ts');
  assert.ok(accessibilityForSplash.includes(':not([data-launch-splash])'), 'Layer manager must exclude the launch splash from inert/scroll-lock/history-guard isolation');
  assert.ok(splash.includes("isFading ? 'opacity-0 pointer-events-none'"), 'Fading/dismissing splash must never capture touch');
  console.log('  ✓ Splash dedication screen verified.');

  // موانع الدمج (2026-12-16): مخرج Escape/رجوع لكل نافذة مصنفة،
  // تركيز ورقة الآية، تباين ذهبي وزر تلاوة، تنبيه القرطبي المعلّق.
  const settingsModalBlocker = readText('src/components/IslamicSettingsModal.tsx');
  assert.ok(settingsModalBlocker.includes('data-dialog-close'), 'Settings must expose a dialog close for Escape/back');
  const memorizationModal = readText('src/components/MemorizationModal.tsx');
  assert.ok(memorizationModal.includes('data-dialog-close'), 'Memorization must expose a dialog close for Escape/back');
  const accessibilityLayer = readText('src/utils/accessibility.ts');
  assert.ok(accessibilityLayer.includes('syncAyahSheetFocus'), 'Ayah sheet focus must move in and return to the ayah');
  const highlightLayers = readText('src/views/mushafTextHighlightLayers.tsx');
  assert.ok(highlightLayers.includes('data-ayah-focus-target'), 'Selected ayah segment must be the focus return target');
  const indexCssBlocker = readText('src/index.css');
  assert.ok(indexCssBlocker.includes('--theme-primary: #75571F;'), 'Gold daytime primary must pass 4.5:1 on the gold background');
  const ayahSheet = readText('src/views/mushafAyahSheet.tsx');
  assert.ok(ayahSheet.includes('الاستماع للآيات') && ayahSheet.includes('text-[var(--theme-text)]'), 'Listen row dark text on light menu must pass 4.5:1');
  const readme = readText('README.md');
  assert.ok(readme.includes('تفسير القرطبي معلّق حقوقياً'), 'README must announce the Qurtubi rights hold where it is mentioned');
  console.log('  ✓ Merge-blocker fixes verified.');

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

  // الشعار: دائرته في رسمه وما حولها شفاف، والأصل محفوظ ببصمته،
  // ولا إطار دائري مكرر حوله في مواضع عرضه
  const logoPng = fs.readFileSync(path.join(ROOT, 'public/brand/logo.png'));
  assert.equal(logoPng.readUInt32BE(16), 1191, 'Logo PNG width must be 1191');
  assert.equal(logoPng.readUInt32BE(20), 1191, 'Logo PNG height must be 1191');
  assert.equal(logoPng[25], 6, 'Logo PNG must be RGBA so the area around its circle is transparent');
  assert.equal(
    sha256File('docs/brand/logo-original-2026-12-15.png'),
    'a14db7095be3e92e11e205c1dd045fc2f7330d2685b6c31f8effa150e987ca2e',
    'Original logo backup must keep its documented SHA-256'
  );
  const adhanOverlay = readText('src/components/FullScreenAdhanOverlay.tsx');
  const audioSharePage = readText('src/components/AudioSharePage.tsx');
  for (const [name, text] of [['App', appForStudio], ['AdhanOverlay', adhanOverlay], ['AudioSharePage', audioSharePage]] as const) {
    assert.ok(!text.includes('object-cover scale-[1.06]'), `${name} must not crop the logo inside a duplicate circular frame`);
    assert.ok(text.includes('object-contain'), `${name} must show the transparent logo as-is`);
  }
  assert.ok(!shareStudio.includes('ctx.arc(logoX'), 'Share card must not clip/stroke a duplicate circle around the logo');
  assert.ok(!audioSharePage.includes('ctx.arc(600, 130'), 'Audio preview must not clip a duplicate circle around the logo');
  assert.ok(readText('public/manifest.webmanifest').includes('"sizes": "1191x1191"'), 'PWA manifest must declare the real logo size');
  // نسخة العرض الصغيرة: 256 بكسل، خفيفة، شفافة حول الدائرة،
  // والأصل الكبير باقٍ للأيقونة والهوية وبطاقات المشاركة
  const logo256 = fs.readFileSync(path.join(ROOT, 'public/brand/logo-256.png'));
  assert.equal(logo256.readUInt32BE(16), 256, 'Display logo width must be 256');
  assert.equal(logo256.readUInt32BE(20), 256, 'Display logo height must be 256');
  assert.ok(logo256.length < 60_000, 'Display logo must stay light for weak connections');
  assert.ok(logo256.includes(Buffer.from('tRNS')), 'Display logo must keep transparency around its circle');
  assert.ok(appForStudio.includes("APP_LOGO_SRC = '/brand/logo-256.png'"), 'Header and notifications must use the small display logo');
  console.log('  ✓ Transparent logo verified.');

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
  const mushafIndexes = readText('src/views/mushafIndexes.tsx');
  const mushafAyahSheet = readText('src/views/mushafAyahSheet.tsx');
  const mushafShareDialog = readText('src/views/mushafShareDialog.tsx');
  const mushafBookmarksSheet = readText('src/views/mushafBookmarksSheet.tsx');
  const mushafNotesFavorites = readText('src/views/mushafNotesFavorites.tsx');
  const mushafLibraryModal = readText('src/views/mushafLibraryModal.tsx');
  const mushafPageFrameText = readText('src/views/mushafPageFrame.tsx');
  const mushafPlayerBarText = readText('src/views/mushafPlayerBar.tsx');
  const mushafSideProgressText = readText('src/views/mushafSideProgress.tsx');
  const mushafPageSurfaceText = readText('src/views/mushafPageSurface.tsx');
  const mushafNavigationHookText = readText('src/views/useMushafNavigationGestures.ts');
  const mushafLibraryHookTextEarly = readText('src/views/useMushafLibrary.ts');
  assert.ok(mushafView.includes('pageAyahsPageNum'), 'MushafView must track displayed page ayahs separately');
  // الخطوة 23: فريد شريط الصوت القديم منقول إلى المحرك الموحد وواجهة المشغل، والثلاثة محذوفة
  const audioEngine = readText('src/utils/unifiedAudioEngine.ts');
  for (const token of ['startSleepTimerMinutes', 'startSleepTimerEndOfSurah', 'setPlaybackRate', 'saveAudioResumeState', 'getSavedTrackPosition', 'setRepeatTrack']) {
    assert.ok(audioEngine.includes(token), `Unified audio engine must provide ${token}`);
  }
  assert.ok(mushafPageFrameText.includes('AudioResumeBanner'), 'Mushaf page frame must wire the unified resume banner');
  assert.ok(mushafPlayerBarText.includes('التمرير الزمني للتلاوة'), 'Mushaf player must expose a seek slider');
  assert.ok(mushafPlayerBarText.includes('مؤقت النوم'), 'Mushaf player must expose the sleep timer');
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
  // الخطوة 23: مظهر صفحة المصحف موصول واستهلاك إعدادات العرض القائمة
  assert.ok(islamicSettings.includes('مظهر صفحة المصحف'), 'Settings must expose mushaf page appearance section');
  assert.ok(islamicSettings.includes('mushaf-appearance-preview'), 'Appearance section must carry a live preview');
  assert.ok(islamicSettings.includes('MUSHAF_PAPER_PRESETS'), 'Appearance must offer paper presets');
  assert.ok(islamicSettings.includes('MUSHAF_INK_PRESETS'), 'Appearance must offer ink presets');
  assert.ok(islamicSettings.includes('mushaf-display-scale'), 'Appearance must offer display scale');
  const mushafSettings = readText('src/utils/mushafSettings.ts');
  assert.equal(mushafSettings.includes('GovarJabbar'), false, 'Undocumented image mirror must not be wired');
  assert.equal(mushafSettings.includes('quran.ksu.edu.sa'), false, 'Undocumented image mirror must not be wired');
  assert.equal(mushafSettings.includes('MUSHAF_FRAME_STYLES'), false, 'Unrendered frame styles must not be offered');
  assert.ok(mushafView.includes('getMushafSettings'), 'MushafView must consume appearance settings');
  for (const token of ['MUSHAF_THEME_RECIPES', 'resolveMushafAppearance', 'isAllowedMushafColorPair', "appearanceMode: 'theme'", 'يطابق السمة', 'كريمي ثابت', 'setMushafThemeMatch', 'appearanceSource', 'previousAppearanceMode']) {
    assert.ok(mushafSettings.includes(token), `Mushaf theme-match recipe must exist: ${token}`);
  }
  assert.ok(mushafPageSurfaceText.includes('inkPreset.nightImageFilter'), 'Mushaf page image must use ink filter at night');
  assert.ok(mushafPageSurfaceText.includes('inkPreset.dayImageFilter'), 'Mushaf page image must use ink filter by day');
  // رأس السورة وعلامة نهاية الآية بلون السمة وخط خارجي أشد (2026-12-17)
  for (const token of ['MUSHAF_ORNAMENT_HUE_ROTATION', 'cream: 0', 'rose: 219', 'blue: 84', 'green: 30', 'purple: 139', 'gold: -85', 'shouldShowMushafOrnamentOutline']) {
    assert.ok(mushafSettings.includes(token), `Mushaf ornament theme recipe must exist: ${token}`);
  }
  const mushafOrnamentsText = readText('src/views/mushafOrnaments.tsx');
  for (const token of ['MushafOrnamentOutlineImage', 'feMorphology', 'feFlood', 'var(--theme-accent-strong)', 'data-mushaf-ornament-outline', 'data-ayah-medallion-outer-path']) {
    assert.ok(mushafOrnamentsText.includes(token), `Ornament outline path must exist: ${token}`);
  }
  assert.ok(mushafPageSurfaceText.includes('MushafOrnamentOutlineImage'), 'Page image must render the ornament outline');
  assert.ok(mushafPageFrameText.includes('shouldShowMushafOrnamentOutline(mushafAppearance)'), 'Frame must gate the ornament outline on theme match');
  assert.ok(mushafPageSurfaceText.includes('mushaf-page-box'), 'Page box must carry paper and scale');
  // إزالة الخط الجانبي والإطار الخارجي بطلب المالك وملء العرض
  for (const token of ['appearanceVersion: 4', 'showFrame: false']) {
    assert.ok(mushafSettings.includes(token), `Mushaf frame must default off after migration: ${token}`);
  }
  assert.ok(readText('src/views/mushafLogic.ts').includes('sideProgressEnabled: false'), 'Side line must never render even for an old saved choice');
  assert.ok(!islamicSettings.includes('مؤشر الإنجاز في الهامش الجانبي'), 'Settings must not offer the removed side line');
  assert.ok(!islamicSettings.includes('لون الإطار وإظهاره'), 'Settings must not offer the removed outer frame');
  assert.ok(!readText('src/components/AudioResumeBanner.tsx').includes('fixed top-'), 'Resume banner must be in flow, never floating over ayahs');
  assert.ok(!mushafPageSurfaceText.includes('max-w-[568px]'), 'Page surface must not cap width at 568px');
  assert.ok(mushafPageSurfaceText.includes('px-0 py-0'), 'Page surface must fill screen width without side padding');
  for (const token of [
    'readMushafDisplayPrefs',
    'vertical-scroll',
    'handleViewportWheel',
    'pendingTapRef',
    'showTajweedTextLayer',
    'pendingAutoPlayPageRef',
    'defaultTafsirOption',
    'rwr-side-progress-changed',
    'rwr-default-tafsir-changed',
  ]) {
    assert.ok(mushafView.includes(token) || mushafNavigationHookText.includes(token) || mushafPageFrameText.includes(token) || mushafSideProgressText.includes(token) || mushafLibraryHookTextEarly.includes(token) || islamicSettings.includes(token), `Mushaf display setting must be consumed: ${token}`);
  }
  // الخطوة 23: فريد تذييل المصحف القديم منقول إلى نافذة الانتقال،
  // والتذييل والترويسة محذوفان؛ الشريط مسودة تلتزم عند الإفلات فقط
  for (const token of [
    'mushaf-page-jump-controls',
    'mushaf-page-slider',
    'mushaf-jump-minus-10',
    'mushaf-jump-previous',
    'mushaf-jump-next',
    'mushaf-jump-plus-10',
    'commitJumpDraftPage',
    'onPointerUp={commitJumpDraftPage}',
    'onTouchEnd={commitJumpDraftPage}',
    'disabled={currentPage <= 1}',
    'disabled={currentPage >= 604}',
    'navigateFromJumpModal(currentPage - 10)',
    'navigateFromJumpModal(currentPage + 10)',
    'ينتقل عند إفلات الشريط',
  ]) {
    assert.ok(mushafView.includes(token) || mushafIndexes.includes(token), `Jump modal must carry transferred footer control: ${token}`);
  }
  assert.ok(
    mushafIndexes.includes('backgroundColor: pagePaperColor') &&
      mushafIndexes.includes('accentColor: frameColorValue'),
    'Jump modal controls must follow page appearance colors day and night'
  );
  for (const gone of ['src/components/MushafFooter.tsx', 'src/components/MushafHeader.tsx']) {
    assert.equal(fs.existsSync(path.join(process.cwd(), gone)), false, `${gone} must be deleted after transfer`);
  }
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
  const viteConfigStep4 = readText('vite.config.ts');
  assert.ok(viteConfigStep4.includes('listen/index.html'), 'Build must include the listen entry');
  assert.ok(appTsx.includes('isAudioSharePathname'), 'App must route /listen to the audio share card');
  assert.ok(appTsx.includes('<AudioSharePage'), 'App must render the audio share page');
  assert.ok(mushafShareDialog.includes('بطاقة مقطع صوتي فورية'), 'Mushaf share dialog must expose the audio segment card');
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

  // 8. Verify approved azkar/duas additions (67) with visible documentation
  console.log('Test 8: Verifying approved 41 azkar and 26 duas additions...');
  assert.equal(AZKAR_DATA.length, 94, 'Azkar must total 94 after approved additions');
  const azkarByCategory = AZKAR_DATA.reduce<Record<string, number>>((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + 1;
    return acc;
  }, {});
  assert.deepEqual(azkarByCategory, {
    morning: 13,
    evening: 12,
    sleep: 9,
    after_prayer: 8,
    wake: 3,
    general: 8,
    home: 4,
    mosque_adhan: 5,
    purity_clothing: 5,
    food_social: 6,
    nature: 7,
    illness_death: 6,
    farewell_travel: 2,
    family_occasions: 6,
  }, 'Azkar category counts must include all eight approved addition chapters');
  assert.equal(new Set(AZKAR_DATA.map((item) => item.id)).size, 94, 'Azkar ids must remain unique');
  const addedAzkar = AZKAR_DATA.filter((item) => item.title);
  assert.equal(addedAzkar.length, 41, 'Exactly 41 titled azkar additions must be present');
  assert.ok(addedAzkar.every((item) => item.source && item.takhrij), 'Every added dhikr must carry source and takhrij/grade');
  for (const [id, token] of [
    ['home4', 'ضعيف عند كثيرين'],
    ['purity3', 'مختلف فيها'],
    ['purity5', 'لا لفظ مرفوع'],
    ['nature5', 'أثر موقوف'],
    ['nature6', 'ضعيف عند جمهور النقاد'],
    ['nature7', 'مختلف فيه'],
    ['family3', 'ليس حديثاً مرفوعاً'],
    ['family6', 'مختلف فيه'],
  ] as const) {
    assert.ok(AZKAR_DATA.find((item) => item.id === id)?.note?.includes(token), `${id} must visibly carry its approved warning`);
  }

  const duasData = JSON.parse(readText('data/duas.json'));
  assert.equal(duasData.categories.length, 15, 'Duas must expose 15 chapters after approved additions');
  assert.equal(duasData.duas.length, 123, 'Duas must total 123 after approved additions');
  const duasByCategory = duasData.duas.reduce((acc: Record<string, number>, item: any) => {
    acc[item.category] = (acc[item.category] || 0) + 1;
    return acc;
  }, {});
  assert.equal(duasByCategory.comprehensive, 6, 'Comprehensive duas chapter must contain 6');
  assert.equal(duasByCategory.refuge, 6, 'Refuge duas chapter must contain 6');
  assert.equal(duasByCategory.quranic, 26, 'Quranic duas chapter must contain 15 original and 11 additions');
  assert.equal(duasByCategory.forgiveness_afterlife, 3, 'Forgiveness/afterlife chapter must contain 3');
  assert.equal(duasByCategory.various || 0, 0, 'Original empty various chapter must remain');
  const addedDuas = duasData.duas.filter((item: any) => item.title && item.takhrij && item.grade);
  assert.equal(addedDuas.length, 26, 'Exactly 26 duas additions must carry takhrij and grade');
  assert.ok(addedDuas.every((item: any) => item.title && item.source), 'Every added dua must carry title and source');
  assert.ok(addedDuas.some((item: any) => item.note?.includes('جزء من حديث مسلم')), 'Partial Muslim hadith dua must carry its approved note');
  assert.ok(addedDuas.some((item: any) => item.grade === 'حسن غريب'), 'Dawud dua grade must remain visible');

  const quranData = JSON.parse(readText('public/data/quran.json'));
  const quranicRefs: [number, number, number][] = [
    [20, 25, 28], [17, 80, 80], [26, 83, 83], [2, 250, 250], [60, 5, 5],
    [14, 35, 35], [2, 127, 127], [60, 4, 4], [23, 118, 118], [12, 101, 101], [66, 8, 8],
  ];
  for (const [surahNumber, start, end] of quranicRefs) {
    const surah = quranData.find((item: any) => item.number === surahNumber);
    const expected = `﴿${surah.ayahs.filter((ayah: any) => ayah.number >= start && ayah.number <= end).map((ayah: any) => ayah.text).join(' ۝ ')}﴾.`;
    assert.ok(
      addedDuas.some((item: any) => item.category === 'quranic' && item.text === expected && item.takhrij.includes('quran.json')),
      `Quranic dua ${surahNumber}:${start}-${end} must match certified quran.json verbatim`
    );
  }

  const azkarView = readText('src/components/AzkarView.tsx');
  const library = readText('src/components/IslamicLibraryCenter.tsx');
  const duasView = readText('src/components/DuasNamesView.tsx');
  const downloadManager = readText('src/utils/downloadManager.ts');
  for (const category of ['home', 'mosque_adhan', 'purity_clothing', 'food_social', 'nature', 'illness_death', 'farewell_travel', 'family_occasions']) {
    assert.ok(azkarView.includes(`id: '${category}'`), `AzkarView must expose ${category}`);
    assert.ok(library.includes(`id: '${category}'`), `Library azkar tab must expose ${category}`);
  }
  assert.ok(library.includes('zikr.note') && library.includes('zikr.takhrij'), 'Library azkar must show takhrij and warnings');
  assert.ok(duasView.includes('dua.takhrij') && duasView.includes('dua.grade') && duasView.includes('dua.note'), 'Duas view must show takhrij, grade, and warnings');
  assert.ok(downloadManager.includes('AZKAR_DATA.length === 94'), 'Bundled download verification must expect 94 azkar');
  assert.ok(downloadManager.includes('duas.length === 123'), 'Bundled download verification must expect 123 duas');
  assert.ok(downloadManager.includes('65715 + 88035 + 55897'), 'Bundled download size must match current data files');
  console.log('  ✓ Approved azkar/duas additions verified.');

  // PWA install invitation (step 23): early singleton capture, cleared
  // event after any outcome, cooldown, iOS guidance, hidden standalone.
  const mainTsx = readText('src/main.tsx');
  const pwaInstall = readText('src/utils/pwaInstall.ts');
  const installButton = readText('src/components/InstallAppButton.tsx');
  const dashboardInstall = readText('src/components/Dashboard.tsx');
  const adhanView = readText('src/components/AdhanView.tsx');
  assert.ok(mainTsx.includes('initPWAInstallCapture()'), 'Install capture must start early in main.tsx');
  assert.ok(pwaInstall.includes('captureInstalled'), 'Install capture must be a singleton');
  assert.ok(pwaInstall.includes('INSTALL_COOLDOWN_MS'), 'Dismissal cooldown must exist');
  assert.ok(pwaInstall.includes("ua.includes('macintosh') && maxTouchPoints > 1"), 'Modern iPadOS must be detected');
  assert.ok(installButton.includes('إضافة إلى الشاشة الرئيسية'), 'iOS must get manual guidance, not a dead button');
  assert.ok(installButton.includes('تثبيت التطبيق'), 'Install button label must be present');
  assert.ok(dashboardInstall.includes('<InstallAppButton variant="card" />'), 'Dashboard must carry the install card');
  assert.ok(adhanView.includes('<InstallAppButton />'), 'Adhan hint must carry the install button');
  for (const html of ['index.html', 'listen/index.html', 'dedication/index.html']) {
    assert.ok(readText(html).includes('/apple-touch-icon.png'), `${html} apple-touch-icon must be the 180 file`);
  }
  // وعد التثبيت صادق: قراءة دون إنترنت بعد أول فتح، والأذان
  // بحسب إعدادات الجهاز لا وعداً مطلقاً والهاتف مقفل
  assert.ok(installButton.includes('لقراءة القرآن دون إنترنت بعد أول فتح'), 'Install promise must scope offline reading to after first open');
  assert.ok(installButton.includes('بحسب إعدادات جهازك'), 'Install promise must not guarantee locked-phone adhan');
  assert.ok(!installButton.includes('ويصلك الأذان والهاتف مقفل'), 'Old absolute install promise must be gone');
  console.log('  \u2713 PWA install invitation verified.');

  // الخطوة 4 من إصلاح موانع الدمج: قشرة مخزنة من قائمة البناء،
  // مهلة شبكة، إشعار تحديث، ونطاق دون إنترنت معلن بدقة
  const swText = readText('public/sw.js');
  const viteCfgStep4 = readText('vite.config.ts');
  const settingsModal = readText('src/components/IslamicSettingsModal.tsx');
  const updateBanner = readText('src/components/SwUpdateBanner.tsx');
  assert.ok(viteCfgStep4.includes('precache-manifest.json'), 'Build must generate the precache manifest');
  assert.ok(viteCfgStep4.includes("'/brand/logo-256.png'"), 'Shell precache must include the small display logo');
  assert.ok(viteCfgStep4.includes("'/assets/emblems/ruh-emblems-sprite.svg'"), 'Shell precache must include the emblem sprite');
  assert.ok(swText.includes('loadPrecacheAssets'), 'SW must precache from the build manifest');
  assert.ok(swText.includes('precacheGoogleFonts'), 'SW must precache Google fonts best-effort');
  assert.ok(swText.includes('NETWORK_FIRST_TIMEOUT_MS'), 'Network-first must have a timeout');
  assert.ok(swText.includes('SET_CONNECTIVITY_MODE'), 'SW must enforce the chosen connectivity mode');
  assert.ok(swText.includes('SKIP_WAITING'), 'SW must activate an update only on user decision');
  assert.ok(mainTsx.includes('SW_UPDATE_READY_EVENT'), 'main must announce a waiting update');
  assert.ok(mainTsx.includes('SET_CONNECTIVITY_MODE'), 'main must forward connectivity mode to the SW');
  assert.ok(updateBanner.includes('يتوفر إصدار جديد'), 'Update banner must announce the new version');
  assert.ok(appForStudio.includes('<SwUpdateBanner />'), 'App must mount the update banner');
  assert.ok(downloadManager.includes('OFFLINE_SCOPE_ROWS'), 'Offline scope matrix must be declared');
  assert.ok(downloadManager.includes('للحزم المنزّلة على جهازك فقط'), 'Hadith/tafsir offline scope must be downloaded packs only');
  assert.ok(downloadManager.includes('يحتاج اتصالاً ويعلن ذلك'), 'External content must declare its connection need');
  assert.ok(settingsModal.includes('OFFLINE_SCOPE_ROWS'), 'Settings must show the exact offline scope');
  assert.ok(settingsModal.includes('ما يعمل دون إنترنت بدقة'), 'Settings must title the exact offline scope');
  assert.ok(!settingsModal.includes('دون استهلاك أي باقة بيانات نهائياً'), 'Old absolute offline promise must be gone');
  console.log('  \u2713 Step 4 offline shell and scope verified.');

  // الخطوة 23: فريد نافذة الفهرس القديمة منقول إلى الفهارس
  // الموصولة، والنافذة وبيانات أجزائها الخاطئة محذوفتان
  for (const token of [
    'normalizeSurahSearchText(s.name)',
    'toWesternDigits(surahSearchText.trim())',
    'surahIndexDirectPage',
    'filteredSurahsForIndex',
    'surah-index-direct-page',
    "e.key === 'Enter' && surahIndexDirectPage",
    'JUZ_OPENING_WORDS',
    'goToPage(startPage, hizbFirst?.ayah, hizbFirst?.surah)',
  ]) {
    assert.ok(mushafView.includes(token) || mushafIndexes.includes(token), `Connected indexes must carry transferred IndexModal feature: ${token}`);
  }
  for (const gone of ['src/components/IndexModal.tsx', 'src/data/juzs-meta.ts']) {
    assert.equal(fs.existsSync(path.join(process.cwd(), gone)), false, `${gone} must be deleted after transfer`);
  }
  assert.ok(fs.existsSync(path.join(process.cwd(), 'src/data/surahs-list.ts')), 'surahs-list must remain for its connected consumers');
  assert.ok(fs.existsSync(path.join(process.cwd(), 'src/data/pages-meta.ts')), 'pages-meta must remain for its connected consumers');
  // بدايات الأجزاء الأربعة المصححة قيماً فعلية في القائمة
  // المشتقة من أرباع الأحزاب، لا نصوصاً في MushafView
  for (const [juz, expected] of [
    [4, { hizb: 7, page: 62, surah: 3, ayah: 93, juz: 4 }],
    [7, { hizb: 13, page: 121, surah: 5, ayah: 82, juz: 7 }],
    [11, { hizb: 21, page: 201, surah: 9, ayah: 93, juz: 11 }],
    [26, { hizb: 51, page: 502, surah: 46, ayah: 1, juz: 26 }],
  ] as const) {
    assert.deepEqual(
      MUSHAF_60_HIZBS[(juz - 1) * 2],
      expected,
      `Juz ${juz} start must remain corrected in derived hizb starts`
    );
  }
  console.log('  \u2713 Index modal transfer verified.');

  // الخطوة 24 المرحلة الأولى: بيانات المصحف وثوابته ومساعداته
  // النقية في mushafData، ودالة الأرقام موحدة في arabicNumbers
  const mushafData = readText('src/views/mushafData.ts');
  for (const token of ['PREBUNDLED_MUSHAF_PAGES', 'ARABIC_JUZ_NAMES', 'JUZ_OPENING_WORDS', 'normalizeSurahSearchText', 'ALL_604_PAGES']) {
    assert.ok(mushafData.includes(token), `mushafData must carry ${token}`);
  }
  assert.ok(mushafView.includes("from './mushafData'"), 'MushafView must import its data module');
  assert.ok(!mushafView.includes('const PREBUNDLED_MUSHAF_PAGES'), 'Prebundled pages must leave MushafView');
  for (const f of ['src/components/AudioRecitersBottomSheet.tsx', 'src/components/AyahImageCardModal.tsx']) {
    const text = readText(f);
    assert.ok(text.includes("from '../utils/arabicNumbers'"), `${f} must use unified arabicNumbers`);
    assert.ok(!text.includes("from '../views/MushafView'"), `${f} must not import digits from MushafView`);
  }
  console.log('  \u2713 Step 24 phase 1 mushaf data split verified.');

  // الخطوة 24 المرحلة الثانية: منطق المصحف النقي في
  // mushafLogic، وذاكرة التخزين مفردة فيه وحده
  const mushafLogic = readText('src/views/mushafLogic.ts');
  for (const token of ['mushafPageMemoryCache', 'computePageLineSegments', 'findAyahInSegments', 'fetchAndCacheMushafPage', 'preloadMushafPageImage', 'readMushafDisplayPrefs', 'nur_mushaf_page_v5_']) {
    assert.ok(mushafLogic.includes(token), `mushafLogic must carry ${token}`);
  }
  assert.ok(mushafView.includes("from './mushafLogic'"), 'MushafView must import its logic module');
  assert.ok(!mushafView.includes('const mushafPageMemoryCache'), 'Page cache must leave MushafView, single copy in mushafLogic');
  assert.ok(!mushafView.includes('function computePageLineSegments'), 'Line segment logic must leave MushafView');
  // صفحات 1 و42 و604: مقاطع الأسطر وإصابة النقر
  const quranForLogic = JSON.parse(readText('public/data/quran.json'));
  const logicPageAyahs = (page: number) => {
    const cached = getCachedMushafPageSync(page);
    if (cached && cached.length > 0) return cached;
    const out: any[] = [];
    for (const s of quranForLogic) {
      s.ayahs.forEach((a: any, i: number) => {
        if (a.page === page) out.push({ number: a.number, numberInSurah: i + 1, text: a.text, juz: a.juz, hizbQuarter: 1, surah: { number: s.number, name: s.name, englishName: s.englishName } });
      });
    }
    return out;
  };
  for (const [page, firstKey, lastKey] of [[1, '1:1', '1:7'], [42, '2:253', '2:256'], [604, '112:1', '114:6']] as const) {
    const ayahs = logicPageAyahs(page);
    assert.equal(`${ayahs[0].surah.number}:${ayahs[0].numberInSurah}`, firstKey, `Page ${page} first ayah`);
    assert.equal(`${ayahs[ayahs.length - 1].surah.number}:${ayahs[ayahs.length - 1].numberInSurah}`, lastKey, `Page ${page} last ayah`);
    const segs = computePageLineSegments(page, ayahs);
    assert.ok(segs.length > 0, `Page ${page} must compute line segments`);
    const hit = findAyahInSegments(segs, ayahs, 100 - (segs[0].rightPct + segs[0].widthPct / 2), segs[0].topPct + segs[0].heightPct / 2);
    assert.equal(hit ? `${hit.surah.number}:${hit.numberInSurah}` : null, firstKey, `Page ${page} tap must hit first ayah`);
    assert.deepEqual(getOptimalMushafImageUrl(page), { primary: `/mushaf-pages/page${String(page).padStart(3, '0')}.webp`, fallback: `/mushaf-pages/page${String(page).padStart(3, '0')}.webp` }, `Page ${page} local King Fahd Complex image restored`);
  }
  // دون اتصال: جلب صفحة غير مخزنة يعود فارغاً فتظهر
  // رسالة فشل التحميل المعتمدة في المصحف
  const savedFetch = (globalThis as any).fetch;
  const savedLocalStorage = (globalThis as any).localStorage;
  const logicStore = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => logicStore.get(k) ?? null,
    setItem: (k: string, v: string) => { logicStore.set(k, v); },
    removeItem: (k: string) => { logicStore.delete(k); },
    key: (i: number) => [...logicStore.keys()][i] ?? null,
    get length() { return logicStore.size; },
  };
  (globalThis as any).fetch = async () => { throw new Error('offline'); };
  const offlinePage = await fetchAndCacheMushafPage(42);
  assert.equal(offlinePage.length, 0, 'Offline uncached page fetch must return empty, never placeholder text');
  assert.equal(readMushafDisplayPrefs().defaultTafsirId, 'saddi', 'Display prefs default tafsir mapping preserved');
  (globalThis as any).fetch = savedFetch;
  (globalThis as any).localStorage = savedLocalStorage;
  const mushafLoadErrorLayersText = readText('src/views/mushafTarteelLoadErrorLayers.tsx');
  assert.ok(mushafLoadErrorLayersText.includes('تعذّر تحميل بيانات المصحف حالياً'), 'Approved mushaf load failure wording must remain');
  assert.ok(mushafLoadErrorLayersText.includes('اذكر الله وصلِّ على النبي ﷺ، ثم أعد المحاولة.'), 'Approved dhikr retry wording must remain');
  console.log('  \u2713 Step 24 phase 2 mushaf logic split verified.');

  // الخطوة 24 المرحلة الثالثة: المكوّنات الصغيرة العرضية في
  // mushafOrnaments، نقل حرفي دون تغيير شكل أو سلوك
  const mushafOrnaments = readText('src/views/mushafOrnaments.tsx');
  for (const token of ['OrnateSurahInfoCircle', 'MushafPageNumberBadge', 'UthmaniAyahMedallion', 'renderTextWithOrnateMedallions']) {
    assert.ok(mushafOrnaments.includes(token), `mushafOrnaments must carry ${token}`);
  }
  assert.ok(readText('src/views/mushafTextHighlightLayers.tsx').includes("from './mushafOrnaments'"), 'Mushaf text layer must import its ornaments module');
  assert.ok(!mushafView.includes('export const OrnateSurahInfoCircle'), 'Ornate circles must leave MushafView');
  assert.ok(!mushafView.includes('export const MushafPageNumberBadge'), 'Page badge must leave MushafView');
  assert.ok(!mushafView.includes('export const UthmaniAyahMedallion'), 'Ayah medallion must leave MushafView');
  // فتح دائرتي (ف) و(س): النقر يوقف الانتشار ويستدعي
  // الفتح بترتيبه، والعنوان والوسم كما هما
  const openedCircles: string[] = [];
  for (const side of ['right', 'left'] as const) {
    const circle: any = OrnateSurahInfoCircle({ side, isDark: false, onClick: () => openedCircles.push(side) });
    let stopped = false;
    circle.props.onClick({ stopPropagation: () => { stopped = true; } });
    assert.equal(stopped, true, `Circle ${side} click must stop propagation`);
    assert.equal(circle.props['data-surah-ornate-circle'], side, `Circle ${side} marker preserved`);
  }
  assert.deepEqual(openedCircles, ['right', 'left'], 'Circles open virtue then reason in order');
  // شارة رقم الصفحة: الرقم الغربي والنقر كما هما
  let badgeClicked = false;
  const badge: any = MushafPageNumberBadge({ page: 42, isDark: false, onClick: () => { badgeClicked = true; } });
  badge.props.onClick({});
  assert.equal(badgeClicked, true, 'Page badge click must fire');
  assert.equal(badge.props['aria-label'], 'الصفحة 42، الانتقال إلى صفحة', 'Page badge western number preserved');
  assert.equal(badge.props.title, 'اضغط للانتقال إلى صفحة', 'Page badge title preserved');
  const medallion: any = UthmaniAyahMedallion({ ayahNumber: 255 });
  assert.equal(medallion.props['aria-label'], 'آية ٢٥٥', 'Ayah medallion Arabic-Indic number preserved');
  // تلاوة قارئ ملف السورة تبدأ من الآية المضغوطة بتوقيتات
  // MP3Quran الموثقة، وغيابها يعلن ولا يدعى بدء من الآية
  assert.equal(
    mp3QuranRecitationCode('https://cdn.mp3quran.net/audio/ahmad-hawashi/r1/'),
    'ahmad-hawashi/r1',
    'Hawashi recitation code derives from catalog server'
  );
  const fakeTimingsFetch = async () => ({
    ok: true,
    json: async () => ({ data: { surah: 4, ayahs: [[0, 9, 2265], [1, 2265, 42920], [168, 3867600, 3878990], [168, 3878994, 3882214], [176, 4039030, 4080150]], estimated: [] } }),
  });
  const hawashiTimings = await fetchSurahAyahTimings(
    'https://cdn.mp3quran.net/audio/ahmad-hawashi/r1/', 4, fakeTimingsFetch as any
  );
  assert.equal(timingForAyah(hawashiTimings, 168)?.startSeconds, 3867.6, 'Nisa 168 timing start parsed (live MP3Quran value)');
  assert.equal(timingForAyah(hawashiTimings, 1)?.startSeconds, 2.265, 'First ayah starts after basmalah');
  assert.equal(timingForAyah(hawashiTimings, 176)?.startSeconds, 4039.03, 'Last ayah timing start parsed');
  assert.equal(ayahAtTime(hawashiTimings, 3868), 168, 'Current ayah follows audio position');
  assert.equal(ayahAtTime(hawashiTimings, 5), 1, 'First ayah timing after basmalah');
  const noTimings = await fetchSurahAyahTimings(
    'https://cdn.mp3quran.net/audio/ahmad-hawashi/r1/', 5,
    (async () => ({ ok: false, json: async () => ({}) })) as any
  );
  assert.equal(noTimings, null, 'Missing timings return null explicitly');
  const mushafAudioText = readText('src/views/useMushafAudio.ts');
  assert.ok(mushafAudioText.includes('fetchSurahAyahTimings'), 'Ayah play fetches documented timings');
  assert.ok(mushafAudioText.includes('startAtSeconds,'), 'Ayah play seeks to pressed ayah');
  assert.ok(mushafAudioText.includes('فستبدأ التلاوة من أول السورة لا من الآية'), 'Missing timings announced honestly');
  assert.ok(readText('src/utils/unifiedAudioEngine.ts').includes('player.currentTime = seekOffsetSeconds'), 'Engine applies seek before playback');
  // لا عنوان ورقة ظاهر في انسدال الآية ولا في «المزيد» الموسع
  // بنفس الشكل (2026-12-17)؛ المرجع لقارئ الشاشة فقط، وأشرطة
  // الفواصل في صف الترويسة لا معلقة فوق سطر الآيات الأول
  assert.ok(readText('src/views/mushafAyahSheet.tsx').includes('<h3 className="sr-only">{ayahRef}</h3>'), 'Ayah popover ref is screen-reader only, no sheet title');
  const ribbonHeaderText = readText('src/views/mushafPageHeader.tsx');
  assert.ok(ribbonHeaderText.includes('أشرطة الفواصل الملونة داخل صف الترويسة'), 'Bookmark ribbons live in header row');
  assert.ok(!ribbonHeaderText.includes('absolute top-[calc(2.25rem'), 'Bookmark ribbons no longer hang over ayah text');
  assert.ok(Array.isArray(renderTextWithOrnateMedallions('۞ ذَٰلِكَ ٢')), 'Medallion text rendering preserved');
  console.log('  \u2713 Step 24 phase 3 mushaf ornaments split verified.');
  // الخطوة 24 المرحلة الرابعة: الفهارس المضمّنة ونافذة
  // الانتقال في mushafIndexes، نقل حرفي والحالة في الأب
  for (const token of ['SurahIndexModal', 'JuzHizbIndexModal', 'JumpToPageModal', 'surah-index-direct-page', 'mushaf-page-slider', 'onPointerUp={commitJumpDraftPage}', 'ينتقل عند إفلات الشريط']) {
    assert.ok(mushafIndexes.includes(token), `mushafIndexes must carry ${token}`);
  }
  assert.ok(mushafView.includes("from './mushafIndexes'"), 'MushafView must import its indexes module');
  assert.ok(!mushafView.includes('فهرس سور القرآن الكريم (١١٤)'), 'Surah index must leave MushafView');
  assert.ok(!mushafView.includes('فهرس الأجزاء (٣٠) والأحزاب (٦٠)'), 'Juz/hizb index must leave MushafView');
  assert.ok(!mushafView.includes('data-testid="mushaf-page-slider"'), 'Jump slider must leave MushafView');
  // بحث مطبّع: الهمزة والتاء المربوطة لا تمنعان المطابقة
  assert.equal(normalizeSurahSearchText('المائده'), normalizeSurahSearchText('المائدة'), 'Normalized surah search must unify ة/ه');
  assert.equal(normalizeSurahSearchText('الاسراء'), normalizeSurahSearchText('الإسراء'), 'Normalized surah search must unify hamza forms');
  const walkElements = (node: any, out: any[] = []): any[] => {
    if (!node || typeof node !== 'object') return out;
    if (Array.isArray(node)) { node.forEach((n) => walkElements(n, out)); return out; }
    if (node.props) { out.push(node); walkElements(node.props.children, out); }
    return out;
  };
  const byTestId = (tree: any, id: string) =>
    walkElements(tree).find((el) => el.props && el.props['data-testid'] === id);
  // بطاقة الانتقال المباشر برقم الصفحة وEnter: صفحة 511 الفتح 1
  const surahCalls: any[] = [];
  const surahTree: any = SurahIndexModal({
    isSurahModalOpen: true,
    setIsSurahModalOpen: (v: any) => surahCalls.push(['close', v]),
    isDark: false,
    surahSearchText: '٥١١',
    setSurahSearchText: (v: any) => surahCalls.push(['search', v]),
    surahIndexDirectPage: { page: 511, surahName: 'الفتح', juz: 26 },
    filteredSurahsForIndex: [],
    currentSurahNumber: 48,
    goToPage: (...args: any[]) => surahCalls.push(['go', ...args]),
  });
  const directBtn = byTestId(surahTree, 'surah-index-direct-page');
  assert.ok(directBtn, 'Direct page card must render for page number search');
  directBtn.props.onClick();
  assert.deepEqual(surahCalls, [['go', 511], ['search', ''], ['close', false]], 'Direct page card must go to page 511, clear search, close');
  const surahInput = walkElements(surahTree).find((el) => el.type === 'input');
  surahCalls.length = 0;
  surahInput.props.onKeyDown({ key: 'Enter' });
  assert.deepEqual(surahCalls, [['go', 511], ['search', ''], ['close', false]], 'Enter must open direct page 511');
  // بداية الحزب 52: الفتح 1 صفحة 511 لا الفتح 18 صفحة 513
  assert.deepEqual(MUSHAF_60_HIZBS[51], { hizb: 52, page: 511, surah: 48, ayah: 1, juz: 26 }, 'Hizb 52 start must remain Al-Fath 1 page 511');
  const juzCalls: any[] = [];
  const juzTree: any = JuzHizbIndexModal({
    isJuzModalOpen: true,
    setIsJuzModalOpen: (v: any) => juzCalls.push(['close', v]),
    isDark: false,
    juzModalTab: 'hizb',
    setJuzModalTab: () => {},
    currentJuz: 26,
    currentHizbMeta: MUSHAF_60_HIZBS[51],
    goToPage: (...args: any[]) => juzCalls.push(['go', ...args]),
    showToast: (msg: string) => juzCalls.push(['toast', msg]),
  });
  const hizbList = walkElements(juzTree).find((el) => el.props && el.props.items === MUSHAF_60_HIZBS);
  assert.ok(hizbList, 'Hizb tab must list derived 60 hizb starts');
  const hizb52Btn: any = hizbList.props.renderItem(MUSHAF_60_HIZBS[51]);
  hizb52Btn.props.onClick();
  assert.deepEqual(juzCalls[0], ['go', 511, 1, 48], 'Hizb 52 must navigate to Al-Fath 1 page 511');
  assert.equal(juzCalls[1][0], 'close', 'Hizb index must close after navigation');
  assert.ok(String(juzCalls[2][1]).includes('الحزب 52'), 'Hizb toast must name hizb 52');
  // شريط التمرير: مسودة أثناء السحب، والتزام عند الإفلات فقط
  const jumpCalls: any[] = [];
  const jumpDraftRef = { current: 42 };
  const jumpActiveRef = { current: false };
  const commitMock = () => jumpCalls.push(['commit']);
  const jumpTree: any = JumpToPageModal({
    isJumpModalOpen: true,
    setIsJumpModalOpen: (v: any) => jumpCalls.push(['close', v]),
    currentPage: 42,
    currentPageRef: { current: 42 },
    jumpInputValue: '42',
    setJumpInputValue: (v: any) => jumpCalls.push(['input', v]),
    jumpDraftPage: 42,
    setJumpDraftPage: (v: any) => jumpCalls.push(['draft', v]),
    jumpDraftPageRef: jumpDraftRef,
    jumpSliderActiveRef: jumpActiveRef,
    handleJumpSubmit: () => {},
    commitJumpDraftPage: commitMock,
    navigateFromJumpModal: (page: number) => jumpCalls.push(['navigate', page]),
    goToPage: (...args: any[]) => jumpCalls.push(['go', ...args]),
    pagePaperColor: '#fff',
    pageInkColor: '#000',
    frameColorValue: '#123456',
    frameBandValue: '#eee',
  });
  const slider = byTestId(jumpTree, 'mushaf-page-slider');
  assert.ok(slider, 'Page slider must render in jump modal');
  slider.props.onPointerDown();
  assert.equal(jumpActiveRef.current, true, 'Slider pointer down must mark dragging');
  slider.props.onChange({ target: { value: '300' } });
  assert.equal(jumpDraftRef.current, 300, 'Slider change must update draft only');
  assert.ok(!jumpCalls.some((c) => c[0] === 'go' || c[0] === 'commit' || c[0] === 'navigate'), 'Slider drag must not navigate before release');
  assert.equal(slider.props.onPointerUp, commitMock, 'Slider must commit on pointer release');
  assert.equal(slider.props.onTouchEnd, commitMock, 'Slider must commit on touch end');
  slider.props.onPointerUp();
  assert.ok(jumpCalls.some((c) => c[0] === 'commit'), 'Slider release must commit draft page');
  // إلغاء المؤشر يعيد المسودة للصفحة الحالية دون انتقال
  jumpCalls.length = 0;
  slider.props.onPointerCancel();
  assert.equal(jumpDraftRef.current, 42, 'Slider cancel must restore current page draft');
  assert.ok(!jumpCalls.some((c) => c[0] === 'go'), 'Slider cancel must not navigate');
  // أزرار ±10 والسابقة/التالية معطلة عند الحدين
  const jumpAt = (page: number) => JumpToPageModal({
    isJumpModalOpen: true, setIsJumpModalOpen: () => {}, currentPage: page,
    currentPageRef: { current: page }, jumpInputValue: String(page), setJumpInputValue: () => {},
    jumpDraftPage: page, setJumpDraftPage: () => {}, jumpDraftPageRef: { current: page },
    jumpSliderActiveRef: { current: false }, handleJumpSubmit: () => {}, commitJumpDraftPage: () => {},
    navigateFromJumpModal: () => {}, goToPage: () => {}, pagePaperColor: '#fff', pageInkColor: '#000',
    frameColorValue: '#123456', frameBandValue: '#eee',
  });
  assert.equal(byTestId(jumpAt(1), 'mushaf-jump-minus-10').props.disabled, true, 'Minus 10 disabled at page 1');
  assert.equal(byTestId(jumpAt(1), 'mushaf-jump-previous').props.disabled, true, 'Previous disabled at page 1');
  assert.equal(byTestId(jumpAt(1), 'mushaf-jump-next').props.disabled, false, 'Next enabled at page 1');
  assert.equal(byTestId(jumpAt(604), 'mushaf-jump-plus-10').props.disabled, true, 'Plus 10 disabled at page 604');
  assert.equal(byTestId(jumpAt(604), 'mushaf-jump-next').props.disabled, true, 'Next disabled at page 604');
  assert.equal(byTestId(jumpAt(604), 'mushaf-jump-previous').props.disabled, false, 'Previous enabled at page 604');
  console.log('  \u2713 Step 24 phase 4 mushaf indexes split verified.');

  // الخطوة 24 المرحلة الخامسة أولها: ورقة الآية في
  // mushafAyahSheet، نقل حرفي والحالة في الأب
  for (const token of ['AyahBottomSheet', 'AYAH POPOVER MENU', 'handleSheetDragStart', 'نسخ الآية بدون تشكيل', 'معجم كلمة من الآية', 'تمييز الآية بلون محفوظ']) {
    assert.ok(mushafAyahSheet.includes(token), `mushafAyahSheet must carry ${token}`);
  }
  assert.ok(mushafView.includes("from './mushafAyahSheet'"), 'MushafView must import its ayah sheet module');
  assert.ok(!mushafView.includes('AYAH DRAGGABLE BOTTOM SHEET'), 'Ayah sheet must leave MushafView');
  assert.ok(!mushafView.includes('CARD 5: نسخ الآية'), 'Ayah copy card must leave MushafView');
  // فتح الورقة وسحبها ونسخ الآية: نداءات الأب كما هي
  const sheetCalls: any[] = [];
  const sheetAyah: any = {
    number: 262, numberInSurah: 255, text: 'ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ',
    juz: 3, hizbQuarter: 17,
    surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
  };
  const sheetBookmark: any = { id: 'red', page: 42, ayahNumberInSurah: 255, surahNumber: 2, surahName: 'البقرة', dateStr: 'اليوم' };
  const sheetTree: any = AyahBottomSheet({
    isAyahSheetOpen: true,
    selectedAyah: sheetAyah,
    sheetDragOffsetY: 0,
    isDark: false,
    sheetExpanded: true,
    handleSheetDragStart: (y: number) => sheetCalls.push(['dragStart', y]),
    handleSheetDragMove: (y: number) => sheetCalls.push(['dragMove', y]),
    handleSheetDragEnd: () => sheetCalls.push(['dragEnd']),
    sheetDragStartYRef: { current: 500 },
    setSheetExpanded: (v: any) => sheetCalls.push(['expand', typeof v]),
    handleStepAyah: (d: string) => sheetCalls.push(['step', d]),
    handleToggleFavoriteAyah: (a: any) => sheetCalls.push(['fav', a.numberInSurah]),
    isSelectedAyahFavorited: false,
    handleOpenShareDialog: () => sheetCalls.push(['share']),
    handleSetColoredBookmark: (c: string) => sheetCalls.push(['bookmark', c]),
    bookmarks: { red: sheetBookmark, green: { ...sheetBookmark, id: 'green' }, blue: { ...sheetBookmark, id: 'blue' } },
    currentPage: 42,
    handleJumpToBookmark: (bm: any) => sheetCalls.push(['jump', bm.page]),
    setIsBookmarksSheetOpen: (v: any) => sheetCalls.push(['bookmarksOpen', v]),
    handlePlayAyahAudio: (a: any) => sheetCalls.push(['play', a.numberInSurah]),
    isPlayingAyahAudio: false,
    playingAyahNumber: null,
    selectedReciter: { name: 'قارئ' } as any,
    setIsAudioRecitersOpen: (v: any) => sheetCalls.push(['recitersOpen', v]),
    currentSurahAyahsOnPage: [sheetAyah],
    setPlayUntilEndAyahNum: (v: any) => sheetCalls.push(['playUntilNum', v]),
    setIsPlayUntilOpen: (v: any) => sheetCalls.push(['playUntilOpen', v]),
    openWordLexicon: async (w: string) => { sheetCalls.push(['lexicon', w]); },
    setActiveLibraryTab: (v: any) => sheetCalls.push(['libraryTab', v && v.id]),
    mushafPrefs: { defaultTafsirId: 'saddi' } as any,
    setIsLibraryOpen: (v: any) => sheetCalls.push(['libraryOpen', v]),
    setNoteDraftText: (v: any) => sheetCalls.push(['noteDraft', v]),
    selectedAyahSavedNote: undefined,
    setIsNotesOpen: (v: any) => sheetCalls.push(['notesOpen', v]),
    ayahNotes: {},
    handleCopyAyah: (a: any, withTashkeel: boolean) => sheetCalls.push(['copyAyah', a.numberInSurah, withTashkeel]),
    handleCopyFullPage: () => sheetCalls.push(['copyPage']),
    ayahHighlights: {},
    handleSetAyahHighlight: (c: any) => sheetCalls.push(['highlight', c]),
    setIsFavoritesModalOpen: (v: any) => sheetCalls.push(['favoritesListOpen', v]),
    currentSurahName: 'البقرة',
    sideProgressPercent: 6,
    setIsConfirmingProgressReset: (v: any) => sheetCalls.push(['confirmProgressReset', v]),
    setIsSideProgressDetailsOpen: (v: any) => sheetCalls.push(['progressDetailsOpen', v]),
  });
  const sheetEls = walkElements(sheetTree);
  const sheetText = JSON.stringify(sheetTree);
  assert.ok(sheetText.includes('البقرة'), 'Ayah sheet must open on selected ayah surah');
  assert.ok(sheetText.includes('٢٥٥'), 'Ayah sheet must show ayah number in Arabic digits');
  // «المزيد» يوسع الانسدال نفسه بلا رأس ورقة ولا مقبض سحب
  // (2026-12-17)؛ «أقل» يعيده إلى القائمة الصغيرة
  assert.ok(!sheetEls.some((el) => el.props && el.props.title === 'اسحب لأعلى أو لأسفل'),
    'Expanded more must not render the old sheet grab pill');
  const lessButton = sheetEls.find((el) => el.type === 'button' && JSON.stringify(el.props.children).includes('أقل'));
  assert.ok(lessButton, 'Less button must render inside expanded popover');
  lessButton.props.onClick();
  assert.ok(sheetCalls.some((c) => c[0] === 'expand'), 'Less must collapse back to the small popover');
  // قائمة المفضلة وتفاصيل التقدم منقولة إلى «المزيد» (2026-12-17)
  const moreFavoritesBtn = sheetEls.find((el) => el.props && el.props['data-testid'] === 'ayah-more-favorites-list-btn');
  const moreProgressBtn = sheetEls.find((el) => el.props && el.props['data-testid'] === 'ayah-more-progress-details-btn');
  assert.ok(moreFavoritesBtn && JSON.stringify(moreFavoritesBtn.props.children).includes('قائمة المفضلة'), 'More must carry favorites list entry');
  assert.ok(moreProgressBtn && JSON.stringify(moreProgressBtn.props.children).includes('تقدم سورة'), 'More must carry surah progress entry');
  sheetCalls.length = 0;
  moreFavoritesBtn.props.onClick();
  moreProgressBtn.props.onClick();
  assert.deepEqual(sheetCalls, [['favoritesListOpen', true], ['confirmProgressReset', false], ['progressDetailsOpen', true]], 'More favorites/progress must open their windows');
  const sheetButtonByText = (label: string) =>
    sheetEls.find((el) => el.type === 'button' && JSON.stringify(el.props.children).includes(label));
  sheetCalls.length = 0;
  sheetButtonByText('نسخ الآية بدون تشكيل').props.onClick();
  sheetButtonByText('نسخ نص الصفحة كاملة').props.onClick();
  assert.deepEqual(sheetCalls, [['copyAyah', 255, false], ['copyPage']], 'More copy variants must call parent copy handlers without duplicating primary copy');
  // عدّ التكرار الحرفي داخل «المزيد» صفر: المشاركة والاستماع
  // والتفسير ونسخ التشكيل في القائمة الأولى فقط (نواف 2026-12-17)
  for (const dup of ['مشاركة', 'تلاوة من هذه الآية', 'المكتبة', 'نسخ الآية بالتشكيل']) {
    assert.ok(!sheetText.includes(dup), `More must not duplicate primary action: ${dup}`);
  }
  // قائمة الآية المجمع عليها: أفعال أولية بأيقونة وكلمة
  // ومجموعات معنونة عند المزيد، دون حذف ميزة
  const sheetSource = readText('src/views/mushafAyahSheet.tsx');
  for (const token of ['أفعال الآية الأولية', 'القارئ الحالي', 'تشغيل حتى آية من هذه السورة', 'الحفظ والتمييز', 'ثبّت هنا', 'انتقال إليه', 'إزالة التمييز', 'الدراسة', 'المزيد من خيارات الآية', 'في المفضلة', 'السابقة', 'التالية']) {
    assert.ok(sheetSource.includes(token), `Ayah sheet consensus menu must carry ${token}`);
  }
  for (const label of ['تلاوة', 'نسخ', 'مفضلة', 'ملاحظة', 'أقل']) {
    assert.ok(sheetText.includes(label), `Ayah menu action ${label} must render with a word`);
  }
  // نسخ الآية في الأب باسم السورة ورقمها، ونسخ التفسير في
  // المكتبة باسم مصدره الفعلي لا المطلوب عند البديل الاحتياطي
  assert.ok(mushafView.includes('[${ayah.surah.name}: ${toArabicDigits(ayah.numberInSurah)}]'), 'Ayah copy must carry surah name and ayah number');
  assert.ok(mushafLibraryModal.includes('نسخ باسم المصدر الفعلي'), 'Library copy must name actual source');
  assert.ok(mushafLibraryModal.includes("'التفسير الميسر (بديل احتياطي)'"), 'Fallback tafsir must be attributed to Muyassar by name');
  assert.ok(mushafLibraryModal.includes('libraryTafsirResult?.actualSource'), 'Library attribution must read actualSource');
  console.log('  \u2713 Step 24 phase 5 ayah sheet split verified.');

  // الخطوة 24 المرحلة الخامسة تاليها: نافذة المشاركة في
  // mushafShareDialog، نقل حرفي والحالة في الأب
  for (const token of ['MushafShareDialog', 'SHARE DIALOG', 'مشاركة صورة', 'مشاركة نص', 'نص بدون تشكيل', 'بطاقة مقطع صوتي فورية', 'handleExecuteShare']) {
    assert.ok(mushafShareDialog.includes(token), `mushafShareDialog must carry ${token}`);
  }
  assert.ok(mushafView.includes("from './mushafShareDialog'"), 'MushafView must import its share dialog module');
  assert.ok(!mushafView.includes('SHARE DIALOG'), 'Share dialog must leave MushafView');
  assert.ok(!mushafView.includes('Radio Options: مشاركة صورة'), 'Share options must leave MushafView');
  // فتح النافذة وخياراتها وبطاقة المقطع الصوتي: نداءات الأب كما هي
  const shareCalls: any[] = [];
  const shareAyahs: any[] = [253, 254, 255, 256].map((n) => ({
    number: n + 7, numberInSurah: n, text: 'نص', juz: 3, hizbQuarter: 17,
    surah: { number: 2, name: 'البقرة', englishName: 'Al-Baqara' },
  }));
  const shareProps: any = {
    isShareDialogOpen: true,
    selectedAyah: shareAyahs[2],
    setIsShareDialogOpen: (v: any) => shareCalls.push(['open', v]),
    shareFromAyahNum: 255,
    setShareFromAyahNum: (v: any) => shareCalls.push(['from', v]),
    shareToAyahNum: 255,
    setShareToAyahNum: (v: any) => shareCalls.push(['to', v]),
    currentSurahAyahsOnPage: shareAyahs,
    shareFormat: 'audio',
    setShareFormat: (v: any) => shareCalls.push(['format', v]),
    selectedReciter: { name: 'مشاري راشد العفاسي', riwayahName: 'حفص عن عاصم' },
    shareIncludeAppAttribution: false,
    setShareIncludeAppAttribution: (v: any) => shareCalls.push(['attribution', typeof v === 'function' ? v(false) : v]),
    handleExecuteShare: async () => { shareCalls.push(['execute']); },
  };
  assert.equal(MushafShareDialog({ ...shareProps, isShareDialogOpen: false }), null, 'Closed share dialog must render nothing');
  assert.equal(MushafShareDialog({ ...shareProps, selectedAyah: null }), null, 'Share dialog without selected ayah must render nothing');
  const shareTree: any = MushafShareDialog(shareProps);
  const shareEls = walkElements(shareTree);
  const shareText = JSON.stringify(shareTree);
  assert.ok(shareText.includes('مشاركة'), 'Share dialog must open with its title');
  assert.ok(shareText.includes('مشاري راشد العفاسي'), 'Audio card note must name the selected reciter');
  assert.ok(shareText.includes('حفص عن عاصم'), 'Audio card note must name the riwayah');
  assert.ok(shareText.includes('بطاقة معاينة بشعار التطبيق'), 'Audio card note must promise the app-logo preview card');
  assert.ok(shareText.includes('حدود آيات كاملة'), 'Audio card note must state complete-ayah boundaries');
  const shareSelects = shareEls.filter((el) => el.type === 'select');
  assert.equal(shareSelects.length, 2, 'Share dialog must carry from/to range selectors');
  shareSelects[0].props.onChange({ target: { value: '256' } });
  shareSelects[1].props.onChange({ target: { value: '253' } });
  assert.deepEqual(shareCalls.splice(0), [['from', 256], ['to', 256], ['to', 253], ['from', 253]], 'Range selectors must keep from/to ordered through parent setters');
  const shareButtonByText = (label: string) =>
    shareEls.find((el) => el.type === 'button' && JSON.stringify(el.props.children).includes(label));
  for (const label of ['مشاركة صورة', 'مشاركة نص', 'نص بدون تشكيل', 'بطاقة مقطع صوتي فورية']) {
    shareButtonByText(label).props.onClick();
  }
  assert.deepEqual(shareCalls.splice(0), [['format', 'image'], ['format', 'text_tashkeel'], ['format', 'text_plain'], ['format', 'audio']], 'Share options must call parent format setter in order');
  const attributionToggle = shareEls.find((el) => el.type === 'button' && String(el.props.className).includes('w-11 h-6'));
  assert.ok(attributionToggle, 'Attribution toggle must render');
  attributionToggle.props.onClick();
  const executeButton = shareEls.filter((el) => el.type === 'button' && JSON.stringify(el.props.children).includes('مشاركة')).pop();
  executeButton.props.onClick();
  assert.deepEqual(shareCalls.splice(0), [['attribution', true], ['execute']], 'Attribution toggle and share button must call parent handlers');
  const shareBackdrop = shareEls.find((el) => el.type === 'div' && String(el.props.className).includes('fixed inset-0'));
  shareBackdrop.props.onClick();
  let stopped = false;
  shareEls[shareEls.indexOf(shareBackdrop) + 1].props.onClick({ stopPropagation: () => { stopped = true; } });
  assert.deepEqual(shareCalls.splice(0), [['open', false]], 'Backdrop click must close through parent setter');
  assert.equal(stopped, true, 'Inner dialog click must stop propagation');
  console.log('  \u2713 Step 24 phase 5 share dialog split verified.');

  // الخطوة 24 المرحلة الخامسة تاليها: ورقة الفواصل الملونة
  // والمخصصة في mushafBookmarksSheet، نقل حرفي والحالة في
  // الأب والمصدر الموحد للفواصل باقٍ كما هو
  for (const token of ['MushafBookmarksSheet', 'COLORED BOOKMARKS MANAGER', 'الفواصل الملونة', 'إنشاء فاصل آخر جديد في الموضع الحالي', 'handleJumpToBookmark', 'persistBookmarks']) {
    assert.ok(mushafBookmarksSheet.includes(token), `mushafBookmarksSheet must carry ${token}`);
  }
  assert.ok(mushafView.includes("from './mushafBookmarksSheet'"), 'MushafView must import its bookmarks sheet module');
  assert.ok(!mushafView.includes('COLORED BOOKMARKS MANAGER'), 'Bookmarks sheet must leave MushafView');
  assert.ok(mushafView.includes("from '../utils/mushafBookmarks'"), 'Unified bookmarks source must stay wired in MushafView');
  // فتح الورقة وعرض الفواصل والانتقال منها وحذفها: نداءات
  // الأب كما هي
  const bmCalls: any[] = [];
  const bmRecord = (id: string, title: string, page: number) => ({
    id, colorType: id === 'custom-1' ? 'green' : id, title,
    colorHex: '#1b8a4e', bgClass: '', borderClass: '', textClass: '',
    page, ayahNumberInSurah: 255, surahNumber: 2, surahName: 'البقرة',
    dateStr: '٢٠٢٦/١٢/١٥', isCustom: id === 'custom-1',
  });
  const bmBookmarks: any = {
    red: bmRecord('red', 'الفاصل الأحمر', 42),
    green: bmRecord('green', 'الفاصل الأخضر', 0),
    blue: bmRecord('blue', 'الفاصل الأزرق', 100),
  };
  const bmCustom: any[] = [bmRecord('custom-1', 'ورد المراجعة', 42)];
  const bmProps: any = {
    isBookmarksSheetOpen: true,
    setIsBookmarksSheetOpen: (v: any) => bmCalls.push(['open', v]),
    bookmarks: bmBookmarks,
    customBookmarks: bmCustom,
    editingBookmarkId: null,
    setEditingBookmarkId: (v: any) => bmCalls.push(['editingId', v]),
    editingBookmarkTitle: '',
    setEditingBookmarkTitle: (v: any) => bmCalls.push(['editingTitle', v]),
    persistBookmarks: (primary: any, custom?: any) => bmCalls.push(['persist', primary, custom]),
    showToast: (msg: string) => bmCalls.push(['toast', msg]),
    handleClearColoredBookmark: (c: string) => bmCalls.push(['clear', c]),
    handleSetColoredBookmark: (c: string) => bmCalls.push(['set', c]),
    selectedAyah: shareAyahs[2],
    currentSurahName: 'البقرة',
    handleJumpToBookmark: (bm: any) => bmCalls.push(['jump', bm.id, bm.page]),
    handleCreateCustomBookmark: (e: any) => { e.preventDefault(); bmCalls.push(['create']); },
    newBookmarkTitle: '',
    setNewBookmarkTitle: (v: any) => bmCalls.push(['newTitle', v]),
    newBookmarkColor: 'green',
    setNewBookmarkColor: (v: any) => bmCalls.push(['newColor', v]),
  };
  const bmClosedTree: any = MushafBookmarksSheet({ ...bmProps, isBookmarksSheetOpen: false });
  assert.ok(!JSON.stringify(bmClosedTree).includes('الفواصل الملونة'), 'Closed bookmarks sheet must render no sheet');
  const bmTree: any = MushafBookmarksSheet(bmProps);
  const bmEls = walkElements(bmTree);
  const bmText = JSON.stringify(bmTree);
  assert.ok(bmText.includes('الفواصل الملونة'), 'Bookmarks sheet must open with its title');
  assert.ok(bmText.includes('الفاصل الأحمر'), 'Red bookmark must render');
  assert.ok(bmText.includes('ورد المراجعة'), 'Custom bookmark must render');
  assert.ok(bmText.includes('غير محفوظ حالياً'), 'Unsaved colored bookmark must state so honestly');
  const bmButtonByText = (label: string) =>
    bmEls.find((el) => el.type === 'button' && JSON.stringify(el.props.children).includes(label));
  // الانتقال من فاصل ملون ومن فاصل مخصص
  bmButtonByText('العودة إليه').props.onClick();
  bmButtonByText('انتقال').props.onClick();
  assert.deepEqual(bmCalls.splice(0), [['jump', 'red', 42], ['jump', 'custom-1', 42]], 'Jump buttons must call parent jump handler with the bookmark');
  // حذف فاصل مخصص: حفظ موحد بلا الفاصل وتنبيه، وحذف
  // موضع فاصل ملون عبر معالج الأب
  const bmTrashButtons = bmEls.filter((el) => el.type === 'button' && el.props.title === 'حذف موضع الفاصل');
  assert.equal(bmTrashButtons.length, 2, 'Saved colored bookmarks must expose clear buttons');
  bmTrashButtons[0].props.onClick();
  const bmDeleteCustom = bmEls.filter((el) => el.type === 'button').pop();
  bmDeleteCustom.props.onClick();
  assert.equal(bmCalls[0][0], 'clear', 'Clear button must call parent clear handler');
  assert.equal(bmCalls[1][0], 'persist', 'Custom delete must persist through parent unified save');
  assert.deepEqual(bmCalls[1][2], [], 'Custom delete must persist the filtered custom list');
  assert.deepEqual(bmCalls[2], ['toast', 'تم حذف الفاصل'], 'Custom delete must toast as before');
  bmCalls.length = 0;
  // إنشاء فاصل آخر وحفظ موضع ملون ونقر الخلفية للإغلاق
  const bmForm = bmEls.find((el) => el.type === 'form');
  bmForm.props.onSubmit({ preventDefault: () => {} });
  bmButtonByText('حفظ في هذا الموضع').props.onClick();
  const bmBackdrop = bmEls.find((el) => el.type === 'div' && String(el.props.className).includes('fixed inset-0'));
  bmBackdrop.props.onClick();
  let bmStopped = false;
  bmEls[bmEls.indexOf(bmBackdrop) + 1].props.onClick({ stopPropagation: () => { bmStopped = true; } });
  assert.deepEqual(bmCalls.splice(0), [['create'], ['set', 'red'], ['open', false]], 'Create, set-position and backdrop close must call parent handlers');
  assert.equal(bmStopped, true, 'Inner sheet click must stop propagation');
  console.log('  \u2713 Step 24 phase 5 bookmarks sheet split verified.');

  // الخطوة 24 المرحلة الخامسة تاليها: نافذتا الملاحظات
  // والآيات المفضلة في mushafNotesFavorites، نقل حرفي
  // والحالة في الأب
  for (const token of ['MushafNotesModal', 'MushafFavoritesModal', 'NOTES MODAL', 'FAVORITE AYAHS MODAL', 'حفظ الملاحظة', 'الآيات المفضلة', 'handleSaveAyahNote', 'nur_favorite_ayahs']) {
    assert.ok(mushafNotesFavorites.includes(token), `mushafNotesFavorites must carry ${token}`);
  }
  assert.ok(mushafView.includes("from './mushafNotesFavorites'"), 'MushafView must import its notes/favorites module');
  assert.ok(!mushafView.includes('NOTES MODAL'), 'Notes modal must leave MushafView');
  assert.ok(!mushafView.includes('FAVORITE AYAHS MODAL'), 'Favorites modal must leave MushafView');
  // فتح النافذتين وعرضهما والانتقال منهما وحفظ ملاحظة
  // وحذف مفضلة: نداءات الأب كما هي
  const nfCalls: any[] = [];
  const nfNote: any = {
    id: '2:255', key: '2:255', surahNumber: 2, surahName: 'البقرة',
    ayahNumberInSurah: 255, page: 42, ayahText: 'نص', noteText: 'فائدة تدبرية',
    updatedAt: '٢٠٢٦/١٢/١٥',
  };
  const nfFav: any = {
    key: '2:255', surahNumber: 2, surahName: 'البقرة',
    ayahNumberInSurah: 255, page: 42, text: 'نص', dateStr: '٢٠٢٦/١٢/١٥',
  };
  const nfNotesProps: any = {
    isNotesOpen: true,
    setIsNotesOpen: (v: any) => nfCalls.push(['notesOpen', v]),
    selectedAyah: shareAyahs[2],
    currentPage: 42,
    noteDraftText: 'مسودة',
    setNoteDraftText: (v: any) => nfCalls.push(['draft', v]),
    selectedAyahSavedNote: nfNote,
    handleDeleteAyahNote: (k: string) => nfCalls.push(['deleteNote', k]),
    handleSaveAyahNote: () => nfCalls.push(['saveNote']),
    getAyahKey: (a: any) => `${a.surah.number}:${a.numberInSurah}`,
    ayahNotes: { '2:255': nfNote },
    setIsAyahSheetOpen: (v: any) => nfCalls.push(['sheetOpen', v]),
    goToPage: (page: number, ayah?: number, surah?: number) => nfCalls.push(['go', page, ayah, surah]),
  };
  const nfNotesClosed: any = MushafNotesModal({ ...nfNotesProps, isNotesOpen: false });
  assert.ok(!JSON.stringify(nfNotesClosed).includes('حفظ الملاحظة'), 'Closed notes modal must render no modal');
  const nfNotesTree: any = MushafNotesModal(nfNotesProps);
  const nfNotesEls = walkElements(nfNotesTree);
  const nfNotesText = JSON.stringify(nfNotesTree);
  assert.ok(nfNotesText.includes('الملاحظات'), 'Notes modal must open with its title');
  assert.ok(nfNotesText.includes('فائدة تدبرية'), 'Saved note must render in the list');
  assert.ok(nfNotesText.includes('جميع ملاحظاتك المحفوظة'), 'All-notes list heading must render');
  const nfNotesButtonByText = (label: string) =>
    nfNotesEls.find((el) => el.type === 'button' && JSON.stringify(el.props.children).includes(label));
  const nfTextarea = nfNotesEls.find((el) => el.type === 'textarea');
  nfTextarea.props.onChange({ target: { value: 'ملاحظة جديدة' } });
  nfNotesButtonByText('حفظ الملاحظة').props.onClick();
  nfNotesButtonByText('انتقال').props.onClick();
  assert.deepEqual(
    nfCalls.splice(0),
    [['draft', 'ملاحظة جديدة'], ['saveNote'], ['notesOpen', false], ['sheetOpen', false], ['go', 42, 255, 2]],
    'Note draft, save and jump must call parent handlers as before'
  );
  nfNotesButtonByText('حذف الملاحظة').props.onClick();
  assert.deepEqual(nfCalls.splice(0), [['deleteNote', '2:255']], 'Delete note must call parent handler with ayah key');
  const nfNotesBackdrop = nfNotesEls.find((el) => el.type === 'div' && String(el.props.className).includes('fixed inset-0'));
  nfNotesBackdrop.props.onClick();
  let nfNotesStopped = false;
  nfNotesEls[nfNotesEls.indexOf(nfNotesBackdrop) + 1].props.onClick({ stopPropagation: () => { nfNotesStopped = true; } });
  assert.deepEqual(nfCalls.splice(0), [['notesOpen', false]], 'Notes backdrop click must close through parent setter');
  assert.equal(nfNotesStopped, true, 'Inner notes click must stop propagation');

  const nfFavProps: any = {
    isFavoritesModalOpen: true,
    setIsFavoritesModalOpen: (v: any) => nfCalls.push(['favOpen', v]),
    favoriteAyahs: { '2:255': nfFav },
    setFavoriteAyahs: (v: any) => nfCalls.push(['setFavs', v]),
    setIsAyahSheetOpen: (v: any) => nfCalls.push(['sheetOpen', v]),
    goToPage: (page: number, ayah?: number, surah?: number) => nfCalls.push(['go', page, ayah, surah]),
  };
  const nfFavClosed: any = MushafFavoritesModal({ ...nfFavProps, isFavoritesModalOpen: false });
  assert.ok(!JSON.stringify(nfFavClosed).includes('الآيات المفضلة'), 'Closed favorites modal must render no modal');
  const nfFavEmpty: any = MushafFavoritesModal({ ...nfFavProps, favoriteAyahs: {} });
  assert.ok(JSON.stringify(nfFavEmpty).includes('لم تقم بإضافة آيات إلى المفضلة بعد'), 'Empty favorites state must render honestly');
  const nfFavTree: any = MushafFavoritesModal(nfFavProps);
  const nfFavEls = walkElements(nfFavTree);
  const nfFavText = JSON.stringify(nfFavTree);
  assert.ok(nfFavText.includes('الآيات المفضلة'), 'Favorites modal must open with its title');
  assert.ok(nfFavText.includes('سورة') && nfFavText.includes('البقرة'), 'Favorite ayah must render with its surah');
  const nfFavButtonByText = (label: string) =>
    nfFavEls.find((el) => el.type === 'button' && JSON.stringify(el.props.children).includes(label));
  nfFavButtonByText('انتقال').props.onClick();
  assert.deepEqual(
    nfCalls.splice(0),
    [['favOpen', false], ['sheetOpen', false], ['go', 42, 255, 2]],
    'Favorite jump must close and call parent goToPage as before'
  );
  // حذف مفضلة: حالة الأب والتخزين المحلي بمفتاحه كما هما
  const nfStorage = new Map<string, string>();
  const nfSavedLocalStorage = (globalThis as any).localStorage;
  (globalThis as any).localStorage = {
    getItem: (k: string) => nfStorage.get(k) ?? null,
    setItem: (k: string, v: string) => { nfStorage.set(k, v); },
    removeItem: (k: string) => { nfStorage.delete(k); },
  };
  try {
    const nfTrash = nfFavEls.filter((el) => el.type === 'button').pop();
    nfTrash.props.onClick();
  } finally {
    (globalThis as any).localStorage = nfSavedLocalStorage;
  }
  assert.deepEqual(nfCalls.splice(0), [['setFavs', {}]], 'Favorite delete must set parent state without the ayah');
  assert.equal(nfStorage.get('nur_favorite_ayahs'), '{}', 'Favorite delete must persist under its storage key');
  const nfFavBackdrop = nfFavEls.find((el) => el.type === 'div' && String(el.props.className).includes('fixed inset-0'));
  nfFavBackdrop.props.onClick();
  let nfFavStopped = false;
  nfFavEls[nfFavEls.indexOf(nfFavBackdrop) + 1].props.onClick({ stopPropagation: () => { nfFavStopped = true; } });
  assert.deepEqual(nfCalls.splice(0), [['favOpen', false]], 'Favorites backdrop click must close through parent setter');
  assert.equal(nfFavStopped, true, 'Inner favorites click must stop propagation');
  console.log('  \u2713 Step 24 phase 5 notes/favorites split verified.');

  // الخطوة 24 المرحلة الخامسة آخرها: نافذة مكتبة الآية
  // بتبويباتها التسعة في mushafLibraryModal، نقل حرفي
  // والحالة في الأب
  for (const token of ['MushafLibraryModal', 'LIBRARY MODAL', 'TAFSIR & QURANIC LIBRARY WINDOW', 'تفسير الصفحة كاملة', 'نسخ باسم المصدر الفعلي', 'التفسير الميسر (بديل احتياطي)', 'libraryTafsirResult?.actualSource']) {
    assert.ok(mushafLibraryModal.includes(token), `mushafLibraryModal must carry ${token}`);
  }
  assert.ok(mushafView.includes("import('./mushafLibraryModal')"), 'MushafView must lazy-import its library modal module');
  assert.ok(!mushafView.includes('LIBRARY MODAL'), 'Library modal must leave MushafView');
  assert.ok(!mushafView.includes('TAFSIR & QURANIC LIBRARY WINDOW'), 'Library window must leave MushafView');
  assert.equal(LINGUISTIC_OPTIONS.length, 10, 'Library keeps nine tabs plus the OpenITI addition');
  // فتح النافذة وتبويباتها ونسخ التفسير باسم مصدره الفعلي
  // وتفسير الصفحة كاملة: نداءات الأب كما هي
  const libCalls: any[] = [];
  const libTab: any = LINGUISTIC_OPTIONS.find((o) => o.id === 'ibnkathir');
  const libProps: any = {
    isLibraryOpen: true,
    setIsLibraryOpen: (v: any) => libCalls.push(['open', v]),
    selectedAyah: shareAyahs[2],
    isDark: false,
    activeLibraryTab: libTab,
    setActiveLibraryTab: (v: any) => libCalls.push(['tab', v && v.id]),
    currentPage: 42,
    currentJuz: 3,
    readerFontSize: 20,
    setReaderFontSize: (v: any) => libCalls.push(['font', typeof v === 'function' ? v(20) : v]),
    libraryMode: 'ayah',
    setLibraryMode: (v: any) => libCalls.push(['mode', typeof v === 'function' ? v('ayah') : v]),
    isLoadingPageTafsir: false,
    pageTafsirError: null,
    setPageTafsirRetryNonce: (v: any) => libCalls.push(['retry', typeof v === 'function' ? v(0) : v]),
    pageTafsirItems: [],
    copiedPageAyahKey: null,
    setCopiedPageAyahKey: (v: any) => libCalls.push(['copiedKey', v]),
    showToast: (msg: string) => libCalls.push(['toast', msg]),
    isLoadingLibrary: false,
    libraryTafsirResult: {
      text: 'نص الميسر البديل',
      requestedSource: 'ibnkathir',
      actualSource: 'muyassar',
      isFallback: true,
      notice: 'تعذّر جلب تفسير ابن كثير حالياً، والمعروض بديل احتياطي من التفسير الميسر',
    },
    libraryIrabData: null,
    libraryContent: 'نص الميسر البديل',
    handleStepAyah: (d: string) => libCalls.push(['step', d]),
  };
  const libClosed: any = MushafLibraryModal({ ...libProps, isLibraryOpen: false });
  assert.ok(!JSON.stringify(libClosed).includes('التفسير وعلوم القرآن'), 'Closed library modal must render no window');
  const libNoAyah: any = MushafLibraryModal({ ...libProps, selectedAyah: null });
  assert.ok(!JSON.stringify(libNoAyah).includes('التفسير وعلوم القرآن'), 'Library modal without selected ayah must render no window');
  const libTree: any = MushafLibraryModal(libProps);
  const libEls = walkElements(libTree);
  const libText = JSON.stringify(libTree);
  assert.ok(libText.includes('التفسير وعلوم القرآن'), 'Library modal must open with its title');
  for (const opt of LINGUISTIC_OPTIONS) {
    assert.ok(libText.includes(opt.title), `Library tab ${opt.id} must render`);
  }
  // نسبة البديل الاحتياطي لمالكه الفعلي لا للتفسير المطلوب
  assert.ok(libText.includes('التفسير الميسر (بديل احتياطي)'), 'Fallback must be attributed to Muyassar by name');
  assert.ok(libText.includes('مجمع الملك فهد لطباعة المصحف الشريف'), 'Fallback author must be the Complex');
  assert.ok(libText.includes('تنبيه:'), 'Fallback notice must show explicitly');
  const libButtonByText = (label: string) =>
    libEls.find((el) => el.type === 'button' && JSON.stringify(el.props.children).includes(label));
  // التبويبات التسعة: كل نقر يضبط وضع الآية ثم التبويب
  for (const opt of LINGUISTIC_OPTIONS) {
    libButtonByText(opt.title).props.onClick();
  }
  const libTabCalls = libCalls.splice(0);
  assert.equal(libTabCalls.length, 20, 'Ten tabs must each set mode then tab');
  assert.deepEqual(
    libTabCalls.filter((c) => c[0] === 'tab').map((c) => c[1]),
    LINGUISTIC_OPTIONS.map((o) => o.id),
    'Ten tabs must call parent tab setter in order'
  );
  assert.ok(libTabCalls.filter((c) => c[0] === 'mode').every((c) => c[1] === 'ayah'), 'Tabs must return to ayah mode');
  // نسخ التفسير باسم مصدره الفعلي مع الآية ومرجعها والتنبيه
  const libClipboard: string[] = [];
  const libSavedNavigator = (globalThis as any).navigator;
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { clipboard: { writeText: async (t: string) => { libClipboard.push(t); } } },
  });
  try {
    libButtonByText('نسخ باسم المصدر الفعلي').props.onClick();
  } finally {
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: libSavedNavigator });
  }
  assert.equal(libClipboard.length, 1, 'Copy must write once to clipboard');
  assert.ok(libClipboard[0].includes('[البقرة: ٢٥٥]'), 'Copied tafsir must carry ayah reference');
  assert.ok(libClipboard[0].includes('[التفسير الميسر (بديل احتياطي)]'), 'Copied tafsir must name actual source');
  assert.ok(libClipboard[0].includes('[تنبيه:'), 'Copied tafsir must carry fallback notice');
  assert.ok(libClipboard[0].includes('نص الميسر البديل'), 'Copied tafsir must carry the text');
  assert.ok(!libClipboard[0].includes('[تفسير ابن كثير]'), 'Copied fallback must not be attributed to requested tafsir');
  assert.deepEqual(libCalls.splice(0), [['toast', 'تم نسخ الآية ومرجعها والنص باسم مصدره الفعلي']], 'Copy must toast as before');
  // حجم الخط والتنقل بين الآيات ونقر الخلفية للإغلاق
  libButtonByText('A+').props.onClick();
  libButtonByText('A-').props.onClick();
  libButtonByText('الآية السابقة').props.onClick();
  libButtonByText('الآية التالية').props.onClick();
  const libBackdrop = libEls.find((el) => el.type === 'div' && String(el.props.className).includes('fixed inset-0'));
  libBackdrop.props.onClick();
  let libStopped = false;
  libEls[libEls.indexOf(libBackdrop) + 1].props.onClick({ stopPropagation: () => { libStopped = true; } });
  assert.deepEqual(
    libCalls.splice(0),
    [['font', 22], ['font', 18], ['step', 'prev'], ['step', 'next'], ['open', false]],
    'Font, step and backdrop close must call parent handlers as before'
  );
  assert.equal(libStopped, true, 'Inner library click must stop propagation');
  // تفسير الصفحة كاملة: كل آيات الصفحة متتالية ونسخ كل
  // آية بإسناد صادق للميسر، وحالة الخطأ بإعادة المحاولة
  const libPageProps: any = {
    ...libProps,
    libraryMode: 'page',
    pageTafsirItems: [
      { surahNumber: 2, surahName: 'البقرة', ayahNumber: 255, ayahText: 'ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ', tafsir: 'تفسير آية الكرسي' },
      { surahNumber: 2, surahName: 'البقرة', ayahNumber: 256, ayahText: 'لَآ إِكْرَاهَ فِي ٱلدِّينِ', tafsir: 'تفسير لا إكراه' },
    ],
  };
  const libPageTree: any = MushafLibraryModal(libPageProps);
  const libPageEls = walkElements(libPageTree);
  const libPageText = JSON.stringify(libPageTree);
  assert.ok(libPageText.includes('تفسير الصفحة كاملة'), 'Page mode must title full-page tafsir');
  assert.ok(libPageText.includes('تفسير آية الكرسي') && libPageText.includes('تفسير لا إكراه'), 'Page mode must list every page ayah tafsir');
  const libPageClipboard: string[] = [];
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { clipboard: { writeText: async (t: string) => { libPageClipboard.push(t); } } },
  });
  try {
    const libPageCopy = libPageEls.find((el) => el.type === 'button' && el.props['aria-label'] === 'نسخ تفسير الآية 255');
    assert.ok(libPageCopy, 'Page ayah copy button must render');
    libPageCopy.props.onClick();
    await Promise.resolve();
  } finally {
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: libSavedNavigator });
  }
  assert.equal(libPageClipboard.length, 1, 'Page ayah copy must write once');
  assert.ok(libPageClipboard[0].includes('[سورة البقرة: 255]'), 'Page copy must carry surah and ayah reference');
  assert.ok(libPageClipboard[0].includes('(المصدر: التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف؛ النص من مركز تفسير للدراسات القرآنية (https://tafsir.net) بترخيص CC BY 4.0)'), 'Page copy must attribute Muyassar to Tafsir Center CC BY 4.0');
  assert.ok(libCalls.some((c) => c[0] === 'copiedKey' && c[1] === '2-255'), 'Page copy must mark copied ayah key');
  libCalls.length = 0;
  const libErrorTree: any = MushafLibraryModal({
    ...libPageProps,
    pageTafsirItems: [],
    pageTafsirError: 'تعذّر تحميل تفسير هذه الصفحة حالياً',
  });
  const libErrorEls = walkElements(libErrorTree);
  assert.ok(JSON.stringify(libErrorTree).includes('تعذّر تحميل تفسير هذه الصفحة حالياً'), 'Page tafsir error must show explicitly');
  libErrorEls.find((el) => el.type === 'button' && JSON.stringify(el.props.children).includes('إعادة المحاولة')).props.onClick();
  assert.deepEqual(libCalls.splice(0), [['retry', 1]], 'Retry must bump parent retry nonce');
  console.log('  \u2713 Step 24 phase 5 library modal split verified.');

  // الخطوة 24 المرحلة السادسة: إطار صفحة المصحف في
  // mushafPageFrame، نقل حرفي والحالة والمراجع ومعالجات
  // الإيماءات في الأب
  const mushafPageFrame = readText('src/views/mushafPageFrame.tsx');
  for (const token of ['MushafPageFrame', 'Floating Feedback Toast', '<MushafPageViewport', '<MushafPageSurface', '<MushafPageImage', 'viewportRef={viewportRef}', 'pageBoxRef={pageBoxRef}', 'pageImgRef={pageImgRef}']) {
    assert.ok(mushafPageFrame.includes(token), `mushafPageFrame must carry ${token}`);
  }
  assert.ok(mushafView.includes("from './mushafPageFrame'"), 'MushafView must import its page frame module');
  for (const gone of ['Floating Feedback Toast', 'MAIN AUTHENTIC MADINAH MUSHAF VIEWPORT', 'أشرطة الفواصل الملونة داخل صف الترويسة', 'DEDICATED BOTTOM FOOTER ROW']) {
    assert.ok(!mushafView.includes(gone), `${gone} must leave MushafView`);
  }
  // المراجع المشتركة تمرر هي نفسها لا نسخاً من الأب،
  // ومعالجات الإيماءات ومستمعها الأصلي في خطاف التنقل
  // والإيماءات وحده (الخطوة 24 المرحلة السابعة)
  for (const token of ['viewportRef={viewportRef}', 'pageBoxRef={pageBoxRef}', 'pageImgRef={pageImgRef}', 'lastSwipeTimeRef={lastSwipeTimeRef}', 'lastTouchTapTimeRef={lastTouchTapTimeRef}']) {
    assert.ok(mushafView.includes(token), `MushafView must keep/pass ${token}`);
  }
  for (const token of ['const handleTouchStart', 'const handlePointerDown', 'const handleViewportWheel', "el.addEventListener('touchmove', onNativeTouchMove, { passive: false })"]) {
    assert.ok(mushafNavigationHookText.includes(token), `Navigation/gestures hook must keep ${token}`);
    assert.ok(!mushafView.includes(token), `${token} must leave MushafView`);
  }
  const frameCalls: any[] = [];
  const frameSetter = (name: string) => (v: any) => frameCalls.push([name, typeof v === 'function' ? v(false) : v]);
  const frameRefs = {
    viewportRef: { current: null },
    pageBoxRef: { current: null },
    pageImgRef: { current: null },
    lastSwipeTimeRef: { current: 0 },
    lastTouchTapTimeRef: { current: 0 },
  };
  const frameGesture = (name: string) => (e: any) => frameCalls.push(['gesture', name, e && e.type]);
  const frameProps: any = {
    toastMessage: 'تنبيه الإطار',
    currentPage: 42,
    isPlayingAyahAudio: false,
    goToPage: (...args: any[]) => frameCalls.push(['go', ...args]),
    handleResumeAudio: (s: any) => frameCalls.push(['resume', s]),
    hasAudioTrack: true,
    isDark: false,
    audioCurrentTime: 12,
    setAudioCurrentTime: frameSetter('audioTime'),
    audioDuration: 120,
    playbackSpeed: 1,
    setPlaybackSpeed: frameSetter('speed'),
    repeatTrack: false,
    setRepeatTrack: frameSetter('repeat'),
    isSleepMenuOpen: true,
    setIsSleepMenuOpen: frameSetter('sleepMenu'),
    sleepTimer: { mode: null, presetMinutes: null, remainingSeconds: null, targetSurahNumber: null, targetSurahName: null },
    setSleepTimer: frameSetter('sleepTimer'),
    customSleepMinutes: '',
    setCustomSleepMinutes: frameSetter('customSleep'),
    currentSurahNumber: 2,
    currentSurahName: 'البقرة',
    isControlsVisible: true,
    toggleControls: (v: any) => frameCalls.push(['controls', v]),
    setIsSurahModalOpen: frameSetter('surahModal'),
    setIsBookmarksSheetOpen: frameSetter('bookmarksSheet'),
    setIsFavoritesModalOpen: frameSetter('favoritesModal'),
    setIsAudioRecitersOpen: frameSetter('reciters'),
    setIsJumpModalOpen: frameSetter('jumpModal'),
    setIsJuzModalOpen: frameSetter('juzModal'),
    currentJuz: 3,
    currentHizbMeta: { hizb: 5, page: 42, surah: 2, ayah: 253, juz: 3 },
    setJuzModalTab: frameSetter('juzTab'),
    onBackToSurahList: () => frameCalls.push(['back']),
    ...frameRefs,
    handleTouchStart: frameGesture('touchStart'),
    handleTouchMove: frameGesture('touchMove'),
    handleTouchEnd: frameGesture('touchEnd'),
    handleTouchCancel: frameGesture('touchCancel'),
    handlePointerDown: frameGesture('pointerDown'),
    handlePointerMove: frameGesture('pointerMove'),
    handlePointerUp: frameGesture('pointerUp'),
    handlePointerCancel: frameGesture('pointerCancel'),
    handleViewportWheel: frameGesture('wheel'),
    pagePaperColor: '#E9F1E2',
    pageInkColor: '#141210',
    frameColorValue: '#1b8a4e',
    frameBandValue: '#d9ead3',
    mushafPrefs: { scrollMode: 'page-flip', focusEnabled: true, tajweedEnabled: false, sideProgressEnabled: true, autoPlayNextPage: true, defaultTafsirId: 'saddi' },
    sideProgressPercent: 21,
    surahAudioProgress: { surahNumber: 2, surahName: 'البقرة', startPage: 2, endPage: 49, totalPages: 48, recitedPagesList: [42], unrecitedPagesList: [], recitedPagesCount: 1, percent: 2 },
    setIsConfirmingProgressReset: frameSetter('confirmReset'),
    setIsSideProgressDetailsOpen: frameSetter('progressDetails'),
    isSideProgressDetailsOpen: true,
    isConfirmingProgressReset: false,
    currentJuzVerbal: 'الجزء الثالث',
    openSurahScholarlyModal: (n: number, tab: string) => frameCalls.push(['scholarly', n, tab]),
    hasRedRibbon: true,
    hasGreenRibbon: true,
    hasBlueRibbon: true,
    isTarteelMode: false,
    setIsTarteelMode: frameSetter('tarteel'),
    handlePageTapAtClientCoords: (x: number, y: number) => frameCalls.push(['pageTap', x, y]),
    mushafAppearance: { appearanceMode: 'neutral', appearanceSource: 'neutral', previousAppearanceMode: 'neutral', appearanceVersion: 2, paperColor: 'cream', inkColor: 'classic-black', frameColor: 'emerald', showFrame: true, displayScale: 1 },
    pageAyahs: shareAyahs,
    pageAyahsPageNum: 42,
    showTajweedTextLayer: false,
    pageImageLoaded: true,
    pageImageError: false,
    grouped15Lines: new Map([[1, [{ key: '2:253:1', textUthmani: 'ٱللَّهُ' }]]]),
    isUthmaniFontReady: true,
    mushafLoadError: false,
    setMushafLoadError: frameSetter('loadError'),
    setMushafRetryTick: frameSetter('retryTick'),
    primaryImageUrl: 'page042.png',
    fallbackImageUrl: 'page042-fallback.png',
    setPageImageLoaded: frameSetter('imageLoaded'),
    setPageImageError: frameSetter('imageError'),
    inkPreset: { dayImageFilter: 'none', nightImageFilter: 'invert(1)' },
    pageLineSegments: [{ key: 'seg-255', verseKey: '2:255', surahNumber: 2, ayahNumberInSurah: 255, topPct: 10, heightPct: 6, rightPct: 5, widthPct: 90 }],
    isHighlightVisible: true,
    selectedVerseKey: '2:255',
    ayahHighlights: {},
    setIsAyahSheetOpen: frameSetter('ayahSheet'),
    setSelectedAyah: frameSetter('selectedAyah'),
    selectedAyah: shareAyahs[2],
    hizbStartOnPage: { hizb: 5, page: 42, surah: 2, ayah: 253, juz: 3, topPct: 14 },
    currentHizbQuarterDisplay: { hizbNum: 5, englishHizbStr: '5', quarterFraction: '', fullLabel: 'الحزب 5', hizbMeta: { hizb: 5, page: 42, surah: 2, ayah: 253, juz: 3 } },
    showToast: (msg: string) => frameCalls.push(['toast', msg]),
  };
  const frameTree: any = MushafPageFrame(frameProps);
  const frameEls = walkElements(frameTree);
  const frameText = JSON.stringify(frameTree);
  // الترويسة ودائرتا ف وس ومؤشر التقدم وأشرطة الفواصل
  // (الترويسة في mushafPageHeader منذ تفكيك الإطار الخطوة
  // الثالثة، وتقرأ هنا من موضعها الجديد بنفس التأكيدات)
  const frameHeader = frameEls.find((el) => el.type && el.type.name === 'MushafPageHeader');
  assert.ok(frameHeader && frameHeader.props.currentSurahNumber === 2 && frameHeader.props.currentJuzVerbal === 'الجزء الثالث', 'Page frame must render the page header component');
  const headerTree0: any = MushafPageHeader(frameProps);
  const headerEls0 = walkElements(headerTree0);
  const headerText0 = JSON.stringify(headerTree0);
  assert.ok(headerText0.includes('سورة البقرة') && headerText0.includes('الجزء الثالث'), 'Frame header must show surah and juz');
  assert.ok(frameText.includes('تنبيه الإطار'), 'Frame toast must render');
  const frameCircles = headerEls0.filter((el) => el.type && el.type.name === 'OrnateSurahInfoCircle');
  assert.equal(frameCircles.length, 2, 'Frame must render both scholarly circles');
  frameCircles[0].props.onClick();
  frameCircles[1].props.onClick();
  assert.deepEqual(frameCalls.splice(0), [['controls', false], ['scholarly', 2, 'virtue'], ['controls', false], ['scholarly', 2, 'reason']], 'Circles must open virtue then reason through parent');
  const frameSideProgress = frameEls.find((el) => el.type && el.type.name === 'MushafSideProgress');
  assert.ok(frameSideProgress && frameSideProgress.props.sideProgressPercent === 21 && frameSideProgress.props.surahAudioProgress.percent === 2, 'Page frame must render the side progress component with ready percents from parent');
  const sideTree0: any = MushafSideProgress(frameProps);
  assert.ok(!byTestId(sideTree0, 'mushaf-side-progress'), 'Side line must never render even when old prefs enabled it');
  assert.ok(JSON.stringify(sideTree0).includes('تفاصيل تقدم سورة البقرة') || JSON.stringify(sideTree0).includes('تقدم سورة البقرة'), 'Progress details window must render inside side progress');
  for (const title of ['الفاصل الأحمر محفوظ في هذه الصفحة', 'الفاصل الأخضر محفوظ في هذه الصفحة', 'الفاصل الأزرق محفوظ في هذه الصفحة']) {
    const ribbon = headerEls0.find((el) => el.type === 'button' && el.props.title === title);
    assert.ok(ribbon, `Ribbon must render: ${title}`);
    ribbon.props.onClick({ stopPropagation: () => {} });
  }
  assert.deepEqual(frameCalls.splice(0), [['controls', false], ['bookmarksSheet', true], ['controls', false], ['bookmarksSheet', true], ['controls', false], ['bookmarksSheet', true]], 'Ribbons must open bookmarks sheet through parent');
  // صورة الصفحة وطبقة النص ومقاطع التمييز والمراجع نفسها
  const frameViewportComp = frameEls.find((el) => el.type && el.type.name === 'MushafPageViewport');
  assert.ok(frameViewportComp && frameViewportComp.props.viewportRef === frameRefs.viewportRef, 'Page frame must render the viewport wrapper with the parent viewport ref itself');
  const frameViewport = walkElements(MushafPageViewport(frameViewportComp.props)).find((el) => el.type === 'div' && el.props.ref === frameRefs.viewportRef);
  assert.ok(frameViewport, 'Viewport must carry the parent viewport ref itself');
  for (const [prop, name] of [['onTouchStart', 'touchStart'], ['onTouchMove', 'touchMove'], ['onTouchEnd', 'touchEnd'], ['onTouchCancel', 'touchCancel'], ['onPointerDown', 'pointerDown'], ['onPointerMove', 'pointerMove'], ['onPointerUp', 'pointerUp'], ['onPointerCancel', 'pointerCancel'], ['onWheel', 'wheel']] as const) {
    frameViewport.props[prop]({ type: name });
  }
  assert.deepEqual(frameCalls.splice(0).map((c) => c[1]), ['touchStart', 'touchMove', 'touchEnd', 'touchCancel', 'pointerDown', 'pointerMove', 'pointerUp', 'pointerCancel', 'wheel'], 'Viewport gestures must call parent handlers in order');
  const frameSurface = frameEls.find((el) => el.type && el.type.name === 'MushafPageSurface');
  assert.ok(frameSurface && frameSurface.props.pageBoxRef === frameRefs.pageBoxRef, 'Page frame must render the page surface component with the parent box ref itself');
  const frameSurfaceTree: any = MushafPageSurface(frameSurface.props);
  const framePageBox = byTestId(frameSurfaceTree, 'mushaf-page-box');
  assert.equal(framePageBox.props.ref, frameRefs.pageBoxRef, 'Page box must carry the parent page box ref itself');
  framePageBox.props.onClick({ clientX: 100, clientY: 200 });
  assert.deepEqual(frameCalls.splice(0), [['pageTap', 100, 200]], 'Page box click must resolve tap through parent');
  const framePageImage = frameEls.find((el) => el.type && el.type.name === 'MushafPageImage');
  assert.ok(framePageImage && framePageImage.props.pageImgRef === frameRefs.pageImgRef, 'Page frame must render the page image component with the parent image ref itself');
  const frameImg = walkElements(MushafPageImage(framePageImage.props)).find((el) => el.type === 'img');
  assert.ok(frameImg && frameImg.props.src === 'page042.png', 'Page image must render with primary url');
  assert.equal(frameImg.props.ref, frameRefs.pageImgRef, 'Page image must carry the parent image ref itself');
  frameImg.props.onLoad();
  assert.deepEqual(frameCalls.splice(0), [['imageLoaded', true]], 'Image load must set parent state');
  const frameFallbackImg: any = { src: 'page042.png' };
  frameImg.props.onError({ currentTarget: frameFallbackImg });
  assert.equal(frameFallbackImg.src, 'page042-fallback.png', 'Image error must fall back as before');
  const frameHighlightSegs = frameEls.find((el) => el.type && el.type.name === 'MushafAyahHighlightSegments');
  assert.ok(frameHighlightSegs && frameHighlightSegs.props.selectedVerseKey === '2:255' && frameHighlightSegs.props.isHighlightVisible === true, 'Page frame must render highlight segments component for selected ayah');
  assert.ok(walkElements(MushafAyahHighlightSegments(frameProps)).some((el) => el.props && el.props['data-verse-key'] === '2:255'), 'Selected ayah highlight segment must render');
  // طبقة النص الخمسة عشر سطراً عند غياب الصورة، ورسالة
  // فشل التحميل بصيغتها المعتمدة مع إعادة المحاولة
  const frameTextTree: any = MushafPageFrame({ ...frameProps, pageImageLoaded: false, pageImageError: true, mushafLoadError: true, pageAyahs: [] });
  const frameTextEls = walkElements(frameTextTree);
  const frameLoadError = frameTextEls.find((el) => el.type && el.type.name === 'MushafLoadErrorLayer');
  assert.ok(frameLoadError && frameLoadError.props.mushafLoadError === true && frameLoadError.props.pageAyahs.length === 0, 'Page frame must render the load error layer component');
  const frameLoadErrorTree: any = MushafLoadErrorLayer(frameLoadError.props);
  const frameLoadErrorEls = walkElements(frameLoadErrorTree);
  assert.ok(JSON.stringify(frameLoadErrorTree).includes('تعذّر تحميل بيانات المصحف حالياً'), 'Load failure wording must render in frame');
  assert.ok(JSON.stringify(frameLoadErrorTree).includes('اذكر الله وصلِّ على النبي ﷺ، ثم أعد المحاولة'), 'Load failure dhikr wording must render in frame');
  let frameRetryStopped = false;
  frameLoadErrorEls.find((el) => el.type === 'button' && JSON.stringify(el.props.children).includes('إعادة المحاولة')).props.onClick({ stopPropagation: () => { frameRetryStopped = true; } });
  assert.equal(frameRetryStopped, true, 'Retry click must stop propagation');
  assert.deepEqual(frameCalls.splice(0), [['loadError', false], ['retryTick', 1]], 'Retry must clear error and bump parent tick');
  // أزرار الأسفل وشارة الصفحة وشريط المشغل (شريط الأسفل
  // في mushafBottomBar منذ تفكيك الإطار الخطوة الخامسة،
  // وتقرأ هنا من موضعه الجديد بنفس التأكيدات)
  const frameBottomBar = frameEls.find((el) => el.type && el.type.name === 'MushafBottomBar');
  assert.ok(frameBottomBar && frameBottomBar.props.currentPage === 42 && frameBottomBar.props.currentHizbQuarterDisplay.fullLabel === 'الحزب 5', 'Page frame must render the bottom bar component with parent hizb data');
  const bottomTree0: any = MushafBottomBar(frameProps);
  const bottomEls0 = walkElements(bottomTree0);
  const frameBack = byTestId(bottomTree0, 'mushaf-back-home-btn');
  frameBack.props.onClick({ stopPropagation: () => {} });
  const frameMic = byTestId(bottomTree0, 'tarteel-mic-btn');
  frameMic.props.onClick({ stopPropagation: () => {} });
  assert.deepEqual(frameCalls.splice(0), [['back'], ['controls', false], ['ayahSheet', false], ['selectedAyah', null], ['tarteel', true]], 'Bottom buttons must call parent handlers as before');
  const frameBadge = bottomEls0.find((el) => el.type && el.type.name === 'MushafPageNumberBadge');
  assert.ok(frameBadge && frameBadge.props.page === 42, 'Page number badge must render for page 42');
  frameBadge.props.onClick({ stopPropagation: () => {} });
  assert.deepEqual(frameCalls.splice(0), [['controls', false], ['jumpModal', true]], 'Page badge must open jump modal through parent');
  const framePlayer = frameEls.find((el) => el.type && el.type.name === 'MushafPlayerBar');
  assert.ok(framePlayer && framePlayer.props.hasAudioTrack === true, 'Page frame must render the player bar component');
  console.log('  \\u2713 Step 24 phase 6 page frame split verified.');

  // الخطوة 24 المرحلة السادسة، تفكيك الإطار الخطوة
  // الأولى: شريط المشغل العائم في mushafPlayerBar، نقل
  // حرفي والحالة ونداءات المحرك في الأب
  const mushafPlayerBar = readText('src/views/mushafPlayerBar.tsx');
  for (const token of ['MushafPlayerBar', 'مشغل المصحف الموحد', 'التمرير الزمني للتلاوة', 'سرعة التشغيل', 'تكرار المقطع', 'مؤقت النوم', 'عند انتهاء السورة', 'إلغاء المؤقت', 'unifiedAudioEngine.seekTo', 'unifiedAudioEngine.setPlaybackRate', 'unifiedAudioEngine.setRepeatTrack', 'unifiedAudioEngine.startSleepTimerMinutes', 'unifiedAudioEngine.startSleepTimerEndOfSurah', 'unifiedAudioEngine.cancelSleepTimer']) {
    assert.ok(mushafPlayerBar.includes(token), `mushafPlayerBar must carry ${token}`);
  }
  assert.ok(mushafPageFrame.includes("from './mushafPlayerBar'"), 'Page frame must import its player bar module');
  assert.ok(!mushafPageFrame.includes('التمرير الزمني للتلاوة'), 'Player seek slider must leave the page frame');
  const playerTree: any = MushafPlayerBar(frameProps);
  const playerEls = walkElements(playerTree);
  const playerSeek = playerEls.find((el) => el.type === 'input' && el.props['aria-label'] === 'التمرير الزمني للتلاوة');
  assert.ok(playerSeek, 'Player seek slider must render');
  playerSeek.props.onChange({ target: { value: '30' } });
  assert.deepEqual(frameCalls.splice(0), [['audioTime', 30]], 'Seek must set parent audio time');
  for (const label of ['سرعة التشغيل', 'تكرار المقطع', 'مؤقت النوم']) {
    assert.ok(playerEls.some((el) => el.type === 'button' && el.props['aria-label'] === label), `Player control must render: ${label}`);
  }
  playerEls.find((el) => el.type === 'button' && el.props['aria-label'] === 'سرعة التشغيل').props.onClick();
  assert.deepEqual(frameCalls.splice(0), [['speed', 1.25]], 'Speed cycle must advance 1 to 1.25 through parent');
  playerEls.find((el) => el.type === 'button' && el.props['aria-label'] === 'تكرار المقطع').props.onClick();
  assert.deepEqual(frameCalls.splice(0), [['repeat', true]], 'Repeat toggle must set parent repeat state');
  const playerPreset = playerEls.find((el) => el.type === 'button' && JSON.stringify(el.props.children).includes('دقيقة'));
  playerPreset.props.onClick();
  const presetCalls = frameCalls.splice(0);
  assert.equal(presetCalls[0][0], 'sleepTimer', 'Sleep preset must set parent sleep timer');
  assert.equal(presetCalls[0][1].mode, 'minutes', 'Sleep preset must start minutes mode');
  assert.deepEqual(presetCalls[1], ['sleepMenu', false], 'Sleep preset must close the menu');
  const playerCustomTree: any = MushafPlayerBar({ ...frameProps, customSleepMinutes: '25' });
  const playerCustomEls = walkElements(playerCustomTree);
  playerCustomEls.find((el) => el.type === 'button' && JSON.stringify(el.props.children).includes('تطبيق')).props.onClick();
  const customCalls = frameCalls.splice(0);
  assert.equal(customCalls[0][1].presetMinutes, 25, 'Custom sleep minutes must apply as entered');
  playerCustomEls.find((el) => el.type === 'button' && JSON.stringify(el.props.children).includes('عند انتهاء السورة')).props.onClick();
  const endCalls = frameCalls.splice(0);
  assert.equal(endCalls[0][1].mode, 'end_of_surah', 'Sleep at surah end must set its mode');
  assert.equal(endCalls[0][1].targetSurahNumber, 2, 'Sleep at surah end must target the current surah');
  const playerCancelTree: any = MushafPlayerBar({ ...frameProps, sleepTimer: { mode: 'minutes', presetMinutes: 10, remainingSeconds: 600, targetSurahNumber: null, targetSurahName: null } });
  walkElements(playerCancelTree).find((el) => el.type === 'button' && JSON.stringify(el.props.children).includes('إلغاء المؤقت')).props.onClick();
  const cancelCalls = frameCalls.splice(0);
  assert.equal(cancelCalls[0][1].mode, null, 'Sleep cancel must clear the timer mode');
  const playerHiddenTree: any = MushafPlayerBar({ ...frameProps, hasAudioTrack: false });
  assert.ok(!JSON.stringify(playerHiddenTree).includes('التمرير الزمني'), 'Player bar must hide without an audio track');
  console.log('  \\u2713 Step 24 phase 6 frame decomposition step 1 player bar verified.');

  // إزالة الانسدال العلوي المكرر بقرار نواف 2026-12-17:
  // لا مكوّن ولا استعمال، والفهرس باسم السورة في الترويسة،
  // والانتقال برقم الصفحة أسفل، والمفضلة والتقدم في «المزيد»
  assert.ok(!mushafPageFrame.includes('mushafTopBar'), 'Page frame must not import removed top dropdown');
  assert.ok(!mushafPageFrame.includes('MushafTopBar'), 'Page frame must not render removed top dropdown');
  assert.ok(!frameEls.some((el) => el.type && el.type.name === 'MushafTopBar'), 'Removed top dropdown must not render');
  const headerForIndex: any = MushafPageHeader(frameProps);
  const headerIndexEls = walkElements(headerForIndex);
  assert.ok(JSON.stringify(headerForIndex).includes('سورة البقرة'), 'Surah name stays in page header for index');
  const bottomForJump = readText('src/views/mushafBottomBar.tsx');
  assert.ok(bottomForJump.includes('setIsJumpModalOpen(true)'), 'Page number opens jump modal instead of top search');
  const ayahSheetForMoved = readText('src/views/mushafAyahSheet.tsx');
  assert.ok(ayahSheetForMoved.includes('ayah-more-favorites-list-btn') && ayahSheetForMoved.includes('قائمة المفضلة'), 'Favorites list moved to ayah More');
  assert.ok(ayahSheetForMoved.includes('ayah-more-progress-details-btn') && ayahSheetForMoved.includes('تقدم سورة'), 'Progress details moved to ayah More');
  console.log('  \\u2713 Removed duplicate top dropdown; alternatives verified.');

  // الخطوة 24 المرحلة السادسة، تفكيك الإطار الخطوة
  // الثالثة: شريط السورة والجزء ودائرتا ف وس والأشرطة
  // الملونة المعلقة في mushafPageHeader، نقل حرفي وفتح
  // النافذة العلمية والانتقال للفاصل في الأب
  const mushafPageHeader = readText('src/views/mushafPageHeader.tsx');
  for (const token of ['MushafPageHeader', 'TOP HEADER OF EVERY MUSHAF PAGE', 'أشرطة الفواصل الملونة داخل صف الترويسة', 'OrnateSurahInfoCircle', "openSurahScholarlyModal(currentSurahNumber, 'virtue')", "openSurahScholarlyModal(currentSurahNumber, 'reason')", 'setIsSurahModalOpen(true)', "setJuzModalTab('juz')", 'setIsJuzModalOpen(true)', 'hasRedRibbon', 'hasGreenRibbon', 'hasBlueRibbon', 'الفاصل الأحمر محفوظ في هذه الصفحة', 'الفاصل الأخضر محفوظ في هذه الصفحة', 'الفاصل الأزرق محفوظ في هذه الصفحة', 'setIsBookmarksSheetOpen(true)']) {
    assert.ok(mushafPageHeader.includes(token), `mushafPageHeader must carry ${token}`);
  }
  assert.ok(mushafPageFrame.includes("from './mushafPageHeader'"), 'Page frame must import its page header module');
  assert.ok(!mushafPageFrame.includes('TOP HEADER OF EVERY MUSHAF PAGE'), 'Page header must leave the page frame');
  assert.ok(!mushafPageFrame.includes('أشرطة الفواصل الملونة داخل صف الترويسة'), 'Bookmark ribbons must leave the page frame');
  const pageHeaderTree: any = MushafPageHeader(frameProps);
  const pageHeaderEls = walkElements(pageHeaderTree);
  const pageHeaderText = JSON.stringify(pageHeaderTree);
  assert.ok(pageHeaderText.includes('سورة البقرة') && pageHeaderText.includes('الجزء الثالث'), 'Page header must show current surah and juz');
  const pageHeaderCircles = pageHeaderEls.filter((el) => el.type && el.type.name === 'OrnateSurahInfoCircle');
  assert.equal(pageHeaderCircles.length, 2, 'Page header must render both scholarly circles');
  assert.deepEqual(pageHeaderCircles.map((el) => el.props.side), ['right', 'left'], 'Circle (ف) right and circle (س) left as before');
  pageHeaderCircles[0].props.onClick();
  assert.deepEqual(frameCalls.splice(0), [['controls', false], ['scholarly', 2, 'virtue']], 'Circle (ف) must open virtues for the current surah through parent');
  pageHeaderCircles[1].props.onClick();
  assert.deepEqual(frameCalls.splice(0), [['controls', false], ['scholarly', 2, 'reason']], 'Circle (س) must open reasons for the current surah through parent');
  const pageHeaderSurah = pageHeaderEls.find((el) => el.type === 'button' && String(el.props.title).includes('اضغط لفتح فهرس السور'));
  assert.ok(pageHeaderSurah, 'Page header surah button must render');
  let pageHeaderStopped = false;
  pageHeaderSurah.props.onClick({ stopPropagation: () => { pageHeaderStopped = true; } });
  assert.equal(pageHeaderStopped, true, 'Surah button click must stop propagation so it cannot flip the page');
  assert.deepEqual(frameCalls.splice(0), [['controls', false], ['surahModal', true]], 'Surah button must hide controls and open surah index through parent');
  const pageHeaderJuz = pageHeaderEls.find((el) => el.type === 'button' && String(el.props.title).includes('اضغط لفتح فهرس الأجزاء الثلاثين'));
  assert.ok(pageHeaderJuz, 'Page header juz button must render');
  pageHeaderJuz.props.onClick({ stopPropagation: () => {} });
  assert.deepEqual(frameCalls.splice(0), [['controls', false], ['juzTab', 'juz'], ['juzModal', true]], 'Juz button must hide controls, select juz tab, and open index through parent');
  // شريط فاصل غير محفوظ لا يظهر، والمحفوظ وحده يظهر
  // ونقره يفتح ورقة الفواصل في الأب للانتقال لموضعه
  const noRibbonTree: any = MushafPageHeader({ ...frameProps, hasRedRibbon: false, hasGreenRibbon: false, hasBlueRibbon: false });
  assert.ok(!JSON.stringify(noRibbonTree).includes('محفوظ في هذه الصفحة'), 'Unsaved bookmark ribbons must not render');
  const greenOnlyTree: any = MushafPageHeader({ ...frameProps, hasRedRibbon: false, hasGreenRibbon: true, hasBlueRibbon: false });
  const greenOnlyEls = walkElements(greenOnlyTree);
  const greenRibbon = greenOnlyEls.find((el) => el.type === 'button' && el.props.title === 'الفاصل الأخضر محفوظ في هذه الصفحة');
  assert.ok(greenRibbon, 'Saved green ribbon must render');
  assert.ok(!greenOnlyEls.some((el) => el.type === 'button' && String(el.props.title).includes('الأحمر')), 'Unsaved red ribbon must not render beside saved green');
  assert.ok(!greenOnlyEls.some((el) => el.type === 'button' && String(el.props.title).includes('الأزرق')), 'Unsaved blue ribbon must not render beside saved green');
  let ribbonStopped = false;
  greenRibbon.props.onClick({ stopPropagation: () => { ribbonStopped = true; } });
  assert.equal(ribbonStopped, true, 'Ribbon click must stop propagation so it cannot flip the page');
  assert.deepEqual(frameCalls.splice(0), [['controls', false], ['bookmarksSheet', true]], 'Saved ribbon must hide controls and open bookmarks sheet through parent');
  console.log('  \\u2713 Step 24 phase 6 frame decomposition step 3 page header verified.');

  // الخطوة 24 المرحلة السادسة، تفكيك الإطار الخطوة
  // الرابعة: مؤشر تقدم السورة الجانبي ونافذة تفاصيله
  // في mushafSideProgress، نقل حرفي وحساب النسبتين
  // في الأب يمرر أرقاماً جاهزة لا يعاد حسابه
  const mushafSideProgress = readText('src/views/mushafSideProgress.tsx');
  for (const token of ['MushafSideProgress', 'نافذة تفاصيل تقدم السورة', 'goToPage(pNum)', 'markPageAsRecited(currentPage)', 'unmarkPageAsRecited(currentPage)', 'resetSurahRecitedPages(currentSurahNumber)', 'setIsConfirmingProgressReset(true)', 'onPointerDown={(e) => e.stopPropagation()}', 'onTouchStart={(e) => e.stopPropagation()}']) {
    assert.ok(mushafSideProgress.includes(token), `mushafSideProgress must carry ${token}`);
  }
  assert.ok(mushafPageFrame.includes("from './mushafSideProgress'"), 'Page frame must import its side progress module');
  assert.ok(!mushafPageFrame.includes('mushaf-side-progress'), 'Side progress must leave the page frame');
  assert.ok(!mushafPageFrame.includes('نافذة تفاصيل تقدم السورة'), 'Side progress details must leave the page frame');
  assert.ok(!mushafSideProgress.includes('getSurahAudioProgress('), 'Side progress must not recompute percents; parent passes ready numbers');
  const sideTree: any = MushafSideProgress(frameProps);
  const sideEls = walkElements(sideTree);
  const sideText = JSON.stringify(sideTree);
  assert.ok(!byTestId(sideTree, 'mushaf-side-progress'), 'Side line removed decisively; details remain via top bar');
  // نقر صفحة في الشبكة ينقل إليها ويغلق التفاصيل
  const sideGridPage = sideEls.find((el) => el.type === 'button' && String(el.props.title).startsWith('صفحة ٤٣'));
  assert.ok(sideGridPage, 'Details grid must render page 43');
  sideGridPage.props.onClick();
  assert.deepEqual(frameCalls.splice(0), [['go', 43], ['progressDetails', false]], 'Grid page click must navigate and close details');
  // تعليم صفحة مستمعة وإلغاؤه وتصفير بتأكيد، بسجل محلي
  const sideStorage = new Map<string, string>([['ruh_recited_pages_v2', JSON.stringify([42, 43, 100])]]);
  (globalThis as any).localStorage = {
    getItem: (key: string) => sideStorage.get(key) ?? null,
    setItem: (key: string, value: string) => sideStorage.set(key, value),
  };
  const sideUnmark = sideEls.find((el) => el.type === 'button' && JSON.stringify(el.props.children).includes('إلغاء تسجيل الصفحة الحالية'));
  assert.ok(sideUnmark, 'Current recited page must offer unmark');
  sideUnmark.props.onClick();
  assert.deepEqual(JSON.parse(sideStorage.get('ruh_recited_pages_v2') as string), [43, 100], 'Unmark must remove current page from the record');
  const sideMarkTree: any = MushafSideProgress({ ...frameProps, surahAudioProgress: { ...frameProps.surahAudioProgress, recitedPagesList: [43], recitedPagesCount: 1 } });
  const sideMark = walkElements(sideMarkTree).find((el) => el.type === 'button' && JSON.stringify(el.props.children).includes('تسجيل الصفحة الحالية') && !JSON.stringify(el.props.children).includes('إلغاء'));
  assert.ok(sideMark, 'Current unrecited page must offer mark');
  sideMark.props.onClick();
  assert.deepEqual(JSON.parse(sideStorage.get('ruh_recited_pages_v2') as string), [43, 100, 42], 'Mark must add current page to the record');
  const sideReset = sideEls.find((el) => el.type === 'button' && el.props.title === 'تصفير سجل صفحات هذه السورة');
  assert.ok(sideReset, 'Reset button must render');
  sideReset.props.onClick();
  assert.deepEqual(frameCalls.splice(0), [['confirmReset', true]], 'Reset must ask confirmation first');
  const sideConfirmTree: any = MushafSideProgress({ ...frameProps, isConfirmingProgressReset: true });
  const sideConfirm = walkElements(sideConfirmTree).find((el) => el.type === 'button' && el.props.title === 'تأكيد تصفير سجل هذه السورة');
  assert.ok(sideConfirm, 'Reset confirmation must render');
  sideConfirm.props.onClick();
  assert.deepEqual(JSON.parse(sideStorage.get('ruh_recited_pages_v2') as string), [100], 'Confirmed reset must clear only this surah pages');
  assert.deepEqual(frameCalls.splice(0), [['confirmReset', false]], 'Confirmed reset must clear confirmation state');
  const sideDisabledTree: any = MushafSideProgress({ ...frameProps, mushafPrefs: { ...frameProps.mushafPrefs, sideProgressEnabled: false } });
  assert.ok(!JSON.stringify(sideDisabledTree).includes('mushaf-side-progress'), 'Disabled side progress must not render');
  console.log('  \\u2713 Step 24 phase 6 frame decomposition step 4 side progress verified.');

  // الخطوة 24 المرحلة السادسة، تفكيك الإطار الخطوة
  // الخامسة: شريط الأسفل في mushafBottomBar، نقل حرفي
  // وفتح نافذة الانتقال وحالة التسميع وبيانات الحزب
  // والربع في الأب
  const mushafBottomBar = readText('src/views/mushafBottomBar.tsx');
  for (const token of ['MushafBottomBar', 'DEDICATED BOTTOM FOOTER ROW', 'data-no-page-tap="true"', 'mushaf-back-home-btn', 'tarteel-mic-btn', 'MushafPageNumberBadge', 'setIsJumpModalOpen(true)', 'setIsTarteelMode((prev) => !prev)', 'currentHizbQuarterDisplay.quarterFraction', 'currentHizbQuarterDisplay.englishHizbStr', 'currentHizbQuarterDisplay.fullLabel', "setJuzModalTab('hizb')", 'setIsJuzModalOpen(true)', 'goToPage(targetHizb.page, targetHizb.ayah, targetHizb.surah)']) {
    assert.ok(mushafBottomBar.includes(token), `mushafBottomBar must carry ${token}`);
  }
  assert.ok(mushafPageFrame.includes("from './mushafBottomBar'"), 'Page frame must import its bottom bar module');
  assert.ok(!mushafPageFrame.includes('DEDICATED BOTTOM FOOTER ROW'), 'Bottom footer row must leave the page frame');
  assert.ok(!mushafPageFrame.includes('mushaf-back-home-btn'), 'Back button must leave the page frame');
  assert.ok(!mushafPageFrame.includes('tarteel-mic-btn'), 'Tarteel mic button must leave the page frame');
  // شارة رقم الصفحة تفتح نافذة الانتقال عبر الأب
  const bottomTree: any = MushafBottomBar(frameProps);
  const bottomEls = walkElements(bottomTree);
  const bottomBadge = bottomEls.find((el) => el.type && el.type.name === 'MushafPageNumberBadge');
  assert.ok(bottomBadge && bottomBadge.props.page === 42, 'Bottom bar page badge must render for page 42');
  let bottomBadgeStopped = false;
  bottomBadge.props.onClick({ stopPropagation: () => { bottomBadgeStopped = true; } });
  assert.equal(bottomBadgeStopped, true, 'Page badge click stops propagation so it cannot flip the page');
  assert.deepEqual(frameCalls.splice(0), [['controls', false], ['jumpModal', true]], 'Page badge must hide controls and open jump modal through parent');
  // تسمية الحزب والربع صحيحة لصفحات 1 و42 و604 وبداية
  // الحزب 52 صفحة 511، ببيانات الحزب كما يمررها الأب
  const bottomHizbCases: any[] = [
    { page: 1, display: { hizbNum: 1, englishHizbStr: '1', quarterFraction: '', fullLabel: 'الحزب 1', hizbMeta: { hizb: 1, page: 1, surah: 1, ayah: 1, juz: 1 } }, start: { hizb: 1, page: 1, surah: 1, ayah: 1, juz: 1, topPct: 14 } },
    { page: 42, display: frameProps.currentHizbQuarterDisplay, start: frameProps.hizbStartOnPage },
    { page: 604, display: { hizbNum: 60, englishHizbStr: '60', quarterFraction: '3/4', fullLabel: '3/4 الحزب 60', hizbMeta: { hizb: 60, page: 591, surah: 87, ayah: 1, juz: 30 } }, start: null },
    { page: 511, display: { hizbNum: 52, englishHizbStr: '52', quarterFraction: '', fullLabel: 'الحزب 52', hizbMeta: { hizb: 52, page: 511, surah: 48, ayah: 1, juz: 26 } }, start: { hizb: 52, page: 511, surah: 48, ayah: 1, juz: 26, topPct: 14 } },
  ];
  for (const hizbCase of bottomHizbCases) {
    const caseTree: any = MushafBottomBar({ ...frameProps, currentPage: hizbCase.page, currentHizbQuarterDisplay: hizbCase.display, hizbStartOnPage: hizbCase.start });
    const caseEls = walkElements(caseTree);
    const caseBadge = caseEls.find((el) => el.type && el.type.name === 'MushafPageNumberBadge');
    assert.ok(caseBadge && caseBadge.props.page === hizbCase.page, `Page badge must render for page ${hizbCase.page}`);
    const hizbBtn = caseEls.find((el) => el.type === 'button' && el.props['aria-label'] === hizbCase.display.fullLabel);
    assert.ok(hizbBtn, `Hizb badge must render label ${hizbCase.display.fullLabel} on page ${hizbCase.page}`);
    assert.ok(String(hizbBtn.props.title).startsWith(hizbCase.display.fullLabel), 'Hizb badge title must carry its full label');
    const caseText = JSON.stringify(caseTree);
    assert.ok(caseText.includes('الحزب') && caseText.includes(hizbCase.display.englishHizbStr), 'Hizb badge must show hizb number as before');
    if (hizbCase.display.quarterFraction) {
      assert.ok(caseText.includes(hizbCase.display.quarterFraction), 'Quarter fraction must show on page 604');
    }
  }
  // شارة الحزب بعيداً عن بدايته تنقل لبدايته، وعند
  // بدايته بلا آية محددة تفتح فهرس الأحزاب
  const bottomFarTree: any = MushafBottomBar({ ...frameProps, currentPage: 604, currentHizbQuarterDisplay: bottomHizbCases[2].display, hizbStartOnPage: null });
  const bottomFarBtn = walkElements(bottomFarTree).find((el) => el.type === 'button' && el.props['aria-label'] === '3/4 الحزب 60');
  bottomFarBtn.props.onClick({ stopPropagation: () => {} });
  const bottomFarCalls = frameCalls.splice(0);
  assert.deepEqual(bottomFarCalls[0], ['go', 591, 1, 87], 'Hizb badge away from its start must navigate to hizb 60 start');
  assert.ok(String(bottomFarCalls[1][1]).includes('الحزب 60'), 'Hizb navigation toast must name hizb 60');
  const bottomStartTree: any = MushafBottomBar({ ...frameProps, currentPage: 511, currentHizbQuarterDisplay: bottomHizbCases[3].display, hizbStartOnPage: bottomHizbCases[3].start, pageAyahs: [], selectedAyah: null });
  const bottomStartBtn = walkElements(bottomStartTree).find((el) => el.type === 'button' && el.props['aria-label'] === 'الحزب 52');
  bottomStartBtn.props.onClick({ stopPropagation: () => {} });
  assert.deepEqual(frameCalls.splice(0), [['controls', false], ['juzTab', 'hizb'], ['juzModal', true]], 'Hizb 52 badge at its start must open hizb index through parent');
  // زر التسميع يبدل حالته في الاتجاهين عبر الأب،
  // وزر الرجوع يوقف التسميع ثم يرجع
  const bottomMicOff = byTestId(MushafBottomBar(frameProps), 'tarteel-mic-btn');
  assert.equal(bottomMicOff.props['aria-pressed'], false, 'Tarteel mic must start unpressed');
  bottomMicOff.props.onClick({ stopPropagation: () => {} });
  assert.deepEqual(frameCalls.splice(0), [['controls', false], ['ayahSheet', false], ['selectedAyah', null], ['tarteel', true]], 'Tarteel mic must turn tarteel on through parent');
  const bottomOnProps = { ...frameProps, isTarteelMode: true, setIsTarteelMode: (v: any) => frameCalls.push(['tarteel', typeof v === 'function' ? v(true) : v]) };
  const bottomOnTree: any = MushafBottomBar(bottomOnProps);
  const bottomMicOn = byTestId(bottomOnTree, 'tarteel-mic-btn');
  assert.equal(bottomMicOn.props['aria-pressed'], true, 'Tarteel mic must show pressed while tarteel is on');
  assert.equal(bottomMicOn.props['aria-label'], 'إيقاف تدريب الترتيل', 'Tarteel mic label must switch while on');
  bottomMicOn.props.onClick({ stopPropagation: () => {} });
  assert.deepEqual(frameCalls.splice(0), [['tarteel', false]], 'Tarteel mic must turn tarteel off through parent');
  byTestId(bottomOnTree, 'mushaf-back-home-btn').props.onClick({ stopPropagation: () => {} });
  assert.deepEqual(frameCalls.splice(0), [['tarteel', false], ['back']], 'Back button must stop tarteel then go back through parent');
  console.log('  \\u2713 Step 24 phase 6 frame decomposition step 5 bottom bar verified.');



  // الخطوة 24 المرحلة السادسة، سطح الصفحة المرحلة
  // الثانية: طبقة النص العثماني ومقاطع تمييز الآيات في
  // mushafTextHighlightLayers بمكوّنين يستدعى كل منهما
  // في موضعه الحالي حتى لا يتغير ترتيب الطبقات، نقل
  // حرفي والحالة والمقاطع في الأب
  const mushafTextHighlightLayers = readText('src/views/mushafTextHighlightLayers.tsx');
  for (const token of ['MushafTextLayer', 'MushafAyahHighlightSegments', '0ms Instant Progressive', 'data-quran-preserve="true"', 'renderTextWithOrnateMedallions(s.textUthmani, mushafPrefs.tajweedEnabled)', 'MUSHAF_FAST_FALLBACK_FONT', 'EXACT PER-LINE, PER-AYAH BOUNDING SEGMENTS', 'data-verse-key={seg.verseKey}', 'data-ayah-highlight={savedHighlight || undefined}']) {
    assert.ok(mushafTextHighlightLayers.includes(token), `mushafTextHighlightLayers must carry ${token}`);
  }
  assert.ok(mushafPageFrame.includes("from './mushafTextHighlightLayers'"), 'Page frame must import its text/highlight layers module');
  for (const gone of ['0ms Instant Progressive', 'EXACT PER-LINE', 'data-quran-preserve', 'data-verse-key']) {
    assert.ok(!mushafPageFrame.includes(gone), `${gone} must leave the page frame`);
  }
  // ترتيب الطبقات كما كان: النص قبل رسالة الفشل وصورة
  // الصفحة، ومقاطع التمييز بعدهما أخيراً
  const layerOrder = ['<MushafTextLayer', '<MushafLoadErrorLayer', '<MushafPageImage', '<MushafAyahHighlightSegments'].map((t) => mushafPageFrame.indexOf(t));
  assert.ok(layerOrder.every((v, i) => v >= 0 && (i === 0 || v > layerOrder[i - 1])), 'Text layer, load error, page image, highlight segments must keep their layer order');
  // طبقة التجويد: تظهر عند تفعيلها بخمسة عشر سطراً
  // ونصها العثماني وتلوين علاماتها، وتختفي بلا تجويد
  // مع صورة محملة، وفي التسميع، ولصفحة غير الحالية
  const tajweedProps: any = { ...frameProps, showTajweedTextLayer: true, mushafPrefs: { ...frameProps.mushafPrefs, tajweedEnabled: true }, grouped15Lines: new Map([[1, [{ key: '2:253:1', textUthmani: 'قَدْ أَفْلَحَ' }]]]) };
  const tajweedTree: any = MushafTextLayer(tajweedProps);
  const tajweedEls = walkElements(tajweedTree);
  assert.ok(tajweedEls.some((el) => el.props && el.props['data-quran-preserve'] === 'true'), 'Tajweed text layer must render');
  assert.equal(tajweedEls.filter((el) => el.props && el.props.style && el.props.style.height === '6.45%').length, 15, 'Text layer must render fifteen lines');
  assert.ok(JSON.stringify(tajweedTree).includes('#C0392B'), 'Tajweed coloring must mark qalqalah as before');
  assert.ok(tajweedEls.some((el) => el.props && String(el.props.className || '').includes('font-mushaf-uthmani')), 'Ready Uthmani font class must apply');
  const fallbackFontTree: any = MushafTextLayer({ ...tajweedProps, isUthmaniFontReady: false });
  assert.ok(walkElements(fallbackFontTree).some((el) => el.props && el.props.style && el.props.style.fontFamily), 'Fallback font must apply before Uthmani font is ready');
  for (const hiddenProps of [{ ...frameProps }, { ...tajweedProps, isTarteelMode: true }, { ...tajweedProps, pageAyahsPageNum: 41 }]) {
    assert.ok(!JSON.stringify(MushafTextLayer(hiddenProps)).includes('data-quran-preserve'), 'Text layer must stay hidden as before');
  }
  // هيكل التحميل: خمسة عشر خطاً نابضاً بلا نص بديل
  const skeletonTree: any = MushafTextLayer({ ...frameProps, pageImageLoaded: false, pageAyahs: [] });
  const skeletonEls = walkElements(skeletonTree);
  assert.equal(skeletonEls.filter((el) => el.props && String(el.props.className || '').includes('animate-pulse')).length, 15, 'Loading skeleton must render fifteen shimmer lines');
  assert.ok(!JSON.stringify(skeletonTree).includes('آية'), 'Loading skeleton must never show placeholder ayah text');
  // تمييز الآية المحددة والمسموعة: مقطعها وحده بلونه
  // وطبقته، ويختفي بإخفاء التمييز أو في التسميع
  const selectedSeg = walkElements(MushafAyahHighlightSegments(frameProps)).find((el) => el.props && el.props['data-verse-key'] === '2:255');
  assert.ok(selectedSeg, 'Selected/heard ayah segment must render');
  assert.equal(selectedSeg.props.style.backgroundColor, 'var(--theme-ayah-highlight)', 'Selected ayah highlight follows the chosen theme');
  assert.ok(String(selectedSeg.props.className).includes('z-20') && String(selectedSeg.props.className).includes('pointer-events-none'), 'Selected segment layer and pointer behavior as before');
  assert.ok(!JSON.stringify(MushafAyahHighlightSegments({ ...frameProps, isHighlightVisible: false })).includes('data-verse-key'), 'Hidden highlight must not render');
  assert.ok(!JSON.stringify(MushafAyahHighlightSegments({ ...frameProps, isTarteelMode: true })).includes('data-verse-key'), 'Highlight must not render in tarteel mode');
  // الألوان المحفوظة الثلاثة ترسم بمقاطعها وألوانها
  const savedSegsProps: any = {
    ...frameProps,
    isHighlightVisible: false,
    pageLineSegments: [
      { key: 's1', verseKey: '2:253', surahNumber: 2, ayahNumberInSurah: 253, topPct: 1, heightPct: 6, rightPct: 5, widthPct: 90 },
      { key: 's2', verseKey: '2:254', surahNumber: 2, ayahNumberInSurah: 254, topPct: 8, heightPct: 6, rightPct: 5, widthPct: 90 },
      { key: 's3', verseKey: '2:256', surahNumber: 2, ayahNumberInSurah: 256, topPct: 15, heightPct: 6, rightPct: 5, widthPct: 90 },
    ],
    ayahHighlights: { '2:253': { color: 'yellow' }, '2:254': { color: 'green' }, '2:256': { color: 'blue' } },
  };
  const savedSegEls = walkElements(MushafAyahHighlightSegments(savedSegsProps)).filter((el) => el.props && el.props['data-verse-key']);
  assert.deepEqual(savedSegEls.map((el) => el.props['data-ayah-highlight']), ['yellow', 'green', 'blue'], 'Saved highlight colors must render in order');
  assert.deepEqual(savedSegEls.map((el) => el.props.style.backgroundColor), ['rgba(253, 224, 71, 0.48)', 'rgba(52, 211, 153, 0.40)', 'rgba(56, 189, 248, 0.36)'], 'Saved highlight colors as before');
  console.log('  \\u2713 Step 24 phase 6 page surface phase 2 text/highlight layers verified.');

  // الخطوة 24 المرحلة السادسة، سطح الصفحة المرحلة
  // الثالثة: طبقة التسميع ورسالة فشل التحميل في
  // mushafTarteelLoadErrorLayers بمكوّنين يستدعى كل
  // منهما في موضعه الحالي حتى لا يتغير ترتيب الطبقات،
  // نقل حرفي والحالة في الأب
  const mushafTarteelLoadErrorLayers = readText('src/views/mushafTarteelLoadErrorLayers.tsx');
  for (const token of ['MushafTarteelLayer', 'MushafLoadErrorLayer', 'Free Tarteel Recitation Training Mode Overlay', '<TarteelTrainingOverlay', 'pageAyahs={pageAyahsPageNum === currentPage ? pageAyahs : []}', 'isLoadingPage={pageAyahsPageNum !== currentPage || pageAyahs.length === 0}', 'onExit={() => setIsTarteelMode(false)}', 'onGoToPage={(targetPage) => goToPage(targetPage)}', 'mushafLoadError && pageAyahs.length === 0 && (pageImageError || !pageImageLoaded)', 'role="alert"', 'تعذّر تحميل بيانات المصحف حالياً', 'اذكر الله وصلِّ على النبي ﷺ، ثم أعد المحاولة.', 'setMushafLoadError(false)', 'setMushafRetryTick((v) => v + 1)']) {
    assert.ok(mushafTarteelLoadErrorLayers.includes(token), `mushafTarteelLoadErrorLayers must carry ${token}`);
  }
  assert.ok(mushafPageFrame.includes("from './mushafTarteelLoadErrorLayers'"), 'Page frame must import its tarteel/load-error layers module');
  for (const gone of ['Free Tarteel Recitation Training Mode Overlay', '<TarteelTrainingOverlay', 'تعذّر تحميل بيانات المصحف حالياً', 'role="alert"']) {
    assert.ok(!mushafPageFrame.includes(gone), `${gone} must leave the page frame`);
  }
  // ترتيب الطبقات كما كان: التسميع أول أبناء الصندوق
  // قبل النص، ورسالة الفشل بعد النص وقبل الصورة
  // ومقاطع التمييز أخيراً
  const surfaceLayerOrder = ['<MushafTarteelLayer', '<MushafTextLayer', '<MushafLoadErrorLayer', '<MushafPageImage', '<MushafAyahHighlightSegments'].map((t) => mushafPageFrame.indexOf(t));
  assert.ok(surfaceLayerOrder.every((v, i) => v >= 0 && (i === 0 || v > surfaceLayerOrder[i - 1])), 'Tarteel, text, load error, page image, highlight segments must keep their layer order');
  // فتح التسميع وخروجه: المغلق لا يرسم شيئاً، والمفتوح
  // يمرر الصفحة وآياتها وحالة التحميل كما هي، والخروج
  // والانتقال عبر الأب
  assert.ok(!walkElements(MushafTarteelLayer(frameProps)).some((el) => el.type && el.type.name === 'TarteelTrainingOverlay'), 'Closed tarteel layer must not render the overlay');
  const frameTarteel = frameEls.find((el) => el.type && el.type.name === 'MushafTarteelLayer');
  assert.ok(frameTarteel && frameTarteel.props.currentPage === 42 && frameTarteel.props.pageAyahs === frameProps.pageAyahs, 'Page frame must render the tarteel layer component with parent page data');
  const tarteelTree: any = MushafTarteelLayer({ ...frameProps, isTarteelMode: true });
  const tarteelOverlay = walkElements(tarteelTree).find((el) => el.type && el.type.name === 'TarteelTrainingOverlay');
  assert.ok(tarteelOverlay, 'Open tarteel layer must render the training overlay');
  assert.equal(tarteelOverlay.props.currentPage, 42, 'Tarteel overlay must keep the current page');
  assert.equal(tarteelOverlay.props.pageAyahs, frameProps.pageAyahs, 'Tarteel overlay must receive current page ayahs themselves');
  assert.equal(tarteelOverlay.props.isLoadingPage, false, 'Loaded current page must not show tarteel loading');
  assert.equal(tarteelOverlay.props.isDark, false, 'Tarteel overlay must keep the parent theme');
  tarteelOverlay.props.onExit();
  tarteelOverlay.props.onGoToPage(43);
  assert.deepEqual(frameCalls.splice(0), [['tarteel', false], ['go', 43]], 'Tarteel exit and page navigation must call parent handlers');
  const tarteelMismatch = walkElements(MushafTarteelLayer({ ...frameProps, isTarteelMode: true, pageAyahsPageNum: 41 })).find((el) => el.type && el.type.name === 'TarteelTrainingOverlay');
  assert.deepEqual(tarteelMismatch.props.pageAyahs, [], 'Tarteel must not receive another page ayahs while loading');
  assert.equal(tarteelMismatch.props.isLoadingPage, true, 'Tarteel page mismatch must show loading');
  const tarteelEmpty = walkElements(MushafTarteelLayer({ ...frameProps, isTarteelMode: true, pageAyahs: [] })).find((el) => el.type && el.type.name === 'TarteelTrainingOverlay');
  assert.equal(tarteelEmpty.props.isLoadingPage, true, 'Empty tarteel page must show loading');
  // رسالة فشل التحميل: صيغتها المعتمدة حرفياً، ولا
  // تظهر إلا عند خطأ بلا آيات وبلا صورة محملة سليمة،
  // وزرها يوقف الانتشار ويصفر الخطأ ويزيد العداد
  const loadErrorProps: any = { ...frameProps, mushafLoadError: true, pageAyahs: [], pageImageLoaded: false, pageImageError: false };
  const loadErrorTree: any = MushafLoadErrorLayer(loadErrorProps);
  const loadErrorEls = walkElements(loadErrorTree);
  const loadErrorAlert = loadErrorEls.find((el) => el.type === 'div' && el.props.role === 'alert');
  assert.ok(loadErrorAlert, 'Load failure alert must render');
  assert.equal(loadErrorAlert.props.dir, 'rtl', 'Load failure alert direction as before');
  assert.ok(String(loadErrorAlert.props.className).includes('z-30') && loadErrorAlert.props.style.backgroundColor === frameProps.pagePaperColor && loadErrorAlert.props.style.color === frameProps.pageInkColor, 'Load failure layer follows resolved paper and ink');
  assert.ok(JSON.stringify(loadErrorTree).includes('تعذّر تحميل بيانات المصحف حالياً'), 'Approved load failure first line verbatim');
  assert.ok(JSON.stringify(loadErrorTree).includes('اذكر الله وصلِّ على النبي ﷺ، ثم أعد المحاولة.'), 'Approved load failure dhikr line verbatim');
  const loadErrorDark = walkElements(MushafLoadErrorLayer({ ...loadErrorProps, isDark: true })).find((el) => el.type === 'div' && el.props.role === 'alert');
  assert.equal(loadErrorDark.props.style.backgroundColor, frameProps.pagePaperColor, 'Load failure dark layer follows resolved paper');
  assert.ok(walkElements(MushafLoadErrorLayer({ ...loadErrorProps, pageImageLoaded: true, pageImageError: true })).some((el) => el.props && el.props.role === 'alert'), 'Load failure must render when the page image failed');
  for (const hiddenProps of [
    { ...loadErrorProps, mushafLoadError: false },
    { ...loadErrorProps, pageAyahs: frameProps.pageAyahs },
    { ...loadErrorProps, pageImageLoaded: true, pageImageError: false },
  ]) {
    assert.ok(!walkElements(MushafLoadErrorLayer(hiddenProps)).some((el) => el.props && el.props.role === 'alert'), 'Load failure must stay hidden as before');
  }
  const retryCalls: any[] = [];
  const retryTree: any = MushafLoadErrorLayer({
    ...loadErrorProps,
    setMushafLoadError: (v: any) => retryCalls.push(['loadError', v]),
    setMushafRetryTick: (v: any) => retryCalls.push(['retryTick', typeof v === 'function' ? v(41) : v]),
  });
  let retryStopped = false;
  walkElements(retryTree).find((el) => el.type === 'button' && JSON.stringify(el.props.children).includes('إعادة المحاولة')).props.onClick({ stopPropagation: () => { retryStopped = true; } });
  assert.equal(retryStopped, true, 'Retry button must stop propagation');
  assert.deepEqual(retryCalls, [['loadError', false], ['retryTick', 42]], 'Retry must clear error and increment the existing parent tick');
  console.log('  \u2713 Step 24 phase 6 page surface phase 3 tarteel/load-error layers verified.');

  // الخطوة 24 المرحلة السادسة، سطح الصفحة المرحلة
  // الرابعة أخيراً: الغلافان وصندوق الصفحة وصورة
  // الصفحة في mushafPageSurface، والأبناء بترتيب
  // طبقاتهم، ومرجعا الصندوق والصورة من الأب نفسيهما
  const mushafPageSurface = readText('src/views/mushafPageSurface.tsx');
  for (const token of ['MushafPageSurface', 'MushafPageImage', 'MUSHAF PAGE BODY', 'permanently mounted pageBoxRef', 'ref={pageBoxRef}', 'data-testid="mushaf-page-box"', 'now - lastSwipeTimeRef.current < 360', 'now - lastTouchTapTimeRef.current < 480', 'handlePageTapAtClientCoords(e.clientX, e.clientY)', '{children}', 'Authentic King Fahd Complex Madinah Mushaf Page Image', 'ref={pageImgRef}', 'loadedPageImagesCache.add(currentPage)', 'imgEl.src = fallbackImageUrl', 'setPageImageError(true)', 'inkPreset.nightImageFilter', 'inkPreset.dayImageFilter']) {
    assert.ok(mushafPageSurface.includes(token), `mushafPageSurface must carry ${token}`);
  }
  assert.ok(mushafPageFrame.includes("from './mushafPageSurface'"), 'Page frame must import its page surface module');
  for (const gone of ['MUSHAF PAGE BODY', 'mushaf-page-box', 'Authentic King Fahd Complex Madinah Mushaf Page Image', 'loadedPageImagesCache', 'ref={pageBoxRef}', 'ref={pageImgRef}']) {
    assert.ok(!mushafPageFrame.includes(gone), `${gone} must leave the page frame`);
  }
  // الأبناء يمررون كما هم بترتيب طبقاتهم داخل السطح
  const surfaceChildren = frameSurface.props.children;
  assert.deepEqual(
    (Array.isArray(surfaceChildren) ? surfaceChildren : [surfaceChildren]).filter(Boolean).map((el: any) => el.type && el.type.name),
    ['MushafTarteelLayer', 'MushafTextLayer', 'MushafLoadErrorLayer', 'MushafPageImage', 'MushafAyahHighlightSegments'],
    'Surface children must keep their layer order'
  );
  // تركيب الصندوق الدائم: حاضر في كل الحالات بمرجع
  // الأب نفسه وبلا مفتاح متغير ولا شرط تركيب
  assert.ok(!mushafPageSurface.includes('key='), 'Page surface must carry no variable key');
  for (const variantProps of [frameProps, { ...frameProps, isTarteelMode: true }, { ...frameProps, pageImageError: true }, { ...frameProps, showTajweedTextLayer: true }]) {
    const variantBox = byTestId(MushafPageSurface({ ...variantProps, children: null }), 'mushaf-page-box');
    assert.ok(variantBox, 'Page box must stay mounted in every state');
    assert.equal(variantBox.props.ref, frameRefs.pageBoxRef, 'Page box ref must stay the parent ref itself');
    assert.equal(variantBox.key, null, 'Page box must carry no variable key');
  }
  const noFrameBox = byTestId(MushafPageSurface({ ...frameProps, mushafAppearance: { ...frameProps.mushafAppearance, showFrame: false }, children: null }), 'mushaf-page-box');
  assert.equal(noFrameBox.props.style.border, 'none', 'Page box must have no outer frame border by default');
  assert.equal(noFrameBox.props.style.boxShadow, 'none', 'Page box must have no frame shadow by default');
  assert.equal(noFrameBox.props.style.borderRadius, '0px', 'Page box must be square full-width by default');
  // نقر الصندوق: يمرر الإحداثيات للأب، ويتجاهل النقر
  // المصطنع بعد السحب أو اللمس، ولا يعمل في التسميع
  const surfaceBox = byTestId(MushafPageSurface({ ...frameProps, children: null }), 'mushaf-page-box');
  surfaceBox.props.onClick({ clientX: 111, clientY: 222 });
  assert.deepEqual(frameCalls.splice(0), [['pageTap', 111, 222]], 'Surface box click must resolve through parent');
  frameRefs.lastSwipeTimeRef.current = Date.now();
  surfaceBox.props.onClick({ clientX: 111, clientY: 222 });
  frameRefs.lastSwipeTimeRef.current = 0;
  frameRefs.lastTouchTapTimeRef.current = Date.now();
  surfaceBox.props.onClick({ clientX: 111, clientY: 222 });
  frameRefs.lastTouchTapTimeRef.current = 0;
  byTestId(MushafPageSurface({ ...frameProps, isTarteelMode: true, children: null }), 'mushaf-page-box').props.onClick({ clientX: 111, clientY: 222 });
  assert.deepEqual(frameCalls.splice(0), [], 'Synthetic clicks after swipe/touch and tarteel clicks must be ignored as before');
  // صفحات 1 و42 و604 صورة ونصاً، ونقر آية يحلها هي
  // لا غيرها بمقاطع أسطرها
  for (const [page, firstKey] of [[1, '1:1'], [42, '2:253'], [604, '112:1']] as const) {
    const pageAyahsForSurface = logicPageAyahs(page);
    const pageSegs = computePageLineSegments(page, pageAyahsForSurface);
    const grouped = new Map<number, any[]>();
    for (const seg of pageSegs) {
      if (!grouped.has(seg.lineNumber)) grouped.set(seg.lineNumber, []);
      grouped.get(seg.lineNumber)!.push(seg);
    }
    const surfaceTextTree: any = MushafTextLayer({ ...frameProps, currentPage: page, pageAyahsPageNum: page, pageAyahs: pageAyahsForSurface, grouped15Lines: grouped, showTajweedTextLayer: true, mushafPrefs: { ...frameProps.mushafPrefs, tajweedEnabled: true } });
    assert.equal(walkElements(surfaceTextTree).filter((el) => el.props && el.props.style && el.props.style.height === '6.45%').length, 15, `Page ${page} text layer must render fifteen lines`);
    assert.ok(pageSegs.length > 0 && pageSegs.every((seg: any) => seg.textUthmani), `Page ${page} segments must carry their Uthmani text`);
    const urls = getOptimalMushafImageUrl(page);
    assert.deepEqual(urls, { primary: `/mushaf-pages/page${String(page).padStart(3, '0')}.webp`, fallback: `/mushaf-pages/page${String(page).padStart(3, '0')}.webp` }, `Page ${page} local King Fahd Complex image restored`);
    assert.ok(walkElements(MushafPageImage({ ...frameProps, currentPage: page, primaryImageUrl: urls.primary, fallbackImageUrl: urls.fallback })).some((el) => el.type === 'img' && el.props.src === urls.primary), `Page ${page} restored local image must render`);
    // مكوّن الصورة نفسه باقٍ يعمل متى رُفع الحجز برابط صريح
    const explicitImg = walkElements(MushafPageImage({ ...frameProps, currentPage: page, primaryImageUrl: `page${String(page).padStart(3, '0')}.png`, fallbackImageUrl: 'fallback.png' })).find((el) => el.type === 'img');
    assert.ok(explicitImg && explicitImg.props.src.includes(`page${String(page).padStart(3, '0')}.png`), `Page ${page} image component must remain`);
    assert.equal(explicitImg.props.alt, `مصحف المدينة المنورة - صفحة ${page}`, `Page ${page} image alt as before`);
    assert.equal(explicitImg.props.ref, frameRefs.pageImgRef, `Page ${page} image must carry the parent ref itself`);
    const firstHit = findAyahInSegments(pageSegs, pageAyahsForSurface, 100 - (pageSegs[0].rightPct + pageSegs[0].widthPct / 2), pageSegs[0].topPct + pageSegs[0].heightPct / 2);
    assert.equal(firstHit ? `${firstHit.surah.number}:${firstHit.numberInSurah}` : null, firstKey, `Page ${page} tap must hit its first ayah only`);
  }
  // نقر آية بعينها في صفحة 42 يحل البقرة 255 هي لا
  // غيرها، فتفتح ورقتها هي
  const page42Ayahs = logicPageAyahs(42);
  const page42Segs = computePageLineSegments(42, page42Ayahs);
  const seg255 = page42Segs.find((seg: any) => seg.verseKey === '2:255');
  assert.ok(seg255, 'Page 42 must carry a 2:255 segment');
  const hit255 = findAyahInSegments(page42Segs, page42Ayahs, 100 - (seg255.rightPct + seg255.widthPct / 2), seg255.topPct + seg255.heightPct / 2);
  assert.equal(hit255 ? `${hit255.surah.number}:${hit255.numberInSurah}` : null, '2:255', 'Tap on 2:255 segment must resolve 2:255 only');
  // رجوع الصورة للرابط البديل ثم الخطأ، واختفاؤها في
  // التسميع والتجويد وعند الخطأ
  const surfaceImgEl = walkElements(MushafPageImage(frameProps)).find((el) => el.type === 'img');
  const fallbackEl: any = { src: 'page042.png' };
  surfaceImgEl.props.onError({ currentTarget: fallbackEl });
  assert.equal(fallbackEl.src, 'page042-fallback.png', 'Image error must fall back to the fallback url first');
  assert.deepEqual(frameCalls.splice(0), [], 'Fallback switch must not set parent error yet');
  surfaceImgEl.props.onError({ currentTarget: fallbackEl });
  assert.deepEqual(frameCalls.splice(0), [['imageError', true], ['imageLoaded', true]], 'Fallback failure must set parent error and loaded as before');
  for (const hiddenImgProps of [{ ...frameProps, isTarteelMode: true }, { ...frameProps, pageImageError: true }, { ...frameProps, showTajweedTextLayer: true }]) {
    assert.ok(!walkElements(MushafPageImage(hiddenImgProps)).some((el) => el.type === 'img'), 'Page image must stay hidden as before');
  }
  // لا وميض عند القلب: الصورة شفافة حتى تتحمل ثم
  // تظهر بانتقالها، وتحميلها يضيف الصفحة لذاكرة
  // الصور المحملة المفردة
  const loadingImg = walkElements(MushafPageImage({ ...frameProps, pageImageLoaded: false })).find((el) => el.type === 'img');
  assert.ok(String(loadingImg.props.className).includes('opacity-0') && String(loadingImg.props.className).includes('transition-opacity duration-100') && String(loadingImg.props.className).includes('pointer-events-none'), 'Loading image must stay transparent with its transition');
  assert.ok(String(surfaceImgEl.props.className).includes('opacity-100'), 'Loaded image must show as before');
  loadedPageImagesCache.delete(42);
  surfaceImgEl.props.onLoad();
  assert.equal(loadedPageImagesCache.has(42), true, 'Image load must add the page to the single loaded-images cache');
  assert.deepEqual(frameCalls.splice(0), [['imageLoaded', true]], 'Image load must set parent loaded state');
  console.log('  \u2713 Step 24 phase 6 page surface phase 4 page surface/image verified.');

  // الخطوة 24 المرحلة السادسة، خطوة الغلاف أخيراً:
  // عنصر منفذ العرض وحده في mushafPageViewport يستقبل
  // أقسامه أبناءً بترتيبها، ومرجع المنفذ والمعالجات
  // التسعة ومراجع الإيماءات ومستمع اللمس الأصلي
  // وتأثير تصفير اللمس في الأب
  const mushafPageViewport = readText('src/views/mushafPageViewport.tsx');
  for (const token of ['MushafPageViewport', 'MAIN AUTHENTIC MADINAH MUSHAF VIEWPORT', 'ref={viewportRef}', 'data-no-dom-translate="true"', 'onTouchStart={handleTouchStart}', 'onTouchMove={handleTouchMove}', 'onTouchEnd={handleTouchEnd}', 'onTouchCancel={handleTouchCancel}', 'onPointerDown={handlePointerDown}', 'onPointerMove={handlePointerMove}', 'onPointerUp={handlePointerUp}', 'onPointerCancel={handlePointerCancel}', 'onWheel={handleViewportWheel}', "touchAction: 'none'", "overscrollBehavior: 'none'", 'backgroundColor: pagePaperColor', 'env(safe-area-inset-left,0px)', 'env(safe-area-inset-right,0px)', 'pt-[calc(64px+env(safe-area-inset-top,0px))] pb-[calc(68px+env(safe-area-inset-bottom,0px))]', 'pt-[calc(env(safe-area-inset-top,0px)+4px)] pb-[calc(env(safe-area-inset-bottom,0px)+6px)]', '{children}']) {
    assert.ok(mushafPageViewport.includes(token), `mushafPageViewport must carry ${token}`);
  }
  assert.ok(mushafPageFrame.includes("from './mushafPageViewport'"), 'Page frame must import its viewport wrapper module');
  for (const gone of ['MAIN AUTHENTIC MADINAH MUSHAF VIEWPORT', 'ref={viewportRef}', 'onTouchStart={handleTouchStart}', 'onWheel={handleViewportWheel}', "touchAction: 'none'"]) {
    assert.ok(!mushafPageFrame.includes(gone), `${gone} must leave the page frame`);
  }
  // الأقسام أبناء بترتيبها الحالي داخل الغلاف
  const viewportChildren = frameViewportComp.props.children;
  assert.deepEqual(
    (Array.isArray(viewportChildren) ? viewportChildren : [viewportChildren]).filter(Boolean).map((el: any) => el.type && el.type.name),
    ['MushafSideProgress', 'MushafPageHeader', 'AudioResumeBanner', 'MushafPageSurface', 'MushafPlayerBar', 'MushafViewportControls', 'MushafBottomBar'],
    'Viewport children must keep their current order'
  );
  // الحشوات الآمنة ظاهرة ومخفية الأشرطة كما هي،
  // ولون الورق ومنع اللمس الأصلي للمتصفح
  const viewportShown = walkElements(MushafPageViewport({ ...frameProps, isControlsVisible: true, children: null })).find((el) => el.type === 'div');
  assert.ok(String(viewportShown.props.className).includes('pt-[calc(64px+env(safe-area-inset-top,0px))]') && String(viewportShown.props.className).includes('pb-[calc(68px+env(safe-area-inset-bottom,0px))]'), 'Shown-controls safe-area padding as before');
  const viewportHidden = walkElements(MushafPageViewport({ ...frameProps, isControlsVisible: false, children: null })).find((el) => el.type === 'div');
  assert.ok(String(viewportHidden.props.className).includes('pt-[calc(env(safe-area-inset-top,0px)+4px)]') && String(viewportHidden.props.className).includes('pb-[calc(env(safe-area-inset-bottom,0px)+6px)]'), 'Hidden-controls safe-area padding as before');
  assert.equal(viewportShown.props.style.touchAction, 'none', 'Viewport touch action as before');
  assert.equal(viewportShown.props.style.overscrollBehavior, 'none', 'Viewport overscroll as before');
  assert.equal(viewportShown.props.style.backgroundColor, frameProps.pagePaperColor, 'Viewport paper color as before');
  assert.equal(viewportShown.props.ref, frameRefs.viewportRef, 'Viewport div must carry the parent ref itself');
  // قلب بالسحب متتابعاً دون انقطاع: ثلاث دورات لمس
  // كاملة تصل لمعالجات الأب بترتيبها دون فقد
  for (let flip = 0; flip < 3; flip++) {
    viewportShown.props.onTouchStart({ type: 'touchStart' });
    viewportShown.props.onTouchMove({ type: 'touchMove' });
    viewportShown.props.onTouchEnd({ type: 'touchEnd' });
  }
  assert.deepEqual(frameCalls.splice(0).map((c) => c[1]), ['touchStart', 'touchMove', 'touchEnd', 'touchStart', 'touchMove', 'touchEnd', 'touchStart', 'touchMove', 'touchEnd'], 'Sequential swipes must reach parent handlers without interruption');
  // قرص لا يقلب وعجلة تقلب بتراكمها في النمط
  // العمودي ونقر مزدوج في التركيز يبدل الأشرطة وفتح
  // نافذة وإغلاقها بلا حالة لمس عالقة: منطقها في
  // خطاف التنقل والإيماءات كما كان، والغلاف يربطها فقط
  for (const token of ['isPinchGestureRef.current = true', 'if (isPinchGestureRef.current || touchStartX.current === null)', "mushafPrefs.scrollMode !== 'vertical-scroll'", 'wheelAccumRef.current += e.deltaY', 'Math.abs(wheelAccumRef.current) < 60', 'now - lastWheelFlipRef.current < 350', 'nowTap - pending.time < 380', 'Math.hypot(clientX - pending.x, clientY - pending.y) < 56', 'toggleDoubleTapZoom(clientX, clientY)', "el.addEventListener('touchmove', onNativeTouchMove, { passive: false })", 'isLibraryOpen,', 'isBookmarksSheetOpen,', 'isFavoritesModalOpen,', 'isAudioRecitersOpen,', 'isSurahModalOpen,', 'isJuzModalOpen,', 'isJumpModalOpen,', 'isShareDialogOpen,', 'isPlayUntilOpen,', 'isNotesOpen']) {
    assert.ok(mushafNavigationHookText.includes(token), `Navigation/gestures hook must keep gesture logic ${token}`);
  }
  console.log('  \u2713 Step 24 phase 6 viewport wrapper verified.');

  // تصحيح فروق الصفحات الخمس المضمّنة الستة بموافقة نواف
  // الصريحة (2026-12-15): مقابلة الآيات 46 كلها بالمصحف
  // المصدّق، صفر اختلاف متبقٍ بعد تطبيع الترميز الموثق
  // (ترتيب الشدة والحركة بالتفكيك القياسي، التطويل قبل
  // الألف الخنجرية، وعلامة المد في صورتها المفككة)
  const authenticatedQuran = JSON.parse(readText('public/data/quran.json'));
  const normalizeEncoding = (text: string) =>
    text.replace(/\u0640(?=\u0670)/g, '').normalize('NFD');
  let prebundledCount = 0;
  let prebundledExact = 0;
  for (const [page, ayahs] of Object.entries(PREBUNDLED_MUSHAF_PAGES)) {
    for (const ayah of ayahs) {
      prebundledCount += 1;
      const authenticated =
        authenticatedQuran[ayah.surah.number - 1].ayahs[ayah.numberInSurah - 1];
      assert.equal(ayah.juz, authenticated.juz, `Prebundled ${ayah.surah.number}:${ayah.numberInSurah} juz must match authenticated mushaf`);
      assert.equal(Number(page), authenticated.page, `Prebundled ${ayah.surah.number}:${ayah.numberInSurah} page must match authenticated mushaf`);
      if (ayah.text === authenticated.text) prebundledExact += 1;
      assert.equal(
        normalizeEncoding(ayah.text),
        normalizeEncoding(authenticated.text),
        `Prebundled ${ayah.surah.number}:${ayah.numberInSurah} must match authenticated mushaf after documented encoding normalization`
      );
    }
  }
  assert.equal(prebundledCount, 46, 'Prebundled pages must carry 46 ayahs');
  assert.equal(prebundledExact, 1, 'One prebundled ayah matches literally, the rest after encoding normalization');
  console.log('  \u2713 Prebundled pages corrected to authenticated mushaf, zero residual differences.');

  // الخطوة 23: لون شريط المتصفح يتبع السمة والوضع في النظام
  // الموصول، وشريط تبديل السمة ومديرها القديم محذوفان
  const expectedMetaThemeColors: Record<string, [string, string]> = {
    cream: ['#F7F3E8', '#0C1815'],
    rose: ['#F6EEF0', '#171013'],
    blue: ['#ECF2F7', '#0E151C'],
    green: ['#E9F1E2', '#0E1612'],
    purple: ['#F2EFF8', '#14101C'],
    gold: ['#F4EFE2', '#16130E'],
  };
  assert.equal(COLOR_THEMES.length, 6, 'Cream shared theme plus five color themes');
  assert.equal(COLOR_THEMES[0].id, 'cream', 'Cream shared theme is first and default');
  const storage = new Map<string, string>();
  const rootAttributes = new Map<string, string>();
  const rootClasses = new Set<string>();
  type MockMetaThemeColor = {
    attributes: Map<string, string>;
    setAttribute(name: string, value: string): void;
  };
  let metaThemeColor: MockMetaThemeColor | null = null;
  (globalThis as any).localStorage = {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  };
  (globalThis as any).document = {
    documentElement: {
      setAttribute: (name: string, value: string) => rootAttributes.set(name, value),
      classList: {
        toggle: (name: string, force: boolean) => {
          if (force) rootClasses.add(name);
          else rootClasses.delete(name);
        },
      },
    },
    querySelector: (selector: string) =>
      selector === 'meta[name="theme-color"]' ? metaThemeColor : null,
    createElement: () => {
      const attributes = new Map<string, string>();
      return {
        attributes,
        setAttribute(name: string, value: string) {
          attributes.set(name, value);
        },
      };
    },
    head: {
      appendChild: (element: MockMetaThemeColor) => {
        metaThemeColor = element;
      },
    },
  };
  for (const theme of COLOR_THEMES) {
    assert.deepEqual(
      [theme.metaThemeColorLight, theme.metaThemeColorDark],
      expectedMetaThemeColors[theme.id],
      `${theme.id} browser chrome colors must match its light/dark backgrounds`
    );
    for (const isNight of [false, true]) {
      saveColorTheme(theme.id);
      saveNightMode(isNight);
      assert.equal(getSavedColorTheme(), theme.id, `${theme.id} must restore from storage`);
      assert.equal(getSavedNightMode(), isNight, `${theme.id} night mode must restore from storage`);
      applyThemeToDocument(getSavedColorTheme(), getSavedNightMode());
      assert.equal(rootAttributes.get('data-color-theme'), theme.id);
      assert.equal(rootClasses.has('dark'), isNight);
      assert.equal(
        (metaThemeColor as MockMetaThemeColor | null)?.attributes.get('content'),
        isNight ? theme.metaThemeColorDark : theme.metaThemeColorLight,
        `${theme.id} ${isNight ? 'dark' : 'light'} must update meta theme-color`
      );
    }
  }
  assert.equal(
    (metaThemeColor as MockMetaThemeColor | null)?.attributes.get('name'),
    'theme-color',
    'Missing meta theme-color must be created'
  );
  assert.ok(
    mainTsx.indexOf('applyThemeToDocument(getSavedColorTheme(), getSavedNightMode())') <
      mainTsx.indexOf('createRoot('),
    'Saved theme and browser chrome color must apply before React renders'
  );
  for (const gone of ['src/components/ThemeSwitcherBar.tsx', 'src/utils/themeManager.ts']) {
    assert.equal(fs.existsSync(path.join(process.cwd(), gone)), false, `${gone} must be deleted after transfer`);
  }
  console.log('  \u2713 Browser chrome theme color transfer verified.');

  // الخطوة 23: حُذف البحث العربي القديم arabicSearch وحده بعد إثبات
  // تكراره بالمحتوى: تطبيعه هو المرن الموصول نفسه، وبحث القرآن في
  // نطاقه بالبحث الموحد بأرقى منه وبإصلاح الألف الخنجرية، ومقارنة
  // التسميع في محرك الترتيل الحي بأدق منها. ولا يعود عيبه في
  // «الحمد لله رب العالمين» و«الصلاة» ولا نسبة دقته المضللة.
  assert.equal(
    fs.existsSync(path.join(process.cwd(), 'src/utils/arabicSearch.ts')),
    false,
    'Old arabicSearch must be deleted after proving content duplication'
  );
  const unifiedSearchService = fs.readFileSync(
    path.join(process.cwd(), 'src/services/unifiedSearchService.ts'),
    'utf-8'
  );
  for (const token of [
    'normalizeArabicFlexible',
    'normalizeArabicDaggerAlif',
    'searchUnifiedIslamicContent',
  ]) {
    assert.ok(
      unifiedSearchService.includes(token),
      `Connected unified search must remain after arabicSearch deletion: ${token}`
    );
  }
  assert.ok(
    fs.existsSync(path.join(process.cwd(), 'src/utils/tarteelRecitationEngine.ts')),
    'Live tarteel recitation engine must remain after arabicSearch deletion'
  );
  console.log('  \u2713 Old arabicSearch deletion verified.');

  // الخطوة 23: بيانات أرباع الأحزاب الـ240 مصدر محلي موثق
  // معتمد، وبدايات الستين مشتقة منها، وخطأ الحزب 52 مصحح،
  // وشارة الربع من البيانات الدقيقة لا تقديراً نسبياً،
  // وhizbData والدالة المكررة في arabicNumbers محذوفان بعد
  // توحيد واجهة PageHizbInfo واحدة في hizbQuarters.
  assert.equal(HIZB_QUARTERS.length, 240, 'Hizb quarters must total 240 entries');
  assert.deepEqual(
    HIZB_QUARTERS.map((entry) => entry.index),
    Array.from({ length: 240 }, (_, i) => i + 1),
    'Hizb quarter indexes must run 1..240 without gaps'
  );
  assert.ok(
    HIZB_QUARTERS.every(
      (entry, i) =>
        entry.hizb === Math.floor(i / 4) + 1 &&
        entry.quarter === (i % 4) + 1 &&
        entry.juz === Math.ceil(entry.hizb / 2) &&
        entry.page >= 1 &&
        entry.page <= 604 &&
        (i === 0 || entry.page >= HIZB_QUARTERS[i - 1].page)
    ),
    'Every hizb quarter must carry consistent juz/hizb/quarter and monotonic page'
  );
  const hizbQuartersData = readText('src/data/hizb-quarters.ts');
  assert.equal(
    hizbQuartersData.includes('surahName'),
    false,
    'Surah names must not be stored duplicated in hizb quarters data'
  );
  assert.equal(
    hizbQuartersData.includes('snippet'),
    false,
    'Ayah snippets must not be stored duplicated in hizb quarters data'
  );
  assert.equal(MUSHAF_60_HIZBS.length, 60, 'Derived hizb starts must total 60');
  assert.deepEqual(
    MUSHAF_60_HIZBS[51],
    { hizb: 52, page: 511, surah: 48, ayah: 1, juz: 26 },
    'Hizb 52 must start at Al-Fath 1 page 511, not Al-Fath 18 page 513'
  );
  assert.deepEqual(
    getQuartersForHizb(52).map((entry) => [entry.quarter, entry.surahNumber, entry.ayahNumber, entry.page]),
    [
      [1, 48, 1, 511],
      [2, 48, 18, 513],
      [3, 49, 14, 517],
      [4, 50, 27, 519],
    ],
    'Hizb 52 quarters must come from the documented quarters data'
  );
  for (const [page, hizb, quarter, fraction] of [
    [510, 51, 4, '3/4'],
    [511, 52, 1, null],
    [512, 52, 1, null],
    [513, 52, 2, '1/4'],
    [514, 52, 2, '1/4'],
  ] as const) {
    const info = getPageHizbInfo(page);
    assert.equal(info.hizb, hizb, `Page ${page} must belong to hizb ${hizb}`);
    assert.equal(info.quarter, quarter, `Page ${page} must be quarter ${quarter}`);
    assert.equal(info.quarterFraction, fraction, `Page ${page} quarter fraction must be exact, not estimated`);
  }
  assert.equal(getPageHizbInfo(511).startsOnThisPage, true, 'Hizb 52 starts on page 511');
  assert.equal(getPageHizbInfo(512).startsOnThisPage, false, 'No quarter starts on page 512');
  assert.equal(
    resolveHizbQuarterSurahName(HIZB_QUARTERS[204], [{ number: 48, name: 'الفتح' }]),
    'الفتح',
    'Quarter surah name must derive by surah number when needed'
  );
  assert.equal(
    deriveHizbQuarterSnippet('۞ إِنَّا فَتَحْنَا لَكَ فَتْحًۭا مُّبِينًۭا'),
    'إِنَّا فَتَحْنَا لَكَ فَتْحًۭا مُّبِينًۭا',
    'Quarter snippet must derive from authenticated ayah text when needed'
  );
  assert.ok(
    mushafView.includes('getPageHizbInfo(currentPage)'),
    'Quarter badge fallback must read exact local quarters data'
  );
  assert.equal(
    mushafView.includes('approxRem'),
    false,
    'Proportional quarter estimate must be gone from MushafView'
  );
  assert.equal(
    mushafView.includes('{ hizb: 52, page: 513'),
    false,
    'Wrong handwritten hizb 52 start must be gone from MushafView'
  );
  assert.equal(
    fs.existsSync(path.join(process.cwd(), 'src/utils/hizbData.ts')),
    false,
    'Old hizbData must be deleted after unifying one interface'
  );
  const arabicNumbers = readText('src/utils/arabicNumbers.ts');
  for (const token of ['PageHizbInfo', 'getPageHizbInfo', 'getQuarterArabicLabel', 'hizb-quarters']) {
    assert.equal(
      arabicNumbers.includes(token),
      false,
      `Duplicate hizb interface/function must be gone from arabicNumbers: ${token}`
    );
  }
  console.log('  \u2713 Documented hizb quarters and hizb 52 correction verified.');


  // الخطوة 23: نُقلت خمسة أحاديث فريدة من hadiths.ts غير
  // الموصول إلى المختارات المشروحة فصارت 39، ثم حُذف الملف
  // ونوع HadithItem اليتيم دون حذف حديث صحيح مشروح
  console.log('Test: Verifying five transferred hadiths in selections, search and share cards...');
  assert.equal(CANONICAL_HADITHS.length, 39, 'Explained selections must total 39 hadiths after transfer');
  assert.equal(new Set(CANONICAL_HADITHS.map((h) => h.id)).size, 39, 'Selection hadith ids must be unique');
  const transferred = [
    ['tirmidhi-best-character', 2018, 'معالي الأخلاق', 'حسن غريب'],
    ['bukhari-love-for-brother', 13, 'من الإيمان أن يحب لأخيه', 'مسلم (45)'],
    ['bukhari-mother-companionship', 5971, 'من أحق الناس بحسن الصحبة', 'مسلم (2548)'],
    ['bukhari-affliction-expiation', 5641, 'كفارة المرض', 'مسلم (2573)'],
    ['bukhari-shield-fire', 6563, 'صفة الجنة والنار', 'مسلم (1016)'],
  ] as const;
  const sixTopics = ['عقيدة وإيمان', 'عبادات', 'معاملات', 'أخلاق وآداب', 'دعاء وذكر', 'شمائل ونبوة'];
  for (const [id, number, chapterPart, takhrijPart] of transferred) {
    const h = CANONICAL_HADITHS.find((x) => x.id === id);
    assert.ok(h, `Transferred hadith must exist in selections: ${id}`);
    assert.equal(h.hadithNumber, number, `${id} must carry its standard hadith number`);
    assert.ok(h.chapter.includes(chapterPart), `${id} must carry its chapter`);
    assert.ok(h.takhrij.includes(takhrijPart), `${id} takhrij must carry standard numbers/grading note`);
    assert.ok(h.grading.length > 0 && h.explanation.length > 0 && h.benefits.length > 0, `${id} must carry grading, explanation and benefits`);
    assert.ok(sixTopics.includes(h.topic), `${id} topic must be one of the six existing topics`);
  }
  const bestCharacter = CANONICAL_HADITHS.find((h) => h.id === 'tirmidhi-best-character')!;
  assert.ok(bestCharacter.matn.includes('وَالْمُتَفَيْهِقُونَ'), 'Best-character hadith must keep the word missing from the licensed pack');
  assert.ok(bestCharacter.matn.includes('الْمُتَكَبِّرُونَ'), 'Best-character hadith must be complete with its second half');
  assert.ok(bestCharacter.takhrij.includes('صححه الألباني في صحيح الترمذي'), 'Best-character grading disagreement must stay visible');
  const affliction = CANONICAL_HADITHS.find((h) => h.id === 'bukhari-affliction-expiation')!;
  assert.equal(affliction.explanation.includes('الصابر المحتسب'), false, 'Affliction explanation must not add unquoted wording to the text');
  assert.equal(affliction.explanation.includes('ترفع الدرجات'), false, 'Affliction explanation must stay on the expiation wording of the text');
  assert.equal(
    fs.existsSync(path.join(process.cwd(), 'src/data/hadiths.ts')),
    false,
    'Old hadiths.ts must be deleted after transferring its five unique hadiths'
  );
  assert.equal(
    readText('src/types/quran.ts').includes('HadithItem'),
    false,
    'Orphan HadithItem type must be deleted with hadiths.ts'
  );
  const libraryCenter = readText('src/components/IslamicLibraryCenter.tsx');
  assert.ok(libraryCenter.includes('CANONICAL_HADITHS.filter'), 'Hadith tab must read the selections including the five');
  assert.ok(libraryCenter.includes('الكل ({CANONICAL_HADITHS.length})'), 'Hadith tab count must follow the 39 selections dynamically');
  assert.ok(readText('src/components/UnifiedSearchModal.tsx').includes('39 حديثاً'), 'Search scope statement must declare 39 selected hadiths');
  const hadithCards = buildHadithCardItems();
  assert.equal(hadithCards.length, 39, 'Share studio must build a card for each of the 39 selections');
  for (const [id] of transferred) {
    assert.ok(hadithCards.some((c) => c.id === `hadith-${id}`), `Share card must exist for transferred hadith: ${id}`);
  }
  for (const [query, id] of [
    ['المتفيهقون', 'tirmidhi-best-character'],
    ['لا يؤمن أحدكم حتى يحب لأخيه', 'bukhari-love-for-brother'],
    ['أحق الناس بحسن صحابتي', 'bukhari-mother-companionship'],
    ['الشوكة يشاكها', 'bukhari-affliction-expiation'],
    ['بشق تمرة', 'bukhari-shield-fire'],
  ] as const) {
    const found = await searchUnifiedIslamicContent(query, { domain: 'hadith' });
    assert.ok(
      found.results.some((r) => r.id === `hadith_${id}`),
      `Unified search must find transferred hadith ${id} by: ${query}`
    );
  }
  console.log('  ✓ Five transferred hadiths verified in selections, search and share cards.');


  // الخطوة 23: الدفعة الآمنة المعدّلة من الكود الميت داخل
  // الملفات الحية بعد إعادة فحص معمقة عنصراً عنصراً: 18 غير
  // مستعملة و32 صدراً ميتاً صرفاً وبقيتا قالب خاملتان، دون
  // مساس بالخمسة الخارجة من الدفعة أو بقايا المنصة أو
  // القرارات المعلنة أو أيقونات مرحلة UI/UX
  console.log('Test: Verifying revised safe dead-code batch removal...');
  const deadBatchAbsences: Record<string, string[]> = {
    'src/App.tsx': ['buildPrayerDate', 'dayDate'],
    'src/types/index.ts': ['ViewType', 'Language', 'interface Ayah', 'FeelingCategory', 'PrayerTimeData', 'KhatmaPlan', 'QuizQuestion', 'DhikrCampaign', 'KidStory'],
    'src/types/quran.ts': ['PageMeta', 'JuzMeta', 'PageTafsirItem'],
    'src/data/quranLinguistics.ts': ['fetchClassicalTafsir('],
    'src/data/recitersData.ts': ['LIBRARY_AUDIT_REPORT'],
    'src/services/roohHadithService.ts': ['REPO_SLUG_TO_BOOK_ID', 'isBookCachedInMemory'],
    'src/services/licensedHadithService.ts': ['isLicensedHadithPackDownloaded'],
    'src/utils/apiBase.ts': ['formatCountLtr'],
    'src/utils/arabicNumbers.ts': ['JUZ_NAMES', 'CLEAN_JUZ_NAMES', 'getJuzName', 'getCleanJuzName', 'stripArabicDiacritics'],
    'src/utils/ayahHighlights.ts': ['getAyahHighlightColor', 'getAyahHighlightStyleClasses'],
    'src/utils/downloadManager.ts': ['getDownloadItems'],
    'src/utils/pageAyahs.ts': ['getAyahsForPageSync'],
    'src/utils/quranDataProvider.ts': ['getQuranLoadState', 'getQuranLoadError', 'isQuranDataLoaded', 'getQuranDataSync'],
    'src/utils/quranStorage.ts': ['isPageBookmarked'],
    'src/utils/surahProgress.ts': ['getSurahProgress', 'SurahProgressInfo'],
    'src/utils/adhanManager.ts': ['isAdhanPlaying'],
    'package.json': ['server.js'],
    'vite.config.ts': ["alias:"],
    'tsconfig.json': ['experimentalDecorators', '"@/*"'],
  };
  for (const [file, tokens] of Object.entries(deadBatchAbsences)) {
    const text = readText(file);
    for (const token of tokens) {
      assert.equal(text.includes(token), false, `Safe dead-code batch token must be gone from ${file}: ${token}`);
    }
  }
  // البدائل الحية والعناصر الخارجة من الدفعة باقية كما هي
  const deadBatchSurvivors: Record<string, string[]> = {
    'src/data/quranLinguistics.ts': ['fetchClassicalTafsirResult'],
    'src/services/roohHadithService.ts': ['BOOK_ID_TO_REPO_SLUG'],
    'src/utils/downloadManager.ts': ['getDownloadedItems', 'getOfflinePackStatuses'],
    'src/utils/pageAyahs.ts': ['getAyahsForPage'],
    'src/utils/quranDataProvider.ts': ['getUnifiedQuranData'],
    'src/data/surahVirtuesAndReasonsDb.ts': ['saveAllSurahScholarlyRecords'],
    'src/utils/prayerTimes.ts': ['ADHAN_VOICES'],
    'src/utils/quranLexicon.ts': ['getWordMeaning'],
    'src/utils/tarteelRecitationEngine.ts': ['getLastTarteelPage'],
    'src/utils/hizbQuarters.ts': ['getQuartersForJuz'],
    'src/components/IslamicIcons.tsx': ['IslamicFrame'],
  };
  for (const [file, tokens] of Object.entries(deadBatchSurvivors)) {
    const text = readText(file);
    for (const token of tokens) {
      assert.ok(text.includes(token), `Live alternative / excluded item must remain in ${file}: ${token}`);
    }
  }
  // بقايا المنصة الثلاثة حُذفت لاحقاً بقرار واعٍ؛ تأكيد
  // غيابها المفصل في قسمها أدناه
  assert.equal(fs.existsSync(path.join(ROOT, 'metadata.json')), false, 'AI Studio metadata.json removed by conscious decision');
  assert.equal(fs.existsSync(path.join(ROOT, '.env.example')), false, '.env.example removed by conscious decision');
  console.log('  ✓ Revised safe dead-code batch removal verified.');

  // الخطوة 23: وصل نافذة فضل السورة وسبب نزولها بمدخل
  // ظاهر في المصحف: دائرتا (ف) و(س) بجوار اسم السورة في
  // الإطار العلوي تفتحان النافذة الموثقة للسورة الحالية
  console.log('Test: Verifying surah virtues/reasons modal entry in Mushaf...');
  const mushafViewText = readText('src/views/MushafView.tsx');
  const mushafPageHeaderText = readText('src/views/mushafPageHeader.tsx');
  assert.ok(mushafPageHeaderText.includes('<OrnateSurahInfoCircle'), 'Mushaf header must render the ornate surah info circles');
  assert.ok(mushafPageHeaderText.includes("openSurahScholarlyModal(currentSurahNumber, 'virtue')"), 'Circle (ف) must open virtues for the current surah');
  assert.ok(mushafPageHeaderText.includes("openSurahScholarlyModal(currentSurahNumber, 'reason')"), 'Circle (س) must open reasons for the current surah');
  assert.ok(mushafViewText.includes('<SurahScholarlyModal'), 'Scholarly modal must stay mounted in Mushaf');
  const scholarlyModalText = readText('src/components/SurahScholarlyModal.tsx');
  assert.ok(scholarlyModalText.includes("e.key === 'Escape'"), 'Scholarly modal must close on Escape returning to Mushaf');
  assert.ok(scholarlyModalText.includes('record.grade') && scholarlyModalText.includes('record.sourceBook') && scholarlyModalText.includes('record.note'), 'Modal must keep showing grade, source and note as documented');
  // سورة لها فضل وسبب: الكهف 18 بسجل صحيح في كل تبويب
  // وتنبيه تصحيح العزو باقٍ في سجل السبب
  const kahfVirtue = getApprovedSurahScholarlyRecords(18, 'virtue');
  const kahfReason = getApprovedSurahScholarlyRecords(18, 'reason');
  assert.equal(kahfVirtue.length, 1, 'Al-Kahf must have one approved virtue record');
  assert.equal(kahfReason.length, 1, 'Al-Kahf must have one approved reason record');
  assert.ok(kahfVirtue[0].sourceBook.includes('مسلم') && kahfVirtue[0].grade === 'صحيح', 'Al-Kahf virtue keeps its source and grade');
  assert.ok(Boolean(kahfReason[0].note), 'Al-Kahf reason keeps its attribution-correction note');
  // سورة بلا سجل: الأنعام 6 صفر في التبويبين والعبارة
  // العلمية الصادقة هي المعروضة لا نص مختلق
  assert.equal(getApprovedSurahScholarlyRecords(6, 'virtue').length, 0, 'Al-Anam has no approved virtue record');
  assert.equal(getApprovedSurahScholarlyRecords(6, 'reason').length, 0, 'Al-Anam has no approved reason record');
  assert.ok(scholarlyModalText.includes('NO_AUTHENTIC_VIRTUE_MESSAGE') && scholarlyModalText.includes('NO_AUTHENTIC_REASON_MESSAGE'), 'Empty state must show the honest no-authentic-record messages');
  assert.ok(NO_AUTHENTIC_VIRTUE_MESSAGE.includes('لم يثبت') && NO_AUTHENTIC_REASON_MESSAGE.includes('لم يثبت'), 'Honest messages unchanged');
  console.log('  ✓ Surah virtues/reasons entry verified for documented and undocumented surahs.');

  // الخطوة 23: مزامنة القراء الحية مضبوطة بزر تحديث في
  // ورقة القراء؛ الجديد روايته غير مؤكدة وبلده غير محدد
  // وحارس السورة يعمل له والفشل صريح بلا مساس بالكتالوج
  console.log('Test: Verifying controlled live reciters sync...');
  const recitersDataText = readText('src/data/recitersData.ts');
  const recitersSheetText = readText('src/components/AudioRecitersBottomSheet.tsx');
  assert.ok(recitersSheetText.includes('تحديث القراء من MP3Quran.net'), 'Update button must be visible in reciters sheet');
  assert.ok(recitersSheetText.includes('syncRecitersFromMp3QuranApi()'), 'Button must call the controlled sync');
  assert.ok(recitersSheetText.includes("role={syncMessage.kind === 'error' ? 'alert' : 'status'}"), 'Sync failure/success must be announced explicitly');
  assert.ok(recitersSheetText.includes('رواية غير مؤكدة بعد'), 'Unconfirmed riwayah badge must show in the list');
  assert.ok(recitersDataText.includes("riwayahId: 'unconfirmed'"), 'Synced reciter must not be attributed to Hafs by default');
  assert.ok(recitersDataText.includes('UNCONFIRMED_RIWAYAH_LABEL'), 'Unconfirmed riwayah label must be declared');
  assert.ok(recitersDataText.includes("country: 'غير محدد'"), 'Synced reciter country stays honestly unspecified');
  assert.ok(recitersDataText.includes('parseApiSurahList(m.surah_list)'), 'Surah guard list comes from the source surah_list');
  assert.ok(recitersDataText.includes('isTrustedMp3QuranServer(v.server)') && recitersDataText.includes('isTrustedMp3QuranServer(r.server)'), 'Only trusted MP3Quran servers merge');
  assert.ok(recitersDataText.includes('لم يتغير الكتالوج الحالي'), 'Fetch failure must state the catalog is untouched');
  assert.ok(recitersDataText.includes('RECITERS_LIST.push(...added)'), 'New reciters merge into the live catalog itself');
  assert.equal(recitersDataText.includes("schoolId: 'asim'"), false, 'Old default Hafs attribution for synced reciters must be gone');
  // إضافات لا بدائل: مسار MP3Quran خيار بجانب الحالي،
  // وEveryAyah باقٍ، وغياب التوقيتات يرجع معلناً لا صامتاً
  assert.ok(recitersSheetText.includes('data-testid="recitation-route-mp3quran"'), 'MP3Quran addition route must be visible in reciters sheet');
  assert.ok(recitersSheetText.includes('الإضافة بجانب الحالي لا بديل عنه'), 'Route addition must state it replaces nothing');
  assert.ok(recitersDataText.includes("export type RecitationRoute = 'current' | 'mp3quran-addition'"), 'Recitation route type must keep current route');
  assert.ok(recitersDataText.includes('everyayah.com/data/'), 'EveryAyah route must remain');
  const mushafAudioRouteText = readText('src/views/useMushafAudio.ts');
  assert.ok(mushafAudioRouteText.includes('getMp3QuranSurahAudioUrl'), 'Mushaf audio must route the MP3Quran addition');
  assert.ok(mushafAudioRouteText.includes('فبقي المسار الحالي كما هو'), 'Missing MP3Quran timings must fall back announced');
  const routeModule = await import('../src/data/recitersData');
  const routeStore: Record<string, string> = {};
  (globalThis as any).localStorage = {
    getItem: (key: string) => routeStore[key] ?? null,
    setItem: (key: string, value: string) => { routeStore[key] = String(value); },
    removeItem: (key: string) => { delete routeStore[key]; },
  };
  assert.equal(routeModule.getRecitationRoute(), 'current', 'Current route remains the default');
  routeModule.setRecitationRoute('mp3quran-addition');
  assert.equal(routeModule.getRecitationRoute(), 'mp3quran-addition', 'MP3Quran addition route persists when chosen');
  assert.ok(routeModule.RECITERS_LIST.length >= 245, 'No reciter deleted by route addition');
  assert.ok(routeModule.RECITERS_LIST.some((r: any) => r.everyAyahFolder), 'EveryAyah reciters remain');
  // إصلاح المصحف الافتراضي (فحص ما قبل الدمج 2026-12-17):
  // لا mushafs[0] جزئي يحجب قارئاً له كامل 114، وحفص
  // الكامل هو الافتراضي حيث وجد، وقراء EveryAyah روايتهم
  // ومسار MP3Quran عندهم حفص لا رواية أول مصحف بالكتالوج
  const partialFirstReciters = routeModule.FULL_RECITERS_CATALOG.filter(
    (rec: any) => rec.mushafs[0].surahTotal < 114 && rec.mushafs.some((m: any) => m.surahTotal >= 114)
  );
  assert.equal(partialFirstReciters.length, 8, 'Eight partial-first reciters with a complete mushaf in catalog');
  for (const rec of partialFirstReciters) {
    const listed: any = routeModule.RECITERS_LIST.find((r: any) => r.id === rec.id);
    assert.equal(listed.surahNumbers.length, 114, `${rec.name} default mushaf must be complete 114, not partial first`);
  }
  for (const rec of routeModule.FULL_RECITERS_CATALOG) {
    if (rec.mushafs.some((m: any) => m.rawiId === 'hafs' && m.surahTotal >= 114)) {
      const listed: any = routeModule.RECITERS_LIST.find((r: any) => r.id === rec.id);
      assert.equal(listed.riwayahId, 'hafs', `${rec.name} with complete Hafs must default to Hafs`);
      assert.equal(listed.surahNumbers.length, 114, `${rec.name} default Hafs must be complete`);
    }
  }
  const everyAyahReciters = routeModule.RECITERS_LIST.filter((r: any) => r.everyAyahFolder);
  assert.equal(everyAyahReciters.length, 20, 'Twenty EveryAyah reciters remain');
  assert.ok(
    everyAyahReciters.every((r: any) => r.riwayahId === 'hafs' && r.surahNumbers.length === 114),
    'Every EveryAyah reciter must be labelled Hafs complete, matching ayah files'
  );
  for (const [reciterName, server, ayahUrl] of [
    ['مشاري العفاسي', 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/', 'https://everyayah.com/data/Alafasy_128kbps/002008.mp3'],
    ['محمود خليل الحصري', 'https://cdn.mp3quran.net/audio/mahmoud-husary/r1/', 'https://everyayah.com/data/Husary_128kbps/002008.mp3'],
    ['علي بن عبدالرحمن الحذيفي', 'https://cdn.mp3quran.net/audio/ali-hudhaifi/r1/', 'https://everyayah.com/data/Hudhaify_128kbps/002008.mp3'],
  ] as const) {
    const listed: any = routeModule.RECITERS_LIST.find((r: any) => r.name === reciterName);
    assert.equal(listed.riwayahName, 'حفص عن عاصم - مرتل', `${reciterName} riwayah label must be Hafs murattal`);
    assert.equal(listed.server, server, `${reciterName} MP3Quran path must be the Hafs server`);
    assert.equal(routeModule.getMp3QuranSurahAudioUrl(listed, 2), `${server}002.mp3`, `${reciterName} Al-Baqarah must stream from Hafs MP3Quran`);
    assert.equal(routeModule.getReciterAyahOrSurahAudioUrl(listed, 2, 8), ayahUrl, `${reciterName} ayah file must remain EveryAyah`);
  }
  const rashid: any = routeModule.RECITERS_LIST.find((r: any) => r.name === 'رشيد بلعالية');
  assert.equal(rashid.riwayahId, 'warsh', 'Reciter without complete Hafs defaults to his complete Warsh, not partial Hafs');
  assert.equal(rashid.surahNumbers.length, 114, 'Rashid default must be complete 114');
  // المزامنة الحية: أول مصحف جزئي لا يحجب كاملاً بعده،
  // والرواية تبقى غير مؤكدة رغم اختيار الكامل
  const syncResult = await routeModule.syncRecitersFromMp3QuranApi(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      reciters: [{
        id: 999001,
        name: 'قارئ اختبار المزامنة الكامل',
        letter: 'ق',
        moshaf: [
          { id: 1, name: 'تسجيل جزئي - مرتل', server: 'https://cdn.mp3quran.net/audio/sync-test/r2/', surah_list: '1,2,3' },
          { id: 2, name: 'مصحف كامل - مرتل', server: 'https://cdn.mp3quran.net/audio/sync-test/r1/', surah_list: Array.from({ length: 114 }, (_, i) => i + 1).join(',') },
        ],
      }],
    }),
  }) as any);
  assert.equal(syncResult.addedCount, 1, 'Synced test reciter must be added once');
  assert.equal(syncResult.added[0]!.surahNumbers!.length, 114, 'Synced reciter must default to complete mushaf, not partial first');
  assert.equal(syncResult.added[0].server, 'https://cdn.mp3quran.net/audio/sync-test/r1/', 'Synced complete server must be chosen');
  assert.equal(syncResult.added[0].riwayahId, 'unconfirmed', 'Synced riwayah stays unconfirmed despite complete choice');
  console.log('  \u2713 Controlled live reciters sync verified.');

  // الخطوة 23: نقر كلمة من الآية لفتح معجمها مع إلغاء
  // التخمين؛ معنى موثق بمصدره أو إعلان صريح بغيابه
  console.log('Test: Verifying word lexicon tap without guessing...');
  const lexiconText = readText('src/utils/quranLexicon.ts');
  assert.equal(lexiconText.includes('extractArabicRoot'), false, 'Root extraction guessing must be gone');
  assert.equal(lexiconText.includes('مشتقة من أصل الجذر'), false, 'Invented root meaning must be gone');
  assert.equal(lexiconText.includes('clean.includes(key)'), false, 'Loose substring matching must be gone');
  const documentedWord = await getWordMeaning('رَيْبَ', 2, 2, 'البقرة');
  assert.ok(documentedWord, 'Documented word ريب must resolve');
  assert.ok(documentedWord.meaning.includes('الشَّكُّ'), 'Documented meaning shown as recorded');
  assert.ok(documentedWord.source && documentedWord.source.includes('للراغب الأصفهاني'), 'Meaning carries its documented source');
  const undocumentedWord = await getWordMeaning('ٱلْحَمْدُ', 1, 2, 'الفاتحة');
  assert.equal(undocumentedWord, null, 'Undocumented word must not get an invented meaning');
  assert.ok(NO_DOCUMENTED_WORD_MEANING_MESSAGE.includes('لا معنى موثقاً'), 'Absence announced explicitly');
  assert.ok(mushafAyahSheet.includes('معجم كلمة من الآية'), 'Word lexicon card must be in ayah sheet');
  assert.ok(mushafAyahSheet.includes('openWordLexicon(word)'), 'Tapping a word opens its lexicon');
  assert.ok(mushafViewText.includes('NO_DOCUMENTED_WORD_MEANING_MESSAGE'), 'Explicit absence message rendered in Mushaf');
  assert.ok(mushafViewText.includes('wordLexicon.entry.source'), 'Source rendered with the meaning');
  console.log('  \u2713 Word lexicon tap verified for documented and undocumented words.');

  // الخطوة 23: حذف النص القرآني المكرر الناقص بوعي؛
  // سوره الخمس كاملة في المصحف المصدّق
  console.log('Test: Verifying conscious removal of partial duplicated Quran text...');
  const quranDataText = readText('src/data/quranData.ts');
  assert.equal(quranDataText.includes('FAMOUS_SURAHS_OFFLINE'), false, 'Partial duplicated Quran text must be gone');
  const certifiedQuran = JSON.parse(readText('public/data/quran.json'));
  assert.equal(certifiedQuran.length, 114, 'Certified Quran must hold 114 surahs');
  assert.equal(certifiedQuran.reduce((sum: number, s: any) => sum + s.ayahs.length, 0), 6236, 'Certified Quran must hold 6236 ayahs');
  for (const [surahNumber, ayahCount] of [[1, 7], [67, 30], [112, 4], [113, 5], [114, 6]] as const) {
    const surah = certifiedQuran.find((item: any) => item.number === surahNumber);
    assert.equal(surah.ayahs.length, ayahCount, `Surah ${surahNumber} must be complete in certified Quran`);
    assert.equal(surah.ayahs[surah.ayahs.length - 1].number, ayahCount, `Surah ${surahNumber} must end at its last ayah`);
  }
  console.log('  \u2713 Partial duplicated Quran text removed; its surahs complete in certified Quran.');

  // الخطوة 23: وصل مفضلة وعلامات المكتبة بواجهتها؛
  // أذكار وسيرة ومعجم بمصدر تخزين واحد، وقائمة تفتح
  // العنصر، دون مساس بالمفضلة الموحدة للأحاديث والقراء
  console.log('Test: Verifying library favorites/bookmarks wiring...');
  const libraryCenterText = readText('src/components/IslamicLibraryCenter.tsx');
  assert.ok(libraryCenterText.includes("id: 'favorites'"), 'Library favorites tab must exist');
  assert.ok(libraryCenterText.includes('مفضلة المكتبة'), 'Library favorites list must be labeled');
  assert.ok(libraryCenterText.includes('renderLibraryFavoriteButton({'), 'Favorite button must render on library items');
  assert.ok(libraryCenterText.includes("domain: 'zikr'"), 'Azkar favorites wired');
  assert.ok(libraryCenterText.includes("domain: 'seerah'"), 'Seerah favorites wired');
  assert.ok(libraryCenterText.includes("domain: 'lexicon'"), 'Lexicon favorites wired');
  assert.ok(libraryCenterText.includes('renderLibraryBookmarkButton({'), 'Bookmark button must render on library items');
  assert.ok(libraryCenterText.includes('openLibraryFavorite(favorite)'), 'Favorites list must open the item');
  assert.ok(libraryCenterText.includes('openLibraryBookmark(bookmark)'), 'Bookmarks list must open the item');
  assert.ok(libraryCenterText.includes("f.domain !== 'hadith'"), 'Hadith favorites stay on their unified key, not copied here');
  assert.ok(libraryCenterText.includes('getLibraryFavorites()') && libraryCenterText.includes('getLibraryBookmarks()'), 'Favorites/bookmarks re-read on every open so they persist');
  // تحقق وظيفي بمحاكاة التخزين: إضافة وبقاء بعد إعادة
  // القراءة (إعادة الفتح) ثم إزالة، وعلامة وإزالتها
  const libraryMockStorage: Record<string, string> = {};
  (globalThis as any).localStorage = {
    getItem: (key: string) => libraryMockStorage[key] ?? null,
    setItem: (key: string, value: string) => { libraryMockStorage[key] = String(value); },
    removeItem: (key: string) => { delete libraryMockStorage[key]; },
  };
  toggleLibraryFavorite({ domain: 'zikr', compoundId: 'zikr:m1', title: 'آية الكرسي', excerpt: 'الله لا إله إلا هو' });
  toggleLibraryFavorite({ domain: 'seerah', compoundId: 'seerah:birth', title: 'المولد', excerpt: 'ملخص' });
  toggleLibraryFavorite({ domain: 'lexicon', compoundId: 'lexicon:ريب', title: 'ريب', excerpt: 'الشك' });
  assert.equal(getLibraryFavorites().length, 3, 'Three library favorites stored in the single library source');
  assert.ok(isLibraryItemFavorite('zikr:m1') && isLibraryItemFavorite('seerah:birth') && isLibraryItemFavorite('lexicon:ريب'), 'Favorites persist on re-read (reopen)');
  assert.ok('rwr_library_favorites_v1' in libraryMockStorage, 'Single library favorites storage key used');
  assert.equal('rwr_favorite_hadiths_v1' in libraryMockStorage, false, 'Unified hadith favorites key untouched');
  assert.equal('rwr_favorite_reciters_v1' in libraryMockStorage, false, 'Unified reciters favorites key untouched');
  toggleLibraryFavorite({ domain: 'zikr', compoundId: 'zikr:m1', title: 'آية الكرسي', excerpt: 'الله لا إله إلا هو' });
  assert.equal(isLibraryItemFavorite('zikr:m1'), false, 'Favorite removed on second toggle');
  assert.equal(getLibraryFavorites().length, 2, 'Removal persists on re-read');
  const addedBookmarks = addLibraryBookmark({ bookId: 'seerah', sectionId: 'birth:0', title: 'المولد — فقرة ١', snippet: 'فقرة' });
  assert.equal(getLibraryBookmarks().length, 1, 'Library bookmark stored and re-read');
  removeLibraryBookmark(addedBookmarks[0].id);
  assert.equal(getLibraryBookmarks().length, 0, 'Library bookmark removed');
  console.log('  \u2713 Library favorites/bookmarks wiring verified.');


  // الخطوة 23: عرض الحالات المكتوبة غير المقروءة بدل
  // حذفها: نص التسميع المسموع، كلمة المعجم المختارة،
  // مؤشر البحث، الانتقال لصفحة المصحف من المكتبة،
  // وآخر صفحة تسميع
  console.log('Test: Verifying written-but-unread states are now displayed...');
  const tarteelText = readText('src/components/TarteelTrainingOverlay.tsx');
  assert.ok(tarteelText.includes('data-testid="tarteel-last-heard"') && tarteelText.includes('آخر ما سُمع'), 'Last heard recitation text must be displayed in its place');
  assert.ok(tarteelText.includes('aria-live="polite"'), 'Last heard text announced politely');
  assert.ok(tarteelText.includes('getLastTarteelPage()'), 'Last tarteel page must be read, not only written');
  assert.ok(tarteelText.includes('data-testid="tarteel-last-page"') && tarteelText.includes('آخر صفحة درّبتها قبل هذه الجلسة'), 'Last tarteel page displayed honestly as previous session');
  assert.ok(tarteelText.includes('onGoToPage(previousTarteelPage)'), 'Last tarteel page usable via go button');
  // تحقق وظيفي: حفظ آخر صفحة وقراءتها ورفض الفاسد
  const tarteelStore: Record<string, string> = {};
  (globalThis as any).localStorage = {
    getItem: (key: string) => tarteelStore[key] ?? null,
    setItem: (key: string, value: string) => { tarteelStore[key] = String(value); },
    removeItem: (key: string) => { delete tarteelStore[key]; },
  };
  assert.equal(getLastTarteelPage(), null, 'No last tarteel page before any training');
  saveLastTarteelPage(42);
  assert.equal(getLastTarteelPage(), 42, 'Last tarteel page read back after save');
  saveLastTarteelPage(999);
  assert.equal(getLastTarteelPage(), 42, 'Invalid page ignored, saved page kept');
  const searchModalText = readText('src/components/UnifiedSearchModal.tsx');
  assert.ok(searchModalText.includes('data-testid="unified-search-pending"') && searchModalText.includes('جاري البحث'), 'Search pending indicator must show during search');
  assert.ok(searchModalText.includes('aria-busy={isPending || isLoading}'), 'Results region marked busy while searching');
  assert.ok(libraryCenterText.includes('الكلمة المختارة') && libraryCenterText.includes("selectedLexiconWord?.word === entry.word"), 'Selected lexicon word must be highlighted');
  assert.ok(libraryCenterText.includes('handleOpenLexiconWordInMushaf') && libraryCenterText.includes('onNavigateToMushafPage(first.navigationPayload.pageNumber)'), 'Library must actually use navigate-to-mushaf-page prop');
  assert.ok(libraryCenterText.includes('فتح أول موضع لها في المصحف'), 'Navigate button labeled honestly as first occurrence');
  assert.ok(libraryCenterText.includes('فلا انتقال بصفحة مخترعة'), 'No occurrence announced, no invented page');
  // تحقق وظيفي: أول موضع «ريب» البقرة 2 صفحة 2 ببحث
  // محلي على المصحف المصدّق، وكلمة غائبة صفر نتيجة
  (globalThis as any).fetch = async () => ({
    ok: true,
    json: async () => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/quran.json'), 'utf8')),
  });
  const raybSearch = await searchUnifiedIslamicContent('ريب', { domain: 'quran', allowFlexible: false, maxResults: 5 });
  const raybFirst = raybSearch.results.find((r) => r.navigationPayload.domain === 'quran');
  assert.ok(raybFirst && raybFirst.navigationPayload.domain === 'quran', 'Lexicon word occurrence found in certified Quran');
  assert.equal((raybFirst!.navigationPayload as any).pageNumber, 2, 'First occurrence of ريب is Baqara 2 page 2');
  assert.equal((raybFirst!.navigationPayload as any).surahNumber, 2, 'First occurrence surah is Baqara');
  const absentSearch = await searchUnifiedIslamicContent('كلمةغيرموجودةابدا', { domain: 'quran', allowFlexible: false, maxResults: 5 });
  assert.equal(absentSearch.results.length, 0, 'Absent word yields no invented page');
  console.log('  \u2713 Written-but-unread states displayed and verified.');

  // الخطوة 23: صوتا الأذان الفريدان موثقان دون عرض لتعذر
  // مصدر موثق الحقوق، مع إعلان صريح في عرض الأذان
  console.log('Test: Verifying undocumented adhan voices kept documented, not displayed...');
  const prayerTimesText = readText('src/utils/prayerTimes.ts');
  assert.ok(prayerTimesText.includes("id: 'ali-mulla'") && prayerTimesText.includes("id: 'mustafa-ismail'"), 'Both unique adhan voices remain documented in code');
  assert.ok(prayerTimesText.includes('لا مصدر موثق الحقوق'), 'Undocumented-rights reason documented, no unproven source claimed');
  const adhanManagerText = readText('src/utils/adhanManager.ts');
  assert.equal(adhanManagerText.includes('ali-mulla'), false, 'Ali Mulla not in live adhan list without documented source');
  assert.equal(adhanManagerText.includes('mustafa-ismail'), false, 'Mustafa Ismail not in live adhan list without documented source');
  const adhanViewNoticeText = readText('src/components/AdhanView.tsx');
  assert.ok(adhanViewNoticeText.includes('data-testid="adhan-undocumented-voices-notice"'), 'Explicit notice shown in adhan view');
  assert.ok(adhanViewNoticeText.includes('لا يُعرضان حالياً') && adhanViewNoticeText.includes('مصدر مرخّص'), 'Notice honestly states non-display until licensed source');
  const manifestText = readText('data/manifest.json');
  assert.ok(manifestText.includes('علي بن أحمد ملا') && manifestText.includes('أعاد الرابطان 403'), 'Registry documents both voices and link check result');
  console.log('  \u2713 Undocumented adhan voices documented, not displayed, explicitly announced.');

  // الخطوة 23: حذف بقايا منصة AI Studio الثلاثة بوعي؛
  // لا مستهلك لها في التطبيق، وحذفها يفقد بيانات إعادة
  // الاستيراد للمنصة فقط
  console.log('Test: Verifying conscious removal of AI Studio platform leftovers...');
  assert.equal(fs.existsSync(path.join(ROOT, 'metadata.json')), false, 'AI Studio metadata.json must be gone');
  assert.equal(fs.existsSync(path.join(ROOT, '.env.example')), false, 'AI Studio .env.example must be gone');
  const viteConfigText = readText('vite.config.ts');
  assert.equal(viteConfigText.includes('DISABLE_HMR'), false, 'DISABLE_HMR block must be gone from Vite config');
  assert.equal(viteConfigText.includes('AI Studio'), false, 'AI Studio dev comment must be gone from Vite config');
  assert.ok(viteConfigText.includes('dedication/index.html') && viteConfigText.includes('listen/index.html'), 'Vite multi-page inputs remain intact');
  assert.equal(readText('.gitignore').includes('!.env.example'), false, 'Orphan .env.example gitignore exception must be gone');
  assert.ok(manifestText.includes('حُذفت بقايا منصة AI Studio الثلاثة بوعي'), 'Registry documents conscious platform-leftover removal');
  assert.ok(readText('docs/SOURCES.md').includes('حذف بقايا منصة AI Studio الثلاثة بوعي'), 'Sources doc documents conscious platform-leftover removal');
  console.log('  \u2713 AI Studio platform leftovers removed consciously, app inputs intact.');


  // الخطوة 24 المرحلة السابعة أولها: خطاف صوت المصحف
  // مستخرج من MushafView، ومحرك الصوت الموحد مفرد
  // يستورد من موضعه لا يتكرر
  console.log('Test: Verifying Step 24 phase 7 mushaf audio hook...');
  const mushafAudioHookText = readText('src/views/useMushafAudio.ts');
  for (const token of ['export function useMushafAudio', 'handlePlayAyahAudio', 'handleAyahAudioEnded', 'handleResumeAudio', 'handleStartPlayUntil', 'handleSelectReciterFromSheet', 'handleTogglePlayFromSheet', 'SLEEP_TIMER_CHANGED_EVENT', 'SLEEP_TIMER_EXPIRED_EVENT', "unifiedAudioEngine.stopSection('mushaf-ayah')", 'غير متوفرة في تسجيل', 'startAtSeconds: state.currentTime']) {
    assert.ok(mushafAudioHookText.includes(token), `useMushafAudio must carry ${token}`);
  }
  const mushafViewAfterAudioHook = readText('src/views/MushafView.tsx');
  assert.ok(mushafViewAfterAudioHook.includes("from './useMushafAudio'"), 'MushafView must import the audio hook');
  for (const gone of ['const handlePlayAyahAudio', 'const handleResumeAudio', 'const handleStartPlayUntil', 'SLEEP_TIMER_CHANGED_EVENT']) {
    assert.ok(!mushafViewAfterAudioHook.includes(gone), `${gone} must leave MushafView`);
  }
  assert.equal((readText('src/utils/unifiedAudioEngine.ts').match(/new UnifiedAudioEngine\(\)/g) || []).length, 1, 'Unified audio engine must stay a single instance');
  // تحقق وظيفي بمسبار يرسم الخطاف وعنصر صوت وهمي:
  // حارس توفر السورة، تشغيل، استئناف بالثانية الدقيقة،
  // سرعة وتكرار ومؤقت نوم وإيقاف
  const fakeAudioInstances: any[] = [];
  class FakeAudioElement {
    src = ''; currentTime = 0; duration = 300; paused = true;
    playbackRate = 1; volume = 1; preload = ''; style: any = {};
    onloadedmetadata: any; ontimeupdate: any; onended: any;
    onerror: any; onplaying: any; onwaiting: any;
    constructor() { fakeAudioInstances.push(this); }
    setAttribute() {}
    async play() { this.paused = false; }
    pause() { this.paused = true; }
  }
  (globalThis as any).Audio = FakeAudioElement;
  const savedDocumentForAudioHook = (globalThis as any).document;
  const savedWindowForAudioHook = (globalThis as any).window;
  (globalThis as any).document = undefined;
  (globalThis as any).window = undefined;
  const audioHookToasts: string[] = [];
  const audioHookNav: any[] = [];
  const audioHookAyah: any = { number: 262, numberInSurah: 255, surah: { number: 2, name: 'البقرة' }, text: 'آية الكرسي' };
  let audioHookApi: any = null;
  function MushafAudioProbe() {
    audioHookApi = useMushafAudio({
      currentPage: 42,
      pageAyahs: [audioHookAyah],
      pageAyahsPageNum: 42,
      autoPlayNextPage: false,
      selectedAyah: audioHookAyah,
      setSelectedAyah: () => {},
      setIsPlayUntilOpen: () => {},
      showToastRef: { current: (msg: string) => audioHookToasts.push(msg) },
      goToPageRef: { current: (...args: any[]) => audioHookNav.push(args) },
      currentSurahRef: { current: { number: 2, name: 'البقرة' } },
    });
    return null;
  }
  renderToString(React.createElement(MushafAudioProbe));
  assert.ok(audioHookApi && audioHookApi.selectedReciter, 'Audio hook must expose the selected reciter');
  // حارس التوفر: سورة غير مسجلة للقارئ لا تشغّل شيئاً
  audioHookApi.handlePlayAyahAudio(audioHookAyah, { id: 'partial-test', name: 'قارئ جزئي', server: 'https://example.com/', surahNumbers: [1] });
  assert.ok(audioHookToasts.some((msg) => msg.includes('غير متوفرة في تسجيل')), 'Unavailable surah guard must announce explicitly');
  assert.equal(fakeAudioInstances.length, 0, 'Unavailable surah guard must not create an audio element');
  // تشغيل فعلي عبر المحرك الموحد: قارئ ملف السورة يجلب
  // توقيتات الآية أولاً فيبدأ من الآية المضغوطة لا أول السورة
  const savedFetchForAudioHook = (globalThis as any).fetch;
  (globalThis as any).fetch = async () => ({
    ok: true,
    json: async () => ({ data: { surah: 2, ayahs: [[1, 5000, 12000], [255, 37000, 82000], [286, 90000, 99000]], estimated: [] } }),
  });
  audioHookApi.handlePlayAyahAudio(audioHookAyah);
  await new Promise((resolve) => setTimeout(resolve, 0));
  (globalThis as any).fetch = savedFetchForAudioHook;
  assert.equal(fakeAudioInstances.length, 1, 'Play must create the single engine audio element');
  assert.ok(String(fakeAudioInstances[0].src).includes('.mp3'), 'Play must load an mp3 stream');
  fakeAudioInstances[0].onloadedmetadata();
  assert.equal(fakeAudioInstances[0].currentTime, 37, 'Surah-file reciter must seek to pressed ayah timing');
  assert.equal(fakeAudioInstances[0].paused, false, 'Play must start playback after seek');
  fakeAudioInstances[0].onplaying();
  // استئناف دقيق: تنقل لصفحة الآية وسرعة محفوظة
  // وموضع بالثانية نفسها عند اكتمال البيانات
  audioHookApi.handleResumeAudio({
    reciterId: audioHookApi.selectedReciter.id,
    reciterName: audioHookApi.selectedReciter.name,
    pageNumber: 42, surahNumber: 2, surahName: 'البقرة', ayahNumber: 255,
    trackKind: 'ayah', audioUrl: 'https://example.com/a.mp3',
    currentTime: 37, duration: 300, playbackSpeed: 1.25, updatedAt: Date.now(),
  });
  assert.deepEqual(audioHookNav, [[42, 255, 2]], 'Resume must navigate to the saved ayah page');
  assert.equal(unifiedAudioEngine.getPlaybackRate(), 1.25, 'Resume must restore the saved speed');
  fakeAudioInstances[0].onloadedmetadata();
  assert.equal(fakeAudioInstances[0].currentTime, 37, 'Resume must seek to the exact saved second');
  // سرعة وتكرار ومؤقت نوم وإلغاؤه وإيقاف
  unifiedAudioEngine.setPlaybackRate(1.5);
  assert.equal(fakeAudioInstances[0].playbackRate, 1.5, 'Speed change must reach the audio element');
  unifiedAudioEngine.setRepeatTrack(true);
  assert.equal(unifiedAudioEngine.getRepeatTrack(), true, 'Repeat toggle must hold in the engine');
  unifiedAudioEngine.setRepeatTrack(false);
  const sleepStarted = unifiedAudioEngine.startSleepTimerMinutes(25);
  assert.equal(sleepStarted.mode, 'minutes', 'Sleep timer must start in minutes mode');
  assert.equal(sleepStarted.presetMinutes, 25, 'Sleep timer must keep the custom minutes');
  assert.equal(unifiedAudioEngine.cancelSleepTimer().mode, null, 'Sleep timer cancel must clear the mode');
  unifiedAudioEngine.setPlaybackRate(1);
  unifiedAudioEngine.stopSection('mushaf-ayah');
  assert.equal(fakeAudioInstances[0].paused, true, 'Stop must pause playback');
  (globalThis as any).document = savedDocumentForAudioHook;
  (globalThis as any).window = savedWindowForAudioHook;
  console.log('  \u2713 Step 24 phase 7 mushaf audio hook verified.');

  // الخطوة 24 المرحلة السابعة تاليها: خطاف تنقل المصحف
  // وإيماءاته مستخرج من MushafView، ومراجع المنفذ
  // والصندوق والصورة ومراجع الإيماءات ومستمع اللمس
  // الأصلي وتأثير تصفير اللمس فيه وحده لا تكرر
  console.log('Test: Verifying Step 24 phase 7 mushaf navigation/gestures hook...');
  for (const token of ['export function useMushafNavigationGestures', 'const goToPage', 'fetchAndCacheMushafPage(currentPage)', 'setMushafLoadError(true)', '[currentPage, mushafRetryTick]', 'const handleStepAyah', 'const viewportRef', 'const pageBoxRef', 'const pageImgRef', 'const touchStartX', 'const isPinchGestureRef', 'const wheelAccumRef', "el.addEventListener('touchmove', onNativeTouchMove, { passive: false })", 'const handleTouchStart', 'const handleTouchEnd', 'const handlePointerDown', 'const handleViewportWheel', 'const navigateFromJumpModal', 'const commitJumpDraftPage', 'getOptimalMushafImageUrl(currentPage)']) {
    assert.ok(mushafNavigationHookText.includes(token), `useMushafNavigationGestures must carry ${token}`);
  }
  const mushafViewAfterNavHook = readText('src/views/MushafView.tsx');
  assert.ok(mushafViewAfterNavHook.includes("from './useMushafNavigationGestures'"), 'MushafView must import the navigation/gestures hook');
  for (const gone of ['const viewportRef', 'const pageBoxRef', 'const pageImgRef', 'const touchStartX', 'const isPinchGestureRef', 'const wheelAccumRef', 'const handleTouchStart', 'const handleViewportWheel', "el.addEventListener('touchmove', onNativeTouchMove, { passive: false })", 'fetchAndCacheMushafPage(currentPage)']) {
    assert.ok(!mushafViewAfterNavHook.includes(gone), `${gone} must leave MushafView`);
  }
  // فتح نافذة وإغلاقها يصفّر تتبع اللمس كله: تأثير
  // التصفير على حالات النوافذ العشر في الخطاف وحده
  for (const token of ['touchStartX.current = null;', 'touchLastY.current = null;', 'touchMaxDistanceRef.current = 0;', 'isPinchGestureRef.current = false;', 'activePointerIdRef.current = null;', 'isLibraryOpen,', 'isBookmarksSheetOpen,', 'isFavoritesModalOpen,', 'isAudioRecitersOpen,', 'isSurahModalOpen,', 'isJuzModalOpen,', 'isJumpModalOpen,', 'isShareDialogOpen,', 'isPlayUntilOpen,', 'isNotesOpen']) {
    assert.ok(mushafNavigationHookText.includes(token), `Modal reset effect must carry ${token}`);
  }
  // رسالة فشل التحميل بصيغتها المعتمدة حرفياً تبقى في
  // طبقتها، والخطاف يضبط خطأها ويعيد المحاولة بعدّاده
  const navHookLoadErrorText = readText('src/views/mushafTarteelLoadErrorLayers.tsx');
  assert.ok(navHookLoadErrorText.includes('تعذّر تحميل بيانات المصحف حالياً') && navHookLoadErrorText.includes('اذكر الله وصلِّ على النبي ﷺ، ثم أعد المحاولة.'), 'Approved mushaf load failure wording verbatim');
  // تحقق وظيفي بمسبار يرسم الخطاف: قلب بالسحب
  // متتابعاً وقرص لا يقلب وعجلة في النمط العمودي
  // ونقر مزدوج في التركيز يبدل الأشرطة
  const navHookPages: number[] = [];
  const navHookToggles: any[] = [];
  const navHookAyah: any = { number: 262, numberInSurah: 255, surah: { number: 2, name: 'البقرة' }, text: 'آية الكرسي' };
  let navHookApi: any = null;
  function MushafNavigationProbe() {
    navHookApi = useMushafNavigationGestures({
      initialPage: 42,
      onPageChange: (page: number) => navHookPages.push(page),
      currentPage: 42,
      setCurrentPage: () => {},
      pageAyahs: [navHookAyah],
      setPageAyahs: () => {},
      pageAyahsPageNum: 42,
      setPageAyahsPageNum: () => {},
      setPageImageLoaded: () => {},
      setPageImageError: () => {},
      setMushafLoadError: () => {},
      mushafRetryTick: 0,
      selectedAyah: null,
      setSelectedAyah: () => {},
      setIsPlayingAyahAudio: () => {},
      setIsRangePlaying: () => {},
      isAyahSheetOpen: false,
      setIsAyahSheetOpen: () => {},
      setSheetExpanded: () => {},
      setSheetDragOffsetY: () => {},
      isControlsVisible: true,
      toggleControls: (force?: boolean) => navHookToggles.push(force),
      mushafPrefs: { ...readMushafDisplayPrefs(), scrollMode: 'vertical-scroll', focusEnabled: true },
      pageLineSegments: [],
      pendingAutoPlayPageRef: { current: null },
      isTarteelMode: false,
      isLibraryOpen: false,
      isBookmarksSheetOpen: false,
      isFavoritesModalOpen: false,
      isAudioRecitersOpen: false,
      isSurahModalOpen: false,
      isJuzModalOpen: false,
      isJumpModalOpen: false,
      isShareDialogOpen: false,
      isPlayUntilOpen: false,
      isNotesOpen: false,
      jumpInputValue: '42',
      setJumpInputValue: () => {},
      setJumpDraftPage: () => {},
      jumpDraftPageRef: { current: 42 },
      jumpSliderActiveRef: { current: false },
      setIsJumpModalOpen: () => {},
      showToast: () => {},
      goToPageRef: { current: () => {} },
    });
    return null;
  }
  renderToString(React.createElement(MushafNavigationProbe));
  assert.ok(navHookApi && navHookApi.viewportRef && navHookApi.pageBoxRef && navHookApi.pageImgRef, 'Navigation hook must expose its single refs');
  assert.equal(navHookApi.primaryImageUrl, '/mushaf-pages/page042.webp', 'Navigation hook must carry restored local King Fahd Complex image url');
  assert.equal(navHookApi.fallbackImageUrl, '/mushaf-pages/page042.webp', 'Restored local fallback image url');
  const savedDateNowForNavHook = Date.now;
  let navHookNow = 1000000;
  Date.now = () => navHookNow;
  try {
    // قلب بالسحب العمودي متتابعاً ثلاث صفحات دون انقطاع
    for (let flip = 0; flip < 3; flip++) {
      navHookApi.handleTouchStart({ touches: [{ clientX: 200, clientY: 300 }] });
      navHookApi.handleTouchMove({ touches: [{ clientX: 200, clientY: 200 }] });
      navHookNow += 100;
      navHookApi.handleTouchEnd({ changedTouches: [{ clientX: 200, clientY: 200 }], target: null });
    }
    assert.deepEqual(navHookPages, [43, 44, 45], 'Sequential swipes must flip page after page');
    assert.equal(navHookApi.currentPageRef.current, 45, 'Current page ref must track sequential flips');
    // قرص بإصبعين لا يقلب صفحة
    navHookApi.handleTouchStart({ touches: [{ clientX: 180, clientY: 300 }, { clientX: 220, clientY: 300 }] });
    navHookApi.handleTouchMove({ touches: [{ clientX: 160, clientY: 300 }, { clientX: 240, clientY: 300 }] });
    navHookNow += 100;
    navHookApi.handleTouchEnd({ changedTouches: [{ clientX: 160, clientY: 300 }], target: null });
    assert.deepEqual(navHookPages, [43, 44, 45], 'Pinch must not flip a page');
    assert.equal(navHookApi.mushafZoomRef?.current?.scale ?? navHookApi.mushafZoom.scale, 2, 'Pinch must zoom page to 200%');
    navHookApi.resetMushafZoom();
    assert.equal(navHookApi.mushafZoomRef.current.scale, 1, 'Zoom reset must clear scale');
    // عجلة الفأرة في النمط العمودي: تجميع حتى العتبة
    // ثم صفحة واحدة، وحارسها يمنع القلب الفوري التالي
    navHookNow += 400;
    navHookApi.handleViewportWheel({ deltaY: 30 });
    assert.deepEqual(navHookPages, [43, 44, 45], 'Wheel below threshold must not flip');
    navHookApi.handleViewportWheel({ deltaY: 30 });
    assert.deepEqual(navHookPages, [43, 44, 45, 46], 'Wheel accumulation must flip one page');
    navHookApi.handleViewportWheel({ deltaY: 100 });
    assert.deepEqual(navHookPages, [43, 44, 45, 46], 'Wheel guard must block an immediate second flip');
    navHookNow += 400;
    navHookApi.handleViewportWheel({ deltaY: 1 });
    assert.deepEqual(navHookPages, [43, 44, 45, 46, 47], 'Wheel accumulation must resume after its guard');
    // نقر مزدوج في المتن يكبر إلى 200٪ عند نقطة النقر ولا يبدل الأشرطة
    navHookApi.pageBoxRef.current = {
      offsetWidth: 400,
      offsetHeight: 600,
      style: {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 600, right: 400, bottom: 600 }),
    };
    navHookApi.handlePageTapAtClientCoords(200, 300);
    navHookNow += 100;
    navHookApi.handlePageTapAtClientCoords(200, 300);
    assert.equal(navHookApi.mushafZoomRef.current.scale, 2, 'Double tap must zoom to 200%');
    assert.deepEqual(navHookToggles, [], 'Double tap zoom must not toggle controls');
    navHookNow += 500;
    navHookApi.handlePageTapAtClientCoords(200, 300);
    navHookNow += 100;
    navHookApi.handlePageTapAtClientCoords(200, 300);
    assert.equal(navHookApi.mushafZoomRef.current.scale, 1, 'Second double tap must reset zoom');
  } finally {
    Date.now = savedDateNowForNavHook;
  }
  console.log('  \\u2713 Step 24 phase 7 mushaf navigation/gestures hook verified.');


  // الخطوة 24 المرحلة السابعة آخرها: خطاف تحميل مكتبة
  // الآية وتفسير الصفحة كاملة مستخرج من MushafView،
  // ونسبة التفسير لمالكه الفعلي ونسخه باسم مصدره كما
  // كانا في نافذة المكتبة
  console.log('Test: Verifying Step 24 phase 7 mushaf library hook...');
  const mushafLibraryHookText = readText('src/views/useMushafLibrary.ts');
  for (const token of ['export function useMushafLibrary', 'const loadLibraryData', "fetch('/data/tafsir-by-page.json')", 'تعذّر تحميل تفسير هذه الصفحة حالياً، فلا نص معروضاً بلا مصدر. تحقق من الاتصال ثم أعد المحاولة.', '[isLibraryOpen, libraryMode, currentPage, pageTafsirRetryNonce]', 'fetchClassicalTafsirResult(', 'getTafsirCenterText(', 'getCachedTafsirSync(', 'preloadPageTafsir(tafsirType, currentPage)', '【المصدر: مركز تفسير للدراسات القرآنية (tafsir.net) بترخيص CC BY 4.0】']) {
    assert.ok(mushafLibraryHookText.includes(token), `useMushafLibrary must carry ${token}`);
  }
  const mushafViewAfterLibraryHook = readText('src/views/MushafView.tsx');
  assert.ok(mushafViewAfterLibraryHook.includes("from './useMushafLibrary'"), 'MushafView must import the library hook');
  for (const gone of ['const [libraryContent', 'const [pageTafsirItems', 'const loadLibraryData', "fetch('/data/tafsir-by-page.json')", 'getTafsirCenterText(']) {
    assert.ok(!mushafViewAfterLibraryHook.includes(gone), `${gone} must leave MushafView`);
  }
  // تأثير تشغيل التحميل عند فتح المكتبة باقٍ في الأب
  // في موضعه الأصلي، فيبقى ترتيب التأثيرات كما كان
  assert.ok(mushafViewAfterLibraryHook.includes('void loadLibraryData(selectedAyah, activeLibraryTab);'), 'Library load trigger effect must stay in MushafView');
  // تحقق وظيفي بمسبار يرسم الخطاف: التبويب الافتراضي
  // ووضع الآية وحجم الخط، وتحميل تفسير عند تعذر
  // الشبكة يرجع للميسر المحلي باسمه لا للمطلوب
  const libHookFetches: string[] = [];
  const libHookSavedFetch = (globalThis as any).fetch;
  (globalThis as any).fetch = async (url: any) => {
    libHookFetches.push(String(url));
    if (String(url).includes('/data/tafsir-by-page.json')) {
      return {
        ok: true,
        json: async () => ({ '42': [{ surahNumber: 2, surahName: 'البقرة', ayahNumber: 255, ayahText: 'آية الكرسي', tafsir: 'نص الميسر المحلي لآية الكرسي' }] }),
      };
    }
    throw new Error('offline');
  };
  try {
    let libHookApi: any = null;
    function MushafLibraryProbe() {
      libHookApi = useMushafLibrary({
        isLibraryOpen: true,
        currentPage: 42,
        mushafPrefs: readMushafDisplayPrefs(),
      });
      return null;
    }
    renderToString(React.createElement(MushafLibraryProbe));
    assert.ok(libHookApi && libHookApi.activeLibraryTab, 'Library hook must expose the active tab');
    assert.equal(libHookApi.libraryMode, 'ayah', 'Library hook must start in ayah mode');
    assert.equal(libHookApi.readerFontSize, 20, 'Library hook must keep reader font size');
    assert.equal(libHookApi.pageTafsirError, null, 'Library hook must start without page tafsir error');
    assert.deepEqual(libHookApi.pageTafsirItems, [], 'Library hook must start without page tafsir items');
    assert.equal(LINGUISTIC_OPTIONS.length, 10, 'Library hook serves nine tabs plus OpenITI addition');
    const libHookAyah: any = { number: 262, numberInSurah: 255, surah: { number: 2, name: 'البقرة' }, text: 'آية الكرسي' };
    await libHookApi.loadLibraryData(libHookAyah, LINGUISTIC_OPTIONS.find((o) => o.id === 'qurtubi'));
    assert.ok(libHookFetches.some((u) => u.includes('/data/tafsir-by-page.json')), 'Offline tafsir load must fall back to local Muyassar file');
  } finally {
    (globalThis as any).fetch = libHookSavedFetch;
  }
  console.log('  \u2713 Step 24 phase 7 mushaf library hook verified.');

  // الخطوة 3 من إصلاح موانع الدمج: روابط بيانات المستودع مثبّتة
  // على التزام ثابت لا فرع عمل متحرك، مع ترحيل كاش ما قبل
  // التثبيت ومهلة ورسالة واضحة عند غياب نسخة محلية.
  console.log('Test: Verifying pinned repo data links (merge-blocker step 3)...');
  assert.match(REPO_DATA_COMMIT, /^[0-9a-f]{40}$/, 'Repo data pin must be a full commit SHA');
  const pinnedUrls: string[] = [
    getBookFileUrl('bukhari'),
    getBookIndexFileUrl('ahmad'),
    ...licensedHadithPackUrls('ahmad'),
    ...licensedHadithPackUrls('malik'),
    ...ORIGINAL_ADHAN_VOICES.map((v) => v.audioUrl),
    ...OFFLINE_PACKS.flatMap((pack) => pack.assets.map((a) => a.url)).filter((u) =>
      u.startsWith('https://raw.githubusercontent.com/')
    ),
    repoDataUrl('data/tafsir/saadi/1.json.gz.b64'),
  ];
  assert.equal(ORIGINAL_ADHAN_VOICES.length, 14, 'All fourteen original adhan voices remain');
  assert.equal(LICENSED_ADHAN_VOICES.length, 2, 'Two licensed adhan additions sit beside the fourteen');
  assert.equal(ADHAN_VOICES_LIST.length, 16, 'Adhan additions delete and replace nothing');
  assert.ok(LICENSED_ADHAN_VOICES.every((v) => v.licenseName === 'CC0 1.0' && v.attribution && v.sourceUrl && !v.isFajrDedicated), 'Licensed additions carry attribution and no Fajr claim');
  for (const url of pinnedUrls) {
    assert.ok(url.startsWith(`${REPO_DATA_BASE_URL}/`), `Data URL must be pinned: ${url}`);
    assert.ok(!url.includes('cleanup/public-release'), `Data URL must not use work branch: ${url}`);
  }
  // لا رابط جلب بفرع العمل في أي خدمة؛ الباقي مفتاح كاش قديم فقط
  for (const file of [
    'src/services/roohHadithService.ts',
    'src/services/tafsirCenterService.ts',
    'src/services/licensedHadithService.ts',
    'src/utils/downloadManager.ts',
    'src/utils/adhanManager.ts',
  ]) {
    assert.ok(!readText(file).includes('cleanup/public-release'), `${file} must not fetch from work branch`);
    assert.ok(readText(file).includes('repoDataSource'), `${file} must use the central pinned source`);
  }
  // ترحيل الكاش القديم: نسخة منزلة برابط الفرع تُقرأ وتُنسخ للمفتاح المثبّت
  const pinnedSample = repoDataUrl('data/tafsir/saadi/1.json.gz.b64');
  const legacySample = legacyRepoDataCacheUrl(pinnedSample);
  assert.ok(legacySample?.includes('/cleanup/public-release/'), 'Legacy cache key derives from pinned URL');
  const fakeStore = new Map<string, Response>([
    [legacySample!, new Response('legacy-bytes', { status: 200 })],
  ]);
  const fakeCache = {
    match: async (key: string) => fakeStore.get(key)?.clone(),
    put: async (key: string, res: Response) => { fakeStore.set(key, res); },
    delete: async (key: string) => fakeStore.delete(key),
  } as unknown as Cache;
  const migrated = await matchRepoDataCache(fakeCache, pinnedSample);
  assert.equal(await migrated!.text(), 'legacy-bytes', 'Legacy downloaded copy must remain readable offline');
  assert.ok(fakeStore.has(pinnedSample), 'Legacy copy must migrate to the pinned cache key');
  // جلب ناجح متصلاً، وفشل شبكة، وانتهاء مهلة: رسائل عربية واضحة
  const savedFetchStep3 = (globalThis as any).fetch;
  try {
    (globalThis as any).fetch = async () => new Response('ok-bytes', { status: 200 });
    assert.equal(
      await fetchRepoData(pinnedSample, (r) => r.text(), { label: 'بيانات التفسير' }),
      'ok-bytes',
      'Connected pinned fetch must succeed'
    );
    (globalThis as any).fetch = async () => { throw new Error('network down'); };
    await assert.rejects(
      fetchRepoData(pinnedSample, (r) => r.text(), { label: 'بيانات التفسير' }),
      /ولا نسخة محلية متاحة/,
      'Network failure without local copy must say so clearly'
    );
    (globalThis as any).fetch = (_url: string, init: any) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener('abort', () => reject(new Error('aborted')));
      });
    await assert.rejects(
      fetchRepoData(pinnedSample, (r) => r.text(), { label: 'بيانات التفسير', timeoutMs: 20 }),
      /انتهت مهلة تحميل بيانات التفسير/,
      'Hanging fetch must end at the timeout with a clear message'
    );
  } finally {
    (globalThis as any).fetch = savedFetchStep3;
  }
  // قراءة القرآن المحلية مستقلة عن روابط البيانات البعيدة كلها
  const quranProviderText = readText('src/utils/quranDataProvider.ts');
  assert.ok(quranProviderText.includes("fetch('/data/quran.json')"), 'Quran text loads from the local file');
  assert.ok(!quranProviderText.includes('raw.githubusercontent.com'), 'Quran reading must not depend on repo data links');
  console.log('  ✓ Pinned repo data links verified.');

  // إشعار Tanzil وتوثيق الترميز — الخطوة 5 من إصلاح موانع الدمج:
  // الإشعار كامل حرفياً في المستودع والتطبيق، والترميز موثق بعدد
  // مواضعه، والتحويل لا يغيّر النص المعروض
  console.log('Test: Verifying full Tanzil notice and encoding documentation...');
  const tanzilDoc = readText('docs/TANZIL_NOTICE_AND_ENCODING.md');
  const licenseText = readText('LICENSE');
  const sourcesPageText = readText('src/components/SourcesPage.tsx');
  // الإشعار الكامل حرفياً في الوثيقة المستقلة وفي LICENSE،
  // ومن ثابت واحد في صفحة المصادر داخل التطبيق
  assert.ok(
    tanzilDoc.includes(TANZIL_COPYRIGHT_NOTICE),
    'Tanzil doc must carry the full copyright notice verbatim'
  );
  assert.ok(
    licenseText.includes(TANZIL_COPYRIGHT_NOTICE),
    'LICENSE must carry the full Tanzil copyright notice verbatim'
  );
  assert.ok(
    sourcesPageText.includes('TANZIL_COPYRIGHT_NOTICE'),
    'Sources page must render the Tanzil notice from the single constant'
  );
  assert.equal(TANZIL_SOURCE_URL, 'https://tanzil.net/download/');
  for (const required of [
    'Tanzil Quran Text (Uthmani, Version 1.1)',
    'Copyright (C) 2007-2026 Tanzil Project',
    'License: Creative Commons Attribution 3.0',
    'CHANGING IT IS NOT ALLOWED',
    'link is made to tanzil.net',
    'Please check updates at: http://tanzil.net/updates/',
  ]) {
    assert.ok(
      TANZIL_COPYRIGHT_NOTICE.includes(required),
      `Tanzil notice must include: ${required}`
    );
  }
  // الوثيقة تذكر المصدر والإصدار وتاريخ الوصول والرابط والترخيص
  // والرسم والبصمتين وتصنيف الفروق الثلاثة
  for (const required of [
    '2026-12-15',
    'https://tanzil.net/download/',
    'CC BY 3.0',
    'الرسم العثماني',
    'cb8a9569407e4a3ad80d83e438edd63d9fb83b12f438215a60415a8640d5366f',
    'b14e2a13eee81499f32f6b878d1f12d7c8a49fdec1b0eb864684f1f932fd843a',
    'فرق ترميزي لا يغيّر النص',
    'فرق رسم يحتاج مراجعة',
    'فرق فعلي في الآية يوقف الإصدار',
    'من الذاكرة أبداً',
  ]) {
    assert.ok(tanzilDoc.includes(required), `Tanzil doc must document: ${required}`);
  }
  // الإشعار ظاهر فعلاً في صفحة المصادر المرسومة، مع رابط المصدر
  const sourcesHtml = renderToString(
    React.createElement(SourcesPage, { onBack: () => undefined })
  );
  assert.ok(
    sourcesHtml.includes('إشعار حقوق Tanzil الكامل'),
    'Sources page must show the Tanzil notice heading in the app'
  );
  assert.ok(
    sourcesHtml.includes('PLEASE DO NOT REMOVE OR CHANGE THIS COPYRIGHT BLOCK'),
    'Sources page must show the full Tanzil notice in the app'
  );
  assert.ok(
    sourcesHtml.includes('CHANGING IT IS NOT ALLOWED'),
    'Sources page must show Tanzil verbatim-only term in the app'
  );
  assert.ok(
    sourcesHtml.includes('href="https://tanzil.net/download/"'),
    'Sources page must link to tanzil.net as Tanzil terms require'
  );
  // الترميز: عدد مواضع صورتي الترميز كما هو موثق، لا زيادة ولا نقص
  const tanzilQuran = JSON.parse(readText('public/data/quran.json'));
  const ayahTexts: string[] = tanzilQuran.flatMap((s: any) =>
    s.ayahs.map((a: any) => a.text as string)
  );
  assert.equal(ayahTexts.length, 6236, 'Quran must hold 6,236 ayahs');
  const countOccurrences = (needle: string) =>
    ayahTexts.reduce((sum, t) => sum + t.split(needle).length - 1, 0);
  assert.equal(countOccurrences('\u0621'), 3059, 'Hamza U+0621 count must match documentation');
  assert.equal(
    countOccurrences('\u0640\u0654'),
    495,
    'Tatweel+hamza U+0640+U+0654 count must match documentation'
  );
  assert.equal(countOccurrences('\u06E6'), 995, 'Small yeh U+06E6 count must match documentation');
  assert.equal(
    countOccurrences('\u0640\u06E7'),
    0,
    'Tatweel+small yeh U+0640+U+06E7 must be absent as documented'
  );
  // توحيد صورتي الترميز مفتاح مقارنة فقط: الصورتان تعطيان
  // المفتاح نفسه، ولا يُكتب فوق النص المخزَّن أو المعروض
  const encodingComparisonKey = (t: string) =>
    t.replace(/\u0640\u0654/g, '\u0621').replace(/\u0640\u06E7/g, '\u06E6');
  assert.equal(encodingComparisonKey('\u0640\u0654'), encodingComparisonKey('\u0621'));
  assert.equal(encodingComparisonKey('\u0640\u06E7'), encodingComparisonKey('\u06E6'));
  // التحويل لا يغيّر النص المعروض: منظّف عرض آيات الصفحة
  // مطابق تماماً (هوية) على الآيات كلها، حرفاً وعلامة
  let displayChanged = 0;
  for (const text of ayahTexts) {
    if (sanitizeQuranText(text) !== text) displayChanged++;
  }
  assert.equal(
    displayChanged,
    0,
    'Display sanitizer must not change any ayah text (identity on all 6,236)'
  );
  // بصمة القرآن باقية كما هي بعد هذه الخطوة
  assert.equal(
    sha256File('public/data/quran.json'),
    'b14e2a13eee81499f32f6b878d1f12d7c8a49fdec1b0eb864684f1f932fd843a',
    'Quran hash must remain unchanged by the Tanzil notice step'
  );
  console.log('  ✓ Full Tanzil notice and encoding documentation verified.');

  // الخطوة 6 من إصلاح موانع الدمج: حقوق المحتوى
  console.log('\n--- Step 25.6: Content Rights Table & Qurtubi Hold ---');
  const rightsTable = readText('docs/CONTENT_RIGHTS_TABLE.md');
  for (const token of [
    'لا حذف أي بند أو حديث أو ميزة',
    'public/data/quran.json',
    'public/data/tafsir-by-page.json',
    'data/tafsir/**',
    'معلّق حقوقياً',
    'data/hadith/**',
    'لم يتحدد حكمه بعد',
    'data/hadith-licensed/**',
    'حصن المسلم',
    'data/duas.json',
    'data/asma-allah.json',
    'public/audio/adhan/*.mp3',
    'رابط التحميل ليس ترخيصاً',
    'UthmanicHafs_V22.ttf',
    'مصدّق جزئياً',
    'غير موثّق بعد',
  ]) {
    assert.ok(rightsTable.includes(token), `Rights table must document: ${token}`);
  }
  const linguisticsText = readText('src/data/quranLinguistics.ts');
  for (const token of [
    'export const QURTUBI_RIGHTS_HOLD = true',
    'purgeQurtubiCache',
    "type === 'qurtubi' && QURTUBI_RIGHTS_HOLD",
    'saveToStorageCache(cacheKey, fastestResult, false)',
    'ذاكرة الجلسة وحدها',
  ]) {
    assert.ok(linguisticsText.includes(token), `Qurtubi rights hold must enforce: ${token}`);
  }
  // القرطبي لا يُقدَّم من الكاش المتزامن ولا من النص المضمّن
  const { getCachedTafsirSync, QURTUBI_RIGHTS_HOLD } = await import(
    '../src/data/quranLinguistics'
  );
  assert.equal(QURTUBI_RIGHTS_HOLD, true, 'Qurtubi hold must be on until written permission');
  assert.equal(
    getCachedTafsirSync('qurtubi', 46, 17),
    null,
    'Prebundled Qurtubi text must not be served while the rights hold is on'
  );
  // إضافة قرطبي OpenITI بجانب المعلّق لا بديلاً عنه:
  // تبويب مستقل، نسبة ومشاركة بالمثل، ومحلل لا ينسب
  // مقطع آية إلى أخرى
  const openItiOption = LINGUISTIC_OPTIONS.find((o) => o.id === 'qurtubi-openiti');
  assert.ok(openItiOption, 'OpenITI Qurtubi addition tab must exist');
  assert.ok(LINGUISTIC_OPTIONS.some((o) => o.id === 'qurtubi'), 'Original Qurtubi tab remains beside the addition');
  assert.ok(openItiOption!.sourceBook.includes('CC BY-NC-SA 4.0'), 'OpenITI license must be visible in source');
  assert.ok(openItiOption!.sourceBook.includes('مشاركة بالمثل'), 'Share-alike must be visible in source');
  assert.ok(openItiOption!.description.includes('لا بديل عنه ولا رفع لتعليقه'), 'Addition must state it replaces nothing');
  const { extractOpenItiQurtubiAyah, QURTUBI_OPENITI_ATTRIBUTION } = await import(
    '../src/data/quranLinguistics'
  );
  assert.ok(QURTUBI_OPENITI_ATTRIBUTION.includes('altafsir.com'), 'Segment-boundary source must be disclosed');
  const openItiSample = [
    '#####OpenITI#',
    '#META#Header#End#',
    '### | سورة البقرة',
    '# {الله لا إله إلا هو الحي القيوم 255}',
    '~~ هذا مقطع آية الكرسي من القرطبي وفيه بيان طويل كافٍ للتحقق من الاستخراج وعدم خلطه بغيره من المقاطع المجاورة في النص.',
    '~~ تتمة مقطع آية الكرسي بلا علامة آية أخرى حتى يثبت أن الحد يقف عند المقطع التالي وحده لا قبله ولا بعده.',
    '# {لا إكراه في الدين 256}',
    '~~ هذا مقطع الآية التالية ولا يجوز أن يدخل في مقطع آية الكرسي عند الاستخراج الصحيح للمقطع المطلوب وحده.',
  ].join('\n');
  const extracted255 = extractOpenItiQurtubiAyah(openItiSample, 2, 255, 'البقرة', 'الله لا إله إلا هو الحي القيوم');
  assert.ok(extracted255?.includes('مقطع آية الكرسي'), 'OpenITI parser must extract the requested ayah segment');
  assert.equal(extracted255?.includes('مقطع الآية التالية'), false, 'OpenITI parser must not leak the next ayah segment');
  assert.equal(
    extractOpenItiQurtubiAyah(openItiSample, 2, 999, 'البقرة', 'نص غير موجود أبداً في العينة'),
    null,
    'OpenITI parser must return null rather than guess an unproven segment'
  );
  const adhanViewText = readText('src/components/AdhanView.tsx');
  assert.ok(
    adhanViewText.includes('حقوق تسجيلات الأذان الأربعة عشر الأصلية غير موثقة بعد') && adhanViewText.includes('إضافتان مرخّصتان'),
    'Adhan view must show the undocumented-rights notice in the UI itself'
  );
  console.log('  ✓ Content rights table and Qurtubi hold verified.');

  // استبدال الميسر بنص مركز تفسير المرخّص CC BY 4.0
  console.log('\n--- Muyassar Replacement: Tafsir Center CC BY 4.0 ---');
  const muyassarPages = JSON.parse(readText('public/data/tafsir-by-page.json'));
  const muyassarPageKeys = Object.keys(muyassarPages).map(Number).sort((a, b) => a - b);
  assert.equal(muyassarPageKeys.length, 604, 'Muyassar file must hold 604 pages');
  assert.deepEqual(
    muyassarPageKeys,
    Array.from({ length: 604 }, (_, i) => i + 1),
    'Muyassar pages must be exactly 1..604 with no gap'
  );
  const muyassarItems = muyassarPageKeys.flatMap((page) =>
    muyassarPages[String(page)].map((item: any) => ({ page, ...item }))
  );
  assert.equal(muyassarItems.length, 6236, 'Muyassar file must hold 6,236 ayahs');
  assert.equal(
    new Set(muyassarItems.map((i: any) => `${i.surahNumber}:${i.ayahNumber}`)).size,
    6236,
    'Muyassar ayah keys must be unique'
  );
  assert.ok(
    muyassarItems.every((i: any) => typeof i.tafsir === 'string' && i.tafsir.trim().length > 0),
    'Every Muyassar ayah text must be non-empty'
  );
  // نص الآية واسم السورة والصفحة من quran.json المصدّق حرفياً
  const quranForMuyassar = JSON.parse(readText('public/data/quran.json'));
  const quranAyahMap = new Map<string, any>();
  for (const surah of quranForMuyassar) {
    for (const ayah of surah.ayahs) {
      quranAyahMap.set(`${surah.number}:${ayah.number}`, { surah, ayah });
    }
  }
  for (const item of muyassarItems) {
    const ref = quranAyahMap.get(`${item.surahNumber}:${item.ayahNumber}`);
    assert.ok(ref, `Muyassar item ${item.surahNumber}:${item.ayahNumber} must exist in Quran`);
    assert.equal(item.ayahText, ref.ayah.text, 'Muyassar ayahText must match authenticated Quran');
    assert.equal(item.surahName, ref.surah.name, 'Muyassar surahName must match Quran');
    assert.equal(item.page, ref.ayah.page, 'Muyassar page must match Quran page');
  }
  const muyassarByKey = new Map(
    muyassarItems.map((i: any) => [`${i.surahNumber}:${i.ayahNumber}`, i.tafsir])
  );
  // عينات من نص المركز نفسه، لا من الملف السابق ولا المقتطفات المضمّنة القديمة
  assert.ok(
    muyassarByKey.get('1:1')?.startsWith('أبتدئ قراءة القرآن باسم الله مستعينا به'),
    'Muyassar 1:1 must be Tafsir Center text'
  );
  assert.ok(
    !muyassarByKey.get('1:1')?.includes('سورة الفاتحة سميت هذه السورة بالفاتحة'),
    'Old local Muyassar introduction must be gone from 1:1'
  );
  assert.ok(
    muyassarByKey.get('46:15')?.startsWith('ووصينا الإنسان أن يحسن في صحبته لوالديه'),
    'Muyassar 46:15 must be Tafsir Center text'
  );
  for (const token of [
    'MUYASSAR_ATTRIBUTION',
    'النص من مركز تفسير للدراسات القرآنية (https://tafsir.net) بترخيص CC BY 4.0',
    "const LOCAL_CACHE_PREFIX = 'nur_tafsir_v6_'",
    'loadMuyassarPages',
  ]) {
    assert.ok(linguisticsText.includes(token), `Muyassar replacement must enforce: ${token}`);
  }
  assert.ok(
    !linguisticsText.includes('ar.muyassar'),
    'Muyassar must not be fetched from alquran.cloud anymore'
  );
  assert.ok(
    !linguisticsText.includes('سورة الفاتحة سُميت بذلك لأنه يُفتتح بها القرآن العظيم، وفي البسملة'),
    'Old prebundled Muyassar paraphrase must be replaced'
  );
  const downloadText = readText('src/utils/downloadManager.ts');
  for (const token of [
    'sizeBytes: 4443409',
    '02f2691e82d316c0f5725e6d28663d36a2c440f339fa4e67c3fbe29691cedf89',
    'مستخرج من قاعدة مركز تفسير المرخّصة CC BY 4.0',
    "pack.id === 'tafsir-muyassar'",
  ]) {
    assert.ok(downloadText.includes(token), `Muyassar pack must declare: ${token}`);
  }
  const searchText = readText('src/services/unifiedSearchService.ts');
  assert.ok(
    searchText.includes('مركز تفسير CC BY 4.0'),
    'Unified search Muyassar results must carry Tafsir Center attribution'
  );
  console.log('  ✓ Muyassar Tafsir Center replacement verified.');


  // الخطوة 7: المعاينة البصرية وإمكانية الوصول (فحص آلي/ساكن؛
  // لا متصفح حقيقي ولا قارئ شاشة في بيئة الفحص، فلا يُدّعى).
  const indexHtml = readText('index.html');
  assert.ok(!indexHtml.includes('user-scalable=no'), 'Zoom must not be disabled');
  assert.ok(!indexHtml.includes('maximum-scale=1.0'), 'Zoom must not be capped at 1.0');
  const accessibilityText = readText('src/utils/accessibility.ts');
  for (const token of [
    'installAccessibilityLayer',
    'aria-modal="true"',
    'MutationObserver',
    "event.key === 'Escape'",
    "event.key !== 'Tab'",
    'returnFocus',
    'data-dialog-close',
  ]) {
    assert.ok(accessibilityText.includes(token), `Accessibility layer must enforce: ${token}`);
  }
  assert.ok(
    readText('src/main.tsx').includes('installAccessibilityLayer()'),
    'Accessibility layer must be installed at startup'
  );
  // أسهم التبويبات في RTL: اليسار تالي واليمين سابق، مع التفاف
  assert.equal(nextTabIndex('ArrowLeft', 0, 3, true), 1);
  assert.equal(nextTabIndex('ArrowRight', 0, 3, true), 2);
  assert.equal(nextTabIndex('ArrowRight', 0, 3, false), 1);
  assert.equal(nextTabIndex('Home', 2, 3, true), 0);
  assert.equal(nextTabIndex('End', 0, 3, true), 2);
  for (const rel of ['src/components/AzkarView.tsx', 'src/components/DuasNamesView.tsx']) {
    assert.ok(readText(rel).includes('tabIndex={'), `${rel} tabs must use roving tabindex`);
  }
  // حوارات كانت بلا دور صارت معلنة لتشملها المصيدة وEscape
  let ariaModalCount = 0;
  const walkTsx = (dir: string) => {
    for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walkTsx(rel);
      else if (entry.name.endsWith('.tsx')) {
        ariaModalCount += readText(rel).split('aria-modal="true"').length - 1;
      }
    }
  };
  walkTsx('src');
  assert.ok(ariaModalCount >= 27, `Expected at least 27 aria-modal dialogs, got ${ariaModalCount}`);
  // تباين محسوب من متغيرات السمات العشر (خمس سمات × نهار/ليل)
  const cssText = readText('src/index.css');
  const luminance = (hex: string) => {
    const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const themeBlocks = [...cssText.matchAll(/\{([^{}]*--theme-primary:[^{}]*)\}/g)];
  assert.equal(themeBlocks.length, 12, 'Six themes in day and night must be present');
  for (const [, body] of themeBlocks) {
    const vars = new Map(
      [...body.matchAll(/(--theme-[\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]])
    );
    for (const [fg, bg] of [
      ['--theme-on-primary', '--theme-primary'],
      ['--theme-primary-text', '--theme-surface'],
      ['--theme-accent', '--theme-surface'],
      ['--theme-accent-strong', '--theme-surface'],
      ['--theme-on-accent-strong', '--theme-accent-strong'],
      ['--theme-text', '--theme-surface'],
      ['--theme-text-muted', '--theme-surface'],
    ] as const) {
      assert.ok(
        contrast(vars.get(fg)!, vars.get(bg)!) >= 4.5,
        `${fg} on ${bg} must meet 4.5:1, got ${contrast(vars.get(fg)!, vars.get(bg)!).toFixed(2)}`
      );
    }
  }
  assert.ok(contrast('#7A5A12', '#F6F2E9') >= 4.5, 'Dark gold on cream must meet 4.5:1');
  assert.ok(contrast('#C59B27', '#142621') >= 4.5, 'Gold on dark panel must meet 4.5:1');
  assert.ok(contrast('#F6F2E9', '#047857') >= 4.5, 'Cream on emerald must meet 4.5:1');
  // أهداف لمس 44 عند المؤشر الخشن بخصوصية تتغلب على فئات الارتفاع الصغيرة
  assert.ok(cssText.includes('@media (pointer: coarse)'), 'Coarse-pointer touch targets required');
  assert.ok(cssText.includes('button[class]'), 'Touch rule must outrank small height classes');
  assert.ok(cssText.includes('min-height: 44px'), 'Touch targets must be at least 44px');
  assert.ok(
    readText('src/views/mushafBottomBar.tsx').includes('flex items-center justify-between'),
    'Mushaf bottom bar must not overlap page number at 320px'
  );
  assert.ok(
    !readText('src/views/mushafPageFrame.tsx').includes('MushafTopBar'),
    'Removed top dropdown must not clip or cover page at 320px'
  );
  console.log('  ✓ Step 7 accessibility (zoom, dialogs, tabs, contrast, touch) verified.');

  // الخطوة 8: المراجعة الشرعية (توثيق وفحص لا فتوى).
  const shariaDoc = readText('docs/SHARIA_REVIEW_STEP8.md');
  for (const token of [
    'معيار القبول المكتوب قبل التنفيذ',
    'لا تصحيح نص قرآني من الذاكرة أو بلا مرجع، ولا تصحيح صامت',
    '5,932 آية مطابقة خاماً',
    '304 آيات مطابقة بعد توحيد صورتي الترميز',
    'قائمة الفروق المتبقية صفرية',
    '63,035 حديثاً',
    '2,643',
    '3,404',
    'الأنعام 52 لا الكهف 28',
    'الأذان للصلوات الخمس فقط',
    'القرار الشرعي النهائي',
  ]) {
    assert.ok(shariaDoc.includes(token), `Step 8 review must document: ${token}`);
  }
  const hadithView = readText('src/components/HadithBookView.tsx');
  for (const token of [
    'عزو الحكم إلى:',
    'في حكم هذا الحديث خلاف بين أهل العلم',
    'أقوال العلماء في الحكم:',
    'بيان الحكم:',
    'لم يتحدد حكمه بعد، ولا يُنسب إليه حكم غير موثّق',
  ]) {
    assert.ok(hadithView.includes(token), `Hadith attribution/disagreement must stay with item: ${token}`);
  }
  const step8Duas = JSON.parse(readText('data/duas.json')).duas;
  const quranicDuas = step8Duas.filter((item: any) => item.category === 'quranic');
  assert.equal(quranicDuas.length, 26, 'Quranic duas must remain 26');
  assert.ok(
    quranicDuas.every(
      (item: any) =>
        item.takhrij?.includes('quran.json') &&
        item.grade === 'قرآن كريم — لا يوصف بدرجة حديثية'
    ),
    'Every Quranic dua must carry its certified position and non-hadith grade label'
  );
  assert.equal(
    step8Duas.filter((item: any) => !item.takhrij && !item.grade).length,
    82,
    'Exactly 82 older duas remain without documented detailed takhrij/grade'
  );
  const duasNamesView = readText('src/components/DuasNamesView.tsx');
  assert.ok(
    duasNamesView.includes('تنبيه توثيق:') &&
      duasNamesView.includes('ولا يُنسب إليه رقم') &&
      duasNamesView.includes('لم يثبت اسماً مستقلاً') &&
      duasNamesView.includes('فلا يدعى به على أنه اسم ثابت'),
    'Dua documentation warning and unestablished-name warning must stay with each item'
  );
  const asma = JSON.parse(readText('data/asma-allah.json')).names;
  assert.equal(asma.length, 99, 'Allah names list must remain 99');
  assert.equal(asma.filter((item: any) => item.established).length, 73, 'Established names must remain 73');
  assert.equal(asma.filter((item: any) => !item.established).length, 26, 'Unestablished names must remain 26');
  assert.equal(SEERAH_DATA.length, 5, 'Seerah must remain five chapters');
  assert.equal(
    SEERAH_DATA.reduce((sum, chapter) => sum + chapter.content.length, 0),
    20,
    'Seerah must remain 20 paragraphs'
  );
  assert.equal(
    SEERAH_DATA.reduce((sum, chapter) => sum + chapter.sources.filter(Boolean).length, 0),
    20,
    'Every seerah paragraph must carry a source'
  );
  assert.equal(
    SEERAH_DATA.reduce((sum, chapter) => sum + chapter.notes.filter(Boolean).length, 0),
    16,
    'Seerah must retain 16 paragraph warnings'
  );
  assert.equal(INITIAL_VERIFIED_SURAH_RECORDS.length, 42, 'Virtues/reasons records must remain 42');
  assert.ok(
    INITIAL_VERIFIED_SURAH_RECORDS.every(
      (record) =>
        record.narrationText &&
        record.companionNarrator &&
        record.sourceBook &&
        record.hadithOrPageNumber &&
        record.grade &&
        record.gradingScholarAndRef &&
        record.verificationReference
    ),
    'Every virtues/reasons record must carry visible attribution'
  );
  assert.ok(
    INITIAL_VERIFIED_SURAH_RECORDS.find(
      (record) => record.id === 'r-surah-18-ayah-28-muslim-2413'
    )?.note?.includes('الأنعام'),
    'Kahf correction note must remain with its record'
  );
  const madaba = POPULAR_CITIES.find((city) => city.id === 'madaba')!;
  const madabaJordan = calculatePrayerTimes(
    madaba.lat,
    madaba.lng,
    new Date('2026-12-15T12:00:00Z'),
    { methodId: 'jordan_awqaf', timeZone: madaba.timeZone }
  );
  assert.deepEqual(
    madabaJordan.prayers.map((prayer) => `${prayer.id}:${prayer.timeStr}`),
    ['fajr:06:02', 'sunrise:07:23', 'dhuhr:12:32', 'asr:15:16', 'maghrib:17:40', 'isha:19:02'],
    'Madaba Jordan Awqaf sample must match Step 8 systematic sample'
  );
  const london = POPULAR_CITIES.find((city) => city.id === 'london')!;
  const londonSummer = calculatePrayerTimes(
    london.lat,
    london.lng,
    new Date('2026-06-21T12:00:00Z'),
    { methodId: 'mwl', timeZone: london.timeZone }
  );
  assert.equal(londonSummer.highLatitudeAdjusted, true, 'London summer must declare high-latitude estimate');
  assert.ok(
    londonSummer.highLatitudeNoteAr?.includes('جدول مسجدك المحلي'),
    'High-latitude estimate must direct user to local mosque table'
  );
  assert.deepEqual(calculateQibla(madaba.lat, madaba.lng), {
    bearingDegrees: 160,
    distanceKm: 1212,
    directionLabel: 'جنوب',
  });
  const makkah = POPULAR_CITIES.find((city) => city.id === 'makkah')!;
  assert.ok(calculateQibla(makkah.lat, makkah.lng).distanceKm < 15, 'Makkah guard sample must be inside guard');
  for (const rel of ['src/components/PrayerTimesModal.tsx', 'src/components/QiblaView.tsx']) {
    assert.ok(
      readText(rel).includes('distanceKm < 15') && readText(rel).includes('داخل مكة المكرمة'),
      `${rel} must apply the inside-Makkah qibla guard consistently`
    );
  }
  assert.equal(DEFAULT_ADHAN_VOICE_ID, 'sham-syria', 'Original default remains in catalog');
  assert.equal(DISTRIBUTED_DEFAULT_ADHAN_VOICE_ID, 'licensed-beautiful-adhan', 'Distributed default is licensed while original held');
  assert.equal(DEFAULT_ADHAN_CONFIG.selectedVoiceId, 'licensed-beautiful-adhan');
  assert.ok(DISTRIBUTED_ADHAN_VOICES.every((v) => v.licenseStatus === 'VERIFIED_LICENSED'));
  assert.deepEqual(
    ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].filter(
      (key) => !(key in DEFAULT_ADHAN_CONFIG)
    ),
    [],
    'Adhan config must contain the five prayers'
  );
  assert.ok(!('duha' in DEFAULT_ADHAN_CONFIG), 'Adhan config must not contain Duha');
  console.log('  ✓ Step 8 Sharia review documentation and attribution fixes verified.');

  // إصلاح موانع الدمج 2026-12-17 دفعة 1: ورقة الفواصل والتركيز
  {
    const mv = readText('src/views/MushafView.tsx');
    const shareIdx = mv.indexOf('<MushafShareDialog');
    const bmIdx = mv.indexOf('<MushafBookmarksSheet');
    assert.ok(shareIdx > 0 && bmIdx > shareIdx, 'share dialog and bookmarks sheet must render');
    const between = mv.slice(mv.lastIndexOf('{/*', shareIdx), shareIdx);
    assert.ok(between.includes('*/}'), 'no unclosed JSX comment may swallow share/bookmarks');
    const acc = readText('src/utils/accessibility.ts');
    assert.ok(acc.includes('إعادة تركيز مؤجلة'), 'ayah sheet touch focus must be re-applied after tap click');
    assert.ok(acc.includes('عودة التركيز ترث فاتح النافذة الأم'), 'dialog return focus must chain through parent sheet');
    assert.ok(acc.includes('bottomnav-more'), 'return focus must fall back to More button');
    console.log('  ✓ Merge blockers batch 1 (bookmarks sheet + focus) verified.');
  }

  // دفعة 2: قرطبي خارج الحزمة وبصمات السجل كلها
  {
    const ling = readText('src/data/quranLinguistics.ts');
    assert.ok(!ling.includes("'qurtubi:46:17'"), 'qurtubi excerpt must not be embedded while rights hold stands');
    assert.ok(ling.includes('QURTUBI_RIGHTS_HOLD = true'), 'qurtubi tab/structure must remain rights-held');
    const verify = readText('scripts/verify-hashes.mjs');
    assert.ok(verify.includes('بصمات سجل المصادر كلها'), 'verify must check every manifest hash');
    console.log('  ✓ Merge blockers batch 2 (qurtubi out of bundle + all hashes) verified.');
  }

  // دفعة 3: صفحة مصحف بلا شبكة من quran.json المحلي
  {
    const logic = readText('src/views/mushafLogic.ts');
    assert.ok(logic.includes('fetchLocalMushafPage'), 'local mushaf page fallback must exist');
    assert.ok(logic.includes('navigator.onLine === false'), 'offline must use local text immediately');
    assert.ok(logic.includes('getUnifiedQuranData'), 'local fallback must read certified quran.json');
    console.log('  ✓ Merge blockers batch 3 (offline mushaf page) verified.');
  }

  // دفعة 4: نطاق/تكرار بلا توقيتات يعلن ولا يكسر صامتاً
  {
    const audio = readText('src/views/useMushafAudio.ts');
    assert.ok(audio.includes('فلا يمكن تحديد نطاق الآيات أو تكراره'), 'range without timings must announce explicitly');
    assert.ok(audio.includes('playRangeQueueRef.current = [];'), 'range queue must clear without timings');
    console.log('  ✓ Merge blockers batch 4 (range/repeat without timings) verified.');
  }

  // تكبير وملء شاشة معزولان عن هيكلة الصفحة (2026-12-17)
  {
    const zoom = await import('../src/views/mushafZoom');
    assert.equal(zoom.clampMushafZoomScale(0.5), 1, 'zoom floor is 1');
    assert.equal(zoom.clampMushafZoomScale(9), 3, 'zoom ceiling is 3');
    assert.equal(zoom.pinchMushafZoomScale(1, 100, 200), 2, 'pinch doubles scale');
    assert.equal(zoom.stepMushafZoomScale(1, 1), 1.25, 'zoom step is 0.25');
    const clamped = zoom.clampMushafZoomOffset({ scale: 2, offsetX: 9999, offsetY: -9999 }, 400, 600);
    assert.equal(clamped.offsetX, 200, 'pan offset clamped to half zoom gain');
    assert.equal(clamped.offsetY, -300, 'pan offset clamped vertically');
    assert.deepEqual(zoom.clampMushafZoomOffset({ scale: 1, offsetX: 50, offsetY: 50 }, 400, 600),
      { scale: 1, offsetX: 0, offsetY: 0 }, 'zoom reset clears offset');
    const focal = zoom.zoomAroundFocalPoint({ scale: 1, offsetX: 0, offsetY: 0 }, 2, 100, 50);
    assert.deepEqual(focal, { scale: 2, offsetX: -100, offsetY: -50 },
      'focal zoom keeps content point under focal point');
    const pinched = zoom.pinchZoomState({ scale: 1, offsetX: 0, offsetY: 0 }, 2, 100, 0, 120, 0);
    assert.equal(pinched.offsetX, -80, 'moving pinch midpoint carries content with the hand');
    assert.equal(zoom.doubleTapZoomState({ scale: 1, offsetX: 0, offsetY: 0 }, 0, 0).scale, 2,
      'double tap zooms to 200%');
    assert.equal(zoom.doubleTapZoomState({ scale: 2, offsetX: 10, offsetY: 10 }, 0, 0).scale, 1,
      'double tap while zoomed resets');
    const zoomHook = readText('src/views/useMushafZoom.ts');
    assert.ok(zoomHook.includes('pinchMushafZoomScale'), 'pinch must drive zoom');
    assert.ok(zoomHook.includes('writeTransform'), 'gesture must write transform directly to DOM');
    const gestures = readText('src/views/useMushafNavigationGestures.ts');
    assert.ok(gestures.includes('أثناء التكبير السحب تحريك'), 'zoomed drag must pan not flip');
    assert.ok(gestures.includes('useMushafZoom'), 'zoom state must live in its isolated unit');
    const view = readText('src/views/MushafView.tsx');
    assert.ok(view.includes('requestFullscreen'), 'real fullscreen must be requested');
    assert.ok(view.includes('ملء الشاشة غير متاح هنا'), 'fullscreen fallback must announce honestly');
    const frameNoTop = readText('src/views/mushafPageFrame.tsx');
    assert.ok(!frameNoTop.includes('MushafTopBar'), 'removed top dropdown must carry no zoom/fullscreen buttons');
    const controls = readText('src/views/mushafViewportControls.tsx');
    // ملاحظات نواف الثلاث 2026-12-17: تكبير بالقرص والضغطتين
    // بلا أزرار دائمة، كبسولة مؤقتة − نسبة + إعادة، و«صفحة
    // فقط» أسفل برمز ونص، وخيار إظهار أزرار التكبير دائماً
    assert.ok(!controls.includes('mushaf-zoom-lens-btn'), 'no lens maze');
    assert.ok(controls.includes('mushaf-zoom-capsule'), 'transient zoom capsule must exist');
    assert.ok(controls.includes('isZoomCapsuleVisible'), 'capsule visibility must be transient');
    assert.ok(controls.includes('mushaf-zoom-reset-btn') && controls.includes('إعادة'), 'capsule reset with text');
    assert.ok(controls.includes('mushaf-zoom-in-btn') && controls.includes('تكبير'), 'capsule zoom in');
    assert.ok(controls.includes('mushaf-zoom-out-btn') && controls.includes('تصغير'), 'capsule zoom out');
    const bottomBar = readText('src/views/mushafBottomBar.tsx');
    assert.ok(bottomBar.includes('mushaf-pure-reading-btn') && bottomBar.includes('صفحة فقط'),
      'pure reading button with icon and text in bottom bar');
    assert.ok(view.includes('showZoomButtons') && view.includes('3000'),
      'capsule hides itself, option keeps it');
    const settings = readText('src/components/IslamicSettingsModal.tsx');
    assert.ok(settings.includes('إظهار أزرار التكبير دائماً'), 'show zoom buttons option in settings');
    const ayahMenu = readText('src/views/mushafAyahSheet.tsx');
    for (const item of ['نسخ الآية', 'علامة مرجعية', 'الاستماع للآيات', 'المزيد من خيارات الآية']) {
      assert.ok(ayahMenu.includes(item), `small ayah menu must carry ${item}`);
    }
    assert.ok(ayahMenu.includes('ayah-menu'), 'small ayah menu testid');
    // انسدال صورة نواف حرفياً (2026-12-17): قائمة بيضاء بإطار
    // أزرق سميك مستدير وسهم يشير إلى الآية المضغوطة، بنود
    // عمودية أيقوناتها يمين النص وبينها فواصل، وتنسدل فوق
    // موضع الضغطة بحركة من سهمها وتنقلب تحتها إن ضاق الأعلى
    assert.ok(ayahMenu.includes('border-[5px] border-[var(--theme-primary)]') && ayahMenu.includes('bg-[var(--theme-surface)]'),
      'ayah popover thick border and surface follow the chosen theme');
    assert.ok(ayahMenu.includes('w-[210px]') && ayahMenu.includes('h-[54px]') && ayahMenu.includes('text-[17px]'),
      'ayah popover image size: 210 wide, 54 rows, 17 text');
    assert.ok(ayahMenu.includes('ayah-menu-arrow') && ayahMenu.includes('above-ayah') && ayahMenu.includes('below-ayah'),
      'ayah popover arrow points at tapped ayah, flips below near top');
    assert.ok(ayahMenu.includes('ayah-menu-pop') && ayahMenu.includes('الاستماع للآيات'),
      'ayah popover unfolds with animation and image wording');
    // «المزيد» يوسع الانسدال نفسه بنفس الشكل والموقع (2026-12-17):
    // لا ورقة سفلية سابقة ولا رأس ورقة، تمرير مدمج و«أقل» يعيد
    assert.ok(ayahMenu.includes('expanded-above-ayah') && ayahMenu.includes('ayah-menu-more-scroll'),
      'more expands the same anchored popover with compact internal scroll');
    assert.ok(!ayahMenu.includes('max-h-[72dvh]') && !ayahMenu.includes('border-[#c9b586]'),
      'more must not return to the old cream bottom sheet');
    const navGestures = readText('src/views/useMushafNavigationGestures.ts');
    assert.ok(navGestures.includes('setAyahMenuAnchor') && view.includes('ayahMenuAnchor'),
      'tap anchor must reach the ayah popover');
    const library = readText('src/views/mushafLibraryModal.tsx');
    assert.ok(library.includes('tafsir-half-sheet') && library.includes('h-[55dvh]'),
      'tafsir content sheet starts half height');
    const playerBar = readText('src/views/mushafPlayerBar.tsx');
    assert.ok(playerBar.includes('mushaf-stop-listening-btn') && playerBar.includes('إيقاف الاستماع') && playerBar.includes('تشغيل الاستماع'),
      'clear stop listening button with visible text must exist');
    const audioHook = readText('src/views/useMushafAudio.ts');
    assert.ok(audioHook.includes('handleToggleListening') && audioHook.includes('unifiedAudioEngine.pause()') && audioHook.includes('unifiedAudioEngine.resume()'),
      'stop must pause and resume from the same position');
    const recitersSheet = readText('src/components/AudioRecitersBottomSheet.tsx');
    assert.ok(recitersSheet.includes('reciters-stop-listening-btn') && recitersSheet.includes('إيقاف الاستماع'),
      'reciters sheet stop button must carry visible text');
    assert.ok(view.includes('mushafRootRef.current.requestFullscreen'),
      'fullscreen must target the mushaf element only');
    assert.ok(!view.includes('document.documentElement.requestFullscreen'),
      'fullscreen must not target the whole document');
    const surface = readText('src/views/mushafPageSurface.tsx');
    assert.ok(surface.includes('mushafAppearance.displayScale * mushafZoom.scale'),
      'zoom must compose with saved display scale, not replace it');
    console.log('  ✓ Mushaf zoom + fullscreen isolation verified.');
  }

  // وضع «صفحة فقط» (2026-12-17): صفحة القرآن وحدها ملء
  // الشاشة، هامش/رجوع/Escape يعيد الأشرطة، والتكبير ونقر
  // الآية والتقليب كما هي دون مساس بالإعدادات
  {
    const view = readText('src/views/MushafView.tsx');
    assert.ok(view.includes('isPureReading'), 'pure reading state must exist');
    assert.ok(view.includes('data-pure-reading'), 'pure reading must be observable');
    assert.ok(view.includes('BACK_PRIORITY.pureReading'), 'pure reading must join unified back stack');
    const acc = readText('src/utils/accessibility.ts');
    assert.ok(acc.includes('registerBackHandler') && acc.includes('handleBackPress') && acc.includes('__rwrHandleBack'),
      'unified back stack with Android bridge must exist');
    assert.ok(view.includes('BACK_PRIORITY.highlight') && view.includes('setSelectedAyah(null)'),
      'back must remove ayah highlight');
    const app = readText('src/App.tsx');
    assert.ok(app.includes('BACK_PRIORITY.screen') && app.includes('viewStackRef'),
      'back must return to previous screen, exit only from home');
    // إصلاح ضغطة الرجوع الميتة (فحص ما قبل الدمج
    // 2026-12-17): رئيسية ← مصحف ← رئيسية ← مصحف ← رجوع
    // كان يبقى في المصحف لمدخل عالق تحت الرئيسية؛ الوصول
    // للرئيسية يفرّغ المكدس والرجوع يتخطى مدخل الشاشة نفسها
    assert.ok(app.includes("if (currentView === 'dashboard')") && app.includes('viewStackRef.current = []'),
      'arriving home must clear the screen stack so no stale screen waits under it');
    assert.ok(app.includes('target === currentView'),
      'back must skip a stack entry equal to the current screen, never a dead press');
    // سباق حارس التاريخ: إعادة تسليح متزامنة عند الرجوع
    // فلا يخرج رجوع سريع مزدوج وطبقة مفتوحة، وعدّاد
    // رحلات الإزالة الاصطناعية يؤجل الدفع حتى وصولها
    assert.ok(acc.includes('suppressPops') && acc.includes('if (suppressPops > 0) return;'),
      'history guard sync must defer while a synthetic removal traversal is pending');
    assert.ok(acc.includes('if (anyBackLayerOpen()) armHistoryGuard();'),
      'history guard must re-arm synchronously on back, not only in the next frame scan');
    assert.ok(view.includes('صفحة فقط داخل التطبيق'), 'fallback must announce honestly');
    const controls = readText('src/views/mushafViewportControls.tsx');
    const bottomBar = readText('src/views/mushafBottomBar.tsx');
    assert.ok(bottomBar.includes('صفحة فقط: ملء الشاشة بلا أشرطة ولا أزرار'),
      'clear pure reading button must exist in bottom bar');
    assert.ok(controls.includes('if (isPureReading || !isZoomCapsuleVisible) return null'),
      'capsule must vanish in pure reading');
    assert.ok(!controls.includes('mushaf-fullscreen-exit-btn'),
      'no exit button may remain over the pure page');
    const frame = readText('src/views/mushafPageFrame.tsx');
    assert.ok(frame.includes('!isPureReading && ('), 'frame chrome must unmount in pure reading');
    assert.ok(frame.includes('!isPureReading && toastMessage'), 'toast must hide in pure reading');
    const gestures = readText('src/views/useMushafNavigationGestures.ts');
    assert.ok(gestures.includes('هامش بلا آية في «صفحة فقط»'), 'margin tap must exit pure reading');
    assert.ok(gestures.includes('حافة الشاشة نفسها في «صفحة فقط»'), 'screen edge must flip in pure reading');
    assert.ok(gestures.includes('preserveZoomOnPageChange: isPureReading'),
      'zoom must survive page flip in pure reading');
    const zoomHook = readText('src/views/useMushafZoom.ts');
    assert.ok(zoomHook.includes('preserveZoomOnPageChange'), 'zoom unit must support preservation');
    console.log('  ✓ Pure reading (صفحة فقط) verified.');
  }

  // إصلاح تجمّد اللمس وغطاء الأزرار (لقطة هاتف المالك
  // 2026-12-17، صفحة 106): صف الأزرار محجوز صلب تحت الصفحة
  // لا يطفو فوق الآيات، ولمس زر لا يبتلعه محرك السحب،
  // ولا inert عالق بلا نافذة مفتوحة
  {
    const viewport = readText('src/views/mushafPageViewport.tsx');
    assert.ok(viewport.includes('h-full max-h-full') && !viewport.includes('h-[100dvh]'),
      'viewport must fit its fixed root, not 100dvh beyond the visible area');
    const surface = readText('src/views/mushafPageSurface.tsx');
    assert.ok(surface.includes('overflow-hidden mx-auto'),
      'page box must clip scaled page inside its reserved surface');
    const controls = readText('src/views/mushafViewportControls.tsx');
    assert.ok(controls.includes('pointer-events-none') && controls.includes('pointer-events-auto'),
      'transient capsule must not block page touch outside its buttons');
    const bottomBar2 = readText('src/views/mushafBottomBar.tsx');
    assert.ok(bottomBar2.includes('mushaf-pure-reading-btn'),
      'pure button lives in reserved bottom bar below page');
    const gestures = readText('src/views/useMushafNavigationGestures.ts');
    assert.ok(gestures.includes('لمس زر أو شريط تحكم ليس إيماءة صفحة'),
      'native touchmove must not swallow button taps');
    assert.ok(gestures.includes('elapsed < 1000'),
      'slow tap must still count, not feel frozen');
    assert.ok(gestures.includes('إلغاء لمس من النظام بعد نقرة صغيرة'),
      'touchcancel must complete a small tap');
    const accessibility = readText('src/utils/accessibility.ts');
    assert.ok(accessibility.includes('صمام أمان ضد تجمّد اللمس'),
      'no stale inert may remain with no dialog open');
    console.log('  ✓ Touch-freeze + clean page controls verified.');
  }


  // فصل المعلّق عن التوزيع 2026-12-17: المرخّص وحده يظهر
  // ويوزَّع، والمعلّق باقٍ بنية بلا عرض ولا جلب ولا حزمة.
  {
    const rights = readText('src/utils/distributionRights.ts');
    for (const token of ['ORIGINAL_ADHAN_DISTRIBUTION_HOLD = true', 'HADITH_PENDING_LAYERS_HOLD = true', 'MUSHAF_PAGE_IMAGES_HOLD = false']) {
      assert.ok(rights.includes(token), `distribution hold must stay: ${token}`);
    }
    assert.equal(DISTRIBUTED_ADHAN_VOICES.length, 2);
    assert.ok(DISTRIBUTED_ADHAN_VOICES.every((v) => v.licenseStatus === 'VERIFIED_LICENSED'));
    assert.ok(ORIGINAL_ADHAN_VOICES.every((v) => v.licenseStatus === 'PENDING_PERMISSION'));
    const adhanView = readText('src/components/AdhanView.tsx');
    assert.ok(adhanView.includes('DISTRIBUTED_ADHAN_VOICES.map'), 'adhan list shows distributed only');
    assert.ok(!adhanView.includes('ADHAN_VOICES_LIST.map'), 'adhan list must not show pending originals');
    assert.ok(readText('vite.config.ts').includes('rooh-exclude-pending-adhan'), 'build must exclude pending adhan files from dist');
    const sw = readText('public/sw.js');
    assert.ok(sw.includes("const SW_VERSION = '52'"), 'SW version bumped for restored local mushaf pages');
    assert.ok(sw.includes('isPendingDistributionRequest'), 'SW must block pending distribution requests');
    assert.ok(sw.includes("caches.delete('rooh-wa-rayhan-hadith-v1')"), 'SW must purge old hadith cache');
    assert.ok(!readText('index.html').includes('files.quran.app'), 'no provider image preconnect');
    const app = readText('src/App.tsx');
    assert.ok(app.includes('<LicensedHadithReader'), 'hadith screen routes to licensed reader');
    assert.ok(!app.includes("import('./components/HadithBookView')"), 'pending hadith view must not enter bundle');
    const dashboard = readText('src/components/Dashboard.tsx');
    assert.ok(dashboard.includes('searchLicensedHadithBooks'), 'dashboard hadith search is licensed only');
    assert.ok(!dashboard.includes('gradeLabelAr'), 'dashboard must not show pending grades');
    // خدمة الكتب القديمة محجوبة الجلب رغم بقاء بنيتها
    await assert.rejects(() => loadHadithBook('bukhari'), /بانتظار إذن/);
    await assert.rejects(() => searchAcrossAllHadithBooks('النية'), /بانتظار إذن/);
    // بحث المرخص يعمل بحزمة وهمية وبلا درجة ولا باب
    const fakePack: any = {
      schemaVersion: 1,
      book: { id: 'bukhari', titleAr: 'صحيح البخاري', sourceBookName: 'x', recordCount: 1 },
      source: { id: 's', name: 's', authors: 'a', doi: null, version: '1', url: 'u', license: 'CC BY 4.0', licenseUrl: 'u', attribution: 'a', changes: 'c', sourceFileSha256: null },
      layers: { matn: { status: 'available' }, grades: { status: 'pending-permission' } },
      numbering: 'source',
      records: [{ n: 1, text: 'إنما الأعمال بالنيات' }],
    };
    const licensedSearch = await searchLicensedHadithBooks('النيات', {
      loadPack: async (bookId) => {
        if (bookId !== 'bukhari') throw new Error('skip');
        return { pack: fakePack };
      },
    });
    assert.equal(licensedSearch.totalMatches, 1);
    assert.equal(licensedSearch.results[0].hadithNumber, 1);
    assert.ok(!('gradeLabelAr' in licensedSearch.results[0]));
    assert.ok(!('chapterTitleAr' in licensedSearch.results[0]));
    console.log('  \u2713 Pending distribution separation verified.');
  }

  console.log('\n=== ALL BATCH 4B/C & DEDICATION TESTS PASSED SUCCESSFULLY ===');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
