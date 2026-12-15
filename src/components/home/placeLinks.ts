import { Linking } from 'react-native';

export function googleMapsUrl(address: string, mode: 'walk' | 'bike' | 'car' | 'transit' = 'car'): string {
  const travelmode = mode === 'walk' ? 'walking' : mode === 'bike' ? 'bicycling' : mode === 'transit' ? 'transit' : 'driving';
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}&travelmode=${travelmode}`;
}

/**
 * Opens Google Maps directions in the browser. On iPhone, https://www.google.com/maps
 * hands off to the Google Maps app when it is installed, without a canOpenURL prompt.
 */
export function openGoogleMaps(address: string, mode: 'walk' | 'bike' | 'car' | 'transit' = 'car'): void {
  const web = googleMapsUrl(address, mode);
  Linking.openURL(web).catch(() => {});
}

/** 9292 universal link: the app opens when it is installed, otherwise 9292.nl. */
export function open9292(address: string): void {
  const url = `https://9292.nl/reisadvies/van-naar?naar=${encodeURIComponent(address)}`;
  Linking.openURL(url).catch(() => {});
}
