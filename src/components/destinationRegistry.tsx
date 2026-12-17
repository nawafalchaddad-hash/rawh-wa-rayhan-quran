import React from 'react';
import {
  Home, BookOpen, Clock, ShieldCheck, Grid, HandHeart, Compass,
  Headphones, CheckCircle, User, ScrollText, Library, Download,
  Search, Bell, Share2, Star, BookMarked, GraduationCap, Volume2, Heart,
} from 'lucide-react';

/**
 * سجل وجهات روح وريحان الموحد — مرجع التنفيذ والاختبار الوحيد
 * لاسم كل وجهة وأيقونتها ووجهتها ونوعها وتسميتها لقارئ الشاشة.
 * يستهلكه الشريط السفلي وورقة «المزيد» وبطاقات الرئيسية، فلا
 * تتغير أيقونة الوجهة الواحدة أو اسمها بين موضع وآخر.
 */
export type DestinationId =
  | 'dashboard' | 'mushaf' | 'prayer' | 'azkar' | 'tasbih' | 'more'
  | 'userspace' | 'hadith' | 'seerah' | 'duas' | 'names' | 'adhan'
  | 'khatmah' | 'memorization' | 'reciters' | 'qibla' | 'search'
  | 'downloads' | 'sources' | 'notifications' | 'share' | 'dedication';

export type DestinationKind = 'view' | 'dialog' | 'sheet';

export interface Destination {
  id: DestinationId;
  label: string;
  desc?: string;
  ariaLabel: string;
  kind: DestinationKind;
  /** قيمة currentView التي تضيء هذه الوجهة، إن كانت عرضاً */
  viewId?: string;
  tone?: string;
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
}

/** سماكة خط موحدة لكل أيقونات الوجهات في كل المواضع */
export const ICON_STROKE_WIDTH = 2;

/** أحجام أيقونة الوجهة بحسب موضعها، لا أحجام مرتجلة في المكونات */
export const ICON_SIZE_CLASSES = {
  nav: 'w-5 h-5',
  more: 'w-5 h-5',
  home: 'w-5 h-5',
  homeHero: 'w-6 h-6',
  inline: 'w-4 h-4',
  inlineSm: 'w-3.5 h-3.5',
} as const;

export type IconSurface = keyof typeof ICON_SIZE_CLASSES;

/**
 * أيقونة وجهة من السجل وحده: الحجم من الموضع والسماكة موحدة،
 * وزخرفية لقارئ الشاشة لأن اسم الوجهة النصي بجانبها دائماً.
 */
export const DestinationIcon: React.FC<{
  id: DestinationId;
  surface?: IconSurface;
  className?: string;
}> = ({ id, surface = 'home', className = '' }) => {
  const Icon = DESTINATIONS[id].Icon;
  return (
    <span aria-hidden="true" className="inline-flex shrink-0">
      <Icon className={`${ICON_SIZE_CLASSES[surface]} ${className}`.trim()} strokeWidth={ICON_STROKE_WIDTH} />
    </span>
  );
};


const TasbihBeadsIcon: React.FC<{ className?: string; strokeWidth?: number }> = ({ className = 'w-5 h-5', strokeWidth = 2 }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
    strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="4.2" r="1.4" fill="currentColor" />
    <circle cx="16.5" cy="5.8" r="1.4" fill="currentColor" />
    <circle cx="19" cy="10" r="1.4" fill="currentColor" />
    <circle cx="17.8" cy="14.6" r="1.4" fill="currentColor" />
    <circle cx="14.5" cy="17.5" r="1.4" fill="currentColor" />
    <circle cx="9.5" cy="17.5" r="1.4" fill="currentColor" />
    <circle cx="6.2" cy="14.6" r="1.4" fill="currentColor" />
    <circle cx="5" cy="10" r="1.4" fill="currentColor" />
    <circle cx="7.5" cy="5.8" r="1.4" fill="currentColor" />
    <path d="M12 18.2v3.3" />
    <path d="M10.4 20.8l1.6 1 1.6-1" />
  </svg>
);

