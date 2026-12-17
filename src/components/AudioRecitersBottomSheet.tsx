import React, { useEffect, useMemo, useState } from 'react';
import { 
  X, 
  Search, 
  Volume2, 
  Pause, 
  Play, 
  Check, 
  Layers,
  Star,
  RefreshCw
} from 'lucide-react';
import { RECITERS_LIST, syncRecitersFromMp3QuranApi, RECITERS_CATALOG_EVENT, getRecitationRoute, setRecitationRoute, RecitationRoute } from '../data/recitersData';
import { Reciter } from '../types';
import { toArabicDigits } from '../utils/arabicNumbers';
import { getRecentReciterIds, RECENT_RECITERS_EVENT } from '../utils/recentReciters';
import { UserSpaceRepository, FAVORITE_RECITERS_EVENT } from '../repositories/userSpaceRepository';
import { getRecitationSilentBypass, setRecitationSilentBypass, setRecitationLockScreen, SILENT_BYPASS_NOTICE } from '../utils/silentBypass';

interface AudioRecitersBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  currentSurahNumber: number;
  currentSurahName: string;
  currentAyahNumber?: number;
  selectedReciter: Reciter;
  onSelectReciter: (reciter: Reciter) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onOpenQiraatModal: () => void;
  activeRiwayahName: string;
}

