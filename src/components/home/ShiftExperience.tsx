import React from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { appleMapsUrl } from '../../data/homeCatalog';
import {
  formatDuration,
  formatHM,
  type LiveCardInput,
  type LivePay,
  type TravelMode,
} from './livePay';

const POSTNL_COVER = require('../../../assets/postnl-cover-hd.png');
const POSTNL_LOGO = require('../../../assets/postnl-logo.png');

function Tx(props: React.ComponentProps<typeof Text>) {
  return <Text allowFontScaling={false} maxFontSizeMultiplier={1} {...props} />;
}

export function CompanyBadge({ variant, size = 44 }: { variant: LiveCardInput['variant']; size?: number }) {
  return (
    <View style={[styles.badge, { width: size, height: size, borderRadius: size * 0.28 }]}>
      {variant === 'postnl' ? (
        <Image source={POSTNL_LOGO} style={{ width: size * 0.78, height: size * 0.78 }} resizeMode="contain" />
      ) : variant === 'mcdonalds' ? (
        <Svg width={size * 0.72} height={size * 0.72} viewBox="0 0 42 42">
          <Path
            d="M6 36C6 18 9 7 15 7c3 0 4.5 6 6 13 1.5-7 3-13 6-13 6 0 9 11 9 29h-5c0-13-1.5-20-3.2-20-1.2 0-2.3 6-2.8 20h-6c-.5-14-1.6-20-2.8-20C11.5 16 10 23 10 36z"
            fill="#FFC72C"
          />
        </Svg>
      ) : (
        <Tx style={styles.badgeInitials}>ES</Tx>
      )}
    </View>
  );
}

export function ShiftHero({
  card,
  pay,
  onBack,
  onInfo,
}: {
  card: LiveCardInput;
  pay: LivePay;
  onBack: () => void;
  onInfo: () => void;
}) {
  const insets = useSafeAreaInsets();
  const wash = card.variant === 'mcdonalds' ? '#C8000A' : card.variant === 'plain' ? '#4C1D95' : '#3A2218';
  return (
    <View style={styles.hero}>
      {card.variant === 'postnl' ? (
        <Image source={POSTNL_COVER} style={styles.heroImage} resizeMode="cover" />
      ) : (
        <View style={[styles.heroImage, { backgroundColor: wash }]} />
      )}
      <LinearGradient
        colors={['rgba(0,0,0,0.15)', 'rgba(0,0,0,0.72)']}
        style={StyleSheet.absoluteFill}
      />
      <Pressable
        onPress={onBack}
        style={[styles.back, { top: Math.max(insets.top, 16) + 6 }]}
        accessibilityRole="button"
        accessibilityLabel="Back"
      >
        <Ionicons name="chevron-back" size={22} color="#15131F" />
      </Pressable>
      <View style={[styles.heroBadge, { top: Math.max(insets.top, 16) + 6 }]}>
        <CompanyBadge variant={card.variant} />
      </View>
      <View style={styles.heroCopy}>
        <Tx style={styles.heroKicker} numberOfLines={1}>
          {card.company}{card.via ? ` · via ${card.via}` : ''} · {card.city}
        </Tx>
        <Tx style={styles.heroTitle} numberOfLines={2}>
          {card.title}
        </Tx>
        <View style={styles.heroNetRow}>
          <Tx style={styles.heroNet} numberOfLines={1}>€{pay.net} net</Tx>
          <Pressable onPress={onInfo} hitSlop={8} style={styles.infoHit} accessibilityRole="button" accessibilityLabel="Pay details">
            <Ionicons name="information-circle-outline" size={22} color="#fff" />
          </Pressable>
        </View>
        <Tx style={styles.heroInstant} numberOfLines={1}>⚡ €{pay.instant} right after the shift</Tx>
      </View>
    </View>
  );
}

export function InfoRow({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon} size={18} color="#7C3AED" />
      </View>
      <View style={{ flex: 1 }}>
        <Tx style={styles.infoLabel}>{label}</Tx>
        <Tx style={styles.infoValue}>{value}</Tx>
      </View>
    </View>
  );
}

export function MapThumb({ address }: { address: string }) {
  const open = () => Linking.openURL(appleMapsUrl(address, 'car')).catch(() => {});
  return (
    <Pressable onPress={open} style={styles.map} accessibilityRole="button" accessibilityLabel="Open directions">
      <Svg width="100%" height={108} viewBox="0 0 340 108">
        <Rect width="340" height="108" fill="#F6F1FF" />
        <Path d="M0 72 H340" stroke="#E7DCFF" strokeWidth="16" />
        <Path d="M118 0 V108" stroke="#E7DCFF" strokeWidth="14" />
        <Path d="M0 46 H230" stroke="#FFFFFF" strokeWidth="7" />
        <Path d="M200 20 V90" stroke="#FFFFFF" strokeWidth="6" />
        <Circle cx="176" cy="52" r="14" fill="#7C3AED" />
        <Circle cx="176" cy="48" r="4" fill="#FFFFFF" />
        <Path d="M176 62 L170 48 H182 Z" fill="#7C3AED" />
      </Svg>
      <View style={styles.mapCaption}>
        <Ionicons name="location" size={16} color="#7C3AED" />
        <Tx style={styles.mapText} numberOfLines={2}>{address}</Tx>
        <Ionicons name="open-outline" size={14} color="#7C3AED" />
      </View>
    </Pressable>
  );
}

