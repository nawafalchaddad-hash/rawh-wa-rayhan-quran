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
  NotebookText,
  SquarePlay,
  Library,
  TrendingUp,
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
 * AYAH POPOVER MENU — انسدال آية فوق الآية المضغوطة
 * (صورة نواف 2026-12-17 حرفياً كتصميم وحجم وموقع): قائمة
 * بيضاء بإطار أزرق سميك مستدير وسهم سفلي يشير إلى الآية،
 * بنود عمودية أيقوناتها يمين النص وبينها فواصل: تفسير،
 * نسخ الآية بدل ترجمة، علامة مرجعية، الاستماع للآيات،
 * مشاركة، المزيد. تنسدل فوق موضع الضغطة بحركة قصيرة
 * من سهمها، وإن ضاق الأعلى انقلبت تحت الآية بسهم علوي.
 * المرجع مرة واحدة في رأسها، ولا سابقة وتالية ظاهرتين
 * (السحب للصفحات وضغط آية أخرى، وبقاؤهما داخل «المزيد»
 * لقارئ الشاشة وكبير السن). «المزيد» يوسع الانسدال نفسه بنفس الشكل الأبيض والإطار
 * الأزرق والموقع فوق الآية وسهمه، لا ورقة كبيرة سابقة،
 * لمجموعات معنونة فيها كل الميزات بتمرير مدمج داخله
 * و«أقل» يعيده، والحالة كلها
 * في الأب MushafView. الإغلاق بالسحب لأسفل أو زر الإغلاق
 * أو Escape أو زر الرجوع، والتركيز ينتقل للقائمة عند فتحها.
 */

