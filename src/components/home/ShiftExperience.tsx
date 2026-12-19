import React from 'react';
import { StackActions, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { listingCover } from '../../data/listingCover';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, FittedSheet, SheetCloseButton } from './ScreenChrome';
import { iconSlotStyle, poppinsTextStyle } from './poppinsAlign';
import { AmberBolt } from './tabMarks';
import { shiftFromCard } from '../../data/homeCatalog';
import { confirmOpenGoogleMaps } from './placeLinks';
import { useApp } from '../../state/AppContext';
import { workerIsVerified } from '../../utils/profileReady';
import { useLiveQuote } from './useLiveQuote';
import type { RootStackParamList } from '../../navigation/types';
import { BrandLogo } from './BrandLogo';
import { companyBrand } from './companyBrand';
import {
  formatDuration,
  formatHM,
  formatPaidHours,
  fullShiftMoney,
  spotsAppearance,
  type LiveCardInput,
  type LivePay,
  type TravelMode,
} from './livePay';

const POSTNL_LOGO = require('../../../assets/postnl-logo.png');

function mixHex(hex: string, target: string, t: number): string {
  const parts = (value: string) => {
    const raw = value.replace('#', '');
    return [0, 2, 4].map((index) => parseInt(raw.slice(index, index + 2), 16));
  };
  const from = parts(hex);
  const to = parts(target);
  const mixed = from.map((channel, index) => Math.round(channel + (to[index] - channel) * t));
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

/** Close tones of the company colour, darker toward the top, so the hero has depth without a hard split. */
function heroWash(company: string): readonly [string, string, string, string] {
  const brand = companyBrand(company).color;
  return [
    mixHex(brand, '#100C0A', 0.78),
    mixHex(brand, '#100C0A', 0.62),
    mixHex(brand, '#100C0A', 0.48),
    mixHex(brand, '#100C0A', 0.66),
  ];
}

function Tx(props: React.ComponentProps<typeof Text>) {
  return <Text allowFontScaling={false} maxFontSizeMultiplier={1} {...props} />;
}

export function CompanyBadge({ variant, company, size = 44 }: { variant: LiveCardInput['variant']; company?: string; size?: number }) {
  return (
    <View style={[styles.badge, { width: size, height: size, borderRadius: size * 0.28 }, variant === 'plain' && { backgroundColor: '#fff', borderColor: '#fff' }]}>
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
        <BrandLogo name={company || ''} size={size * 0.78} />
      )}
    </View>
  );
}

export function ShiftHero({
  card,
  pay,
  when,
  spots,
  onBack,
  onInfo,
  onLogo,
}: {
  card: LiveCardInput;
  pay: LivePay;
  when?: string;
  spots?: string;
  onBack: () => void;
  onInfo: () => void;
  onLogo?: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.hero}>
      {card.variant === 'postnl' || /postnl/i.test(card.company) ? (
        <LinearGradient
          colors={['#FF7A1A', '#F15A00', '#C2410C']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <Image source={listingCover(card.company, card.variant)} style={styles.heroImage} resizeMode="cover" />
      )}
      <LinearGradient
        colors={['rgba(12,10,18,0.08)', 'rgba(12,10,18,0.22)', 'rgba(12,10,18,0.72)']}
        locations={[0, 0.45, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.heroTopBar, { paddingTop: insets.top + 8 }]}>
        <BackButton onPress={onBack} />
        <Pressable
          onPress={onLogo}
          style={({ pressed }) => [styles.heroBadge, pressed && { opacity: 0.86, transform: [{ scale: 0.97 }] }]}
          accessibilityRole="button"
          accessibilityLabel={`${card.company} shifts`}
        >
          <CompanyBadge variant={card.variant} company={card.company} size={44} />
        </Pressable>
      </View>
      <View style={styles.heroCopy}>
        <Tx style={styles.heroKicker}>
          {card.company}{card.via ? ` · via ${card.via}` : ''} · {card.city}
        </Tx>
        <Tx style={styles.heroTitle} numberOfLines={3}>
          {card.title}
        </Tx>
      </View>
    </View>
  );
}

