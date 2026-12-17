import type { ColorThemeId } from './themeSystem';

// مظهر صفحة المصحف (الخطوة 23): ورق وحبر ولون إطار وإظهاره ومقياس عرض فقط.
// لا أساليب إطار وصفية غير مرسومة، ولا مرايا صور غير موثقة؛ صورة الصفحة
// تبقى من مزودها الموصول الحالي في MushafView حتى يوثق مصدرها وترخيصها.

export type MushafPaperColorId =
  | 'cream'
  | 'classic-ivory'
  | 'sand'
  | 'sage'
  | 'sky-mist'
  | 'pure-white';

export type MushafInkColorId =
  | 'classic-black'
  | 'deep-emerald'
  | 'warm-sepia'
  | 'deep-navy';

export type MushafFrameColorId =
  | 'emerald'
  | 'gold'
  | 'sky'
  | 'bronze'
  | 'slate';

export type MushafAppearanceMode = 'neutral' | 'theme' | 'custom';

export interface MushafSettings {
  appearanceMode: MushafAppearanceMode;
  /** مصدر الاختيار: مطابقة سمة أم محايد أم يدوي، يحدد سلوك تبديل السمة */
  appearanceSource: 'theme' | 'neutral' | 'manual';
  /** الوضع السابق قبل المطابقة، يعاد عند إيقاف مفتاح المطابقة */
  previousAppearanceMode: 'neutral' | 'custom';
  /** إصدار مخطط مظهر المصحف للترحيل لا المسح */
  appearanceVersion: number;
  paperColor: MushafPaperColorId;
  inkColor: MushafInkColorId;
  frameColor: MushafFrameColorId;
  showFrame: boolean;
  displayScale: number; // 0.80 .. 1.60
}

export const DEFAULT_MUSHAF_SETTINGS: MushafSettings = {
  // الكريمي المشترك افتراضياً: وضع المطابقة مع سمة كريمي يعطي ورقة
  // المصحف الكريمية نفسها كما قبل التحديث، واختيار سمة ملونة يغيرها.
  appearanceMode: 'theme',
  appearanceSource: 'theme',
  previousAppearanceMode: 'neutral',
  appearanceVersion: 4,
  paperColor: 'cream',
  inkColor: 'classic-black',
  frameColor: 'emerald',
  // الإطار الخارجي أزيل بطلب المالك: مطفأ افتراضياً، وإظهاره
  // خيار صريح وحده من الإعدادات بعد هذا الترحيل
  showFrame: false,
  displayScale: 1.0,
};

export const MUSHAF_SETTINGS_CHANGED_EVENT = 'rwr-mushaf-settings-changed';

const MUSHAF_SETTINGS_STORAGE_KEY = 'rwr_mushaf_settings_v2';

export interface MushafPaperPreset {
  id: MushafPaperColorId;
  nameAr: string;
  bgHex: string;
  nightBgHex: string;
  previewBorder: string;
}

export const MUSHAF_PAPER_PRESETS: MushafPaperPreset[] = [
  {
    id: 'cream',
    nameAr: 'كريمي الملك فهد',
    bgHex: '#F7F3E8',
    nightBgHex: '#0C1815',
    previewBorder: '#B8A26A',
  },
  {
    id: 'classic-ivory',
    nameAr: 'عاجي كلاسيكي',
    bgHex: '#FAF7F0',
    nightBgHex: '#10201C',
    previewBorder: '#D8D1C0',
  },
  {
    id: 'sand',
    nameAr: 'رملي دافئ',
    bgHex: '#F6F2E9',
    nightBgHex: '#142621',
    previewBorder: '#D8D1C0',
  },
  {
    id: 'sage',
    nameAr: 'أخضر هادئ',
    bgHex: '#EEF5F1',
    nightBgHex: '#0D1E18',
    previewBorder: '#B9D6C6',
  },
  {
    id: 'sky-mist',
    nameAr: 'سماوي ناعم',
    bgHex: '#EFF5F9',
    nightBgHex: '#0F1B24',
    previewBorder: '#BDD2E0',
  },
  {
    id: 'pure-white',
    nameAr: 'أبيض ناصع',
    bgHex: '#FFFFFF',
    nightBgHex: '#12181B',
    previewBorder: '#D8D1C0',
  },
];

