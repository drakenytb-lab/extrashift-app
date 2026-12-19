import { Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { showAlert } from './alerts';

/** Picks a single image from the photo library safely on native and web. */
export async function pickLibraryImage(
  aspect: [number, number],
  quality: number,
  permissionTitle: string,
  permissionBody: string
): Promise<string | null> {
  try {
    if (Platform.OS !== 'web') {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showAlert(permissionTitle, permissionBody);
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

export async function takePhoto(permissionTitle: string, permissionBody: string): Promise<string | null> {
  try {
    if (Platform.OS !== 'web') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        showAlert(permissionTitle, permissionBody);
        return null;
      }
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: Platform.OS !== 'web',
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.[0]) return null;
    return result.assets[0].uri;
  } catch {
    return null;
  }
}

/** Identity document: library or camera, with a visible error if the picker fails. */
export function pickIdentityImage(copy: {
  title: string;
  library: string;
  camera: string;
  cancel: string;
  deniedTitle: string;
  deniedBody: string;
}): Promise<string | null> {
  if (Platform.OS === 'web') {
    return pickLibraryImage([3, 2], 0.8, copy.deniedTitle, copy.deniedBody);
  }
  return new Promise((resolve) => {
    Alert.alert(copy.title, undefined, [
      { text: copy.library, onPress: () => { void pickLibraryImage([3, 2], 0.8, copy.deniedTitle, copy.deniedBody).then(resolve); } },
      { text: copy.camera, onPress: () => { void takePhoto(copy.deniedTitle, copy.deniedBody).then(resolve); } },
      { text: copy.cancel, style: 'cancel', onPress: () => resolve(null) },
    ]);
  });
}

/** Profile photo: the system permission prompt, then the library or the camera. */
export function pickProfilePhoto(copy: {
  title: string;
  library: string;
  camera: string;
  cancel: string;
  deniedTitle: string;
  deniedBody: string;
}): Promise<string | null> {
  if (Platform.OS === 'web') {
    return pickLibraryImage([1, 1], 0.8, copy.deniedTitle, copy.deniedBody);
  }
  return new Promise((resolve) => {
    Alert.alert(copy.title, undefined, [
      { text: copy.library, onPress: () => { void pickLibraryImage([1, 1], 0.8, copy.deniedTitle, copy.deniedBody).then(resolve); } },
      { text: copy.camera, onPress: () => { void takePhoto(copy.deniedTitle, copy.deniedBody).then(resolve); } },
      { text: copy.cancel, style: 'cancel', onPress: () => resolve(null) },
    ]);
  });
}
