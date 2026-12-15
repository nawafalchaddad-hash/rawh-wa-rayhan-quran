import { useSyncExternalStore } from 'react';
import {
  getPWAInstallState,
  promptPWAInstall,
  shouldShowInstall,
  subscribePWAInstall,
} from '../utils/pwaInstall';

/**
 * حالة دعوة تثبيت التطبيق من المخزن المفرد الملتقط مبكراً في
 * main.tsx، فتشاركها كل مواضع الزر بحالة واحدة.
 */
export function usePWAInstall() {
  const state = useSyncExternalStore(
    subscribePWAInstall,
    getPWAInstallState,
    getPWAInstallState,
  );

  return {
    /** حدث التثبيت الأصلي متوفر الآن. */
    isInstallable: state.deferredPrompt !== null,
    isInstalled: state.isInstalled,
    isStandalone: state.isStandalone,
    isIOS: state.isIOS,
    /** تظهر الدعوة: حدث متوفر أو إرشاد iOS، بلا استقلال/تثبيت/تهدئة. */
    showInstall: shouldShowInstall(state, Date.now()),
    install: promptPWAInstall,
  };
}