export interface MushafInkPreset {
  id: MushafInkColorId;
  nameAr: string;
  dayHex: string;
  nightHex: string;
  /** CSS filter applied to transparent/white black-ink King Fahd PNG in day mode */
  dayImageFilter: string;
  /** CSS filter applied to PNG in night mode */
  nightImageFilter: string;
}

export const MUSHAF_INK_PRESETS: MushafInkPreset[] = [
  {
    id: 'classic-black',
    nameAr: 'أسود تقليدي',
    dayHex: '#1C1B18',
    nightHex: '#F6F2E9',
    dayImageFilter: 'contrast(1.06) brightness(0.98)',
    nightImageFilter: 'invert(0.91) hue-rotate(176deg) sepia(0.14) contrast(1.06) brightness(0.96)',
  },
  {
    id: 'deep-emerald',
    nameAr: 'زمردي داكن',
    dayHex: '#0F2E26',
    nightHex: '#D9ECE2',
    dayImageFilter: 'sepia(1) hue-rotate(115deg) saturate(1.45) brightness(0.55) contrast(1.18)',
    nightImageFilter: 'invert(0.92) sepia(0.28) hue-rotate(105deg) saturate(0.95) brightness(0.98)',
  },
  {
    id: 'warm-sepia',
    nameAr: 'بني مخطوطي',
    dayHex: '#3B2818',
    nightHex: '#EEDDC2',
    dayImageFilter: 'sepia(1) hue-rotate(352deg) saturate(1.25) brightness(0.58) contrast(1.16)',
    nightImageFilter: 'invert(0.91) sepia(0.32) hue-rotate(355deg) saturate(1.05) brightness(0.95)',
  },
  {
    id: 'deep-navy',
    nameAr: 'كحلي هادئ',
    dayHex: '#173049',
    nightHex: '#D8E7F4',
    dayImageFilter: 'sepia(1) hue-rotate(178deg) saturate(1.55) brightness(0.56) contrast(1.18)',
    nightImageFilter: 'invert(0.92) sepia(0.25) hue-rotate(172deg) saturate(1.05) brightness(0.97)',
  },
];

export interface MushafFrameColorPreset {
  id: MushafFrameColorId;
  nameAr: string;
  primary: string;
  band: string;
  accent: string;
  soft: string;
  nightPrimary: string;
  nightBand: string;
}

export const MUSHAF_FRAME_COLORS: MushafFrameColorPreset[] = [
  {
    id: 'emerald',
    nameAr: 'زمردي',
    primary: '#0F2E26',
    band: '#0D9488',
    accent: '#C59B27',
    soft: '#D8D1C0',
    nightPrimary: '#D4AF47',
    nightBand: '#142621',
  },
  {
    id: 'gold',
    nameAr: 'ذهبي عتيق',
    primary: '#7D5E29',
    band: '#B08A45',
    accent: '#E6C87A',
    soft: '#EBD9B2',
    nightPrimary: '#D9BC77',
    nightBand: '#4A391C',
  },
  {
    id: 'sky',
    nameAr: 'سماوي هادئ',
    primary: '#1D4766',
    band: '#2F6A93',
    accent: '#B9D6EA',
    soft: '#CBE1F0',
    nightPrimary: '#8FBCD9',
    nightBand: '#16354C',
  },
  {
    id: 'bronze',
    nameAr: 'رملي برونزي',
    primary: '#6B4C32',
    band: '#946E4C',
    accent: '#D8B98E',
    soft: '#E6D4BC',
    nightPrimary: '#D4B48C',
    nightBand: '#3F2D1E',
  },
  {
    id: 'slate',
    nameAr: 'رمادي راقٍ',
    primary: '#3B4A45',
    band: '#5A6D66',
    accent: '#B8C5BF',
    soft: '#CFDAD5',
    nightPrimary: '#AABAB3',
    nightBand: '#25312D',
  },
];


