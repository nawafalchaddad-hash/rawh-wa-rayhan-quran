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
 * AYAH DRAGGABLE BOTTOM SHEET — قائمة آية صغيرة نظيفة
 * (ملاحظات نواف الثلاث 2026-12-17): ضغط الآية يفتح قائمة
 * صغيرة لا ورقة كبيرة تغطي الشاشة: تفسير، نسخ الآية،
 * علامة مرجعية/فاصل، الاستماع للآية، مشاركة، المزيد.
 * المرجع مرة واحدة في رأسها، ولا سابقة وتالية ظاهرتين
 * (السحب للصفحات وضغط آية أخرى، وبقاؤهما داخل «المزيد»
 * لقارئ الشاشة وكبير السن). «المزيد» يوسع القائمة نفسها
 * لمجموعات معنونة فيها كل الميزات بلا حذف، والحالة كلها
 * في الأب MushafView. الإغلاق بالسحب لأسفل أو زر الإغلاق
 * أو Escape أو زر الرجوع، والتركيز ينتقل للقائمة عند فتحها.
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

  // انسدال أصغر بنحو النصف طولاً وعرضاً (نواف 2026-12-17):
  // شبكة عمودين بلا مساحات فارغة، كل بند هدف لمس لا يقل
  // عن 48px ارتفاعاً ونص مقروء، وكل البنود الستة باقية.
  const menuRow =
    'flex min-h-[48px] w-full flex-col items-center justify-center gap-0.5 px-1 py-1 text-center text-[13.5px] leading-[1.15] whitespace-nowrap font-semibold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1b8a4e]';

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
      aria-label={`قائمة الآية ${ayahRef}`}
      data-dialog-variant="sheet"
      data-nonmodal-sheet="ayah"
      className="fixed inset-x-0 bottom-0 z-[70] pointer-events-none flex flex-col justify-end transition-opacity duration-200"
    >
      <div
        autoFocus
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        style={{ transform: `translateY(${Math.max(-40, sheetDragOffsetY)}px)` }}
        data-testid="ayah-menu"
        className={`pointer-events-auto mx-auto mb-[max(env(safe-area-inset-bottom,0px),10px)] flex ${sheetExpanded ? 'w-[min(92vw,340px)] rounded-[24px]' : 'w-[min(50vw,188px)] rounded-[18px]'} flex-col overflow-hidden border-2 shadow-[0_18px_50px_rgba(0,0,0,0.42)] transition-all duration-200 ease-out outline-none ${
          isDark
            ? 'bg-[#1d1b17] border-amber-500/30 text-[#f2ede2]'
            : 'bg-white border-[#c9b586] text-[#1f2421]'
        } ${sheetExpanded ? 'max-h-[72dvh]' : ''}`}
      >
        {/* رأس صغير: المرجع مرة واحدة وإغلاق، والمقبض للسحب */}
        <div
          className={`flex items-center ${sheetExpanded ? 'gap-1 px-3 pt-1' : 'gap-0 px-2'} border-b select-none shrink-0 ${
            isDark ? 'border-white/10' : 'border-[#e8e2d2]'
          }`}
        >
          <h3 className={`flex-1 ${sheetExpanded ? 'text-[16px]' : 'text-[13px]'} font-bold tracking-tight whitespace-nowrap shrink-0 ${titleClass}`}>
            {ayahRef}
          </h3>
          <button
            type="button"
            aria-label="مقبض قائمة الآية: اسحب لأسفل للإغلاق أو انقر للمزيد والأقل"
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
            className={`flex ${sheetExpanded ? 'h-11 w-16' : 'h-9 w-10'} cursor-grab items-center justify-center active:cursor-grabbing`}
            style={{ touchAction: 'none' }}
          >
            <span className={`block h-1 ${sheetExpanded ? 'w-10' : 'w-7'} rounded-full ${isDark ? 'bg-white/25' : 'bg-[#c9c0a4]'}`} />
          </button>
          <button
            type="button"
            data-dialog-close
            aria-label="إغلاق قائمة الآية"
            title="إغلاق قائمة الآية"
            onClick={() => onCloseSheet?.()}
            className={`inline-flex ${sheetExpanded ? 'h-11 w-11' : 'h-9 w-9'} shrink-0 items-center justify-center rounded-full cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}
          >
            <X className={sheetExpanded ? 'w-5 h-5' : 'w-4 h-4'} aria-hidden="true" />
          </button>
        </div>

        <div className={sheetExpanded ? 'space-y-3 flex-1 overflow-y-auto px-3 py-3' : ''}>
          {/* قائمة صغيرة: ستة بنود فقط، والباقي في المزيد */}
          {!sheetExpanded && (
          <div className={`grid grid-cols-2 ${isDark ? '[&>*]:border-white/10' : '[&>*]:border-[#eee8d8]'} [&>*]:border-b [&>*:nth-child(odd)]:border-l [&>*:nth-last-child(-n+2)]:border-b-0`} role="group" aria-label="أفعال الآية الأولية">
            <button type="button" onClick={openLibrary} aria-label={`تفسير ${ayahRef}`} className={`${menuRow} ${rowHover}`}>
              <BookOpen className="w-[18px] h-[18px] shrink-0 text-[#1b8a4e]" aria-hidden="true" />
              تفسير
            </button>
            <button type="button" onClick={() => handleCopyAyah(selectedAyah, true)} aria-label={`نسخ ${ayahRef} بالتشكيل`} className={`${menuRow} ${rowHover}`}>
              <Copy className="w-[18px] h-[18px] shrink-0 text-[#1b8a4e]" aria-hidden="true" />
              نسخ الآية
            </button>
            <button type="button" onClick={() => handleSetColoredBookmark('red')} aria-label={`ثبّت علامة مرجعية على ${ayahRef}`} className={`${menuRow} ${rowHover}`}>
              <Bookmark className="w-[18px] h-[18px] shrink-0 text-[#d92d20] fill-[#d92d20]" aria-hidden="true" />
              علامة مرجعية
            </button>
            <button
              type="button"
              onClick={() => handlePlayAyahAudio(selectedAyah)}
              aria-label={isPlayingThisAyah ? `إيقاف الاستماع لتلاوة ${ayahRef}` : `الاستماع للآية ${ayahRef} بصوت ${selectedReciter.name}`}
              aria-pressed={isPlayingThisAyah}
              className={`${menuRow} ${rowHover}`}
            >
              {isPlayingThisAyah ? <Pause className="w-[18px] h-[18px] shrink-0 text-[#1b8a4e]" aria-hidden="true" /> : <Headphones className="w-[18px] h-[18px] shrink-0 text-[#1b8a4e]" aria-hidden="true" />}
              {isPlayingThisAyah ? 'إيقاف الاستماع' : 'الاستماع للآية'}
            </button>
            <button type="button" onClick={handleOpenShareDialog} aria-label={`مشاركة ${ayahRef}`} className={`${menuRow} ${rowHover}`}>
              <Share2 className="w-[18px] h-[18px] shrink-0 text-[#1b8a4e]" aria-hidden="true" />
              مشاركة
            </button>
            <button
              type="button"
              onClick={() => setSheetExpanded(true)}
              aria-label="المزيد من خيارات الآية"
              aria-expanded={sheetExpanded}
              className={`${menuRow} ${rowHover}`}
            >
              <MoreHorizontal className="w-[18px] h-[18px] shrink-0 text-[#1b8a4e]" aria-hidden="true" />
              المزيد
            </button>
          </div>
          )}
          <span className="sr-only" role="status" aria-live="polite">
            {isPlayingThisAyah ? `تُتلى الآن ${ayahRef} بصوت ${selectedReciter.name}` : ''}
          </span>

          {sheetExpanded && (
            <>
              <button
                type="button"
                onClick={() => setSheetExpanded(false)}
                aria-label="أقل: عودة إلى قائمة الآية الصغيرة"
                aria-expanded={sheetExpanded}
                className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-[16px] font-bold cursor-pointer ${chipClass}`}
              >
                <MoreHorizontal className="w-5 h-5" aria-hidden="true" />
                أقل
              </button>
              {/* المفضلة والسابقة والتالية داخل المزيد فقط لا ظاهرة */}
              <div className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${cardClass} ${isDark ? 'divide-white/10' : 'divide-[#f0efea]'}`}>
                <button
                  type="button"
                  onClick={() => handleToggleFavoriteAyah(selectedAyah)}
                  aria-label={isSelectedAyahFavorited ? `إزالة ${ayahRef} من المفضلة` : `أضف ${ayahRef} إلى المفضلة`}
                  aria-pressed={isSelectedAyahFavorited}
                  className={`w-full min-h-12 px-4 py-3 flex items-center gap-3.5 text-right cursor-pointer ${rowHover}`}
                >
                  <Star className={`w-5 h-5 text-[#1b8a4e] shrink-0 ${isSelectedAyahFavorited ? 'fill-[#1b8a4e]' : ''}`} aria-hidden="true" />
                  <span className={`text-[17px] font-medium ${titleClass}`}>{isSelectedAyahFavorited ? 'في المفضلة' : 'مفضلة'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenShareDialog}
                  aria-label={`مشاركة ${ayahRef}`}
                  className={`w-full min-h-12 px-4 py-3 flex items-center gap-3.5 text-right cursor-pointer ${rowHover}`}
                >
                  <Share2 className="w-5 h-5 text-[#1b8a4e] shrink-0" aria-hidden="true" />
                  <span className={`text-[17px] font-medium ${titleClass}`}>مشاركة</span>
                </button>
                <div className="flex">
                  <button type="button" onClick={() => handleStepAyah('prev')} aria-label="الآية السابقة" className={`flex min-h-12 flex-1 items-center justify-center gap-1 text-[16px] font-bold cursor-pointer ${rowHover}`}>
                    <ChevronRight className="w-5 h-5" aria-hidden="true" />
                    السابقة
                  </button>
                  <button type="button" onClick={() => handleStepAyah('next')} aria-label="الآية التالية" className={`flex min-h-12 flex-1 items-center justify-center gap-1 text-[16px] font-bold cursor-pointer ${rowHover}`}>
                    التالية
                    <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </div>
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