export const AudioRecitersBottomSheet: React.FC<AudioRecitersBottomSheetProps> = ({
  isOpen,
  onClose,
  currentSurahNumber,
  currentSurahName,
  currentAyahNumber,
  selectedReciter,
  onSelectReciter,
  isPlaying,
  onTogglePlay,
  onOpenQiraatModal
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<'all' | 'مرتل' | 'مجود' | 'معلم'>('all');
  const [secondaryFilter, setSecondaryFilter] = useState<'all' | 'favorites' | 'ayah'>('all');
  const [favoriteReciterIds, setFavoriteReciterIds] = useState<string[]>(() => UserSpaceRepository.getFavoriteReciterIds());
  const [recentReciterIds, setRecentReciterIds] = useState<string[]>(() => getRecentReciterIds());
  const [isSyncingReciters, setIsSyncingReciters] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [, setCatalogVersion] = useState(0);
  const [recitationRoute, setRecitationRouteState] = useState<RecitationRoute>(() => getRecitationRoute());
  const [bypassSilent, setBypassSilent] = useState<boolean>(() => getRecitationSilentBypass());

  // مزامنة حية مضبوطة — الخطوة 23: زر تحديث يجلب قراء
  // MP3Quran الجدد ويدمجهم في الكتالوج؛ روايتهم تعلن غير
  // مؤكدة وبلدهم غير محدد وحارس السورة يعمل لهم، وفشل
  // الجلب يعلن صريحاً ولا يمس الكتالوج القائم
  const handleSyncReciters = async () => {
    if (isSyncingReciters) return;
    setIsSyncingReciters(true);
    setSyncMessage(null);
    try {
      const result = await syncRecitersFromMp3QuranApi();
      setCatalogVersion((v) => v + 1);
      setSyncMessage({
        kind: 'success',
        text: result.addedCount > 0
          ? `أُضيف ${toArabicDigits(result.addedCount)} قارئ جديد من MP3Quran.net؛ روايته غير مؤكدة بعد وبلده غير محدد حتى تُراجع.`
          : 'لا قراء جدد في MP3Quran.net؛ الكتالوج محدّث.'
      });
    } catch (err) {
      setSyncMessage({
        kind: 'error',
        text: err instanceof Error ? err.message : 'تعذّر تحديث القراء؛ لم يتغير الكتالوج الحالي.'
      });
    } finally {
      setIsSyncingReciters(false);
    }
  };

  useEffect(() => {
    const onCatalogUpdated = () => setCatalogVersion((v) => v + 1);
    window.addEventListener(RECITERS_CATALOG_EVENT, onCatalogUpdated);
    return () => window.removeEventListener(RECITERS_CATALOG_EVENT, onCatalogUpdated);
  }, []);
  useEffect(() => {
    if (isOpen) {
      setRecentReciterIds(getRecentReciterIds());
      setFavoriteReciterIds(UserSpaceRepository.getFavoriteReciterIds());
    }
    const sync = () => setRecentReciterIds(getRecentReciterIds());
    const syncFavorites = () => setFavoriteReciterIds(UserSpaceRepository.getFavoriteReciterIds());
    window.addEventListener(RECENT_RECITERS_EVENT, sync);
    window.addEventListener(FAVORITE_RECITERS_EVENT, syncFavorites);
    window.addEventListener('storage', syncFavorites);
    return () => {
      window.removeEventListener(RECENT_RECITERS_EVENT, sync);
      window.removeEventListener(FAVORITE_RECITERS_EVENT, syncFavorites);
      window.removeEventListener('storage', syncFavorites);
    };
  }, [isOpen]);

  // إغلاق الورقة عند الضغط على Escape (منقول من نافذة القراء القديمة)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // المفضلون بمعرفات كتالوج 245 فقط؛ المعرفات القديمة لا تُحلّ ولا تُعرض ولا تُعدّ
  const favoriteReciters = useMemo(
    () => favoriteReciterIds
      .map((id) => RECITERS_LIST.find((r) => r.id === id))
      .filter((r): r is Reciter => Boolean(r)),
    [favoriteReciterIds]
  );
  const favoriteIdSet = useMemo(() => new Set(favoriteReciters.map((r) => r.id)), [favoriteReciters]);

  const toggleFavoriteReciter = (reciterId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    // المفتاح والحدث الموحدان نفسهما في مساحة المستخدم
    setFavoriteReciterIds(UserSpaceRepository.toggleFavoriteReciter(reciterId));
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedStyle('all');
    setSecondaryFilter('all');
  };
  // مؤخراً بمعرفات كتالوج 245 فقط؛ المعرفات القديمة لا تُحلّ ولا تُعرض
  const recentReciters = recentReciterIds
    .map((id) => RECITERS_LIST.find((r) => r.id === id))
    .filter((r): r is Reciter => Boolean(r));

  if (!isOpen) return null;

  // أعداد الفلاتر من الكتالوج نفسه
  const styleCounts = {
    all: RECITERS_LIST.length,
    'مرتل': RECITERS_LIST.filter(r => r.style === 'مرتل').length,
    'مجود': RECITERS_LIST.filter(r => r.style === 'مجود').length,
    'معلم': RECITERS_LIST.filter(r => r.style === 'معلم').length,
  };
  const ayahRecitersCount = RECITERS_LIST.filter(r => Boolean(r.everyAyahFolder)).length;

  // Filter reciters (المفضلون في الصدارة بترتيب تفضيلهم)
  const filteredReciters = RECITERS_LIST.filter(r => {
    const matchesSearch = 
      r.name.includes(searchQuery) || 
      (r.riwayahName && r.riwayahName.includes(searchQuery)) ||
      r.country.includes(searchQuery);
    const matchesStyle = selectedStyle === 'all' || r.style === selectedStyle;
    const matchesSecondary =
      secondaryFilter === 'all' ||
      (secondaryFilter === 'favorites' && favoriteIdSet.has(r.id)) ||
      (secondaryFilter === 'ayah' && Boolean(r.everyAyahFolder));
    return matchesSearch && matchesStyle && matchesSecondary;
  }).sort((a, b) => {
    const aFavIdx = favoriteReciterIds.indexOf(a.id);
    const bFavIdx = favoriteReciterIds.indexOf(b.id);
    const aIsFav = aFavIdx !== -1 && favoriteIdSet.has(a.id);
    const bIsFav = bFavIdx !== -1 && favoriteIdSet.has(b.id);
    if (aIsFav && !bIsFav) return -1;
    if (!aIsFav && bIsFav) return 1;
    if (aIsFav && bIsFav) return aFavIdx - bFavIdx;
    return 0;
  });

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[75] flex items-end justify-center bg-black/60 backdrop-blur-sm animate-fade-in"
    >
      <div 
        role="dialog"
        aria-modal="true"
        data-dialog-variant="sheet"
        aria-label="اختيار القارئ"
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--theme-surface)] dark:bg-[var(--theme-hero-bg)]/95 text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] border-t-2 border-x border-[var(--theme-accent)]/60 dark:border-[var(--theme-accent)]/40 rounded-t-3xl sm:rounded-3xl max-w-xl w-full p-4 sm:p-5 pb-[max(env(safe-area-inset-bottom,0px),18px)] shadow-2xl max-h-[85dvh] flex flex-col space-y-3.5 rwr-dialog-panel backdrop-blur-xl"
      >
        {/* Drag Handle */}
        <div className="w-12 h-1.5 bg-[var(--theme-surface-alt)] dark:bg-[var(--theme-hero-bg)] rounded-full mx-auto -mt-1 mb-1" />

        {/* Header & Close */}
        <div className="flex items-center justify-between pb-2 border-b border-[var(--theme-border)] dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--theme-accent-soft)] dark:bg-[var(--theme-hero-accent)]/20 border border-[var(--theme-accent)] dark:border-[var(--theme-accent)]/30 text-[var(--theme-accent-strong)] dark:text-[var(--theme-hero-accent)] flex items-center justify-center">
              <Volume2 className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="font-extrabold text-[15.5px] sm:text-[17px] text-[var(--theme-text)] dark:text-[var(--theme-hero-accent)]">
                اختر القارئ (مكتبة MP3 Quran)
              </h3>
              <p className="text-[12.5px] text-[var(--theme-text)] dark:text-[var(--theme-text-muted)]">
                سورة {currentSurahName} {currentAyahNumber ? `· الآية ${toArabicDigits(currentAyahNumber)}` : ''} · تلاوات مسجلة نقية
              </p>
            </div>
          </div>

          <button
            type="button"
            data-dialog-close
            aria-label="إغلاق اختيار القارئ"
            onClick={onClose}
            className="p-1.5 rounded-full text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] dark:hover:text-white hover:bg-[var(--theme-surface-alt)] dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Playing Strip */}
        <div className="p-3 rounded-2xl bg-gradient-to-r from-[var(--theme-accent-soft)] via-white to-[var(--theme-accent-soft)] dark:from-[var(--theme-hero-accent)]/15 dark:via-[var(--theme-surface-alt)] dark:to-[var(--theme-hero-accent)]/10 border border-[var(--theme-accent)] dark:border-[var(--theme-accent)]/30 flex flex-wrap items-center justify-between gap-3 shadow-inner">
          <div className="flex items-center gap-3 min-w-0 flex-[1_1_230px]">
            <button
              type="button"
              data-testid="reciters-stop-listening-btn"
              onClick={onTogglePlay}
              aria-pressed={isPlaying}
              aria-label={isPlaying ? 'إيقاف الاستماع' : 'تشغيل الاستماع'}
              title={isPlaying ? 'إيقاف الاستماع' : 'تشغيل الاستماع'}
              className="min-h-[48px] rounded-full bg-[var(--theme-hero-accent)] hover:bg-[var(--theme-hero-accent)] text-[var(--theme-hero-bg)] flex items-center gap-1.5 px-3.5 text-[13px] font-bold shadow-lg transition-all duration-300 active:scale-95 shrink-0 cursor-pointer motion-reduce:transition-none"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" aria-hidden="true" /> : <Play className="w-4 h-4 fill-current" aria-hidden="true" />}
              <span>{isPlaying ? 'إيقاف الاستماع' : 'تشغيل الاستماع'}</span>
            </button>
            <div className="text-right min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-[13px] font-bold text-[var(--theme-accent-strong)] dark:text-[var(--theme-hero-accent)] shrink-0">القارئ الحالي:</span>
                <span className="text-[13.5px] font-extrabold text-[var(--theme-text)] dark:text-[var(--theme-text)] break-words">{selectedReciter.name}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--theme-accent-soft)] dark:bg-[var(--theme-hero-accent)]/20 text-[var(--theme-accent-strong)] dark:text-[var(--theme-hero-accent)] border border-[var(--theme-accent)] dark:border-[var(--theme-accent)]/30">
                  {selectedReciter.style}
                </span>
              </div>
              <p className="text-[11px] text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] mt-0.5">
                {selectedReciter.riwayahName || 'رواية حفص عن عاصم'}
              </p>
            </div>
          </div>

          {/* Qira'at Tree Button */}
          <button
            onClick={onOpenQiraatModal}
            className="px-3 py-1.5 min-h-[44px] rounded-xl bg-[var(--theme-accent-soft)]/80 dark:bg-white/10 hover:bg-[var(--theme-hero-accent)]/80 dark:hover:bg-white/15 border border-[var(--theme-accent)] dark:border-[var(--theme-accent)]/30 text-[var(--theme-accent-strong)] dark:text-[var(--theme-hero-accent)] text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
            title="تغيير الرواية القرآنية"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">القراءات والروايات</span>
            <span className="sm:hidden">الروايات</span>
          </button>
        </div>

        {/* تحديث القراء من MP3Quran — مزامنة حية مضبوطة */}
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={handleSyncReciters}
            disabled={isSyncingReciters}
            className="w-full px-3 py-2 rounded-xl bg-[var(--theme-accent-soft)]/80 dark:bg-white/10 hover:bg-[var(--theme-hero-accent)]/80 dark:hover:bg-white/15 border border-[var(--theme-accent)] dark:border-[var(--theme-accent)]/30 text-[var(--theme-accent-strong)] dark:text-[var(--theme-hero-accent)] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingReciters ? 'animate-spin' : ''}`} />
            <span>{isSyncingReciters ? 'جارٍ تحديث القراء من MP3Quran.net…' : 'تحديث القراء من MP3Quran.net'}</span>
          </button>
          {syncMessage && (
            <p
              role={syncMessage.kind === 'error' ? 'alert' : 'status'}
              className={`text-[11px] font-bold leading-relaxed ${syncMessage.kind === 'error' ? 'text-red-600 dark:text-red-400' : 'text-[var(--theme-primary-text)] dark:text-[var(--theme-primary-text)]'}`}
            >
              {syncMessage.text}
            </p>
          )}
        </div>

        {/* توجيه التلاوة: إضافة MP3Quran بجانب المسار الحالي، لا بديل عنه */}
        <div className="space-y-1.5" data-testid="recitation-route-selector">
          <div className="text-[11px] font-extrabold text-[var(--theme-text)] dark:text-[var(--theme-text-muted)]">
            مسار تلاوة الآية
          </div>
          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="مسار تلاوة الآية">
            <button
              type="button"
              data-testid="recitation-route-current"
              aria-pressed={recitationRoute === 'current'}
              onClick={() => { setRecitationRoute('current'); setRecitationRouteState('current'); }}
              className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${recitationRoute === 'current' ? 'bg-[var(--theme-hero-accent)] text-[var(--theme-hero-bg)] border-[var(--theme-accent)]' : 'bg-[var(--theme-surface-alt)] dark:bg-white/5 text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] border-[var(--theme-border)] dark:border-white/10'}`}
            >
              المسار الحالي
              <span className="block text-[10px] font-semibold opacity-80">ملف آية EveryAyah حيث وجد</span>
            </button>
            <button
              type="button"
              data-testid="recitation-route-mp3quran"
              aria-pressed={recitationRoute === 'mp3quran-addition'}
              onClick={() => { setRecitationRoute('mp3quran-addition'); setRecitationRouteState('mp3quran-addition'); }}
              className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${recitationRoute === 'mp3quran-addition' ? 'bg-[var(--theme-hero-accent)] text-[var(--theme-hero-bg)] border-[var(--theme-accent)]' : 'bg-[var(--theme-surface-alt)] dark:bg-white/5 text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] border-[var(--theme-border)] dark:border-white/10'}`}
            >
              إضافة MP3Quran
              <span className="block text-[10px] font-semibold opacity-80">ملف سورة + توقيت الآية</span>
            </button>
          </div>
          <p className="text-[11px] leading-relaxed text-[var(--theme-text)] dark:text-[var(--theme-text-muted)]">
            الإضافة بجانب الحالي لا بديل عنه: بث من MP3Quran.net منسوباً للقارئ والمصدر،
            فإن غابت توقيتات الآية بقي المسار الحالي كما هو مع إعلان ذلك. لا حذف لأي قارئ أو مصدر.
          </p>
        </div>

        {/* تجاوز الوضع الساكن للقراء وحدهم، يحدده المستخدم هنا */}
        <div className="space-y-1.5" data-testid="recitation-silent-bypass">
          <button
            type="button"
            data-testid="recitation-silent-bypass-toggle"
            aria-pressed={bypassSilent}
            onClick={() => { const next = !bypassSilent; setBypassSilent(next); setRecitationSilentBypass(next); setRecitationLockScreen(next); }}
            className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${bypassSilent ? 'bg-[var(--theme-hero-accent)] text-[var(--theme-hero-bg)] border-[var(--theme-accent)]' : 'bg-[var(--theme-surface-alt)] dark:bg-white/5 text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] border-[var(--theme-border)] dark:border-white/10'}`}
          >
            <span>تجاوز الوضع الساكن للقراء والاستماع والشاشة مغلقة</span>
            <span>{bypassSilent ? 'مفعّل' : 'معطّل'}</span>
          </button>
          <p className="text-[11px] leading-relaxed text-[var(--theme-text)] dark:text-[var(--theme-text-muted)]">{SILENT_BYPASS_NOTICE}</p>
        </div>

        {/* شريط الوصول السريع للمفضلين (بمعرفات الكتالوج وحارس توفر السورة) */}
        {favoriteReciters.length > 0 && secondaryFilter !== 'favorites' && (
          <div className="space-y-1.5">
            <div className="text-[11px] font-extrabold text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-[var(--theme-accent)] text-[var(--theme-hero-accent)]" />
              <span>المفضلون</span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {favoriteReciters.map((reciter) => {
                const available = !reciter.surahNumbers || reciter.surahNumbers.includes(currentSurahNumber);
                return (
                  <button
                    key={`fav-${reciter.id}`}
                    type="button"
                    disabled={!available}
                    onClick={() => { if (available) onSelectReciter(reciter); }}
                    title={available ? reciter.name : 'هذه السورة غير متوفرة في تسجيل هذا القارئ'}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 border transition-colors ${selectedReciter.id === reciter.id ? 'bg-[var(--theme-hero-accent)] text-[var(--theme-hero-bg)] border-[var(--theme-accent)]' : 'bg-[var(--theme-surface-alt)] dark:bg-white/5 text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] border-[var(--theme-border)] dark:border-white/10 hover:border-[var(--theme-accent)]'} ${available ? 'cursor-pointer' : 'opacity-45 cursor-not-allowed'}`}
                  >
                    {reciter.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* القراء المستخدمون مؤخراً (تُكتب عند التشغيل الفعلي في المحرك الموحد) */}
        {recentReciters.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[11px] font-extrabold text-[var(--theme-text)] dark:text-[var(--theme-text-muted)]">المستخدمون مؤخراً</div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {recentReciters.map((reciter) => {
                const available = !reciter.surahNumbers || reciter.surahNumbers.includes(currentSurahNumber);
                return (
                  <button
                    key={reciter.id}
                    type="button"
                    disabled={!available}
                    onClick={() => { if (available) onSelectReciter(reciter); }}
                    title={available ? reciter.name : 'هذه السورة غير متوفرة في تسجيل هذا القارئ'}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 border transition-colors ${selectedReciter.id === reciter.id ? 'bg-[var(--theme-hero-accent)] text-[var(--theme-hero-bg)] border-[var(--theme-accent)]' : 'bg-[var(--theme-surface-alt)] dark:bg-white/5 text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] border-[var(--theme-border)] dark:border-white/10 hover:border-[var(--theme-accent)]'} ${available ? 'cursor-pointer' : 'opacity-45 cursor-not-allowed'}`}
                  >
                    {reciter.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Search & Style Filter Bar */}
        <div className="space-y-2">
          <div className="relative">
            <input
              type="text"
              placeholder="ابحث عن قارئ أو رواية (مثل: عبد الباسط، العفاسي، ورش...)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pr-9 pl-3 py-2 rounded-xl bg-[var(--theme-surface)] dark:bg-black/50 border border-[var(--theme-border)] dark:border-white/10 text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] text-xs focus:outline-none focus:border-[var(--theme-accent)] placeholder:text-[var(--theme-text-muted)] dark:placeholder:text-[var(--theme-text-muted)]"
            />
            <Search className="w-4 h-4 text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] absolute right-3 top-2.5" />
          </div>

          {/* Style Filter Chips */}
          <div className="flex items-center justify-between text-xs overflow-x-auto pb-1">
            <div className="flex items-center gap-1.5">
              {(['all', 'مرتل', 'مجود', 'معلم'] as const).map((style) => (
                <button
                  key={style}
                  onClick={() => setSelectedStyle(style)}
                  className={`px-3 py-1 rounded-xl font-bold text-xs transition-colors shrink-0 ${
                    selectedStyle === style
                      ? 'bg-[var(--theme-hero-accent)] text-[var(--theme-hero-bg)]'
                      : 'bg-[var(--theme-surface-alt)] dark:bg-white/5 hover:bg-[var(--theme-surface-alt)] dark:hover:bg-white/10 text-[var(--theme-text)] dark:text-[var(--theme-text-muted)]'
                  }`}
                >
                  {style === 'all' ? 'جميع الأساليب' : style} ({toArabicDigits(styleCounts[style])})
                </button>
              ))}
            </div>

            <span className="text-[10px] text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] font-mono shrink-0 mr-2">
              ({toArabicDigits(filteredReciters.length)} قارئ)
            </span>
          </div>

          {/* فلاتر ثانوية: المفضلون وتلاوة بالآيات */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSecondaryFilter('all')}
              className={`px-3 py-1 rounded-xl font-bold text-xs transition-colors shrink-0 ${secondaryFilter === 'all' ? 'bg-[var(--theme-hero-accent)] text-[var(--theme-hero-bg)]' : 'bg-[var(--theme-surface-alt)] dark:bg-white/5 hover:bg-[var(--theme-surface-alt)] dark:hover:bg-white/10 text-[var(--theme-text)] dark:text-[var(--theme-text-muted)]'}`}
            >
              جميع القراء ({toArabicDigits(RECITERS_LIST.length)})
            </button>
            <button
              type="button"
              onClick={() => setSecondaryFilter('favorites')}
              className={`px-3 py-1 rounded-xl font-bold text-xs transition-colors shrink-0 flex items-center gap-1 ${secondaryFilter === 'favorites' ? 'bg-[var(--theme-hero-accent)] text-[var(--theme-hero-bg)]' : 'bg-[var(--theme-surface-alt)] dark:bg-white/5 hover:bg-[var(--theme-surface-alt)] dark:hover:bg-white/10 text-[var(--theme-text)] dark:text-[var(--theme-text-muted)]'}`}
            >
              <Star className={`w-3.5 h-3.5 ${secondaryFilter === 'favorites' ? 'fill-[var(--theme-surface-alt)]' : 'fill-[var(--theme-accent)] text-[var(--theme-hero-accent)]'}`} />
              <span>المفضلون ({toArabicDigits(favoriteReciters.length)})</span>
            </button>
            <button
              type="button"
              onClick={() => setSecondaryFilter('ayah')}
              className={`px-3 py-1 rounded-xl font-bold text-xs transition-colors shrink-0 ${secondaryFilter === 'ayah' ? 'bg-[var(--theme-hero-accent)] text-[var(--theme-hero-bg)]' : 'bg-[var(--theme-surface-alt)] dark:bg-white/5 hover:bg-[var(--theme-surface-alt)] dark:hover:bg-white/10 text-[var(--theme-text)] dark:text-[var(--theme-text-muted)]'}`}
            >
              تلاوة بالآيات ({toArabicDigits(ayahRecitersCount)})
            </button>
          </div>
        </div>

        {/* Reciters Scrollable List with Visible Scrollbar */}
        <div className="flex-1 overflow-y-scroll space-y-1.5 pr-2.5 max-h-[360px] custom-scrollbar">
          {filteredReciters.length === 0 ? (
            <div className="text-center py-10 space-y-2.5 max-w-sm mx-auto">
              <p className="text-sm font-bold text-[var(--theme-text)] dark:text-[var(--theme-text)]">
                {secondaryFilter === 'favorites' ? 'لا يوجد قراء في قائمة المفضلين بعد' : 'لا يوجد قارئ يطابق معايير التصفية الحالية'}
              </p>
              <p className="text-xs text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] leading-relaxed">
                {secondaryFilter === 'favorites'
                  ? 'اضغط على أيقونة النجمة بجانب أي قارئ لإضافته إلى المفضلين والوصول إليه بسرعة.'
                  : 'جرّب تغيير الأسلوب أو الفلتر أو مسح عبارة البحث لعرض بقية القراء.'}
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-1 px-4 py-2 rounded-xl bg-[var(--theme-hero-accent)] hover:bg-[var(--theme-hero-accent)] text-[var(--theme-hero-bg)] text-xs font-bold transition-colors cursor-pointer"
              >
                عرض جميع القراء
              </button>
            </div>
          ) : filteredReciters.map((reciter) => {
            const isSelected = selectedReciter.id === reciter.id;
            const isFavorite = favoriteIdSet.has(reciter.id);
            const surahAvailable = !reciter.surahNumbers || reciter.surahNumbers.includes(currentSurahNumber);

            return (
              <div
                key={reciter.id}
                className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 group ${
                  isSelected
                    ? 'bg-[var(--theme-accent-soft)] dark:bg-[var(--theme-hero-accent)]/20 border-[var(--theme-accent)] text-[var(--theme-text)] dark:text-[var(--theme-hero-accent)] shadow-md scale-[1.01]'
                    : 'bg-[var(--theme-surface)] dark:bg-black/35 border-[var(--theme-border)] dark:border-white/5 hover:border-[var(--theme-accent)] dark:hover:border-[var(--theme-accent)]/30 hover:bg-[var(--theme-accent-soft)]/40 dark:hover:bg-white/5 text-[var(--theme-text)] dark:text-[var(--theme-text-muted)]'
                }`}
              >
                <button
                  type="button"
                  disabled={!surahAvailable}
                  aria-label={surahAvailable ? `اختيار القارئ ${reciter.name}` : `${reciter.name}: هذه السورة غير متوفرة في تسجيله`}
                  aria-current={isSelected ? 'true' : undefined}
                  onClick={() => onSelectReciter(reciter)}
                  className="flex items-center gap-3 flex-1 min-w-0 min-h-12 text-right cursor-pointer disabled:cursor-not-allowed"
                >
                  {/* Reciter Avatar / Initials */}
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 border ${
                    isSelected
                      ? 'bg-[var(--theme-hero-accent)] text-[var(--theme-hero-bg)] border-[var(--theme-accent)] shadow-md'
                      : 'bg-[var(--theme-accent-soft)] dark:bg-white/5 text-[var(--theme-accent-strong)] dark:text-[var(--theme-hero-accent)] border-[var(--theme-accent)] dark:border-white/10 group-hover:border-[var(--theme-accent)]'
                  }`}>
                    {reciter.name.split(' ')[0][0]}
                  </div>

                  <div className="text-right">
                    <div className="flex items-center gap-2">
                      <h4 className="font-extrabold text-xs sm:text-sm text-[var(--theme-text)] dark:text-[var(--theme-text)] group-hover:text-[var(--theme-accent-strong)] dark:group-hover:text-[var(--theme-hero-accent)] transition-colors">
                        {reciter.name}
                      </h4>
                      <span className={`text-[10px] px-2 py-0.5 rounded-md font-mono ${
                        reciter.style === 'مجود' 
                          ? 'bg-[var(--theme-primary-soft)] text-[var(--theme-primary-text)] border border-[var(--theme-border)]'
                          : reciter.style === 'معلم'
                          ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-500/30'
                          : 'bg-[var(--theme-accent-soft)] dark:bg-[var(--theme-hero-accent)]/10 text-[var(--theme-accent-strong)] dark:text-[var(--theme-hero-accent)] border border-[var(--theme-accent)] dark:border-[var(--theme-accent)]/20'
                      }`}>
                        {reciter.style}
                      </span>
                      {reciter.riwayahUnconfirmed && (
                        <span className="text-[10px] px-2 py-0.5 rounded-md font-bold bg-red-100 dark:bg-red-500/20 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-500/30">
                          رواية غير مؤكدة بعد
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] mt-0.5 flex items-center gap-2">
                      <span>{reciter.riwayahName || 'حفص عن عاصم'}</span>
                      <span>·</span>
                      <span className="opacity-75">{reciter.country}</span>
                      <span>·</span>
                      <span className="opacity-75">المصدر: {reciter.sourceName || 'MP3Quran.net'}</span>
                      {reciter.everyAyahFolder && (
                        <>
                          <span>·</span>
                          <span className="font-bold text-[var(--theme-accent-strong)] dark:text-[var(--theme-hero-accent)]">تلاوة بالآيات</span>
                        </>
                      )}
                      {!surahAvailable && (
                        <span className="font-bold text-red-600 dark:text-red-400">
                          · هذه السورة غير متوفرة في تسجيل هذا القارئ
                        </span>
                      )}
                    </p>
                  </div>
                </button>

                {/* Right Side: Favorite, Checkmark & Action */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => toggleFavoriteReciter(reciter.id, e)}
                    aria-pressed={isFavorite}
                    aria-label={isFavorite ? `إزالة ${reciter.name} من القراء المفضلين` : `إضافة ${reciter.name} إلى القراء المفضلين`}
                    title={isFavorite ? 'إزالة من القراء المفضلين' : 'إضافة إلى القراء المفضلين'}
                    className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${isFavorite ? 'text-[var(--theme-accent-strong)] dark:text-[var(--theme-hero-accent)] bg-[var(--theme-accent-soft)] dark:bg-[var(--theme-hero-accent)]/15 hover:bg-[var(--theme-hero-accent)] dark:hover:bg-[var(--theme-hero-accent)]/25' : 'text-[var(--theme-text-muted)] dark:text-[var(--theme-text-muted)] hover:text-[var(--theme-accent-strong)] dark:hover:text-[var(--theme-hero-accent)] hover:bg-[var(--theme-surface-alt)] dark:hover:bg-white/10'}`}
                  >
                    <Star className={`w-4 h-4 ${isFavorite ? 'fill-[var(--theme-accent)] text-[var(--theme-hero-accent)]' : ''}`} />
                  </button>
                  {isSelected ? (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold text-[var(--theme-primary-text)] dark:text-[var(--theme-primary-text)] font-mono hidden sm:inline">
                        مختار
                      </span>
                      <span className="w-7 h-7 rounded-full bg-[var(--theme-primary)] dark:bg-[var(--theme-primary)] text-[var(--theme-on-primary)] flex items-center justify-center shadow-lg animate-pulse">
                        <Check className="w-4 h-4 stroke-[2.5]" />
                      </span>
                    </div>
                  ) : (
                    <button type="button" aria-label={`اختيار القارئ ${reciter.name}`} disabled={!surahAvailable} onClick={(e) => { e.stopPropagation(); if (surahAvailable) onSelectReciter(reciter); }} className="min-h-12 px-3 rounded-xl text-xs font-bold bg-[var(--theme-surface-alt)] dark:bg-white/5 hover:bg-[var(--theme-hero-accent)] hover:text-[var(--theme-hero-bg)] text-[var(--theme-text)] dark:text-[var(--theme-text-muted)] transition-colors border border-[var(--theme-border)] dark:border-white/5 disabled:opacity-50">
                      تشغيل
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer info */}
        <div className="pt-2 border-t border-[var(--theme-border)] dark:border-white/10 flex items-center justify-between text-[11px] text-[var(--theme-text)] dark:text-[var(--theme-text-muted)]">
          <span>التلاوات من MP3Quran.net بإذنه المنشور، وآيات EveryAyah منسوبة لقارئها</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-[var(--theme-surface-alt)] dark:bg-white/10 hover:bg-[var(--theme-surface-alt)] dark:hover:bg-white/15 text-[var(--theme-text)] dark:text-[var(--theme-text)] font-bold text-xs"
          >
            تم
          </button>
        </div>
      </div>
    </div>
  );
};
