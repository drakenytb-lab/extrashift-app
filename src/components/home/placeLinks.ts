import { Linking } from 'react-native';

export function googleMapsUrl(address: string, mode: 'walk' | 'bike' | 'car' | 'transit' = 'car'): string {
  const travelmode = mode === 'walk' ? 'walking' : mode === 'bike' ? 'bicycling' : mode === 'transit' ? 'transit' : 'driving';
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}&travelmode=${travelmode}`;
}

/** Opens the Google Maps app when it is installed, otherwise the web directions. */
export async function openGoogleMaps(address: string, mode: 'walk' | 'bike' | 'car' | 'transit' = 'car'): Promise<void> {
  const web = googleMapsUrl(address, mode);
  const appMode = mode === 'walk' ? 'walking' : mode === 'bike' ? 'bicycling' : mode === 'transit' ? 'transit' : 'driving';
  const app = `comgooglemaps://?daddr=${encodeURIComponent(address)}&directionsmode=${appMode}`;
  try {
    const can = await Linking.canOpenURL(app);
    await Linking.openURL(can ? app : web);
  } catch {
    await Linking.openURL(web).catch(() => {});
  }
}

/** 9292 universal link: the app opens when it is installed, otherwise 9292.nl. */
export function open9292(address: string): void {
  const url = `https://9292.nl/reisadvies/van-naar?naar=${encodeURIComponent(address)}`;
  Linking.openURL(url).catch(() => {});
}
