import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { toLocalISODate } from '../data/seedShifts';
import { distanceToCityKm, readDeviceLocation } from '../lib/geo';
import { useApp } from '../state/AppContext';
import { LiveMark } from '../components/LiveMark';
import { ShiftCard } from '../components/ShiftCard';
import type { RootStackParamList } from '../navigation/types';
import { theme } from '../theme/tokens';
import { isDemoMode } from '../lib/supabaseClient';
import { shiftsForWorkerBrowse, workerSeesApplication } from '../lib/ownership';

/** Urgent shifts for today, soonest start first. Distance only with permission. */
export const LiveNowScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { state, t, toggleSaveShift } = useApp();
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const todayISO = toLocalISODate(new Date());

  useEffect(() => {
    let active = true;
    readDeviceLocation().then((next) => {
      if (active) setCoords(next);
    });
    return () => {
      active = false;
    };
  }, []);

  const liveShifts = useMemo(
    () =>
      shiftsForWorkerBrowse(state.shifts, isDemoMode)
        .filter((shift) => shift.urgent && shift.dateISO === todayISO && shift.spotsLeft > 0)
        .slice()
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [state.shifts, todayISO]
  );

  return (
    <View style={styles.root}>
      <View style={styles.intro}>
        <LiveMark label={t.market.liveWord} />
        <Text style={styles.title}>{t.market.liveTitle}</Text>
        <Text style={styles.sub}>
          {coords ? t.market.distanceOn : t.market.distanceOff}
        </Text>
      </View>
      <FlatList
        data={liveShifts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>{t.market.liveEmpty}</Text>
            <Text style={styles.emptyBody}>{t.market.liveEmptyBody}</Text>
          </View>
        }
        renderItem={({ item }) => {
          const km = coords ? distanceToCityKm(coords.lat, coords.lng, item.city) : null;
          const application = state.applications.find(
            (app) =>
              app.shiftId === item.id &&
              app.status !== 'cancelled' &&
              workerSeesApplication(app, state.sessionEmail)
          );
          return (
            <View>
              <ShiftCard
                shift={item}
                language={state.language}
                t={t}
                saved={state.savedShiftIds.includes(item.id)}
                applicationStatus={application?.status}
                distanceKmOverride={km ?? undefined}
                hideDistance={km == null}
                onPress={() => navigation.navigate('ShiftDetail', { shiftId: item.id })}
                onToggleSave={() => toggleSaveShift(item.id)}
              />
              <Text style={styles.need}>
                {item.spotsLeft} {t.market.stillNeeded} · {item.city}
              </Text>
            </View>
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.background },
  intro: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
    gap: 8,
  },
  title: {
    fontSize: 28,
    letterSpacing: -0.8,
    color: theme.colors.ink,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  sub: {
    color: theme.colors.inkMuted,
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_500Medium',
    marginBottom: 6,
  },
  list: { paddingBottom: 140, paddingTop: 8 },
  empty: {
    margin: 16,
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    padding: 20,
    gap: 6,
  },
  emptyTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    color: theme.colors.ink,
  },
  emptyBody: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: theme.colors.inkSecondary,
    lineHeight: 20,
  },
  need: {
    marginTop: -8,
    marginBottom: 14,
    marginHorizontal: 28,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
    fontSize: 13,
  },
});