export function ShiftPayCard({
  card,
  when,
  spots,
  onInfo,
}: {
  card: LiveCardInput;
  when?: string;
  spotsCount?: number;
  spots?: string;
  onInfo: () => void;
}) {
  const { state } = useApp();
  const nl = state.language === 'nl';
  const money = fullShiftMoney(card);
  const count = card.spotsLeft ?? 2;
  const tone = spotsAppearance(count);
  const rate = money.rate.toFixed(2).replace('.', ',');
  return (
    <View style={styles.payCard}>
      <View style={styles.heroNetRow}>
        <Tx style={styles.payNet}>€{money.net}</Tx>
        <Tx style={styles.payNetLabel}>{nl ? 'netto' : 'net'}</Tx>
        <Pressable onPress={onInfo} hitSlop={8} style={styles.infoHit} accessibilityRole="button" accessibilityLabel="Pay details">
          <Ionicons name="information-circle-outline" size={20} color="#7C3AED" />
        </Pressable>
      </View>
      <View style={styles.payRule} />
      <Tx style={styles.payRate}>
        {nl ? `€${rate} / u · €${money.instant} direct na de shift` : `€${rate} / h · €${money.instant} instant after shift`}
      </Tx>
      <View style={styles.factRow}>
        {when ? <Tx style={styles.factChip}>{when}</Tx> : null}
        <Tx style={[styles.factChip, { backgroundColor: tone.background, color: tone.color }]}>{spots || `${count} spots left`}</Tx>
        <Tx style={styles.factChip}>{card.distanceKm.toFixed(1).replace('.', ',')} km</Tx>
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

/** House numbers from OpenStreetMap. Keltenweg is not a Tilburg street; the PostNL depot is Ledeboerstraat 82. */
const PLACES: Array<{ test: RegExp; lat: number; lon: number }> = [
  { test: /ledeboer|keltenweg|sorteer/, lat: 51.583732, lon: 5.0440725 },
  { test: /heuvelring\s*118/, lat: 51.5579789, lon: 5.0907639 },
  { test: /heuvelring\s*49/, lat: 51.5586737, lon: 5.0904246 },
  { test: /piusplein|heuvelring|mcdonald/, lat: 51.5558334, lon: 5.09073 },
  { test: /hermes/, lat: 51.5911247, lon: 5.0126761 },
  { test: /asteria/, lat: 51.6048682, lon: 4.9890358 },
  { test: /de run|veldhoven/, lat: 51.3897313, lon: 5.3793654 },
  { test: /coolsingel/, lat: 51.9216028, lon: 4.4796928 },
  { test: /spoorlaan/, lat: 51.559618, lon: 5.0880457 },
  { test: /zevenheuvelen/, lat: 51.5839876, lon: 5.0658656 },
  { test: /bloemenlaan/, lat: 51.5430745, lon: 5.1117922 },
  { test: /kraaivenstraat/, lat: 51.5787212, lon: 5.0640821 },
  { test: /achtseweg/, lat: 51.4716775, lon: 5.4191596 },
  { test: /high tech/, lat: 51.4140028, lon: 5.4588043 },
  { test: /stationshal|utrecht/, lat: 52.089378, lon: 5.1108303 },
  { test: /zinkerweg|waalwijk/, lat: 51.6925379, lon: 5.0488178 },
  { test: /eindhoven/, lat: 51.4416, lon: 5.4697 },
  { test: /rotterdam/, lat: 51.9225, lon: 4.47917 },
  { test: /tilburg/, lat: 51.5555, lon: 5.0913 },
];

function geocode(address: string): { lat: number; lon: number } {
  const text = address.toLowerCase();
  const hit = PLACES.find((place) => place.test.test(text));
  return hit ? { lat: hit.lat, lon: hit.lon } : { lat: 51.5555, lon: 5.0913 };
}

const TILE = 256;
const MAP_ZOOM = 17;

function worldPixel(lat: number, lon: number): { x: number; y: number } {
  const n = 2 ** MAP_ZOOM;
  const x = ((lon + 180) / 360) * n * TILE;
  const rad = (lat * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n * TILE;
  return { x, y };
}

function IllustratedMap() {
  return (
    <Svg width="100%" height={150} viewBox="0 0 360 150">
      <Rect width="360" height="150" fill="#E7F0E4" />
      <Path d="M0 28 H110 L140 8 H250 L280 28 H360" stroke="#F4F7F2" strokeWidth="18" />
      <Path d="M0 96 H80 L120 118 H220 L250 96 H360" stroke="#F7F4EA" strokeWidth="16" />
      <Path d="M70 0 V150" stroke="#FFFFFF" strokeWidth="10" />
      <Path d="M210 0 V150" stroke="#FFFFFF" strokeWidth="8" />
      <Path d="M0 70 H360" stroke="#FFFFFF" strokeWidth="12" />
      <Path d="M0 70 H360" stroke="#E2D27A" strokeWidth="2" />
      <Rect x="88" y="36" width="48" height="26" rx="3" fill="#F3E6D8" />
      <Rect x="148" y="40" width="40" height="22" rx="3" fill="#E7D3C4" />
      <Rect x="228" y="34" width="56" height="28" rx="3" fill="#F6E7D4" />
      <Rect x="24" y="108" width="70" height="24" rx="3" fill="#D7E4C8" />
      <Rect x="250" y="104" width="64" height="30" rx="4" fill="#C9DDB8" />
      <Circle cx="168" cy="70" r="11" fill="#7C3AED" />
      <Circle cx="168" cy="67" r="3.5" fill="#FFFFFF" />
    </Svg>
  );
}

export function MapThumb({ address }: { address: string }) {
  const { state } = useApp();
  const open = () => {
    confirmOpenGoogleMaps(address, 'car', state.language);
  };
  const [failed, setFailed] = React.useState(false);
  const [box, setBox] = React.useState({ w: 340, h: 120 });
  const geo = geocode(address);
  const origin = worldPixel(geo.lat, geo.lon);
  const left = origin.x - box.w / 2;
  const top = origin.y - box.h / 2;
  const x0 = Math.floor(left / TILE);
  const y0 = Math.floor(top / TILE);
  const x1 = Math.floor((left + box.w - 1) / TILE);
  const y1 = Math.floor((top + box.h - 1) / TILE);
  const tiles: Array<{ x: number; y: number; left: number; top: number }> = [];
  for (let x = x0; x <= x1; x += 1) {
    for (let y = y0; y <= y1; y += 1) {
      tiles.push({ x, y, left: x * TILE - left, top: y * TILE - top });
    }
  }
  return (
    <Pressable onPress={open} style={styles.map} accessibilityRole="button" accessibilityLabel="Open directions">
      <View
        style={styles.mapCanvas}
        onLayout={(event) => {
          const w = Math.round(event.nativeEvent.layout.width);
          const h = Math.round(event.nativeEvent.layout.height);
          if (w > 0 && h > 0 && (w !== box.w || h !== box.h)) setBox({ w, h });
        }}
      >
        {failed ? <IllustratedMap /> : tiles.map((tile) => (
          <Image
            key={`${tile.x}-${tile.y}`}
            source={{ uri: `https://tile.openstreetmap.org/${MAP_ZOOM}/${tile.x}/${tile.y}.png` }}
            style={[styles.mapTile, { left: tile.left, top: tile.top }]}
            onError={() => setFailed(true)}
          />
        ))}
        {failed ? null : <View style={styles.mapPin} />}
      </View>
      <View style={styles.mapCaption}>
        <View style={styles.captionIcon}>
          <Ionicons name="location" size={16} color="#7C3AED" />
        </View>
        <View style={{ flex: 1 }}>
          <Tx style={styles.mapText} numberOfLines={2}>{address}</Tx>
          <Tx style={styles.mapCredit}>© OpenStreetMap</Tx>
        </View>
        <Ionicons name="open-outline" size={14} color="#7C3AED" />
      </View>
    </Pressable>
  );
}

const TRAVEL: Array<{ mode: TravelMode; label: string }> = [
  { mode: 'walk', label: 'Walk' },
  { mode: 'bike', label: 'Bike' },
  { mode: 'car', label: 'Car' },
];

/** Thin line icon for the listing page. The home card keeps TravelMark. */
function LineTravelIcon({ mode, color }: { mode: TravelMode | 'transit'; color: string }) {
  if (mode === 'walk') {
    return (
      <Svg width={16} height={16} viewBox="0 0 16 16">
        <Circle cx="8" cy="2.4" r="1.3" fill="none" stroke={color} strokeWidth="1.4" />
        <Path d="M8 4.2v4.2M8 8.4 5.6 13.4M8 8.4l2.5 5M5.2 6.6h5.6" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    );
  }
  if (mode === 'bike') {
    return (
      <Svg width={18} height={16} viewBox="0 0 18 16">
        <Circle cx="4" cy="11.2" r="2.5" fill="none" stroke={color} strokeWidth="1.4" />
        <Circle cx="14" cy="11.2" r="2.5" fill="none" stroke={color} strokeWidth="1.4" />
        <Path d="M4 11.2h4.2L10.6 6.2H13M8.2 11.2 6.6 6.2h4" stroke={color} strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    );
  }
  if (mode === 'transit') {
    return (
      <Svg width={16} height={16} viewBox="0 0 16 16">
        <Path d="M3.2 3.2h9.6v7.2c0 1.2-1 2.2-2.2 2.2H5.4c-1.2 0-2.2-1-2.2-2.2V3.2z" fill="none" stroke={color} strokeWidth="1.4" />
        <Path d="M3.2 8h9.6M6 12.6 5 14.2M10 12.6l1 1.6" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
      </Svg>
    );
  }
  return (
    <Svg width={18} height={14} viewBox="0 0 18 14">
      <Path d="M2.2 8.2 3.8 4.8c.2-.5.7-.8 1.2-.8h6.2c.5 0 1 .3 1.2.8l1.6 3.4c.2.3.2.6.2.9v1.2c0 .5-.4.9-.9.9H3c-.5 0-.9-.4-.9-.9V9.1c0-.3 0-.6.1-.9z" fill="none" stroke={color} strokeWidth="1.4" strokeLinejoin="round" />
      <Path d="M3.6 8.2h10.8" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
      <Circle cx="5.4" cy="11.2" r="1.1" fill="none" stroke={color} strokeWidth="1.3" />
      <Circle cx="12.6" cy="11.2" r="1.1" fill="none" stroke={color} strokeWidth="1.3" />
    </Svg>
  );
}

/** Full-color travel mark, drawn to the text cap height so it centers in a row. */
export function TravelMark({ mode }: { mode: TravelMode }) {
  if (mode === 'walk') {
    return (
      <Svg width={16} height={16} viewBox="0 0 16 16">
        <Circle cx="8" cy="2.6" r="1.7" fill="#F3C3A4" />
        <Path d="M5.2 5.4h5.6c.5 0 .9.4.8.9L10.6 11H5.4L4.4 6.3c-.1-.5.3-.9.8-.9z" fill="#3B82F6" />
        <Path d="M6.2 11.2 5.2 14.4M9.8 11.2 10.8 14.4" stroke="#1F2937" strokeWidth="1.3" strokeLinecap="round" />
      </Svg>
    );
  }
  if (mode === 'bike') {
    return (
      <Svg width={18} height={16} viewBox="0 0 18 16">
        <Circle cx="4.2" cy="11.2" r="2.7" fill="none" stroke="#1F2937" strokeWidth="1.4" />
        <Circle cx="13.8" cy="11.2" r="2.7" fill="none" stroke="#1F2937" strokeWidth="1.4" />
        <Path d="M4.2 11.2 8 11.2 10.6 6.2 13.8 11.2M8 11.2 6.4 6.2H10.6" stroke="#E23D2B" strokeWidth="1.3" fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <Circle cx="10.6" cy="5.6" r="0.8" fill="#1F2937" />
      </Svg>
    );
  }
  return (
    <Svg width={18} height={14} viewBox="0 0 18 14">
      <Path d="M2.4 7.4 4.2 4.6c.3-.6 1-1 1.7-1h5.6c.7 0 1.4.4 1.7 1l1.8 2.8c.2.3.3.6.3.9V9.6c0 .5-.4.9-.9.9h-.5a1.55 1.55 0 0 1-3 0H6.1a1.55 1.55 0 0 1-3 0h-.7c-.5 0-.9-.4-.9-.9V8.3c0-.3.1-.6.3-.9z" fill="#E23D2B" />
      <Path d="M6.4 4.2h4.6c.3 0 .6.2.8.5l1 1.6H5.6l.3-1.4c.1-.4.4-.7.5-.7z" fill="#2A2E35" />
      <Circle cx="5.4" cy="10.5" r="1.45" fill="#1A1A1A" />
      <Circle cx="12.5" cy="10.5" r="1.45" fill="#1A1A1A" />
      <Circle cx="5.4" cy="10.5" r="0.5" fill="#D0D0D0" />
      <Circle cx="12.5" cy="10.5" r="0.5" fill="#D0D0D0" />
    </Svg>
  );
}

export function TravelPills({
  card,
  selected,
  onSelect,
  address,
}: {
  card: LiveCardInput;
  selected: TravelMode | 'transit';
  onSelect: (mode: TravelMode | 'transit') => void;
  address: string;
}) {
  const { state } = useApp();
  const nl = state.language === 'nl';
  const labels: Record<TravelMode, string> = nl
    ? { walk: 'Lopen', bike: 'Fiets', car: 'Auto' }
    : { walk: 'Walk', bike: 'Bike', car: 'Car' };
  const mins = { walk: card.walkMin, bike: card.bikeMin, car: card.carMin };
  const transitMin = Math.max(8, Math.round(card.distanceKm * 3));
  return (
    <View style={styles.pillRow}>
      {TRAVEL.map((item) => {
        const on = item.mode === selected;
        return (
          <Pressable
            key={item.mode}
            onPress={() => onSelect(item.mode)}
            style={({ pressed }) => [styles.travelPill, on && styles.travelPillOn, pressed && { opacity: 0.86, transform: [{ scale: 0.98 }] }]}
            accessibilityRole="button"
          >
            <View style={styles.travelMark}><LineTravelIcon mode={item.mode} color={on ? '#fff' : '#5B21B6'} /></View>
            <View>
              <Tx style={[styles.travelLabel, on && styles.travelLabelOn]}>{labels[item.mode]}</Tx>
              <Tx style={[styles.travelMins, on && styles.travelLabelOn]}>{formatDuration(mins[item.mode])}</Tx>
            </View>
          </Pressable>
        );
      })}
      <Pressable
        onPress={() => onSelect('transit')}
        style={({ pressed }) => [styles.travelPill, selected === 'transit' && styles.travelPillOn, pressed && { opacity: 0.86, transform: [{ scale: 0.98 }] }]}
        accessibilityRole="button"
      >
        <View style={styles.travelMark}><LineTravelIcon mode="transit" color={selected === 'transit' ? '#fff' : '#5B21B6'} /></View>
        <View>
          <Tx style={[styles.travelLabel, selected === 'transit' && styles.travelLabelOn]}>9292</Tx>
          <Tx style={[styles.travelMins, selected === 'transit' && styles.travelLabelOn]}>{formatDuration(transitMin)}</Tx>
        </View>
      </Pressable>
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
          <Tx style={styles.chipText}>{item}</Tx>
        </Pressable>
      ))}
    </View>
  );
}

