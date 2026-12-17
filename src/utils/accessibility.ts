/**
 * مدير تكديس الطبقات وطبقة إمكانية الوصول الموحدة.
 *
 * سلّم الطبقات الموثق (الخطوة 1، 2026-12-16):
 *   0–29   محتوى الصفحة وبطاقاتها
 *   30     سطح المصحف الكامل وأشرطته الداخلية
 *   40     الشريطان العلوي والسفلي العامان
 *   45     القوائم المنسدلة والشرائط العائمة غير النمطية
 *   1000+  النوافذ النمطية aria-modal، بترتيب فتحها فعلاً:
 *          كل نافذة لاحقة أعلى من سابقتها بعشر درجات، فيقع
 *          ما يُفتح من نافذة (المكتبة، القراءات) فوق فاتحه دائماً
 *   2000   تنبيه تحديث التطبيق
 *
 * نموذج ورقة «المزيد» محسوم صراحة: نافذة نمطية فوق الشريط
 * السفلي، والشريط تحتها خامل تماماً ما دامت مفتوحة.
 *
 * المدير يسجّل النوافذ بترتيب ظهورها (الفتح) لا بترتيبها في
 * المستند، ويمنح الأعلى فعلاً الطبقة والتركيز وEscape، ويعزل
 * الخلفية بـinert وaria-hidden عن النقر والتركيز وقارئ الشاشة،
 * ويقفل تمرير الصفحة ما دامت نافذة مفتوحة ولو تداخلت النوافذ.
 */

export const LAYER_SCALE = {
  content: 0,
  mushafSurface: 30,
  appBars: 40,
  menusAndFloating: 45,
  dialogsBase: 1000,
  dialogStep: 10,
  updateBanner: 2000,
} as const;

/**
 * مكدس رجوع واحد لكل التطبيق (2026-12-17): زر رجوع الهاتف
 * وEscape يغلقان الأعلى أولاً دائماً، بترتيب أولوية ثابت:
 * دعاء البداية، قائمة منسدلة/كبسولة، تأكيد داخلي، طي
 * توسّع (المزيد/التفسير/قسم إعدادات)، نافذة نمطية، انسدال
 * آية، تظليل آية، صفحة فقط، الشاشة السابقة، ثم الخروج.
 * كل حالة تسجّل معالجها ما دامت قائمة فقط، وحارس تاريخ
 * واحد يغطي المكدس كله فلا يخرج الرجوع من التطبيق ما دام
 * شيء مفتوحاً. غلاف أندرويد يستدعي handleBackPress قبل
 * الخروج من ملء الشاشة فلا يتجاوز الانسدال المفتوح داخلها.
 */
export const BACK_PRIORITY = {
  splash: 120,
  dropdown: 110,
  confirm: 100,
  collapse: 90,
  dialog: 80,
  // طيّ توسّع خارج نافذة نمطية (انسدال الآية «المزيد») أدنى
  // من النافذة المفتوحة فوقه، فالرجوع يغلق النافذة العليا
  // أولاً ولا يطوي ما خلفها؛ أما الطيّ داخل نافذة (تفسير/
  // إعدادات) فيبقى collapse الأعلى منها.
  collapseOutsideDialog: 75,
  ayahMenu: 70,
  highlight: 60,
  pureReading: 50,
  screen: 40,
} as const;

type BackHandlerFn = () => boolean;
interface BackEntry {
  priority: number;
  seq: number;
  fn: BackHandlerFn;
}

const backEntries = new Set<BackEntry>();
let backSeq = 0;
let dialogBackFn: BackHandlerFn | null = null;
let ayahSheetBackFn: BackHandlerFn | null = null;
let backGuardSync: (() => void) | null = null;

export function registerBackHandler(
  priority: number,
  fn: BackHandlerFn
): () => void {
  const entry: BackEntry = { priority, seq: ++backSeq, fn };
  backEntries.add(entry);
  backGuardSync?.();
  return () => {
    backEntries.delete(entry);
    backGuardSync?.();
  };
}

export function hasBackHandlers(): boolean {
  return backEntries.size > 0;
}

