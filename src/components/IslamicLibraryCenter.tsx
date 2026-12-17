/**
 * مركز المكتبة الإسلامية (IslamicLibraryCenter)
 * واجهة القراءة والتدبر المتكاملة للمتون والكتب الإسلامية المعتمدة
 * تدعم:
 * 1. التفسير الميسر، الأحاديث التأسيسية، غريب القرآن، الأذكار اليومية، والسيرة النبوية
 * 2. تكبير وتصغير حجم الخط (0.85x إلى 1.40x) مع الحفظ التلقائي
 * 3. حفظ واستعادة موضع القراءة الأخير في كل كتاب
 * 4. تمييز المفضلة والعلامات المرجعية
 * 5. نسخ ومشاركة النصوص مع عزو المصدر بدقة
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  BookOpen,
  Scroll,
  Compass,
  Star, ShieldCheck,
  Layers,
  Share2,
  Copy,
  Check,
  ChevronRight,
  ChevronLeft,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ArrowRight,
  Search,
  Calendar,
  Bookmark,
  Trash2
} from 'lucide-react';
import { LibraryTab, LibraryFavoriteItem, LibraryBookmark } from '../types/library';
import { RuhCardEmblem } from './RuhCardEmblem';
import { CANONICAL_BOOKS, CANONICAL_HADITHS, CanonicalHadith, getHadithOfTheDay, getFavoriteHadithIds, toggleFavoriteHadith } from '../data/canonicalHadiths';
import { normalizeArabic } from '../utils/quranStorage';
import { toArabicDigits } from '../utils/arabicNumbers';
import { QURAN_LEXICON_DATABASE, QuranWordEntry } from '../utils/quranLexicon';
import { AZKAR_DATA } from '../data/azkar';
import { SEERAH_DATA } from '../data/seerah';
import { formatSeerahChapterForShare } from '../utils/seerahChapter';
import { searchUnifiedIslamicContent } from '../services/unifiedSearchService';
import {
  getLibraryFontScale,
  setLibraryFontScale,
  getBookProgress,
  saveBookProgress,
  getLibraryFavorites,
  toggleLibraryFavorite,
  getLibraryBookmarks,
  addLibraryBookmark,
  removeLibraryBookmark
} from '../repositories/libraryRepository';

interface IslamicLibraryCenterProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: LibraryTab;
  initialHadithId?: string | null;
  initialLexiconWord?: string | null;
  onNavigateToMushafPage?: (page: number) => void;
  /** فتح سياقي لاستوديو النشر على حديث محدد (الخطوة 23) */
  onOpenShareStudio?: (hadithId: string) => void;
}