const TRAVEL: Array<{ mode: TravelMode; emoji: string; label: string }> = [
  { mode: 'walk', emoji: '🚶', label: 'Walk' },
  { mode: 'bike', emoji: '🚲', label: 'Bike' },
  { mode: 'car', emoji: '🚗', label: 'Car' },
];

export function TravelPills({ card, fastest, address }: { card: LiveCardInput; fastest: TravelMode; address: string }) {
  const mins = { walk: card.walkMin, bike: card.bikeMin, car: card.carMin };
  return (
    <View style={styles.pillRow}>
      {TRAVEL.map((item) => {
        const on = item.mode === fastest;
        return (
          <Pressable
            key={item.mode}
            onPress={() => Linking.openURL(appleMapsUrl(address, item.mode)).catch(() => {})}
            style={[styles.travelPill, on && styles.travelPillOn]}
            accessibilityRole="button"
          >
            <Tx style={styles.travelEmoji}>{item.emoji}</Tx>
            <View>
              <Tx style={[styles.travelLabel, on && styles.travelLabelOn]}>{item.label}</Tx>
              <Tx style={[styles.travelMins, on && styles.travelLabelOn]}>{formatDuration(mins[item.mode])}</Tx>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

function requirementIcon(label: string): keyof typeof Ionicons.glyphMap {
  const text = label.toLowerCase();
  if (text.includes('18')) return 'person-outline';
  if (text.includes('shoe')) return 'footsteps-outline';
  if (text.includes('food') || text.includes('haccp')) return 'restaurant-outline';
  return 'ribbon-outline';
}

export function RequirementChips({
  items,
  onPress,
}: {
  items: string[];
  onPress: (item: string) => void;
}) {
  return (
    <View style={styles.chipWrap}>
      {items.map((item) => (
        <Pressable key={item} onPress={() => onPress(item)} style={styles.chip} accessibilityRole="button">
          <Ionicons name={requirementIcon(item)} size={15} color="#7C3AED" />
          <Tx style={styles.chipText} numberOfLines={1}>{item}</Tx>
        </Pressable>
      ))}
    </View>
  );
}

export function PayWords({ pay }: { pay: LivePay }) {
  return (
    <View style={styles.payCard}>
      <Tx style={styles.payTitle}>You get €{pay.instant} right after the shift, €{pay.rest} later.</Tx>
      <Tx style={styles.payBody}>
        The employer pays you. €{pay.net} is the estimated net. 90% lands on your IBAN when you check out. The rest follows with payroll.
      </Tx>
    </View>
  );
}

export function JoinConfirmBody({
  card,
  pay,
  onConfirm,
}: {
  card: LiveCardInput;
  pay: LivePay;
  onConfirm: () => void;
}) {
  return (
    <View>
      <View style={styles.grab} />
      <View style={styles.confirmHead}>
        <CompanyBadge variant={card.variant} size={48} />
        <View style={{ flex: 1 }}>
          <Tx style={styles.confirmTitle} numberOfLines={1}>{card.title}</Tx>
          <Tx style={styles.confirmSub} numberOfLines={1}>{card.company} · {card.city}</Tx>
        </View>
      </View>
      <Tx style={styles.arriveLabel}>Arrive at</Tx>
      <Tx style={styles.arriveBig}>{formatHM(pay.arriveMin)}</Tx>
      <View style={styles.confirmStats}>
        <View style={styles.confirmStat}>
          <Tx style={styles.confirmStatValue}>€{pay.net}</Tx>
          <Tx style={styles.confirmStatLabel}>net</Tx>
        </View>
        <View style={styles.confirmDivider} />
        <View style={styles.confirmStat}>
          <Tx style={styles.confirmStatValue}>€{pay.instant}</Tx>
          <Tx style={styles.confirmStatLabel}>right after</Tx>
        </View>
        <View style={styles.confirmDivider} />
        <View style={styles.confirmStat}>
          <Tx style={styles.confirmStatValue}>{formatHM(pay.endMin)}</Tx>
          <Tx style={styles.confirmStatLabel}>shift ends</Tx>
        </View>
      </View>
      <View style={styles.confirmPlace}>
        <Ionicons name="location" size={16} color="#7C3AED" />
        <Tx style={styles.confirmPlaceText} numberOfLines={2}>
          {card.address || `${card.company}, ${card.city}`}
        </Tx>
      </View>
      <Pressable onPress={onConfirm} style={styles.confirmBtn} accessibilityRole="button">
        <Tx style={styles.confirmBtnText}>Confirm & sign contract</Tx>
      </Pressable>
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return <Tx style={styles.section}>{children}</Tx>;
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EFEBF8',
  },
  badgeInitials: { fontFamily: 'Poppins_700Bold', color: '#7C3AED', fontSize: 14 },
  hero: { height: 268, justifyContent: 'flex-end' },
  heroImage: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  back: {
    position: 'absolute',
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#15131F',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  heroBadge: { position: 'absolute', right: 16 },
  heroCopy: { paddingHorizontal: 20, paddingBottom: 18 },
  heroKicker: {
    color: 'rgba(255,255,255,0.86)',
    fontFamily: 'Poppins_500Medium',
    fontSize: 13,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  heroTitle: {
    color: '#fff',
    fontFamily: 'Poppins_700Bold',
    fontSize: 28,
    letterSpacing: -0.6,
    lineHeight: 34,
    marginTop: 2,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  heroNetRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  heroNet: {
    color: '#fff',
    fontFamily: 'Poppins_700Bold',
    fontSize: 22,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  infoHit: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  heroInstant: {
    color: '#fff',
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 14,
    marginTop: 2,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#F4F0FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: { fontFamily: 'Poppins_500Medium', fontSize: 12, color: '#8A8799' },
  infoValue: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, color: '#15131F', marginTop: 1 },
  map: {
    marginTop: 8,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#F6F1FF',
    borderWidth: 1,
    borderColor: '#EFEBF8',
  },
  mapCaption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
  },
  mapText: { flex: 1, fontFamily: 'Poppins_500Medium', fontSize: 13, color: '#15131F', lineHeight: 18 },
  pillRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  travelPill: {
    flex: 1,
    minWidth: 0,
    minHeight: 58,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#EFEBF8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 6,
  },
  travelPillOn: { backgroundColor: '#7C3AED', borderColor: '#7C3AED' },
  travelEmoji: { fontSize: 16 },
  travelLabel: { fontFamily: 'Poppins_600SemiBold', fontSize: 12, color: '#15131F' },
  travelMins: { fontFamily: 'Poppins_500Medium', fontSize: 11, color: '#6B6880' },
  travelLabelOn: { color: '#fff' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F4F0FE',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxWidth: '100%',
  },
  chipText: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, color: '#15131F', flexShrink: 1 },
  payCard: {
    marginTop: 8,
    backgroundColor: '#F4F0FE',
    borderRadius: 18,
    padding: 14,
  },
  payTitle: { fontFamily: 'Poppins_700Bold', fontSize: 16, lineHeight: 22, color: '#15131F' },
  payBody: { marginTop: 6, fontFamily: 'Poppins_400Regular', fontSize: 13, lineHeight: 19, color: '#3A3748' },
  section: {
    marginTop: 16,
    marginBottom: 4,
    fontFamily: 'Poppins_700Bold',
    fontSize: 16,
    color: '#15131F',
  },
  grab: { width: 40, height: 5, borderRadius: 3, backgroundColor: '#E3DEF0', alignSelf: 'center', marginBottom: 14 },
  confirmHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  confirmTitle: { fontFamily: 'Poppins_700Bold', fontSize: 18, color: '#15131F' },
  confirmSub: { fontFamily: 'Poppins_500Medium', fontSize: 13, color: '#8A8799', marginTop: 2 },
  arriveLabel: { marginTop: 16, fontFamily: 'Poppins_500Medium', fontSize: 13, color: '#8A8799' },
  arriveBig: { fontFamily: 'Poppins_700Bold', fontSize: 40, letterSpacing: -1, color: '#15131F', lineHeight: 46 },
  confirmStats: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4F0FE',
    borderRadius: 16,
    paddingVertical: 12,
  },
  confirmStat: { flex: 1, alignItems: 'center' },
  confirmStatValue: { fontFamily: 'Poppins_700Bold', fontSize: 16, color: '#15131F' },
  confirmStatLabel: { fontFamily: 'Poppins_500Medium', fontSize: 11, color: '#8A8799', marginTop: 2 },
  confirmDivider: { width: 1, height: 28, backgroundColor: '#E4D8FF' },
  confirmPlace: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  confirmPlaceText: { flex: 1, fontFamily: 'Poppins_500Medium', fontSize: 13, lineHeight: 18, color: '#3A3748' },
  confirmBtn: {
    marginTop: 16,
    backgroundColor: '#7C3AED',
    borderRadius: 16,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: { color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 16 },
});
