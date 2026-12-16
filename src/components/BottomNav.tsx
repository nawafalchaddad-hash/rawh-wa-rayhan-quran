import React, { useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { IslamicOrnament } from './IslamicIcons';
import { DESTINATIONS, MAIN_TAB_IDS, MORE_DESTINATION_IDS, DestinationId } from './destinationRegistry';

/**
 * شريط التنقل السفلي وورقة «المزيد» — أسلوب تنقل روح وريحان
 * (BottomNav): خمسة تبويبات رئيسية + المزيد، شريط ثابت مموّه،
 * مؤشر نشط علوي، وورقة منسدلة من الأسفل بشبكة بطاقات ملونة
 * مرقّمة. الأقسام الخاصة بروح وريحان
 * (المصادر الموثقة، الإهداء، التنزيلات، استوديو المشاركة،
 * البحث الموحد، مساحتي، الإشعارات، الحفظ) مستحدثة هنا بنفس
 * الأسلوب البصري، لا محذوفة ولا مخفية.
 */
export interface BottomNavActions {
  onHome: () => void;
  onMushaf: () => void;
  onPrayer: () => void;
  onAzkar: () => void;
  onTasbih: () => void;
  onHadith: () => void;
  onSeerah: () => void;
  onDuas: () => void;
  onNames: () => void;
  onQibla: () => void;
  onAdhan: () => void;
  onKhatmah: () => void;
  onMemorization: () => void;
  onReciters: () => void;
  onSources: () => void;
  onDedication: () => void;
  onDownloads: () => void;
  onSearch: () => void;
  onUserSpace: () => void;
  onNotifications: () => void;
  onShareStudio: () => void;
}

interface BottomNavProps {
  currentView: string;
  /** وجهة نافذة مفتوحة حالياً (مواقيت، ختمة...) لتضاء بطاقتها وتبويبها */
  activeDestination?: DestinationId | null;
  isNightMode: boolean;
  isVisible?: boolean;
  actions: BottomNavActions;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentView, activeDestination = null, isNightMode, isVisible = true, actions,
}) => {
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);

  // الشريط المخفي خامل تماماً: لا نقر ولا تركيز ولا قارئ شاشة.
  // وعند فتح «المزيد» يعزله مدير التكديس أيضاً لأنه تحت الورقة.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    if (isVisible) {
      nav.removeAttribute('data-preserve-inert');
      nav.removeAttribute('inert');
      nav.removeAttribute('aria-hidden');
    } else {
      nav.setAttribute('data-preserve-inert', '');
      nav.setAttribute('inert', '');
      nav.setAttribute('aria-hidden', 'true');
    }
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible && isMoreOpen) setIsMoreOpen(false);
  }, [isVisible, isMoreOpen]);

  const actionById: Partial<Record<DestinationId, () => void>> = {
    dashboard: actions.onHome, mushaf: actions.onMushaf, prayer: actions.onPrayer,
    azkar: actions.onAzkar, tasbih: actions.onTasbih, userspace: actions.onUserSpace,
    hadith: actions.onHadith, seerah: actions.onSeerah, duas: actions.onDuas,
    names: actions.onNames, adhan: actions.onAdhan, khatmah: actions.onKhatmah,
    memorization: actions.onMemorization, reciters: actions.onReciters,
    qibla: actions.onQibla, search: actions.onSearch, downloads: actions.onDownloads,
    sources: actions.onSources, notifications: actions.onNotifications,
    share: actions.onShareStudio, dedication: actions.onDedication,
  };
  const mainTabs = MAIN_TAB_IDS.map((id) => ({ ...DESTINATIONS[id], onClick: actionById[id]! }));
  const moreFeatures = MORE_DESTINATION_IDS.map((id) => ({ ...DESTINATIONS[id], onClick: actionById[id]! }));

  const handleSelectMore = (fn: () => void) => {
    fn();
    setIsMoreOpen(false);
  };

  return (
    <>
      <nav
        ref={navRef}
        aria-label="التنقل الرئيسي"
        aria-hidden={!isVisible || undefined}
        className={`fixed bottom-0 left-0 right-0 z-40 backdrop-blur-2xl border-t pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)] transition-all duration-300 ease-in-out shadow-md ${
          isVisible ? 'translate-y-0 opacity-100 pointer-events-auto' : 'translate-y-full opacity-0 pointer-events-none'
        }`}
        style={{ backgroundColor: 'var(--nav-bg)', borderColor: 'var(--border-color)' }}
      >
        <div className="max-w-md mx-auto px-3 py-1 flex items-center justify-between">
          {mainTabs.map((tab) => {
            const isActive = activeDestination ? activeDestination === tab.id : currentView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`bottomnav-${tab.id}`}
                aria-current={isActive ? 'page' : undefined}
                aria-label={tab.ariaLabel}
                onClick={() => { tab.onClick(); setIsMoreOpen(false); }}
                className={`flex-1 flex flex-col items-center py-2 px-1 transition-all duration-200 relative cursor-pointer ${isActive ? 'font-extrabold scale-105' : ''}`}
                style={{ color: isActive ? 'var(--primary-color)' : 'var(--text-secondary)' }}
              >
                {isActive && (
                  <span className="absolute -top-1 w-5 h-1 rounded-full" style={{ backgroundColor: 'var(--primary-color)' }} />
                )}
                <div className="p-1 rounded-xl transition-colors" style={isActive ? { backgroundColor: 'var(--primary-soft)' } : undefined}>
                  <tab.Icon className="w-5 h-5" />
                </div>
                <span className="text-[11.5px] mt-0.5 tracking-tight">{tab.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            data-testid="bottomnav-more"
            aria-expanded={isMoreOpen}
            aria-label={DESTINATIONS.more.ariaLabel}
            onClick={() => setIsMoreOpen(!isMoreOpen)}
            className={`flex-1 flex flex-col items-center py-2 px-1 transition-all duration-200 relative cursor-pointer ${isMoreOpen || (activeDestination ? MORE_DESTINATION_IDS.includes(activeDestination) : !mainTabs.some((t) => t.id === currentView)) ? 'font-extrabold' : ''}`}
            style={{ color: isMoreOpen || (activeDestination ? MORE_DESTINATION_IDS.includes(activeDestination) : !mainTabs.some((t) => t.id === currentView)) ? 'var(--primary-color)' : 'var(--text-secondary)' }}
          >
            <div className="p-1 rounded-xl transition-colors" style={isMoreOpen ? { backgroundColor: 'var(--primary-soft)' } : undefined}>
              <DESTINATIONS.more.Icon className="w-5 h-5" />
            </div>
            <span className="text-[11.5px] mt-0.5 tracking-tight">{DESTINATIONS.more.label}</span>
          </button>
        </div>
      </nav>

      {isMoreOpen && (
        <div
          data-safe-area-managed="true"
          role="dialog"
          aria-modal="true"
        data-dialog-variant="sheet"
          aria-label="خدمات روح وريحان"
          className="fixed inset-0 flex flex-col justify-end bg-black/60 backdrop-blur-sm animate-fade-in pt-[env(safe-area-inset-top,0px)]"
          dir="rtl"
        >
          <div className="flex-1" onClick={() => setIsMoreOpen(false)} />
          <div
            className="border-t rounded-t-3xl max-h-[85dvh] overflow-y-auto p-5 pb-[calc(20px+env(safe-area-inset-bottom,0px))] shadow-2xl transition-colors rwr-dialog-panel"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          >
            <div className="flex items-center justify-between pb-4 border-b mb-4" style={{ borderColor: 'var(--border-color)' }}>
              <div className="flex items-center gap-2">
                <IslamicOrnament className="w-5 h-5 text-[var(--primary-color)]" />
                <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>خدمات روح وريحان</h3>
              </div>
              <button
                type="button"
                data-dialog-close
                aria-label="إغلاق المزيد"
                onClick={() => setIsMoreOpen(false)}
                className="p-1.5 rounded-full bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-3xl mx-auto">
              {moreFeatures.map((feat, idx) => {
                const isActive = activeDestination ? activeDestination === feat.id : currentView === feat.id;
                const isLast = idx === moreFeatures.length - 1;
                return (
                  <button
                    key={feat.id}
                    type="button"
                    data-testid={`more-${feat.id}`}
                    aria-label={feat.ariaLabel}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleSelectMore(feat.onClick)}
                    className={`flex items-start gap-3 p-3.5 rounded-2xl border text-right transition-all group cursor-pointer ${isLast ? 'sm:col-span-2' : ''}`}
                    style={isActive
                      ? { backgroundColor: 'var(--primary-soft)', borderColor: 'var(--primary-color)', color: 'var(--text-primary)' }
                      : { backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                  >
                    <div className={`p-2.5 rounded-xl border shrink-0 ${feat.tone} group-hover:scale-105 transition-transform`}>
                      <feat.Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className={`font-bold text-sm ${isNightMode ? 'text-neutral-100 group-hover:text-amber-200' : 'text-stone-900 group-hover:text-amber-800'}`}>
                          {feat.label}
                        </h4>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${isNightMode ? 'bg-white/5 text-amber-300/70' : 'bg-stone-200/70 text-stone-700'}`}>
                          {idx + 1}
                        </span>
                      </div>
                      <p className={`text-xs mt-0.5 line-clamp-1 ${isNightMode ? 'text-neutral-400' : 'text-stone-500'}`}>
                        {feat.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
