import { NativeModules, Platform } from 'react-native';

/** Worker default: Dutch if the device/browser language is nl, otherwise English. */
export function detectDefaultWorkerLanguage(): 'nl' | 'en' {
  let tag = 'en';
  try {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined') {
      tag = navigator.language || 'en';
    } else if (Platform.OS === 'ios') {
      const settings = NativeModules.SettingsManager?.settings;
      tag = settings?.AppleLocale || settings?.AppleLanguages?.[0] || 'en';
    } else {
      tag = NativeModules.I18nManager?.localeIdentifier || 'en';
    }
  } catch {
    tag = 'en';
  }
  return String(tag).toLowerCase().startsWith('nl') ? 'nl' : 'en';
}

export function readWebEntry(): {
  portal: 'employer' | 'worker';
  lang: 'nl' | 'en' | null;
} {
  if (typeof window === 'undefined' || !window.location) {
    return { portal: 'worker', lang: null };
  }
  const params = new URLSearchParams(window.location.search);
  const portal = params.get('portal') === 'employer' ? 'employer' : 'worker';
  const raw = params.get('lang');
  const lang = raw === 'nl' || raw === 'en' ? raw : null;
  return { portal, lang };
}
