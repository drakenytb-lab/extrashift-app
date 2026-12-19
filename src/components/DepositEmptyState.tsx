import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getExampleReturnPoints } from '../data/returnPoints';
import { interpolate } from '../i18n';
import { useApp } from '../state/AppContext';
import { theme } from '../theme/tokens';
import { PrimaryButton } from './PrimaryButton';

interface DepositEmptyStateProps {
  city: string;
  onReset: () => void;
}

/** Shown when no shifts match: friendly statiegeld (deposit return) idea + demo return points. */
export const DepositEmptyState: React.FC<DepositEmptyStateProps> = ({ city, onReset }) => {
  const { t } = useApp();
  const d = t.deposit;
  const points = useMemo(() => getExampleReturnPoints(city), [city]);

  return (
    <View style={styles.wrap}>
      <View style={styles.hero}>
        <Text style={styles.heroEmoji}>♻️</Text>
        <Text style={styles.title}>{d.title}</Text>
        <Text style={styles.body}>{d.body}</Text>
        <Text style={styles.tip}>{d.tip}</Text>
        <PrimaryButton label={d.widenBtn} onPress={onReset} variant="secondary" compact style={styles.btn} />
      </View>

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>📍 {d.nearbyTitle}</Text>
        <View style={styles.tag}>
          <Text style={styles.tagText}>{d.exampleTag}</Text>
        </View>
      </View>

      <View style={styles.list}>
        {points.map((p, i) => (
          <View key={p.id} style={[styles.row, i > 0 && styles.rowBorder]}>
            <Text style={styles.rowEmoji}>{p.emoji}</Text>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>{p.chain}</Text>
              <Text style={styles.rowSub}>{interpolate(d.machineIn, { city })}</Text>
            </View>
            <Text style={styles.rowDist}>~{p.distanceKm} km</Text>
          </View>
        ))}
      </View>
      <Text style={styles.note}>{d.exampleNote}</Text>

      <View style={styles.eco}>
        <Text style={styles.ecoTitle}>🌿 {d.ecoTitle}</Text>
        <Text style={styles.ecoBody}>{d.ecoBody}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { paddingTop: 12, paddingHorizontal: 16 },
  hero: {
    backgroundColor: theme.colors.surface,
    borderRadius: 24,
    padding: 22,
    alignItems: 'center',
  },
  heroEmoji: { fontSize: 40, marginBottom: 8 },
  title: { fontSize: 18, fontFamily: 'PlusJakartaSans_800ExtraBold', color: theme.colors.ink, textAlign: 'center', letterSpacing: 0 },
  body: { fontSize: 14, lineHeight: 21, color: theme.colors.inkMuted, textAlign: 'center', marginTop: 8, letterSpacing: 0 },
  tip: { fontSize: 13, lineHeight: 19, color: theme.colors.inkMuted, textAlign: 'center', marginTop: 10, letterSpacing: 0 },
  btn: { marginTop: 16 },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  sectionTitle: { fontSize: 16, fontFamily: 'PlusJakartaSans_800ExtraBold', color: theme.colors.ink, letterSpacing: 0 },
  tag: { backgroundColor: '#FEF3C7', borderRadius: 16,
    borderCurve: 'continuous', paddingHorizontal: 9, paddingVertical: 3 },
  tagText: { fontSize: 11, fontFamily: 'PlusJakartaSans_800ExtraBold', color: '#92400E', letterSpacing: 0 },
  list: { backgroundColor: theme.colors.surface, borderRadius: 20, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 },
  rowBorder: { borderTopWidth: 1, borderTopColor: theme.colors.border },
  rowEmoji: { fontSize: 22 },
  rowText: { flex: 1 },
  rowTitle: { fontSize: 15, fontFamily: 'PlusJakartaSans_700Bold', color: theme.colors.ink, letterSpacing: 0 },
  rowSub: { fontSize: 12, color: theme.colors.inkMuted, marginTop: 1, letterSpacing: 0 },
  rowDist: { fontSize: 13, fontFamily: 'PlusJakartaSans_700Bold', color: theme.colors.primary, letterSpacing: 0 },
  note: { fontSize: 11, color: theme.colors.inkMuted, marginTop: 8, paddingHorizontal: 4, letterSpacing: 0 },
  eco: { backgroundColor: '#ECFDF5', borderRadius: 18, padding: 14, marginTop: 18, marginBottom: 24 },
  ecoTitle: { fontSize: 14, fontFamily: 'PlusJakartaSans_800ExtraBold', color: '#065F46', letterSpacing: 0 },
  ecoBody: { fontSize: 12, lineHeight: 18, color: '#047857', marginTop: 3, letterSpacing: 0 },
});
