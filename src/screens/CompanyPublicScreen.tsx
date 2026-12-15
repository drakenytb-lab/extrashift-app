import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { FULL_TIME_JOBS } from '../data/homeCatalog';
import { formatEuro, formatShortDate } from '../i18n';
import { useApp } from '../state/AppContext';
import { BrandLogo } from '../components/home/BrandLogo';
import { ExtraShiftLogo } from '../components/ExtraShiftLogo';
import type { RootStackParamList } from '../navigation/types';

const ABOUT: Record<string, { en: string; nl: string }> = {
  postnl: {
    en: 'PostNL sorts and delivers parcels across the Netherlands. Shifts are at the Tilburg hub, with safety shoes and a short briefing at the gate.',
    nl: 'PostNL sorteert en bezorgt pakketten in heel Nederland. Shifts zijn in de hub in Tilburg, met veiligheidsschoenen en een korte briefing bij de poort.',
  },
  mcdonalds: {
    en: "McDonald's Tilburg runs guest service and kitchen shifts. You get a meal during the break and a uniform on site.",
    nl: "McDonald's Tilburg draait shifts in de bediening en de keuken. Je krijgt een maaltijd in de pauze en een uniform ter plekke.",
  },
  starbucks: {
    en: 'Starbucks hires baristas for busy morning and afternoon rushes. Coffee training is given at the start of the shift.',
    nl: 'Starbucks zoekt barista’s voor drukke ochtend- en middagshifts. De koffietraining krijg je aan het begin van de shift.',
  },
  thuis: {
    en: 'Thuisbezorgd.nl connects restaurants with couriers. Shifts are short, paid by the hour, and start from the local hub.',
    nl: 'Thuisbezorgd.nl koppelt restaurants aan bezorgers. Shifts zijn kort, per uur betaald, en starten vanuit de lokale hub.',
  },
};

function aboutFor(name: string, language: string): string {
  const key = name.toLowerCase();
  const entry = Object.entries(ABOUT).find(([id]) => key.includes(id));
  if (!entry) {
    return language === 'nl'
      ? `${name} plaatst extra shifts via Extra Shift. Je werkt voor het bedrijf of het bureau op het contract.`
      : `${name} posts extra shifts through Extra Shift. You work for the company or the agency named on the contract.`;
  }
  return language === 'nl' ? entry[1].nl : entry[1].en;
}

