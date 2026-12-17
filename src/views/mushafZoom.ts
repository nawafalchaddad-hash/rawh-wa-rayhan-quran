/**
 * تكبير صفحة المصحف (2026-12-17): حسابات نقية معزولة عن
 * هيكلة الصفحة وإيماءاتها. التكبير تحويل بصري فقط على
 * صندوق الصفحة (translate + scale) فلا يمس نص القرآن ولا
 * صورته ولا خطه، وإحداثيات نقر الآية تبقى صحيحة لأنها
 * تحسب من مستطيل الصندوق بعد التحويل نفسه.
 */

export const MUSHAF_ZOOM_MIN = 1;
export const MUSHAF_ZOOM_MAX = 3;
export const MUSHAF_ZOOM_STEP = 0.25;

export interface MushafZoomState {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export const MUSHAF_ZOOM_RESET: MushafZoomState = {
  scale: 1,
  offsetX: 0,
  offsetY: 0,
};

export function clampMushafZoomScale(scale: number): number {
  if (!Number.isFinite(scale)) return MUSHAF_ZOOM_MIN;
  return Math.max(MUSHAF_ZOOM_MIN, Math.min(MUSHAF_ZOOM_MAX, scale));
}

/**
 * تقييد الإزاحة حتى لا تبتعد الصفحة المكبرة عن منفذ العرض:
 * أقصى إزاحة نصف الزيادة التي أحدثها التكبير في كل محور.
 */
export function clampMushafZoomOffset(
  state: MushafZoomState,
  boxWidth: number,
  boxHeight: number
): MushafZoomState {
  const scale = clampMushafZoomScale(state.scale);
  if (scale <= MUSHAF_ZOOM_MIN) return { ...MUSHAF_ZOOM_RESET };
  const maxX = (boxWidth * (scale - 1)) / 2;
  const maxY = (boxHeight * (scale - 1)) / 2;
  return {
    scale,
    offsetX: Math.max(-maxX, Math.min(maxX, state.offsetX)),
    offsetY: Math.max(-maxY, Math.min(maxY, state.offsetY)),
  };
}

export function pinchMushafZoomScale(
  startScale: number,
  startDistance: number,
  currentDistance: number
): number {
  if (startDistance <= 0 || currentDistance <= 0) {
    return clampMushafZoomScale(startScale);
  }
  return clampMushafZoomScale(startScale * (currentDistance / startDistance));
}

export function stepMushafZoomScale(scale: number, direction: 1 | -1): number {
  return clampMushafZoomScale(
    Math.round((scale + direction * MUSHAF_ZOOM_STEP) * 100) / 100
  );
}

/**
 * تكبير متمركز على نقطة ارتكاز (منتصف الإصبعين أو نقطة النقر
 * المزدوج) لا مركز الصفحة: النقطة من المحتوى تحت الارتكاز
 * تبقى تحتها بعد التكبير. الإحداثيات نسبة لمركز صندوق
 * الصفحة قبل التحويل، وdisplayScale مقياس العرض المحفوظ
 * المركّب مع التكبير في التحويل نفسه.
 */
export function zoomAroundFocalPoint(
  state: MushafZoomState,
  newScale: number,
  focalX: number,
  focalY: number,
  displayScale = 1
): MushafZoomState {
  const scale = clampMushafZoomScale(newScale);
  if (scale <= MUSHAF_ZOOM_MIN) return { ...MUSHAF_ZOOM_RESET };
  const display = displayScale > 0 ? displayScale : 1;
  const contentX = (focalX - state.offsetX) / (display * state.scale);
  const contentY = (focalY - state.offsetY) / (display * state.scale);
  return {
    scale,
    offsetX: focalX - contentX * display * scale,
    offsetY: focalY - contentY * display * scale,
  };
}

/**
 * قرص متحرك: نقطة المحتوى التي كانت تحت منتصف الإصبعين عند
 * بدء القرص تبقى تحت منتصفهما الحالي، فيتبع التكبير اليد.
 */
export function pinchZoomState(
  start: MushafZoomState,
  newScale: number,
  startFocalX: number,
  startFocalY: number,
  currentFocalX: number,
  currentFocalY: number,
  displayScale = 1
): MushafZoomState {
  const scale = clampMushafZoomScale(newScale);
  if (scale <= MUSHAF_ZOOM_MIN) return { ...MUSHAF_ZOOM_RESET };
  const display = displayScale > 0 ? displayScale : 1;
  const contentX = (startFocalX - start.offsetX) / (display * start.scale);
  const contentY = (startFocalY - start.offsetY) / (display * start.scale);
  return {
    scale,
    offsetX: currentFocalX - contentX * display * scale,
    offsetY: currentFocalY - contentY * display * scale,
  };
}

/** نقر مزدوج: 100٪ إلى 200٪ عند نقطة النقر، وأي تكبير إلى 100٪. */
export function doubleTapZoomState(
  state: MushafZoomState,
  focalX: number,
  focalY: number,
  displayScale = 1
): MushafZoomState {
  if (state.scale > MUSHAF_ZOOM_MIN) return { ...MUSHAF_ZOOM_RESET };
  return zoomAroundFocalPoint(state, 2, focalX, focalY, displayScale);
}
