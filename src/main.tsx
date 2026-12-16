import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {AppErrorBoundary} from './components/AppErrorBoundary.tsx';
import {
  applyThemeToDocument,
  getSavedColorTheme,
  getSavedNightMode,
} from './utils/themeSystem.ts';
import './index.css';
import {initPWAInstallCapture} from './utils/pwaInstall.ts';
import {SW_UPDATE_READY_EVENT} from './components/SwUpdateBanner.tsx';
import {getConnectivityMode} from './utils/downloadManager.ts';
import {installAccessibilityLayer} from './utils/accessibility.ts';

if (typeof window !== 'undefined') {
  // التقاط مبكر مفرد لحدث تثبيت التطبيق قبل تركيب الواجهة (الخطوة 23)
  initPWAInstallCapture();
  // مصيدة تركيز الحوارات وEscape والتبويبات (الخطوة 7)
  installAccessibilityLayer();
  applyThemeToDocument(getSavedColorTheme(), getSavedNightMode());
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    const key = 'rwr_chunk_reload_ts';
    const last = Number(sessionStorage.getItem(key) || '0');
    if (Date.now() - last > 15000) {
      sessionStorage.setItem(key, String(Date.now()));
      window.location.reload();
    }
  });

  if ('serviceWorker' in navigator) {
    if (import.meta.env.DEV) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister())))
        .catch(() => {});
    } else {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          // بلا كاش HTTP لملف العامل نفسه، وفحص تحديث صريح
          // عند كل فتح، فلا يبقى الهاتف على بناء قديم صامتاً
          .register('/sw.js', {updateViaCache: 'none'})
          .then((registration) => {
            registration.update().catch(() => {});
            // وضع الاتصال المختار يصل عامل الخدمة ليفرض دون
            // إنترنت فعلياً، ويُحدَّث عند كل تغيير من الإعدادات
            const sendConnectivityMode = () => {
              const target =
                navigator.serviceWorker.controller || registration.active;
              target?.postMessage({
                type: 'SET_CONNECTIVITY_MODE',
                mode: getConnectivityMode(),
              });
            };
            sendConnectivityMode();
            window.addEventListener(
              'rwr-connectivity-mode-changed',
              sendConnectivityMode
            );
            navigator.serviceWorker.addEventListener(
              'controllerchange',
              sendConnectivityMode
            );

            // إشعار تحديث بدل الانتظار الصامت: عامل جديد جاهز
            // ومنتظر يظهر للمستخدم فيقرر التفعيل الآن أو التأجيل
            const announceWaiting = (worker: ServiceWorker | null) => {
              if (worker && navigator.serviceWorker.controller) {
                window.dispatchEvent(
                  new CustomEvent(SW_UPDATE_READY_EVENT, {detail: worker})
                );
              }
            };
            announceWaiting(registration.waiting);
            registration.addEventListener('updatefound', () => {
              const installing = registration.installing;
              if (!installing) return;
              installing.addEventListener('statechange', () => {
                if (installing.state === 'installed') {
                  announceWaiting(registration.waiting || installing);
                }
              });
            });
          })
          .catch((error) => {
            console.warn('[Ruh & Rihan] Service Worker:', error);
          });
      });
    }
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
