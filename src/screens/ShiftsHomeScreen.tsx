import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { LiveNowScreen } from './LiveNowScreen';
import { ScheduleScreen } from './ScheduleScreen';
import { ShiftsScreen } from './ShiftsScreen';
import { useApp } from '../state/AppContext';
import type { MainTabParamList, ShiftsSegment } from '../navigation/types';
import { theme } from '../theme/tokens';
import { hapticSelection } from '../utils/haptics';

/** One Shifts tab: find work, live shifts, or your own shifts. */
export const ShiftsHomeScreen: React.FC = () => {
  const route = useRoute<RouteProp<MainTabParamList, 'Shifts'>>();
  const { t } = useApp();
  const [segment, setSegment] = useState<ShiftsSegment>('find');

  useEffect(() => {
    if (route.params?.segment) setSegment(route.params.segment);
  }, [route.params?.segment]);

  const showMoney = liveTabShowsEmoji();
  const items: Array<{ key: ShiftsSegment; label: string }> = [
    { key: 'find', label: t.market.findTab },
    { key: 'live', label: t.market.liveTab },
    { key: 'booked', label: t.market.bookedTab },
  ];

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.top}>
        <View style={styles.toggle}>
          {items.map((item) => {
            const active = segment === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => {
                  hapticSelection();
                  setSegment(item.key);
                }}
                style={[styles.seg, active && styles.segActive]}
              >
                <View style={[styles.segInner, item.key === 'live' && styles.liveInner]}>
                  {item.key === 'live' ? <View style={styles.liveDot} /> : null}
                  <Text style={[styles.segText, active && styles.segTextActive, item.key === 'live' && styles.liveText]}>
                    {item.key === 'live' ? t.market.liveWord : item.label}
                  </Text>
                  {item.key === 'live' && showMoney ? <Text style={styles.liveEmoji}>💰</Text> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>
      {segment === 'find' ? <ShiftsScreen /> : segment === 'live' ? <LiveNowScreen /> : <ScheduleScreen />}
    </View>
  );
};

function liveTabShowsEmoji(): boolean {
  if (typeof window === 'undefined') return true;
  return new URLSearchParams(window.location.search).get('tabEmoji') !== '0';
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.background },
  top: {
    backgroundColor: theme.colors.background,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: 6,
    paddingBottom: 4,
  },
  toggle: {
    flexDirection: 'row',
    backgroundColor: '#EDEDF0',
    borderRadius: 16,
    padding: 3,
    gap: 6,
  },
  seg: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, borderRadius: 13 },
  segActive: {
    backgroundColor: theme.colors.surface,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  segInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveInner: { gap: 8 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#E11D48' },
  liveEmoji: { fontSize: 15, marginLeft: 2 },
  liveText: { color: '#E11D48' },
  segText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkMuted,
  },
  segTextActive: { color: theme.colors.ink },
});
