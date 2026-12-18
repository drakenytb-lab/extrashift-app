import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AmberBolt } from './tabMarks';
import Svg, { Path } from 'react-native-svg';
import { FittedSheet, SheetCloseButton } from './ScreenChrome';
import type { RootStackParamList } from '../../navigation/types';
import {
  formatEuro,
  formatHM,
  formatHoursLabel,
  type LiveCardInput,
  type LivePay,
} from './livePay';
import { useLiveQuote } from './useLiveQuote';
import { useApp } from '../../state/AppContext';

const POSTNL_LOGO = require('../../../assets/postnl-logo.png');

function Tx(props: React.ComponentProps<typeof Text>) {
  return <Text allowFontScaling={false} maxFontSizeMultiplier={1} {...props} />;
}

/** Pay sheet shared by the home card and shift detail. Numbers come from useLiveQuote. */
export function PaySheetScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'PaySheet'>>();
  const { state } = useApp();
  const card = route.params.card;
  const pay = useLiveQuote(card);
  if (!pay) return null;
  return <PayDetailsBody card={card} pay={pay} dutch={state.language === 'nl'} onClose={() => navigation.goBack()} />;
}

function PayDetailsBody({
  card,
  pay,
  dutch,
  onClose,
}: {
  card: LiveCardInput;
  pay: LivePay;
  dutch?: boolean;
  onClose: () => void;
}) {

  const rows: Array<{ label: string; sub?: string; value: string; kind?: 'net' | 'instant' }> = [
    { label: 'Hourly rate', sub: `Gross, set by ${card.company}`, value: `${formatEuro(pay.rate)} / h` },
    {
      label: 'Hours you are paid',
      sub: `${formatHM(pay.paidStartMin)} – ${formatHM(pay.endMin)}${card.breakMin ? ` · minus ${card.breakMin} min break` : ''}`,
      value: formatHoursLabel(pay.hours),
    },
    { label: `Break · ${card.breakMin} min`, sub: `Set by ${card.company}`, value: 'Unpaid' },
    {
      label: 'Gross pay',
      sub: `${formatEuro(pay.rate)} × ${String(pay.hours.toFixed(2)).replace('.', ',')} h`,
      value: formatEuro(pay.gross),
    },
    {
      label: 'Holiday pay 8%',
      sub: `Included · ${formatEuro(pay.holiday)}`,
      value: 'Included',
    },
    { label: 'Estimated wage tax', sub: 'Taken off by the employer', value: `− ${formatEuro(pay.tax)}` },
    { label: 'Estimated net', value: `€${pay.net}`, kind: 'net' },
    {
      label: 'Right after the shift',
      sub: '90% wage advance to your IBAN',
      value: `€${pay.instant}`,
      kind: 'instant',
    },
    { label: dutch ? 'Later, met de loonstrook' : 'Later, with the payslip', value: `€${pay.rest}` },
    { label: dutch ? 'Extra Shift fee' : 'Extra Shift fee', value: '€0,00' },
  ];

  return (
    <FittedSheet>
      <View style={styles.head}>
        <View style={styles.logo}>
          {card.variant === 'postnl' ? (
            <Image source={POSTNL_LOGO} style={styles.logoImg} resizeMode="contain" />
          ) : (
            <Svg width={28} height={28} viewBox="0 0 42 42">
              <Path
                d="M6 36C6 18 9 7 15 7c3 0 4.5 6 6 13 1.5-7 3-13 6-13 6 0 9 11 9 29h-5c0-13-1.5-20-3.2-20-1.2 0-2.3 6-2.8 20h-6c-.5-14-1.6-20-2.8-20C11.5 16 10 23 10 36z"
                fill="#FFC72C"
              />
            </Svg>
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Tx style={styles.title}>Pay details</Tx>
          <Tx style={styles.sub} numberOfLines={1}>
            {card.title} · {card.company}
          </Tx>
        </View>
        <SheetCloseButton onPress={onClose} />
      </View>
        <View style={styles.rows}>
          {rows.map((row, index) => (
            <View key={row.label} style={[styles.row, index === rows.length - 1 && { borderBottomWidth: 0 }]}>
              <View style={{ flex: 1 }}>
                <View style={styles.labelRow}>
                  {row.kind === 'instant' ? <AmberBolt fontSize={13} /> : null}
                  <Tx style={[styles.rowLabel, row.kind === 'net' && styles.rowStrong]}>
                    {row.label}
                  </Tx>
                </View>
                {row.sub ? <Tx style={styles.rowSub}>{row.sub}</Tx> : null}
              </View>
              <Tx style={[styles.rowValue, row.kind === 'net' && styles.rowNet, row.kind === 'instant' && styles.rowInstant]}>
                {row.value}
              </Tx>
            </View>
          ))}
        </View>
        <Tx style={styles.words}>
          {dutch
            ? `Direct is 90% van het geschatte netto, als voorschot. De andere 10% volgt met de loonstrook. Extra Shift rekent €0,00.`
            : `Instant is 90% of the estimated net, paid as a wage advance. The other 10% follows with the payslip. The Extra Shift fee is €0,00.`}
        </Tx>
        <Tx style={styles.disclaimer}>
          {dutch ? 'Schatting. Het eindbedrag staat op je loonstrook.' : 'Estimate. The final amount is on your payslip.'}
        </Tx>
    </FittedSheet>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  logo: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EFEBF8',
  },
  logoImg: { width: 32, height: 32 },
  title: { fontFamily: 'Poppins_700Bold', fontSize: 18, letterSpacing: -0.3, color: '#15131F' },
  sub: { fontFamily: 'Poppins_500Medium', fontSize: 12, color: '#8A8799', marginTop: 1 },
  rows: { borderRadius: 18, backgroundColor: '#FAF8FF', borderWidth: 1, borderColor: '#EFEBF8', paddingHorizontal: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEBF8',
  },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rowLabel: { fontFamily: 'Poppins_500Medium', fontSize: 13, lineHeight: 16, color: '#3A3748' },
  rowStrong: { fontFamily: 'Poppins_700Bold', color: '#15131F' },
  rowSub: { fontFamily: 'Poppins_400Regular', fontSize: 11, color: '#8A8799', marginTop: 1 },
  rowValue: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, color: '#15131F' },
  rowNet: { fontFamily: 'Poppins_700Bold', fontSize: 16, color: '#7C3AED' },
  rowInstant: { fontFamily: 'Poppins_700Bold', color: '#5B21B6' },
  words: {
    marginTop: 12,
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 14,
    lineHeight: 20,
    color: '#15131F',
    textAlign: 'center',
  },
  disclaimer: { marginTop: 8, textAlign: 'center', fontFamily: 'Poppins_400Regular', fontSize: 11, color: '#9A97A8' },
});
