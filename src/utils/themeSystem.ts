export type ColorThemeId = 'cream' | 'rose' | 'blue' | 'green' | 'purple' | 'gold';

export interface ColorThemeOption {
  id: ColorThemeId;
  label: string;
  swatchLight: string;
  swatchDark: string;
  /** لون شريط المتصفح، مطابق لخلفية السمة --theme-bg في index.css */
  metaThemeColorLight: string;
  metaThemeColorDark: string;
}

export const COLOR_THEMES: ColorThemeOption[] = [
  {
    id: 'cream',
    label: 'كريمي',
    swatchLight: '#B8A26A',
    swatchDark: '#D4AF47',
    metaThemeColorLight: '#F7F3E8',
    metaThemeColorDark: '#0C1815',
  },
  {
    id: 'rose',
    label: 'وردي',
    swatchLight: '#A8566E',
    swatchDark: '#CF7E96',
    metaThemeColorLight: '#F6EEF0',
    metaThemeColorDark: '#171013',
  },
  {
    id: 'blue',
    label: 'أزرق',
    swatchLight: '#2E628E',
    swatchDark: '#5A94C4',
    metaThemeColorLight: '#ECF2F7',
    metaThemeColorDark: '#0E151C',
  },
  {
    id: 'green',
    label: 'أخضر',
    swatchLight: '#2D6A4F',
    swatchDark: '#479973',
    metaThemeColorLight: '#E9F1E2',
    metaThemeColorDark: '#0E1612',
  },
  {
    id: 'purple',
    label: 'بنفسجي',
    swatchLight: '#684F94',
    swatchDark: '#967CC6',
    metaThemeColorLight: '#F2EFF8',
    metaThemeColorDark: '#14101C',
  },
  {
    id: 'gold',
    label: 'ذهبي',
    swatchLight: '#946F2D',
    swatchDark: '#C9A255',
    metaThemeColorLight: '#F4EFE2',
    metaThemeColorDark: '#16130E',
  },
];

export interface ViewportControlPalette {
  buttonBg: string;
  buttonBorder: string;
  buttonText: string;
  capsuleBg: string;
}

/** ألوان عدسة وكبسولة المصحف لكل سمة نهاراً وليلاً (2026-12-17):
 * حد الزر فوق 3:1 مقابل خلفية السمة، ونصه فوق 4.5:1. */
export const VIEWPORT_CONTROL_PALETTES: Record<ColorThemeId, { light: ViewportControlPalette; dark: ViewportControlPalette }> = {
  cream: {
    light: { buttonBg: '#F1E6CC', buttonBorder: '#7A5E2E', buttonText: '#43330F', capsuleBg: '#F7F0DC' },
    dark: { buttonBg: '#211A10', buttonBorder: '#D4AF47', buttonText: '#F0D9A0', capsuleBg: '#1B1710' },
  },
  rose: {
    light: { buttonBg: '#F3DEE4', buttonBorder: '#9C435E', buttonText: '#5C2233', capsuleBg: '#F8E9ED' },
    dark: { buttonBg: '#2A171E', buttonBorder: '#CF7E96', buttonText: '#F3C3D0', capsuleBg: '#211318' },
  },
  blue: {
    light: { buttonBg: '#DCE9F3', buttonBorder: '#2E628E', buttonText: '#173A52', capsuleBg: '#EAF2F8' },
    dark: { buttonBg: '#14222E', buttonBorder: '#5A94C4', buttonText: '#BFD9EE', capsuleBg: '#101B24' },
  },
  green: {
    light: { buttonBg: '#DCEAD8', buttonBorder: '#2D6A4F', buttonText: '#173D2C', capsuleBg: '#EAF3E6' },
    dark: { buttonBg: '#14231B', buttonBorder: '#479973', buttonText: '#BFE3CF', capsuleBg: '#101C15' },
  },
  purple: {
    light: { buttonBg: '#E4DEF2', buttonBorder: '#684F94', buttonText: '#38295C', capsuleBg: '#F0EBF8' },
    dark: { buttonBg: '#201A2E', buttonBorder: '#967CC6', buttonText: '#D8CBF2', capsuleBg: '#191423' },
  },
  gold: {
    light: { buttonBg: '#EFE3C4', buttonBorder: '#7C5A24', buttonText: '#4A350E', capsuleBg: '#F6EED8' },
    dark: { buttonBg: '#241C10', buttonBorder: '#C9A255', buttonText: '#EED9A8', capsuleBg: '#1D170E' },
  },
};

const COLOR_THEME_STORAGE_KEY = 'ruh_color_theme_v1';
export const COLOR_THEME_CHANGED_EVENT = 'rwr-color-theme-changed';
const NIGHT_MODE_STORAGE_KEY = 'ruh_night_mode_v3';

const VALID_THEMES = new Set<string>(['cream', 'rose', 'blue', 'green', 'purple', 'gold']);

export function getSavedColorTheme(): ColorThemeId {
  try {
    const saved = localStorage.getItem(COLOR_THEME_STORAGE_KEY);
    if (saved && VALID_THEMES.has(saved)) {
      return saved as ColorThemeId;
    }
  } catch {
    // Ignore storage access failures
  }
  // السمة الكريمية المشتركة هي الافتراضية لكل التطبيق والمصحف كما
  // ورقة المصحف قبل التحديث؛ المحفوظ صراحة يبقى كما هو بلا مفاجأة.
  return 'cream';
}

export function saveColorTheme(theme: ColorThemeId): void {
  try {
    localStorage.setItem(COLOR_THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage access failures
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<ColorThemeId>(COLOR_THEME_CHANGED_EVENT, { detail: theme }));
  }
}

export function getSavedNightMode(): boolean {
  try {
    return localStorage.getItem(NIGHT_MODE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveNightMode(isNight: boolean): void {
  try {
    localStorage.setItem(NIGHT_MODE_STORAGE_KEY, String(isNight));
  } catch {
    // Ignore storage access failures
  }
}

export function applyThemeToDocument(colorTheme: ColorThemeId, isNight: boolean): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-color-theme', colorTheme);
  root.classList.toggle('dark', isNight);

  const theme = COLOR_THEMES.find((option) => option.id === colorTheme) ?? COLOR_THEMES[0];
  let metaThemeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!metaThemeColor) {
    metaThemeColor = document.createElement('meta');
    metaThemeColor.setAttribute('name', 'theme-color');
    document.head.appendChild(metaThemeColor);
  }
  metaThemeColor.setAttribute(
    'content',
    isNight ? theme.metaThemeColorDark : theme.metaThemeColorLight
  );
}
