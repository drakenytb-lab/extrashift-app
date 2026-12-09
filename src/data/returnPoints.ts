/**
 * DEMO DATA ONLY. Example deposit-return (statiegeld) machines at popular
 * Dutch supermarket chains. These are NOT real locations or distances.
 */
export interface ReturnPoint {
  id: string;
  chain: string;
  emoji: string;
  distanceKm: number;
}

const CHAINS: Array<{ chain: string; emoji: string }> = [
  { chain: 'Albert Heijn', emoji: '🛒' },
  { chain: 'Jumbo', emoji: '🟡' },
  { chain: 'Lidl', emoji: '🔵' },
  { chain: 'Plus', emoji: '🟢' },
  { chain: 'Aldi', emoji: '🔷' },
];

export function getExampleReturnPoints(city: string): ReturnPoint[] {
  let seed = 0;
  for (const ch of city) seed = (seed * 31 + ch.charCodeAt(0)) % 997;
  return CHAINS.map((c, i) => ({
    id: c.chain,
    chain: c.chain,
    emoji: c.emoji,
    distanceKm: Number((0.4 + i * 0.5 + ((seed + i * 7) % 5) * 0.1).toFixed(1)),
  })).sort((a, b) => a.distanceKm - b.distanceKm);
}
