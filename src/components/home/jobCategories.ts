export type JobCategory = {
  id: string;
  label: string;
  preset: boolean;
};

/** Job types that exist across the Netherlands, plus skill flags. */
export const JOB_CATEGORIES: JobCategory[] = [
  { id: 'unskilled', label: 'No qualification needed', preset: true },
  { id: 'certificate', label: 'With certificate', preset: false },
  { id: 'logistics', label: 'Logistics / warehouse', preset: true },
  { id: 'production', label: 'Production', preset: true },
  { id: 'hospitality', label: 'Hospitality', preset: true },
  { id: 'retail', label: 'Retail', preset: true },
  { id: 'cleaning', label: 'Cleaning', preset: true },
  { id: 'construction', label: 'Construction', preset: false },
  { id: 'care', label: 'Care', preset: false },
  { id: 'driving', label: 'Driving / delivery', preset: false },
  { id: 'events', label: 'Events', preset: true },
  { id: 'office', label: 'Office / admin', preset: false },
  { id: 'it', label: 'IT', preset: false },
  { id: 'remote', label: 'Remote', preset: false },
  { id: 'callcenter', label: 'Call center', preset: true },
  { id: 'agriculture', label: 'Agriculture', preset: true },
  { id: 'security', label: 'Security', preset: false },
  { id: 'ai', label: 'AI work', preset: false },
  { id: 'labeling', label: 'Data labeling', preset: true },
  { id: 'translation', label: 'Translation', preset: false },
  { id: 'tutoring', label: 'Tutoring', preset: false },
  { id: 'moving', label: 'Moving', preset: true },
  { id: 'promo', label: 'Promotion', preset: true },
  { id: 'kitchen', label: 'Kitchen', preset: true },
];

export const PRESET_CATEGORIES = JOB_CATEGORIES.filter((item) => item.preset).map((item) => item.id);

const CERT = /ept|forklift|heftruck|vca|haccp|bhv|license|rijbewijs|certificate|diploma/i;

export function inferCategories(title: string, requirements: string[] = [], company = ''): string[] {
  const text = `${title} ${company} ${requirements.join(' ')}`.toLowerCase();
  const tags = new Set<string>();
  if (CERT.test(text) || requirements.some((item) => CERT.test(item) && !/18\+/.test(item))) tags.add('certificate');
  else tags.add('unskilled');
  if (/warehouse|parcel|sorter|logist|pallet|order pick/.test(text)) tags.add('logistics');
  if (/product|factory|assembly|operator/.test(text)) tags.add('production');
  if (/kitchen|hotel|hospitality|barista|restaurant|crew|housekeep|mcdonald/.test(text)) tags.add('hospitality');
  if (/retail|shop|store|cashier|heijn/.test(text)) tags.add('retail');
  if (/clean/.test(text)) tags.add('cleaning');
  if (/construct|bouw/.test(text)) tags.add('construction');
  if (/care|zorg|nurse/.test(text)) tags.add('care');
  if (/driv|deliver|courier|bike|bezorg/.test(text)) tags.add('driving');
  if (/event|festival/.test(text)) tags.add('events');
  if (/office|admin|reception/.test(text)) tags.add('office');
  if (/\bit\b|software|developer/.test(text)) tags.add('it');
  if (/remote|home office/.test(text)) tags.add('remote');
  if (/call center|callcenter|klantenservice/.test(text)) tags.add('callcenter');
  if (/farm|agri|harvest|greenhouse/.test(text)) tags.add('agriculture');
  if (/security|beveilig/.test(text)) tags.add('security');
  if (/\bai\b|label/.test(text)) tags.add('ai');
  if (/label/.test(text)) tags.add('labeling');
  if (/translat/.test(text)) tags.add('translation');
  if (/tutor|teach/.test(text)) tags.add('tutoring');
  if (/mov|verhuis/.test(text)) tags.add('moving');
  if (/promo|host/.test(text)) tags.add('promo');
  if (/kitchen|crew/.test(text)) tags.add('kitchen');
  if (tags.size === 1) tags.add('logistics');
  return [...tags];
}

export function categoryMatch(tags: string[], selected: string[]): boolean {
  if (selected.length === 0) return false;
  return tags.some((tag) => selected.includes(tag));
}
