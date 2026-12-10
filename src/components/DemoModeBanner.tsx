import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { isDemoMode } from '../lib/supabaseClient';
import { useApp } from '../state/AppContext';
/** Shown whenever the public Supabase keys are missing. Data stays on this device. */
export const DemoModeBanner: React.FC = () => {
  const { t, syncError, clearSyncError } = useApp();
  if (!isDemoMode && !syncError) return null;
  if (syncError) {
    return (
      <View style={styles.errorBar}>
        <Text style={styles.kicker}>Supabase</Text>
        <Text style={styles.body} onPress={clearSyncError}>
          {syncError}
        </Text>
      </View>
    );
  }
  return (
    <View style={styles.bar}>
      <Text style={styles.kicker}>{t.market.demoBanner}</Text>
      <Text style={styles.body}>{t.market.demoBannerBody}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    backgroundColor: '#111114',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 2,
  },
  kicker: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    letterSpacing: 0.6,
  },
  body: {
    color: '#D4D4D8',
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    lineHeight: 16,
  },
  errorBar: {
    backgroundColor: '#9F1239',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 2,
  },
});