export const MUSHAF_APPEARANCE_MODES: Array<{
  id: MushafAppearanceMode;
  nameAr: string;
  descriptionAr: string;
}> = [
  {
    id: 'neutral',
    nameAr: 'كريمي ثابت',
    descriptionAr: 'ورق كريمي وحبر تقليدي ثابتان لا يتغيران مع سمة الواجهة',
  },
  {
    id: 'theme',
    nameAr: 'يطابق السمة',
    descriptionAr: 'السمة الكريمية الافتراضية كما ورقة المصحف، والملونة تغير الورق ورأس السورة وعلامات نهاية الآيات بلون السمة نهاراً وليلاً',
  },
  {
    id: 'custom',
    nameAr: 'مخصص',
    descriptionAr: 'اختيارك اليدوي للورق والحبر والإطار يغلب دائماً ولا تغيره السمة',
  },
];

export interface MushafThemeRecipeSide {
  paperHex: string;
  inkHex: string;
  frameHex: string;
  frameBandHex: string;
}

export interface MushafThemeRecipe {
  themeId: ColorThemeId;
  nameAr: string;
  day: MushafThemeRecipeSide;
  night: MushafThemeRecipeSide;
}

/**
 * وصفات مصحف معتمدة لكل سمة، مكتوبة ومختبرة مسبقاً بدرجات هادئة.
 * لا اشتقاق حسابي حر من لون الواجهة وقت التشغيل. زخرفة الصفحة
 * وحدها (رأس السورة وعلامات نهاية الآيات) تتلون بصبغة السمة
 * بقرار المالك 2026-12-17، والحبر المحايد لا يتغير كما هو موثق
 * عند MUSHAF_ORNAMENT_HUE_ROTATION.
 * تباين الحبر على الورق في الوصفات العشر كلها فوق 11:1، والإطار فوق 4.8:1.
 */
export const MUSHAF_THEME_RECIPES: Record<ColorThemeId, MushafThemeRecipe> = {
  cream: {
    themeId: 'cream',
    nameAr: 'كريمي مشترك',
    day: { paperHex: '#F7F3E8', inkHex: '#1C1B18', frameHex: '#0F2E26', frameBandHex: '#0D9488' },
    night: { paperHex: '#0C1815', inkHex: '#F6F2E9', frameHex: '#D4AF47', frameBandHex: '#142621' },
  },
  rose: {
    themeId: 'rose',
    nameAr: 'وردي هادئ',
    day: { paperHex: '#F4DEE4', inkHex: '#3D1E28', frameHex: '#8A4358', frameBandHex: '#D8A7B4' },
    night: { paperHex: '#211419', inkHex: '#F7E3E8', frameHex: '#D99AAD', frameBandHex: '#4A2A35' },
  },
  blue: {
    themeId: 'blue',
    nameAr: 'أزرق هادئ',
    day: { paperHex: '#DCEBF6', inkHex: '#173049', frameHex: '#2F628C', frameBandHex: '#A9C8DE' },
    night: { paperHex: '#101D29', inkHex: '#E1EEF8', frameHex: '#8FBCD9', frameBandHex: '#24445E' },
  },
  green: {
    themeId: 'green',
    nameAr: 'أخضر هادئ',
    day: { paperHex: '#DDEEDF', inkHex: '#173B2A', frameHex: '#2D6A4F', frameBandHex: '#A9CDB8' },
    night: { paperHex: '#0F2018', inkHex: '#E0F0E5', frameHex: '#7FB99A', frameBandHex: '#234434' },
  },
  purple: {
    themeId: 'purple',
    nameAr: 'بنفسجي هادئ',
    day: { paperHex: '#E7DEF5', inkHex: '#2E2145', frameHex: '#684F94', frameBandHex: '#C3B2DE' },
    night: { paperHex: '#191324', inkHex: '#ECE5F8', frameHex: '#B49AD8', frameBandHex: '#382A52' },
  },
  gold: {
    themeId: 'gold',
    nameAr: 'ذهبي هادئ',
    day: { paperHex: '#F3E7C8', inkHex: '#3B2A12', frameHex: '#8A6420', frameBandHex: '#DCC084' },
    night: { paperHex: '#211A0F', inkHex: '#F5E8C8', frameHex: '#D9BC77', frameBandHex: '#4A391C' },
  },
};

