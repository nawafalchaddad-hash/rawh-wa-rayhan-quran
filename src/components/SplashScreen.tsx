import React, { useCallback, useEffect, useRef, useState } from 'react';

// شاشة البداية (الخطوة 23): لحظة إهداء افتتاحية عند كل فتح
// طبيعي للتطبيق، بالصيغة المعتمدة حرفياً وحدها إلى رمضان
// أحمد الشداد وحده، ومدة ثلاث ثوانٍ من لحظة ظهورها فلا
// يأكلها زمن التحميل على الهاتف، وتختفي بالنقر فوراً. هي
// طبقة فوق التطبيق المهيأ خلفها، فلا تحجب تهيئته ولا
// تدّعي تحميلاً. (إصلاح 2026-12-16: كانت مشروطة بأن يكون
// المسار '/' حرفياً، فتجاوزها رابط المعاينة المشترك ذو
// المسار الطويل وكل استضافة بمسار فرعي، وفتح التطبيق على
// الرئيسية بلا دعاء ولا مصحف.)
export const SPLASH_MAX_DURATION_MS = 3000;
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

interface SplashScreenProps {
  onDismiss: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDismiss }) => {
  const [isFading, setIsFading] = useState(false);
  const dismissedRef = useRef(false);
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  const dismissNow = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    onDismissRef.current();
  }, []);

  useEffect(() => {
    const reduceMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // ثلاث ثوانٍ من الظهور إلى الاختفاء الكامل؛
    // ومع تقليل الحركة لا تلاشي، بل اختفاء مباشر عند الحد.
    let fadeTimer: ReturnType<typeof setTimeout> | null = null;
    const dismissTimer = setTimeout(dismissNow, SPLASH_MAX_DURATION_MS);
    if (!reduceMotion) {
      fadeTimer = setTimeout(
        () => setIsFading(true),
        SPLASH_MAX_DURATION_MS - SPLASH_FADE_MS
      );
    }
    return () => {
      clearTimeout(dismissTimer);
      if (fadeTimer) clearTimeout(fadeTimer);
    };
  }, [dismissNow]);

  return (
    <div
      role="dialog"
      aria-modal="true"
        data-dialog-variant="fullscreen"
      aria-labelledby="splash-dedication-heading"
      onClick={dismissNow}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-4 sm:p-6 cursor-pointer select-none transition-opacity duration-300 ${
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
          className="rwr-focus mt-5 min-h-[44px] px-6 py-2.5 rounded-xl border font-bold text-sm cursor-pointer transition active:scale-95"
          style={{
            backgroundColor: 'var(--theme-primary)',
            borderColor: 'var(--theme-accent)',
            color: 'var(--theme-on-primary)',
          }}
        >
          متابعة
        </button>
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
