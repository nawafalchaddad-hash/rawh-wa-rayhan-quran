import { useEffect, useRef } from 'react';
import { registerBackHandler } from '../utils/accessibility';

/**
 * يسجّل حالة قائمة في مكدس الرجوع الموحد ما دامت نشطة:
 * زر رجوع الهاتف وEscape يغلقان الأعلى أولاً بحسب الأولوية.
 * المعالج يعيد true إن استهلك الرجوع.
 */
export function useBackHandler(
  active: boolean,
  priority: number,
  handler: () => boolean
): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  useEffect(() => {
    if (!active) return;
    return registerBackHandler(priority, () => handlerRef.current());
  }, [active, priority]);
}
