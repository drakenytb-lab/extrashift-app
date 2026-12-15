import { Linking, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { showConfirm } from './alerts';

/** Picks a single image from the photo library safely on native and web. */
export async function pickLibraryImage(
  aspect: [number, number],
  quality: number,
  permissionTitle: string,
  permissionBody: string
): Promise<string | null> {
  try {
    if (Platform.OS !== 'web') {
      const current = await ImagePicker.getMediaLibraryPermissionsAsync();
      const perm = current.granted || !current.canAskAgain
        ? current
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showConfirm(
          permissionTitle,
          permissionBody,
          'Open Settings',
          'Not now',
          () => {
            Linking.openSettings().catch(() => {});
          }
        );
        return null;
      }
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: Platform.OS !== 'web',
      aspect,
      quality,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    return result.assets[0].uri;
  } catch {
    return null;
  }
}