function hexLuminance(hex: string): number {
  const match = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return 0;
  const value = match[1];
  const channels = [0, 2, 4].map((offset) => {
    const channel = parseInt(value.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

/** نسبة تباين WCAG بين لونين سداسيين. */
export function mushafContrastRatio(firstHex: string, secondHex: string): number {
  const first = hexLuminance(firstHex);
  const second = hexLuminance(secondHex);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * الأزواج المسموحة وحدها: وصفات السمات العشر والزوج المحايد وتركيبات
 * الورق الستة مع الحبر الأربعة الحالية، وكلها فوق 11:1 نهاراً وليلاً.
 * أي زوج مستقبلي دون 4.5:1 غير مسموح ويظهر تحذيره في الإعدادات.
 */
export function isAllowedMushafColorPair(paperHex: string, inkHex: string): boolean {
  return mushafContrastRatio(paperHex, inkHex) >= 4.5;
}

export interface ResolvedMushafAppearance {
  mode: MushafAppearanceMode;
  paperHex: string;
  inkHex: string;
  frameHex: string;
  frameBandHex: string;
  labelAr: string;
  contrastRatio: number;
  isWeakContrast: boolean;
}

/**
 * الأولوية ملزمة: المخصص اليدوي يغلب دائماً، ثم مطابقة السمة إن
 * اختارها المستخدم، ثم المحايد الكريمي الافتراضي الآمن.
 */
export function resolveMushafAppearance(
  settings: MushafSettings,
  colorTheme: ColorThemeId,
  isNight: boolean
): ResolvedMushafAppearance {
  let side: MushafThemeRecipeSide;
  let labelAr: string;
  if (settings.appearanceMode === 'theme') {
    const recipe = MUSHAF_THEME_RECIPES[colorTheme] || MUSHAF_THEME_RECIPES.cream;
    side = isNight ? recipe.night : recipe.day;
    labelAr = `يطابق السمة · ${recipe.nameAr}`;
  } else if (settings.appearanceMode === 'custom') {
    const paper = getPaperPreset(settings.paperColor);
    const ink = getInkPreset(settings.inkColor);
    const frame = getFrameColorPreset(settings.frameColor);
    side = {
      paperHex: isNight ? paper.nightBgHex : paper.bgHex,
      inkHex: isNight ? ink.nightHex : ink.dayHex,
      frameHex: isNight ? frame.nightPrimary : frame.primary,
      frameBandHex: isNight ? frame.nightBand : frame.band,
    };
    labelAr = `مخصص · ${paper.nameAr} · ${ink.nameAr}`;
  } else {
    const paper = getPaperPreset(DEFAULT_MUSHAF_SETTINGS.paperColor);
    const ink = getInkPreset(DEFAULT_MUSHAF_SETTINGS.inkColor);
    const frame = getFrameColorPreset(DEFAULT_MUSHAF_SETTINGS.frameColor);
    side = {
      paperHex: isNight ? paper.nightBgHex : paper.bgHex,
      inkHex: isNight ? ink.nightHex : ink.dayHex,
      frameHex: isNight ? frame.nightPrimary : frame.primary,
      frameBandHex: isNight ? frame.nightBand : frame.band,
    };
    labelAr = `كريمي ثابت · ${paper.nameAr} · ${ink.nameAr}`;
  }
  const contrastRatio = mushafContrastRatio(side.paperHex, side.inkHex);
  return {
    mode: settings.appearanceMode,
    ...side,
    labelAr,
    contrastRatio,
    isWeakContrast: !isAllowedMushafColorPair(side.paperHex, side.inkHex),
  };
}

function sanitizeMushafSettings(input: Partial<MushafSettings> | null | undefined): MushafSettings {
  const raw = input || {};
  const hasManualColors =
    (raw.paperColor !== undefined && raw.paperColor !== DEFAULT_MUSHAF_SETTINGS.paperColor) ||
    (raw.inkColor !== undefined && raw.inkColor !== DEFAULT_MUSHAF_SETTINGS.inkColor) ||
    (raw.frameColor !== undefined && raw.frameColor !== DEFAULT_MUSHAF_SETTINGS.frameColor) ||
    (raw.showFrame === false && !(typeof raw.appearanceVersion === 'number' && raw.appearanceVersion >= 3));
  // ترحيل لا مسح: القديم بلا إصدار، يدويه يبقى مخصصاً ومحايده يرحل
  // لمطابقة السمة الكريمية الافتراضية مع حفظ محايد سابقاً للإيقاف.
  const migratedMode: MushafAppearanceMode =
    raw.appearanceMode === 'custom' || (raw.appearanceMode === undefined && hasManualColors)
      ? 'custom'
      : raw.appearanceMode === 'neutral' && typeof raw.appearanceVersion === 'number' && raw.appearanceVersion >= 2
        ? 'neutral'
        : 'theme';
  return {
    appearanceMode: migratedMode,
    appearanceSource:
      migratedMode === 'custom' ? 'manual' : migratedMode === 'neutral' ? 'neutral' : 'theme',
    previousAppearanceMode:
      raw.previousAppearanceMode === 'custom' || migratedMode === 'custom' ? 'custom' : 'neutral',
    appearanceVersion: 4,
    paperColor: MUSHAF_PAPER_PRESETS.some((p) => p.id === raw.paperColor)
      ? (raw.paperColor as MushafPaperColorId)
      : DEFAULT_MUSHAF_SETTINGS.paperColor,
    inkColor: MUSHAF_INK_PRESETS.some((p) => p.id === raw.inkColor)
      ? (raw.inkColor as MushafInkColorId)
      : DEFAULT_MUSHAF_SETTINGS.inkColor,
    frameColor: MUSHAF_FRAME_COLORS.some((p) => p.id === raw.frameColor)
      ? (raw.frameColor as MushafFrameColorId)
      : DEFAULT_MUSHAF_SETTINGS.frameColor,
    // إزالة حاسمة بطلب المالك بعد لقطة هاتفه: الإطار الخارجي
    // لا يظهر أبداً مهما كان الاختيار القديم المحفوظ
    showFrame: false,
    displayScale:
      typeof raw.displayScale === 'number' && Number.isFinite(raw.displayScale)
        ? Math.round(Math.max(0.8, Math.min(1.6, raw.displayScale)) * 100) / 100
        : DEFAULT_MUSHAF_SETTINGS.displayScale,
  };
}

export function getMushafSettings(): MushafSettings {
  try {
    const raw = localStorage.getItem(MUSHAF_SETTINGS_STORAGE_KEY);
    if (raw) return sanitizeMushafSettings(JSON.parse(raw) as Partial<MushafSettings>);
  } catch {}
  return { ...DEFAULT_MUSHAF_SETTINGS };
}

export function saveMushafSettings(settings: MushafSettings): MushafSettings {
  const sanitized = sanitizeMushafSettings(settings);
  try {
    localStorage.setItem(MUSHAF_SETTINGS_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {}
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<MushafSettings>(MUSHAF_SETTINGS_CHANGED_EVENT, { detail: sanitized })
    );
  }
  return sanitized;
}

export function resetMushafSettings(): MushafSettings {
  return saveMushafSettings({ ...DEFAULT_MUSHAF_SETTINGS });
}

export function getPaperPreset(id: MushafPaperColorId): MushafPaperPreset {
  return MUSHAF_PAPER_PRESETS.find((p) => p.id === id) || MUSHAF_PAPER_PRESETS[0];
}

export function getInkPreset(id: MushafInkColorId): MushafInkPreset {
  return MUSHAF_INK_PRESETS.find((p) => p.id === id) || MUSHAF_INK_PRESETS[0];
}

export function getFrameColorPreset(id: MushafFrameColorId): MushafFrameColorPreset {
  return MUSHAF_FRAME_COLORS.find((p) => p.id === id) || MUSHAF_FRAME_COLORS[0];
}


/**
 * تدوير صبغة زخرفة صفحة المصحف لكل سمة (قرار المالك 2026-12-17:
 * رأس السورة وعلامة نهاية الآية يتغيران مع لون السمة).
 *
 * اللون الوحيد غير المحايد في صور صفحات مجمع الملك فهد المحلية هو
 * الأخضر الفاتح (191,232,193) لشريط رأس السورة وعلامات نهاية
 * الآيات ولوحتي الفاتحة وأول البقرة؛ النص أسود والورق أبيض.
 * تدوير الصبغة وتشبيعها في CSS يبقيان كل بكسل محايد (أسود/رمادي/
 * أبيض) كما هو حسابياً، فلا يمس رسم حرف ولا حبره، ويتحرك الأخضر
 * وحده إلى صبغة إطار السمة. الكريمي صفر: يبقى كما اعتمد المالك
 * «الكريمية بدون تعديل كماهي». القيم درجات ثابتة مكتوبة ومختبرة
 * لا اشتقاق وقت تشغيل: صبغة الأخضر 123° والهدف صبغة إطار كل سمة.
 */
export const MUSHAF_ORNAMENT_HUE_ROTATION: Record<ColorThemeId, number> = {
  cream: 0,
  rose: 219,
  blue: 84,
  green: 30,
  purple: 139,
  gold: -85,
};

/**
 * حبر صورة الصفحة مدمج فيها ويبقى ثابتاً تقليدياً؛ في مطابقة
 * السمة تتلون زخرفة رأس السورة وعلامات نهاية الآيات وحدها بصبغة
 * السمة (انظر MUSHAF_ORNAMENT_HUE_ROTATION)، وفي المحايد تبقى
 * الصفحة كريمية ثابتة، وفي المخصص يغلب اختيار الحبر اليدوي.
 */
export function getMushafImageInkPreset(
  settings: MushafSettings,
  colorTheme: ColorThemeId
): MushafInkPreset {
  if (settings.appearanceMode === 'custom') return getInkPreset(settings.inkColor);
  const classic = getInkPreset(DEFAULT_MUSHAF_SETTINGS.inkColor);
  if (settings.appearanceMode !== 'theme') return classic;
  const rotation = MUSHAF_ORNAMENT_HUE_ROTATION[colorTheme] || 0;
  if (rotation === 0) return classic;
  return {
    ...classic,
    dayImageFilter: `${classic.dayImageFilter} hue-rotate(${rotation}deg) saturate(1.25)`,
    nightImageFilter: `${classic.nightImageFilter} hue-rotate(${rotation}deg)`,
  };
}

/**
 * خط بسيط خارج علامة نهاية الآية (وشريط رأس السورة) بلون سمة
 * أشد، بقرار المالك 2026-12-17. يظهر في مطابقة السمة وحدها:
 * المحايد كريمي ثابت والمخصص يغلب فيه اختيار المستخدم اليدوي.
 */
export function shouldShowMushafOrnamentOutline(settings: MushafSettings): boolean {
  return settings.appearanceMode === 'theme';
}

/** مفتاح مطابقة المصحف للسمة: مصدر حقيقة واحد لمنتقي السمات والإعدادات. */
export function setMushafThemeMatch(enabled: boolean): MushafSettings {
  const current = getMushafSettings();
  if (enabled) {
    return saveMushafSettings({
      ...current,
      appearanceMode: 'theme',
      appearanceSource: 'theme',
      previousAppearanceMode:
        current.appearanceMode === 'custom' ? 'custom' : current.previousAppearanceMode,
    });
  }
  const restored = current.previousAppearanceMode;
  return saveMushafSettings({
    ...current,
    appearanceMode: restored,
    appearanceSource: restored === 'custom' ? 'manual' : 'neutral',
  });
}
