import React, { useCallback, useEffect, useRef, useState } from 'react';

// شاشة البداية (الخطوة 23): لحظة إهداء افتتاحية عند كل فتح
// طبيعي للتطبيق، بالصيغة المعتمدة حرفياً وحدها إلى رمضان
// أحمد الشداد وحده، ومدة سبع ثوانٍ من لحظة ظهورها فلا
// يأكلها زمن التحميل على الهاتف، وزر «متابعة إلى المصحف»
// ينتقل فوراً، ولمس الشاشة خارج الزر يثبّتها حتى المتابعة
// لقارئ الشاشة وكبير السن (قرار المالك 2026-12-17). هي
// طبقة فوق التطبيق المهيأ خلفها، فلا تحجب تهيئته ولا
// تدّعي تحميلاً. (إصلاح 2026-12-16: كانت مشروطة بأن يكون
// المسار '/' حرفياً، فتجاوزها رابط المعاينة المشترك ذو
// المسار الطويل وكل استضافة بمسار فرعي، وفتح التطبيق على
// الرئيسية بلا دعاء ولا مصحف.)
export const SPLASH_MAX_DURATION_MS = 7000;
const SPLASH_FADE_MS = 300;

/**
 * تظهر شاشة البداية في كل فتح طبيعي مهما كان مسار
 * الاستضافة (جذراً أو مساراً فرعياً أو رابطاً عميقاً):
 * لا في صفحة الإهداء المستقلة، ولا في بطاقة الاستماع،
 * ولا عند فتح التطبيق من رابط إشعار الأذان
 * (?adhan_prayer=...)، فهذه روابط مباشرة مقصودة.
 */
export function shouldShowSplashOnLaunch(pathname: string, search: string): boolean {
  const normalized = pathname.replace(/\/+$/, '');
  if (normalized.endsWith('/dedication') || normalized.endsWith('/listen')) {
    return false;
  }
  try {
    return !new URLSearchParams(search).has('adhan_prayer');
  } catch {
    return true;
  }
}

// إصلاح 2026-12-17: ظهرت الشاشة مرة واحدة على هاتف المالك،
// فعند إغلاق التطبيق وفتحه لم تظهر. لا علم جلسة ولا تخزين
// يمنعها في الكود؛ السبب أن الهاتف لا يعيد تحميل الصفحة عند
// الإغلاق والفتح، بل يستعيدها مجمدة من الذاكرة (bfcache أو
// استئناف PWA) فتبقى حالة إخفائها كما هي ولا تُركَّب من جديد.
// لذلك تُعاد عند كل استئناف حقيقي: استعادة من bfcache
// (pageshow persisted)، أو عودة للظهور بعد إخفاء تجاوز
// انقطاعاً عابراً (إشعار أو حوار نظام لحظي لا يعيدها).
export const SPLASH_RESUME_MIN_HIDDEN_MS = 2000;

export function shouldReshowSplashOnResume(resume: {
  persisted: boolean;
  hiddenMs: number | null;
}): boolean {
  if (resume.persisted) return true;
  return (
    resume.hiddenMs !== null &&
    resume.hiddenMs >= SPLASH_RESUME_MIN_HIDDEN_MS
  );
}

