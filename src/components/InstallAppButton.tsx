import React from 'react';
import { Download, Share, SquarePlus } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

/**
 * دعوة تثبيت التطبيق داخل التطبيق — الخطوة 23.
 *
 * تظهر فقط حين تتوفر دعوة المتصفح الأصلية، أو على iOS حيث لا حدث
 * أصلاً فيُعرض إرشاد يدوي بدل زر ميت. وتختفي في الوضع المستقل
 * وبعد التثبيت وأثناء مهلة التهدئة بعد الرفض.
 */
export const InstallAppButton: React.FC<{ variant?: 'card' | 'inline' }> = ({
  variant = 'inline',
}) => {
  const { showInstall, isIOS, isInstallable, install } = usePWAInstall();

  if (!showInstall) return null;

  const iosGuidance = isIOS && !isInstallable;

  if (variant === 'card') {
    return (
      <div
        data-testid="install-app-card"
        className="w-full rounded-[24px] border p-4 sm:p-5 text-right flex items-center justify-between gap-3.5 shadow-[0_8px_24px_-16px_color-mix(in_srgb,var(--theme-hero-bg)_12%,transparent)]"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--theme-primary-soft)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-primary-text)',
            }}
          >
            <Download className="w-5 h-5" />
          </div>
          <div className="space-y-1 min-w-0">
            <h2
              className="font-surah-title font-bold text-lg sm:text-xl leading-snug"
              style={{ color: 'var(--theme-text-heading)' }}
            >
              تثبيت التطبيق
            </h2>
            <p
              className="text-[11.5px] sm:text-xs leading-relaxed"
              style={{ color: 'var(--theme-text-muted)' }}
            >
              {iosGuidance
                ? 'للتثبيت على آيفون أو آيباد: اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»'
                : 'ثبّت روح وريحان على شاشتك الرئيسية لقراءة القرآن دون إنترنت بعد أول فتح، وتنبيهات الأذان بحسب إعدادات جهازك'}
            </p>
          </div>
        </div>
        {!iosGuidance && (
          <button
            type="button"
            data-testid="install-app-btn"
            onClick={() => void install()}
            className="min-h-[40px] px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer rwr-focus shrink-0 active:scale-95 transition"
            style={{
              backgroundColor: 'var(--theme-primary)',
              borderColor: 'var(--theme-primary)',
              color: 'var(--theme-surface)',
            }}
          >
            تثبيت التطبيق
          </button>
        )}
      </div>
    );
  }

  if (iosGuidance) {
    return (
      <span
        data-testid="install-app-ios-guidance"
        className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold"
        style={{ color: 'var(--theme-text-muted)' }}
      >
        <Share className="w-3.5 h-3.5 shrink-0" />
        <span>
          للتثبيت: مشاركة ثم «إضافة إلى الشاشة الرئيسية»
        </span>
        <SquarePlus className="w-3.5 h-3.5 shrink-0" />
      </span>
    );
  }

  return (
    <button
      type="button"
      data-testid="install-app-btn"
      onClick={() => void install()}
      className="min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer rwr-focus shrink-0 inline-flex items-center gap-1.5 active:scale-95 transition"
      style={{
        backgroundColor: 'var(--theme-primary)',
        borderColor: 'var(--theme-primary)',
        color: 'var(--theme-surface)',
      }}
    >
      <Download className="w-3.5 h-3.5" />
      تثبيت التطبيق
    </button>
  );
};
