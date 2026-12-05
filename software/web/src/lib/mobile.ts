import { Capacitor } from '@capacitor/core';

export function isNativeApp(): boolean {
  if (Capacitor.isNativePlatform()) return true;
  if (typeof window === 'undefined') return false;
  return window.location.origin === 'https://localhost' ||
    (window.location.protocol === 'capacitor:' && window.location.hostname === 'localhost');
}
