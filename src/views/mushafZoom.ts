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
