import React from 'react';
import { Maximize, ZoomIn, ZoomOut } from 'lucide-react';
import { VIEWPORT_CONTROL_PALETTES, type ColorThemeId } from '../utils/themeSystem';

/**
 * أدوات منفذ المصحف — مبسطة بأمر نواف 2026-12-17:
 * «اجعلها سلسة وليست متاهة أزرار». ثلاثة أزرار قليلة
 * واضحة بنصها ظاهرة دائماً في المصحف حتى مع وضع التركيز
 * وإخفاء الأشرطة: «صفحة فقط» بضغطة واحدة، و«تكبير»
 * و«تصغير» مباشرة بلا عدسة ولا كبسولة ولا إخفاء خلف
 * خطوات. صفها محجوز في التخطيط تحت الصفحة وفوق شريط
 * الأسفل فلا تطفو فوق الآيات ولا تتراكب مع الحزب أو
 * المشغل. في «صفحة فقط» تختفي كلها
 * وتبقى صفحة القرآن وحدها، والخروج بضغطة هامش أو رجوع
 * أو Escape. النسبة تظهر داخل زر التكبير أثناء التكبير
 * وضغطها يعيد الحجم. قائمة الآية خارج هذه الطبقة وخارج
 * تحويل التكبير فلا تتأثر به.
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
  mushafZoomScale,
  stepMushafZoom,
  resetMushafZoom,
  isPureReading,
  onEnterPureReading,
}) => {
  const palette = VIEWPORT_CONTROL_PALETTES[colorTheme][isDark ? 'dark' : 'light'];
  const btnClass =
    'min-w-[48px] min-h-[48px] flex items-center justify-center gap-1.5 rounded-full border-2 shadow-lg cursor-pointer px-3.5 text-[13px] font-bold transition-all duration-300 active:scale-95 disabled:opacity-40 disabled:cursor-default motion-reduce:transition-none';
  const btnStyle: React.CSSProperties = {
    backgroundColor: palette.buttonBg,
    borderColor: palette.buttonBorder,
    color: palette.buttonText,
  };
  const percent = Math.round(mushafZoomScale * 100);

  // في «صفحة فقط» لا أزرار ولا خروج مرئي: الصفحة وحدها
  if (isPureReading) return null;

  return (
    <div
      data-no-page-tap="true"
      role="group"
      aria-label="صفحة فقط والتكبير والتصغير"
      className="relative z-30 flex w-full shrink-0 items-center justify-center gap-1.5 px-2 py-1.5 transition-all duration-300 ease-out motion-reduce:transition-none" style={{ backgroundColor: palette.capsuleBg }}
    >
      <button
        type="button"
        data-testid="mushaf-pure-reading-btn"
        aria-pressed={false}
        onClick={onEnterPureReading}
        className={btnClass}
        style={btnStyle}
        title="صفحة فقط: ملء الشاشة بلا أشرطة ولا أزرار"
        aria-label="صفحة فقط: ملء الشاشة بلا أشرطة ولا أزرار"
      >
        <Maximize className="w-4 h-4" aria-hidden="true" />
        <span>صفحة فقط</span>
      </button>
      <button
        type="button"
        data-testid="mushaf-zoom-in-btn"
        disabled={mushafZoomScale >= 3}
        onClick={() => stepMushafZoom(1)}
        className={btnClass}
        style={btnStyle}
        title="تكبير صفحة المصحف"
        aria-label={
          mushafZoomScale > 1
            ? `تكبير صفحة المصحف، الحجم الحالي ${percent}٪`
            : 'تكبير صفحة المصحف'
        }
      >
        <ZoomIn className="w-4 h-4" aria-hidden="true" />
        <span>تكبير</span>
        {mushafZoomScale > 1 && (
          <span aria-live="polite" className="tabular-nums">
            {percent}٪
          </span>
        )}
      </button>
      <button
        type="button"
        data-testid="mushaf-zoom-out-btn"
        disabled={mushafZoomScale <= 1}
        onClick={() => (mushafZoomScale <= 1.25 ? resetMushafZoom() : stepMushafZoom(-1))}
        className={btnClass}
        style={btnStyle}
        title="تصغير صفحة المصحف"
        aria-label="تصغير صفحة المصحف"
      >
        <ZoomOut className="w-4 h-4" aria-hidden="true" />
        <span>تصغير</span>
      </button>
    </div>
  );
};
