import React, { Dispatch, SetStateAction } from 'react';
import { X, Bookmark, Pencil, Trash2, Plus, CornerDownLeft } from 'lucide-react';
import { toArabicDigits } from '../utils/arabicNumbers';
import { BookmarkRecord, PageAyah } from './mushafData';

/**
 * ورقة الفواصل الملونة والمخصصة (الخطوة 24 المرحلة الخامسة
 * تاليها، 2026-12-15): نقل حرفي من MushafView دون تغيير
 * شكل أو سلوك أو أسماء خصائص. الحالة كلها تبقى في الأب
 * MushafView وتمرر خصائص ونداءات كما هي: الفواصل الملونة
 * الثلاثة المستقلة وتعديل أسمائها وحفظ مواضعها والعودة
 * إليها وتفريغها، وإنشاء فاصل آخر مخصص وقائمته وانتقاله
 * وحذفه. المصدر الموحد للفواصل في mushafBookmarks يبقى
 * كما هو، والحفظ الموحد عبر persistBookmarks في الأب.
 */

export const MushafBookmarksSheet: React.FC<{
  isBookmarksSheetOpen: boolean;
  setIsBookmarksSheetOpen: Dispatch<SetStateAction<boolean>>;
  bookmarks: Record<'red' | 'green' | 'blue', BookmarkRecord>;
  customBookmarks: BookmarkRecord[];
  editingBookmarkId: string | null;
  setEditingBookmarkId: Dispatch<SetStateAction<string | null>>;
  editingBookmarkTitle: string;
  setEditingBookmarkTitle: Dispatch<SetStateAction<string>>;
  persistBookmarks: (
    nextPrimary: Record<'red' | 'green' | 'blue', BookmarkRecord>,
    nextCustom?: BookmarkRecord[]
  ) => void;
  showToast: (msg: string) => void;
  handleClearColoredBookmark: (color: 'red' | 'green' | 'blue') => void;
  handleSetColoredBookmark: (color: 'red' | 'green' | 'blue') => void;
  selectedAyah: PageAyah | null;
  currentSurahName: string;
  handleJumpToBookmark: (bm: BookmarkRecord) => void;
  handleCreateCustomBookmark: (e: React.FormEvent) => void;
  newBookmarkTitle: string;
  setNewBookmarkTitle: Dispatch<SetStateAction<string>>;
  newBookmarkColor: 'red' | 'green' | 'blue';
  setNewBookmarkColor: Dispatch<SetStateAction<'red' | 'green' | 'blue'>>;
}> = ({
  isBookmarksSheetOpen,
  setIsBookmarksSheetOpen,
  bookmarks,
  customBookmarks,
  editingBookmarkId,
  setEditingBookmarkId,
  editingBookmarkTitle,
  setEditingBookmarkTitle,
  persistBookmarks,
  showToast,
  handleClearColoredBookmark,
  handleSetColoredBookmark,
  selectedAyah,
  currentSurahName,
  handleJumpToBookmark,
  handleCreateCustomBookmark,
  newBookmarkTitle,
  setNewBookmarkTitle,
  newBookmarkColor,
  setNewBookmarkColor,
}) => {
  return (
    <>
      {/* =====================================================================
          COLORED BOOKMARKS MANAGER (نظام الفواصل الملونة الثلاثة المستقلة + فاصل آخر)
         ===================================================================== */}
      {isBookmarksSheetOpen && (
        <div
          onClick={() => setIsBookmarksSheetOpen(false)}
          className="fixed inset-0 z-[60] bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
        data-dialog-variant="sheet"
            aria-label="الفواصل الملونة"
            className="w-full max-w-lg bg-[var(--theme-surface)] text-[var(--theme-text)] rounded-t-[26px] sm:rounded-[26px] p-5 shadow-2xl max-h-[88dvh] flex flex-col space-y-4"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[var(--theme-border)]">
              <div>
                <h3 className="text-lg font-bold text-[var(--theme-text)]">الفواصل الملونة</h3>
                <p className="text-xs text-[var(--theme-text-muted)]">
                  احفظ موضع قراءتك في ٣ فواصل ملونة مستقلة أو أنشئ فاصلاً إضافياً
                </p>
              </div>
              <button
                type="button"
                data-dialog-close
                aria-label="إغلاق الفواصل"
                onClick={() => setIsBookmarksSheetOpen(false)}
                className="p-1.5 rounded-full hover:bg-black/5 text-[var(--theme-text-muted)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-0.5">
              {/* The 3 Independent Colored Bookmarks: Red, Green, Blue */}
              <div className="bg-[var(--theme-surface)] rounded-2xl shadow-xs divide-y divide-[var(--theme-surface)] overflow-hidden">
                {(['red', 'green', 'blue'] as const).map((colorKey) => {
                  const bm = bookmarks[colorKey];
                  const iconColor =
                    colorKey === 'red'
                      ? 'text-[#d92d20] fill-[#d92d20]'
                      : colorKey === 'green'
                      ? 'text-[#1b8a4e] fill-[#1b8a4e]'
                      : 'text-[#2563eb] fill-[#2563eb]';
                  const isEditingThis = editingBookmarkId === bm.id;

                  return (
                    <div key={bm.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <Bookmark className={`w-5 h-5 mt-0.5 shrink-0 ${iconColor}`} />
                          <div>
                            {isEditingThis ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={editingBookmarkTitle}
                                  onChange={(e) => setEditingBookmarkTitle(e.target.value)}
                                  className="px-2.5 py-1 rounded-lg border border-[var(--theme-border)] text-sm font-bold bg-[var(--theme-surface)] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextTitle =
                                      editingBookmarkTitle.trim() || bm.title;
                                    persistBookmarks({
                                      ...bookmarks,
                                      [colorKey]: { ...bm, title: nextTitle }
                                    });
                                    setEditingBookmarkId(null);
                                    showToast('تم تعديل اسم الفاصل');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-on-primary)] text-xs font-bold"
                                >
                                  حفظ
                                </button>
                              </div>
                            ) : (
                              <div className="text-[15.5px] font-bold text-[var(--theme-text)]">
                                {bm.title}
                              </div>
                            )}

                            {bm.page > 0 ? (
                              <div className="text-xs text-[var(--theme-text-muted)] mt-0.5">
                                {bm.dateStr} &nbsp;·&nbsp; سورة {bm.surahName}: الآية{' '}
                                {toArabicDigits(bm.ayahNumberInSurah)} - الصفحة{' '}
                                {toArabicDigits(bm.page)}
                              </div>
                            ) : (
                              <div className="text-xs text-[var(--theme-text-muted)] mt-0.5">
                                غير محفوظ حالياً — اضغط «حفظ هنا» لتثبيته
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBookmarkId(bm.id);
                              setEditingBookmarkTitle(bm.title);
                            }}
                            className="p-1.5 rounded-lg text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:bg-[var(--theme-surface)] cursor-pointer"
                            title="تعديل اسم الفاصل"
                            aria-label={`تعديل اسم ${bm.title}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {bm.page > 0 && (
                            <button
                              type="button"
                              onClick={() => handleClearColoredBookmark(colorKey)}
                              className="p-1.5 rounded-lg text-[var(--theme-text-muted)] hover:text-[#d92d20] hover:bg-rose-50 cursor-pointer"
                              title="حذف موضع الفاصل"
                              aria-label={`حذف موضع ${bm.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleSetColoredBookmark(colorKey)}
                          className="flex-1 py-2 px-3 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-on-primary)] text-xs font-bold transition-colors cursor-pointer"
                        >
                          حفظ في هذا الموضع ({selectedAyah?.surah.name || currentSurahName}:{' '}
                          {toArabicDigits(selectedAyah?.numberInSurah || 1)})
                        </button>

                        {bm.page > 0 && (
                          <button
                            type="button"
                            onClick={() => handleJumpToBookmark(bm)}
                            className="py-2 px-3.5 rounded-xl bg-[var(--theme-surface)] hover:bg-[var(--theme-surface-alt)] text-[var(--theme-text)] text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <CornerDownLeft className="w-3.5 h-3.5 text-[var(--theme-primary-text)]" />
                            <span>العودة إليه (ص {toArabicDigits(bm.page)})</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Create Another Custom Bookmark (إنشاء فاصل آخر) */}
              <form
                onSubmit={handleCreateCustomBookmark}
                className="bg-[var(--theme-surface)] rounded-2xl p-4 shadow-xs space-y-3"
              >
                <div className="text-xs font-bold text-[var(--theme-text)] flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-[var(--theme-primary-text)]" />
                  <span>إنشاء فاصل آخر جديد في الموضع الحالي:</span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="اسم الفاصل (مثال: ورد المراجعة، ختمة رمضان)..."
                    value={newBookmarkTitle}
                    onChange={(e) => setNewBookmarkTitle(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-[var(--theme-surface)] border border-[var(--theme-border)] text-xs text-[var(--theme-text)] focus:outline-none focus:border-[var(--theme-primary)]"
                  />

                  <div className="flex items-center gap-1 bg-[var(--theme-surface)] p-1 rounded-xl border border-[var(--theme-border)]">
                    {(['red', 'green', 'blue'] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewBookmarkColor(c)}
                        className={`w-6 h-6 rounded-lg flex items-center justify-center transition-transform ${
                          newBookmarkColor === c ? 'scale-110 ring-2 ring-[var(--theme-hero-bg)]/30' : 'opacity-60'
                        }`}
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-full ${
                            c === 'red'
                              ? 'bg-[#d92d20]'
                              : c === 'green'
                              ? 'bg-[#1b8a4e]'
                              : 'bg-[#2563eb]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>

                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-[var(--theme-primary)] text-[var(--theme-on-primary)] text-xs font-bold shrink-0 cursor-pointer"
                  >
                    إضافة
                  </button>
                </div>
              </form>

              {/* Additional Custom Bookmarks List */}
              {customBookmarks.length > 0 && (
                <div className="bg-[var(--theme-surface)] rounded-2xl shadow-xs divide-y divide-[var(--theme-surface)] overflow-hidden">
                  {customBookmarks.map((cbm) => (
                    <div
                      key={cbm.id}
                      className="p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <Bookmark
                          className="w-4 h-4 shrink-0"
                          style={{ color: cbm.colorHex, fill: cbm.colorHex }}
                        />
                        <div>
                          <div className="text-sm font-bold text-[var(--theme-text)]">{cbm.title}</div>
                          <div className="text-[11.5px] text-[var(--theme-text-muted)]">
                            {cbm.dateStr} · {cbm.surahName}:{' '}
                            {toArabicDigits(cbm.ayahNumberInSurah)} - الصفحة{' '}
                            {toArabicDigits(cbm.page)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleJumpToBookmark(cbm)}
                          className="px-2.5 py-1 rounded-lg bg-[var(--theme-surface)] hover:bg-[var(--theme-surface-alt)] text-[var(--theme-primary-text)] text-xs font-bold cursor-pointer"
                        >
                          انتقال
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const filtered = customBookmarks.filter((x) => x.id !== cbm.id);
                            persistBookmarks(bookmarks, filtered);
                            showToast('تم حذف الفاصل');
                          }}
                          className="p-1.5 rounded-lg text-[var(--theme-text-muted)] hover:text-[#d92d20] cursor-pointer"
                          aria-label={`حذف ${cbm.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
