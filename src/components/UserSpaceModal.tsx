import React, { useState, useEffect } from 'react';
import {
  X,
  Bookmark as BookmarkIcon,
  BookOpen,
  Headphones,
  Star,
  Award,
  Download,
  Trash2,
  Clock,
  ArrowLeft,
  UserCheck,
  CheckCircle2,
  Volume2,
  Mic,
  Play,
  Plus,
  Check,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { UserSpaceRepository, UserSpaceData, FAVORITE_RECITERS_EVENT } from '../repositories/userSpaceRepository';
import { RECITERS_LIST } from '../data/recitersData';
import { toArabicDigits } from '../utils/arabicNumbers';
import { Reciter } from '../types';
import { MUSHAF_BOOKMARKS_EVENT } from '../utils/mushafBookmarks';
import { LISTENING_HISTORY_EVENT } from '../repositories/listeningHistoryRepository';
import { useBackHandler } from '../hooks/useBackHandler';
import { BACK_PRIORITY } from '../utils/accessibility';
import {
  OfflinePackStatus,
  formatBytes,
  getOfflinePackStatuses,
} from '../utils/downloadManager';

interface UserSpaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToPage: (page: number) => void;
  selectedReciter?: Reciter;
  onSelectReciter?: (reciter: Reciter, startPlayback?: boolean) => void;
  onOpenRecitersModal?: () => void;
  onOpenKhatmahModal?: () => void;
  onOpenHadithModal?: () => void;
  onOpenDownloadsModal?: () => void;
  onOpenMemorizationModal?: () => void;
  onBookmarksChanged?: () => void;
}

type TabType = 'overview' | 'reciters' | 'bookmarks' | 'history' | 'khatmah' | 'favorites' | 'downloads';

