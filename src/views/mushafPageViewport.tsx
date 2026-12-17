import React, { RefObject } from 'react';

/**
 * غلاف منفذ عرض صفحة المصحف (الخطوة 24 المرحلة
 * السادسة، خطوة الغلاف أخيراً، 2026-12-15): نقل حرفي
 * من mushafPageFrame دون تغيير شكل أو سلوك أو أسماء
 * خصائص. عنصر منفذ العرض وحده يستقبل أقسامه أبناءً
 * بترتيبها الحالي: مؤشر تقدم السورة، ثم ترويسة
 * الصفحة، ثم سطح الصفحة، ثم شريط الأسفل. مرجع
 * المنفذ والمعالجات التسعة ومراجع الإيماءات ومستمع
 * اللمس الأصلي غير السلبي وتأثير تصفير اللمس عند
 * فتح النوافذ وإغلاقها كلها باقية في الأب MushafView
 * وتمرر عبر الإطار خصائص ونداءات ومرجعاً بنفس
 * أسمائها، فمرجع المنفذ هو مرجع الأب نفسه لا نسخة
 * منه، والحشوات الآمنة ولون الورق كما كانا.
 */

export const MushafPageViewport: React.FC<{
  viewportRef: RefObject<HTMLDivElement | null>;
  handleTouchStart: (e: React.TouchEvent) => void;
  handleTouchMove: (e: React.TouchEvent) => void;
  handleTouchEnd: (e: React.TouchEvent) => void;
  handleTouchCancel: (e: React.TouchEvent) => void;
  handlePointerDown: (e: React.PointerEvent) => void;
  handlePointerMove: (e: React.PointerEvent) => void;
  handlePointerUp: (e: React.PointerEvent) => void;
  handlePointerCancel: (e: React.PointerEvent) => void;
  handleViewportWheel: (e: React.WheelEvent) => void;
  pagePaperColor: string;
  isControlsVisible: boolean;
  children: React.ReactNode;
}> = ({
  viewportRef,
  handleTouchStart,
  handleTouchMove,
  handleTouchEnd,
  handleTouchCancel,
  handlePointerDown,
  handlePointerMove,
  handlePointerUp,
  handlePointerCancel,
  handleViewportWheel,
  pagePaperColor,
  isControlsVisible,
  children,
}) => {
  return (
    <>
    {/* =====================================================================
        MAIN AUTHENTIC MADINAH MUSHAF VIEWPORT
        - Continuous, non-freezing Touch & Pointer swipe engine across all 604 pages
        - Enlarged by one step (+1 step) for optimal eye comfort without clipping any edge or verse
        - Smoothly coordinates bottom padding when BottomNav is visible vs hidden
        - Side Hizb indicator (1..60) with start-of-Hizb marker and one-tap jump to start of Hizb
        - Single outer ornate page-number frame in the exact bottom center of the page
        - Exact Per-Word / Per-Line Ayah Highlighting (1-line, 2-line, 3-line, & short mid-line ayahs)
       ===================================================================== */}
    <div
      ref={viewportRef}
      data-no-dom-translate="true"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onWheel={handleViewportWheel}
      style={{
        touchAction: 'none',
        overscrollBehavior: 'none',
        WebkitUserSelect: 'none',
        userSelect: 'none',
        backgroundColor: pagePaperColor
      }}
      className={`relative flex-1 min-h-0 w-full h-full max-h-full flex flex-col items-center justify-between overflow-hidden transition-all duration-300 ease-out pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)] ${
        isControlsVisible
          ? 'pt-[calc(64px+env(safe-area-inset-top,0px))] pb-[calc(68px+env(safe-area-inset-bottom,0px))]'
          : 'pt-[calc(env(safe-area-inset-top,0px)+4px)] pb-[calc(env(safe-area-inset-bottom,0px)+6px)]'
      }`}
    >
      {children}
    </div>
    </>
  );
};
