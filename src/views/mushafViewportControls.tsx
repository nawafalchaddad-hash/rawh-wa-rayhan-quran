import React from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { VIEWPORT_CONTROL_PALETTES, type ColorThemeId } from '../utils/themeSystem';
import { toArabicDigits } from '../utils/arabicNumbers';

/**
 * كبسولة تكبير مؤقتة (ملاحظات نواف الثلاث 2026-12-17):
 * التكبير والتصغير بفتح وضم إصبعين وضغطتين، بلا أزرار
 * دائمة تزاحم الصفحة. عند بدء التكبير تظهر كبسولة صغيرة
 * «− النسبة + إعادة» ثم تختفي وحدها، وتنقذ من لا يستطيع
 * القرص؛ وخيار «إظهار أزرار التكبير دائماً» في الإعدادات
 * يبقيها ظاهرة. «صفحة فقط» انتقلت إلى الشريط السفلي
 * برمز ونص. الكبسولة عائمة فوق الهامش السفلي وحده بلا
 * حجب لمس الصفحة (pointer-events على أزرارها فقط)، وفي
 * «صفحة فقط» تختفي وتبقى الصفحة وحدها.
 */
export const MushafViewportControls: React.FC<{
  isDark: boolean;
  colorTheme: ColorThemeId;
  mushafZoomScale: number;
  stepMushafZoom: (direction: 1 | -1) => void;
  resetMushafZoom: () => void;
  isPureReading: boolean;
  /** ظاهرة مؤقتاً أثناء التكبير وبعده بقليل، أو دائماً بخيار الإعدادات */
  isZoomCapsuleVisible: boolean;
}> = ({
  isDark,
  colorTheme,
  mushafZoomScale,
  stepMushafZoom,
  resetMushafZoom,
  isPureReading,
  isZoomCapsuleVisible,
}) => {
  const palette = VIEWPORT_CONTROL_PALETTES[colorTheme][isDark ? 'dark' : 'light'];
  const percent = Math.round(mushafZoomScale * 100);
  const btnClass =
    'min-w-[48px] min-h-[48px] flex items-center justify-center gap-1 rounded-full cursor-pointer px-2 text-[14px] font-bold transition-all duration-200 active:scale-95 disabled:opacity-40 disabled:cursor-default motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2';
  const btnStyle: React.CSSProperties = { color: palette.buttonText };

  if (isPureReading || !isZoomCapsuleVisible) return null;

  return (
    <div
      data-no-page-tap="true"
      data-testid="mushaf-zoom-capsule"
      role="group"
      aria-label="كبسولة التكبير المؤقتة"
      className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4 transition-opacity duration-300 motion-reduce:transition-none"
      style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 84px)' }}
    >
      <div
        className="pointer-events-auto flex items-center gap-0.5 rounded-full border-2 px-1.5 py-1 shadow-2xl"
        style={{
          backgroundColor: palette.buttonBg,
          borderColor: palette.buttonBorder,
          color: palette.buttonText,
        }}
      >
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
          <Minus className="w-5 h-5" aria-hidden="true" />
          <span className="sr-only">تصغير</span>
        </button>
        <span
          aria-live="polite"
          aria-label={`حجم التكبير الحالي ${percent} بالمئة`}
          className="min-w-[52px] text-center text-[15px] font-extrabold tabular-nums"
        >
          {toArabicDigits(percent)}٪
        </span>
        <button
          type="button"
          data-testid="mushaf-zoom-in-btn"
          disabled={mushafZoomScale >= 3}
          onClick={() => stepMushafZoom(1)}
          className={btnClass}
          style={btnStyle}
          title="تكبير صفحة المصحف"
          aria-label={`تكبير صفحة المصحف، الحجم الحالي ${percent}٪`}
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
          <span className="sr-only">تكبير</span>
        </button>
        <button
          type="button"
          data-testid="mushaf-zoom-reset-btn"
          disabled={mushafZoomScale <= 1}
          onClick={resetMushafZoom}
          className={btnClass}
          style={btnStyle}
          title="إعادة حجم الصفحة الطبيعي"
          aria-label="إعادة حجم الصفحة الطبيعي"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>إعادة</span>
        </button>
      </div>
    </div>
  );
};
