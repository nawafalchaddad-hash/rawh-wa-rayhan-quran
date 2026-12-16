import React, { useState, useEffect, useRef } from 'react';
import {
  Home, BookOpen, Clock, ShieldCheck, CircleDot, Grid, Heart, Compass,
  Headphones, CheckCircle, X, User, ScrollText, Library, Download,
  Search, Bell, Share2, Star, BookMarked, GraduationCap, MoonStar,
} from 'lucide-react';
import { IslamicArch, IslamicOrnament } from './IslamicIcons';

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
  isNightMode: boolean;
  isVisible?: boolean;
  actions: BottomNavActions;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentView, isNightMode, isVisible = true, actions,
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

  const mainTabs = [
    { id: 'dashboard', label: 'الرئيسية', icon: <Home className="w-5 h-5" />, onClick: actions.onHome },
    { id: 'mushaf', label: 'القرآن', icon: <BookOpen className="w-5 h-5" />, onClick: actions.onMushaf },
    { id: 'prayer', label: 'الصلاة', icon: <Clock className="w-5 h-5" />, onClick: actions.onPrayer },
    { id: 'azkar', label: 'الأذكار', icon: <ShieldCheck className="w-5 h-5" />, onClick: actions.onAzkar },
    { id: 'tasbih', label: 'التسبيح', icon: <CircleDot className="w-5 h-5" />, onClick: actions.onTasbih },
  ];

  const moreFeatures = [
    { id: 'userspace', label: 'مساحتي', desc: 'علاماتك وسجلّك ومفضّلتك', icon: <User className="w-5 h-5" />, tone: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30', onClick: actions.onUserSpace },
    { id: 'hadith', label: 'موسوعة الحديث', desc: 'الكتب الثمانية بالتخريج والدرجات', icon: <ScrollText className="w-5 h-5" />, tone: 'text-amber-400 bg-amber-500/15 border-amber-500/40', onClick: actions.onHadith },
    { id: 'seerah', label: 'السيرة النبوية', desc: 'فصول موثقة بالمصادر والتنبيهات', icon: <Library className="w-5 h-5" />, tone: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/40', onClick: actions.onSeerah },
    { id: 'duas', label: 'الأدعية', desc: 'أدعية مأثورة بمصادرها', icon: <Heart className="w-5 h-5" />, tone: 'text-rose-400 bg-rose-500/10 border-rose-500/30', onClick: actions.onDuas },
    { id: 'names', label: 'أسماء الله الحسنى', desc: 'الأسماء بمعانيها وتنبيه الثبوت', icon: <Star className="w-5 h-5" />, tone: 'text-amber-400 bg-amber-500/10 border-amber-500/30', onClick: actions.onNames },
    { id: 'adhan', label: 'الأذان', desc: 'خمس صلوات، والشامي هو الافتراضي', icon: <MoonStar className="w-5 h-5" />, tone: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30', onClick: actions.onAdhan },
    { id: 'khatmah', label: 'الختمة', desc: 'وردك اليومي وتقدّم ختمتك', icon: <CheckCircle className="w-5 h-5" />, tone: 'text-amber-400 bg-amber-500/10 border-amber-500/30', onClick: actions.onKhatmah },
    { id: 'memorization', label: 'الحفظ والمراجعة', desc: 'خطة حفظ وتسميع وتقدّم', icon: <GraduationCap className="w-5 h-5" />, tone: 'text-purple-400 bg-purple-500/10 border-purple-500/30', onClick: actions.onMemorization },
    { id: 'reciters', label: 'القرّاء', desc: 'تلاوات من مصدرها مع النسبة', icon: <Headphones className="w-5 h-5" />, tone: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30', onClick: actions.onReciters },
    { id: 'qibla', label: 'القبلة', desc: 'اتجاه القبلة من مدينتك', icon: <Compass className="w-5 h-5" />, tone: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30', onClick: actions.onQibla },
    { id: 'search', label: 'البحث الموحد', desc: 'في القرآن والتفسير والحديث والأذكار', icon: <Search className="w-5 h-5" />, tone: 'text-teal-400 bg-teal-500/10 border-teal-500/30', onClick: actions.onSearch },
    { id: 'downloads', label: 'التنزيلات', desc: 'حزم تعمل دون إنترنت ببصماتها', icon: <Download className="w-5 h-5" />, tone: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30', onClick: actions.onDownloads },
    { id: 'sources', label: 'المصادر الموثقة', desc: 'مصدر كل محتوى وترخيصه وحالته', icon: <BookMarked className="w-5 h-5" />, tone: 'text-amber-400 bg-amber-500/15 border-amber-500/45', onClick: actions.onSources },
    { id: 'notifications', label: 'تذكيرات الأذكار', desc: 'تنبيهات الأذكار وإعداداتها', icon: <Bell className="w-5 h-5" />, tone: 'text-rose-400 bg-rose-500/10 border-rose-500/30', onClick: actions.onNotifications },
    { id: 'share', label: 'استوديو المشاركة', desc: 'بطاقات آية وحديث وذكر موثقة', icon: <Share2 className="w-5 h-5" />, tone: 'text-purple-400 bg-purple-500/10 border-purple-500/30', onClick: actions.onShareStudio },
    { id: 'dedication', label: 'الإهداء والصدقة الجارية', desc: 'إهداء ثواب هذا العمل', icon: <IslamicArch className="w-5 h-5" />, tone: 'text-amber-400 bg-amber-500/15 border-amber-500/45', onClick: actions.onDedication },
  ];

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
            const isActive = currentView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`bottomnav-${tab.id}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => { tab.onClick(); setIsMoreOpen(false); }}
                className={`flex-1 flex flex-col items-center py-2 px-1 transition-all duration-200 relative cursor-pointer ${isActive ? 'font-extrabold scale-105' : ''}`}
                style={{ color: isActive ? 'var(--primary-color)' : 'var(--text-secondary)' }}
              >
                {isActive && (
                  <span className="absolute -top-1 w-5 h-1 rounded-full" style={{ backgroundColor: 'var(--primary-color)' }} />
                )}
                <div className="p-1 rounded-xl transition-colors" style={isActive ? { backgroundColor: 'var(--primary-soft)' } : undefined}>
                  {tab.icon}
                </div>
                <span className="text-[11.5px] mt-0.5 tracking-tight">{tab.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            data-testid="bottomnav-more"
            aria-expanded={isMoreOpen}
            onClick={() => setIsMoreOpen(!isMoreOpen)}
            className={`flex-1 flex flex-col items-center py-2 px-1 transition-all duration-200 relative cursor-pointer ${isMoreOpen || !mainTabs.some((t) => t.id === currentView) ? 'font-extrabold' : ''}`}
            style={{ color: isMoreOpen || !mainTabs.some((t) => t.id === currentView) ? 'var(--primary-color)' : 'var(--text-secondary)' }}
          >
            <div className="p-1 rounded-xl transition-colors" style={isMoreOpen ? { backgroundColor: 'var(--primary-soft)' } : undefined}>
              <Grid className="w-5 h-5" />
            </div>
            <span className="text-[11.5px] mt-0.5 tracking-tight">المزيد</span>
          </button>
        </div>
      </nav>

      {isMoreOpen && (
        <div
          data-safe-area-managed="true"
          role="dialog"
          aria-modal="true"
          aria-label="خدمات روح وريحان"
          className="fixed inset-0 flex flex-col justify-end bg-black/60 backdrop-blur-sm animate-fade-in pt-[env(safe-area-inset-top,0px)]"
          dir="rtl"
        >
          <div className="flex-1" onClick={() => setIsMoreOpen(false)} />
          <div
            className="border-t rounded-t-3xl max-h-[85dvh] overflow-y-auto p-5 pb-[calc(20px+env(safe-area-inset-bottom,0px))] shadow-2xl transition-colors animate-slide-up"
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
                const isActive = currentView === feat.id;
                const isLast = idx === moreFeatures.length - 1;
                return (
                  <button
                    key={feat.id}
                    type="button"
                    data-testid={`more-${feat.id}`}
                    onClick={() => handleSelectMore(feat.onClick)}
                    className={`flex items-start gap-3 p-3.5 rounded-2xl border text-right transition-all group cursor-pointer ${isLast ? 'sm:col-span-2' : ''}`}
                    style={isActive
                      ? { backgroundColor: 'var(--primary-soft)', borderColor: 'var(--primary-color)', color: 'var(--text-primary)' }
                      : { backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                  >
                    <div className={`p-2.5 rounded-xl border shrink-0 ${feat.tone} group-hover:scale-105 transition-transform`}>
                      {feat.icon}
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
