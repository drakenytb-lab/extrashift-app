import { DUTCH_CITIES } from '../data/dutchCities';

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function distanceKmBetween(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number
): number {
  const R = 6371;
  const dLat = toRad(toLat - fromLat);
  const dLng = toRad(toLng - fromLng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(fromLat)) * Math.cos(toRad(toLat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

export function cityCenter(city: string): { lat: number; lng: number } | null {
  const clean = city.trim().toLowerCase();
  if (!clean) return null;
  const match =
    DUTCH_CITIES.find((item) => item.name.toLowerCase() === clean) ||
    DUTCH_CITIES.find(
      (item) => clean.includes(item.name.toLowerCase()) || item.name.toLowerCase().includes(clean)
    );
  if (!match) return null;
  return { lat: match.lat, lng: match.lng };
}

export function distanceFromCityToPoint(city: string, lat: number, lng: number): number | null {
  const clean = city.trim().toLowerCase();
  const match =
    DUTCH_CITIES.find((item) => item.name.toLowerCase() === clean) ||
    DUTCH_CITIES.find(
      (item) => clean.includes(item.name.toLowerCase()) || item.name.toLowerCase().includes(clean)
    );
  if (!match) return null;
  return distanceKmBetween(match.lat, match.lng, lat, lng);
}

export function distanceToCityKm(
  lat: number,
  lng: number,
  city: string
): number | null {
  const clean = city.trim().toLowerCase();
  const match =
    DUTCH_CITIES.find((item) => item.name.toLowerCase() === clean) ||
    DUTCH_CITIES.find(
      (item) => clean.includes(item.name.toLowerCase()) || item.name.toLowerCase().includes(clean)
    );
  if (!match) return null;
  return distanceKmBetween(lat, lng, match.lat, match.lng);
}

export function readDeviceLocation(): Promise<{ lat: number; lng: number } | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 120000 }
    );
  });
}
