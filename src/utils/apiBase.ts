/**
 * API origin resolver for Web vs Capacitor (Android/iOS native WebView).
 *
 * روح وريحان has no live API origin of its own configured yet, so
 * `/api/...` paths stay same-origin relative on every platform. The
 * Mushaf page loader already falls back to the local authenticated
 * Quran text when that optional server attempt fails.
 */

export const LIVE_API_ORIGIN = '';

interface CapacitorGlobalLike {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  platform?: string;
}

export function isCapacitorNativeApp(win: Window | undefined = typeof window !== 'undefined' ? window : undefined): boolean {
  if (!win) return false;

  const cap = (win as unknown as { Capacitor?: CapacitorGlobalLike }).Capacitor;
  if (cap) {
    try {
      if (typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) {
        return true;
      }
      if (typeof cap.getPlatform === 'function') {
        const plat = cap.getPlatform();
        if (plat === 'android' || plat === 'ios') return true;
      }
      if (cap.platform === 'android' || cap.platform === 'ios') {
        return true;
      }
    } catch {
      // fall through to location inspection
    }
  }

  try {
    const loc = win.location;
    if (!loc) return false;
    const protocol = (loc.protocol || '').toLowerCase();
    if (protocol === 'capacitor:' || protocol === 'ionic:' || protocol === 'file:') {
      return true;
    }
    // Capacitor Android WebView serves local bundled assets from https://localhost or http://localhost (no port)
    const hostname = (loc.hostname || '').toLowerCase();
    const port = loc.port || '';
    if ((hostname === 'localhost' || hostname === '127.0.0.1') && port === '') {
      return true;
    }
  } catch {
    // ignore
  }

  return false;
}

export function getApiBaseOrigin(win?: Window): string {
  return isCapacitorNativeApp(win) ? LIVE_API_ORIGIN : '';
}

/**
 * Resolves a relative `/api/...` path against روح وريحان's own live
 * origin when one is configured, otherwise keeps it same-origin.
 */
export function apiUrl(pathOrUrl: string, win?: Window): string {
  if (!pathOrUrl) return pathOrUrl;
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  const origin = getApiBaseOrigin(win);
  return origin ? `${origin}${normalizedPath}` : normalizedPath;
}