/** ينفّذ أعلى معالج رجوع قائم؛ true إن استُهلك الرجوع. */
export function handleBackPress(minPriority = 0): boolean {
  const entries = Array.from(backEntries).filter((e) => e.priority >= minPriority);
  // انسدال الآية غير النمطي طبقة بأولويته المعلنة: طيّ
  // «المزيد» فوقه، وإغلاقه فوق التظليل، ولا يسبق نافذة
  // نمطية مفتوحة فوقه (كالقراء) فيغلقها الرجوع أولاً.
  if (ayahSheetBackFn && BACK_PRIORITY.ayahMenu >= minPriority) {
    entries.push({ priority: BACK_PRIORITY.ayahMenu, seq: 0, fn: ayahSheetBackFn });
  }
  entries.sort((a, b) => b.priority - a.priority || b.seq - a.seq);
  let dialogTried = false;
  for (const entry of entries) {
    if (entry.priority < BACK_PRIORITY.dialog && dialogBackFn && !dialogTried) {
      dialogTried = true;
      if (dialogBackFn()) return true;
    }
    if (entry.fn()) return true;
  }
  if (!dialogTried && dialogBackFn && dialogBackFn()) return true;
  return false;
}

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

/** جذر الطبقة: الحوار نفسه إن كان ثابتاً، وإلا أبوه الثابت الحامل للخلفية. */
function layerRootOf(dialog: HTMLElement): HTMLElement {
  if (getComputedStyle(dialog).position === 'fixed') return dialog;
  const parent = dialog.parentElement;
  if (parent && getComputedStyle(parent).position === 'fixed') return parent;
  return dialog;
}

interface IsolatedState {
  inert: boolean;
  ariaHidden: string | null;
}

let installed = false;

