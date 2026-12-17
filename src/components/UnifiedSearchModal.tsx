/**
 * نافذة البحث الإسلامي الموحد (UnifiedSearchModal)
 * توفر بحثاً مركزياً في: القرآن، التفسير الميسر، الحديث النبوي، غريب القرآن، الأذكار، والسيرة
 * مع تبديل النطاقات، والتحكم الصريح في المطابقة المرنة، وسجل البحث، والانتقال النمطي الصارم
 */

import React, { useState, useEffect, useRef, useTransition } from 'react';
import { useBackHandler } from '../hooks/useBackHandler';
import { BACK_PRIORITY } from '../utils/accessibility';
import {
  Search,
  X,
  Clock,
  Trash2,
  CheckCircle2,
  BookOpen,
  Scroll,
  Layers,
  Star, ShieldCheck,
  ExternalLink,
  Compass,
  AlertCircle
} from 'lucide-react';
import { SearchDomain, SearchNavigationPayload, UnifiedSearchResultItem } from '../types/searchNavigation';
import { searchUnifiedIslamicContent } from '../services/unifiedSearchService';
import {
  getSearchHistory,
  addSearchHistoryQuery,
  removeSearchHistoryEntry,
  clearSearchHistory,
  SearchHistoryEntry
} from '../repositories/searchHistoryRepository';

interface UnifiedSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToResult: (payload: SearchNavigationPayload) => void;
}