export const AyahBottomSheet: React.FC<{
  isAyahSheetOpen: boolean;
  /** موضع ضغطة الآية على الشاشة لتنسدل القائمة فوقها */
  ayahMenuAnchor?: { x: number; y: number } | null;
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
  /** قائمة الآيات المفضلة كلها، نُقلت من الانسدال العلوي المكرر إلى «المزيد» */
  setIsFavoritesModalOpen: Dispatch<SetStateAction<boolean>>;
  /** تفاصيل تقدم السورة وتصفيره، نُقلت من الانسدال العلوي المكرر إلى «المزيد» */
  currentSurahName: string;
  sideProgressPercent: number;
  setIsConfirmingProgressReset: Dispatch<SetStateAction<boolean>>;
  setIsSideProgressDetailsOpen: Dispatch<SetStateAction<boolean>>;
  onCloseSheet?: () => void;
}> = ({
  isAyahSheetOpen,
  ayahMenuAnchor,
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
  setIsFavoritesModalOpen,
  currentSurahName,
  sideProgressPercent,
  setIsConfirmingProgressReset,
  setIsSideProgressDetailsOpen,
  onCloseSheet,
}) => {
  if (!isAyahSheetOpen || !selectedAyah) return <></>;

  const ayahRef = `${selectedAyah.surah.name}: ${toArabicDigits(selectedAyah.numberInSurah)}`;
  const isPlayingThisAyah =
    isPlayingAyahAudio && playingAyahNumber === selectedAyah.number;
  const activeHighlight =
    ayahHighlights[getAyahHighlightKey(selectedAyah.surah.number, selectedAyah.numberInSurah)]
      ?.color;

  // الانسدال أبيض بإطار أزرق كما الصورة في الوضعين، و«المزيد»
  // يوسعه بنفس الشكل فتبقى لوحته فاتحة دائماً
  void isDark;
  const cardClass = 'bg-white';
  const titleClass = 'text-[#1f2421]';
  const subClass = 'text-[#5b5f59]';
  const rowHover = 'hover:bg-[#faf9f5]';
  const chipClass = 'bg-[#f3f2ed] hover:bg-[#e6e4dc] text-[#1f2421]';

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

  // انسدال الصورة حرفياً: بنود عمودية بارتفاع نحو 54px
  // ونص 17px وأيقونة 22px يمين النص وفاصل داخلي بينها
  const menuRow =
    'relative flex h-[54px] shrink-0 w-full items-center gap-3 px-5 text-right text-[17px] leading-[1.2] whitespace-nowrap font-medium text-[#1f2421] cursor-pointer transition-colors hover:bg-[#f2f7fb] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0b6fa4]';
  const menuIcon = 'w-[22px] h-[22px] shrink-0 text-[#333a40]';
  const menuDivider = (
    <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-5 right-5 border-b border-[#d8dde1]" />
  );

  const bookmarkRows: Array<{
    color: 'red' | 'green' | 'blue';
    name: string;
    hex: string;
  }> = [
    { color: 'red', name: 'الفاصل الأحمر', hex: '#d92d20' },
    { color: 'green', name: 'الفاصل الأخضر', hex: '#1b8a4e' },
    { color: 'blue', name: 'الفاصل الأزرق', hex: '#2563eb' },
  ];

  // موضع الانسدال فوق الآية المضغوطة كما الصورة: عرضه نحو
  // 54٪ من عرض الهاتف وطوله ستة بنود، وسهمه عند نقطة الضغط،
  // ويُحصر داخل الشاشة وينقلب تحت الآية إن ضاق ما فوقها
  const MENU_W = 210;
  const MENU_H = 6 * 54 + 10; // ستة بنود وإطار 5px من جهتين
  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
  const anchor = ayahMenuAnchor;
  // «المزيد» يوسع الانسدال نفسه في موقعه: عرض أوسع قليلاً
  // للمجموعات، وينمو بعيداً عن الآية وسهمه ثابت عليها،
  // وارتفاعه محصور بالمساحة المتاحة مع تمرير مدمج داخله
  const menuW = sheetExpanded ? Math.min(320, vw - 16) : MENU_W;
  const menuLeft = anchor
    ? Math.max(8, Math.min(anchor.x - menuW / 2, vw - menuW - 8))
    : Math.max(8, (vw - menuW) / 2);
  const placeBelow = anchor ? anchor.y - MENU_H - 18 < 8 : false;
  const menuTop = anchor
    ? placeBelow
      ? Math.min(anchor.y + 18, vh - MENU_H - 8)
      : anchor.y - MENU_H - 18
    : undefined;
  const expandedMaxH = anchor
    ? Math.max(
        240,
        Math.min(
          Math.round(vh * 0.72),
          (placeBelow ? vh - anchor.y : anchor.y) - 26,
        ),
      )
    : Math.round(vh * 0.72);
  const arrowX = anchor
    ? Math.max(26, Math.min(anchor.x - menuLeft, menuW - 26))
    : menuW / 2;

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
      className="fixed inset-0 z-[70] pointer-events-none"
    >
      <div
        autoFocus
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        style={
          sheetExpanded
            ? {
                left: menuLeft,
                width: menuW,
                maxHeight: expandedMaxH,
                ...(anchor
                  ? placeBelow
                    ? { top: anchor.y + 18 }
                    : { bottom: vh - anchor.y + 18 }
                  : { bottom: 'max(env(safe-area-inset-bottom, 0px), 10px)' }),
                ['--ayah-menu-origin' as string]: `${arrowX}px ${placeBelow ? '0%' : '100%'}`,
              }
            : {
                left: menuLeft,
                ...(menuTop !== undefined
                  ? { top: menuTop }
                  : { bottom: 'max(env(safe-area-inset-bottom, 0px), 10px)' }),
                ['--ayah-menu-origin' as string]: `${arrowX}px ${placeBelow ? '0%' : '100%'}`,
              }
        }
        data-testid="ayah-menu"
        data-anchor-placement={sheetExpanded ? (placeBelow ? 'expanded-below-ayah' : 'expanded-above-ayah') : placeBelow ? 'below-ayah' : 'above-ayah'}
        className={`pointer-events-auto absolute flex flex-col transition-all duration-200 ease-out outline-none ayah-menu-pop ${sheetExpanded ? '' : 'w-[210px]'} rounded-[22px] border-[5px] border-[#0b6fa4] bg-white shadow-[0_10px_28px_rgba(11,111,164,0.28)] text-[#1f2421]`}
      >
        {/* سهم الانسدال يشير إلى الآية المضغوطة كما الصورة */}
        {anchor && (
          <span
            aria-hidden="true"
            data-testid="ayah-menu-arrow"
            className={`absolute z-10 h-5 w-5 rotate-45 bg-white ${placeBelow ? '-top-[13px] border-l-[5px] border-t-[5px]' : '-bottom-[13px] border-b-[5px] border-r-[5px]'} border-[#0b6fa4]`}
            style={{ left: arrowX - 15 }}
          />
        )}
        {/* لا رأس ظاهر في الانسدال كما الصورة؛ المرجع والإغلاق
            لقارئ الشاشة ولوحة المفاتيح، والمزيد يوسعه بنفس الشكل بلا رأس ورقة */}
        {(
          <>
            <h3 className="sr-only">{ayahRef}</h3>
            <button
              type="button"
              data-dialog-close
              aria-label="إغلاق قائمة الآية"
              onClick={() => onCloseSheet?.()}
              className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-20 focus:rounded-full focus:bg-white focus:px-3 focus:py-2 focus:text-[14px] focus:font-bold"
              style={{ minWidth: 1, minHeight: 1 }}
            >
              إغلاق
            </button>
          </>
        )}
        <div data-testid={sheetExpanded ? 'ayah-menu-more-scroll' : undefined} className={sheetExpanded ? 'space-y-3 flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-3 rounded-[17px]' : 'overflow-hidden rounded-[17px]'}>
          {/* انسدال الصورة: ستة بنود عمودية، أيقونة يمين النص وفواصل */}
          {!sheetExpanded && (
          <div className="flex flex-col" role="group" aria-label="أفعال الآية الأولية">
            <button type="button" onClick={openLibrary} aria-label={`تفسير ${ayahRef}`} className={menuRow}>
              <NotebookText className={menuIcon} aria-hidden="true" />
              تفسير
              {menuDivider}
            </button>
            <button type="button" onClick={() => handleCopyAyah(selectedAyah, true)} aria-label={`نسخ ${ayahRef} بالتشكيل`} className={menuRow}>
              <Copy className={menuIcon} aria-hidden="true" />
              نسخ الآية
              {menuDivider}
            </button>
            <button type="button" onClick={() => handleSetColoredBookmark('red')} aria-label={`ثبّت علامة مرجعية على ${ayahRef}`} className={menuRow}>
              <Bookmark className={menuIcon} aria-hidden="true" />
              علامة مرجعية
              {menuDivider}
            </button>
            <button
              type="button"
              onClick={() => handlePlayAyahAudio(selectedAyah)}
              aria-label={isPlayingThisAyah ? `إيقاف الاستماع لتلاوة ${ayahRef}` : `الاستماع للآيات ${ayahRef} بصوت ${selectedReciter.name}`}
              aria-pressed={isPlayingThisAyah}
              className={menuRow}
            >
              {isPlayingThisAyah ? <Pause className={menuIcon} aria-hidden="true" /> : <SquarePlay className={menuIcon} aria-hidden="true" />}
              {isPlayingThisAyah ? 'إيقاف الاستماع' : 'الاستماع للآيات'}
              {menuDivider}
            </button>
            <button type="button" onClick={handleOpenShareDialog} aria-label={`مشاركة ${ayahRef}`} className={menuRow}>
              <Share2 className={menuIcon} aria-hidden="true" />
              مشاركة
              {menuDivider}
            </button>
            <button
              type="button"
              onClick={() => setSheetExpanded(true)}
              aria-label="المزيد من خيارات الآية"
              aria-expanded={sheetExpanded}
              className={menuRow}
            >
              <MoreHorizontal className={menuIcon} aria-hidden="true" />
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
              {/* قائمة المفضلة وتفاصيل التقدم: نُقلتا من الانسدال
                  العلوي المكرر المحذوف إلى «المزيد» فلا تضيع وظيفة */}
              {groupHeading('المفضلة والتقدم')}
              <div className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${cardClass} divide-[#f0efea]`}>
                <button
                  type="button"
                  data-testid="ayah-more-favorites-list-btn"
                  onClick={() => setIsFavoritesModalOpen(true)}
                  aria-label="الآيات المفضلة: فتح قائمة المفضلة كلها"
                  aria-haspopup="dialog"
                  className={`w-full min-h-12 px-4 py-3 flex items-center gap-3.5 text-right cursor-pointer ${rowHover}`}
                >
                  <Star className="w-5 h-5 text-[#1b8a4e] shrink-0" aria-hidden="true" />
                  <span className={`text-[17px] font-medium ${titleClass}`}>قائمة المفضلة</span>
                </button>
                <button
                  type="button"
                  data-testid="ayah-more-progress-details-btn"
                  onClick={() => {
                    setIsConfirmingProgressReset(false);
                    setIsSideProgressDetailsOpen(true);
                  }}
                  aria-label={`تفاصيل تقدم سورة ${currentSurahName}: موضع القراءة ${toArabicDigits(Math.round(sideProgressPercent))}٪`}
                  aria-haspopup="dialog"
                  className={`w-full min-h-12 px-4 py-3 flex items-center gap-3.5 text-right cursor-pointer ${rowHover}`}
                >
                  <TrendingUp className="w-5 h-5 text-[#1b8a4e] shrink-0" aria-hidden="true" />
                  <span className={`text-[17px] font-medium ${titleClass}`}>
                    تقدم سورة {currentSurahName} {toArabicDigits(Math.round(sideProgressPercent))}٪
                  </span>
                </button>
              </div>
              {/* المفضلة والسابقة والتالية داخل المزيد فقط لا ظاهرة */}
              <div className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${cardClass} divide-[#f0efea]`}>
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
              <div className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${cardClass} divide-[#f0efea]`}>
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
              <div className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${cardClass} divide-[#f0efea]`}>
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
                      className={`min-h-12 rounded-xl border px-3 text-[15px] font-bold cursor-pointer border-[#e5e3dc] text-[#1f2421]`}
                    >
                      إزالة التمييز
                    </button>
                  </div>
                </div>
              </div>

              {/* الدراسة */}
              {groupHeading('الدراسة')}
              <div className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${cardClass} divide-[#f0efea]`}>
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
              <div className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${cardClass} divide-[#f0efea]`}>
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
