import React, { Dispatch, SetStateAction } from 'react';
import {
  Pause,
  Play,
  Copy,
  Share2,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  BookOpen,
  Star,
  Bookmark,
  Pencil,
  X,
  MoreHorizontal,
  Headphones,
  Library,
} from 'lucide-react';
import { LinguisticOption } from '../data/quranLinguistics';
import { Reciter } from '../types';
import { toArabicDigits } from '../utils/arabicNumbers';
import {
  BookmarkRecord,
  AyahNoteRecord,
  PageAyah,
} from './mushafData';
import {
  MushafDisplayPrefs,
  defaultTafsirOption,
} from './mushafLogic';
import {
  AYAH_HIGHLIGHT_COLORS,
  AyahHighlightColor,
  AyahHighlightRecord,
  getAyahHighlightKey,
} from '../utils/ayahHighlights';

/**
 * AYAH DRAGGABLE BOTTOM SHEET — قائمة الآية المجمع عليها
 * (2026-12-16): ضغط الآية يفتح ورقة قصيرة فيها الأفعال
 * الأولية ظاهرة دون تمرير بأيقونة وكلمة ولمس كبير، وزر
 * «المزيد» أو السحب لأعلى يوسعها لمجموعات معنونة: الاستماع،
 * الحفظ والتمييز، الدراسة، النسخ. كل ميزات الورقة السابقة
 * باقية دون حذف، والحالة كلها في الأب MushafView.
 * الإغلاق بالسحب لأسفل أو زر الإغلاق أو Escape أو زر
 * الرجوع (مدير الطبقات)، والتركيز ينتقل للورقة عند فتحها.
 */

