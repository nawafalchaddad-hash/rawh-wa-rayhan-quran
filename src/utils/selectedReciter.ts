/**
 * القارئ المعتمد الموحد (الخطوة 23 — مساحة المستخدم).
 *
 * اختيار القارئ في مساحة المستخدم وفي المصحف حالة واحدة محفوظة،
 * فما يُعتمد في أحدهما يظهر في الآخر، ويبقى بعد إعادة الفتح.
 * المعرف من كتالوج القراء الكامل (RECITERS_LIST).
 */

export const SELECTED_RECITER_STORAGE_KEY = 'rwr_selected_reciter_v1';
export const SELECTED_RECITER_EVENT = 'rwr-selected-reciter-changed';

export function getSelectedReciterId(): string | null {
  try {
    const saved = localStorage.getItem(SELECTED_RECITER_STORAGE_KEY);
    return saved && saved.trim() ? saved : null;
  } catch {
    return null;
  }
}

export function saveSelectedReciterId(reciterId: string): void {
  try {
    localStorage.setItem(SELECTED_RECITER_STORAGE_KEY, reciterId);
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(SELECTED_RECITER_EVENT, { detail: reciterId })
    );
  }
}