export function installAccessibilityLayer(): () => void {
  if (installed || typeof document === 'undefined') return () => {};
  installed = true;

  // مكدس صريح بترتيب الفتح: الأعلى هو آخر عنصر.
  const stack: HTMLElement[] = [];
  const returnFocus = new Map<HTMLElement, HTMLElement | null>();
  const isolated = new Map<HTMLElement, IsolatedState>();
  let savedBodyOverflow: string | null = null;
  // حارس سجل التاريخ: مدخل واحد ما دامت طبقة مفتوحة، فيغلق
  // زر الرجوع الطبقة العليا بدل مغادرة التطبيق.
  // suppressPops عدّاد لا علم: إزالة الحارس الاصطناعية
  // (history.back عند إغلاق آخر طبقة من الواجهة) رحلة تاريخ
  // غير متزامنة، وكل رحلة معلّقة تستهلك popstate واحداً
  // بعينه قبل أي مزامنة جديدة.
  let historyGuard = false;
  let suppressPops = 0;
  let savedHtmlOverflow: string | null = null;

  // شاشة بداية الفتح ليست نافذة يديرها هذا المدير: لا عزل
  // inert للتطبيق خلفها، ولا قفل تمرير، ولا حارس تاريخ.
  // إصلاح 2026-12-17: على هاتف المالك تجمّد لمس المصحف بعد
  // انتهاء الدعاء تلقائياً؛ عزل التطبيق كله عند كل ظهور
  // للشاشة (وكل استئناف يعيدها) ثم رفع العزل عند إزالتها
  // ترك التطبيق مرئياً بلا استجابة للمس. الشاشة نفسها طبقة
  // كاملة تلتقط اللمس ما دامت ظاهرة وتُزال نهائياً عند
  // الانتقال، فلا حاجة لعزل ما خلفها.
  const dialogsInDom = (): HTMLElement[] =>
    Array.from(
      document.querySelectorAll<HTMLElement>(
        '[aria-modal="true"]:not([data-launch-splash])'
      )
    );

  const restoreIsolation = () => {
    for (const [el, prev] of isolated) {
      if (!prev.inert && !el.hasAttribute('data-preserve-inert')) el.removeAttribute('inert');
      if (prev.ariaHidden === null) el.removeAttribute('aria-hidden');
      else el.setAttribute('aria-hidden', prev.ariaHidden);
    }
    isolated.clear();
  };

  /** عزل كل ما ليس النافذة العليا ولا حاملاً لها. */
  const applyIsolation = () => {
    restoreIsolation();
    const top = stack[stack.length - 1];
    if (!top) return;
    const root = layerRootOf(top);
    let node: HTMLElement | null = root;
    while (node && node !== document.body) {
      const parent: HTMLElement | null = node.parentElement;
      if (!parent) break;
      for (const sibling of Array.from(parent.children)) {
        if (sibling === node || !(sibling instanceof HTMLElement)) continue;
        if (['SCRIPT', 'STYLE', 'LINK'].includes(sibling.tagName)) continue;
        if (!isolated.has(sibling)) {
          isolated.set(sibling, {
            inert: sibling.hasAttribute('inert'),
            ariaHidden: sibling.getAttribute('aria-hidden'),
          });
        }
        sibling.setAttribute('inert', '');
        sibling.setAttribute('aria-hidden', 'true');
      }
      node = parent;
    }
  };

  const applyScrollLock = () => {
    if (stack.length > 0) {
      if (savedBodyOverflow === null) {
        savedBodyOverflow = document.body.style.overflow;
        savedHtmlOverflow = document.documentElement.style.overflow;
        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';
      }
    } else if (savedBodyOverflow !== null) {
      document.body.style.overflow = savedBodyOverflow;
      document.documentElement.style.overflow = savedHtmlOverflow ?? '';
      savedBodyOverflow = null;
      savedHtmlOverflow = null;
    }
  };

  const applyLayers = () => {
    stack.forEach((dialog, index) => {
      const root = layerRootOf(dialog);
      root.style.zIndex = String(
        LAYER_SCALE.dialogsBase + index * LAYER_SCALE.dialogStep
      );
      root.dataset.layerIndex = String(index);
      dialog.dataset.layerIndex = String(index);
    });
  };

  const ayahSheet = (): HTMLElement | null =>
    document.querySelector<HTMLElement>('[data-nonmodal-sheet="ayah"]');

  // ورقة الآية غير نمطية لكن تركيزها يُدار هنا: ينتقل إليها
  // عند الفتح ويعود لمقطع الآية المحددة (أو لفاتحها) عند الإغلاق.
  let trackedAyahSheet: HTMLElement | null = null;
  let ayahReturnFocus: HTMLElement | null = null;

  const syncAyahSheetFocus = () => {
    const sheet = ayahSheet();
    if (sheet && sheet !== trackedAyahSheet) {
      trackedAyahSheet = sheet;
      const active = document.activeElement as HTMLElement | null;
      ayahReturnFocus =
        document.querySelector<HTMLElement>('[data-ayah-focus-target]') ??
        (active && active !== document.body && !sheet.contains(active)
          ? active
          : null);
      if (!sheet.contains(active)) {
        const target =
          sheet.querySelector<HTMLElement>('[tabindex="-1"]') ??
          closeButtonIn(sheet) ??
          sheet;
        if (target === sheet && !sheet.hasAttribute('tabindex')) {
          sheet.setAttribute('tabindex', '-1');
        }
        target.focus({ preventScroll: true });
        // باللمس يصل click الصفحة بعد تركيب الورقة فيعيد
        // التركيز إلى BODY؛ إعادة تركيز مؤجلة قصيرة تثبّته
        // داخل الورقة ما دامت مفتوحة ولم ينتقل لعنصر آخر.
        for (const delay of [60, 180]) {
          window.setTimeout(() => {
            const now = document.activeElement as HTMLElement | null;
            if (
              trackedAyahSheet === sheet &&
              document.contains(sheet) &&
              (!now || now === document.body || !document.contains(now))
            ) {
              target.focus({ preventScroll: true });
            }
          }, delay);
        }
      }
    } else if (!sheet && trackedAyahSheet) {
      trackedAyahSheet = null;
      const back =
        document.querySelector<HTMLElement>('[data-ayah-focus-target]') ??
        ayahReturnFocus;
      ayahReturnFocus = null;
      const active = document.activeElement as HTMLElement | null;
      if (
        back &&
        document.contains(back) &&
        (!active || active === document.body || !document.contains(active))
      ) {
        back.focus({ preventScroll: true });
      }
    }
  };

  const anyBackLayerOpen = (): boolean =>
    stack.length > 0 || ayahSheet() !== null || hasBackHandlers();

  const armHistoryGuard = () => {
    if (historyGuard) return;
    historyGuard = true;
    try { window.history.pushState({ rwrDialogGuard: true }, ''); } catch { historyGuard = false; }
  };

  const syncHistoryGuard = () => {
    // رحلة إزالة اصطناعية معلّقة: لا دفع حارس جديد فوقها،
    // فالدفع أثناء رحلة معلّقة يترك المؤشر على المدخل الذي
    // قبل الحارس والحارس الجديد مدخلاً أمامياً لا يصله زر
    // الرجوع فيخرج من التطبيق وطبقة مفتوحة. عند وصول
    // popstate المعلّق يعيد onPopState المزامنة فيُسلَّح
    // الحارس حينها إن فُتحت طبقة في أثناء الانتظار.
    if (suppressPops > 0) return;
    if (anyBackLayerOpen()) {
      armHistoryGuard();
    } else if (historyGuard) {
      historyGuard = false;
      suppressPops += 1;
      try { window.history.back(); } catch { suppressPops -= 1; }
    }
  };

  const closeTopDialog = (): boolean => {
    const top = stack[stack.length - 1];
    if (!top) return false;
    const close = closeButtonIn(top);
    if (close) { close.click(); return true; }
    if (top.hasAttribute('data-escape-click')) { top.click(); return true; }
    const root = layerRootOf(top);
    if (root.hasAttribute('data-escape-click')) { root.click(); return true; }
    return false;
  };
  const closeAyahSheet = (): boolean => {
    const sheet = ayahSheet();
    if (!sheet) return false;
    const close = closeButtonIn(sheet);
    if (close) { close.click(); return true; }
    return false;
  };

  dialogBackFn = closeTopDialog;
  ayahSheetBackFn = closeAyahSheet;
  backGuardSync = syncHistoryGuard;
  // جسر غلاف أندرويد: يسأل المكدس قبل الخروج من ملء الشاشة
  // أو من التطبيق، فيغلق الرجوع الأعلى أولاً في كل موضع.
  (window as unknown as { __rwrHandleBack?: () => boolean }).__rwrHandleBack =
    () => {
      const handled = handleBackPress();
      if (handled) requestAnimationFrame(scan);
      return handled;
    };

  const onPopState = () => {
    if (suppressPops > 0) {
      // وصول رحلة الإزالة الاصطناعية: زامِن الآن، فيُسلَّح
      // حارس جديد إن فُتحت طبقة أثناء تعليقها.
      suppressPops -= 1;
      syncHistoryGuard();
      return;
    }
    if (!historyGuard) return;
    historyGuard = false;
    if (!handleBackPress()) {
      if (anyBackLayerOpen()) {
        // طبقة بلا معالج مستهلك معروف (نافذة بلا زر إغلاق):
        // يبقى الحارس فلا يخرج الرجوع التالي من التطبيق.
        armHistoryGuard();
      } else {
        // الحارس ابتلع ضغطة رجوع عند الجذر بلا شيء مفتوح
        // (أُعيد تسليحه قبل أن يزيله المسح): أكمل الرحلة
        // خروجاً كما قصدت الضغطة، فلا ضغطة ميتة ولا فخ
        // يمنع الخروج مهما تكرر الرجوع.
        try { window.history.back(); } catch { /* بيئة بلا تاريخ */ }
      }
      return;
    }
    // إعادة تسليح فورية متزامنة لا تنتظر مسح الإطار التالي:
    // رجوع سريع مزدوج قبل requestAnimationFrame كان يجد
    // التاريخ بلا حارس فيخرج من التطبيق وطبقة أخرى مفتوحة
    // تحته. التسجيلات لحظة الإغلاق قد تشمل الطبقة المغلقة
    // تواً، فالتسليح احترازي والمسح التالي يزيل الحارس
    // اصطناعياً إن لم يبق شيء مفتوحاً فعلاً.
    if (anyBackLayerOpen()) armHistoryGuard();
    requestAnimationFrame(scan);
  };

  const scan = () => {
    const current = dialogsInDom();
    const currentSet = new Set(current);

    // نوافذ أُغلقت: أخرجها من المكدس وأعد التركيز لفاتحها
    // أو للنافذة التي صارت عليا تحتها.
    for (let i = stack.length - 1; i >= 0; i--) {
      const dialog = stack[i];
      if (!currentSet.has(dialog)) {
        stack.splice(i, 1);
        const back = returnFocus.get(dialog);
        returnFocus.delete(dialog);
        const active = document.activeElement as HTMLElement | null;
        if (!active || active === document.body || !document.contains(active)) {
          // العزل يُرفع أولاً حتى لا يكون هدف التركيز خاملاً.
          applyIsolation();
          if (back && document.contains(back) && !back.closest('[inert]')) {
            back.focus({ preventScroll: true });
          } else if (
            stack.length === 0 &&
            document.querySelector<HTMLElement>('[data-testid="bottomnav-more"]')
          ) {
            // فاتح زال مع ورقته: العودة لزر «المزيد» نفسه
            document
              .querySelector<HTMLElement>('[data-testid="bottomnav-more"]')!
              .focus({ preventScroll: true });
          } else if (stack.length > 0) {
            const below = stack[stack.length - 1];
            (focusableIn(below)[0] ?? below).focus({ preventScroll: true });
          }
        }
      }
    }

    // نوافذ جديدة: تُدفع فوق المكدس بترتيب ظهورها، ويُنقل
    // التركيز إلى أعلاها إن لم يكن داخلها أصلاً.
    let opened: HTMLElement | null = null;
    for (const dialog of current) {
      if (!stack.includes(dialog)) {
        const active = document.activeElement as HTMLElement | null;
        // نافذة تُفتح من نافذة ستُغلق (إعدادات/حفظ من «المزيد»):
        // عودة التركيز ترث فاتح النافذة الأم، وإلا ضاعت إلى
        // BODY لأن زر الفتح نفسه يزول مع ورقة «المزيد».
        const parentDialog = stack.find(
          (d) => active && d.contains(active)
        );
        const inherited = parentDialog
          ? returnFocus.get(parentDialog)
          : undefined;
        returnFocus.set(
          dialog,
          inherited && document.contains(inherited)
            ? inherited
            : active && active !== document.body
              ? active
              : null
        );
        stack.push(dialog);
        opened = dialog;
      }
    }

    applyLayers();
    applyIsolation();
    // صمام أمان ضد تجمّد اللمس: بلا نافذة مفتوحة لا يبقى
    // inert ولا aria-hidden عالقاً على التطبيق مهما كان سببه
    if (stack.length === 0) {
      document
        .querySelectorAll<HTMLElement>('[inert]:not([data-preserve-inert])')
        .forEach((el) => el.removeAttribute('inert'));
    }
    applyScrollLock();
    syncAyahSheetFocus();
    syncHistoryGuard();

    if (opened && stack[stack.length - 1] === opened) {
      const active = document.activeElement as HTMLElement | null;
      if (!opened.contains(active)) {
        const target =
          opened.querySelector<HTMLElement>('[autofocus]') ??
          focusableIn(opened)[0] ??
          opened;
        if (target === opened && !opened.hasAttribute('tabindex')) {
          opened.setAttribute('tabindex', '-1');
        }
        target.focus({ preventScroll: true });
      }
    }
  };

  const observer = new MutationObserver(scan);
  observer.observe(document.body, { childList: true, subtree: true });
  scan();

  const onKeyDown = (event: KeyboardEvent) => {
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

    // Escape يتبع مكدس الرجوع نفسه: الأعلى أولاً في كل موضع
    if (event.key === 'Escape') {
      if (handleBackPress(BACK_PRIORITY.pureReading)) {
        event.preventDefault();
        event.stopPropagation();
        requestAnimationFrame(scan);
      }
      return;
    }
    if (stack.length === 0) return;
    const top = stack[stack.length - 1];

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
  window.addEventListener('popstate', onPopState);

  return () => {
    observer.disconnect();
    document.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('popstate', onPopState);
    restoreIsolation();
    stack.length = 0;
    applyScrollLock();
    installed = false;
  };
}