export const IslamicLibraryCenter: React.FC<IslamicLibraryCenterProps> = ({
  isOpen,
  onClose,
  initialTab = 'hadith',
  initialHadithId,
  initialLexiconWord,
  onNavigateToMushafPage,
  onOpenShareStudio
}) => {
  const [activeTab, setActiveTab] = useState<LibraryTab>(initialTab);
  const [fontScale, setFontScale] = useState<number>(1.0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // حالة مختارات الأحاديث
  const [selectedBookFilter, setSelectedBookFilter] = useState<string>('all');
  const [activeHadithIndex, setActiveHadithIndex] = useState<number>(0);
  // دمج نافذة الحديث (الخطوة 23): بحث عابر للكتب يشمل الشرح،
  // فلتر موضوعات، مفضلة موحدة المفتاح مع مساحة المستخدم، حديث اليوم، مشاركة.
  const [hadithSearch, setHadithSearch] = useState<string>('');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState<boolean>(false);
  const [favoriteHadithIds, setFavoriteHadithIds] = useState<string[]>(() => getFavoriteHadithIds());
  const [sharedId, setSharedId] = useState<string | null>(null);
  const hadithOfTheDay = useMemo(() => getHadithOfTheDay(), []);
  const hadithTopics = ['all', 'عقيدة وإيمان', 'عبادات', 'معاملات', 'أخلاق وآداب', 'دعاء وذكر', 'شمائل ونبوة'];

  // حالة معجم الغريب
  const [lexiconSearch, setLexiconSearch] = useState<string>('');
  const [selectedLexiconWord, setSelectedLexiconWord] = useState<QuranWordEntry | null>(null);
  const [lexiconNavigateMessage, setLexiconNavigateMessage] = useState<string>('');

  // حالة الأذكار
  const [selectedAzkarCategory, setSelectedAzkarCategory] = useState<string>('morning');
  const [azkarCounters, setAzkarCounters] = useState<Record<string, number>>({});

  // حالة السيرة
  const [activeSeerahChapterId, setActiveSeerahChapterId] = useState<string>(SEERAH_DATA[0].id);

  // مفضلة وعلامات المكتبة (الخطوة 23): مصدر تخزين واحد
  // في مستودع المكتبة للأذكار والسيرة والمعجم التي لا مقابل
  // لها في المفضلة الموحدة؛ مفضلة الأحاديث والقراء وعلامات
  // مساحة المستخدم لا تُمسّ ولا تُنسخ إلى هنا.
  const [libraryFavorites, setLibraryFavorites] = useState<LibraryFavoriteItem[]>([]);
  const [libraryBookmarks, setLibraryBookmarks] = useState<LibraryBookmark[]>([]);
  const [highlightedLibraryId, setHighlightedLibraryId] = useState<string | null>(null);

  // تحميل التفضيلات وآخر تقدم عند الفتح
  useEffect(() => {
    if (isOpen) {
      setFontScale(getLibraryFontScale());
      setFavoriteHadithIds(getFavoriteHadithIds());
      // إعادة قراءة مفضلة وعلامات المكتبة عند كل فتح فتبقى
      // بعد إغلاق النافذة وإعادة فتحها؛ نطاق الحديث مستبعد
      // لأن مفضلته موحدة المفتاح في تبويب السنة.
      setLibraryFavorites(getLibraryFavorites().filter((f) => f.domain !== 'hadith'));
      setLibraryBookmarks(getLibraryBookmarks());

      // استعادة موضع القراءة لتبويب السيرة
      const seerahProg = getBookProgress('seerah');
      if (seerahProg?.sectionId && SEERAH_DATA.some((chapter) => chapter.id === seerahProg.sectionId)) {
        setActiveSeerahChapterId(seerahProg.sectionId);
      }

      // استعادة موضع القراءة للحديث
      const hadithProg = getBookProgress('canonical_hadiths');
      if (hadithProg?.pageNumber !== undefined && hadithProg.pageNumber >= 0 && hadithProg.pageNumber < CANONICAL_HADITHS.length) {
        setActiveHadithIndex(hadithProg.pageNumber);
      }
    }
  }, [isOpen]);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialHadithId) {
      const idx = CANONICAL_HADITHS.findIndex((h) => h.id === initialHadithId);
      if (idx >= 0) {
        setSelectedBookFilter('all');
        setSelectedTopic('all');
        setHadithSearch('');
        setShowFavoritesOnly(false);
        setActiveHadithIndex(idx);
      }
    }
    if (initialLexiconWord) {
      setLexiconSearch(initialLexiconWord);
      setSelectedLexiconWord(Object.values(QURAN_LEXICON_DATABASE).find((e) => e.word === initialLexiconWord) || null);
    }
  }, [isOpen, initialHadithId, initialLexiconWord]);

  if (!isOpen) return null;

  const handleFontChange = (delta: number) => {
    const newScale = Math.max(0.85, Math.min(1.4, Math.round((fontScale + delta) * 100) / 100));
    setFontScale(newScale);
    setLibraryFontScale(newScale);
  };

  const handleResetFont = () => {
    setFontScale(1.0);
    setLibraryFontScale(1.0);
  };

  const handleCopyText = (text: string, attribution: string, id: string) => {
    const fullText = `${text}\n\n[المصدر: ${attribution} • عبر تطبيق روح وريحان]`;
    navigator.clipboard?.writeText(fullText);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const isLibraryFavorite = (compoundId: string) =>
    libraryFavorites.some((f) => f.compoundId === compoundId);
  const handleToggleLibraryFavorite = (item: Omit<LibraryFavoriteItem, 'id' | 'addedAt'>) => {
    const { favorites } = toggleLibraryFavorite(item);
    setLibraryFavorites(favorites.filter((f) => f.domain !== 'hadith'));
  };
  const findLibraryBookmark = (bookId: string, sectionId: string) =>
    libraryBookmarks.find((b) => b.bookId === bookId && b.sectionId === sectionId);
  const handleToggleLibraryBookmark = (bookmark: Omit<LibraryBookmark, 'id' | 'createdAt'>) => {
    const existing = findLibraryBookmark(bookmark.bookId, bookmark.sectionId);
    setLibraryBookmarks(existing ? removeLibraryBookmark(existing.id) : addLibraryBookmark(bookmark));
  };
  const scrollToLibraryElement = (elementId: string) => {
    setHighlightedLibraryId(elementId);
    setTimeout(() => {
      document.getElementById(elementId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };
  const openLibraryFavorite = (favorite: LibraryFavoriteItem) => {
    const separator = favorite.compoundId.indexOf(':');
    const itemId = favorite.compoundId.slice(separator + 1);
    if (favorite.domain === 'zikr') {
      const zikr = AZKAR_DATA.find((z) => z.id === itemId);
      if (!zikr) return;
      setSelectedAzkarCategory(zikr.category);
      setActiveTab('azkar');
      scrollToLibraryElement(`library-zikr-${zikr.id}`);
    } else if (favorite.domain === 'lexicon') {
      setLexiconSearch(itemId);
      setSelectedLexiconWord(Object.values(QURAN_LEXICON_DATABASE).find((e) => e.word === itemId) || null);
      setActiveTab('lexicon');
      scrollToLibraryElement(`library-lexicon-${itemId}`);
    } else if (favorite.domain === 'seerah') {
      if (!SEERAH_DATA.some((c) => c.id === itemId)) return;
      setActiveSeerahChapterId(itemId);
      setActiveTab('seerah');
      scrollToLibraryElement(`library-seerah-${itemId}`);
    }
  };
  const openLibraryBookmark = (bookmark: LibraryBookmark) => {
    if (bookmark.bookId === 'azkar') {
      const zikr = AZKAR_DATA.find((z) => z.id === bookmark.sectionId);
      if (!zikr) return;
      setSelectedAzkarCategory(zikr.category);
      setActiveTab('azkar');
      scrollToLibraryElement(`library-zikr-${zikr.id}`);
    } else if (bookmark.bookId === 'lexicon') {
      setLexiconSearch(bookmark.sectionId);
      setSelectedLexiconWord(Object.values(QURAN_LEXICON_DATABASE).find((e) => e.word === bookmark.sectionId) || null);
      setActiveTab('lexicon');
      scrollToLibraryElement(`library-lexicon-${bookmark.sectionId}`);
    } else if (bookmark.bookId === 'seerah') {
      const [chapterId, paragraphIndex] = bookmark.sectionId.split(':');
      if (!SEERAH_DATA.some((c) => c.id === chapterId)) return;
      setActiveSeerahChapterId(chapterId);
      setActiveTab('seerah');
      scrollToLibraryElement(
        paragraphIndex !== undefined
          ? `library-seerah-${chapterId}-${paragraphIndex}`
          : `library-seerah-${chapterId}`,
      );
    }
  };
  // خاصية الانتقال لصفحة المصحف من المكتبة (الخطوة 23):
  // كانت تمررها App ولا تستعملها المكتبة؛ تُستعمل الآن من
  // بطاقة كلمة المعجم ببحث محلي عن أول موضع للكلمة في
  // القرآن المصدّق، والفشل أو الغياب يعلن صريحاً
  const handleOpenLexiconWordInMushaf = async (entry: QuranWordEntry) => {
    setSelectedLexiconWord(entry);
    if (!onNavigateToMushafPage) {
      setLexiconNavigateMessage('الانتقال إلى المصحف غير متاح من هذا الموضع.');
      return;
    }
    setLexiconNavigateMessage('');
    const res = await searchUnifiedIslamicContent(entry.cleanWord, {
      domain: 'quran',
      allowFlexible: false,
      maxResults: 5
    });
    const first = res.results.find((r) => r.navigationPayload.domain === 'quran');
    if (first && first.navigationPayload.domain === 'quran') {
      onNavigateToMushafPage(first.navigationPayload.pageNumber);
    } else {
      setLexiconNavigateMessage(`لم يُعثر على موضع «${entry.word}» في بحث المصحف المحلي، فلا انتقال بصفحة مخترعة.`);
    }
  };
  const renderLibraryFavoriteButton = (item: Omit<LibraryFavoriteItem, 'id' | 'addedAt'>) => {
    const active = isLibraryFavorite(item.compoundId);
    return (
      <button
        type="button"
        aria-pressed={active}
        aria-label={active ? 'إزالة من مفضلة المكتبة' : 'إضافة إلى مفضلة المكتبة'}
        title={active ? 'إزالة من مفضلة المكتبة' : 'إضافة إلى مفضلة المكتبة'}
        onClick={() => handleToggleLibraryFavorite(item)}
        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 min-h-[34px] border ${
          active
            ? 'bg-rose-900/60 text-rose-200 border-rose-500/50'
            : 'bg-[var(--theme-hero-bg)] text-[var(--theme-hero-muted)] border-[var(--theme-border)]/30 hover:text-rose-200'
        }`}
      >
        <Star className={`w-3.5 h-3.5 ${active ? 'fill-current' : ''}`} />
        المفضلة
      </button>
    );
  };
  const renderLibraryBookmarkButton = (bookmark: Omit<LibraryBookmark, 'id' | 'createdAt'>) => {
    const active = Boolean(findLibraryBookmark(bookmark.bookId, bookmark.sectionId));
    return (
      <button
        type="button"
        aria-pressed={active}
        aria-label={active ? 'إزالة علامة المكتبة' : 'وضع علامة مكتبة'}
        title={active ? 'إزالة علامة المكتبة' : 'وضع علامة مكتبة'}
        onClick={() => handleToggleLibraryBookmark(bookmark)}
        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 min-h-[34px] border ${
          active
            ? 'bg-[var(--theme-hero-accent)]/25 text-[var(--theme-hero-accent)] border-[var(--theme-hero-accent)]/60'
            : 'bg-[var(--theme-hero-bg)] text-[var(--theme-hero-muted)] border-[var(--theme-border)]/30 hover:text-[var(--theme-hero-accent)]'
        }`}
      >
        <Bookmark className={`w-3.5 h-3.5 ${active ? 'fill-current' : ''}`} />
        علامة
      </button>
    );
  };

  const tabs: { id: LibraryTab; label: string; icon: React.ReactNode }[] = [
    { id: 'hadith', label: 'السنة النبوية', icon: <Compass className="w-4 h-4 ml-1.5" /> },
    { id: 'lexicon', label: 'غريب القرآن', icon: <Layers className="w-4 h-4 ml-1.5" /> },
    { id: 'azkar', label: 'الأذكار اليومية', icon: <ShieldCheck className="w-4 h-4 ml-1.5" /> },
    { id: 'seerah', label: 'السيرة النبوية', icon: <BookOpen className="w-4 h-4 ml-1.5" /> },
    { id: 'favorites', label: `مفضلة المكتبة (${toArabicDigits(libraryFavorites.length + libraryBookmarks.length)})`, icon: <Bookmark className="w-4 h-4 ml-1.5" /> }
  ];

  // تصفية الأحاديث
  const filteredHadiths = CANONICAL_HADITHS.filter((h) => {
    if (showFavoritesOnly && !favoriteHadithIds.includes(h.id)) return false;
    if (selectedBookFilter !== 'all' && h.bookId !== selectedBookFilter) return false;
    if (selectedTopic !== 'all' && h.topic !== selectedTopic) return false;
    if (!hadithSearch.trim()) return true;
    const q = normalizeArabic(hadithSearch);
    return (
      normalizeArabic(h.matn).includes(q) ||
      normalizeArabic(h.narrator).includes(q) ||
      normalizeArabic(h.bookNameAr).includes(q) ||
      normalizeArabic(h.chapter).includes(q) ||
      normalizeArabic(h.explanation).includes(q)
    );
  });
  const formatHadithText = (h: CanonicalHadith) => `قال رسول الله ﷺ:\n« ${h.matn} »\n\nالراوي: ${h.narrator}\nالمصدر: ${h.bookNameAr} (${h.chapter}${typeof h.hadithNumber === 'number' ? ` - حديث رقم ${toArabicDigits(h.hadithNumber)}` : ''})\nالدرجة: ${h.grading}\nالتخريج: ${h.takhrij}\n\n— تطبيق رَوْحٌ وَرَيْحَانٌ: منظومة إسلامية متكاملة`;
  const shareHadith = async (h: CanonicalHadith) => {
    const text = formatHadithText(h);
    if (navigator.share) {
      try {
        await navigator.share({ title: `حديث شريف — ${h.bookNameAr}`, text });
        setSharedId(h.id);
        setTimeout(() => setSharedId(null), 2500);
        return;
      } catch { /* fallback to copy */ }
    }
    navigator.clipboard?.writeText(text);
    setCopiedId(h.id);
    setTimeout(() => setCopiedId(null), 2500);
  };
  const currentHadith = filteredHadiths[activeHadithIndex] || filteredHadiths[0];

  // تصفية معجم الغريب
  const filteredLexicon: QuranWordEntry[] = Object.values(QURAN_LEXICON_DATABASE).filter((item: QuranWordEntry) => {
    if (!lexiconSearch.trim()) return true;
    const q = lexiconSearch.trim();
    return item.word.includes(q) || item.cleanWord.includes(q) || item.root.includes(q) || item.meaning.includes(q);
  });

  // تصفية الأذكار
  const filteredAzkar = AZKAR_DATA.filter((item) => item.category === selectedAzkarCategory);

  // السيرة
  const currentSeerahChapterIndex = Math.max(
    0,
    SEERAH_DATA.findIndex((c) => c.id === activeSeerahChapterId),
  );
  const currentSeerahChapter = SEERAH_DATA[currentSeerahChapterIndex] || SEERAH_DATA[0];

  const handleCopySeerahChapter = () => {
    navigator.clipboard?.writeText(
      formatSeerahChapterForShare(currentSeerahChapter, currentSeerahChapterIndex),
    );
    setCopiedId(currentSeerahChapter.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--theme-hero-surface)] text-[var(--theme-hero-text)] overflow-y-auto overflow-x-hidden flex flex-col animate-fade-in"
      dir="rtl"
      role="dialog"
      aria-modal="true"
        data-dialog-variant="fullscreen"
      aria-label="مركز المكتبة الإسلامية"
    >
      {/* شريط رأس المكتبة الثابت */}
      <header className="sticky top-0 z-30 px-3 sm:px-6 py-3 border-b border-[var(--theme-border)] bg-[var(--theme-hero-bg)]/95 backdrop-blur-md shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] text-xs font-bold flex items-center gap-1.5 border border-[var(--theme-hero-accent)]/55 transition shrink-0"
              title="العودة للرئيسية"
              aria-label="العودة للرئيسية"
            >
              <ArrowRight className="w-4 h-4 text-[var(--theme-hero-accent)]" />
              <span>العودة</span>
            </button>

            <RuhCardEmblem variant="library-center" size="sm" />

            <div className="min-w-0 flex-1">
              <h2 className="text-sm sm:text-base font-bold text-[var(--theme-hero-text)] truncate">
                مركز المكتبة الإسلامية
              </h2>
              <p className="text-[11px] text-[var(--theme-hero-muted)] truncate">
                قراءات المتون والكتب الإسلامية المعتمدة
              </p>
            </div>
          </div>

          {/* أدوات حجم الخط وزر الإغلاق */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="flex items-center bg-[var(--theme-hero-bg)] border border-[var(--theme-border)] rounded-xl p-0.5">
              <button
                type="button"
                onClick={() => handleFontChange(0.05)}
                disabled={fontScale >= 1.4}
                className="p-1.5 text-[var(--theme-hero-muted)] hover:text-[var(--theme-hero-text)] disabled:opacity-30 rounded-lg hover:bg-[var(--theme-primary)]/30 transition-colors"
                title="تكبير الخط"
                aria-label="تكبير الخط"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleResetFont}
                className="px-1.5 text-[11px] font-bold text-[var(--theme-hero-accent)] hover:text-[var(--theme-hero-text)] transition-colors"
                title="إعادة ضبط حجم الخط"
              >
                {Math.round(fontScale * 100)}%
              </button>
              <button
                type="button"
                onClick={() => handleFontChange(-0.05)}
                disabled={fontScale <= 0.85}
                className="p-1.5 text-[var(--theme-hero-muted)] hover:text-[var(--theme-hero-text)] disabled:opacity-30 rounded-lg hover:bg-[var(--theme-primary)]/30 transition-colors"
                title="تصغير الخط"
                aria-label="تصغير الخط"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 text-[var(--theme-hero-muted)] hover:text-red-300 bg-white/10 hover:bg-[#A82A2A]/25 rounded-xl transition-colors flex items-center justify-center"
              data-dialog-close
            aria-label="إغلاق النافذة"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* محتوى الصفحة الكاملة */}
      <main
        className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4"
        style={{ fontSize: `${fontScale * 100}%` }}
      >
        {/* تبويبات أقسام المكتبة */}
        <div className="flex items-center gap-1.5 p-2 rounded-2xl bg-[var(--theme-hero-bg)] border border-[var(--theme-border)] overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all min-h-[40px] ${
                  active
                    ? 'bg-[var(--theme-primary)] text-[var(--theme-on-primary)] shadow-sm border border-[var(--theme-hero-accent)]/55'
                    : 'bg-[var(--theme-hero-surface)] text-[var(--theme-hero-muted)] hover:bg-[var(--theme-hero-bg)] border border-[var(--theme-border)]/20'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </div>

        <div>
          {/* 1. تبويب السنة النبوية */}
          {activeTab === 'hadith' && (
            <div className="space-y-4">
              {/* بحث عابر للكتب يشمل الشرح وفلتر الموضوعات والمفضلة (دمج نافذة الحديث) */}
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--theme-hero-accent)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={hadithSearch}
                  onChange={(e) => { setHadithSearch(e.target.value); setActiveHadithIndex(0); }}
                  placeholder="ابحث بالمتن، الراوي، الكتاب، الباب، أو الشرح..."
                  className="w-full pl-14 pr-10 py-2.5 bg-[var(--theme-hero-surface)] border border-[var(--theme-border)]/40 rounded-xl text-xs sm:text-sm text-[var(--theme-hero-text)] placeholder-[var(--theme-surface-alt)]/50 focus:outline-none focus:ring-1 focus:ring-[var(--theme-hero-accent)]"
                />
                {hadithSearch && (
                  <button type="button" onClick={() => setHadithSearch('')} className="absolute left-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-lg bg-[var(--theme-primary)]/30 text-[var(--theme-hero-accent)] text-xs font-bold">مسح</button>
                )}
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[11px]">
                <span className="font-bold text-[var(--theme-hero-muted)] shrink-0">الموضوع:</span>
                {hadithTopics.map((top) => (
                  <button key={top} type="button" onClick={() => { setSelectedTopic(top); setActiveHadithIndex(0); }}
                    className={`px-2.5 py-1 rounded-lg whitespace-nowrap font-bold border ${selectedTopic === top ? 'bg-[var(--theme-hero-accent)] text-[var(--theme-text-heading)] border-[var(--theme-hero-accent)]' : 'bg-[var(--theme-hero-surface)] text-[var(--theme-hero-muted)] border-[var(--theme-border)]/30'}`}>
                    {top === 'all' ? 'الكل' : top}
                  </button>
                ))}
                <button type="button" onClick={() => { setShowFavoritesOnly(!showFavoritesOnly); setActiveHadithIndex(0); }}
                  className={`px-2.5 py-1 rounded-lg whitespace-nowrap font-bold border flex items-center gap-1 ${showFavoritesOnly ? 'bg-[#A82A2A] text-white border-[var(--theme-hero-accent)]' : 'bg-[var(--theme-hero-surface)] text-rose-300 border-[#A82A2A]/40'}`}>
                  <Star className={`w-3.5 h-3.5 ${showFavoritesOnly ? 'fill-current' : ''}`} />
                  المفضلة ({toArabicDigits(favoriteHadithIds.length)})
                </button>
              </div>

              {/* بطاقة حديث اليوم */}
              {!hadithSearch && selectedBookFilter === 'all' && selectedTopic === 'all' && !showFavoritesOnly && (
                <section className="rounded-3xl border-2 border-[var(--theme-hero-accent)]/65 bg-gradient-to-br from-[var(--theme-hero-bg)] via-[var(--theme-hero-bg)] to-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] p-4 sm:p-6 shadow-md space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--theme-hero-accent)]/20 text-[var(--theme-hero-accent)] border border-[var(--theme-hero-accent)]/55 text-xs font-bold">
                      <Scroll className="w-3.5 h-3.5" /><span>حديث اليوم الشريف</span>
                    </span>
                    <span className="text-xs text-[var(--theme-hero-muted)] font-bold flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[var(--theme-hero-accent)]" /><span>{hadithOfTheDay.bookNameAr}</span>
                    </span>
                  </div>
                  <p className="text-base sm:text-lg font-arabic leading-[2.15] select-text bg-[var(--theme-hero-bg)]/75 p-4 rounded-2xl border border-[var(--theme-border)]">« {hadithOfTheDay.matn} »</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--theme-hero-muted)]">الراوي: <strong className="text-[var(--theme-hero-accent)]">{hadithOfTheDay.narrator}</strong> • <span className="px-2 py-0.5 rounded-md bg-[var(--theme-primary)]/40 font-bold border border-[var(--theme-border)]">{hadithOfTheDay.grading}</span></span>
                    <span className="flex items-center gap-2">
                      <button type="button" onClick={() => setFavoriteHadithIds(toggleFavoriteHadith(hadithOfTheDay.id))} className="min-h-[34px] px-3 py-1 rounded-xl bg-[var(--theme-hero-bg)] text-rose-300 text-xs font-bold flex items-center gap-1.5 border border-[#A82A2A]/40">
                        <Star className={`w-3.5 h-3.5 ${favoriteHadithIds.includes(hadithOfTheDay.id) ? 'fill-current' : ''}`} />المفضلة
                      </button>
                      {onOpenShareStudio && (
                        <button type="button" onClick={() => onOpenShareStudio(hadithOfTheDay.id)} className="min-h-[34px] px-3 py-1 rounded-xl bg-[var(--theme-hero-bg)] hover:bg-[var(--theme-primary)] text-[var(--theme-hero-text)] text-xs font-bold flex items-center gap-1.5 border border-[var(--theme-hero-accent)]/55">
                          <span>بطاقة صورة</span>
                        </button>
                      )}
                      <button type="button" onClick={() => shareHadith(hadithOfTheDay)} className="min-h-[34px] px-3 py-1 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] text-xs font-bold flex items-center gap-1.5 border border-[var(--theme-hero-accent)]/55">
                        {sharedId === hadithOfTheDay.id ? <Check className="w-3.5 h-3.5 text-[var(--theme-hero-accent)]" /> : <Share2 className="w-3.5 h-3.5 text-[var(--theme-hero-accent)]" />}
                        <span>{sharedId === hadithOfTheDay.id ? 'تمت المشاركة' : 'مشاركة الحديث'}</span>
                      </button>
                    </span>
                  </div>
                </section>
              )}

              {/* شريط اختيار الكتاب */}
              <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-[var(--theme-border)]/20">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
                  <button
                    onClick={() => {
                      setSelectedBookFilter('all');
                      setActiveHadithIndex(0);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                      selectedBookFilter === 'all'
                        ? 'bg-[var(--theme-hero-accent)] text-[var(--theme-text-heading)] font-bold'
                        : 'bg-[var(--theme-hero-surface)] text-[var(--theme-hero-muted)] border border-[var(--theme-border)]/30'
                    }`}
                  >
                    الكل ({CANONICAL_HADITHS.length})
                  </button>
                  {CANONICAL_BOOKS.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => {
                        setSelectedBookFilter(b.id);
                        setActiveHadithIndex(0);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${
                        selectedBookFilter === b.id
                          ? 'bg-[var(--theme-hero-accent)] text-[var(--theme-text-heading)] font-bold'
                          : 'bg-[var(--theme-hero-surface)] text-[var(--theme-hero-muted)] border border-[var(--theme-border)]/30'
                      }`}
                    >
                      {b.nameAr}
                    </button>
                  ))}
                </div>

                <div className="text-xs text-[var(--theme-hero-accent)]">
                  الحديث {activeHadithIndex + 1} من {filteredHadiths.length}
                </div>
              </div>

              {filteredHadiths.length === 0 ? (
                <div className="p-8 rounded-2xl bg-[var(--theme-hero-surface)] border border-[var(--theme-border)]/30 text-center space-y-3">
                  <BookOpen className="w-10 h-10 text-[var(--theme-hero-accent)] mx-auto" />
                  <p className="text-sm font-bold text-[var(--theme-hero-text)]">لم يتم العثور على أحاديث تطابق بحثك</p>
                  <button type="button" onClick={() => { setHadithSearch(''); setSelectedBookFilter('all'); setSelectedTopic('all'); setShowFavoritesOnly(false); setActiveHadithIndex(0); }} className="px-4 py-2 rounded-xl bg-[var(--theme-primary)] text-[var(--theme-hero-text)] text-xs font-bold">إعادة ضبط عوامل التصفية</button>
                </div>
              ) : currentHadith && (<>
              {/* بطاقة الحديث النشط */}
              <div className="bg-[var(--theme-hero-surface)] border border-[var(--theme-border)]/40 rounded-2xl p-4 sm:p-5 space-y-4 shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-[var(--theme-hero-accent)]">{currentHadith.bookNameAr}</span>
                    <h3 className="text-sm font-semibold text-[var(--theme-hero-text)]">{currentHadith.chapter}</h3>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-[var(--theme-primary)]/40 text-[var(--theme-hero-text)] border border-[var(--theme-border)]/40">
                    {currentHadith.grading}
                  </span>
                </div>

                {/* نص الحديث الشريف */}
                <div className="p-4 bg-[var(--theme-hero-bg)]/60 rounded-xl border border-[var(--theme-border)]/30">
                  <p className="text-sm font-bold text-[var(--theme-hero-accent)] mb-2">{currentHadith.narrator}:</p>
                  <p className="text-base sm:text-lg font-arabic font-bold text-[var(--theme-hero-text)] leading-loose">
                    {currentHadith.matn}
                  </p>
                </div>

                {/* التخريج */}
                <div className="text-xs text-[var(--theme-hero-muted)] bg-[var(--theme-hero-surface)] p-2.5 rounded-lg border border-[var(--theme-border)]/20">
                  <span className="font-bold text-[var(--theme-hero-accent)]">التخريج والمصدر: </span>
                  {currentHadith.takhrij}
                </div>

                {/* الشرح والبيان */}
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold text-[var(--theme-hero-accent)]">الشرح والمعنى الإجمالي:</h4>
                  <p className="text-xs sm:text-sm text-[var(--theme-hero-text)] leading-relaxed">
                    {currentHadith.explanation}
                  </p>
                </div>

                {/* الفوائد المستنبطة */}
                {currentHadith.benefits && currentHadith.benefits.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold text-[var(--theme-hero-accent)]">من فوائد الحديث:</h4>
                    <ul className="space-y-1 text-xs text-[var(--theme-hero-muted)]">
                      {currentHadith.benefits.map((benefit, i) => (
                        <li key={i} className="flex items-start">
                          <span className="text-[var(--theme-hero-accent)] ml-1.5">•</span>
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {currentHadith.vocabulary && currentHadith.vocabulary.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold text-[var(--theme-hero-accent)]">غريب المفردات:</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {currentHadith.vocabulary.map((vocab, vIdx) => (
                        <div key={vIdx} className="bg-[var(--theme-hero-bg)]/60 border border-[var(--theme-border)]/30 p-2.5 rounded-xl text-xs">
                          <span className="font-bold text-[var(--theme-hero-accent)]">{vocab.word}: </span>
                          <span className="text-[var(--theme-hero-text)]">{vocab.meaning}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* أزرار الإجراءات والملاحة بين الأحاديث */}
                <div className="pt-3 border-t border-[var(--theme-border)]/20 flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center space-x-1.5 space-x-reverse">
                    <button
                      onClick={() =>
                        handleCopyText(
                          `${currentHadith.matn}\n\nتخريج: ${currentHadith.takhrij}\nشرح: ${currentHadith.explanation}`,
                          currentHadith.bookNameAr,
                          currentHadith.id
                        )
                      }
                      className="px-3 py-1.5 bg-[var(--theme-hero-bg)] hover:bg-[var(--theme-primary)] text-[var(--theme-hero-text)] rounded-lg text-xs font-semibold flex items-center transition-colors min-h-[36px]"
                    >
                      {copiedId === currentHadith.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 ml-1 text-[var(--theme-primary-text)]" />
                          تم النسخ
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 ml-1" />
                          نسخ مع العزو
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => {
                        setFavoriteHadithIds(toggleFavoriteHadith(currentHadith.id));
                        // حفظ تقدم القراءة
                        saveBookProgress({
                          bookId: 'canonical_hadiths',
                          sectionId: currentHadith.id,
                          pageNumber: activeHadithIndex,
                          lastReadTimestamp: Date.now()
                        });
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center transition-colors min-h-[36px] ${
                        favoriteHadithIds.includes(currentHadith.id)
                          ? 'bg-rose-900/60 text-rose-200 border border-rose-500/50'
                          : 'bg-[var(--theme-hero-bg)] text-[var(--theme-hero-muted)] hover:bg-[var(--theme-primary)]'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ml-1 ${favoriteHadithIds.includes(currentHadith.id) ? 'fill-current' : ''}`} />
                      المفضلة
                    </button>

                    <button
                      onClick={() => shareHadith(currentHadith)}
                      className="px-3 py-1.5 bg-[var(--theme-hero-bg)] hover:bg-[var(--theme-primary)] text-[var(--theme-hero-text)] rounded-lg text-xs font-semibold flex items-center transition-colors min-h-[36px]"
                    >
                      {sharedId === currentHadith.id ? <Check className="w-3.5 h-3.5 ml-1 text-[var(--theme-primary-text)]" /> : <Share2 className="w-3.5 h-3.5 ml-1" />}
                      {sharedId === currentHadith.id ? 'تمت المشاركة' : 'مشاركة'}
                    </button>
                    {onOpenShareStudio && (
                      <button
                        onClick={() => onOpenShareStudio(currentHadith.id)}
                        className="px-3 py-1.5 bg-[var(--theme-hero-bg)] hover:bg-[var(--theme-primary)] text-[var(--theme-hero-text)] rounded-lg text-xs font-semibold flex items-center transition-colors min-h-[36px]"
                      >
                        بطاقة صورة
                      </button>
                    )}
                  </div>

                  <div className="flex items-center space-x-1 space-x-reverse">
                    <button
                      onClick={() => {
                        const newIdx = Math.max(0, activeHadithIndex - 1);
                        setActiveHadithIndex(newIdx);
                        saveBookProgress({
                          bookId: 'canonical_hadiths',
                          sectionId: filteredHadiths[newIdx].id,
                          pageNumber: newIdx,
                          lastReadTimestamp: Date.now()
                        });
                      }}
                      disabled={activeHadithIndex <= 0}
                      className="p-2 bg-[var(--theme-hero-bg)] hover:bg-[var(--theme-primary)] disabled:opacity-30 rounded-lg text-[var(--theme-hero-text)] transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
                      title="الحديث السابق"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        const newIdx = Math.min(filteredHadiths.length - 1, activeHadithIndex + 1);
                        setActiveHadithIndex(newIdx);
                        saveBookProgress({
                          bookId: 'canonical_hadiths',
                          sectionId: filteredHadiths[newIdx].id,
                          pageNumber: newIdx,
                          lastReadTimestamp: Date.now()
                        });
                      }}
                      disabled={activeHadithIndex >= filteredHadiths.length - 1}
                      className="p-2 bg-[var(--theme-hero-bg)] hover:bg-[var(--theme-primary)] disabled:opacity-30 rounded-lg text-[var(--theme-hero-text)] transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
                      title="الحديث التالي"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
              </>)}
            </div>
          )}

          {/* 2. تبويب غريب القرآن ومعجم المفردات */}
          {activeTab === 'lexicon' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--theme-border)]/20">
                <div>
                  <h3 className="text-sm font-bold text-[var(--theme-hero-text)]">معجم مفردات وغريب القرآن</h3>
                  <p className="text-xs text-[var(--theme-hero-muted)]">المفردات اللغوية في القرآن الكريم مأخوذة من معجم الراغب الأصفهاني</p>
                </div>
                <input
                  type="text"
                  value={lexiconSearch}
                  onChange={(e) => setLexiconSearch(e.target.value)}
                  placeholder="ابحث عن كلمة أو جذر..."
                  className="px-3 py-1.5 bg-[var(--theme-hero-surface)] border border-[var(--theme-border)]/40 rounded-lg text-xs text-[var(--theme-hero-text)] placeholder-[var(--theme-surface-alt)]/50 focus:outline-none focus:ring-1 focus:ring-[var(--theme-hero-accent)]"
                />
              </div>

              {lexiconNavigateMessage && (
                <p role="alert" className="text-xs rounded-xl border border-[var(--theme-accent)]/40 bg-[var(--theme-hero-accent)]/20 px-3 py-2 text-[var(--theme-hero-accent)]">
                  {lexiconNavigateMessage}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredLexicon.map((entry) => (
                  <div
                    key={entry.word}
                    id={`library-lexicon-${entry.word}`}
                    data-selected={selectedLexiconWord?.word === entry.word ? 'true' : undefined}
                    className={`p-3.5 bg-[var(--theme-hero-surface)] border rounded-xl space-y-2 transition-all ${
                      selectedLexiconWord?.word === entry.word
                        ? 'border-[var(--theme-hero-accent)] ring-2 ring-[var(--theme-hero-accent)]/60'
                        : highlightedLibraryId === `library-lexicon-${entry.word}`
                          ? 'border-[var(--theme-hero-accent)] ring-2 ring-[var(--theme-hero-accent)]/50'
                          : 'border-[var(--theme-border)]/30 hover:border-[var(--theme-hero-accent)]/55'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        aria-label={`اختيار كلمة ${entry.word}`}
                        aria-pressed={selectedLexiconWord?.word === entry.word}
                        onClick={() => setSelectedLexiconWord(entry)}
                        className="text-base font-arabic font-bold text-[var(--theme-hero-accent)] min-h-12 px-2 -mx-2 rounded-lg cursor-pointer"
                      >
                        {entry.word}
                        {selectedLexiconWord?.word === entry.word && (
                          <span className="mr-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--theme-hero-accent)] text-[var(--theme-text-heading)]">الكلمة المختارة</span>
                        )}
                      </button>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--theme-primary)]/40 text-[var(--theme-hero-text)]">
                        الجذر: {entry.root}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--theme-hero-text)] leading-relaxed">
                      <strong className="text-[var(--theme-hero-muted)]">المعنى: </strong>
                      {entry.meaning}
                    </p>
                    {entry.explanation && (
                      <p className="text-[11px] text-[var(--theme-hero-muted)]/90 italic">
                        {entry.explanation}
                      </p>
                    )}
                    <div className="pt-2 border-t border-[var(--theme-border)]/20 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-[var(--theme-hero-muted)]/70">{entry.partOfSpeech}</span>
                      <span className="flex items-center gap-1.5">
                        {renderLibraryFavoriteButton({
                          domain: 'lexicon',
                          compoundId: `lexicon:${entry.word}`,
                          title: entry.word,
                          excerpt: entry.meaning
                        })}
                        {renderLibraryBookmarkButton({
                          bookId: 'lexicon',
                          sectionId: entry.word,
                          title: entry.word,
                          snippet: entry.meaning
                        })}
                      <button
                        type="button"
                        data-testid="lexicon-open-in-mushaf"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleOpenLexiconWordInMushaf(entry);
                        }}
                        className="text-[var(--theme-hero-accent)] hover:underline flex items-center"
                      >
                        <BookOpen className="w-3 h-3 ml-1" />
                        فتح أول موضع لها في المصحف
                      </button>
                      <button
                        onClick={() =>
                          handleCopyText(
                            `المفردة: ${entry.word}\nالجذر: ${entry.root}\nالمعنى: ${entry.meaning}\nالشرح: ${entry.explanation || ''}`,
                            'معجم مفردات القرآن للراغب الأصفهاني',
                            entry.word
                          )
                        }
                        className="text-[var(--theme-hero-accent)] hover:underline flex items-center"
                      >
                        {copiedId === entry.word ? <Check className="w-3 h-3 ml-1" /> : <Copy className="w-3 h-3 ml-1" />}
                        نسخ
                      </button>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. تبويب الأذكار والأدعية */}
          {activeTab === 'azkar' && (
            <div className="space-y-4">
              {/* تصنيفات الأذكار كلها، ومنها الزيادات المعتمدة بتوثيقها وتنبيهاتها */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2 border-b border-[var(--theme-border)]/20">
                {[
                  { id: 'morning', label: 'أذكار الصباح' },
                  { id: 'evening', label: 'أذكار المساء' },
                  { id: 'sleep', label: 'أذكار النوم' },
                  { id: 'wake', label: 'أذكار الاستيقاظ' },
                  { id: 'after_prayer', label: 'أذكار بعد الصلاة' },
                  { id: 'general', label: 'أذكار مأثورة' },
                  { id: 'home', label: 'المنزل' },
                  { id: 'mosque_adhan', label: 'المسجد والأذان' },
                  { id: 'purity_clothing', label: 'الخلاء والوضوء واللباس' },
                  { id: 'food_social', label: 'الطعام والمجلس والمعروف' },
                  { id: 'nature', label: 'الريح والمطر والرعد والهلال' },
                  { id: 'illness_death', label: 'المرض والمصيبة والجنائز والقبور' },
                  { id: 'farewell_travel', label: 'الوداع والسفر' },
                  { id: 'family_occasions', label: 'الأسرة والمناسبات والاستخارة' }
                ].map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedAzkarCategory(c.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap ${
                      selectedAzkarCategory === c.id
                        ? 'bg-[var(--theme-primary)] text-[var(--theme-on-primary)] border border-[var(--theme-hero-accent)]/55'
                        : 'bg-[var(--theme-hero-surface)] text-[var(--theme-hero-muted)] border border-[var(--theme-border)]/20'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              {/* بطاقات نصوص الأذكار */}
              <div className="space-y-3">
                {filteredAzkar.map((zikr) => {
                  const currentCount = azkarCounters[zikr.id] || 0;
                  const isCompleted = currentCount >= zikr.count;

                  return (
                    <div
                      key={zikr.id}
                      id={`library-zikr-${zikr.id}`}
                      className={`p-4 rounded-xl border transition-all ${
                        highlightedLibraryId === `library-zikr-${zikr.id}`
                          ? 'bg-[var(--theme-hero-surface)] border-[var(--theme-hero-accent)] ring-2 ring-[var(--theme-hero-accent)]/50'
                          : isCompleted
                            ? 'bg-[var(--theme-primary)]/20 border-[var(--theme-primary)]/45'
                            : 'bg-[var(--theme-hero-surface)] border-[var(--theme-border)]/30'
                      }`}
                    >
                      {zikr.title && (
                        <h4 className="text-sm font-bold text-[var(--theme-hero-accent)] mb-1.5">{zikr.title}</h4>
                      )}
                      <p className="text-base font-arabic font-bold text-[var(--theme-hero-text)] leading-loose mb-2">
                        {zikr.text}
                      </p>

                      {zikr.fadl && (
                        <div className="text-xs text-[var(--theme-hero-accent)] bg-[var(--theme-hero-bg)]/50 p-2 rounded-lg mb-3">
                          <span className="font-bold">الفضل: </span>
                          {zikr.fadl}
                        </div>
                      )}

                      {(zikr.source || zikr.hisn || zikr.takhrij || zikr.note) && (
                        <div className="text-xs leading-relaxed text-[var(--theme-hero-muted)] space-y-1 mb-3">
                          {zikr.source && <p>المصدر: {zikr.source}</p>}
                          {zikr.hisn && <p>{zikr.hisn}</p>}
                          {zikr.takhrij && <p>التخريج: {zikr.takhrij}</p>}
                          {zikr.note && (
                            <p className="rounded-lg border border-[var(--theme-hero-accent)]/40 bg-[var(--theme-hero-bg)]/70 px-2.5 py-1.5" role="note">
                              {zikr.note}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-[var(--theme-border)]/20">
                        <div className="flex items-center space-x-2 space-x-reverse">
                          <button
                            onClick={() => {
                              const newCount = (azkarCounters[zikr.id] || 0) + 1;
                              setAzkarCounters({ ...azkarCounters, [zikr.id]: newCount });
                            }}
                            disabled={isCompleted}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all min-h-[40px] ${
                              isCompleted
                                ? 'bg-[var(--theme-primary)] text-[var(--theme-on-primary)]'
                                : 'bg-[var(--theme-hero-accent)] hover:bg-[var(--theme-hero-accent)]/90 text-[var(--theme-text-heading)]'
                            }`}
                          >
                            {isCompleted ? 'اكتمل الذكر ✓' : `تكرار (${currentCount}/${zikr.count})`}
                          </button>

                          {currentCount > 0 && (
                            <button
                              onClick={() => {
                                setAzkarCounters({ ...azkarCounters, [zikr.id]: 0 });
                              }}
                              className="p-2 text-[var(--theme-hero-muted)] hover:text-[var(--theme-hero-text)] rounded-lg"
                              title="إعادة التصفير"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <span className="flex flex-wrap items-center gap-1.5">
                          {renderLibraryFavoriteButton({
                            domain: 'zikr',
                            compoundId: `zikr:${zikr.id}`,
                            title: zikr.title || zikr.text.slice(0, 60),
                            excerpt: zikr.text.slice(0, 140)
                          })}
                          {renderLibraryBookmarkButton({
                            bookId: 'azkar',
                            sectionId: zikr.id,
                            title: zikr.title || zikr.text.slice(0, 60),
                            snippet: zikr.text.slice(0, 140)
                          })}
                        <button
                          onClick={() =>
                            handleCopyText(
                              [
                                zikr.title,
                                zikr.text,
                                zikr.fadl ? `الفضل: ${zikr.fadl}` : null,
                                `التكرار: ${zikr.count}`,
                                zikr.hisn,
                                zikr.takhrij ? `التخريج: ${zikr.takhrij}` : null,
                                zikr.note,
                              ]
                                .filter(Boolean)
                                .join('\n'),
                              zikr.source || 'حصن المسلم',
                              zikr.id
                            )
                          }
                          className="text-xs text-[var(--theme-hero-muted)] hover:text-[var(--theme-hero-text)] flex items-center"
                        >
                          {copiedId === zikr.id ? (
                            <span className="text-[var(--theme-primary-text)]">تم النسخ</span>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 ml-1" />
                              نسخ
                            </>
                          )}
                        </button>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. تبويب السيرة النبوية */}
          {activeTab === 'seerah' && (
            <div className="space-y-5">
              {/* شريط اختيار المحطة التاريخية بدون بتر للعناوين */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2 border-b border-[var(--theme-border)]/25">
                {SEERAH_DATA.map((ch, idx) => {
                  const active = ch.id === activeSeerahChapterId;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        setActiveSeerahChapterId(ch.id);
                        saveBookProgress({
                          bookId: 'seerah',
                          sectionId: ch.id,
                          pageNumber: idx + 1,
                          lastReadTimestamp: Date.now()
                        });
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition shrink-0 ${
                        active
                          ? 'bg-[var(--theme-primary)] text-[var(--theme-on-primary)] border border-[var(--theme-hero-accent)]/55 shadow-2xs'
                          : 'bg-[var(--theme-hero-bg)]/70 text-[var(--theme-hero-muted)] hover:text-[var(--theme-hero-text)] border border-[var(--theme-border)]/20'
                      }`}
                    >
                      المحطة {idx + 1}: {ch.title}
                    </button>
                  );
                })}
              </div>

              {/* عرض المحطة المختارة بتنسيق تحريري صافٍ دون صناديق مكدسة */}
              <article
                id={`library-seerah-${currentSeerahChapter.id}`}
                className={`bg-[var(--theme-hero-bg)] border rounded-3xl p-5 sm:p-7 space-y-5 shadow-md ${
                  highlightedLibraryId === `library-seerah-${currentSeerahChapter.id}`
                    ? 'border-[var(--theme-hero-accent)] ring-2 ring-[var(--theme-hero-accent)]/50'
                    : 'border-[var(--theme-border)]'
                }`}
              >
                <header className="space-y-2 border-b border-[var(--theme-border)] pb-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--theme-hero-accent)] font-semibold">
                    <span>{currentSeerahChapter.period}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {Array.isArray(currentSeerahChapter.content)
                        ? `${currentSeerahChapter.content.length} محاور موثقة`
                        : 'محور موثق'}
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-2xl font-bold text-[var(--theme-hero-text)] font-surah-title">
                    {currentSeerahChapter.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--theme-hero-muted)] leading-relaxed">
                    {currentSeerahChapter.summary}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {renderLibraryFavoriteButton({
                      domain: 'seerah',
                      compoundId: `seerah:${currentSeerahChapter.id}`,
                      title: currentSeerahChapter.title,
                      excerpt: currentSeerahChapter.summary
                    })}
                    {renderLibraryBookmarkButton({
                      bookId: 'seerah',
                      sectionId: currentSeerahChapter.id,
                      title: currentSeerahChapter.title,
                      snippet: currentSeerahChapter.summary
                    })}
                  </div>
                </header>

                <div className="divide-y divide-[var(--theme-hero-accent)]/15 text-sm sm:text-base text-[var(--theme-hero-text)] leading-[2.1]">
                  {Array.isArray(currentSeerahChapter.content) ? (
                    currentSeerahChapter.content.map((paragraph, idx) => (
                      <div
                        key={idx}
                        id={`library-seerah-${currentSeerahChapter.id}-${idx}`}
                        className={`py-4 first:pt-1 last:pb-1 flex items-start gap-3 rounded-xl ${
                          highlightedLibraryId === `library-seerah-${currentSeerahChapter.id}-${idx}`
                            ? 'ring-2 ring-[var(--theme-hero-accent)]/50 px-2'
                            : ''
                        }`}
                      >
                        <span className="w-6 h-6 rounded-lg bg-[var(--theme-primary)]/25 text-[var(--theme-accent-strong)] text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-1.5">
                          {idx + 1}
                        </span>
                        <div className="flex-1 space-y-1.5">
                          <p className="select-text">{paragraph}</p>
                          {currentSeerahChapter.sources?.[idx] && (
                            <p className="text-xs text-[var(--theme-hero-muted)] leading-relaxed">
                              المصدر: {currentSeerahChapter.sources[idx]}
                            </p>
                          )}
                          {currentSeerahChapter.notes?.[idx] && (
                            <p className="text-xs leading-relaxed rounded-xl border border-[var(--theme-hero-accent)]/40 bg-[var(--theme-hero-bg)]/70 px-3 py-2">
                              {currentSeerahChapter.notes[idx]}
                            </p>
                          )}
                          {renderLibraryBookmarkButton({
                            bookId: 'seerah',
                            sectionId: `${currentSeerahChapter.id}:${idx}`,
                            title: `${currentSeerahChapter.title} — فقرة ${toArabicDigits(idx + 1)}`,
                            snippet: paragraph.slice(0, 140)
                          })}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="py-2 select-text">{currentSeerahChapter.content}</p>
                  )}
                </div>

                <footer className="pt-4 border-t border-[var(--theme-border)] flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleCopySeerahChapter}
                    className="px-3.5 py-2 bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
                  >
                    {copiedId === currentSeerahChapter.id ? (
                      <span className="text-[var(--theme-primary-text)]">تم النسخ ✓</span>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 ml-1" />
                        <span>نسخ مع المصادر والتنبيهات</span>
                      </>
                    )}
                  </button>

                  <span className="text-xs text-[var(--theme-hero-muted)]/80">
                    مصدر كل فقرة وتنبيهها ظاهر تحتها ويشمله النسخ
                  </span>
                </footer>
              </article>
            </div>
          )}

          {/* 5. تبويب مفضلة وعلامات المكتبة (الخطوة 23) */}
          {activeTab === 'favorites' && (
            <div className="space-y-5">
              <div className="pb-2 border-b border-[var(--theme-border)]/20 space-y-1">
                <h3 className="text-sm font-bold text-[var(--theme-hero-text)]">مفضلة وعلامات المكتبة</h3>
                <p className="text-xs text-[var(--theme-hero-muted)] leading-relaxed">
                  أذكار وسيرة ومعجم محفوظة في مصدر تخزين واحد بالمكتبة، والنقر يفتح العنصر في موضعه.
                  مفضلة الأحاديث باقية بمفتاحها الموحد في تبويب السنة، ومفضلة القراء وعلامات مساحة
                  المستخدم في مواضعها، فلا نظامان متصارعان.
                </p>
              </div>

              <section className="space-y-3" aria-label="قائمة مفضلة المكتبة">
                <h4 className="text-xs font-bold text-[var(--theme-hero-accent)]">
                  المفضلة ({toArabicDigits(libraryFavorites.length)})
                </h4>
                {libraryFavorites.length === 0 ? (
                  <p className="p-4 rounded-xl bg-[var(--theme-hero-surface)] border border-[var(--theme-border)]/30 text-xs text-[var(--theme-hero-muted)]">
                    لا مفضلة مكتبة بعد؛ اضغط زر «المفضلة» على أي ذكر أو فصل سيرة أو كلمة معجم.
                  </p>
                ) : libraryFavorites.map((favorite) => (
                  <article key={favorite.id} className="p-4 rounded-xl bg-[var(--theme-hero-surface)] border border-[var(--theme-border)]/30 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--theme-primary)]/40 text-[var(--theme-hero-text)]">
                        {favorite.domain === 'zikr' ? 'ذكر' : favorite.domain === 'seerah' ? 'سيرة' : 'معجم'}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openLibraryFavorite(favorite)}
                          className="px-3 py-1.5 rounded-lg bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] text-xs font-bold min-h-[34px]"
                        >
                          فتح العنصر
                        </button>
                        <button
                          type="button"
                          aria-label="إزالة من مفضلة المكتبة"
                          title="إزالة من مفضلة المكتبة"
                          onClick={() => handleToggleLibraryFavorite(favorite)}
                          className="px-2.5 py-1.5 rounded-lg bg-[var(--theme-hero-bg)] text-rose-300 border border-[#A82A2A]/40 text-xs font-bold flex items-center gap-1 min-h-[34px]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          إزالة
                        </button>
                      </span>
                    </div>
                    <h5 className="text-sm font-bold text-[var(--theme-hero-text)]">{favorite.title}</h5>
                    <p className="text-xs text-[var(--theme-hero-muted)] leading-relaxed line-clamp-3">{favorite.excerpt}</p>
                  </article>
                ))}
              </section>

              <section className="space-y-3" aria-label="قائمة علامات المكتبة">
                <h4 className="text-xs font-bold text-[var(--theme-hero-accent)]">
                  العلامات ({toArabicDigits(libraryBookmarks.length)})
                </h4>
                {libraryBookmarks.length === 0 ? (
                  <p className="p-4 rounded-xl bg-[var(--theme-hero-surface)] border border-[var(--theme-border)]/30 text-xs text-[var(--theme-hero-muted)]">
                    لا علامات مكتبة بعد؛ اضغط زر «علامة» على أي ذكر أو كلمة معجم أو فصل سيرة أو فقرة منها.
                  </p>
                ) : libraryBookmarks.map((bookmark) => (
                  <article key={bookmark.id} className="p-4 rounded-xl bg-[var(--theme-hero-surface)] border border-[var(--theme-border)]/30 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--theme-hero-accent)]/25 text-[var(--theme-hero-accent)]">
                        {bookmark.bookId === 'azkar' ? 'ذكر' : bookmark.bookId === 'seerah' ? 'سيرة' : 'معجم'}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openLibraryBookmark(bookmark)}
                          className="px-3 py-1.5 rounded-lg bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] text-xs font-bold min-h-[34px]"
                        >
                          فتح العلامة
                        </button>
                        <button
                          type="button"
                          aria-label="إزالة علامة المكتبة"
                          title="إزالة علامة المكتبة"
                          onClick={() => setLibraryBookmarks(removeLibraryBookmark(bookmark.id))}
                          className="px-2.5 py-1.5 rounded-lg bg-[var(--theme-hero-bg)] text-rose-300 border border-[#A82A2A]/40 text-xs font-bold flex items-center gap-1 min-h-[34px]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          إزالة
                        </button>
                      </span>
                    </div>
                    <h5 className="text-sm font-bold text-[var(--theme-hero-text)]">{bookmark.title}</h5>
                    <p className="text-xs text-[var(--theme-hero-muted)] leading-relaxed line-clamp-3">{bookmark.snippet}</p>
                  </article>
                ))}
              </section>
            </div>
          )}
        </div>
      </main>

      {/* تذييل الصفحة */}
      <footer className="mt-auto p-3 bg-[var(--theme-hero-bg)] border-t border-[var(--theme-border)]">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--theme-hero-muted)]">
          <span>
            تطبيق روح وريحان • جميع المتون والمراجع معزوة لمصادرها المعتمدة
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-hero-text)] rounded-xl font-bold transition-colors"
          >
            العودة للرئيسية
          </button>
        </div>
      </footer>
    </div>
  );
};
