import React, {useEffect, useRef, useState} from 'react';
import {RefreshCw, X} from 'lucide-react';

/**
 * إشعار تحديث التطبيق (الخطوة 4 من إصلاح موانع الدمج،
 * 2026-12-15): حين يجهز عامل خدمة جديد ويبقى منتظراً، يظهر
 * إشعار واضح بدل الانتظار الصامت حتى إغلاق كل النوافذ.
 * التفعيل بقرار المستخدم وحده (SKIP_WAITING)، وبعد تبدل
 * العامل المتحكم تُعاد الصفحة مرة واحدة على الإصدار الجديد.
 */
export const SW_UPDATE_READY_EVENT = 'rwr-sw-update-ready';

export const SwUpdateBanner: React.FC = () => {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(
    null
  );
  const [dismissed, setDismissed] = useState(false);
  const reloadingRef = useRef(false);

  useEffect(() => {
    const onUpdateReady = (event: Event) => {
      const worker = (event as CustomEvent<ServiceWorker>).detail;
      if (worker) {
        setWaitingWorker(worker);
        setDismissed(false);
      }
    };
    window.addEventListener(SW_UPDATE_READY_EVENT, onUpdateReady);
    return () => window.removeEventListener(SW_UPDATE_READY_EVENT, onUpdateReady);
  }, []);

  if (!waitingWorker || dismissed) return null;

  const applyUpdate = () => {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloadingRef.current) return;
      reloadingRef.current = true;
      window.location.reload();
    });
    waitingWorker.postMessage({type: 'SKIP_WAITING'});
  };

  return (
    <div
      role="status"
      data-testid="sw-update-banner"
      className="fixed inset-x-3 bottom-3 z-[2000] mx-auto flex max-w-md items-center gap-3 rounded-2xl border p-3.5 shadow-lg sm:inset-x-auto sm:left-4 sm:right-auto"
      style={{
        backgroundColor: 'var(--theme-surface)',
        borderColor: 'var(--theme-border)',
        color: 'var(--theme-text)',
      }}
    >
      <RefreshCw
        className="h-5 w-5 shrink-0"
        style={{color: 'var(--theme-primary-text)'}}
        aria-hidden="true"
      />
      <p className="min-w-0 flex-1 text-xs font-bold leading-relaxed sm:text-sm">
        يتوفر إصدار جديد من روح وريحان. حدّث الآن أو أكمل على إصدارك
        الحالي، ولن يضيع موضع قراءتك.
      </p>
      <button
        type="button"
        data-testid="sw-update-apply"
        onClick={applyUpdate}
        className="min-h-[40px] shrink-0 cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-bold rwr-focus active:scale-95"
        style={{
          backgroundColor: 'var(--theme-primary)',
          borderColor: 'var(--theme-primary)',
          color: 'var(--theme-surface)',
        }}
      >
        تحديث الآن
      </button>
      <button
        type="button"
        aria-label="تأجيل التحديث"
        onClick={() => setDismissed(true)}
        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl rwr-focus"
        style={{color: 'var(--theme-text-muted)'}}
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};
