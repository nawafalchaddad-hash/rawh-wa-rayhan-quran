/**
 * طبقة إمكانية وصول موحدة (الخطوة 7 من إصلاح موانع الدمج،
 * 2026-12-15): مصيدة تركيز للحوارات المشروطة aria-modal،
 * إعادة التركيز لعنصر الفتح عند الإغلاق، Escape متسق يضغط
 * زر إغلاق الحوار الأعلى، وتنقل بأسهم لوحة المفاتيح بين
 * التبويبات مع مراعاة اتجاه RTL. لا تغيّر محتوى ولا تصميماً؛
 * تعمل على الحوارات القائمة كما هي دون إعادة كتابتها.
 */

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/** الفهرس التالي في قائمة تبويبات عند ضغط مفتاح تنقل. */
export function nextTabIndex(
  key: string,
  current: number,
  count: number,
  rtl: boolean
): number | null {
  if (count <= 0) return null;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  // في RTL التبويب التالي بصرياً إلى اليسار، والسابق إلى اليمين.
  const forwardKey = rtl ? 'ArrowLeft' : 'ArrowRight';
  const backwardKey = rtl ? 'ArrowRight' : 'ArrowLeft';
  if (key === forwardKey || key === 'ArrowDown') {
    return (current + 1) % count;
  }
  if (key === backwardKey || key === 'ArrowUp') {
    return (current - 1 + count) % count;
  }
  return null;
}

function focusableIn(dialog: HTMLElement): HTMLElement[] {
  return Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement
  );
}

function closeButtonIn(dialog: HTMLElement): HTMLElement | null {
  const candidates = Array.from(
    dialog.querySelectorAll<HTMLElement>('button, [role="button"]')
  );
  return (
    candidates.find((el) => el.hasAttribute('data-dialog-close')) ??
    candidates.find((el) =>
      (el.getAttribute('aria-label') ?? '').trim().startsWith('إغلاق')
    ) ??
    candidates.find((el) => (el.getAttribute('title') ?? '').trim().startsWith('إغلاق')) ??
    candidates.find((el) => (el.textContent ?? '').trim() === 'إغلاق') ??
    null
  );
}

let installed = false;

/**
 * يثبّت الطبقة مرة واحدة. يعيد دالة فك التثبيت للاختبار.
 * الحوار الأعلى هو آخر حوار aria-modal في ترتيب المستند،
 * فيعمل التكديس (حوار فوق حوار) دون إعداد خاص من كل مكوّن.
 */
export function installAccessibilityLayer(): () => void {
  if (installed || typeof document === 'undefined') return () => {};
  installed = true;

  const returnFocus = new Map<HTMLElement, HTMLElement | null>();
  let knownDialogs = new Set<HTMLElement>();

  const dialogs = (): HTMLElement[] =>
    Array.from(document.querySelectorAll<HTMLElement>('[aria-modal="true"]'));

  const scan = () => {
    const current = dialogs();
    const currentSet = new Set(current);
    // حوار جديد: احفظ عنصر الفتح وانقل التركيز إلى داخله
    // إن لم يكن التركيز داخله أصلاً (بعض الحوارات تركز ذاتياً).
    for (const dialog of current) {
      if (!knownDialogs.has(dialog)) {
        const active = document.activeElement as HTMLElement | null;
        returnFocus.set(dialog, active && active !== document.body ? active : null);
        if (!dialog.contains(active)) {
          const target =
            dialog.querySelector<HTMLElement>('[autofocus]') ??
            focusableIn(dialog)[0] ??
            dialog;
          if (target === dialog && !dialog.hasAttribute('tabindex')) {
            dialog.setAttribute('tabindex', '-1');
          }
          target.focus({ preventScroll: true });
        }
      }
    }
    // حوار أُغلق: أعد التركيز لعنصر فتحه إن بقي في الصفحة،
    // وإلا لحوار ما زال مفتوحاً تحته.
    for (const dialog of knownDialogs) {
      if (!currentSet.has(dialog)) {
        const back = returnFocus.get(dialog);
        returnFocus.delete(dialog);
        const active = document.activeElement as HTMLElement | null;
        if (!active || active === document.body || !document.contains(active)) {
          if (back && document.contains(back)) {
            back.focus({ preventScroll: true });
          } else if (current.length > 0) {
            const below = current[current.length - 1];
            (focusableIn(below)[0] ?? below).focus({ preventScroll: true });
          }
        }
      }
    }
    knownDialogs = currentSet;
  };

  const observer = new MutationObserver(scan);
  observer.observe(document.body, { childList: true, subtree: true });
  scan();

  const onKeyDown = (event: KeyboardEvent) => {
    // تنقل التبويبات بالأسهم: تركيز وتفعيل معاً كما في
    // نمط ARIA للتبويبات ذات التفعيل التلقائي.
    const tab = (event.target as HTMLElement | null)?.closest?.(
      '[role="tab"]'
    ) as HTMLElement | null;
    if (
      tab &&
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(
        event.key
      )
    ) {
      const list = tab.closest('[role="tablist"]');
      if (list) {
        const tabs = Array.from(
          list.querySelectorAll<HTMLElement>('[role="tab"]:not([disabled])')
        );
        const rtl =
          (list.getAttribute('dir') ??
            document.documentElement.getAttribute('dir') ??
            'rtl') === 'rtl';
        const next = nextTabIndex(event.key, tabs.indexOf(tab), tabs.length, rtl);
        if (next !== null && tabs[next]) {
          event.preventDefault();
          tabs[next].focus();
          tabs[next].click();
          return;
        }
      }
    }

    const open = dialogs();
    if (open.length === 0) return;
    const top = open[open.length - 1];

    if (event.key === 'Escape') {
      const close = closeButtonIn(top);
      if (close) {
        event.preventDefault();
        event.stopPropagation();
        close.click();
      } else if (top.hasAttribute('data-escape-click')) {
        event.preventDefault();
        top.click();
      }
      // حوار بلا زر إغلاق معروف يبقى على سلوكه القائم،
      // ولا يُحبس المستخدم بمنع Escape دون مخرج.
      return;
    }

    if (event.key !== 'Tab') return;
    const items = focusableIn(top);
    if (items.length === 0) {
      event.preventDefault();
      top.focus({ preventScroll: true });
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement as HTMLElement | null;
    if (event.shiftKey && (active === first || !top.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !top.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  };

  document.addEventListener('keydown', onKeyDown, true);

  return () => {
    observer.disconnect();
    document.removeEventListener('keydown', onKeyDown, true);
    installed = false;
  };
}
