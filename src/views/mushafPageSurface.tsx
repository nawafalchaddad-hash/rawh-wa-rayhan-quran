import React, { Dispatch, RefObject, SetStateAction } from 'react';
import { loadedPageImagesCache } from './mushafLogic';
import { MushafSettings, getInkPreset } from '../utils/mushafSettings';
import { MushafZoomState, MUSHAF_ZOOM_RESET } from './mushafZoom';
import { MushafOrnamentOutlineImage } from './mushafOrnaments';

/**
 * سطح صفحة المصحف (الخطوة 24 المرحلة السادسة، سطح
 * الصفحة المرحلة الرابعة أخيراً، 2026-12-15): نقل حرفي
 * من mushafPageFrame دون تغيير شكل أو سلوك أو أسماء
 * خصائص. الغلافان وصندوق الصفحة في MushafPageSurface
 * والأبناء يمررون كما هم بترتيب طبقاتهم: التسميع، ثم
 * النص، ثم رسالة فشل التحميل، ثم صورة الصفحة، ثم
 * مقاطع التمييز أخيراً؛ وصورة الصفحة في
 * MushafPageImage يستدعى في موضعه الحالي بين رسالة
 * الفشل ومقاطع التمييز حتى لا يتغير ترتيب الطبقات.
 * مرجعا الصندوق والصورة هما مرجعا الأب MushafView
 * نفسهما يمرران عبر الإطار، والصندوق مركّب دائماً
 * بلا شرط تركيب ولا مفتاح متغير فلا ينفصل هدف اللمس
 * عن المستند، والحالة كلها باقية في الأب، وذاكرة
 * الصور المحملة مفردة على مستوى الوحدة تستورد من
 * موضعها فلا تتكرر.
 */

export const MushafPageSurface: React.FC<{
  pageBoxRef: RefObject<HTMLDivElement | null>;
  isTarteelMode: boolean;
  lastSwipeTimeRef: RefObject<number>;
  lastTouchTapTimeRef: RefObject<number>;
  handlePageTapAtClientCoords: (clientX: number, clientY: number) => void;
  pagePaperColor: string;
  mushafAppearance: MushafSettings;
  frameColorValue: string;
  frameBandValue: string;
  mushafZoom?: MushafZoomState;
  isZoomGestureActive?: boolean;
  children: React.ReactNode;
}> = ({
  pageBoxRef,
  isTarteelMode,
  lastSwipeTimeRef,
  lastTouchTapTimeRef,
  handlePageTapAtClientCoords,
  pagePaperColor,
  mushafAppearance,
  frameColorValue,
  frameBandValue,
  mushafZoom = MUSHAF_ZOOM_RESET,
  isZoomGestureActive = false,
  children,
}) => {
  return (
    <>
    {/* =================================================================
        MUSHAF PAGE BODY:
        - Unified, permanently mounted pageBoxRef container so touchstart e.target is NEVER detached from the DOM!
        - Enlarged by one step (+1 step) for optimal eye comfort and readability
        - Uses proportional container sizing so ZERO words, verses, or page edges are ever clipped
       ================================================================= */}
    <div className="relative flex-1 min-h-0 w-full mx-auto px-0 py-0 flex items-center justify-center overflow-hidden">
      {/* mushaf-page-fit: من 768px يُحصر صندوق الصفحة بنسبة
          أبعاد صفحة المدينة ويوسَّط فلا تتمدد الصورة أفقياً
          على سطح المكتب؛ الهاتف بعرضه الكامل كما هو */}
      <div className="mushaf-page-fit w-full h-full flex items-center justify-center overflow-hidden">
        <div
          ref={pageBoxRef}
          onClick={(e) => {
            if (isTarteelMode) return;
            const now = Date.now();
            // Ignore synthetic click immediately following a touch swipe or native touchEnd tap
            if (
              now - lastSwipeTimeRef.current < 360 ||
              now - lastTouchTapTimeRef.current < 480
            ) {
              return;
            }
            handlePageTapAtClientCoords(e.clientX, e.clientY);
          }}
          data-testid="mushaf-page-box"
          style={{
            backgroundColor: pagePaperColor,
            transform: `translate(${mushafZoom.offsetX}px, ${mushafZoom.offsetY}px) scale(${mushafAppearance.displayScale * mushafZoom.scale})`,
            transformOrigin: 'center center',
            // بلا إطار خارجي نهائياً بطلب المالك: لا حد ولا ظل ولا انحناء مهما كان المحفوظ
            border: 'none',
            boxShadow: 'none',
            borderRadius: '0px',
            transition:
              isZoomGestureActive ||
              (typeof window !== 'undefined' &&
                window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
                ? 'none'
                : 'transform 200ms ease-out',
            willChange: mushafZoom.scale > 1 ? 'transform' : undefined,
          }}
          className="mushaf-page-box relative w-full h-full max-h-full overflow-hidden mx-auto select-none cursor-pointer"
        >
          {children}
        </div>
      </div>
    </div>
    </>
  );
};

export const MushafPageImage: React.FC<{
  isTarteelMode: boolean;
  pageImageError: boolean;
  showTajweedTextLayer: boolean;
  pageImgRef: RefObject<HTMLImageElement | null>;
  primaryImageUrl: string;
  currentPage: number;
  setPageImageLoaded: Dispatch<SetStateAction<boolean>>;
  fallbackImageUrl: string;
  setPageImageError: Dispatch<SetStateAction<boolean>>;
  isDark: boolean;
  inkPreset: ReturnType<typeof getInkPreset>;
  pageImageLoaded: boolean;
  /** خط بسيط خارج علامة نهاية الآية ورأس السورة بلون سمة أشد */
  ornamentOutline?: boolean;
}> = ({
  isTarteelMode,
  pageImageError,
  showTajweedTextLayer,
  pageImgRef,
  primaryImageUrl,
  currentPage,
  setPageImageLoaded,
  fallbackImageUrl,
  setPageImageError,
  isDark,
  inkPreset,
  pageImageLoaded,
  ornamentOutline = false,
}) => {
  return (
    <>
      {/* Authentic King Fahd Complex Madinah Mushaf Page Image */}
      {!isTarteelMode && !pageImageError && !showTajweedTextLayer && primaryImageUrl && (
        <img
          ref={pageImgRef}
          src={primaryImageUrl}
          alt={`مصحف المدينة المنورة - صفحة ${currentPage}`}
          referrerPolicy="no-referrer"
          onLoad={() => {
            loadedPageImagesCache.add(currentPage);
            setPageImageLoaded(true);
          }}
          onError={(e) => {
            const imgEl = e.currentTarget;
            if (imgEl.src !== fallbackImageUrl) {
              imgEl.src = fallbackImageUrl;
            } else {
              setPageImageError(true);
              setPageImageLoaded(true);
            }
          }}
          style={{
            filter: isDark ? inkPreset.nightImageFilter : inkPreset.dayImageFilter,
            mixBlendMode: isDark ? 'normal' : 'multiply'
          }}
          className={`w-full h-full block object-fill transition-opacity duration-100 pointer-events-none ${
            pageImageLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          loading="eager"
          draggable={false}
        />
      )}
      {/* خط خارجي بسيط حول علامات نهاية الآيات وشريط رأس السورة
          بلون سمة أشد؛ يظهر بعد تحميل الصورة حتى لا يسبقها */}
      {!isTarteelMode && !pageImageError && !showTajweedTextLayer && primaryImageUrl && ornamentOutline && pageImageLoaded && (
        <MushafOrnamentOutlineImage src={primaryImageUrl} />
      )}
    </>
  );
};
