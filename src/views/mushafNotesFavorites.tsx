import React, { Dispatch, SetStateAction } from 'react';
import { X, Star, Pencil, Trash2 } from 'lucide-react';
import { toArabicDigits } from '../utils/arabicNumbers';
import { AyahNoteRecord, FavoriteAyahRecord, PageAyah } from './mushafData';

/**
 * نافذتا الملاحظات والآيات المفضلة (الخطوة 24 المرحلة
 * الخامسة تاليها، 2026-12-15): نقل حرفي من MushafView دون
 * تغيير شكل أو سلوك أو أسماء خصائص. الحالة كلها تبقى في
 * الأب MushafView وتمرر خصائص ونداءات كما هي: ملاحظة الآية
 * المحددة وحفظها وحذفها وقائمة جميع الملاحظات والانتقال
 * منها، وقائمة الآيات المفضلة والانتقال منها وحذفها.
 */

export const MushafNotesModal: React.FC<{
  isNotesOpen: boolean;
  setIsNotesOpen: Dispatch<SetStateAction<boolean>>;
  selectedAyah: PageAyah | null;
  currentPage: number;
  noteDraftText: string;
  setNoteDraftText: Dispatch<SetStateAction<string>>;
  selectedAyahSavedNote: AyahNoteRecord | undefined;
  handleDeleteAyahNote: (key: string) => void;
  handleSaveAyahNote: () => void;
  getAyahKey: (ayah: PageAyah | null) => string;
  ayahNotes: Record<string, AyahNoteRecord>;
  setIsAyahSheetOpen: Dispatch<SetStateAction<boolean>>;
  goToPage: (
    newPage: number,
    targetAyahNumInSurah?: number,
    targetSurahNum?: number,
    targetPosition?: 'first' | 'last'
  ) => void;
}> = ({
  isNotesOpen,
  setIsNotesOpen,
  selectedAyah,
  currentPage,
  noteDraftText,
  setNoteDraftText,
  selectedAyahSavedNote,
  handleDeleteAyahNote,
  handleSaveAyahNote,
  getAyahKey,
  ayahNotes,
  setIsAyahSheetOpen,
  goToPage,
}) => {
  return (
    <>
      {/* =====================================================================
          NOTES MODAL (الملاحظات والتدبر الشخصي على الآيات)
         ===================================================================== */}
      {isNotesOpen && selectedAyah && (
        <div
                onClick={() => setIsNotesOpen(false)}
          className="fixed inset-0 z-[60] bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
        data-dialog-variant="sheet"
            aria-label="ملاحظات الآية"
            className="w-full max-w-lg bg-[var(--theme-surface)] text-[var(--theme-text)] rounded-t-[26px] sm:rounded-[26px] p-5 shadow-2xl max-h-[88dvh] flex flex-col space-y-4"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[var(--theme-border)]">
              <div className="flex items-center gap-2">
                <Pencil className="w-5 h-5 text-[var(--theme-primary-text)]" />
                <div>
                  <h3 className="font-bold text-base text-[var(--theme-text)]">الملاحظات</h3>
                  <p className="text-xs text-[var(--theme-text-muted)]">
                    {selectedAyah.surah.name}: الآية{' '}
                    {toArabicDigits(selectedAyah.numberInSurah)} (صفحة{' '}
                    {toArabicDigits(currentPage)})
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-dialog-close
                aria-label="إغلاق ملاحظات الآية"
                onClick={() => setIsNotesOpen(false)}
                className="p-1.5 rounded-full hover:bg-black/5 text-[var(--theme-text-muted)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-[var(--theme-surface)] rounded-2xl p-3.5 border border-[var(--theme-border)] space-y-2.5">
              <p
                data-quran-preserve="true"
                dir="rtl"
                className="font-mushaf-uthmani text-base text-[var(--theme-text)] line-clamp-2"
              >
                ﴿ {selectedAyah.text} ﴾
              </p>
              <textarea
                rows={3}
                value={noteDraftText}
                onChange={(e) => setNoteDraftText(e.target.value)}
                placeholder="اكتب ملاحظتك أو فائدتك التدبرية حول هذه الآية..."
                className="w-full p-3 rounded-xl bg-[var(--theme-surface)] border border-[var(--theme-border)] text-sm text-[var(--theme-text)] focus:outline-none focus:border-[var(--theme-primary)]"
              />
              <div className="flex items-center justify-end gap-2">
                {selectedAyahSavedNote && (
                  <button
                    type="button"
                    onClick={() => handleDeleteAyahNote(getAyahKey(selectedAyah))}
                    className="px-3 py-2 rounded-xl bg-rose-50 text-[#d92d20] text-xs font-bold cursor-pointer"
                  >
                    حذف الملاحظة
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSaveAyahNote}
                  className="px-5 py-2 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-on-primary)] text-xs font-bold cursor-pointer"
                >
                  حفظ الملاحظة
                </button>
              </div>
            </div>

            {/* All Saved Notes List */}
            {Object.values(ayahNotes).length > 0 && (
              <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
                <div className="text-xs font-bold text-[var(--theme-text-muted)] px-1">
                  جميع ملاحظاتك المحفوظة ({toArabicDigits(Object.values(ayahNotes).length)}):
                </div>
                {Object.values(ayahNotes).map((n) => (
                  <div
                    key={n.id}
                    className="bg-[var(--theme-surface)] rounded-2xl p-3.5 border border-[var(--theme-border)] space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--theme-primary-text)]">
                        سورة {n.surahName}: الآية {toArabicDigits(n.ayahNumberInSurah)} (ص{' '}
                        {toArabicDigits(n.page)})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setIsNotesOpen(false);
                            setIsAyahSheetOpen(false);
                            goToPage(n.page, n.ayahNumberInSurah, n.surahNumber);
                          }}
                          className="text-xs font-bold text-[var(--theme-primary-text)] hover:underline cursor-pointer"
                        >
                          انتقال
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAyahNote(n.key)}
                          className="text-[var(--theme-text-muted)] hover:text-[#d92d20] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[var(--theme-text)] leading-relaxed">{n.noteText}</p>
                    <span className="text-[10.5px] text-[var(--theme-text-muted)] block">{n.updatedAt}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </>
  );
};

export const MushafFavoritesModal: React.FC<{
  isFavoritesModalOpen: boolean;
  setIsFavoritesModalOpen: Dispatch<SetStateAction<boolean>>;
  favoriteAyahs: Record<string, FavoriteAyahRecord>;
  setFavoriteAyahs: Dispatch<SetStateAction<Record<string, FavoriteAyahRecord>>>;
  setIsAyahSheetOpen: Dispatch<SetStateAction<boolean>>;
  goToPage: (
    newPage: number,
    targetAyahNumInSurah?: number,
    targetSurahNum?: number,
    targetPosition?: 'first' | 'last'
  ) => void;
}> = ({
  isFavoritesModalOpen,
  setIsFavoritesModalOpen,
  favoriteAyahs,
  setFavoriteAyahs,
  setIsAyahSheetOpen,
  goToPage,
}) => {
  return (
    <>
      {/* =====================================================================
          FAVORITE AYAHS MODAL (الآيات المفضلة المحفوظة)
         ===================================================================== */}
      {isFavoritesModalOpen && (
        <div
                onClick={() => setIsFavoritesModalOpen(false)}
          className="fixed inset-0 z-[60] bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
        data-dialog-variant="sheet"
            aria-label="الآيات المفضلة"
            className="w-full max-w-lg bg-[var(--theme-surface)] text-[var(--theme-text)] rounded-t-[26px] sm:rounded-[26px] p-5 shadow-2xl max-h-[85dvh] flex flex-col space-y-3.5"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[var(--theme-border)]">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-[var(--theme-primary-text)] fill-[var(--theme-primary)]" />
                <h3 className="font-bold text-base text-[var(--theme-text)]">
                  الآيات المفضلة ({toArabicDigits(Object.values(favoriteAyahs).length)})
                </h3>
              </div>
              <button
                type="button"
                data-dialog-close
                aria-label="إغلاق الآيات المفضلة"
                onClick={() => setIsFavoritesModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-black/5 text-[var(--theme-text-muted)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5">
              {Object.values(favoriteAyahs).length === 0 ? (
                <div className="py-12 text-center text-xs text-[var(--theme-text-muted)]">
                  لم تقم بإضافة آيات إلى المفضلة بعد. اضغط على أيقونة المفضلة في قائمة الآية لحفظها.
                </div>
              ) : (
                Object.values(favoriteAyahs).map((fav) => (
                  <div
                    key={fav.key}
                    className="bg-[var(--theme-surface)] rounded-2xl p-3.5 border border-[var(--theme-border)] space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--theme-primary-text)]">
                        سورة {fav.surahName}: الآية {toArabicDigits(fav.ayahNumberInSurah)} · ص{' '}
                        {toArabicDigits(fav.page)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setIsFavoritesModalOpen(false);
                            setIsAyahSheetOpen(false);
                            goToPage(fav.page, fav.ayahNumberInSurah, fav.surahNumber);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[var(--theme-surface)] text-[var(--theme-primary-text)] text-xs font-bold cursor-pointer"
                        >
                          انتقال
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = { ...favoriteAyahs };
                            delete next[fav.key];
                            setFavoriteAyahs(next);
                            localStorage.setItem('nur_favorite_ayahs', JSON.stringify(next));
                          }}
                          className="text-[var(--theme-text-muted)] hover:text-[#d92d20] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p
                      data-quran-preserve="true"
                      dir="rtl"
                      className="font-mushaf-uthmani text-lg text-[var(--theme-text)] leading-loose"
                    >
                      ﴿ {fav.text} ﴾
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

    </>
  );
};
