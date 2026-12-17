import { RefObject, useCallback, useEffect, useRef, useState } from 'react';
import {
  MushafZoomState,
  MUSHAF_ZOOM_RESET,
  clampMushafZoomOffset,
  doubleTapZoomState,
  pinchMushafZoomScale,
  pinchZoomState,
  stepMushafZoomScale,
  zoomAroundFocalPoint,
} from './mushafZoom';

/**
 * وحدة تكبير المصحف المعزولة (الاقتراح الهندسي 2026-12-17):
 * وحدها تملك حالة التكبير وإيماءتي القرص والتحريك، فلا تعرف
 * الواجهة حولها عنها شيئاً إلا النسبة. أثناء الإيماءة يحدّث
 * التحويل مباشرة على DOM عبر المرجع دون setState فلا يعاد
 * رسم شجرة المصحف مع كل حركة إصبع، وتثبت الحالة في React
 * عند نهاية الإيماءة فقط. التحويل بصري على صندوق الصفحة
 * وحده مركّباً مع مقياس العرض المحفوظ، فلا مساس بنص القرآن
 * ولا صورته ولا خطه، وإحداثيات نقر الآية تحسب من مستطيل
 * الصندوق بعد التحويل نفسه فتبقى صحيحة مكبرة.
 */
export function useMushafZoom({
  pageBoxRef,
  displayScale,
  currentPage,
  preserveZoomOnPageChange = false,
}: {
  pageBoxRef: RefObject<HTMLDivElement | null>;
  displayScale: number;
  currentPage: number;
  /** في «صفحة فقط» يبقى التكبير عند تقليب الصفحة كما هو */
  preserveZoomOnPageChange?: boolean;
}) {
  const [mushafZoom, setMushafZoom] = useState<MushafZoomState>(MUSHAF_ZOOM_RESET);
  const mushafZoomRef = useRef<MushafZoomState>(MUSHAF_ZOOM_RESET);
  const [isZoomGestureActive, setIsZoomGestureActive] = useState<boolean>(false);
  const displayScaleRef = useRef(displayScale);
  displayScaleRef.current = displayScale;
  const pinchStartRef = useRef<{
    distance: number;
    zoom: MushafZoomState;
    centerX: number;
    centerY: number;
    focalX: number;
    focalY: number;
  } | null>(null);
  const panStartRef = useRef<{ x: number; y: number; zoom: MushafZoomState } | null>(null);

  const writeTransform = useCallback(
    (state: MushafZoomState) => {
      const box = pageBoxRef.current;
      if (!box || !box.style) return;
      box.style.transition = 'none';
      box.style.willChange = 'transform';
      box.style.transform = `translate(${state.offsetX}px, ${state.offsetY}px) scale(${displayScaleRef.current * state.scale})`;
    },
    [pageBoxRef]
  );

  const applyMushafZoom = useCallback(
    (next: MushafZoomState, commit = true) => {
      const box = pageBoxRef.current;
      const clamped = clampMushafZoomOffset(
        next,
        box ? box.offsetWidth || 0 : 0,
        box ? box.offsetHeight || 0 : 0
      );
      mushafZoomRef.current = clamped;
      if (commit) {
        setMushafZoom(clamped);
      } else {
        writeTransform(clamped);
      }
      return clamped;
    },
    [pageBoxRef, writeTransform]
  );

  const commitZoomGesture = useCallback(() => {
    pinchStartRef.current = null;
    panStartRef.current = null;
    setIsZoomGestureActive(false);
    setMushafZoom(mushafZoomRef.current);
  }, []);

  const resetMushafZoom = useCallback(() => {
    mushafZoomRef.current = MUSHAF_ZOOM_RESET;
    setMushafZoom(MUSHAF_ZOOM_RESET);
  }, []);

  const stepMushafZoom = useCallback(
    (direction: 1 | -1) => {
      const cur = mushafZoomRef.current;
      applyMushafZoom(
        zoomAroundFocalPoint(
          cur,
          stepMushafZoomScale(cur.scale, direction),
          0,
          0,
          displayScaleRef.current
        )
      );
    },
    [applyMushafZoom]
  );

  /** مركز صندوق الصفحة قبل التحويل بإحداثيات العميل. */
  const boxCenter = useCallback(() => {
    const box = pageBoxRef.current;
    if (!box || !box.getBoundingClientRect) return null;
    const rect = box.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2 - mushafZoomRef.current.offsetX,
      y: rect.top + rect.height / 2 - mushafZoomRef.current.offsetY,
    };
  }, [pageBoxRef]);

  const toggleDoubleTapZoom = useCallback(
    (clientX: number, clientY: number) => {
      const center = boxCenter();
      const focalX = center ? clientX - center.x : 0;
      const focalY = center ? clientY - center.y : 0;
      applyMushafZoom(
        doubleTapZoomState(mushafZoomRef.current, focalX, focalY, displayScaleRef.current)
      );
    },
    [applyMushafZoom, boxCenter]
  );

  const beginPinch = useCallback(
    (touches: ArrayLike<{ clientX: number; clientY: number }>) => {
      const center = boxCenter();
      const midX = (touches[0].clientX + touches[1].clientX) / 2;
      const midY = (touches[0].clientY + touches[1].clientY) / 2;
      pinchStartRef.current = {
        distance: Math.hypot(
          touches[0].clientX - touches[1].clientX,
          touches[0].clientY - touches[1].clientY
        ),
        zoom: mushafZoomRef.current,
        centerX: center ? center.x : midX,
        centerY: center ? center.y : midY,
        focalX: center ? midX - center.x : 0,
        focalY: center ? midY - center.y : 0,
      };
      panStartRef.current = null;
      setIsZoomGestureActive(true);
    },
    [boxCenter]
  );

  const movePinch = useCallback(
    (touches: ArrayLike<{ clientX: number; clientY: number }>) => {
      const start = pinchStartRef.current;
      if (!start) return;
      const distance = Math.hypot(
        touches[0].clientX - touches[1].clientX,
        touches[0].clientY - touches[1].clientY
      );
      const midX = (touches[0].clientX + touches[1].clientX) / 2;
      const midY = (touches[0].clientY + touches[1].clientY) / 2;
      applyMushafZoom(
        pinchZoomState(
          start.zoom,
          pinchMushafZoomScale(start.zoom.scale, start.distance, distance),
          start.focalX,
          start.focalY,
          midX - start.centerX,
          midY - start.centerY,
          displayScaleRef.current
        ),
        false
      );
    },
    [applyMushafZoom]
  );

  const beginPan = useCallback((clientX: number, clientY: number) => {
    if (mushafZoomRef.current.scale <= 1) return false;
    panStartRef.current = { x: clientX, y: clientY, zoom: mushafZoomRef.current };
    setIsZoomGestureActive(true);
    return true;
  }, []);

  const movePan = useCallback(
    (clientX: number, clientY: number) => {
      const start = panStartRef.current;
      if (!start) return false;
      applyMushafZoom(
        {
          ...start.zoom,
          offsetX: start.zoom.offsetX + (clientX - start.x),
          offsetY: start.zoom.offsetY + (clientY - start.y),
        },
        false
      );
      return true;
    },
    [applyMushafZoom]
  );

  // تصفير التكبير عند قلب الصفحة حتى لا تبدأ صفحة جديدة
  // مكبرة، إلا في «صفحة فقط» فيبقى التكبير عند التقليب
  const preserveZoomRef = useRef(preserveZoomOnPageChange);
  preserveZoomRef.current = preserveZoomOnPageChange;
  useEffect(() => {
    if (!preserveZoomRef.current) resetMushafZoom();
  }, [currentPage, resetMushafZoom]);

  return {
    mushafZoom,
    mushafZoomRef,
    isZoomGestureActive,
    applyMushafZoom,
    resetMushafZoom,
    stepMushafZoom,
    toggleDoubleTapZoom,
    beginPinch,
    movePinch,
    beginPan,
    movePan,
    commitZoomGesture,
  };
}
