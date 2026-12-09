export interface DutchCity {
  name: string;
  lat: number;
  lng: number;
}

export const DUTCH_CITIES: DutchCity[] = [
  { name: 'Amsterdam', lat: 52.3676, lng: 4.9041 },
  { name: 'Rotterdam', lat: 51.9244, lng: 4.4777 },
  { name: 'Utrecht', lat: 52.0907, lng: 5.1214 },
  { name: 'Tilburg', lat: 51.5606, lng: 5.0919 },
  { name: 'Eindhoven', lat: 51.4416, lng: 5.4697 },
  { name: 'Den Haag', lat: 52.0705, lng: 4.3007 },
  { name: 'Breda', lat: 51.5719, lng: 4.7683 },
  { name: 'Haarlem', lat: 52.3874, lng: 4.6462 },
  { name: 'Almere', lat: 52.3508, lng: 5.2647 },
  { name: 'Schiphol', lat: 52.3105, lng: 4.7683 },
  { name: 'Nijmegen', lat: 51.8126, lng: 5.8372 },
  { name: 'Arnhem', lat: 51.9851, lng: 5.8987 },
  { name: "'s-Hertogenbosch", lat: 51.6978, lng: 5.3037 },
  { name: 'Leiden', lat: 52.1601, lng: 4.497 },
  { name: 'Groningen', lat: 53.2194, lng: 6.5665 },
  { name: 'Zwolle', lat: 52.5168, lng: 6.083 },
  { name: 'Maastricht', lat: 50.8514, lng: 5.691 },
  { name: 'Enschede', lat: 52.2215, lng: 6.8937 },
];

export const RADIUS_OPTIONS = [10, 25, 50, 75, 100, 0] as const;

const CITY_MAP = new Map<string, DutchCity>(
  DUTCH_CITIES.map((c) => [c.name.toLowerCase(), c])
);

function findCity(name: string): DutchCity | undefined {
  const clean = name.trim().toLowerCase();
  if (!clean) return undefined;
  const exact = CITY_MAP.get(clean);
  if (exact) return exact;
  if (clean === 'den bosch') return CITY_MAP.get("'s-hertogenbosch");
  if (clean === 'the hague') return CITY_MAP.get('den haag');
  for (const [key, city] of CITY_MAP.entries()) {
    if (clean.includes(key) || key.includes(clean)) {
      return city;
    }
  }
  return undefined;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function calculateDistanceKm(
  fromCity: string,
  toCity: string,
  fallbackIntraKm = 4.2
): number {
  const from = findCity(fromCity);
  const to = findCity(toCity);
  if (!from || !to) {
    return fallbackIntraKm;
  }
  if (from.name === to.name) {
    return fallbackIntraKm;
  }

  const R = 6371; // Earth radius km
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(from.lat)) *
      Math.cos(toRad(to.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}
