import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { ScheduleScreen } from './ScheduleScreen';
import { ShiftsScreen } from './ShiftsScreen';
import type { MainTabParamList, ShiftsSegment } from '../navigation/types';
import { theme } from '../theme/tokens';
import { hapticSelection } from '../utils/haptics';

/** One "Shifts" tab: find shifts, or see your booked / saved shifts. */
export const ShiftsHomeScreen: React.FC = () => {
  const route = useRoute<RouteProp<MainTabParamList, 'Shifts'>>();
  const [segment, setSegment] = useState<ShiftsSegment>('find');

  useEffect(() => {
    if (route.params?.segment) setSegment(route.params.segment);
  }, [route.params?.segment]);

  const items: Array<{ key: ShiftsSegment; label: string }> = [
    { key: 'find', label: '🔎 Find shifts' },
    { key: 'booked', label: '📅 My shifts' },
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
                <Text style={[styles.segText, active && styles.segTextActive]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>
      {segment === 'find' ? <ShiftsScreen /> : <ScheduleScreen />}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.background },
  top: { backgroundColor: theme.colors.background, paddingHorizontal: theme.spacing.lg, paddingTop: 6, paddingBottom: 4 },
  toggle: {
    flexDirection: 'row',
    backgroundColor: '#EDEDF0',
    borderRadius: 16,
    padding: 3,
  },
  seg: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 11 },
  segActive: { backgroundColor: theme.colors.surface, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  segText: { fontSize: 13, fontFamily: 'PlusJakartaSans_700Bold', color: theme.colors.inkMuted, letterSpacing: 0 },
  segTextActive: { color: theme.colors.ink },
});
