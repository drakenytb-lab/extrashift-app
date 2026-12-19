import React from 'react';
import { Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_800ExtraBold_Italic,
} from '@expo-google-fonts/poppins';
import { AppProvider } from './src/state/AppContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { applyShotUrl } from './src/shot/iosShot';
import { applyE2eMode } from './src/e2e/launch';
import { E2eBootstrap } from './src/e2e/E2eBootstrap';
import { AppLoading } from './src/components/AppLoading';
import { SyncErrorBanner } from './src/components/SyncErrorBanner';

// Default font for any text without an explicit family.
function applyDefaultFont(Component: unknown) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const C = Component as { render?: (props: any, ref: any) => unknown };
  const original = C.render;
  if (typeof original !== 'function' || (C as { __jakarta?: boolean }).__jakarta) return;
  (C as { __jakarta?: boolean }).__jakarta = true;
  C.render = function patched(this: unknown, props: { style?: unknown }, ref: unknown) {
    return original.call(this, { ...props, style: [{ fontFamily: 'PlusJakartaSans_500Medium', letterSpacing: 0 }, props.style] }, ref);
  };
}
applyDefaultFont(Text);
applyDefaultFont(TextInput);

export default function App({ shot, e2e }: { shot?: string; e2e?: string }) {
  if (shot) applyShotUrl(`extrashift://shot?${shot}`);
  if (e2e) applyE2eMode(e2e);
  if (!shot && typeof window !== 'undefined' && window.location?.search.includes('screen=')) {
    applyShotUrl(`extrashift://shot?${window.location.search.slice(1)}`);
  }
  const [loaded] = useFonts({
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold_Italic,
  });
  if (!loaded) return <AppLoading />;
  return (
    <SafeAreaProvider>
      <AppProvider>
        <E2eBootstrap />
        <StatusBar style="dark" />
        <View style={{ flex: 1, backgroundColor: '#F4F6F8' }}>
          <SyncErrorBanner />
          <RootNavigator />
        </View>
      </AppProvider>
    </SafeAreaProvider>
  );
}
