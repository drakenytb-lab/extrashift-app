import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Pressable } from 'react-native';
import { AppBackground } from '../components/home/ScreenChrome';
import { useApp } from '../state/AppContext';
import type { RootStackParamList } from '../navigation/types';

const COMPANY = 'Extra Shift, eenmanszaak of Catalin Marian, KVK 42249586, vestigingsnummer 000067574289, Aphroditestraat 35, 5047 TW Tilburg. info@extrashift.nl · https://extrashift.nl';

export const LegalScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'Legal'>>();
  const { state } = useApp();
  const nl = state.language === 'nl';
  const privacy = route.params.page === 'privacy';
  const title = privacy ? (nl ? 'Privacy' : 'Privacy') : (nl ? 'Voorwaarden' : 'Terms');
  const body = privacy
    ? nl
      ? `Extra Shift verwerkt je naam, e-mail, telefoon, IBAN, optionele identiteitsgegevens en shiftgegevens om je account, contracten, betalingen en support te laten werken.\n\nVerwerkingsverantwoordelijke: ${COMPANY}\n\nJe IBAN moet op jouw naam staan. Een wijziging blijft in behandeling tot Extra Shift die goedkeurt.\n\nJe kunt inzage of verwijdering vragen via info@extrashift.nl.`
      : `Extra Shift processes your name, email, phone, IBAN, optional identity details and shift data to run your account, contracts, payouts and support.\n\nController: ${COMPANY}\n\nYour IBAN must be in your own name. A change stays pending until Extra Shift approves it.\n\nAsk for access or deletion at info@extrashift.nl.`
    : nl
      ? `Deze voorwaarden gelden voor de Extra Shift-app voor werkenden.\n\n${COMPANY}\n\nExtra Shift is het platform. Je werkgever is het bedrijf of het bureau op het contract van de shift. Elke shift heeft een contract. Het getoonde netto is een schatting na loonbelasting. Direct is 90% daarvan als loonvoorschot. De overige 10% volgt met de loonstrook. Extra Shift rekent werkenden €0,00.\n\nVerificatie is optioneel en kan vooraf. Je kunt een shift doen zonder verificatie.\n\nDe app is beschikbaar in het Engels en het Nederlands.`
      : `These terms apply to the Extra Shift app for workers.\n\n${COMPANY}\n\nExtra Shift is the platform. Your employer is the company or the agency named on the shift contract. Every shift comes with a contract. The net shown is an estimate after wage tax. Instant is 90% of that net, paid as a wage advance. The other 10% follows with the payslip. Extra Shift charges workers €0,00.\n\nVerification is optional and can be done in advance. You can join a shift without it.\n\nThe app is available in English and Dutch.`;

  return (
    <View style={styles.root}>
      <AppBackground />
      <SafeAreaView edges={['top']} style={styles.bar}>
        <Pressable onPress={() => navigation.goBack()} style={({ pressed }) => [styles.back, pressed && { opacity: 0.7 }]}>
          <Ionicons name="arrow-back" size={20} color="#15131F" />
        </Pressable>
        <Text style={styles.title}>{title}</Text>
      </SafeAreaView>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.copy}>{body}</Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 8 },
  back: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 22, color: '#15131F' },
  body: { padding: 20, paddingBottom: 48 },
  copy: { fontFamily: 'PlusJakartaSans_500Medium', fontSize: 15, lineHeight: 23, color: '#15131F' },
});