interface SplashScreenProps {
  onDismiss: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDismiss }) => {
  const [isFading, setIsFading] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const dismissedRef = useRef(false);
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  const dismissNow = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    // إصلاح تجمّد اللمس (2026-12-17): عند الانتقال التلقائي
    // أو المتابعة تُعطَّل الطبقة عن اللمس فوراً قبل إزالتها من
    // الشجرة، فلا تبقى طبقة شفافة تلتقط لمس المصحف ولو تأخر
    // إلغاء التركيب إطاراً على هاتف بطيء.
    setIsFading(true);
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    onDismissRef.current();
  }, []);

  useEffect(() => {
    const reduceMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // سبع ثوانٍ من الظهور إلى الاختفاء الكامل؛
    // ومع تقليل الحركة لا تلاشي، بل اختفاء مباشر عند الحد.
    const dismissTimer = setTimeout(dismissNow, SPLASH_MAX_DURATION_MS);
    timersRef.current = [dismissTimer];
    if (!reduceMotion) {
      timersRef.current.push(
        setTimeout(
          () => setIsFading(true),
          SPLASH_MAX_DURATION_MS - SPLASH_FADE_MS
        )
      );
    }
    return () => {
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
    };
  }, [dismissNow]);

  // لمس الشاشة خارج زر المتابعة يثبّتها: يلغي المؤقت
  // والتلاشي وتبقى حتى يضغط «متابعة إلى المصحف».
  const pinSplash = useCallback((event: React.MouseEvent) => {
    if ((event.target as HTMLElement).closest('button')) return;
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    setIsFading(false);
    setIsPinned(true);
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-launch-splash=""
        data-dialog-variant="fullscreen"
      aria-labelledby="splash-dedication-heading"
      onClick={pinSplash}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-4 sm:p-6 select-none transition-opacity duration-300 ${
        isFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        backgroundColor: 'var(--theme-bg)',
        color: 'var(--theme-text)',
      }}
    >
      {/* بطاقة الإهداء الافتتاحية بألوان السمة المختارة نهاراً وليلاً */}
      <div
        className="relative z-10 w-full max-w-md rounded-3xl border p-6 sm:p-7 text-center shadow-lg"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-accent)',
        }}
      >
        <div
          className="flex justify-center items-center gap-3 mb-4"
          style={{ color: 'var(--theme-accent)' }}
        >
          <span
            className="h-[1px] w-12"
            style={{
              background:
                'linear-gradient(to left, transparent, var(--theme-accent))',
            }}
          />
          {/* شعار التطبيق الدائري الشفاف نفسه المستعمل في الشريط
              العلوي، بحجم واحد ثابت من أول لحظة فلا يظهر
              الشعار مرحلتين ولا يختلف شكله عند الاستقرار */}
          <img
            src="/brand/logo-256.png"
            alt="شعار روح وريحان"
            width={112}
            height={112}
            referrerPolicy="no-referrer"
            className="w-28 h-28 object-contain shrink-0"
          />
          <span
            className="h-[1px] w-12"
            style={{
              background:
                'linear-gradient(to right, transparent, var(--theme-accent))',
            }}
          />
        </div>

        <p
          className="font-quran text-base sm:text-lg mb-4"
          style={{ color: 'var(--theme-text-muted)' }}
        >
          بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
        </p>

        {/* الصيغة المعتمدة حرفياً وحدها، مقسمة بصرياً دون تغيير لفظها */}
        <div
          className="py-4 px-3 rounded-2xl border space-y-2"
          style={{
            backgroundColor: 'var(--theme-reading-bg)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <h1
            id="splash-dedication-heading"
            className="font-surah-title text-sm sm:text-base font-medium"
            style={{ color: 'var(--theme-text-muted)' }}
          >
            إهداء ثواب هذا العمل، بإذن الله تعالى، إلى روح
          </h1>
          <p
            dir="rtl"
            className="w-full text-center font-surah-title font-bold text-[clamp(1.35rem,7vw,2.4rem)] tracking-normal whitespace-nowrap leading-snug py-1"
            style={{ color: 'var(--theme-accent-strong)' }}
          >
            رَمَضَان أَحْمَد الشَّدَّاد
          </p>
          <p
            className="font-surah-title text-sm sm:text-base font-medium leading-loose"
            style={{ color: 'var(--theme-text)' }}
          >
            اللهم ارحمه واغفر له، واجعل قبره روضة من رياض الجنة، واجمعنا به في مستقر رحمتك، وجميع موتى المسلمين
          </p>
        </div>

        <button
          type="button"
          autoFocus
          data-dialog-close
          onClick={dismissNow}
          className="rwr-focus mt-5 min-h-[52px] w-full px-6 py-3 rounded-xl border font-bold text-base cursor-pointer transition active:scale-95"
          style={{
            backgroundColor: 'var(--theme-primary)',
            borderColor: 'var(--theme-accent)',
            color: 'var(--theme-on-primary)',
          }}
        >
          متابعة إلى المصحف
        </button>
        <p aria-live="polite" className="mt-3 text-xs" style={{ color: 'var(--theme-text-muted)' }}>
          {isPinned
            ? 'الشاشة مثبّتة، اضغط «متابعة إلى المصحف» عند الانتهاء'
            : 'المس الشاشة خارج الزر لتثبيتها وقراءتها على مهل'}
        </p>
      </div>

      <div
        className="mt-6 text-center text-xs"
        style={{ color: 'var(--theme-text-muted)' }}
      >
        روح وريحان: القرآن الكريم بدون إنترنت
      </div>
    </div>
  );
};
