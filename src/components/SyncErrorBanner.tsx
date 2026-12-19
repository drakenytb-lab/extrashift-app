import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state/AppContext';

export const SyncErrorBanner: React.FC = () => {
  const { syncError, clearSyncError } = useApp();
  const insets = useSafeAreaInsets();
  if (!syncError) return null;
  return (
    <View style={[styles.bar, { paddingTop: Math.max(insets.top, 8) }]}>
      <Text style={styles.text}>{syncError}</Text>
      <Pressable onPress={clearSyncError} hitSlop={8} accessibilityRole="button" accessibilityLabel="Dismiss">
        <Text style={styles.dismiss}>OK</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    backgroundColor: '#9F1239',
    paddingHorizontal: 14,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  text: {
    flex: 1,
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    lineHeight: 16,
  },
  dismiss: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12,
  },
});
