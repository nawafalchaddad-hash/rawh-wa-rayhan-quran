/**
 * تجاوز الوضع الساكن — خيار يحدده المستخدم كلاً في موضعه
 * (قرار المالك 2026-12-17): خيار للقراء في ورقة القراء،
 * وخيار للأذان في قائمة الأذان، ولا يفرض أحدهما الآخر.
 *
 * الحد التقني الصريح: صوت WebView والمتصفح يخرج على قناة
 * الوسائط، ولا تستطيع صفحة الويب وحدها تجاوز صامت الهاتف
 * أو «عدم الإزعاج» أو إيقاف الجهاز. في تطبيق أندرويد يتدخل
 * الجسر الأصلي (MainActivity) عند بدء التشغيل فيرفع مستوى
 * صوت الوسائط إن كان مكتوماً ويطلب تركيزاً صوتياً، ثم يعيد
 * المستوى السابق عند الإيقاف. «عدم الإزعاج» الكلي وإيقاف
 * الهاتف لا يتجاوزهما أي خيار، ويُعلن ذلك في موضع الخيار.
 */

export type SilentBypassKind = 'recitation' | 'adhan';

const RECITATION_KEY = 'rwr-silent-bypass-recitation';

interface RawhAndroidBridge {
  beginSilentBypass?: (kind: string) => void;
  endSilentBypass?: (kind: string) => void;
  setAdhanLockScreen?: (enabled: boolean) => void;
  setRecitationLockScreen?: (enabled: boolean) => void;
}

function androidBridge(): RawhAndroidBridge | null {
  if (typeof window === 'undefined') return null;
  const bridge = (window as unknown as { RawhAndroid?: RawhAndroidBridge }).RawhAndroid;
  return bridge && typeof bridge.beginSilentBypass === 'function' ? bridge : null;
}

/** هل يعمل التطبيق داخل غلاف أندرويد القادر على التدخل؟ */
export function hasSilentBypassBridge(): boolean {
  return androidBridge() !== null;
}

/** خيار القراء: محفوظ وحده، افتراضياً معطّل حتى يختاره المستخدم. */
export function getRecitationSilentBypass(): boolean {
  try {
    return localStorage.getItem(RECITATION_KEY) === '1';
  } catch {
    return false;
  }
}

export function setRecitationSilentBypass(enabled: boolean): void {
  try {
    localStorage.setItem(RECITATION_KEY, enabled ? '1' : '0');
  } catch {
    // التخزين غير متاح: يبقى الخيار للجلسة الحالية فقط عبر الواجهة
  }
  if (!enabled) endSilentBypass('recitation');
}

/**
 * بدء تشغيل صوت من نوعه: لا يتدخل الجسر إلا إن فعّل المستخدم
 * خيار هذا النوع نفسه؛ خيار القراء لا يشغّل الأذان والعكس.
 */
export function beginSilentBypass(kind: SilentBypassKind, enabled: boolean): void {
  if (!enabled) return;
  try {
    androidBridge()?.beginSilentBypass?.(kind);
  } catch {
    // جسر غير متاح: يبقى الصوت على قناة الوسائط كما هو
  }
}

/** نهاية التشغيل أو إيقافه: يعيد الجسر مستوى الصوت السابق. */
export function endSilentBypass(kind: SilentBypassKind): void {
  try {
    androidBridge()?.endSilentBypass?.(kind);
  } catch {
    // ignore
  }
}

/** الإعلان الصريح الذي يظهر بجانب الخيار في موضعه. */
/** خيار الأذان مفعّلاً: يظهر الأذان على شاشة القفل ويوقظ الشاشة. */
export function setAdhanLockScreen(enabled: boolean): void {
  try {
    androidBridge()?.setAdhanLockScreen?.(enabled);
  } catch {
    // متصفح بلا جسر: لا ظهور على شاشة القفل، ويُعلن في الموضع
  }
}

/** خيار القراء مفعّلاً: الاستماع يستمر والشاشة مغلقة ويظهر على شاشة القفل. */
export function setRecitationLockScreen(enabled: boolean): void {
  try {
    androidBridge()?.setRecitationLockScreen?.(enabled);
  } catch {
    // متصفح بلا جسر: يعلن في الموضع
  }
}

export const SILENT_BYPASS_NOTICE =
  'في تطبيق أندرويد يرفع هذا الخيار صوت الوسائط عند التشغيل إن كان مكتوماً ثم يعيده كما كان. ' +
  'في المتصفح لا يمكن تجاوز صامت الهاتف ولا الظهور على شاشة القفل، و«عدم الإزعاج» الكلي أو إيقاف الهاتف لا يتجاوزهما أي خيار.';