export const UserSpaceModal: React.FC<UserSpaceModalProps> = ({
  isOpen,
  onClose,
  onNavigateToPage,
  selectedReciter,
  onSelectReciter,
  onOpenRecitersModal,
  onOpenKhatmahModal,
  onOpenHadithModal,
  onOpenDownloadsModal,
  onOpenMemorizationModal,
  onBookmarksChanged
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  // «مساحتي» بسيطة عند الفتح: ثلاث بطاقات فقط، و«المزيد» يكشف الباقي كله
  const [showMore, setShowMore] = useState<boolean>(false);
  const [data, setData] = useState<UserSpaceData>(UserSpaceRepository.getOverview());
  const [showClearHistoryConfirm, setShowClearHistoryConfirm] = useState<boolean>(false);
  const [reciterActionNotice, setReciterActionNotice] = useState<string | null>(null);
  const [reciterQuery, setReciterQuery] = useState<string>('');
  const [packStatuses, setPackStatuses] = useState<OfflinePackStatus[]>([]);
  const [packsLoading, setPacksLoading] = useState<boolean>(false);

  // تحديث البيانات عند فتح النافذة أو تغير القراء المفضلين
  useEffect(() => {
    if (isOpen) {
      // إعادة الحالة البسيطة عند كل فتح
      setShowMore(false);
      setActiveTab('overview');
      setData(UserSpaceRepository.getOverview());
      setShowClearHistoryConfirm(false);
      // قائمة التنزيلات بفحص Cache Storage المباشر، لا من سجل محلي
      setPacksLoading(true);
      getOfflinePackStatuses()
        .then((statuses) => setPackStatuses(statuses))
        .catch(() => setPackStatuses([]))
        .finally(() => setPacksLoading(false));
    }

    const handleSync = () => {
      setData(UserSpaceRepository.getOverview());
    };

    window.addEventListener(FAVORITE_RECITERS_EVENT, handleSync);
    window.addEventListener(MUSHAF_BOOKMARKS_EVENT, handleSync);
    window.addEventListener(LISTENING_HISTORY_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(FAVORITE_RECITERS_EVENT, handleSync);
      window.removeEventListener(MUSHAF_BOOKMARKS_EVENT, handleSync);
      window.removeEventListener(LISTENING_HISTORY_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [isOpen]);

  // زر رجوع الهاتف وEscape يطويان «المزيد» الموسع أولاً
  // (collapse أعلى من النافذة نفسها)، ثم يغلق الرجوع التالي النافذة
  useBackHandler(isOpen && showClearHistoryConfirm, BACK_PRIORITY.confirm, () => {
    setShowClearHistoryConfirm(false);
    return true;
  });
  useBackHandler(isOpen && showMore, BACK_PRIORITY.collapse, () => {
    setShowMore(false);
    setActiveTab('overview');
    return true;
  });

  if (!isOpen) return null;

  const showTemporaryNotice = (msg: string) => {
    setReciterActionNotice(msg);
    window.setTimeout(() => {
      setReciterActionNotice((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const handleToggleFavoriteReciter = (e: React.MouseEvent, reciter: Reciter) => {
    e.stopPropagation();
    const updatedIds = UserSpaceRepository.toggleFavoriteReciter(reciter.id);
    setData(UserSpaceRepository.getOverview());
    const isNowFav = updatedIds.includes(reciter.id);
    showTemporaryNotice(
      isNowFav
        ? `تم حفظ "${reciter.name}" في قائمة قرائك المفضلين`
        : `تمت إزالة "${reciter.name}" من القراء المفضلين`
    );
  };

  const handleActivateReciter = (reciter: Reciter, startPlayback = false) => {
    onSelectReciter?.(reciter, startPlayback);
    if (startPlayback) {
      onNavigateToPage(data.lastPage);
      onClose();
    } else {
      showTemporaryNotice(`تم اعتماد "${reciter.name}" قارئاً للتلاوة`);
    }
  };

  const handleJumpToPage = (pageNumber: number) => {
    onNavigateToPage(pageNumber);
    onClose();
  };

  const handleRemoveBookmark = (e: React.MouseEvent, bookmarkId: string) => {
    e.stopPropagation();
    UserSpaceRepository.deleteBookmark(bookmarkId);
    setData(UserSpaceRepository.getOverview());
    onBookmarksChanged?.();
  };

  const handleClearHistory = () => {
    UserSpaceRepository.clearHistory();
    setData(UserSpaceRepository.getOverview());
    setShowClearHistoryConfirm(false);
  };

  const handleRemoveHistoryItem = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    UserSpaceRepository.removeHistoryItem(id);
    setData(UserSpaceRepository.getOverview());
  };

  const handleRemoveFavorite = (e: React.MouseEvent, hadithId: string) => {
    e.stopPropagation();
    UserSpaceRepository.toggleFavorite(hadithId);
    setData(UserSpaceRepository.getOverview());
  };

  const formatTimestamp = (ts: number): string => {
    try {
      const date = new Date(ts);
      return date.toLocaleDateString('ar-SA', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  };

  const reciterQueryTrimmed = reciterQuery.trim();
  const nonFavoriteReciters = RECITERS_LIST.filter(
    (r) =>
      !data.favoriteReciterIds.includes(r.id) &&
      (!reciterQueryTrimmed || r.name.includes(reciterQueryTrimmed))
  );

  const downloadedPacks = packStatuses.filter(
    (status) => status.state === 'complete' || status.state === 'bundled'
  );
  const downloadedBytes = downloadedPacks.reduce(
    (sum, status) => sum + status.pack.sizeBytes,
    0
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
        data-dialog-variant="modal"
      aria-labelledby="user-space-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="rwr-dialog-panel w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl shadow-2xl overflow-hidden border border-[var(--theme-hero-accent)]/55"
        style={{ backgroundColor: 'var(--theme-bg)', color: 'var(--theme-text)' }}
      >
        {/* ترويسة مساحة المستخدم */}
        <div
          className="px-6 py-5 border-b border-[var(--theme-border)] text-white flex items-center justify-between"
          style={{ backgroundColor: 'var(--theme-hero-bg)' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--theme-primary)]/40 border border-[var(--theme-hero-accent)]/55 flex items-center justify-center text-[var(--theme-hero-accent)]">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 id="user-space-title" className="text-xl font-bold text-[var(--theme-hero-text)] tracking-wide">
                مساحتي
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[var(--theme-hero-muted)] hover:text-white hover:bg-white/10 transition-colors rwr-focus"
            data-dialog-close
            aria-label="إغلاق مساحة المستخدم"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* شريط التبويبات الموحد — يكشفه «المزيد» */}
        {showMore && (
        <div className="px-4 sm:px-6 py-2.5 border-b border-[var(--theme-border)] bg-[var(--theme-surface)] flex items-center gap-2 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'overview'
                ? 'bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] shadow-sm'
                : 'bg-white/60 text-[var(--theme-text-muted)] hover:bg-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            نظرة عامة
          </button>

          <button
            onClick={() => setActiveTab('reciters')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'reciters'
                ? 'bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] shadow-sm'
                : 'bg-white/60 text-[var(--theme-text-muted)] hover:bg-white'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            القراء المفضلون ({toArabicDigits(data.favoriteReciters.length)})
          </button>

          <button
            onClick={() => setActiveTab('bookmarks')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'bookmarks'
                ? 'bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] shadow-sm'
                : 'bg-white/60 text-[var(--theme-text-muted)] hover:bg-white'
            }`}
          >
            <BookmarkIcon className="w-3.5 h-3.5" />
            العلامات ({toArabicDigits(data.bookmarks.length)})
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'history'
                ? 'bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] shadow-sm'
                : 'bg-white/60 text-[var(--theme-text-muted)] hover:bg-white'
            }`}
          >
            <Headphones className="w-3.5 h-3.5" />
            سجل الاستماع ({toArabicDigits(data.listeningHistory.length)})
          </button>

          <button
            onClick={() => setActiveTab('khatmah')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'khatmah'
                ? 'bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] shadow-sm'
                : 'bg-white/60 text-[var(--theme-text-muted)] hover:bg-white'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            الختمات ({toArabicDigits(data.khatmahs.length)})
          </button>

          <button
            onClick={() => setActiveTab('favorites')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'favorites'
                ? 'bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] shadow-sm'
                : 'bg-white/60 text-[var(--theme-text-muted)] hover:bg-white'
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            المفضلة ({toArabicDigits(data.favoriteHadiths.length + data.favoriteReciters.length)})
          </button>

          <button
            onClick={() => setActiveTab('downloads')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === 'downloads'
                ? 'bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] shadow-sm'
                : 'bg-white/60 text-[var(--theme-text-muted)] hover:bg-white'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            التنزيلات
          </button>

          <button
            onClick={() => { setShowMore(false); setActiveTab('overview'); }}
            aria-expanded={showMore}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 bg-white/60 text-[var(--theme-text-muted)] hover:bg-white ms-auto"
          >
            <ChevronUp className="w-3.5 h-3.5" />
            طي المزيد
          </button>
        </div>
        )}

        {/* إشعار التفاعل السريع */}
        {showMore && reciterActionNotice && (
          <div className="mx-4 sm:mx-6 mt-3 px-4 py-2 rounded-xl bg-[var(--theme-primary)] text-[var(--theme-hero-text)] text-xs font-semibold flex items-center justify-between shadow-sm animate-fade-in">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--theme-hero-accent)] shrink-0" />
              {reciterActionNotice}
            </span>
          </div>
        )}

        {/* محتوى التبويبات */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* العرض البسيط عند الفتح: ثلاث بطاقات فقط وزر المزيد */}
          {!showMore && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => handleJumpToPage(data.lastPage)}
                  className="p-5 rounded-xl border border-[var(--theme-hero-accent)]/55 bg-white/90 hover:bg-white hover:border-[var(--theme-primary)] cursor-pointer transition-all shadow-sm text-right space-y-2 rwr-focus"
                >
                  <BookOpen className="w-6 h-6 text-[var(--theme-primary-text)]" />
                  <span className="block text-base font-bold text-[var(--theme-text-heading)]">أكمل القراءة</span>
                  <span className="block text-xs text-[var(--theme-text-muted)]">
                    الصفحة {toArabicDigits(data.lastPage)} من المصحف الشريف
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => { setActiveTab('favorites'); setShowMore(true); }}
                  className="p-5 rounded-xl border border-[var(--theme-border)] bg-white/90 hover:bg-white hover:border-[var(--theme-primary)] cursor-pointer transition-all shadow-sm text-right space-y-2 rwr-focus"
                >
                  <Star className="w-6 h-6 text-[var(--theme-primary-text)]" />
                  <span className="block text-base font-bold text-[var(--theme-text-heading)]">مفضلتي</span>
                  <span className="block text-xs text-[var(--theme-text-muted)]">
                    أحاديث مفضلة {toArabicDigits(data.favoriteHadiths.length)} • قراء مفضلون {toArabicDigits(data.favoriteReciters.length)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => { setActiveTab('khatmah'); setShowMore(true); }}
                  className="p-5 rounded-xl border border-[var(--theme-border)] bg-white/90 hover:bg-white hover:border-[var(--theme-primary)] cursor-pointer transition-all shadow-sm text-right space-y-2 rwr-focus"
                >
                  <Award className="w-6 h-6 text-[var(--theme-primary-text)]" />
                  <span className="block text-base font-bold text-[var(--theme-text-heading)]">ختمتي</span>
                  <span className="block text-xs text-[var(--theme-text-muted)]">
                    {data.khatmahs.length > 0
                      ? `${data.khatmahs[0].title} — الصفحة ${toArabicDigits(data.khatmahs[0].currentPage)} من ${toArabicDigits(data.khatmahs[0].totalPages)}`
                      : 'ابدأ ختمة وتابع وردك اليومي'}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowMore(true)}
                aria-expanded={showMore}
                className="w-full px-5 py-3 rounded-xl border border-[var(--theme-border)] bg-white/70 hover:bg-white text-sm font-semibold text-[var(--theme-text-heading)] transition-all flex items-center justify-center gap-2 rwr-focus"
              >
                <span>المزيد</span>
                <ChevronDown className="w-4 h-4 text-[var(--theme-primary-text)]" />
              </button>
            </div>
          )}

          {showMore && (<>
          {/* تبويب النظرة العامة */}
          {activeTab === 'overview' && (
            <div className="space-y-5">
              {/* بطاقة متابعة القراءة السريعة */}
              <div className="rounded-xl border border-[var(--theme-border)] bg-white/90 p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-1 text-center sm:text-right">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[var(--theme-primary)]/10 text-[var(--theme-primary-text)] text-xs font-semibold">
                    <BookOpen className="w-3.5 h-3.5" />
                    آخر موضع قراءة محفوظ
                  </div>
                  <h3 className="text-xl font-bold text-[var(--theme-text-heading)]">
                    الصفحة {toArabicDigits(data.lastPage)} من المصحف الشريف
                  </h3>
                  <p className="text-xs text-[var(--theme-text-muted)]">
                    {selectedReciter ? (
                      <span>القارئ النشط حالياً: <strong className="text-[var(--theme-text-heading)]">{selectedReciter.name}</strong></span>
                    ) : (
                      <span>المفتاح المعتمد: <code className="bg-[var(--theme-surface)] px-1.5 py-0.5 rounded text-[11px]">ruh_wa_rihan_last_page_v3</code></span>
                    )}
                  </p>
                </div>

                <button
                  onClick={() => handleJumpToPage(data.lastPage)}
                  className="px-5 py-2.5 rounded-xl bg-[var(--theme-primary)] text-[var(--theme-hero-text)] hover:bg-[var(--theme-primary)] font-semibold text-sm transition-all flex items-center gap-2 shadow-sm rwr-focus"
                >
                  <span>متابعة التلاوة الآن</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>

              {/* شبكة الإحصائيات السريعة */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <button
                  type="button"
                  aria-label="فتح القراء المفضلين"
                  onClick={() => setActiveTab('reciters')}
                  className="p-4 rounded-xl border border-[var(--theme-hero-accent)]/55 bg-white/90 hover:bg-white cursor-pointer transition-all shadow-sm text-center"
                >
                  <Mic className="w-5 h-5 mx-auto text-[var(--theme-primary-text)] mb-1" />
                  <span className="text-2xl font-bold text-[var(--theme-text-heading)]">{toArabicDigits(data.favoriteReciters.length)}</span>
                  <p className="text-xs text-[var(--theme-text-muted)] mt-0.5 font-medium">قراء مفضلون</p>
                </button>

                <button
                  type="button"
                  aria-label="فتح العلامات المحفوظة"
                  onClick={() => setActiveTab('bookmarks')}
                  className="p-4 rounded-xl border border-[var(--theme-border)] bg-white/80 hover:bg-white cursor-pointer transition-all shadow-sm text-center"
                >
                  <BookmarkIcon className="w-5 h-5 mx-auto text-[var(--theme-primary-text)] mb-1" />
                  <span className="text-2xl font-bold text-[var(--theme-text-heading)]">{toArabicDigits(data.bookmarks.length)}</span>
                  <p className="text-xs text-[var(--theme-text-muted)] mt-0.5 font-medium">علامات محفوظة</p>
                </button>

                <button
                  type="button"
                  aria-label="فتح سجل الاستماع"
                  onClick={() => setActiveTab('history')}
                  className="p-4 rounded-xl border border-[var(--theme-border)] bg-white/80 hover:bg-white cursor-pointer transition-all shadow-sm text-center"
                >
                  <Headphones className="w-5 h-5 mx-auto text-[var(--theme-primary-text)] mb-1" />
                  <span className="text-2xl font-bold text-[var(--theme-text-heading)]">{toArabicDigits(data.listeningHistory.length)}</span>
                  <p className="text-xs text-[var(--theme-text-muted)] mt-0.5 font-medium">تسجيلات استماع</p>
                </button>

                <button
                  type="button"
                  aria-label="فتح الختمات الجارية"
                  onClick={() => setActiveTab('khatmah')}
                  className="p-4 rounded-xl border border-[var(--theme-border)] bg-white/80 hover:bg-white cursor-pointer transition-all shadow-sm text-center"
                >
                  <Award className="w-5 h-5 mx-auto text-[var(--theme-primary-text)] mb-1" />
                  <span className="text-2xl font-bold text-[var(--theme-text-heading)]">{toArabicDigits(data.khatmahs.length)}</span>
                  <p className="text-xs text-[var(--theme-text-muted)] mt-0.5 font-medium">ختمات جارية</p>
                </button>

                <button
                  type="button"
                  aria-label="فتح الأحاديث المفضلة"
                  onClick={() => setActiveTab('favorites')}
                  className="p-4 rounded-xl border border-[var(--theme-border)] bg-white/80 hover:bg-white cursor-pointer transition-all shadow-sm text-center col-span-2 sm:col-span-1"
                >
                  <Star className="w-5 h-5 mx-auto text-[var(--theme-primary-text)] mb-1" />
                  <span className="text-2xl font-bold text-[var(--theme-text-heading)]">{toArabicDigits(data.favoriteHadiths.length)}</span>
                  <p className="text-xs text-[var(--theme-text-muted)] mt-0.5 font-medium">أحاديث مفضلة</p>
                </button>
              </div>

              {/* روابط المواضع الموصولة: الختمة والحفظ والتنزيلات والحديث */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {onOpenKhatmahModal && (
                  <button
                    onClick={() => { onClose(); onOpenKhatmahModal(); }}
                    className="px-3 py-2.5 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)] text-xs font-semibold text-[var(--theme-text-heading)] transition-all"
                  >
                    الختمة والورد
                  </button>
                )}
                {onOpenMemorizationModal && (
                  <button
                    onClick={() => { onClose(); onOpenMemorizationModal(); }}
                    className="px-3 py-2.5 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)] text-xs font-semibold text-[var(--theme-text-heading)] transition-all"
                  >
                    خطة الحفظ
                  </button>
                )}
                {onOpenDownloadsModal && (
                  <button
                    onClick={() => { onClose(); onOpenDownloadsModal(); }}
                    className="px-3 py-2.5 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)] text-xs font-semibold text-[var(--theme-text-heading)] transition-all"
                  >
                    التنزيلات دون إنترنت
                  </button>
                )}
                {onOpenHadithModal && (
                  <button
                    onClick={() => { onClose(); onOpenHadithModal(); }}
                    className="px-3 py-2.5 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)] text-xs font-semibold text-[var(--theme-text-heading)] transition-all"
                  >
                    كتب الحديث
                  </button>
                )}
              </div>

              {/* قسم القراء المفضلين للوصول المباشر دون بحث */}
              <div className="rounded-xl border border-[var(--theme-hero-accent)]/55 bg-white/85 p-4 space-y-3 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-[var(--theme-text-heading)] flex items-center gap-2">
                      <Mic className="w-4 h-4 text-[var(--theme-primary-text)]" />
                      قرائي المفضلون — وصول مباشر دون بحث
                    </h4>
                    <p className="text-[11px] text-[var(--theme-text-muted)] mt-0.5">
                      اختر قارئك المفضل بضغطة واحدة لبدء التلاوة فوراً
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('reciters')}
                    className="text-xs text-[var(--theme-primary-text)] hover:underline font-semibold flex items-center gap-1"
                  >
                    <span>إدارة القراء المفضلين ({toArabicDigits(data.favoriteReciters.length)})</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </div>

                {data.favoriteReciters.length === 0 ? (
                  <div className="p-4 rounded-xl bg-[var(--theme-surface)]/60 border border-[var(--theme-border)] space-y-3">
                    <p className="text-xs text-[var(--theme-text-heading)] font-semibold">
                      لم تقم بحفظ قراء في مفضلتك بعد. اختر من القراء الأكثر استماعاً لإضافتهم فوراً إلى مساحتك:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {RECITERS_LIST.slice(0, 6).map((reciter) => (
                        <button
                          key={reciter.id}
                          onClick={(e) => handleToggleFavoriteReciter(e, reciter)}
                          className="px-3 py-1.5 rounded-lg bg-[var(--theme-surface)] hover:bg-[var(--theme-primary)] text-[var(--theme-text-heading)] hover:text-[var(--theme-hero-text)] border border-[var(--theme-border)] text-xs font-semibold transition-all flex items-center gap-1.5 shadow-xs"
                        >
                          <Plus className="w-3.5 h-3.5 text-[var(--theme-hero-accent)]" />
                          <span>{reciter.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {data.favoriteReciters.map((reciter) => {
                      const isCurrent = selectedReciter?.id === reciter.id;
                      return (
                        <div
                          key={reciter.id}
                          className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                            isCurrent
                              ? 'border-[var(--theme-primary)] bg-[var(--theme-primary)]/5 shadow-xs'
                              : 'border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)]/45'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-bold text-[var(--theme-text-heading)] truncate">
                                {reciter.name}
                              </p>
                              {isCurrent && (
                                <span className="px-1.5 py-0.5 rounded bg-[var(--theme-primary)] text-[var(--theme-hero-text)] text-[10px] font-bold shrink-0">
                                  النشط
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[var(--theme-text-muted)] truncate mt-0.5">
                              {reciter.riwayahName || reciter.style}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {!isCurrent && (
                              <button
                                onClick={() => handleActivateReciter(reciter, false)}
                                className="px-2.5 py-1.5 rounded-lg border border-[var(--theme-border)] text-[var(--theme-primary-text)] hover:bg-[var(--theme-primary)]/10 text-[11px] font-semibold transition-colors"
                                title="اعتماد كقارئ حالي"
                              >
                                اعتماد
                              </button>
                            )}
                            <button
                              onClick={() => handleActivateReciter(reciter, true)}
                              className="px-2.5 py-1.5 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-hero-text)] hover:bg-[var(--theme-primary)] text-[11px] font-semibold flex items-center gap-1 transition-colors shadow-xs"
                              title="بدء الاستماع الآن"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              <span>تلاوة</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* أحدث علامات المصحف */}
              <div className="rounded-xl border border-[var(--theme-border)] bg-white/70 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-[var(--theme-text-heading)] flex items-center gap-2">
                    <BookmarkIcon className="w-4 h-4 text-[var(--theme-primary-text)]" />
                    أحدث العلامات المرجعية
                  </h4>
                  <button
                    onClick={() => setActiveTab('bookmarks')}
                    className="text-xs text-[var(--theme-primary-text)] hover:underline font-semibold"
                  >
                    عرض الكل ({toArabicDigits(data.bookmarks.length)})
                  </button>
                </div>

                {data.bookmarks.length === 0 ? (
                  <p className="text-xs text-[var(--theme-text-muted)] text-center py-4 italic">
                    لم تحفظ أي علامات بعد. يمكنك وضع علامة على أي صفحة أثناء قراءة المصحف.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {data.bookmarks.slice(0, 4).map((b) => (
                      <button
                        type="button"
                        key={b.id}
                        aria-label={`فتح علامة صفحة ${b.pageNumber}، ${b.surahName}`}
                        onClick={() => handleJumpToPage(b.pageNumber)}
                        className="p-3 rounded-lg border border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)] cursor-pointer transition-all flex items-center justify-between w-full min-h-12 text-right"
                      >
                        <div>
                          <p className="text-xs font-bold text-[var(--theme-text-heading)] flex items-center gap-1.5">
                            {b.colorHex && (
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: b.colorHex }}
                                aria-hidden="true"
                              />
                            )}
                            {b.title ? `${b.title} — ` : ''}صفحة {toArabicDigits(b.pageNumber)} — {b.surahName}
                          </p>
                          <p className="text-[11px] text-[var(--theme-text-muted)]">
                            الجزء {toArabicDigits(b.juzNumber)}
                            {b.ayahNumberInSurah ? ` • آية ${toArabicDigits(b.ayahNumberInSurah)}` : ''}
                          </p>
                        </div>
                        <ArrowLeft className="w-4 h-4 text-[var(--theme-primary-text)]" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* تبويب القراء المفضلين */}
          {activeTab === 'reciters' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--theme-border)]">
                <div>
                  <h3 className="text-base font-bold text-[var(--theme-text-heading)] flex items-center gap-2">
                    <Mic className="w-4 h-4 text-[var(--theme-primary-text)]" />
                    قائمة القراء المفضلين للوصول المباشر
                  </h3>
                  <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">
                    المفتاح: <code className="bg-[var(--theme-surface)] px-1 rounded text-[11px]">rwr_favorite_reciters_v1</code> • احفظ قراءك المفضلين هنا لاختيارهم وتشغيل تلاواتهم بضغطة واحدة دون بحث
                  </p>
                </div>

                {onOpenRecitersModal && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenRecitersModal();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] hover:bg-[var(--theme-primary)] text-xs font-semibold transition-colors flex items-center gap-1.5 self-start sm:self-auto shrink-0"
                  >
                    <Headphones className="w-3.5 h-3.5 text-[var(--theme-hero-accent)]" />
                    <span>مكتبة القراء الكاملة</span>
                  </button>
                )}
              </div>

              {/* قائمة القراء المحفوظين في المفضلة */}
              {data.favoriteReciters.length === 0 ? (
                <div className="text-center py-8 px-4 bg-white/70 rounded-xl border border-dashed border-[var(--theme-hero-accent)]/55 space-y-2">
                  <Mic className="w-10 h-10 mx-auto text-[var(--theme-primary-text)] opacity-60" />
                  <p className="text-sm font-bold text-[var(--theme-text-heading)]">
                    قائمة قرائك المفضلين فارغة حالياً
                  </p>
                  <p className="text-xs text-[var(--theme-text-muted)] max-w-md mx-auto">
                    اختر قراءك المفضلين من القائمة بالأسفل لحفظهم في «مساحتي» والوصول إليهم مباشرة في أي وقت دون الحاجة للبحث.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-[var(--theme-primary-text)] uppercase tracking-wider">
                      قراؤك المحفوظون ({toArabicDigits(data.favoriteReciters.length)})
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {data.favoriteReciters.map((reciter) => {
                      const isCurrent = selectedReciter?.id === reciter.id;
                      return (
                        <div
                          key={reciter.id}
                          className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 shadow-sm ${
                            isCurrent
                              ? 'border-[var(--theme-primary)] bg-[var(--theme-surface)] ring-1 ring-[var(--theme-primary)]/30'
                              : 'border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-[var(--theme-primary)]/10 border border-[var(--theme-hero-accent)]/55 text-[var(--theme-primary-text)] flex items-center justify-center shrink-0 mt-0.5">
                                <Mic className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h5 className="text-sm font-bold text-[var(--theme-text-heading)]">
                                    {reciter.name}
                                  </h5>
                                  {isCurrent && (
                                    <span className="px-2 py-0.5 rounded-md bg-[var(--theme-primary)] text-[var(--theme-hero-text)] text-[10px] font-bold">
                                      القارئ الحالي
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-[var(--theme-text-muted)] mt-0.5 line-clamp-1">
                                  {reciter.country} • {reciter.style}
                                </p>
                                {reciter.riwayahName && (
                                  <span className="inline-block mt-1.5 text-[11px] bg-[var(--theme-surface)] text-[var(--theme-text-heading)] px-2 py-0.5 rounded-md font-medium">
                                    {reciter.riwayahName}
                                  </span>
                                )}
                              </div>
                            </div>

                            <button
                              onClick={(e) => handleToggleFavoriteReciter(e, reciter)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                              title="إزالة من القراء المفضلين"
                              aria-label={`إزالة ${reciter.name} من المفضلة`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2 pt-2 border-t border-[var(--theme-border)]">
                            <button
                              onClick={() => handleActivateReciter(reciter, true)}
                              className="flex-1 py-2 px-3 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-hero-text)] hover:bg-[var(--theme-primary)] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>تشغيل التلاوة الآن</span>
                            </button>

                            <button
                              onClick={() => handleActivateReciter(reciter, false)}
                              disabled={isCurrent}
                              className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors ${
                                isCurrent
                                  ? 'bg-[var(--theme-surface)] text-[var(--theme-text-muted)] cursor-default'
                                  : 'border border-[var(--theme-primary)]/45 text-[var(--theme-primary-text)] hover:bg-[var(--theme-primary)]/10'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{isCurrent ? 'معتمد حالياً' : 'اعتماد القارئ'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* قسم إضافة قراء آخرين إلى المفضلة مباشرة من داخل مساحتي */}
              <div className="rounded-xl border border-[var(--theme-border)] bg-white/80 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-[var(--theme-text-heading)]">
                      إضافة سريعة لقراء آخرين إلى مفضلتك
                    </h4>
                    <p className="text-xs text-[var(--theme-text-muted)]">
                      اضغط على «حفظ في المفضلة» بجوار أي قارئ لإضافته فوراً إلى قسم مساحتي
                    </p>
                  </div>
                </div>

                <input
                  type="search"
                  value={reciterQuery}
                  onChange={(e) => setReciterQuery(e.target.value)}
                  placeholder="ابحث في قراء المكتبة الكاملة…"
                  aria-label="بحث في القراء"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--theme-border)] bg-[var(--theme-surface)] text-xs text-[var(--theme-text-heading)] rwr-focus"
                />
                {nonFavoriteReciters.length === 0 ? (
                  <p className="text-xs text-[var(--theme-primary-text)] font-semibold text-center py-3">
                    {reciterQueryTrimmed
                      ? 'لا قارئ بهذا الاسم في المكتبة.'
                      : 'تم حفظ جميع القراء المتاحين في قائمتك المفضلة.'}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                    {nonFavoriteReciters.slice(0, 60).map((reciter) => (
                      <div
                        key={reciter.id}
                        className="p-3 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)]/45 transition-all flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[var(--theme-text-heading)] truncate">
                            {reciter.name}
                          </p>
                          <p className="text-[11px] text-[var(--theme-text-muted)] truncate">
                            {reciter.riwayahName || reciter.style}
                          </p>
                        </div>

                        <button
                          onClick={(e) => handleToggleFavoriteReciter(e, reciter)}
                          className="px-2.5 py-1.5 rounded-lg bg-[var(--theme-surface)] hover:bg-[var(--theme-primary)] text-[var(--theme-text-heading)] hover:text-[var(--theme-hero-text)] text-xs font-semibold transition-colors flex items-center gap-1 shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>حفظ في المفضلة</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* تبويب العلامات المرجعية */}
          {activeTab === 'bookmarks' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-[var(--theme-text-heading)]">علامات المصحف الشريف</h3>
                  <p className="text-xs text-[var(--theme-text-muted)]">
                    فواصل المصحف الملونة والمخصصة نفسها، موحدة هنا مع علاماتك الصفحية
                  </p>
                </div>
              </div>

              {data.bookmarks.length === 0 ? (
                <div className="text-center py-12 bg-white/60 rounded-xl border border-dashed border-[var(--theme-border)]">
                  <BookmarkIcon className="w-10 h-10 mx-auto text-[var(--theme-primary-text)] mb-2 opacity-50" />
                  <p className="text-sm font-semibold text-[var(--theme-text-heading)]">لا توجد فواصل أو علامات محفوظة</p>
                  <p className="text-xs text-[var(--theme-text-muted)] mt-1">اضغط على زر الفاصلة في شريط المصحف أثناء القراءة لحفظ الصفحة.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {data.bookmarks.map((b) => (
                    <div
                      key={b.id}
                      className="p-4 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface)] hover:shadow-md hover:border-[var(--theme-primary)] transition-all flex items-center justify-between group"
                    >
                      <button
                        type="button"
                        aria-label={`فتح علامة صفحة ${b.pageNumber}، ${b.surahName}`}
                        onClick={() => handleJumpToPage(b.pageNumber)}
                        className="space-y-1 flex-1 min-w-0 min-h-12 text-right cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-lg bg-[var(--theme-primary)]/10 text-[var(--theme-primary-text)] flex items-center justify-center font-bold text-xs">
                            {toArabicDigits(b.pageNumber)}
                          </span>
                          <span className="text-sm font-bold text-[var(--theme-text-heading)]">
                            {b.title ? `${b.title} — ` : ''}{b.surahName}
                          </span>
                          {b.colorHex && (
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: b.colorHex }}
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <p className="text-xs text-[var(--theme-text-muted)]">
                          الجزء {toArabicDigits(b.juzNumber)}
                          {b.ayahNumberInSurah ? ` • آية ${toArabicDigits(b.ayahNumberInSurah)}` : ''}
                          {b.dateStr ? ` • ${b.dateStr}` : b.timestamp ? ` • ${formatTimestamp(b.timestamp)}` : ''}
                        </p>
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => handleRemoveBookmark(e, b.id)}
                          className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 opacity-80 group-hover:opacity-100 transition-all"
                          title="حذف العلامة"
                          aria-label={`حذف علامة صفحة ${b.pageNumber}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <ArrowLeft className="w-4 h-4 text-[var(--theme-primary-text)]" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* تبويب سجل الاستماع */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[var(--theme-border)]">
                <div>
                  <h3 className="text-base font-bold text-[var(--theme-text-heading)]">سجل الاستماع الصوتي</h3>
                  <p className="text-xs text-[var(--theme-text-muted)]">
                    المفتاح: <code className="bg-[var(--theme-surface)] px-1 rounded text-[11px]">rwr_listening_history_v1</code> (آخر {toArabicDigits(20)} تسجيل مرتبة بالأحدث)
                  </p>
                </div>

                {data.listeningHistory.length > 0 && (
                  <div>
                    {!showClearHistoryConfirm ? (
                      <button
                        onClick={() => setShowClearHistoryConfirm(true)}
                        className="px-3 py-1.5 rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        مسح سجل الاستماع
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 bg-rose-50 p-1.5 rounded-lg border border-rose-200">
                        <span className="text-xs text-rose-800 font-semibold">تأكيد مسح السجل؟</span>
                        <button
                          onClick={handleClearHistory}
                          className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
                        >
                          نعم، امسح
                        </button>
                        <button
                          onClick={() => setShowClearHistoryConfirm(false)}
                          className="px-2 py-1 rounded bg-[var(--theme-surface-alt)] text-[var(--theme-text)] text-xs hover:bg-[var(--theme-surface-alt)]"
                        >
                          إلغاء
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {data.listeningHistory.length === 0 ? (
                <div className="text-center py-12 bg-white/60 rounded-xl border border-dashed border-[var(--theme-border)]">
                  <Headphones className="w-10 h-10 mx-auto text-[var(--theme-primary-text)] mb-2 opacity-50" />
                  <p className="text-sm font-semibold text-[var(--theme-text-heading)]">سجل الاستماع فارغ حالياً</p>
                  <p className="text-xs text-[var(--theme-text-muted)] mt-1">عند تشغيل التلاوات القرآنية، سيتم تدوين آخر 20 تلاوة هنا تلقائياً.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {data.listeningHistory.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)] transition-all flex items-center justify-between gap-3 shadow-sm"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-[var(--theme-primary)]/10 text-[var(--theme-primary-text)] flex items-center justify-center shrink-0">
                          <Volume2 className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-[var(--theme-text-heading)]">{item.surahName}</span>
                            {item.ayahRange && (
                              <span className="text-xs bg-[var(--theme-surface)] text-[var(--theme-text-heading)] px-2 py-0.5 rounded-full font-semibold">
                                {item.ayahRange}
                              </span>
                            )}
                            {item.pageNumber && (
                              <span className="text-xs bg-[var(--theme-primary)]/10 text-[var(--theme-primary-text)] px-2 py-0.5 rounded-full font-semibold">
                                صفحة {toArabicDigits(item.pageNumber)}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[var(--theme-text-muted)] mt-0.5 flex items-center gap-2">
                            <span>القارئ: {item.reciterName}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatTimestamp(item.timestamp)}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.pageNumber && (
                          <button
                            onClick={() => handleJumpToPage(item.pageNumber!)}
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-hero-text)] hover:bg-[var(--theme-primary)] text-xs font-semibold flex items-center gap-1 transition-colors"
                          >
                            <span>فتح الصفحة</span>
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={(e) => handleRemoveHistoryItem(e, item.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors"
                          title="حذف من السجل"
                          aria-label="حذف هذا العنصر"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* تبويب الختمات */}
          {activeTab === 'khatmah' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--theme-border)]">
                <div>
                  <h3 className="text-base font-bold text-[var(--theme-text-heading)]">ختمات القرآن الكريم</h3>
                  <p className="text-xs text-[var(--theme-text-muted)]">
                    المفاتيح: <code className="bg-[var(--theme-surface)] px-1 rounded text-[11px]">rwr_khatmahs_v1</code> و <code className="bg-[var(--theme-surface)] px-1 rounded text-[11px]">rwr_active_khatmah_id_v1</code>
                  </p>
                </div>
                {onOpenKhatmahModal && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenKhatmahModal();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-hero-text)] hover:bg-[var(--theme-primary)] text-xs font-semibold transition-colors flex items-center gap-1"
                  >
                    <span>إدارة الختمات بالتفصيل</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {data.khatmahs.map((k) => {
                  const percent = Math.min(100, Math.round((k.currentPage / k.totalPages) * 100));
                  return (
                    <div
                      key={k.id}
                      className="p-4 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface)] space-y-3 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-bold text-[var(--theme-text-heading)] flex items-center gap-2">
                            <Award className="w-4 h-4 text-[var(--theme-primary-text)]" />
                            {k.title}
                          </h4>
                          <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">
                            المستهدف: {toArabicDigits(k.targetDays)} يوماً • الورد اليومي: {toArabicDigits(k.dailyTargetPages)} صفحة
                          </p>
                        </div>
                        <span className="text-xs font-bold text-[var(--theme-primary-text)] bg-[var(--theme-primary)]/10 px-2.5 py-1 rounded-full">
                          {toArabicDigits(percent)}%
                        </span>
                      </div>

                      {/* شريط التقدم */}
                      <div className="w-full bg-[var(--theme-surface)] h-2.5 rounded-full overflow-hidden">
                        <div
                          className="bg-[var(--theme-primary)] h-full transition-all duration-500 rounded-full"
                          style={{ width: `${percent}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-xs text-[var(--theme-text-muted)]">
                        <span>الصفحة الحالية: {toArabicDigits(k.currentPage)} من {toArabicDigits(k.totalPages)}</span>
                        <button
                          onClick={() => handleJumpToPage(k.currentPage)}
                          className="text-[var(--theme-primary-text)] font-semibold hover:underline flex items-center gap-1"
                        >
                          <span>متابعة القراءة</span>
                          <ArrowLeft className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* تبويب المفضلة (القراء والأحاديث) */}
          {activeTab === 'favorites' && (
            <div className="space-y-5">
              {/* بطاقة القراء المفضلين داخل تبويب المفضلة */}
              <div className="rounded-xl border border-[var(--theme-hero-accent)]/55 bg-[var(--theme-surface)] p-4 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--theme-text-heading)] flex items-center gap-2">
                      <Mic className="w-4 h-4 text-[var(--theme-primary-text)]" />
                      القراء المفضلون ({toArabicDigits(data.favoriteReciters.length)})
                    </h3>
                    <p className="text-xs text-[var(--theme-text-muted)]">
                      وصول مباشر لقرائك المفضلين دون الحاجة للبحث
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('reciters')}
                    className="px-3 py-1.5 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-hero-text)] hover:bg-[var(--theme-primary)] text-xs font-semibold transition-colors flex items-center gap-1"
                  >
                    <span>إدارة وإضافة القراء</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </div>

                {data.favoriteReciters.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {data.favoriteReciters.map((reciter) => (
                      <button
                        key={reciter.id}
                        onClick={() => handleActivateReciter(reciter, true)}
                        className="px-3 py-1.5 rounded-lg bg-[var(--theme-surface)]/70 hover:bg-[var(--theme-primary)] text-[var(--theme-text-heading)] hover:text-[var(--theme-hero-text)] border border-[var(--theme-border)] text-xs font-semibold transition-all flex items-center gap-1.5"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>{reciter.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pb-2 border-b border-[var(--theme-border)]">
                <div>
                  <h3 className="text-base font-bold text-[var(--theme-text-heading)]">الأحاديث النبوية المفضلة</h3>
                  <p className="text-xs text-[var(--theme-text-muted)]">
                    المفتاح: <code className="bg-[var(--theme-surface)] px-1 rounded text-[11px]">rwr_favorite_hadiths_v1</code>
                  </p>
                </div>
                {onOpenHadithModal && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenHadithModal();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-hero-text)] hover:bg-[var(--theme-primary)] text-xs font-semibold transition-colors flex items-center gap-1"
                  >
                    <span>فتح مكتبة الأحاديث</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {data.favoriteHadiths.length === 0 ? (
                <div className="text-center py-12 bg-white/60 rounded-xl border border-dashed border-[var(--theme-border)]">
                  <Star className="w-10 h-10 mx-auto text-[var(--theme-primary-text)] mb-2 opacity-50" />
                  <p className="text-sm font-semibold text-[var(--theme-text-heading)]">لا توجد أحاديث في المفضلة</p>
                  <p className="text-xs text-[var(--theme-text-muted)] mt-1">اضغط على رمز النجمة بجوار أي حديث في مكتبة الحديث لحفظه هنا.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {data.favoriteHadiths.map((h) => (
                    <div
                      key={h.id}
                      className="p-4 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface)] space-y-2 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[var(--theme-primary-text)] bg-[var(--theme-primary)]/10 px-2.5 py-0.5 rounded">
                          {h.bookNameAr}{typeof h.hadithNumber === 'number' ? ` • حديث رقم ${toArabicDigits(h.hadithNumber)}` : ` • ${h.chapter}`}
                        </span>
                        <button
                          onClick={(e) => handleRemoveFavorite(e, h.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="إزالة من المفضلة"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-sm font-serif leading-relaxed text-[var(--theme-text)]">
                        {h.matn}
                      </p>
                      <p className="text-xs text-[var(--theme-text-muted)] italic">
                        الراوي: {h.narrator} — حكم الحديث: {h.grading}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* تبويب التنزيلات: حالة مفحوصة من Cache Storage مباشرة */}
          {activeTab === 'downloads' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--theme-border)]">
                <div>
                  <h3 className="text-base font-bold text-[var(--theme-text-heading)]">التنزيلات دون اتصال</h3>
                  <p className="text-xs text-[var(--theme-text-muted)]">
                    {packsLoading
                      ? 'جارٍ فحص مخزن الجهاز…'
                      : `المنزّل على جهازك: ${toArabicDigits(downloadedPacks.length)} حزمة • ${formatBytes(downloadedBytes)}`}
                  </p>
                </div>
                {onOpenDownloadsModal && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenDownloadsModal();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-hero-text)] hover:bg-[var(--theme-primary)] text-xs font-semibold transition-colors flex items-center gap-1"
                  >
                    <span>فتح مدير التنزيلات</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="p-4 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface)] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Download className="w-4 h-4 text-[var(--theme-primary-text)]" />
                    <span className="text-sm font-bold text-[var(--theme-text-heading)]">حزم المحتوى</span>
                  </div>
                  <span className="text-xs text-[var(--theme-text-muted)]">
                    {toArabicDigits(packStatuses.length)} حزمة
                  </span>
                </div>

                {packsLoading ? (
                  <p className="text-xs text-[var(--theme-text-muted)] italic py-2">جارٍ فحص مخزن الجهاز…</p>
                ) : packStatuses.length === 0 ? (
                  <p className="text-xs text-[var(--theme-text-muted)] italic py-2">
                    تعذّر فحص مخزن الجهاز في هذا المتصفح.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {packStatuses.map((status) => (
                      <div
                        key={status.pack.id}
                        className="p-2.5 rounded-lg bg-[var(--theme-surface)]/50 text-xs flex items-center justify-between gap-2"
                      >
                        <span className="min-w-0">
                          <span className="font-semibold text-[var(--theme-text-heading)]">{status.pack.title}</span>
                          <span className="block text-[11px] text-[var(--theme-text-muted)]">
                            {status.state === 'complete'
                              ? `منزّلة على الجهاز${status.downloadDate ? ` • ${status.downloadDate}` : ''}`
                              : status.state === 'bundled'
                                ? 'مضمنة في التطبيق'
                                : status.state === 'partial'
                                  ? `منزّلة جزئياً: ${toArabicDigits(status.cachedFiles)} من ${toArabicDigits(status.totalFiles)} ملفاً`
                                  : status.state === 'unavailable'
                                    ? 'غير متاحة في هذا المتصفح'
                                    : 'غير منزّلة'}
                          </span>
                        </span>
                        <span className="text-[var(--theme-text-muted)] shrink-0">{formatBytes(status.pack.sizeBytes)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          </>)}
        </div>

        {/* تذييل مساحة المستخدم */}
        <div
          className="px-6 py-3.5 border-t border-[var(--theme-border)] text-center flex items-center justify-between"
          style={{ backgroundColor: 'var(--theme-hero-bg)', color: 'var(--theme-hero-muted)' }}
        >
          <span className="text-xs">
            رَوْحٌ وَرَيْحَانٌ — جميع بياناتك محفوظة محلياً في جهازك بأمان تام
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[var(--theme-primary)] text-[var(--theme-hero-text)] hover:bg-[var(--theme-primary)] text-xs font-semibold transition-colors rwr-focus"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
