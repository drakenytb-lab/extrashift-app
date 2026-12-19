import { Linking } from 'react-native';
import { showConfirm } from '../../utils/alerts';

export function googleMapsUrl(address: string, mode: 'walk' | 'bike' | 'car' | 'transit' = 'car'): string {
  const travelmode = mode === 'walk' ? 'walking' : mode === 'bike' ? 'bicycling' : mode === 'transit' ? 'transit' : 'driving';
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}&travelmode=${travelmode}`;
}

function isCancelError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return /cancel|cancelled|canceled|user denied|not able to open/i.test(message);
}

/** Opens the Google Maps app when it is installed, otherwise the web directions. */
export async function openGoogleMaps(address: string, mode: 'walk' | 'bike' | 'car' | 'transit' = 'car'): Promise<void> {
  const web = googleMapsUrl(address, mode);
  const appMode = mode === 'walk' ? 'walking' : mode === 'bike' ? 'bicycling' : mode === 'transit' ? 'transit' : 'driving';
  const app = `comgooglemaps://?daddr=${encodeURIComponent(address)}&directionsmode=${appMode}`;
  try {
    const can = await Linking.canOpenURL(app);
    if (!can) {
      await Linking.openURL(web);
      return;
    }
    await Linking.openURL(app);
  } catch (error) {
    // iOS shows "Open in Google Maps?" — Cancel must never fall through to the web map.
    if (isCancelError(error)) return;
  }
}

/** Ask first. Cancel only dismisses the prompt. */
export function confirmOpenGoogleMaps(
  address: string,
  mode: 'walk' | 'bike' | 'car' | 'transit',
  language: string
): void {
  const nl = language === 'nl';
  showConfirm(
    nl ? 'Open in Google Maps' : 'Open in Google Maps',
    address,
    nl ? 'Open' : 'Open',
    nl ? 'Annuleren' : 'Cancel',
    () => {
      void openGoogleMaps(address, mode);
    }
  );
}

/** 9292 universal link: the app opens when it is installed, otherwise 9292.nl. */
export function open9292(address: string): void {
  const url = `https://9292.nl/reisadvies/van-naar?naar=${encodeURIComponent(address)}`;
  Linking.openURL(url).catch(() => {});
}
