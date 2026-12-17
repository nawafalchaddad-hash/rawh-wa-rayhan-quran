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
        className="bg-[#fffdf9] dark:bg-[#181316]/95 text-stone-900 dark:text-stone-100 border-t-2 border-x border-amber-400/60 dark:border-amber-500/40 rounded-t-3xl sm:rounded-3xl max-w-xl w-full p-4 sm:p-5 pb-[max(env(safe-area-inset-bottom,0px),18px)] shadow-2xl max-h-[85dvh] flex flex-col space-y-3.5 rwr-dialog-panel backdrop-blur-xl"
      >
        {/* Drag Handle */}
        <div className="w-12 h-1.5 bg-stone-300 dark:bg-neutral-700 rounded-full mx-auto -mt-1 mb-1" />

        {/* Header & Close */}
        <div className="flex items-center justify-between pb-2 border-b border-stone-200 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-500/30 text-amber-700 dark:text-amber-400 flex items-center justify-center">
              <Volume2 className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="font-extrabold text-[15.5px] sm:text-[17px] text-stone-900 dark:text-amber-200">
                اختر القارئ (مكتبة MP3 Quran)
              </h3>
              <p className="text-[12.5px] text-stone-600 dark:text-neutral-400">
                سورة {currentSurahName} {currentAyahNumber ? `· الآية ${toArabicDigits(currentAyahNumber)}` : ''} · تلاوات مسجلة نقية
              </p>
            </div>
          </div>

          <button
            type="button"
            data-dialog-close
            aria-label="إغلاق اختيار القارئ"
            onClick={onClose}
            className="p-1.5 rounded-full text-stone-500 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Playing Strip */}
        <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-50 via-white to-amber-50 dark:from-amber-500/15 dark:via-neutral-900 dark:to-amber-500/10 border border-amber-300 dark:border-amber-500/30 flex flex-wrap items-center justify-between gap-3 shadow-inner">
          <div className="flex items-center gap-3 min-w-0 flex-[1_1_230px]">
            <button
              type="button"
              data-testid="reciters-stop-listening-btn"
              onClick={onTogglePlay}
              aria-pressed={isPlaying}
              aria-label={isPlaying ? 'إيقاف الاستماع' : 'تشغيل الاستماع'}
              title={isPlaying ? 'إيقاف الاستماع' : 'تشغيل الاستماع'}
              className="min-h-[48px] rounded-full bg-amber-500 hover:bg-amber-400 text-neutral-950 flex items-center gap-1.5 px-3.5 text-[13px] font-bold shadow-lg transition-all duration-300 active:scale-95 shrink-0 cursor-pointer motion-reduce:transition-none"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" aria-hidden="true" /> : <Play className="w-4 h-4 fill-current" aria-hidden="true" />}
              <span>{isPlaying ? 'إيقاف الاستماع' : 'تشغيل الاستماع'}</span>
            </button>
            <div className="text-right min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-[13px] font-bold text-amber-800 dark:text-amber-200 shrink-0">القارئ الحالي:</span>
                <span className="text-[13.5px] font-extrabold text-stone-900 dark:text-white break-words">{selectedReciter.name}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30">
                  {selectedReciter.style}
                </span>
              </div>
              <p className="text-[11px] text-stone-600 dark:text-neutral-400 mt-0.5">
                {selectedReciter.riwayahName || 'رواية حفص عن عاصم'}
              </p>
            </div>
          </div>

          {/* Qira'at Tree Button */}
          <button
            onClick={onOpenQiraatModal}
            className="px-3 py-1.5 min-h-[44px] rounded-xl bg-amber-100/80 dark:bg-white/10 hover:bg-amber-200/80 dark:hover:bg-white/15 border border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-300 text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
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
            className="w-full px-3 py-2 rounded-xl bg-amber-100/80 dark:bg-white/10 hover:bg-amber-200/80 dark:hover:bg-white/15 border border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingReciters ? 'animate-spin' : ''}`} />
            <span>{isSyncingReciters ? 'جارٍ تحديث القراء من MP3Quran.net…' : 'تحديث القراء من MP3Quran.net'}</span>
          </button>
          {syncMessage && (
            <p
              role={syncMessage.kind === 'error' ? 'alert' : 'status'}
              className={`text-[11px] font-bold leading-relaxed ${syncMessage.kind === 'error' ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}`}
            >
              {syncMessage.text}
            </p>
          )}
        </div>

        {/* توجيه التلاوة: إضافة MP3Quran بجانب المسار الحالي، لا بديل عنه */}
        <div className="space-y-1.5" data-testid="recitation-route-selector">
          <div className="text-[11px] font-extrabold text-stone-600 dark:text-neutral-400">
            مسار تلاوة الآية
          </div>
          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="مسار تلاوة الآية">
            <button
              type="button"
              data-testid="recitation-route-current"
              aria-pressed={recitationRoute === 'current'}
              onClick={() => { setRecitationRoute('current'); setRecitationRouteState('current'); }}
              className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${recitationRoute === 'current' ? 'bg-amber-500 text-neutral-950 border-amber-400' : 'bg-stone-100 dark:bg-white/5 text-stone-700 dark:text-neutral-300 border-stone-200 dark:border-white/10'}`}
            >
              المسار الحالي
              <span className="block text-[10px] font-semibold opacity-80">ملف آية EveryAyah حيث وجد</span>
            </button>
            <button
              type="button"
              data-testid="recitation-route-mp3quran"
              aria-pressed={recitationRoute === 'mp3quran-addition'}
              onClick={() => { setRecitationRoute('mp3quran-addition'); setRecitationRouteState('mp3quran-addition'); }}
              className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${recitationRoute === 'mp3quran-addition' ? 'bg-amber-500 text-neutral-950 border-amber-400' : 'bg-stone-100 dark:bg-white/5 text-stone-700 dark:text-neutral-300 border-stone-200 dark:border-white/10'}`}
            >
              إضافة MP3Quran
              <span className="block text-[10px] font-semibold opacity-80">ملف سورة + توقيت الآية</span>
            </button>
          </div>
          <p className="text-[11px] leading-relaxed text-stone-600 dark:text-neutral-400">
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
            className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${bypassSilent ? 'bg-amber-500 text-neutral-950 border-amber-400' : 'bg-stone-100 dark:bg-white/5 text-stone-700 dark:text-neutral-300 border-stone-200 dark:border-white/10'}`}
          >
            <span>تجاوز الوضع الساكن للقراء والاستماع والشاشة مغلقة</span>
            <span>{bypassSilent ? 'مفعّل' : 'معطّل'}</span>
          </button>
          <p className="text-[11px] leading-relaxed text-stone-600 dark:text-neutral-400">{SILENT_BYPASS_NOTICE}</p>
        </div>

        {/* شريط الوصول السريع للمفضلين (بمعرفات الكتالوج وحارس توفر السورة) */}
        {favoriteReciters.length > 0 && secondaryFilter !== 'favorites' && (
          <div className="space-y-1.5">
            <div className="text-[11px] font-extrabold text-stone-600 dark:text-neutral-400 flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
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
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 border transition-colors ${selectedReciter.id === reciter.id ? 'bg-amber-500 text-neutral-950 border-amber-400' : 'bg-stone-100 dark:bg-white/5 text-stone-700 dark:text-neutral-300 border-stone-200 dark:border-white/10 hover:border-amber-400'} ${available ? 'cursor-pointer' : 'opacity-45 cursor-not-allowed'}`}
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
            <div className="text-[11px] font-extrabold text-stone-600 dark:text-neutral-400">المستخدمون مؤخراً</div>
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
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 border transition-colors ${selectedReciter.id === reciter.id ? 'bg-amber-500 text-neutral-950 border-amber-400' : 'bg-stone-100 dark:bg-white/5 text-stone-700 dark:text-neutral-300 border-stone-200 dark:border-white/10 hover:border-amber-400'} ${available ? 'cursor-pointer' : 'opacity-45 cursor-not-allowed'}`}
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
              className="w-full pr-9 pl-3 py-2 rounded-xl bg-white dark:bg-black/50 border border-stone-300 dark:border-white/10 text-stone-900 dark:text-neutral-200 text-xs focus:outline-none focus:border-amber-500 placeholder:text-stone-400 dark:placeholder:text-neutral-500"
            />
            <Search className="w-4 h-4 text-stone-400 dark:text-neutral-400 absolute right-3 top-2.5" />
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
                      ? 'bg-amber-500 text-neutral-950'
                      : 'bg-stone-100 dark:bg-white/5 hover:bg-stone-200 dark:hover:bg-white/10 text-stone-700 dark:text-neutral-300'
                  }`}
                >
                  {style === 'all' ? 'جميع الأساليب' : style} ({toArabicDigits(styleCounts[style])})
                </button>
              ))}
            </div>

            <span className="text-[10px] text-stone-500 dark:text-neutral-400 font-mono shrink-0 mr-2">
              ({toArabicDigits(filteredReciters.length)} قارئ)
            </span>
          </div>

          {/* فلاتر ثانوية: المفضلون وتلاوة بالآيات */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSecondaryFilter('all')}
              className={`px-3 py-1 rounded-xl font-bold text-xs transition-colors shrink-0 ${secondaryFilter === 'all' ? 'bg-amber-500 text-neutral-950' : 'bg-stone-100 dark:bg-white/5 hover:bg-stone-200 dark:hover:bg-white/10 text-stone-700 dark:text-neutral-300'}`}
            >
              جميع القراء ({toArabicDigits(RECITERS_LIST.length)})
            </button>
            <button
              type="button"
              onClick={() => setSecondaryFilter('favorites')}
              className={`px-3 py-1 rounded-xl font-bold text-xs transition-colors shrink-0 flex items-center gap-1 ${secondaryFilter === 'favorites' ? 'bg-amber-500 text-neutral-950' : 'bg-stone-100 dark:bg-white/5 hover:bg-stone-200 dark:hover:bg-white/10 text-stone-700 dark:text-neutral-300'}`}
            >
              <Star className={`w-3.5 h-3.5 ${secondaryFilter === 'favorites' ? 'fill-neutral-950' : 'fill-amber-500 text-amber-500'}`} />
              <span>المفضلون ({toArabicDigits(favoriteReciters.length)})</span>
            </button>
            <button
              type="button"
              onClick={() => setSecondaryFilter('ayah')}
              className={`px-3 py-1 rounded-xl font-bold text-xs transition-colors shrink-0 ${secondaryFilter === 'ayah' ? 'bg-amber-500 text-neutral-950' : 'bg-stone-100 dark:bg-white/5 hover:bg-stone-200 dark:hover:bg-white/10 text-stone-700 dark:text-neutral-300'}`}
            >
              تلاوة بالآيات ({toArabicDigits(ayahRecitersCount)})
            </button>
          </div>
        </div>

        {/* Reciters Scrollable List with Visible Scrollbar */}
        <div className="flex-1 overflow-y-scroll space-y-1.5 pr-2.5 max-h-[360px] custom-scrollbar">
          {filteredReciters.length === 0 ? (
            <div className="text-center py-10 space-y-2.5 max-w-sm mx-auto">
              <p className="text-sm font-bold text-stone-900 dark:text-white">
                {secondaryFilter === 'favorites' ? 'لا يوجد قراء في قائمة المفضلين بعد' : 'لا يوجد قارئ يطابق معايير التصفية الحالية'}
              </p>
              <p className="text-xs text-stone-600 dark:text-neutral-400 leading-relaxed">
                {secondaryFilter === 'favorites'
                  ? 'اضغط على أيقونة النجمة بجانب أي قارئ لإضافته إلى المفضلين والوصول إليه بسرعة.'
                  : 'جرّب تغيير الأسلوب أو الفلتر أو مسح عبارة البحث لعرض بقية القراء.'}
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-1 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-bold transition-colors cursor-pointer"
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
                    ? 'bg-amber-50 dark:bg-amber-500/20 border-amber-400 text-stone-900 dark:text-amber-200 shadow-md scale-[1.01]'
                    : 'bg-white dark:bg-black/35 border-stone-200 dark:border-white/5 hover:border-amber-400 dark:hover:border-amber-500/30 hover:bg-amber-50/40 dark:hover:bg-white/5 text-stone-800 dark:text-neutral-200'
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
                      ? 'bg-amber-500 text-neutral-950 border-amber-400 shadow-md'
                      : 'bg-amber-50 dark:bg-white/5 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-white/10 group-hover:border-amber-400'
                  }`}>
                    {reciter.name.split(' ')[0][0]}
                  </div>

                  <div className="text-right">
                    <div className="flex items-center gap-2">
                      <h4 className="font-extrabold text-xs sm:text-sm text-stone-900 dark:text-white group-hover:text-amber-800 dark:group-hover:text-amber-200 transition-colors">
                        {reciter.name}
                      </h4>
                      <span className={`text-[10px] px-2 py-0.5 rounded-md font-mono ${
                        reciter.style === 'مجود' 
                          ? 'bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-500/30'
                          : reciter.style === 'معلم'
                          ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-500/30'
                          : 'bg-amber-100 dark:bg-amber-500/10 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-500/20'
                      }`}>
                        {reciter.style}
                      </span>
                      {reciter.riwayahUnconfirmed && (
                        <span className="text-[10px] px-2 py-0.5 rounded-md font-bold bg-red-100 dark:bg-red-500/20 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-500/30">
                          رواية غير مؤكدة بعد
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-stone-600 dark:text-neutral-400 mt-0.5 flex items-center gap-2">
                      <span>{reciter.riwayahName || 'حفص عن عاصم'}</span>
                      <span>·</span>
                      <span className="opacity-75">{reciter.country}</span>
                      <span>·</span>
                      <span className="opacity-75">المصدر: {reciter.sourceName || 'MP3Quran.net'}</span>
                      {reciter.everyAyahFolder && (
                        <>
                          <span>·</span>
                          <span className="font-bold text-amber-700 dark:text-amber-400">تلاوة بالآيات</span>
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
                    className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${isFavorite ? 'text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-500/15 hover:bg-amber-200 dark:hover:bg-amber-500/25' : 'text-stone-400 dark:text-neutral-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-stone-100 dark:hover:bg-white/10'}`}
                  >
                    <Star className={`w-4 h-4 ${isFavorite ? 'fill-amber-500 text-amber-500' : ''}`} />
                  </button>
                  {isSelected ? (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 font-mono hidden sm:inline">
                        مختار
                      </span>
                      <span className="w-7 h-7 rounded-full bg-emerald-600 dark:bg-emerald-500 text-white flex items-center justify-center shadow-lg animate-pulse">
                        <Check className="w-4 h-4 stroke-[2.5]" />
                      </span>
                    </div>
                  ) : (
                    <button type="button" aria-label={`اختيار القارئ ${reciter.name}`} disabled={!surahAvailable} onClick={(e) => { e.stopPropagation(); if (surahAvailable) onSelectReciter(reciter); }} className="min-h-12 px-3 rounded-xl text-xs font-bold bg-stone-100 dark:bg-white/5 hover:bg-amber-500 hover:text-neutral-950 text-stone-700 dark:text-neutral-300 transition-colors border border-stone-200 dark:border-white/5 disabled:opacity-50">
                      تشغيل
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer info */}
        <div className="pt-2 border-t border-stone-200 dark:border-white/10 flex items-center justify-between text-[11px] text-stone-600 dark:text-neutral-400">
          <span>التلاوات من MP3Quran.net بإذنه المنشور، وآيات EveryAyah منسوبة لقارئها</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-stone-200 dark:bg-white/10 hover:bg-stone-300 dark:hover:bg-white/15 text-stone-900 dark:text-white font-bold text-xs"
          >
            تم
          </button>
        </div>
      </div>
    </div>
  );
};
