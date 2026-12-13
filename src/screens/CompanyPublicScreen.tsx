import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { FULL_TIME_JOBS } from '../data/homeCatalog';
import { formatEuro, formatShortDate } from '../i18n';
import { isDemoMode } from '../lib/supabaseClient';
import { shiftsForWorkerBrowse } from '../lib/ownership';
import { useApp } from '../state/AppContext';
import { CompanyLogo } from '../components/CompanyLogo';
import type { RootStackParamList } from '../navigation/types';
import { theme } from '../theme/tokens';

export const CompanyPublicScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'CompanyPublic'>>();
  const { state, t } = useApp();
  const name = route.params.companyName;

  const shifts = useMemo(
    () =>
      shiftsForWorkerBrowse(state.shifts, isDemoMode)
        .filter((shift) => shift.companyName === name)
        .slice()
        .sort((a, b) => a.dateISO.localeCompare(b.dateISO) || a.startTime.localeCompare(b.startTime)),
    [state.shifts, name]
  );
  const sample = shifts[0];

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.bar}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8} style={styles.back}>
          <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
        </Pressable>
      </SafeAreaView>
      <ScrollView contentContainerStyle={styles.body}>
        <CompanyLogo
          name={name}
          initials={sample?.companyInitials || name.slice(0, 2)}
          color={sample?.companyColor || theme.colors.primary}
          size={64}
          borderRadius={20}
          borderWidth={0}
        />
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.meta}>
          {sample?.city || '—'}
          {sample ? ` · ${sample.companyRating.toFixed(1)} ★` : ''}
        </Text>
        <Text style={styles.about}>
          {sample?.summary[state.language] || t.market.companyAbout}
        </Text>
        <Text style={styles.section}>Open now</Text>
        {shifts.length === 0 && FULL_TIME_JOBS.every((job) => job.company !== name) ? (
          <Text style={styles.about}>Nothing else open right now.</Text>
        ) : null}
        {shifts.map((shift) => (
          <Pressable
            key={shift.id}
            onPress={() => navigation.navigate('ShiftDetail', { shiftId: shift.id })}
            style={styles.row}
          >
            <View style={styles.rowText}>
              <Text style={styles.rowTitle} numberOfLines={1}>
                {shift.title[state.language]}
              </Text>
              <Text style={styles.rowMeta}>
                {formatShortDate(shift.dateISO, state.language)} · {shift.startTime}–{shift.endTime} · {shift.city}
              </Text>
            </View>
            <Text style={styles.rowPay}>{formatEuro(shift.hourlyRate)}</Text>
          </Pressable>
        ))}
        {FULL_TIME_JOBS.filter((job) => job.company === name).map((job) => (
          <Pressable key={job.id} onPress={() => navigation.navigate('FullTimeDetail', { jobId: job.id })} style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>{job.title}</Text>
              <Text style={styles.rowMeta}>Full-time · {job.city}</Text>
            </View>
            <Text style={styles.rowPay}>{formatEuro(job.salaryMonth)}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.background },
  bar: { paddingHorizontal: 16, paddingBottom: 4 },
  back: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
  },
  body: { padding: 20, paddingBottom: 48, gap: 8 },
  name: {
    marginTop: 12,
    fontSize: 28,
    letterSpacing: -0.8,
    color: theme.colors.ink,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  meta: { fontSize: 14, color: theme.colors.inkMuted, fontFamily: 'PlusJakartaSans_500Medium' },
  about: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.inkSecondary,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  section: {
    marginTop: 18,
    fontSize: 13,
    color: theme.colors.inkMuted,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: theme.colors.surface,
    borderRadius: 18,
    padding: 14,
    ...theme.shadow.soft,
  },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 15, color: theme.colors.ink, fontFamily: 'PlusJakartaSans_700Bold' },
  rowMeta: { fontSize: 12, color: theme.colors.inkMuted, fontFamily: 'PlusJakartaSans_500Medium' },
  rowPay: {
    fontSize: 18,
    color: theme.colors.ink,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontVariant: ['tabular-nums'],
  },
});
