import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppBackground, BackButton } from '../components/home/ScreenChrome';
import { brandConfig } from '../config/brand';
import type { RootStackParamList } from '../navigation/types';
import { useApp } from '../state/AppContext';

function P({ children }: { children: string }) {
  return <Text style={styles.p}>{children}</Text>;
}

export const LegalScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'Legal'>>();
  const { state } = useApp();
  const nl = state.language === 'nl';
  const terms = route.params.doc === 'terms';
  const who = `${brandConfig.legalName}, ${brandConfig.legalForm}, KVK ${brandConfig.kvk}, vestigingsnummer ${brandConfig.branchNumber}, ${brandConfig.address}, ${brandConfig.postcode} ${brandConfig.city}. ${brandConfig.supportEmail}. ${brandConfig.site}.`;

  return (
    <View style={styles.root}>
      <AppBackground />
      <SafeAreaView edges={['top']} style={styles.bar}>
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={styles.title}>{terms ? (nl ? 'Voorwaarden' : 'Terms') : (nl ? 'Privacy' : 'Privacy')}</Text>
      </SafeAreaView>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.h}>{who}</Text>
        {terms ? (
          <>
            <P>
              {nl
                ? 'Extra Shift brengt mensen en bedrijven bij elkaar voor extra shifts. Extra Shift is niet je werkgever en geen uitzendbureau. Het bedrijf of het bureau op het contract is de werkgever.'
                : 'Extra Shift introduces people and companies for extra shifts. Extra Shift is not your employer and is not a staffing agency. The company or the agency named on the contract is the employer.'}
            </P>
            <P>
              {nl
                ? 'Elke shift heeft een kort contract voordat je meedoet. Het nettobedrag in de app is een schatting. Direct na de shift kun je 90% daarvan als loonvoorschot ontvangen. De rest volgt met de loonstrook. Extra Shift houdt geen fee in op jouw loon.'
                : 'Each shift has a short contract before you join. The net amount in the app is an estimate. Right after the shift you can receive 90% of it as a wage advance. The rest follows with payroll. Extra Shift takes no fee from your wage.'}
            </P>
            <P>
              {nl
                ? 'Je IBAN geef je bij het aanmelden. Een latere wijziging is een verzoek dat wij goedkeuren, en de rekening moet op dezelfde naam staan. Je naam wijzig je via support. Verificatie van je ID is optioneel en geeft een badge als hij af is.'
                : 'You give your IBAN when you sign up. A later change is a request we approve, and the account must be in the same name. Your name is changed through support. ID verification is optional and shows a badge when it is done.'}
            </P>
            <P>
              {nl
                ? 'De app is in het Engels en het Nederlands. Support is info@extrashift.nl. Er is geen telefoonnummer en geen WhatsApp in de app.'
                : 'The app is in English and Dutch. Support is info@extrashift.nl. The app does not show a phone number or WhatsApp.'}
            </P>
          </>
        ) : (
          <>
            <P>
              {nl
                ? 'Extra Shift verwerkt persoonsgegevens om je account, shifts, betalingen en support te laten werken. Verwerkingsverantwoordelijke: Catalin Marian, eenmanszaak Extra Shift.'
                : 'Extra Shift processes personal data to run your account, shifts, payouts and support. The controller is Catalin Marian, sole proprietorship Extra Shift.'}
            </P>
            <P>
              {nl
                ? 'We gebruiken je naam, e-mail, telefoon, stad, IBAN en, als je die uploadt, een foto van je ID. Een volledig BSN bewaren we niet. Alleen de laatste cijfers, als je die zelf invult. Foto’s blijven op dit toestel tenzij je ze deelt voor verificatie.'
                : 'We use your name, email, phone, city, IBAN and, if you upload one, a photo of your ID. We do not store a full BSN. Only the last digits, if you type them. Photos stay on this phone unless you share them for verification.'}
            </P>
            <P>
              {nl
                ? 'Je kunt inzage of verwijdering vragen via info@extrashift.nl. De site is https://extrashift.nl. Activiteit: software ontwikkeling.'
                : 'You can ask to see or delete your data at info@extrashift.nl. The site is https://extrashift.nl. Activity: software development.'}
            </P>
          </>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 8 },
  title: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 22, color: '#15131F' },
  body: { padding: 20, paddingBottom: 48, gap: 12 },
  h: { fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 13, lineHeight: 19, color: '#5B21B6' },
  p: { fontFamily: 'PlusJakartaSans_500Medium', fontSize: 15, lineHeight: 22, color: '#15131F' },
});
