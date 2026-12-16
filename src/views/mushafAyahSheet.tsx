import React, { Dispatch, SetStateAction } from 'react';
import {
  Pause,
  Play,
  Copy,
  Share2,
  ChevronRight,
  ChevronLeft,
  BookOpen,
  Star,
  Bookmark,
  BookmarkPlus,
  SkipBack,
  Pencil,
  X,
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
 * ورقة الآية السفلية القابلة للسحب (الخطوة 24 المرحلة
 * الخامسة أولها، 2026-12-15): نقل حرفي من MushafView دون
 * تغيير شكل أو سلوك أو أسماء خصائص. الحالة كلها تبقى في
 * الأب MushafView وتمرر خصائص ونداءات كما هي: سحب الورقة
 * لأعلى لتوسيعها أو لأسفل لإغلاقها، وبطاقات الفاصل والتلاوة
 * ومعجم الكلمة والمكتبة والملاحظات ونسخ الآية والصفحة
 * وتمييز الآية بلون محفوظ.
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
}) => (
  <>
      {/* =====================================================================
          AYAH DRAGGABLE BOTTOM SHEET (لوحة الآية السفلية - مطابقة للفيديو 00:03 - 00:08)
          - pointer-events-none on outer wrapper so the visible Mushaf page above the sheet
            remains 100% interactive for tapping another Ayah or swiping to flip pages!
         ===================================================================== */}
      {isAyahSheetOpen && selectedAyah && (
        <div
          data-no-page-tap="true"
          role="dialog"
          aria-modal="false"
          aria-label={`ورقة الآية ${selectedAyah.surah.name} ${selectedAyah.numberInSurah}`}
          data-dialog-variant="sheet"
          data-nonmodal-sheet="ayah"
          className="fixed inset-x-0 bottom-0 z-[70] pointer-events-none flex flex-col justify-end transition-opacity duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              transform: `translateY(${Math.max(-40, sheetDragOffsetY)}px)`
            }}
            className={`pointer-events-auto w-full max-w-lg mx-auto rounded-t-[28px] border-t shadow-[0_-14px_44px_rgba(0,0,0,0.38)] flex flex-col pb-[max(env(safe-area-inset-bottom,0px),12px)] transition-all duration-200 ease-out ${
              isDark
                ? 'bg-[#191815] border-amber-500/20 text-[#f2ede2]'
                : 'bg-[#f3f2ed] border-[#d5c49e] text-[#1f2421]'
            } ${sheetExpanded ? 'max-h-[88dvh]' : 'max-h-[62dvh]'}`}
          >
            {/* Top Drag Handle + Header Bar (الأحقاف: ١٧ on right | Star & Share on left) */}
            <div
              className={`pt-1 pb-3 px-5 border-b select-none shrink-0 ${
                isDark ? 'border-white/10' : 'border-[#e2e0d8]'
              }`}
            >
              {/* Centered Grab Handle Pill */}
              <button
                type="button"
                aria-label="مقبض ورقة الآية: اسحب لأسفل للإغلاق أو انقر للتوسيع والطي"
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
                className="mx-auto mb-1 flex h-12 w-24 cursor-grab items-center justify-center active:cursor-grabbing"
                style={{ touchAction: 'none' }}
              >
                <span className={`block h-1.5 w-11 rounded-full ${isDark ? 'bg-white/20' : 'bg-[#c9c7be]'}`} />
              </button>

              <div className="flex items-center justify-between">
                {/* Right Side (RTL): Surah Name : Ayah Number + Subtle Prev/Next Ayah steppers */}
                <div className="flex items-center gap-1 min-w-0">
                  <h3
                    className={`text-[20px] sm:text-[24px] font-bold tracking-tight whitespace-nowrap shrink-0 ${
                      isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                    }`}
                  >
                    {selectedAyah.surah.name}: {toArabicDigits(selectedAyah.numberInSurah)}
                  </h3>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStepAyah('prev')}
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-lg cursor-pointer ${
                        isDark
                          ? 'text-neutral-400 hover:text-white hover:bg-white/10'
                          : 'text-[#7a7d78] hover:text-[#1f2421] hover:bg-black/5'
                      }`}
                      title="الآية السابقة"
                      aria-label="الآية السابقة"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepAyah('next')}
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-lg cursor-pointer ${
                        isDark
                          ? 'text-neutral-400 hover:text-white hover:bg-white/10'
                          : 'text-[#7a7d78] hover:text-[#1f2421] hover:bg-black/5'
                      }`}
                      title="الآية التالية"
                      aria-label="الآية التالية"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Left Side (RTL): Favorite Star (المفضلة) & Share Icon (المشاركة) in Ayah Green */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleToggleFavoriteAyah(selectedAyah)}
                    className="inline-flex h-12 w-12 items-center justify-center text-[#1b8a4e] hover:opacity-80 active:scale-95 transition-transform cursor-pointer"
                    title="المفضلة"
                    aria-label="المفضلة"
                    aria-pressed={isSelectedAyahFavorited}
                  >
                    <Star
                      className={`w-6 h-6 ${
                        isSelectedAyahFavorited ? 'fill-[#1b8a4e] text-[#1b8a4e]' : ''
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenShareDialog}
                    className="inline-flex h-12 w-12 items-center justify-center text-[#1b8a4e] hover:opacity-80 active:scale-95 transition-transform cursor-pointer"
                    title="مشاركة"
                    aria-label="مشاركة الآية"
                  >
                    <Share2 className="w-6 h-6" />
                  </button>
                  <button
                    type="button"
                    data-dialog-close
                    aria-label="إغلاق ورقة الآية"
                    title="إغلاق ورقة الآية"
                    onClick={() => onCloseSheet?.()}
                    className={`inline-flex h-12 w-12 items-center justify-center rounded-full cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}
                  >
                    <X className="w-6 h-6" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable Sheet Content (Ordered strictly as in the attached video, enlarged +1 step) */}
            <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3">
              {/* CARD 1: الفاصل الأحمر & فاصل آخر... */}
              <div
                className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${
                  isDark ? 'bg-[#22201c] divide-white/10' : 'bg-white divide-[#f0efea]'
                }`}
              >
                {/* 1. الفاصل الأحمر */}
                <div
                  className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSetColoredBookmark('red')}
                    className="flex-1 flex items-center gap-3.5 text-right cursor-pointer"
                  >
                    <Bookmark className="w-5 h-5 text-[#d92d20] fill-[#d92d20] shrink-0" />
                    <div className="flex-1">
                      <div
                        className={`text-[17.5px] font-semibold ${
                          isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                        }`}
                      >
                        الفاصل الأحمر
                      </div>
                      <div
                        className={`text-[13.5px] mt-0.5 flex items-center gap-2 ${
                          isDark ? 'text-neutral-400' : 'text-[#7a7d78]'
                        }`}
                      >
                        <span>{bookmarks.red.dateStr}</span>
                        <span>
                          {bookmarks.red.surahName}:{' '}
                          {toArabicDigits(bookmarks.red.ayahNumberInSurah)} - الصفحة{' '}
                          {toArabicDigits(bookmarks.red.page)}
                        </span>
                      </div>
                    </div>
                  </button>

                  {bookmarks.red.page > 0 && bookmarks.red.page !== currentPage && (
                    <button
                      type="button"
                      onClick={() => handleJumpToBookmark(bookmarks.red)}
                      className={`px-3 py-1.5 rounded-lg text-[#1b8a4e] text-[13px] font-bold shrink-0 cursor-pointer ${
                        isDark
                          ? 'bg-white/10 hover:bg-white/15'
                          : 'bg-[#f3f2ed] hover:bg-[#e6e4dc]'
                      }`}
                    >
                      انتقال
                    </button>
                  )}
                </div>

                {/* 2. فاصل آخر... */}
                <button
                  type="button"
                  onClick={() => setIsBookmarksSheetOpen(true)}
                  className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <BookmarkPlus className="w-5 h-5 text-[#1b8a4e] shrink-0" />
                  <div className="flex-1 flex items-center justify-between">
                    <span
                      className={`text-[17.5px] font-medium ${
                        isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                      }`}
                    >
                      فاصل آخر...
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded-full bg-[#d92d20]"
                        title={`الفاصل الأحمر: ص ${toArabicDigits(bookmarks.red.page)}`}
                      />
                      <span
                        className="w-3 h-3 rounded-full bg-[#1b8a4e]"
                        title={`الفاصل الأخضر: ص ${toArabicDigits(bookmarks.green.page)}`}
                      />
                      <span
                        className="w-3 h-3 rounded-full bg-[#2563eb]"
                        title={`الفاصل الأزرق: ص ${toArabicDigits(bookmarks.blue.page)}`}
                      />
                    </div>
                  </div>
                </button>
              </div>

              {/* CARD 2: تلاوة & تشغيل إلى... */}
              <div
                className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${
                  isDark ? 'bg-[#22201c] divide-white/10' : 'bg-white divide-[#f0efea]'
                }`}
              >
                {/* 3. تلاوة */}
                <div
                  className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handlePlayAyahAudio(selectedAyah)}
                    className="flex-1 flex items-center gap-3.5 text-right cursor-pointer"
                  >
                    {isPlayingAyahAudio && playingAyahNumber === selectedAyah.number ? (
                      <Pause className="w-5 h-5 text-[#1b8a4e] shrink-0" />
                    ) : (
                      <Play className="w-5 h-5 text-[#1b8a4e] shrink-0" />
                    )}
                    <div className="flex-1">
                      <span
                        className={`text-[17.5px] font-medium block ${
                          isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                        }`}
                      >
                        {isPlayingAyahAudio && playingAyahNumber === selectedAyah.number
                          ? 'إيقاف التلاوة'
                          : 'تلاوة'}
                      </span>
                      <span
                        className={`text-[13px] block ${
                          isDark ? 'text-neutral-400' : 'text-[#7a7d78]'
                        }`}
                      >
                        {selectedReciter.name}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsAudioRecitersOpen(true)}
                    className={`px-3 py-1.5 rounded-lg text-[#1b8a4e] text-[13px] font-semibold shrink-0 cursor-pointer ${
                      isDark
                        ? 'bg-white/10 hover:bg-white/15'
                        : 'bg-[#f3f2ed] hover:bg-[#e6e4dc]'
                    }`}
                  >
                    تغيير القارئ
                  </button>
                </div>

                {/* 4. تشغيل إلى... */}
                <button
                  type="button"
                  onClick={() => {
                    const lastOnPage =
                      currentSurahAyahsOnPage[currentSurahAyahsOnPage.length - 1]
                        ?.numberInSurah || selectedAyah.numberInSurah;
                    setPlayUntilEndAyahNum(Math.max(selectedAyah.numberInSurah, lastOnPage));
                    setIsPlayUntilOpen(true);
                  }}
                  className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <SkipBack className="w-5 h-5 text-[#1b8a4e] shrink-0" />
                  <span
                    className={`text-[17.5px] font-medium ${
                      isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                    }`}
                  >
                    تشغيل إلى...
                  </span>
                </button>
              </div>

              {/* CARD: معجم كلمة من الآية — نقر الكلمة يفتح معناها الموثق */}
              <div
                className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] overflow-hidden px-4 py-3.5 ${
                  isDark ? 'bg-[#22201c]' : 'bg-white'
                }`}
              >
                <div
                  className={`text-[17.5px] font-semibold ${
                    isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                  }`}
                >
                  معجم كلمة من الآية
                </div>
                <div
                  className={`text-[13.5px] mt-0.5 ${
                    isDark ? 'text-neutral-400' : 'text-[#7a7d78]'
                  }`}
                >
                  انقر كلمة لعرض معناها الموثق بمصدره
                </div>
                <div className="flex flex-wrap gap-1.5 mt-3" dir="rtl">
                  {selectedAyah.text.trim().split(/\s+/).filter(Boolean).map((word, i) => (
                    <button
                      key={`${i}-${word}`}
                      type="button"
                      onClick={() => void openWordLexicon(word)}
                      aria-label={`معجم كلمة ${word}`}
                      className={`font-mushaf-uthmani text-[19px] leading-[1.9] px-2 py-0.5 rounded-lg cursor-pointer transition-colors ${
                        isDark
                          ? 'bg-white/5 hover:bg-white/15 text-[#f2ede2]'
                          : 'bg-[#f3f2ed] hover:bg-[#e6e4dc] text-[#1f2421]'
                      }`}
                    >
                      {word}
                    </button>
                  ))}
                </div>
              </div>

              {/* CARD 3: المكتبة (التفسير ومعاني الكلمات) */}
              <div
                className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] overflow-hidden ${
                  isDark ? 'bg-[#22201c]' : 'bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveLibraryTab(defaultTafsirOption(mushafPrefs.defaultTafsirId));
                    setIsLibraryOpen(true);
                  }}
                  className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <BookOpen className="w-5 h-5 text-[#1b8a4e] shrink-0" />
                  <div>
                    <div
                      className={`text-[17.5px] font-semibold ${
                        isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                      }`}
                    >
                      المكتبة
                    </div>
                    <div
                      className={`text-[13.5px] mt-0.5 ${
                        isDark ? 'text-neutral-400' : 'text-[#7a7d78]'
                      }`}
                    >
                      التفسير ومعاني الكلمات
                    </div>
                  </div>
                </button>
              </div>

              {/* CARD 4: الملاحظات */}
              <div
                className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] overflow-hidden ${
                  isDark ? 'bg-[#22201c]' : 'bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setNoteDraftText(selectedAyahSavedNote?.noteText || '');
                    setIsNotesOpen(true);
                  }}
                  className={`w-full px-4 py-3.5 flex items-center justify-between gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <Pencil className="w-5 h-5 text-[#1b8a4e] shrink-0" />
                    <div>
                      <div
                        className={`text-[17.5px] font-medium ${
                          isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                        }`}
                      >
                        الملاحظات
                      </div>
                      {selectedAyahSavedNote && (
                        <div className="text-[13px] text-[#1b8a4e] line-clamp-1 mt-0.5">
                          {selectedAyahSavedNote.noteText}
                        </div>
                      )}
                    </div>
                  </div>
                  {Object.keys(ayahNotes).length > 0 && (
                    <span
                      className={`text-[13px] font-mono ${
                        isDark ? 'text-neutral-400' : 'text-[#7a7d78]'
                      }`}
                    >
                      ({toArabicDigits(Object.keys(ayahNotes).length)})
                    </span>
                  )}
                </button>
              </div>

              {/* CARD 5: نسخ الآية بالتشكيل وبدونه */}
              <div
                className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] divide-y overflow-hidden ${
                  isDark ? 'bg-[#22201c] divide-white/10' : 'bg-white divide-[#f0efea]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleCopyAyah(selectedAyah, true)}
                  className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <Copy className="w-4.5 h-4.5 text-[#1b8a4e] shrink-0" />
                  <span
                    className={`text-[16.5px] font-medium ${
                      isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                    }`}
                  >
                    نسخ الآية بالتشكيل
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyAyah(selectedAyah, false)}
                  className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <Copy
                    className={`w-4.5 h-4.5 shrink-0 ${
                      isDark ? 'text-neutral-400' : 'text-[#7a7d78]'
                    }`}
                  />
                  <span
                    className={`text-[16.5px] font-medium ${
                      isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'
                    }`}
                  >
                    نسخ الآية بدون تشكيل
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyFullPage}
                  className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-right transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-[#faf9f5]'
                  }`}
                >
                  <Copy className="w-4.5 h-4.5 text-[#1b8a4e] shrink-0" />
                  <span className={`text-[16.5px] font-medium ${isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'}`}>
                    نسخ نص الصفحة كاملة
                  </span>
                </button>
              </div>

              {/* CARD 6: تمييز الآية بألوان محفوظة */}
              <div className={`rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.06)] overflow-hidden px-4 py-3.5 ${isDark ? 'bg-[#22201c]' : 'bg-white'}`}>
                <div className={`text-[16.5px] font-medium mb-2.5 ${isDark ? 'text-[#f2ede2]' : 'text-[#1f2421]'}`}>
                  تمييز الآية بلون محفوظ
                </div>
                <div className="flex items-center gap-2">
                  {AYAH_HIGHLIGHT_COLORS.map((c) => {
                    const active = ayahHighlights[getAyahHighlightKey(selectedAyah.surah.number, selectedAyah.numberInSurah)]?.color === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleSetAyahHighlight(active ? null : c.id)}
                        className={`flex-1 px-3 py-2 rounded-xl border text-sm font-bold cursor-pointer ${c.swatchClass} ${active ? 'ring-2 ring-offset-1 ring-[#1b8a4e]' : ''}`}
                      >
                        {c.labelAr}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => handleSetAyahHighlight(null)}
                    className={`px-3 py-2 rounded-xl border text-sm font-bold cursor-pointer ${isDark ? 'border-white/15 text-[#f2ede2]' : 'border-[#e5e3dc] text-[#1f2421]'}`}
                  >
                    إزالة
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
  </>
);