export const CompanyPublicScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'CompanyPublic'>>();
  const { state } = useApp();
  const name = route.params.companyName;
  const nl = state.language === 'nl';

  const matching = useMemo(
    () => state.shifts.filter((shift) => {
      const company = shift.companyName.toLowerCase();
      const wanted = name.toLowerCase();
      return company === wanted || company.includes(wanted.slice(0, 6)) || wanted.includes(company.slice(0, 6));
    }),
    [state.shifts, name]
  );
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const shifts = useMemo(
    () => matching
      .filter((shift) => shift.dateISO >= todayISO && shift.spotsLeft > 0)
      .slice()
      .sort((a, b) => a.dateISO.localeCompare(b.dateISO) || a.startTime.localeCompare(b.startTime))
      .slice(0, 6),
    [matching, todayISO]
  );
  const rated = state.applications.filter(
    (app) => typeof app.workerRating === 'number' && matching.some((shift) => shift.id === app.shiftId)
  );
  const rating = rated.length
    ? rated.reduce((sum, app) => sum + (app.workerRating || 0), 0) / rated.length
    : 0;
  const sample = matching[0];
  const jobs = FULL_TIME_JOBS.filter((job) => job.company.toLowerCase().includes(name.toLowerCase().slice(0, 6)) || job.company === name);

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <LinearGradient colors={['#4C1D95', '#7C3AED']} style={styles.cover}>
          <SafeAreaView edges={['top']}>
            <Pressable onPress={() => navigation.goBack()} hitSlop={8} style={styles.back}>
              <Ionicons name="arrow-back" size={20} color="#15131F" />
            </Pressable>
          </SafeAreaView>
          <View style={styles.coverMark} pointerEvents="none">
            <ExtraShiftLogo variant="dark" size="md" showWordmark={false} />
          </View>
          <View style={styles.logoWrap}>
            <BrandLogo name={name} size={64} />
          </View>
        </LinearGradient>
        <View style={styles.body}>
          <Text style={styles.name}>{name}</Text>
          <View style={styles.factRow}>
            {rating > 0 ? (
              <View style={styles.fact}>
                <Ionicons name="star" size={14} color="#F5C400" />
                <Text style={styles.factText}>{rating.toFixed(1)}</Text>
              </View>
            ) : null}
            <View style={styles.fact}>
              <Ionicons name="location" size={14} color="#7C3AED" />
              <Text style={styles.factText}>{sample?.city || 'Tilburg'}</Text>
            </View>
            <View style={styles.fact}>
              <Ionicons name="briefcase" size={14} color="#7C3AED" />
              <Text style={styles.factText}>{shifts.length + jobs.length} {nl ? 'open' : 'open'}</Text>
            </View>
          </View>
          <Text style={styles.about}>{aboutFor(name, state.language)}</Text>
          <Text style={styles.section}>{nl ? 'Open shifts' : 'Open shifts'}</Text>
          {shifts.length === 0 && jobs.length === 0 ? (
            <Text style={styles.empty}>{nl ? 'Nu niets open.' : 'Nothing open right now.'}</Text>
          ) : null}
          {shifts.map((shift) => (
            <Pressable key={shift.id} onPress={() => navigation.navigate('HomeShift', { shiftId: shift.id })} style={styles.card}>
              <BrandLogo name={shift.companyName} size={42} />
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{shift.title[state.language]}</Text>
                <Text style={styles.cardMeta}>
                  {formatShortDate(shift.dateISO, state.language)} · {shift.startTime}–{shift.endTime}
                </Text>
                <Text style={styles.cardMeta}>{shift.city} · {shift.distanceKm.toFixed(1).replace('.', ',')} km</Text>
              </View>
              <Text style={styles.pay}>{formatEuro(shift.hourlyRate)}/h</Text>
            </Pressable>
          ))}
          {jobs.map((job) => (
            <Pressable key={job.id} onPress={() => navigation.navigate('FullTimeDetail', { jobId: job.id })} style={styles.card}>
              <BrandLogo name={job.company} size={42} />
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{job.title}</Text>
                <Text style={styles.cardMeta}>{nl ? 'Vast' : 'Full-time'} · {job.city}</Text>
              </View>
              <Text style={styles.pay}>{formatEuro(job.salaryMonth)}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F7F5FB' },
  cover: { height: 168, paddingHorizontal: 16 },
  back: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    marginTop: 8,
  },
  coverMark: { position: 'absolute', right: 24, bottom: 28, opacity: 0.9 },
  logoWrap: {
    position: 'absolute',
    left: 20,
    bottom: -28,
    width: 84,
    height: 84,
    borderRadius: 24,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#15131F',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  body: { paddingHorizontal: 20, paddingTop: 40, gap: 10 },
  name: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 28, letterSpacing: -0.6, color: '#15131F' },
  factRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fff',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  factText: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 13, color: '#15131F' },
  about: { fontFamily: 'PlusJakartaSans_500Medium', fontSize: 15, lineHeight: 22, color: '#3A3748', marginTop: 4 },
  section: { marginTop: 8, fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 18, color: '#15131F' },
  empty: { fontFamily: 'PlusJakartaSans_500Medium', color: '#6B6880' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EFEBF8',
  },
  cardTitle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: '#15131F' },
  cardMeta: { marginTop: 2, fontFamily: 'PlusJakartaSans_500Medium', fontSize: 12, color: '#6B6880' },
  pay: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 16, color: '#5B21B6' },
});