export function PayWords({ pay }: { pay: LivePay }) {
  return (
    <View style={styles.sheetPay}>
      <Tx style={styles.payTitle}>You get €{pay.instant} right after the shift, €{pay.rest} later.</Tx>
      <Tx style={styles.payBody}>
        The employer pays you. €{pay.net} is the estimated net. After you check out and the employer approves your hours, 90% can go out as Instant Payment. The rest follows with payroll.
      </Tx>
    </View>
  );
}

export function JoinConfirmBody({
  card,
  pay,
  onConfirm,
  onClose,
}: {
  card: LiveCardInput;
  pay: LivePay;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <FittedSheet>
      <View style={styles.confirmHead}>
        <CompanyBadge variant={card.variant} company={card.company} size={48} />
        <View style={{ flex: 1 }}>
          <Tx style={styles.confirmTitle} numberOfLines={1}>{card.title}</Tx>
          <Tx style={styles.confirmSub} numberOfLines={1}>{card.company} · {card.city}</Tx>
        </View>
        <SheetCloseButton onPress={onClose} />
      </View>
      <Tx style={styles.arriveLabel}>Arrive at</Tx>
      <Tx style={styles.arriveBig}>{formatHM(pay.arriveMin)}</Tx>
      <Tx style={styles.confirmWindow}>
        {formatPaidHours(pay.hours)} · {formatHM(pay.paidStartMin)}–{formatHM(pay.endMin)}
        {card.breakMin ? ` minus ${card.breakMin} min break` : ''}
      </Tx>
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
        <View style={styles.confirmBtnRow}>
          <Tx style={[styles.confirmBtnText, poppinsTextStyle(16)]}>Jump in</Tx>
          <View style={iconSlotStyle(16)}>
            <AmberBolt fontSize={16} />
          </View>
        </View>
        </Pressable>
    </FittedSheet>
  );
}

