/**
 * دعوة تثبيت التطبيق (PWA) — الخطوة 23.
 *
 * التقاط مبكر مفرد لحدث `beforeinstallprompt` يُركَّب في `main.tsx`
 * قبل تركيب الواجهة، فيشاركه زر التثبيت أينما ظهر (اللوحة وتنبيه
 * الأذان) بحالة واحدة، ولا يفوت الحدث إن أطلقه المتصفح قبل فتح أي
 * نافذة. الحدث أحادي الاستعمال: يُصفَّر بعد أي نتيجة، قبولاً أو
 * رفضاً أو خطأ، فلا يبقى زر ظاهر يستدعي حدثاً مستهلَكاً. وبعد الرفض
 * مهلة تهدئة محفوظة حتى لا تلحّ الدعوة عند كل فتح.
 *
 * على iOS لا يطلق Safari الحدث أصلاً، فتُعرض إرشادات يدوية
 * «مشاركة ثم إضافة إلى الشاشة الرئيسية» بدل زر ميت، مع كشف
 * iPadOS الحديث الذي يعرّف نفسه Macintosh. ولا تظهر الدعوة لمن
 * يعمل في الوضع المستقل أو بعد التثبيت.
 */

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const INSTALL_DISMISSED_AT_KEY = 'rwr_pwa_install_dismissed_at';
/** مهلة التهدئة بعد رفض الدعوة: أربعة عشر يوماً. */
export const INSTALL_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000;

export interface PWAInstallState {
  /** حدث التثبيت المحفوظ من المتصفح، أو null إن لم يتوفر/استهلِك. */
  deferredPrompt: BeforeInstallPromptEvent | null;
  /** يعمل الآن في الوضع المستقل (مثبّتاً على الشاشة الرئيسية). */
  isStandalone: boolean;
  /** وصل حدث appinstalled أو قُبلت الدعوة في هذه الجلسة. */
  isInstalled: boolean;
  isIOS: boolean;
  /** وقت آخر رفض محفوظ، أو null. */
  dismissedAt: number | null;
}

/** كشف iOS شاملاً iPadOS الحديث المعرّف نفسه Macintosh بشاشة لمس. */
export function detectIOSDevice(
  userAgent: string,
  maxTouchPoints: number,
): boolean {
  const ua = userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return true;
  return ua.includes('macintosh') && maxTouchPoints > 1;
}

export function isCooldownActive(
  dismissedAt: number | null,
  now: number,
): boolean {
  if (dismissedAt === null || !Number.isFinite(dismissedAt)) return false;
  return now - dismissedAt < INSTALL_COOLDOWN_MS;
}

/**
 * هل تظهر دعوة التثبيت؟ لا في الوضع المستقل ولا بعد التثبيت ولا
 * أثناء مهلة التهدئة، وتظهر فقط إن توفر حدث المتصفح أو كان الجهاز
 * iOS حيث الإرشاد اليدوي هو الوسيلة.
 */
export function shouldShowInstall(
  state: Pick<
    PWAInstallState,
    'deferredPrompt' | 'isStandalone' | 'isInstalled' | 'isIOS' | 'dismissedAt'
  >,
  now: number,
): boolean {
  if (state.isStandalone || state.isInstalled) return false;
  if (isCooldownActive(state.dismissedAt, now)) return false;
  return state.deferredPrompt !== null || state.isIOS;
}

function readDismissedAt(): number | null {
  try {
    const raw = window.localStorage.getItem(INSTALL_DISMISSED_AT_KEY);
    const value = raw === null ? NaN : Number(raw);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

function detectStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone ===
      true
  );
}

let state: PWAInstallState = {
  deferredPrompt: null,
  isStandalone: false,
  isInstalled: false,
  isIOS: false,
  dismissedAt: null,
};

const listeners = new Set<() => void>();
let captureInstalled = false;

function setState(patch: Partial<PWAInstallState>): void {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}

export function getPWAInstallState(): PWAInstallState {
  return state;
}

export function subscribePWAInstall(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * التقاط مبكر مفرد: يُستدعى مرة واحدة في main.tsx قبل تركيب
 * الواجهة. الاستدعاءات اللاحقة لا تركّب مستمعين مكررين.
 */
export function initPWAInstallCapture(): void {
  if (captureInstalled || typeof window === 'undefined') return;
  captureInstalled = true;

  setState({
    isStandalone: detectStandalone(),
    isIOS: detectIOSDevice(
      window.navigator.userAgent,
      window.navigator.maxTouchPoints ?? 0,
    ),
    dismissedAt: readDismissedAt(),
  });

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    setState({ deferredPrompt: event as BeforeInstallPromptEvent });
  });

  window.addEventListener('appinstalled', () => {
    setState({ isInstalled: true, deferredPrompt: null });
  });

  const displayMode = window.matchMedia('(display-mode: standalone)');
  const onDisplayModeChange = () => {
    setState({ isStandalone: detectStandalone() });
  };
  if (typeof displayMode.addEventListener === 'function') {
    displayMode.addEventListener('change', onDisplayModeChange);
  }
}

/**
 * استدعاء دعوة التثبيت الأصلية. يُصفَّر الحدث بعد أي نتيجة لأن
 * المتصفح لا يقبل استدعاءه مرتين، ويُحفظ وقت الرفض لمهلة التهدئة.
 */
export async function promptPWAInstall(): Promise<boolean> {
  const deferredPrompt = state.deferredPrompt;
  if (!deferredPrompt) return false;
  try {
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setState({ isInstalled: true, deferredPrompt: null });
      return true;
    }
    const dismissedAt = Date.now();
    try {
      window.localStorage.setItem(
        INSTALL_DISMISSED_AT_KEY,
        String(dismissedAt),
      );
    } catch {
      // التخزين قد يكون محجوباً؛ تبقى التهدئة في ذاكرة الجلسة.
    }
    setState({ deferredPrompt: null, dismissedAt });
    return false;
  } catch (error) {
    console.warn('Install prompt error:', error);
    setState({ deferredPrompt: null });
    return false;
  }
}
