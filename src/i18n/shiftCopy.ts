import type { LanguageCode } from '../types';

const TITLE_NL: Record<string, string> = {
  'parcel sorter': 'Pakketsorteerder',
  'kitchen crew': 'Keukenmedewerker',
  'ept driver': 'EPT-chauffeur',
  'grocery picker': 'Boodschappenpicker',
  'bike courier': 'Fietskoerier',
  barista: 'Barista',
  cleaner: 'Schoonmaker',
  baker: 'Bakker',
  housekeeping: 'Housekeeping',
  'warehouse operator': 'Magazijnmedewerker',
  'crew member': 'Crewmedewerker',
  'warehouse order picker': 'Orderpicker magazijn',
  'kitchen service': 'Keukendienst',
  'hotel housekeeping': 'Hotel housekeeping',
  'forklift / heftruck driver': 'Heftruckchauffeur',
};

const PHRASE_NL: Array<[RegExp, string]> = [
  [/parcel sorter/gi, 'Pakketsorteerder'],
  [/kitchen crew/gi, 'Keukenmedewerker'],
  [/warehouse operator/gi, 'Magazijnmedewerker'],
  [/crew member/gi, 'Crewmedewerker'],
  [/ept driver/gi, 'EPT-chauffeur'],
];

/** Translate a shift or role title when Dutch is active. */
export function translateShiftTitle(title: string, language: LanguageCode | string): string {
  if (language !== 'nl') return title;
  const key = title.trim().toLowerCase();
  if (TITLE_NL[key]) return TITLE_NL[key];
  let next = title;
  for (const [pattern, replacement] of PHRASE_NL) {
    next = next.replace(pattern, replacement);
  }
  return next;
}

export function workerDisplayName(fullName: string | undefined, email: string | undefined, language: LanguageCode | string = 'en'): string {
  const name = (fullName || '').trim();
  if (name) return name;
  const mail = (email || '').trim();
  if (mail.includes('@')) return mail.split('@')[0];
  return language === 'nl' ? 'Werker' : 'Worker';
}

export function formatIban(value: string): string {
  const clean = value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 18);
  return clean.replace(/(.{4})/g, '$1 ').trim();
}
