import React, { useMemo } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { FULL_TIME_JOBS } from '../data/homeCatalog';
import { companyCover } from '../data/companyCovers';
import { isDemoMode } from '../lib/supabaseClient';
import { formatEuro, formatShortDate } from '../i18n';
import { translateShiftTitle } from '../i18n/shiftCopy';
import { useApp } from '../state/AppContext';
import { BrandLogo, brandKey } from '../components/home/BrandLogo';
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
  const insets = useSafeAreaInsets();
  const heroHeight = 188 + insets.top;

  const matching = useMemo(
    () => state.shifts.filter((shift) => {
      const company = shift.companyName.toLowerCase();
      const wanted = name.toLowerCase();
      return company === wanted || company.includes(wanted.slice(0, 6)) || wanted.includes(company.slice(0, 6));
    }),
    [state.shifts, name]
  );
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Amsterdam' });
  const nowHM = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Amsterdam' });
  const shifts = useMemo(
    () => matching
      .filter((shift) => shift.spotsLeft > 0 && (shift.dateISO > today || (shift.dateISO === today && shift.endTime > nowHM)))
      .slice()
      .sort((a, b) => a.dateISO.localeCompare(b.dateISO) || a.startTime.localeCompare(b.startTime))
      .slice(0, 4),
    [matching, today, nowHM]
  );
  const sample = matching[0];
  const jobs = (isDemoMode ? FULL_TIME_JOBS : []).filter((job) => job.company.toLowerCase().includes(name.toLowerCase().slice(0, 6)) || job.company === name);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: heroHeight, backgroundColor: '#3B0764' }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} bounces={false} overScrollMode="never">
        <View style={[styles.coverWrap, { height: heroHeight }]}>
          <View style={[styles.cover, { height: heroHeight }]}>
            <Image source={companyCover(name)} style={styles.coverImage} resizeMode="cover" />
            <LinearGradient colors={['rgba(12,10,18,0.18)', 'rgba(12,10,18,0.55)']} style={StyleSheet.absoluteFill} />
            <Pressable onPress={() => navigation.goBack()} hitSlop={8} style={({ pressed }) => [styles.back, { marginTop: insets.top + 8 }, pressed && { opacity: 0.75 }]}>
              <Ionicons name="arrow-back" size={20} color="#15131F" />
            </Pressable>
          </View>
          <View style={styles.logoWrap}>
            {brandKey(name) === 'other' ? <ExtraShiftLogo variant="light" size="md" showWordmark={false} /> : <BrandLogo name={name} size={52} />}
          </View>
        </View>
        <View style={styles.body}>
          <Text style={styles.name}>{name}</Text>
          <View style={styles.factRow}>
            {sample && sample.reviewCount > 0 ? (
            <View style={styles.fact}>
              <Ionicons name="star" size={14} color="#F5C400" />
              <Text style={styles.factText}>{sample.companyRating.toFixed(1)}</Text>
            </View>
            ) : null}
            <View style={styles.fact}>
              <Ionicons name="location" size={14} color="#7C3AED" />
              <Text style={styles.factText}>{sample?.city || 'Tilburg'}</Text>
            </View>
            <View style={styles.fact}>
              <Ionicons name="briefcase" size={14} color="#7C3AED" />
              <Text style={styles.factText}>{shifts.length} {nl ? 'open' : 'open'}</Text>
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
                <Text style={styles.cardTitle} numberOfLines={2}>{translateShiftTitle(shift.title[state.language] || shift.title.en, state.language)}</Text>
                <Text style={styles.cardMeta}>
                  {formatShortDate(shift.dateISO, state.language)} · {shift.startTime}–{shift.endTime}
                </Text>
                <Text style={styles.cardMeta}>{shift.city} · {shift.distanceKm.toFixed(1).replace('.', ',')} km</Text>
              </View>
              <Text style={styles.pay} numberOfLines={1}>{formatEuro(shift.hourlyRate)}{nl ? '/u' : '/h'}</Text>
            </Pressable>
          ))}
          {jobs.map((job) => (
            <Pressable key={job.id} onPress={() => navigation.navigate('FullTimeDetail', { jobId: job.id })} style={styles.card}>
              <BrandLogo name={job.company} size={42} />
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{translateShiftTitle(job.title, state.language)}</Text>
                <Text style={styles.cardMeta}>{nl ? 'Vast' : 'Full-time'} · {job.city}</Text>
              </View>
              <Text style={styles.pay} numberOfLines={1}>{formatEuro(job.salaryMonth)}{nl ? '/mnd' : '/mo'}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F7F5FB' },
  coverWrap: { overflow: 'visible', zIndex: 2, width: '100%' },
  cover: { overflow: 'hidden', backgroundColor: '#3B0764', width: '100%' },
  coverImage: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  coverMark: { position: 'absolute', right: 18, bottom: 18, opacity: 0.35 },
  back: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    marginLeft: 16,
  },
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
    padding: 10,
    overflow: 'visible',
    zIndex: 10,
    elevation: 8,
    shadowColor: '#15131F',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  body: { paddingHorizontal: 20, paddingTop: 44, paddingBottom: 24, gap: 8 },
  name: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 28, letterSpacing: -0.6, color: '#15131F' },
  factRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderCurve: 'continuous',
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
  cardTitle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 14, lineHeight: 18, color: '#15131F', flexShrink: 1 },
  cardMeta: { marginTop: 2, fontFamily: 'PlusJakartaSans_500Medium', fontSize: 12, color: '#6B6880' },
  pay: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 13, color: '#5B21B6', flexShrink: 0, textAlign: 'right' },
});