export const DESTINATIONS: Record<DestinationId, Destination> = {
  dashboard: { id: 'dashboard', label: 'الرئيسية', ariaLabel: 'الرئيسية', kind: 'view', viewId: 'dashboard', Icon: Home },
  mushaf: { id: 'mushaf', label: 'القرآن', ariaLabel: 'القرآن، فتح المصحف', kind: 'view', viewId: 'mushaf', Icon: BookOpen },
  prayer: { id: 'prayer', label: 'الصلاة', ariaLabel: 'الصلاة، مواقيت الصلاة', kind: 'dialog', Icon: Clock },
  azkar: { id: 'azkar', label: 'الأذكار', ariaLabel: 'الأذكار', kind: 'view', viewId: 'azkar', Icon: ShieldCheck },
  tasbih: { id: 'tasbih', label: 'التسبيح', ariaLabel: 'التسبيح', kind: 'view', viewId: 'tasbih', Icon: TasbihBeadsIcon },
  more: { id: 'more', label: 'المزيد', ariaLabel: 'المزيد، خدمات روح وريحان', kind: 'sheet', Icon: Grid },
  userspace: { id: 'userspace', label: 'مساحتي', desc: 'علاماتك وسجلّك ومفضّلتك', ariaLabel: 'مساحتي', kind: 'dialog', tone: 'text-[var(--theme-primary-text)] bg-[var(--theme-primary-soft)] border-[var(--theme-border)]', Icon: User },
  hadith: { id: 'hadith', label: 'موسوعة الحديث', desc: 'الكتب الثمانية بالتخريج والدرجات', ariaLabel: 'موسوعة الحديث', kind: 'view', viewId: 'hadith', tone: 'text-[var(--theme-primary-text)] bg-[var(--theme-primary-soft)] border-[var(--theme-border)]', Icon: ScrollText },
  seerah: { id: 'seerah', label: 'السيرة النبوية', desc: 'فصول موثقة بالمصادر والتنبيهات', ariaLabel: 'السيرة النبوية', kind: 'view', viewId: 'seerah', tone: 'text-[var(--theme-primary-text)] bg-[var(--theme-primary-soft)] border-[var(--theme-border)]', Icon: Library },
  duas: { id: 'duas', label: 'الأدعية', desc: 'أدعية مأثورة بمصادرها', ariaLabel: 'الأدعية المأثورة', kind: 'view', viewId: 'duas', tone: 'text-[var(--theme-primary-text)] bg-[var(--theme-primary-soft)] border-[var(--theme-border)]', Icon: HandHeart },
  names: { id: 'names', label: 'أسماء الله الحسنى', desc: 'الأسماء بمعانيها وتنبيه الثبوت', ariaLabel: 'أسماء الله الحسنى', kind: 'view', viewId: 'names', tone: 'text-[var(--theme-primary-text)] bg-[var(--theme-primary-soft)] border-[var(--theme-border)]', Icon: Star },
  adhan: { id: 'adhan', label: 'الأذان', desc: 'خمس صلوات، والشامي هو الافتراضي', ariaLabel: 'الأذان', kind: 'view', viewId: 'adhan', tone: 'text-[var(--theme-primary-text)] bg-[var(--theme-primary-soft)] border-[var(--theme-border)]', Icon: Volume2 },
  khatmah: { id: 'khatmah', label: 'الختمة', desc: 'وردك اليومي وتقدّم ختمتك', ariaLabel: 'الختمة', kind: 'dialog', tone: 'text-[var(--theme-primary-text)] bg-[var(--theme-primary-soft)] border-[var(--theme-border)]', Icon: CheckCircle },
  memorization: { id: 'memorization', label: 'الحفظ والمراجعة', desc: 'خطة حفظ وتسميع وتقدّم', ariaLabel: 'الحفظ والمراجعة', kind: 'dialog', tone: 'text-[var(--theme-primary-text)] bg-[var(--theme-primary-soft)] border-[var(--theme-border)]', Icon: GraduationCap },
  reciters: { id: 'reciters', label: 'القرّاء', desc: 'تلاوات من مصدرها مع النسبة', ariaLabel: 'القرّاء', kind: 'dialog', tone: 'text-[var(--theme-primary-text)] bg-[var(--theme-primary-soft)] border-[var(--theme-border)]', Icon: Headphones },
  qibla: { id: 'qibla', label: 'القبلة', desc: 'اتجاه القبلة من مدينتك', ariaLabel: 'القبلة', kind: 'view', viewId: 'qibla', tone: 'text-[var(--theme-primary-text)] bg-[var(--theme-primary-soft)] border-[var(--theme-border)]', Icon: Compass },
  search: { id: 'search', label: 'البحث الموحد', desc: 'في القرآن والتفسير والحديث والأذكار', ariaLabel: 'البحث الموحد', kind: 'dialog', tone: 'text-[var(--theme-primary-text)] bg-[var(--theme-primary-soft)] border-[var(--theme-border)]', Icon: Search },
  downloads: { id: 'downloads', label: 'التنزيلات', desc: 'حزم تعمل دون إنترنت ببصماتها', ariaLabel: 'التنزيلات', kind: 'dialog', tone: 'text-[var(--theme-primary-text)] bg-[var(--theme-primary-soft)] border-[var(--theme-border)]', Icon: Download },
  sources: { id: 'sources', label: 'المصادر الموثقة', desc: 'مصدر كل محتوى وترخيصه وحالته', ariaLabel: 'المصادر الموثقة', kind: 'view', viewId: 'sources', tone: 'text-[var(--theme-primary-text)] bg-[var(--theme-primary-soft)] border-[var(--theme-border)]', Icon: BookMarked },
  notifications: { id: 'notifications', label: 'تذكيرات الأذكار', desc: 'تنبيهات الأذكار وإعداداتها', ariaLabel: 'تذكيرات الأذكار', kind: 'dialog', tone: 'text-[var(--theme-primary-text)] bg-[var(--theme-primary-soft)] border-[var(--theme-border)]', Icon: Bell },
  share: { id: 'share', label: 'استوديو المشاركة', desc: 'بطاقات آية وحديث وذكر موثقة', ariaLabel: 'استوديو المشاركة', kind: 'dialog', tone: 'text-[var(--theme-primary-text)] bg-[var(--theme-primary-soft)] border-[var(--theme-border)]', Icon: Share2 },
  dedication: { id: 'dedication', label: 'الإهداء والصدقة الجارية', desc: 'إهداء ثواب هذا العمل', ariaLabel: 'الإهداء والصدقة الجارية', kind: 'view', viewId: 'dedication', tone: 'text-[var(--theme-primary-text)] bg-[var(--theme-primary-soft)] border-[var(--theme-border)]', Icon: Heart },
};

export const MAIN_TAB_IDS: DestinationId[] = ['dashboard', 'mushaf', 'prayer', 'azkar', 'tasbih'];
export const MORE_DESTINATION_IDS: DestinationId[] = [
  'userspace', 'hadith', 'seerah', 'duas', 'names', 'adhan', 'khatmah',
  'memorization', 'reciters', 'qibla', 'search', 'downloads', 'sources',
  'notifications', 'share', 'dedication',
];
