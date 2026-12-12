/** Own monograms and colours. Third-party logo artwork is not bundled. */

const BRANDS: Array<{ test: RegExp; color: string; ink: string; initials: string }> = [
  { test: /postnl/i, color: '#FF6A00', ink: '#fff', initials: 'PN' },
  { test: /mcdonald/i, color: '#DA291C', ink: '#FFC72C', initials: 'M' },
  { test: /id logistics/i, color: '#1D4ED8', ink: '#fff', initials: 'ID' },
  { test: /albert heijn|\bah\b/i, color: '#00A0E2', ink: '#fff', initials: 'AH' },
  { test: /thuisbezorgd/i, color: '#EA580C', ink: '#fff', initials: 'TB' },
  { test: /dhl/i, color: '#FFCC00', ink: '#D40511', initials: 'DHL' },
  { test: /dp world/i, color: '#0033A0', ink: '#fff', initials: 'DP' },
  { test: /starbucks/i, color: '#00704A', ink: '#fff', initials: 'SB' },
  { test: /hema/i, color: '#E30613', ink: '#fff', initials: 'HE' },
  { test: /van der valk/i, color: '#14532D', ink: '#fff', initials: 'VV' },
  { test: /csu/i, color: '#0F766E', ink: '#fff', initials: 'CS' },
  { test: /tempo/i, color: '#7C3AED', ink: '#fff', initials: 'TT' },
];

export function companyBrand(name: string): { color: string; ink: string; initials: string } {
  const hit = BRANDS.find((item) => item.test.test(name));
  if (hit) return { color: hit.color, ink: hit.ink, initials: hit.initials };
  const letters = name.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || 'ES';
  return { color: '#4C1D95', ink: '#fff', initials: letters };
}