export function JumpInSheetScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'JumpIn'>>();
  const card = route.params.card;
  const pay = useLiveQuote(card);
  const { ensureShift, state } = useApp();
  if (!pay) return null;
  const confirm = () => {
    if (!workerIsVerified(state.profile)) {
      navigation.dispatch(StackActions.replace('ProfilePage', { page: 'identity' }));
      return;
    }
    const shift = shiftFromCard(card);
    ensureShift(shift);
    navigation.dispatch(StackActions.replace('ContractPreview', { shiftId: shift.id }));
  };
  return <JoinConfirmBody card={card} pay={pay} onConfirm={confirm} onClose={() => navigation.goBack()} />;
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
  hero: { minHeight: 300, justifyContent: 'space-between', overflow: 'hidden' },
  heroTopBar: {
    minHeight: 48,
    paddingHorizontal: 16,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 3,
  },
  heroImage: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  heroImagePostnl: { top: -36, height: '118%' },
  heroHighlight: {
    position: 'absolute',
    top: 18,
    right: 28,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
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
  heroBadge: {
    backgroundColor: '#fff',
    borderRadius: 18,
    borderCurve: 'continuous',
    padding: 6,
    shadowColor: '#15131F',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  heroCopy: { paddingHorizontal: 22, paddingBottom: 36, paddingTop: 12 },
  heroKicker: {
    color: 'rgba(255,255,255,0.72)',
    fontFamily: 'Poppins_500Medium',
    fontSize: 13,
    letterSpacing: 0.2,
  },
  heroTitle: {
    color: '#fff',
    fontFamily: 'Poppins_700Bold',
    fontSize: 34,
    letterSpacing: -0.8,
    lineHeight: 40,
    marginTop: 6,
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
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
  payCard: {
    marginHorizontal: 16,
    marginTop: 4,
    backgroundColor: '#fff',
    borderRadius: 22,
    borderCurve: 'continuous',
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 8,
    shadowColor: '#15131F',
    shadowOpacity: 0.05,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  payNet: { color: '#4C1D95', fontFamily: 'Poppins_700Bold', fontSize: 36, letterSpacing: -1, lineHeight: 42 },
  payRule: { height: 1, backgroundColor: '#F0EBF8', marginTop: 2 },
  payNetLabel: { color: '#8A8499', fontFamily: 'Poppins_500Medium', fontSize: 14, marginLeft: 2, letterSpacing: 0.2 },
  payRate: { color: '#6B6880', fontFamily: 'Poppins_500Medium', fontSize: 13, letterSpacing: 0.1 },
  factRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  factChip: {
    backgroundColor: '#F6F3FB',
    color: '#5B21B6',
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 12,
    lineHeight: 16,
    borderRadius: 16,
    borderCurve: 'continuous',
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  infoHit: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  heroInstantRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  heroInstant: {
    color: '#fff',
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 14,
    lineHeight: 18,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  infoIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#F4F0FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: { fontFamily: 'Poppins_500Medium', fontSize: 12, color: '#8A8799' },
  infoValue: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, color: '#15131F', marginTop: 1 },
  captionIcon: { width: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  map: {
    marginTop: 8,
    borderRadius: 20,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: '#fff',
    shadowColor: '#15131F',
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  mapCanvas: { height: 120, backgroundColor: '#E7F0E4', overflow: 'hidden' },
  mapTile: { position: 'absolute', width: 256, height: 256 },
  mapPin: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 18,
    height: 18,
    borderRadius: 9,
    marginLeft: -9,
    marginTop: -9,
    backgroundColor: '#7C3AED',
    borderWidth: 3,
    borderColor: '#fff',
    zIndex: 2,
  },
  mapCaption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
  },
  mapText: { fontFamily: 'Poppins_500Medium', fontSize: 13, color: '#15131F', lineHeight: 18 },
  mapCredit: { fontFamily: 'Poppins_400Regular', fontSize: 10, color: '#8A8799' },
  travelMark: { width: 18, height: 16, alignItems: 'center', justifyContent: 'center' },
  pillRow: { flexDirection: 'row', gap: 8, marginTop: 0 },
  travelPill: {
    flex: 1,
    minWidth: 0,
    minHeight: 64,
    borderRadius: 18,
    borderCurve: 'continuous',
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 6,
    shadowColor: '#15131F',
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  travelPillOn: { backgroundColor: '#5B21B6', borderColor: '#5B21B6' },
  travelEmoji: { fontSize: 16 },
  travelLabel: { fontFamily: 'Poppins_600SemiBold', fontSize: 12, color: '#15131F' },
  travelMins: { fontFamily: 'Poppins_500Medium', fontSize: 11, color: '#6B6880' },
  travelLabelOn: { color: '#fff' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: '#E7DFF4',
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxWidth: '100%',
  },
  chipText: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, color: '#15131F', flexShrink: 1 },
  sheetPay: {
    marginTop: 8,
    backgroundColor: '#F4F0FE',
    borderRadius: 18,
    padding: 14,
  },
  payTitle: { fontFamily: 'Poppins_700Bold', fontSize: 16, lineHeight: 22, color: '#15131F' },
  payBody: { marginTop: 6, fontFamily: 'Poppins_400Regular', fontSize: 13, lineHeight: 19, color: '#3A3748' },
  section: {
    marginTop: 16,
    marginBottom: 8,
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
  confirmWindow: { marginTop: 2, fontFamily: 'Poppins_500Medium', fontSize: 13, color: '#3A3748' },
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
  confirmBtnRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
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