export const UnifiedSearchModal: React.FC<UnifiedSearchModalProps> = ({
  isOpen,
  onClose,
  onNavigateToResult
}) => {
  const [query, setQuery] = useState('');
  const [selectedDomain, setSelectedDomain] = useState<SearchDomain | 'all'>('all');
  const [allowFlexible, setAllowFlexible] = useState(false);
  const [results, setResults] = useState<UnifiedSearchResultItem[]>([]);
  const [history, setHistory] = useState<SearchHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [executionTime, setExecutionTime] = useState<number | null>(null);
  const [quranLoadError, setQuranLoadError] = useState<string | null>(null);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  useBackHandler(confirmClearHistory, BACK_PRIORITY.confirm, () => {
    setConfirmClearHistory(false);
    return true;
  });
  const [isPending, startTransition] = useTransition();

  const inputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<any>(null);

  useEffect(() => {
    if (isOpen) {
      setHistory(getSearchHistory());
      setConfirmClearHistory(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setIsLoading(false);
      setExecutionTime(null);
      return;
    }

    setIsLoading(true);
    debounceTimerRef.current = setTimeout(() => {
      startTransition(async () => {
        const res = await searchUnifiedIslamicContent(trimmed, {
          domain: selectedDomain,
          allowFlexible: allowFlexible,
          maxResults: 40
        });

        if (!res.isCancelled) {
          setResults(res.results);
          setExecutionTime(res.executionTimeMs);
          setQuranLoadError(res.quranLoadError || null);
          setIsLoading(false);
        }
      });
    }, 280);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [query, selectedDomain, allowFlexible]);

  if (!isOpen) return null;

  const handleSelectHistory = (hQuery: string) => {
    setQuery(hQuery);
  };

  const handleExecuteNavigate = (item: UnifiedSearchResultItem) => {
    addSearchHistoryQuery(query || item.title);
    setHistory(getSearchHistory());
    onNavigateToResult(item.navigationPayload);
    onClose();
  };

  const handleClearHistory = () => {
    clearSearchHistory();
    setHistory([]);
    setConfirmClearHistory(false);
  };

  const domainTabs: { id: SearchDomain | 'all'; label: string; icon: React.ReactNode }[] = [
    { id: 'all', label: 'الكل', icon: <Layers className="w-4 h-4 ml-1.5" /> },
    { id: 'quran', label: 'القرآن الكريم', icon: <BookOpen className="w-4 h-4 ml-1.5" /> },
    { id: 'tafsir', label: 'التفسير الميسر', icon: <Scroll className="w-4 h-4 ml-1.5" /> },
    { id: 'hadith', label: 'السنة النبوية', icon: <Compass className="w-4 h-4 ml-1.5" /> },
    { id: 'lexicon', label: 'معجم الغريب', icon: <Layers className="w-4 h-4 ml-1.5" /> },
    { id: 'azkar', label: 'الأذكار', icon: <ShieldCheck className="w-4 h-4 ml-1.5" /> },
    { id: 'seerah', label: 'السيرة', icon: <BookOpen className="w-4 h-4 ml-1.5" /> }
  ];

  const navigationLabel = (item: UnifiedSearchResultItem): string => {
    switch (item.domain) {
      case 'quran':
        return 'فتح صفحة الآية في المصحف';
      case 'tafsir':
        return 'فتح صفحة الآية في المصحف — التفسير من داخلها';
      case 'hadith':
        return 'عرض الحديث المختار في المكتبة';
      case 'lexicon':
        return 'عرض المفردة في المعجم';
      case 'azkar':
        return 'عرض الذكر في قسمه';
      case 'seerah':
        return 'فتح فصل السيرة';
    }
  };

  const conservativeList = results.filter((r) => r.matchType === 'conservative');
  const flexibleList = results.filter((r) => r.matchType === 'flexible');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm"
      dir="rtl"
      role="dialog"
      aria-modal="true"
        data-dialog-variant="modal"
      aria-label="البحث الإسلامي الموحد"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="rwr-dialog-panel bg-[var(--theme-hero-bg)] text-[var(--theme-hero-text)] w-full max-w-2xl rounded-2xl shadow-2xl border border-[var(--theme-border)]/40 flex flex-col max-h-[90vh] overflow-hidden">
        {/* رأس النافذة */}
        <div className="p-4 border-b border-[var(--theme-border)]/30 flex items-center justify-between bg-[var(--theme-hero-surface)]">
          <div className="flex items-center space-x-2 space-x-reverse">
            <div className="w-9 h-9 rounded-xl bg-[var(--theme-primary)]/40 flex items-center justify-center border border-[var(--theme-border)]/50">
              <Search className="w-5 h-5 text-[var(--theme-hero-accent)]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[var(--theme-hero-text)]">البحث الإسلامي الموحد</h2>
              <p className="text-xs text-[var(--theme-hero-muted)]">بحث في القرآن والتفسير الميسر وأحاديث مختارة والأذكار والمعجم والسيرة</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-[var(--theme-hero-muted)] hover:text-[var(--theme-hero-text)] hover:bg-[var(--theme-hero-bg)] rounded-xl transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-[var(--theme-hero-accent)]"
            data-dialog-close
            aria-label="إغلاق النافذة"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* حقل الإدخال الرئيسي */}
        <div className="p-4 bg-[var(--theme-hero-bg)] border-b border-[var(--theme-border)]/20">
          <div className="relative flex items-center">
            <Search className="absolute right-3.5 w-5 h-5 text-[var(--theme-hero-accent)] pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="اكتب كلمة أو آية أو حديثاً أو حكماً للبحث..."
              className="w-full pl-11 pr-11 py-3 bg-[var(--theme-hero-surface)] border border-[var(--theme-border)]/40 rounded-xl text-[var(--theme-hero-text)] placeholder-[var(--theme-surface-alt)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--theme-hero-accent)] focus:border-[var(--theme-hero-accent)] transition-all text-sm font-medium"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute left-3 p-1.5 text-[var(--theme-hero-muted)] hover:text-[var(--theme-hero-text)] rounded-lg transition-colors"
                aria-label="مسح النص"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* فلاتر النطاق */}
          <div className="flex items-center gap-1.5 overflow-x-auto py-2.5 mt-2 no-scrollbar">
            {domainTabs.map((tab) => {
              const active = selectedDomain === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSelectedDomain(tab.id)}
                  className={`flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all min-h-[36px] ${
                    active
                      ? 'bg-[var(--theme-primary)] text-[var(--theme-on-primary)] shadow-sm border border-[var(--theme-hero-accent)]/55'
                      : 'bg-[var(--theme-hero-surface)] text-[var(--theme-hero-muted)] hover:bg-[var(--theme-hero-surface)]/80 border border-[var(--theme-border)]/20'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* تبديل المطابقة المرنة */}
          <div className="flex items-center justify-between pt-2 border-t border-[var(--theme-border)]/20 mt-1">
            <label className="flex items-center space-x-2 space-x-reverse cursor-pointer select-none text-xs text-[var(--theme-hero-muted)]">
              <input
                type="checkbox"
                checked={allowFlexible}
                onChange={(e) => setAllowFlexible(e.target.checked)}
                className="w-4 h-4 rounded text-[var(--theme-primary-text)] focus:ring-[var(--theme-hero-accent)] bg-[var(--theme-hero-surface)] border-[var(--theme-border)]/50"
              />
              <span>تفعيل المطابقة المرنة التقريبية (ة ↔ ه، ى ↔ ي)</span>
            </label>
            {(isPending || isLoading) && (
              <span
                data-testid="unified-search-pending"
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--theme-hero-accent)]"
              >
                <span className="w-3.5 h-3.5 border-2 border-[var(--theme-hero-accent)] border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                جاري البحث…
              </span>
            )}
            {executionTime !== null && !isPending && !isLoading && (
              <span className="text-[11px] text-[var(--theme-hero-muted)]/70">
                استغرق البحث {executionTime} م.ث • {results.length} نتيجة
              </span>
            )}
          </div>
        </div>

        {/* بيان نطاق البحث وخصوصيته (الخطوة 19) */}
        <div className="mx-4 mt-3 rounded-xl border border-[var(--theme-border)]/30 bg-[var(--theme-hero-surface)] px-4 py-2.5 text-[11.5px] leading-relaxed text-[var(--theme-hero-muted)]">
          البحث يعمل على جهازك في بيانات التطبيق المحلية ولا تُرسل
          كلماتك إلى خادم. نطاقه: القرآن كاملاً، التفسير الميسر،
          39 حديثاً تأسيسياً مختاراً (لا كتب الحديث كاملة)، 56 مفردة
          معجم، 94 ذكراً، وفصول السيرة الخمسة. سجل البحث يُحفظ على
          جهازك فقط (آخر 15 استعلاماً اخترت نتيجته) ويمكن مسحه من
          أسفل النافذة.
        </div>

        {quranLoadError && (
          <div role="alert" className="mx-4 mt-3 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-center text-sm text-red-200">
            تعذّر تحميل بيانات المصحف حالياً، فنتائج القرآن غير متاحة. اذكر الله وصلِّ على النبي ﷺ، ثم أعد البحث.
          </div>
        )}

        {/* جسم النافذة: النتائج أو سجل البحث */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4" aria-busy={isPending || isLoading}>
          {(isLoading || isPending) && (
            <div className="py-12 flex flex-col items-center justify-center text-[var(--theme-hero-muted)] space-y-3">
              <div className="w-7 h-7 border-2 border-[var(--theme-hero-accent)] border-t-transparent rounded-full animate-spin" />
              <p className="text-xs">جاري الفهرسة والتصفية المجدولة للنصوص...</p>
            </div>
          )}

          {!isLoading && !isPending && query.trim().length >= 2 && results.length === 0 && (
            <div className="py-12 flex flex-col items-center justify-center text-center text-[var(--theme-hero-muted)] space-y-2">
              <AlertCircle className="w-8 h-8 text-[var(--theme-hero-accent)]/80" />
              <p className="font-semibold text-sm text-[var(--theme-hero-text)]">لم يتم العثور على نتائج مطابقة لـ «{query}»</p>
              <p className="text-xs text-[var(--theme-hero-muted)]/80 max-w-sm">
                {!allowFlexible
                  ? 'جرب تفعيل خيار «المطابقة المرنة» للبحث عن الألفاظ المتقاربة، أو تأكد من خلو الكلمة من الخطأ الإملائي.'
                  : 'جرب البحث بجذر الكلمة أو بمرادفها، أو اختر تصنيف «الكل» لتوسيع دائرة البحث.'}
              </p>
            </div>
          )}

          {/* عرض نتائج المطابقة المحافظة (الأساسية) */}
          {!isLoading && !isPending && conservativeList.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[var(--theme-hero-accent)] font-bold pb-1 border-b border-[var(--theme-border)]/20">
                <span>نتائج مطابقة تامة ومحافظة ({conservativeList.length})</span>
                <span className="text-[11px] font-normal text-[var(--theme-hero-muted)]">تحافظ على الرسم والإملاء</span>
              </div>
              {conservativeList.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  aria-label={`فتح نتيجة البحث: ${item.title}`}
                  onClick={() => handleExecuteNavigate(item)}
                  className="w-full text-right p-3 bg-[var(--theme-hero-surface)] hover:bg-[var(--theme-primary)]/20 border border-[var(--theme-border)]/30 hover:border-[var(--theme-hero-accent)]/55 rounded-xl cursor-pointer transition-all flex flex-col space-y-1.5 focus:outline-none focus:ring-2 focus:ring-[var(--theme-hero-accent)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--theme-hero-text)]">{item.title}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--theme-primary)]/50 text-[var(--theme-hero-text)] border border-[var(--theme-border)]/40">
                      {item.badgeText}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--theme-hero-muted)] font-arabic line-clamp-2 leading-relaxed">
                    {item.snippet}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-[var(--theme-hero-accent)]">
                    <span>{item.subtitle}</span>
                    <span className="flex items-center hover:underline">
                      {navigationLabel(item)} <ExternalLink className="w-3 h-3 mr-1" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* عرض نتائج المطابقة المرنة التقريبية (منفصلة وموسومة) */}
          {!isLoading && !isPending && allowFlexible && flexibleList.length > 0 && (
            <div className="space-y-2.5 pt-4">
              <div className="flex items-center justify-between text-xs text-[var(--theme-hero-accent)] font-bold pb-1 border-b border-[var(--theme-border)]/20">
                <span>نتائج مطابقة تقريبية مرنة ({flexibleList.length})</span>
                <span className="text-[11px] font-normal text-[var(--theme-hero-muted)]">تقريب الأحرف المتشابهة</span>
              </div>
              {flexibleList.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  aria-label={`فتح نتيجة البحث: ${item.title}`}
                  onClick={() => handleExecuteNavigate(item)}
                  className="w-full text-right p-3 bg-[var(--theme-hero-surface)]/80 hover:bg-[var(--theme-primary)]/20 border border-[var(--theme-accent)]/30 hover:border-[var(--theme-hero-accent)]/55 rounded-xl cursor-pointer transition-all flex flex-col space-y-1.5 focus:outline-none focus:ring-2 focus:ring-[var(--theme-hero-accent)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--theme-hero-text)]">{item.title}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--theme-hero-accent)]/50 text-[var(--theme-hero-accent)] border border-[var(--theme-accent)]/40">
                      {item.badgeText}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--theme-hero-muted)] font-arabic line-clamp-2 leading-relaxed">
                    {item.snippet}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-[var(--theme-hero-accent)]">
                    <span>{item.subtitle}</span>
                    <span className="flex items-center hover:underline">
                      {navigationLabel(item)} <ExternalLink className="w-3 h-3 mr-1" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* سجل البحث عند فراغ حقل الإدخال */}
          {query.trim().length < 2 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--theme-hero-muted)] pb-1 border-b border-[var(--theme-border)]/20">
                <span className="flex items-center font-bold text-[var(--theme-hero-text)]">
                  <Clock className="w-4 h-4 ml-1.5 text-[var(--theme-hero-accent)]" />
                  عمليات البحث الأخيرة
                </span>
                {history.length > 0 && !confirmClearHistory && (
                  <button
                    onClick={() => setConfirmClearHistory(true)}
                    className="text-xs text-rose-300 hover:text-rose-200 flex items-center transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5 ml-1" />
                    مسح السجل
                  </button>
                )}
                {confirmClearHistory && (
                  <div className="flex items-center space-x-2 space-x-reverse text-xs">
                    <span className="text-rose-300">تأكيد المسح؟</span>
                    <button
                      onClick={handleClearHistory}
                      className="px-2 py-0.5 bg-rose-700 hover:bg-rose-600 text-white rounded font-bold"
                    >
                      نعم
                    </button>
                    <button
                      onClick={() => setConfirmClearHistory(false)}
                      className="px-2 py-0.5 bg-[var(--theme-hero-surface)] hover:bg-[var(--theme-hero-bg)] text-[var(--theme-hero-muted)] rounded"
                    >
                      إلغاء
                    </button>
                  </div>
                )}
              </div>

              {history.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--theme-hero-muted)]/70">
                  لا توجد عمليات بحث سابقة محفوظة. ابدأ بكتابة استعلامك للبحث الفوري.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {history.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between p-2.5 bg-[var(--theme-hero-surface)] hover:bg-[var(--theme-primary)]/20 border border-[var(--theme-border)]/20 rounded-xl transition-colors group"
                    >
                      <button
                        onClick={() => handleSelectHistory(entry.query)}
                        className="flex-1 text-right text-xs text-[var(--theme-hero-text)] hover:text-[var(--theme-hero-accent)] flex items-center"
                      >
                        <Clock className="w-3.5 h-3.5 ml-2 text-[var(--theme-hero-muted)]/60" />
                        {entry.query}
                      </button>
                      <button
                        onClick={() => {
                          removeSearchHistoryEntry(entry.id);
                          setHistory(getSearchHistory());
                        }}
                        className="p-1 text-[var(--theme-hero-muted)]/50 hover:text-rose-300 transition-colors"
                        aria-label="حذف هذا الاستعلام"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* تذييل النافذة */}
        <div className="p-3 bg-[var(--theme-hero-surface)] border-t border-[var(--theme-border)]/20 flex items-center justify-between text-xs text-[var(--theme-hero-muted)]">
          <span className="flex items-center">
            <CheckCircle2 className="w-3.5 h-3.5 ml-1 text-[var(--theme-primary-text)]" />
            بحث محلي على جهازك — مصادره موثقة في صفحة المصادر
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-[var(--theme-hero-bg)] hover:bg-[var(--theme-primary)] text-[var(--theme-hero-text)] rounded-lg transition-colors font-semibold"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
