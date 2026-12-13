import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect, Text as SvgText } from 'react-native-svg';

const POSTNL_LOGO = require('../../../assets/postnl-logo.png');

export type BrandKey =
  | 'postnl'
  | 'mcdonalds'
  | 'ah'
  | 'id'
  | 'tempo'
  | 'thuis'
  | 'dhl'
  | 'starbucks'
  | 'other';

export function brandKey(name: string): BrandKey {
  const text = name.toLowerCase();
  if (text.includes('postnl')) return 'postnl';
  if (text.includes('mcdonald')) return 'mcdonalds';
  if (text.includes('albert') || text.includes('heijn')) return 'ah';
  if (text.includes('id logistics')) return 'id';
  if (text.includes('tempo')) return 'tempo';
  if (text.includes('thuisbezorgd')) return 'thuis';
  if (text.includes('dhl')) return 'dhl';
  if (text.includes('starbucks')) return 'starbucks';
  return 'other';
}

/** Same marks as the LIVE card: the PostNL asset and the McDonald's arches, plus the other employer marks. */
export function BrandLogo({ name, size = 36, light = false }: { name: string; size?: number; light?: boolean }) {
  const key = brandKey(name);
  if (key === 'postnl') {
    return (
      <Image
        source={POSTNL_LOGO}
        style={light ? { width: size, height: size, tintColor: '#FFFFFF' } : { width: size, height: size }}
        resizeMode="contain"
      />
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {key === 'mcdonalds' ? <McArches light={light} /> : null}
      {key === 'ah' ? <AhMark light={light} /> : null}
      {key === 'id' ? <IdMark light={light} /> : null}
      {key === 'tempo' ? <TempoMark light={light} /> : null}
      {key === 'thuis' ? <ThuisMark light={light} /> : null}
      {key === 'dhl' ? <DhlMark light={light} /> : null}
      {key === 'starbucks' ? <StarbucksMark light={light} /> : null}
      {key === 'other' ? <OtherMark name={name} light={light} /> : null}
    </Svg>
  );
}

/** Large faded mark on the right of a coloured card. */
export function BrandWatermark({ name }: { name: string }) {
  return (
    <View pointerEvents="none" style={styles.watermark}>
      <BrandLogo name={name} size={168} light />
    </View>
  );
}

function StarbucksMark({ light }: { light?: boolean }) {
  return (
    <>
      <Circle cx={32} cy={32} r={28} fill={light ? '#FFFFFF' : '#00704A'} />
      <Circle cx={32} cy={32} r={10} fill="none" stroke={light ? '#00704A' : '#FFFFFF'} strokeWidth={3} />
    </>
  );
}

function McArches({ light }: { light?: boolean }) {
  return (
    <Path
      d="M8 56C8 30 12 12 20 12c4.2 0 6.4 8 8.6 18C31 20 33.2 12 37.4 12 45.4 12 50 30 50 56h-7.2c0-18-2-28-4.6-28-1.7 0-3.2 8-4 28h-8.4c-.8-20-2.3-28-4-28-2.6 0-4.6 10-4.6 28z"
      fill={light ? '#FFFFFF' : '#FFC72C'}
    />
  );
}

function AhMark({ light }: { light?: boolean }) {
  return (
    <>
      {light ? null : <Rect x="2" y="2" width="60" height="60" rx="14" fill="#00A0E2" />}
      <SvgText
        x="32"
        y="44"
        textAnchor="middle"
        fontFamily="Poppins_700Bold"
        fontSize="32"
        fill="#FFFFFF"
      >
        ah
      </SvgText>
    </>
  );
}

function IdMark({ light }: { light?: boolean }) {
  const ink = light ? '#FFFFFF' : '#003DA5';
  return (
    <>
      <SvgText x="8" y="46" fontFamily="Poppins_700Bold" fontSize="34" fill={ink}>
        ID
      </SvgText>
      <Rect x="16" y="12" width="9" height="9" rx="1.5" fill={light ? '#FFFFFF' : '#F26A21'} />
    </>
  );
}

function TempoMark({ light }: { light?: boolean }) {
  return (
    <>
      {light ? null : <Rect x="4" y="4" width="56" height="56" rx="14" fill="#E10600" />}
      <Path d="M16 16h32v8H36v24h-8V24H16z" fill="#FFFFFF" />
    </>
  );
}

function ThuisMark({ light }: { light?: boolean }) {
  return (
    <>
      {light ? null : <Circle cx="32" cy="32" r="28" fill="#FF8000" />}
      <Circle cx="24" cy="26" r="3" fill="#FFFFFF" />
      <Circle cx="40" cy="26" r="3" fill="#FFFFFF" />
      <Path d="M20 36c4 8 20 8 24 0" stroke="#FFFFFF" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </>
  );
}

function DhlMark({ light }: { light?: boolean }) {
  return (
    <>
      {light ? null : <Rect x="2" y="14" width="60" height="36" rx="6" fill="#FFCC00" />}
      <SvgText
        x="32"
        y="40"
        textAnchor="middle"
        fontFamily="Poppins_700Bold"
        fontSize="20"
        fill={light ? '#FFFFFF' : '#D40511'}
      >
        DHL
      </SvgText>
    </>
  );
}

function OtherMark({ name, light }: { name: string; light?: boolean }) {
  const letters = name.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || 'ES';
  return (
    <>
      {light ? null : <Rect x="2" y="2" width="60" height="60" rx="14" fill="#4C1D95" />}
      <SvgText
        x="32"
        y="42"
        textAnchor="middle"
        fontFamily="Poppins_700Bold"
        fontSize="22"
        fill="#FFFFFF"
      >
        {letters}
      </SvgText>
    </>
  );
}

const styles = StyleSheet.create({
  watermark: {
    position: 'absolute',
    right: -28,
    top: 24,
    opacity: 0.22,
  },
});
