import type { LanguageCode, LanguageOption } from '../types';
import { nl, type TranslationSchema } from './nl';
import { en } from './en';

export type { TranslationSchema };

/** The app speaks English and Dutch only. */
export const LANGUAGES: LanguageOption[] = [
  { code: 'en', shortCode: 'EN', nativeName: 'English', flag: '🇬🇧', locale: 'en-GB' },
  { code: 'nl', shortCode: 'NL', nativeName: 'Nederlands', flag: '🇳🇱', locale: 'nl-NL' },
];

export const translations: Record<'en' | 'nl', TranslationSchema> = {
  nl,
  en,
};

export function normalizeLanguage(code: string | null | undefined): 'en' | 'nl' {
  return code === 'nl' ? 'nl' : 'en';
}

export function getLanguageOption(code: LanguageCode): LanguageOption {
  return LANGUAGES.find((item) => item.code === code) ?? LANGUAGES[0];
}

export function getTranslations(code: LanguageCode): TranslationSchema {
  return code === 'nl' ? nl : en;
}

export function interpolate(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    template
  );
}

export function formatEuro(amount: number): string {
  const fixed = amount.toFixed(2).replace('.', ',');
  return `€${fixed}`;
}

export function parseLocalISODate(dateISO: string): Date {
  const [y, m, d] = dateISO.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function formatShortWeekday(dateISO: string, lang: LanguageCode): string {
  const locale = getLanguageOption(lang).locale;
  const date = parseLocalISODate(dateISO);
  try {
    return new Intl.DateTimeFormat(locale, { weekday: 'short' })
      .format(date)
      .replace('.', '')
      .slice(0, 3)
      .toUpperCase();
  } catch {
    const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    return days[date.getDay()];
  }
}

export function formatShortDate(dateISO: string, lang: LanguageCode): string {
  const locale = getLanguageOption(lang).locale;
  const date = parseLocalISODate(dateISO);
  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(date);
  } catch {
    return dateISO;
  }
}

export function formatFullDate(dateISO: string, lang: LanguageCode): string {
  const locale = getLanguageOption(lang).locale;
  const date = parseLocalISODate(dateISO);
  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(date);
  } catch {
    return dateISO;
  }
}

export function formatTimestampTime(isoTimestamp: string, lang: LanguageCode): string {
  const locale = getLanguageOption(lang).locale;
  const date = new Date(isoTimestamp);
  try {
    return new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return '';
  }
}