export const AyahBottomSheet: React.FC<{
  isAyahSheetOpen: boolean;
  selectedAyah: PageAyah | null;
  sheetDragOffsetY: number;
  isDark: boolean;
  sheetExpanded: boolean;
  handleSheetDragStart: (clientY: number) => void;
  handleSheetDragMove: (clientY: number) => void;
  handleSheetDragEnd: () => void;
  sheetDragStartYRef: { current: number | null };
  setSheetExpanded: Dispatch<SetStateAction<boolean>>;
  handleStepAyah: (direction: 'prev' | 'next') => void;
  handleToggleFavoriteAyah: (ayah: PageAyah) => void;
  isSelectedAyahFavorited: boolean;
  handleOpenShareDialog: () => void;
  handleSetColoredBookmark: (color: 'red' | 'green' | 'blue') => void;
  bookmarks: Record<'red' | 'green' | 'blue', BookmarkRecord>;
  currentPage: number;
  handleJumpToBookmark: (bm: BookmarkRecord) => void;
  setIsBookmarksSheetOpen: Dispatch<SetStateAction<boolean>>;
  handlePlayAyahAudio: (ayah: PageAyah) => void;
  isPlayingAyahAudio: boolean;
  playingAyahNumber: number | null;
  selectedReciter: Reciter;
  setIsAudioRecitersOpen: Dispatch<SetStateAction<boolean>>;
  currentSurahAyahsOnPage: PageAyah[];
  setPlayUntilEndAyahNum: Dispatch<SetStateAction<number>>;
  setIsPlayUntilOpen: Dispatch<SetStateAction<boolean>>;
  openWordLexicon: (word: string) => Promise<void>;
  setActiveLibraryTab: Dispatch<SetStateAction<LinguisticOption>>;
  mushafPrefs: MushafDisplayPrefs;
  setIsLibraryOpen: Dispatch<SetStateAction<boolean>>;
  setNoteDraftText: Dispatch<SetStateAction<string>>;
  selectedAyahSavedNote: AyahNoteRecord | undefined;
  setIsNotesOpen: Dispatch<SetStateAction<boolean>>;
  ayahNotes: Record<string, AyahNoteRecord>;
  handleCopyAyah: (ayah: PageAyah, withTashkeel: boolean) => void;
  handleCopyFullPage: () => void;
  ayahHighlights: Record<string, AyahHighlightRecord>;
  handleSetAyahHighlight: (color: AyahHighlightColor | null) => void;
  onCloseSheet?: () => void;
}> = ({
  isAyahSheetOpen,
  selectedAyah,
  sheetDragOffsetY,
  isDark,
  sheetExpanded,
  handleSheetDragStart,
  handleSheetDragMove,
  handleSheetDragEnd,
  sheetDragStartYRef,
  setSheetExpanded,
  handleStepAyah,
  handleToggleFavoriteAyah,
  isSelectedAyahFavorited,
  handleOpenShareDialog,
  handleSetColoredBookmark,
  bookmarks,
  currentPage,
  handleJumpToBookmark,
  setIsBookmarksSheetOpen,
  handlePlayAyahAudio,
  isPlayingAyahAudio,
  playingAyahNumber,
  selectedReciter,
  setIsAudioRecitersOpen,
  currentSurahAyahsOnPage,
  setPlayUntilEndAyahNum,
  setIsPlayUntilOpen,
  openWordLexicon,
  setActiveLibraryTab,
  mushafPrefs,
  setIsLibraryOpen,
  setNoteDraftText,
  selectedAyahSavedNote,
  setIsNotesOpen,
  ayahNotes,
  handleCopyAyah,
  handleCopyFullPage,
  ayahHighlights,
  handleSetAyahHighlight,
  onCloseSheet,
}) => {
  if (!isAyahSheetOpen || !selectedAyah) return <></>;

  const ayahRef = `${selectedAyah.surah.name}: ${toArabicDigits(selectedAyah.numberInSurah)}`;
  const isPlayingThisAyah =
    isPlayingAyahAudio && playingAyahNumber === selectedAyah.number;
  const activeHighlight =
    ayahHighlights[getAyahHighlightKey(selectedAyah.surah.number, selectedAyah.numberInSurah)]
      ?.color;

  const cardClass = isDark ? 'bg-[#22201c]' : 'bg-white';
  const titleClass = isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]';
  const subClass = isDark ? 'text-neutral-300' : 'text-[#5b5f59]';
  const rowHover = isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]';
  const chipClass = isDark
    ? 'bg-white/10 hover:bg-white/15 text-[#f2ede2]'
    : 'bg-[#f3f2ed] hover:bg-[#e6e4dc] text-[#1f2421]';

  const openLibrary = () => {
    setActiveLibraryTab(defaultTafsirOption(mushafPrefs.defaultTafsirId));
    setIsLibraryOpen(true);
  };
  const openNotes = () => {
    setNoteDraftText(selectedAyahSavedNote?.noteText || '');
    setIsNotesOpen(true);
  };
  const openPlayUntil = () => {
    const lastOnPage =
      currentSurahAyahsOnPage[currentSurahAyahsOnPage.length - 1]
        ?.numberInSurah || selectedAyah.numberInSurah;
    setPlayUntilEndAyahNum(Math.max(selectedAyah.numberInSurah, lastOnPage));
    setIsPlayUntilOpen(true);
  };

  const primaryBtn =
    'flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 text-[15px] font-bold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b8a4e]';
  const primaryPlain = `${primaryBtn} ${isDark ? 'bg-white/5 hover:bg-white/10 text-[#f2ede2]' : 'bg-white hover:bg-[#faf9f5] text-[#1f2421] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'}`;

  const bookmarkRows: Array<{
    color: 'red' | 'green' | 'blue';
    name: string;
    hex: string;
  }> = [
    { color: 'red', name: 'الفاصل الأحمر', hex: '#d92d20' },
    { color: 'green', name: 'الفاصل الأخضر', hex: '#1b8a4e' },
    { color: 'blue', name: 'الفاصل الأزرق', hex: '#2563eb' },
  ];

  const groupHeading = (text: string) => (
    <h4 className={`px-1 pt-1 text-[15px] font-extrabold ${subClass}`}>{text}</h4>
  );

  return (
    <div
      data-no-page-tap="true"
      role="dialog"
      aria-modal="false"
      aria-label={`ورقة الآية ${ayahRef}`}
      data-dialog-variant="sheet"
      data-nonmodal-sheet="ayah"
      className="fixed inset-x-0 bottom-0 z-[70] pointer-events-none flex flex-col justify-end transition-opacity duration-200"
    >
      <div
        autoFocus
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        style={{ transform: `translateY(${Math.max(-40, sheetDragOffsetY)}px)` }}
        className={`pointer-events-auto w-full max-w-lg mx-auto rounded-t-[28px] border-t shadow-[0_-14px_44px_rgba(0,0,0,0.38)] flex flex-col pb-[max(env(safe-area-inset-bottom,0px),12px)] transition-all duration-200 ease-out outline-none ${
          isDark
            ? 'bg-[#191815] border-amber-500/20 text-[#f2ede2]'
            : 'bg-[#f3f2ed] border-[#d5c49e] text-[#1f2421]'
        } ${sheetExpanded ? 'max-h-[88dvh]' : ''}`}
      >
        {/* المقبض والرأس: العنوان سطر واحد وإغلاق كبير */}
        <div
          className={`pt-1 pb-2 px-4 border-b select-none shrink-0 ${
            isDark ? 'border-white/10' : 'border-[#e2e0d8]'
          }`}
        >
          <button
            type="button"
            aria-label="مقبض ورقة الآية: اسحب لأسفل للإغلاق أو انقر للتوسيع والطي"
            aria-expanded={sheetExpanded}
            title="اسحب لأعلى أو لأسفل"
            onClick={() => setSheetExpanded((prev) => !prev)}
            onTouchStart={(e) => handleSheetDragStart(e.touches[0].clientY)}
            onTouchMove={(e) => handleSheetDragMove(e.touches[0].clientY)}
            onTouchEnd={handleSheetDragEnd}
            onMouseDown={(e) => handleSheetDragStart(e.clientY)}
            onMouseMove={(e) => {
              if (sheetDragStartYRef.current !== null) handleSheetDragMove(e.clientY);
            }}
            onMouseUp={handleSheetDragEnd}
            className="mx-auto flex h-12 w-24 cursor-grab items-center justify-center active:cursor-grabbing"
            style={{ touchAction: 'none' }}
          >
            <span className={`block h-1.5 w-11 rounded-full ${isDark ? 'bg-white/20' : 'bg-[#c9c7be]'}`} />
          </button>

          <div className="flex items-center justify-between gap-2">
            <h3 className={`text-[22px] font-bold tracking-tight whitespace-nowrap shrink-0 ${titleClass}`}>
              {ayahRef}
            </h3>
            <button
              type="button"
              data-dialog-close
              aria-label="إغلاق ورقة الآية"
              title="إغلاق ورقة الآية"
              onClick={() => onCloseSheet?.()}
              className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}
            >
              <X className="w-6 h-6" aria-hidden="true" />
            </button>
          </div>

          {/* السابقة والتالية بكلمات */}
          <div className="mt-1 flex gap-2">
            <button
              type="button"
              onClick={() => handleStepAyah('prev')}
              aria-label="الآية السابقة"
              className={`flex min-h-12 flex-1 items-center justify-center gap-1 rounded-xl text-[16px] font-bold cursor-pointer ${chipClass}`}
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
              السابقة
            </button>
            <button
              type="button"
              onClick={() => handleStepAyah('next')}
              aria-label="الآية التالية"
              className={`flex min-h-12 flex-1 items-center justify-center gap-1 rounded-xl text-[16px] font-bold cursor-pointer ${chipClass}`}
            >
              التالية
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className={`px-4 py-3 space-y-3 ${sheetExpanded ? 'flex-1 overflow-y-auto' : ''}`}>
          {/* الأفعال الأولية ظاهرة دون تمرير: صفان أيقونة وكلمة */}
          <div className="grid grid-cols-4 gap-2" role="group" aria-label="أفعال الآية الأولية">
            <button
              type="button"
              onClick={() => handlePlayAyahAudio(selectedAyah)}
              aria-label={
                isPlayingThisAyah
                  ? `إيقاف تلاوة ${ayahRef}`
                  : `تلاوة ${ayahRef} بصوت ${selectedReciter.name} من هذه الآية`
              }
              aria-pressed={isPlayingThisAyah}
              className={`${primaryBtn} bg-[#1b8a4e] text-white hover:bg-[#15703e]`}
            >
              {isPlayingThisAyah ? (
                <Pause className="w-6 h-6" aria-hidden="true" />
              ) : (
                <Play className="w-6 h-6" aria-hidden="true" />
              )}
              {isPlayingThisAyah ? 'إيقاف' : 'تلاوة'}
            </button>
            <button
              type="button"
              onClick={openLibrary}
              aria-label={`تفسير ${ayahRef} في المكتبة`}
              className={primaryPlain}
            >
              <BookOpen className="w-6 h-6 text-[#1b8a4e]" aria-hidden="true" />
              تفسير
            </button>
            <button
              type="button"
              onClick={() => handleCopyAyah(selectedAyah, true)}
              aria-label={`نسخ ${ayahRef} بالتشكيل`}
              className={primaryPlain}
            >
              <Copy className="w-6 h-6 text-[#1b8a4e]" aria-hidden="true" />
              نسخ
            </button>
            <button
              type="button"
              onClick={handleOpenShareDialog}
              aria-label={`مشاركة ${ayahRef}`}
              className={primaryPlain}
            >
              <Share2 className="w-6 h-6 text-[#1b8a4e]" aria-hidden="true" />
              مشاركة
            </button>
            <button
              type="button"
              onClick={() => handleToggleFavoriteAyah(selectedAyah)}
              aria-label={
                isSelectedAyahFavorited
                  ? `إزالة ${ayahRef} من المفضلة`
                  : `أضف ${ayahRef} إلى المفضلة`
              }
              aria-pressed={isSelectedAyahFavorited}
              className={primaryPlain}
            >
              <Star
                className={`w-6 h-6 text-[#1b8a4e] ${isSelectedAyahFavorited ? 'fill-[#1b8a4e]' : ''}`}
                aria-hidden="true"
              />
              {isSelectedAyahFavorited ? 'في المفضلة' : 'مفضلة'}
            </button>
            <button
              type="button"
              onClick={() => handleSetColoredBookmark('red')}
              aria-label={`ثبّت الفاصل الأحمر على ${ayahRef}`}
              className={primaryPlain}
            >
              <Bookmark className="w-6 h-6 text-[#d92d20] fill-[#d92d20]" aria-hidden="true" />
              فاصل
            </button>
            <button
              type="button"
              onClick={openNotes}
              aria-label={
                selectedAyahSavedNote
                  ? `ملاحظة ${ayahRef}: ${selectedAyahSavedNote.noteText}`
                  : `أضف ملاحظة على ${ayahRef}`
              }
              className={primaryPlain}
            >
              <Pencil className="w-6 h-6 text-[#1b8a4e]" aria-hidden="true" />
              ملاحظة
            </button>
            <button
              type="button"
              onClick={() => setSheetExpanded((prev) => !prev)}
              aria-label={sheetExpanded ? 'طي خيارات الآية الإضافية' : 'المزيد من خيارات الآية'}
              aria-expanded={sheetExpanded}
              className={primaryPlain}
            >
              <MoreHorizontal className="w-6 h-6 text-[#1b8a4e]" aria-hidden="true" />
              {sheetExpanded ? 'أقل' : 'المزيد'}
            </button>
          </div>
          <span className="sr-only" role="status" aria-live="polite">
            {isPlayingThisAyah ? `تُتلى الآن ${ayahRef} بصوت ${selectedReciter.name}` : ''}
          </span>

          {sheetExpanded && (
            <>
              {/* الاستماع */}
              {groupHeading('الاستماع')}
              <div className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${cardClass} ${isDark ? 'divide-white/10' : 'divide-[#f0efea]'}`}>
                <div className={`w-full px-4 py-2 flex items-center justify-between gap-3 ${rowHover}`}>
                  <button
                    type="button"
                    onClick={() => handlePlayAyahAudio(selectedAyah)}
                    aria-label={
                      isPlayingThisAyah
                        ? `إيقاف تلاوة ${ayahRef}`
                        : `تلاوة من هذه الآية ${ayahRef} بصوت ${selectedReciter.name}`
                    }
                    aria-pressed={isPlayingThisAyah}
                    className="flex min-h-12 flex-1 items-center gap-3.5 text-right cursor-pointer"
                  >
                    <Headphones className="w-5 h-5 text-[#1b8a4e] shrink-0" aria-hidden="true" />
                    <span className="flex-1">
                      <span className={`text-[17px] font-semibold block ${titleClass}`}>
                        {isPlayingThisAyah ? 'إيقاف التلاوة' : 'تلاوة من هذه الآية'}
                      </span>
                      <span className={`text-[14px] block ${subClass}`}>
                        القارئ الحالي: {selectedReciter.name}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAudioRecitersOpen(true)}
                    aria-label={`تغيير القارئ، الحالي ${selectedReciter.name}`}
                    className={`min-h-12 shrink-0 rounded-xl px-4 text-[15px] font-bold text-[#1b8a4e] cursor-pointer ${chipClass}`}
                  >
                    تغيير القارئ
                  </button>
                </div>
                <button
                  type="button"
                  onClick={openPlayUntil}
                  aria-label={`تشغيل التلاوة من ${ayahRef} حتى آية تختارها من هذه السورة`}
                  className={`w-full min-h-12 px-4 py-3 flex items-center gap-3.5 text-right cursor-pointer ${rowHover}`}
                >
                  <Play className="w-5 h-5 text-[#1b8a4e] shrink-0" aria-hidden="true" />
                  <span className={`text-[17px] font-medium ${titleClass}`}>
                    تشغيل حتى آية من هذه السورة…
                  </span>
                </button>
              </div>

              {/* الحفظ والتمييز */}
              {groupHeading('الحفظ والتمييز')}
              <div className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${cardClass} ${isDark ? 'divide-white/10' : 'divide-[#f0efea]'}`}>
                {bookmarkRows.map(({ color, name, hex }) => {
                  const bm = bookmarks[color];
                  return (
                    <div key={color} className={`w-full px-4 py-2 ${rowHover}`}>
                      <div className="flex items-center gap-3.5">
                        <Bookmark
                          className="w-5 h-5 shrink-0"
                          style={{ color: hex, fill: hex }}
                          aria-hidden="true"
                        />
                        <div className="flex-1 min-w-0">
                          <div className={`text-[17px] font-semibold ${titleClass}`}>{name}</div>
                          <div className={`text-[14px] ${subClass}`}>
                            {bm.page > 0
                              ? `${bm.surahName}: ${toArabicDigits(bm.ayahNumberInSurah)} - الصفحة ${toArabicDigits(bm.page)}${bm.dateStr ? ` · ${bm.dateStr}` : ''}`
                              : 'غير مثبّت بعد'}
                          </div>
                        </div>
                      </div>
                      <div className="mt-1 flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleSetColoredBookmark(color)}
                          aria-label={`ثبّت ${name} على ${ayahRef}`}
                          className={`min-h-12 flex-1 rounded-xl text-[15px] font-bold cursor-pointer ${chipClass}`}
                        >
                          ثبّت هنا
                        </button>
                        {bm.page > 0 && bm.page !== currentPage && (
                          <button
                            type="button"
                            onClick={() => handleJumpToBookmark(bm)}
                            aria-label={`انتقال إلى ${name} في ${bm.surahName}: ${toArabicDigits(bm.ayahNumberInSurah)} صفحة ${toArabicDigits(bm.page)}`}
                            className={`min-h-12 flex-1 rounded-xl text-[15px] font-bold text-[#1b8a4e] cursor-pointer ${chipClass}`}
                          >
                            انتقال إليه
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setIsBookmarksSheetOpen(true)}
                  aria-label="كل الفواصل الملونة"
                  className={`w-full min-h-12 px-4 py-3 flex items-center gap-3.5 text-right cursor-pointer ${rowHover}`}
                >
                  <Bookmark className="w-5 h-5 text-[#1b8a4e] shrink-0" aria-hidden="true" />
                  <span className={`text-[17px] font-medium ${titleClass}`}>كل الفواصل…</span>
                </button>
                <div className="px-4 py-3">
                  <div className={`text-[16px] font-semibold mb-2 ${titleClass}`}>
                    تمييز الآية بلون محفوظ
                  </div>
                  <div className="flex items-center gap-2">
                    {AYAH_HIGHLIGHT_COLORS.map((c) => {
                      const active = activeHighlight === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          aria-pressed={active}
                          aria-label={
                            active
                              ? `إزالة تمييز ${ayahRef} باللون ${c.labelAr}`
                              : `تمييز ${ayahRef} باللون ${c.labelAr}`
                          }
                          onClick={() => handleSetAyahHighlight(active ? null : c.id)}
                          className={`min-h-12 flex-1 rounded-xl border px-3 text-[15px] font-bold cursor-pointer ${c.swatchClass} ${active ? 'ring-2 ring-offset-1 ring-[#1b8a4e]' : ''}`}
                        >
                          {c.labelAr}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => handleSetAyahHighlight(null)}
                      aria-label={`إزالة تمييز ${ayahRef}`}
                      className={`min-h-12 rounded-xl border px-3 text-[15px] font-bold cursor-pointer ${isDark ? 'border-white/15 text-[#f2ede2]' : 'border-[#e5e3dc] text-[#1f2421]'}`}
                    >
                      إزالة التمييز
                    </button>
                  </div>
                </div>
              </div>

              {/* الدراسة */}
              {groupHeading('الدراسة')}
              <div className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${cardClass} ${isDark ? 'divide-white/10' : 'divide-[#f0efea]'}`}>
                <button
                  type="button"
                  onClick={openLibrary}
                  aria-label={`مكتبة ${ayahRef}: التفسير ومعاني الكلمات`}
                  className={`w-full min-h-12 px-4 py-3 flex items-center gap-3.5 text-right cursor-pointer ${rowHover}`}
                >
                  <Library className="w-5 h-5 text-[#1b8a4e] shrink-0" aria-hidden="true" />
                  <span>
                    <span className={`text-[17px] font-semibold block ${titleClass}`}>المكتبة</span>
                    <span className={`text-[14px] block ${subClass}`}>التفسير ومعاني الكلمات</span>
                  </span>
                </button>
                <details className="group">
                  <summary
                    aria-label="معجم كلمة من الآية: افتح لاختيار كلمة"
                    className={`flex min-h-12 cursor-pointer list-none items-center gap-3.5 px-4 py-3 ${rowHover}`}
                  >
                    <BookOpen className="w-5 h-5 text-[#1b8a4e] shrink-0" aria-hidden="true" />
                    <span className="flex-1">
                      <span className={`text-[17px] font-semibold block ${titleClass}`}>
                        معجم كلمة من الآية
                      </span>
                      <span className={`text-[14px] block ${subClass}`}>
                        افتح واختر كلمة لعرض معناها الموثق بمصدره
                      </span>
                    </span>
                    <ChevronDown
                      className="w-5 h-5 shrink-0 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="flex flex-wrap gap-1.5 px-4 pb-3" dir="rtl">
                    {selectedAyah.text.trim().split(/\s+/).filter(Boolean).map((word, i) => (
                      <button
                        key={`${i}-${word}`}
                        type="button"
                        onClick={() => void openWordLexicon(word)}
                        aria-label={`معجم كلمة ${word} من ${ayahRef}`}
                        className={`font-mushaf-uthmani min-h-12 text-[19px] leading-[1.9] px-2 rounded-lg cursor-pointer transition-colors ${chipClass}`}
                      >
                        {word}
                      </button>
                    ))}
                  </div>
                </details>
                <button
                  type="button"
                  onClick={openNotes}
                  aria-label={
                    selectedAyahSavedNote
                      ? `ملاحظات ${ayahRef}: ${selectedAyahSavedNote.noteText}`
                      : `ملاحظات ${ayahRef}: أضف ملاحظة`
                  }
                  className={`w-full min-h-12 px-4 py-3 flex items-center justify-between gap-3.5 text-right cursor-pointer ${rowHover}`}
                >
                  <span className="flex items-center gap-3.5">
                    <Pencil className="w-5 h-5 text-[#1b8a4e] shrink-0" aria-hidden="true" />
                    <span>
                      <span className={`text-[17px] font-medium block ${titleClass}`}>الملاحظات</span>
                      {selectedAyahSavedNote && (
                        <span className="text-[14px] text-[#1b8a4e] line-clamp-1 block">
                          {selectedAyahSavedNote.noteText}
                        </span>
                      )}
                    </span>
                  </span>
                  {Object.keys(ayahNotes).length > 0 && (
                    <span className={`text-[14px] ${subClass}`}>
                      ({toArabicDigits(Object.keys(ayahNotes).length)})
                    </span>
                  )}
                </button>
              </div>

              {/* النسخ */}
              {groupHeading('النسخ')}
              <div className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${cardClass} ${isDark ? 'divide-white/10' : 'divide-[#f0efea]'}`}>
                <button
                  type="button"
                  onClick={() => handleCopyAyah(selectedAyah, true)}
                  aria-label={`نسخ ${ayahRef} بالتشكيل`}
                  className={`w-full min-h-12 px-4 py-3 flex items-center gap-3.5 text-right cursor-pointer ${rowHover}`}
                >
                  <Copy className="w-5 h-5 text-[#1b8a4e] shrink-0" aria-hidden="true" />
                  <span className={`text-[17px] font-medium ${titleClass}`}>نسخ الآية بالتشكيل</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyAyah(selectedAyah, false)}
                  aria-label={`نسخ ${ayahRef} بدون تشكيل`}
                  className={`w-full min-h-12 px-4 py-3 flex items-center gap-3.5 text-right cursor-pointer ${rowHover}`}
                >
                  <Copy className={`w-5 h-5 shrink-0 ${subClass}`} aria-hidden="true" />
                  <span className={`text-[17px] font-medium ${titleClass}`}>نسخ الآية بدون تشكيل</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyFullPage}
                  aria-label={`نسخ نص الصفحة ${toArabicDigits(currentPage)} كاملة`}
                  className={`w-full min-h-12 px-4 py-3 flex items-center gap-3.5 text-right cursor-pointer ${rowHover}`}
                >
                  <Copy className="w-5 h-5 text-[#1b8a4e] shrink-0" aria-hidden="true" />
                  <span className={`text-[17px] font-medium ${titleClass}`}>نسخ نص الصفحة كاملة</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
