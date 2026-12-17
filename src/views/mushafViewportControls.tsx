import React, { useEffect, useRef, useState } from 'react';
import { Maximize, Minimize, Search, ZoomIn, ZoomOut } from 'lucide-react';

/**
 * أدوات منفذ المصحف (الاقتراح الهندسي 2026-12-17): زر عدسة
 * واحد صغير عائم يظهر مع الأشرطة ويختفي معها، يفتح كبسولة
 * مؤقتة (تصغير/نسبة/تكبير/ملء شاشة) تختفي وحدها بعد 3
 * ثوانٍ، فلا أزرار دائمة تزحم الشريط العلوي ولا أثر في أي
 * شاشة غير المصحف. في ملء الشاشة يبقى زر خروج واحد 48px،
 * وأثناء التكبير زر نسبة يعيد الحجم. قائمة الآية خارج هذه
 * الطبقة وخارج تحويل التكبير فلا تتأثر به.
 */
export const MushafViewportControls: React.FC<{
  isDark: boolean;
  isControlsVisible: boolean;
  mushafZoomScale: number;
  stepMushafZoom: (direction: 1 | -1) => void;
  resetMushafZoom: () => void;
  isMushafFullscreen: boolean;
  toggleMushafFullscreen: () => void;
}> = ({
  isDark,
  isControlsVisible,
  mushafZoomScale,
  stepMushafZoom,
  resetMushafZoom,
  isMushafFullscreen,
  toggleMushafFullscreen,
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
  }, [isCapsuleOpen, mushafZoomScale, isMushafFullscreen]);

  const btnClass = `min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full border shadow-lg cursor-pointer disabled:opacity-40 disabled:cursor-default ${
    isDark
      ? 'bg-[#1c1914]/95 border-[#b99b66] text-[#e6cf9e]'
      : 'bg-[#f6efe0]/95 border-[#b39868] text-[#4a381d]'
  }`;
  const percent = Math.round(mushafZoomScale * 100);
  const showLens = isControlsVisible || mushafZoomScale > 1 || isMushafFullscreen;

  return (
    <div data-no-page-tap="true" className="contents">
      {/* خروج ملء الشاشة يبقى ظاهراً دائماً أثناءه */}
      {isMushafFullscreen && (
        <button
          type="button"
          data-testid="mushaf-fullscreen-exit-btn"
          onClick={toggleMushafFullscreen}
          aria-label="الخروج من ملء الشاشة"
          title="الخروج من ملء الشاشة"
          className={`fixed z-50 ${btnClass}`}
          style={{
            top: 'calc(env(safe-area-inset-top, 0px) + 8px)',
            insetInlineStart: '8px',
          }}
        >
          <Minimize className="w-4 h-4" aria-hidden="true" />
        </button>
      )}

      {showLens && !isCapsuleOpen && (
        <button
          type="button"
          data-testid="mushaf-zoom-lens-btn"
          onClick={() => setIsCapsuleOpen(true)}
          aria-label={
            mushafZoomScale > 1
              ? `أدوات التكبير وملء الشاشة، الحجم الحالي ${percent}٪`
              : 'أدوات التكبير وملء الشاشة'
          }
          aria-expanded={false}
          title="التكبير وملء الشاشة"
          className={`fixed z-50 ${btnClass}`}
          style={{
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
          aria-label="أدوات التكبير وملء الشاشة"
          className={`fixed z-50 flex items-center gap-1.5 rounded-full border p-1 shadow-2xl backdrop-blur-xl ${
            isDark
              ? 'bg-[#1b1916]/95 border-amber-500/25 text-white'
              : 'bg-[#f5efe0]/95 border-[#d5c49e] text-[#2b2317]'
          }`}
          style={{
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
            title="تكبير صفحة المصحف"
            aria-label="تكبير صفحة المصحف"
          >
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-testid="mushaf-fullscreen-btn"
            aria-pressed={isMushafFullscreen}
            onClick={toggleMushafFullscreen}
            className={btnClass}
            title={isMushafFullscreen ? 'الخروج من ملء الشاشة' : 'ملء الشاشة'}
            aria-label={isMushafFullscreen ? 'الخروج من ملء الشاشة' : 'ملء الشاشة'}
          >
            {isMushafFullscreen ? (
              <Minimize className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Maximize className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      )}
    </div>
  );
};
