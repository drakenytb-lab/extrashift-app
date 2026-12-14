import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { isPreLaunch } from '../config/preLaunch';
import { isDemoMode } from '../lib/supabaseClient';
import { useApp } from '../state/AppContext';
import { theme } from '../theme/tokens';

/** Preview notice while the app is not live, or the local-only banner when keys are missing. */
export const DemoModeBanner: React.FC = () => {
  const { t, syncError, clearSyncError } = useApp();
  if (syncError) {
    return (
      <View style={styles.errorBar}>
        <Text style={styles.errorKicker}>Supabase</Text>
        <Text style={styles.errorBody} onPress={clearSyncError}>
          {syncError}
        </Text>
      </View>
    );
  }
  if (isPreLaunch) {
    return (
      <View style={styles.bar} accessibilityRole="summary">
        <View style={styles.kickerPill}>
          <Text style={styles.kicker}>{t.market.preLaunchBanner}</Text>
        </View>
        <Text style={styles.body}>{t.market.preLaunchBannerBody}</Text>
      </View>
    );
  }
  if (!isDemoMode) return null;
  return (
    <View style={styles.bar}>
      <Text style={styles.kickerPlain}>{t.market.demoBanner}</Text>
      <Text style={styles.body}>{t.market.demoBannerBody}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    backgroundColor: theme.colors.deep,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 6,
  },
  kickerPill: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  kicker: {
    color: theme.colors.white,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    letterSpacing: 0.6,
  },
  kickerPlain: {
    color: theme.colors.white,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    letterSpacing: 0.6,
  },
  body: {
    color: '#E4E4E7',
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
    lineHeight: 18,
  },
  errorBar: {
    backgroundColor: '#9F1239',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 2,
  },
  errorKicker: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    letterSpacing: 0.6,
  },
  errorBody: {
    color: '#D4D4D8',
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    lineHeight: 16,
  },
});
