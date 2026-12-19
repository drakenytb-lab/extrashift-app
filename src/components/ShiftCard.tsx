import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { toLocalISODate } from '../data/seedShifts';
import { formatEuro, formatShortDate, type TranslationSchema } from '../i18n';
import { SECTOR_ICONS } from './SectorChips';
import { theme } from '../theme/tokens';
import type { LanguageCode, Shift, ShiftApplication, ShiftApplicationStatus } from '../types';
import type { RootStackParamList } from '../navigation/types';
import { hapticSelection } from '../utils/haptics';
import { CompanyLogo } from './CompanyLogo';
import { LiveMark } from './LiveMark';

const COVER: Record<string, readonly [string, string]> = {
  logistics: ['#EEF2FF', '#E0E7FF'],
  production: ['#F5F3FF', '#EDE9FE'],
  food: ['#ECFDF5', '#D1FAE5'],
  cleaning: ['#F0FDFA', '#CCFBF1'],
  hospitality: ['#F5F3FF', '#EDE9FE'],
  engineering: ['#EEF2FF', '#E0E7FF'],
  transport: ['#F8FAFC', '#E2E8F0'],
};

interface ShiftCardProps {
  shift: Shift;
  language: LanguageCode;
  t: TranslationSchema;
  saved: boolean;
  applicationStatus?: ShiftApplicationStatus;
  applicationOutcome?: ShiftApplication['outcome'];
  distanceKmOverride?: number;
  hideDistance?: boolean;
  onPress: () => void;
  onToggleSave: () => void;
}

export const ShiftCard: React.FC<ShiftCardProps> = ({
  shift,
  language,
  t,
  saved,
  applicationStatus,
  applicationOutcome,
  onPress,
  onToggleSave,
}) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isLive = Boolean(shift.urgent) && shift.dateISO === toLocalISODate(new Date());
  const applied = Boolean(applicationStatus && applicationStatus !== 'cancelled') || Boolean(applicationOutcome);
  const statusLabel = applicationOutcome
    ? applicationOutcome === 'completed'
      ? t.market.statusCompleted
      : applicationOutcome === 'no_show'
        ? t.market.statusNoShow
        : t.market.statusDeclined
    : applicationStatus === 'selected'
      ? t.market.statusAccepted
      : applicationStatus === 'pending'
        ? t.discover.appliedBadge
        : null;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
      <View style={styles.cover}>
        <LinearGradient
          colors={COVER[shift.sector] ?? COVER.logistics}
          style={StyleSheet.absoluteFill}
        />
        <Ionicons name={SECTOR_ICONS[shift.sector]} size={28} color="#6D28D9" style={styles.coverIcon} />
        <View style={styles.coverRow}>
          {isLive ? <LiveMark compact label={t.market.liveWord} /> : <View />}
          <Pressable
            onPress={() => {
              hapticSelection();
              onToggleSave();
            }}
            hitSlop={8}
            style={styles.bookmark}
          >
            <Ionicons
              name={saved ? 'bookmark' : 'bookmark-outline'}
              size={16}
              color={saved ? theme.colors.primary : theme.colors.inkMuted}
            />
          </Pressable>
        </View>
      </View>

      <View style={styles.body}>
        <Pressable
          onPress={() => navigation.navigate('CompanyPublic', { companyName: shift.companyName })}
          style={styles.companyRow}
        >
          <CompanyLogo
            name={shift.companyName}
            initials={shift.companyInitials}
            color={shift.companyColor}
            size={28}
            borderRadius={10}
            borderWidth={0}
          />
          <Text style={styles.company} numberOfLines={1}>
            {shift.companyName}
          </Text>
        </Pressable>

        <Text style={styles.role} numberOfLines={1}>
          {shift.title[language]}
        </Text>

        <View style={styles.payRow}>
          <Text style={styles.pay}>{formatEuro(shift.hourlyRate)}</Text>
          <Text style={styles.per}>{t.common.perHour}</Text>
        </View>

        <Text style={styles.meta} numberOfLines={1}>
          {formatShortDate(shift.dateISO, language)} · {shift.startTime}–{shift.endTime} · {shift.city}
        </Text>

        <View style={styles.actionRow}>
          {statusLabel ? <Text style={styles.status}>{statusLabel}</Text> : <View />}
          <View style={styles.apply}>
            <Text style={styles.applyText}>{applied ? t.market.cardView : t.market.cardApply}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: 24,
    marginHorizontal: 16,
    marginBottom: 12,
    overflow: 'hidden',
    ...theme.shadow.card,
  },
  cardPressed: { opacity: 0.96 },
  cover: {
    height: 88,
    justifyContent: 'space-between',
  },
  coverIcon: { position: 'absolute', right: 16, bottom: 12, opacity: 0.85 },
  coverRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 10,
  },
  bookmark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.72)',
  },
  body: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, gap: 4 },
  companyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  company: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.inkSecondary,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  role: {
    fontSize: 16,
    color: theme.colors.ink,
    fontFamily: 'PlusJakartaSans_700Bold',
    letterSpacing: -0.3,
  },
  payRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, marginTop: 4 },
  pay: {
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -1.2,
    color: theme.colors.ink,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontVariant: ['tabular-nums'],
  },
  per: {
    marginBottom: 4,
    fontSize: 13,
    color: theme.colors.inkMuted,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  meta: {
    fontSize: 13,
    color: theme.colors.inkMuted,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  actionRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  status: {
    fontSize: 12,
    color: theme.colors.primary,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  apply: {
    backgroundColor: theme.colors.ink,
    borderRadius: 16,
    borderCurve: 'continuous',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  applyText: {
    color: '#fff',
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
});
