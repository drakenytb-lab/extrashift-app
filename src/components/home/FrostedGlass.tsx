import React from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';

/** Light frosted glass. Android has no live blur here, so it falls back to milky white. */
export function FrostedGlass({
  style,
  children,
}: {
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}) {
  return (
    <View style={[styles.clip, style]}>
      {Platform.OS === 'ios' ? (
        <BlurView tint="systemChromeMaterialLight" intensity={72} style={StyleSheet.absoluteFill} />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.androidFill]} />
      )}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.wash]} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  wash: { backgroundColor: 'rgba(255,255,255,0.62)' },
  androidFill: { backgroundColor: 'rgba(255,255,255,0.88)' },
});
