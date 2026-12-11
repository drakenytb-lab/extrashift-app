export interface GeoPoint {
  lat: number;
  lng: number;
}

let lastNominatimAt = 0;

/**
 * Free OpenStreetMap geocoder. Nominatim asks for a identifying User-Agent
 * and at most one request per second.
 */
export async function geocodeAddress(query: string): Promise<GeoPoint | null> {
  const clean = query.trim();
  if (clean.length < 5) return null;
  const wait = Math.max(0, 1100 - (Date.now() - lastNominatimAt));
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  lastNominatimAt = Date.now();
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(clean)}`;
  try {
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'ExtraShift/1.0 (https://extrashifts.nl)',
      },
    });
    if (!response.ok) return null;
    const rows = (await response.json()) as Array<{ lat?: string; lon?: string }>;
    const first = rows[0];
    const lat = Number(first?.lat);
    const lng = Number(first?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng };
  } catch {
    return null;
  }
}
