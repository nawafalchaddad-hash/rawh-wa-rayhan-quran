/** القراء المستخدمون مؤخراً بمعرفات كتالوج 245 فقط؛ تُكتب عند التشغيل الفعلي */
export const RECENT_RECITERS_KEY = 'rwr_recent_reciters_v1';
export const RECENT_RECITERS_EVENT = 'rwr-recent-reciters-changed';
const MAX_RECENT = 8;

export function getRecentReciterIds(): string[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const parsed = JSON.parse(localStorage.getItem(RECENT_RECITERS_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return Array.from(new Set(parsed.filter((x): x is string => typeof x === 'string' && x.length > 0))).slice(0, MAX_RECENT);
  } catch { return []; }
}

export function recordRecentReciter(reciterId: string | undefined): string[] {
  if (!reciterId) return getRecentReciterIds();
  const updated = [reciterId, ...getRecentReciterIds().filter((id) => id !== reciterId)].slice(0, MAX_RECENT);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(RECENT_RECITERS_KEY, JSON.stringify(updated));
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(RECENT_RECITERS_EVENT, { detail: { ids: updated } }));
  } catch {}
  return updated;
}
