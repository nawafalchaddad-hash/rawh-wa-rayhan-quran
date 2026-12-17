import React, { useEffect, useRef, useState } from 'react';
import { Maximize, Search, ZoomIn, ZoomOut } from 'lucide-react';
import { VIEWPORT_CONTROL_PALETTES, type ColorThemeId } from '../utils/themeSystem';

/**
 * أدوات منفذ المصحف (الاقتراح الهندسي 2026-12-17): زر عدسة
 * واحد صغير عائم يظهر مع الأشرطة ويختفي معها، يفتح كبسولة
 * مؤقتة (تصغير/نسبة/تكبير/ملء شاشة) تختفي وحدها بعد 3
 * ثوانٍ، فلا أزرار دائمة تزحم الشريط العلوي ولا أثر في أي
 * شاشة غير المصحف. زر «صفحة فقط» في الكبسولة يدخل ملء
 * شاشة المصحف وحده فتختفي هذه الطبقة كلها وتبقى صفحة
 * القرآن وحدها، والخروج بضغطة هامش أو رجوع أو Escape.
 * أثناء التكبير زر نسبة يعيد الحجم. قائمة الآية خارج هذه
 * الطبقة وخارج تحويل التكبير فلا تتأثر به.
 */
export const MushafViewportControls: React.FC<{
  isDark: boolean;
  colorTheme: ColorThemeId;
  isControlsVisible: boolean;
  mushafZoomScale: number;
  stepMushafZoom: (direction: 1 | -1) => void;
  resetMushafZoom: () => void;
  isPureReading: boolean;
  onEnterPureReading: () => void;
}> = ({
  isDark,
  colorTheme,
  isControlsVisible,
  mushafZoomScale,
  stepMushafZoom,
  resetMushafZoom,
  isPureReading,
  onEnterPureReading,
}) => {
  const [isCapsuleOpen, setIsCapsuleOpen] = useState(false);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const armHideTimer = () => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => setIsCapsuleOpen(false), 3000);
  };
  useEffect(
    () => () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    },
    []
  );
  // كل تفاعل مع الكبسولة يجدد مهلة اختفائها
  useEffect(() => {
    if (isCapsuleOpen) armHideTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCapsuleOpen, mushafZoomScale, isPureReading]);

  const palette = VIEWPORT_CONTROL_PALETTES[colorTheme][isDark ? 'dark' : 'light'];
  const btnClass =
    'min-w-[48px] min-h-[48px] flex items-center justify-center gap-1.5 rounded-full border-2 shadow-lg cursor-pointer disabled:opacity-40 disabled:cursor-default';
  const btnStyle: React.CSSProperties = {
    backgroundColor: palette.buttonBg,
    borderColor: palette.buttonBorder,
    color: palette.buttonText,
  };
  const percent = Math.round(mushafZoomScale * 100);
  const showLens = isControlsVisible || mushafZoomScale > 1;

  // في «صفحة فقط» لا عدسة ولا كبسولة ولا زر خروج: الصفحة وحدها
  if (isPureReading) return null;

  return (
    <div data-no-page-tap="true" className="contents">
      {showLens && !isCapsuleOpen && (
        <button
          type="button"
          data-testid="mushaf-zoom-lens-btn"
          onClick={() => setIsCapsuleOpen(true)}
          aria-label={
            mushafZoomScale > 1
              ? `أدوات التكبير وصفحة فقط، الحجم الحالي ${percent}٪`
              : 'أدوات التكبير وصفحة فقط'
          }
          aria-expanded={false}
          title="التكبير وصفحة فقط"
          className={`fixed z-50 ${btnClass}`}
          style={{
            ...btnStyle,
            bottom: 'calc(env(safe-area-inset-bottom, 0px) + 84px)',
            insetInlineEnd: '12px',
          }}
        >
          <Search className="w-5 h-5" aria-hidden="true" />
          {mushafZoomScale > 1 && (
            <span aria-live="polite" className="text-[12px] font-bold tabular-nums">
              {percent}٪
            </span>
          )}
        </button>
      )}

      {isCapsuleOpen && (
        <div
          data-testid="mushaf-zoom-capsule"
          role="group"
          aria-label="أدوات التكبير وصفحة فقط"
          className="fixed z-50 flex items-center gap-1.5 rounded-full border-2 p-1 shadow-2xl backdrop-blur-xl"
          style={{
            backgroundColor: palette.capsuleBg,
            borderColor: palette.buttonBorder,
            color: palette.buttonText,
            bottom: 'calc(env(safe-area-inset-bottom, 0px) + 84px)',
            insetInlineEnd: '12px',
          }}
        >
          <button
            type="button"
            data-testid="mushaf-zoom-out-btn"
            disabled={mushafZoomScale <= 1}
            onClick={() => stepMushafZoom(-1)}
            className={btnClass}
            style={btnStyle}
            title="تصغير صفحة المصحف"
            aria-label="تصغير صفحة المصحف"
          >
            <ZoomOut className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-testid="mushaf-zoom-reset-btn"
            disabled={mushafZoomScale <= 1}
            onClick={resetMushafZoom}
            className={`${btnClass} px-2 text-[13px] font-bold tabular-nums`}
            style={btnStyle}
            title="إعادة حجم الصفحة"
            aria-label={`حجم الصفحة ${percent}٪، اضغط للإعادة`}
          >
            <span aria-live="polite">{percent}٪</span>
          </button>
          <button
            type="button"
            data-testid="mushaf-zoom-in-btn"
            disabled={mushafZoomScale >= 3}
            onClick={() => stepMushafZoom(1)}
            className={btnClass}
            style={btnStyle}
            title="تكبير صفحة المصحف"
            aria-label="تكبير صفحة المصحف"
          >
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-testid="mushaf-fullscreen-btn"
            aria-pressed={false}
            onClick={onEnterPureReading}
            className={`${btnClass} px-3 text-[13px] font-bold`}
            style={btnStyle}
            title="صفحة فقط: ملء الشاشة بلا أشرطة ولا أزرار"
            aria-label="صفحة فقط: ملء الشاشة بلا أشرطة ولا أزرار"
          >
            <Maximize className="w-4 h-4" aria-hidden="true" />
            <span>صفحة فقط</span>
          </button>
        </div>
      )}
    </div>
  );
};
