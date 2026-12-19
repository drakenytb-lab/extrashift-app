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

const COMPANY_EN =
  'Extra Shift, KVK 42249586, Tilburg, Netherlands. Contact: info@extrashift.nl · https://extrashift.nl';
const COMPANY_NL =
  'Extra Shift, KVK 42249586, Tilburg, Nederland. Contact: info@extrashift.nl · https://extrashift.nl';

const TERMS_EN = `These terms apply to the Extra Shift worker app.

1. Who we are
${COMPANY_EN}
Extra Shift is a platform. We connect workers with companies and agencies. Extra Shift is not your employer. Your employer is the company or agency named on the shift contract.

2. Eligibility and mandatory verification
You must be 18 or older and allowed to work in the Netherlands. Before you can book a shift you must complete identity verification: a valid identity document, your BSN, and confirmation of your right to work in the Netherlands. This follows the Dutch Identification Act (Wet op de identificatieplicht). Browsing shifts is free. Booking is blocked until verification is complete. We keep only the last 4 digits of your BSN.

3. Booking and cancellation
Every shift has a contract. You book by reading and signing that contract. A booked shift is Upcoming. Booking does not pay you. Cancel in time if you cannot work. Repeated no-shows can limit future bookings.

4. Check-in, hours and approval
When you arrive, check in. The shift becomes Active / Working. Check out when you finish. Hours then wait for employer approval. Extra Shift does not credit pay when you only tap through the booking screens.

5. Instant Payment and payroll
The net amount shown is an estimate after wage tax. After the employer approves your hours, 90% of that approved pay can be requested as Instant Payment to your own IBAN. The remaining 10% follows with payroll. Extra Shift charges workers €0,00 of the wage. A payout request is recorded as Requested / Processing with your IBAN and timestamp, and the amount leaves your available balance.

6. Conduct
Arrive on time, follow site safety rules, and treat colleagues with respect. Do not share another person's account. Do not submit false hours.

7. Liability
Extra Shift provides the platform with reasonable care. The employer is responsible for the workplace, the work itself, and wage payment. Extra Shift is not liable for lost shifts, employer decisions, or bank delays, except where Dutch law does not allow that limit.

8. Dutch law
These terms are governed by Dutch law. Disputes go to the competent court in the Netherlands, unless mandatory law says otherwise.

The app is available in English and Dutch.`;

const TERMS_NL = `Deze voorwaarden gelden voor de Extra Shift-app voor werkenden.

1. Wie we zijn
${COMPANY_NL}
Extra Shift is een platform. Wij verbinden werkenden met bedrijven en bureaus. Extra Shift is niet je werkgever. Je werkgever is het bedrijf of bureau op het contract van de shift.

2. Geschiktheid en verplichte verificatie
Je moet 18 jaar of ouder zijn en in Nederland mogen werken. Voordat je een shift boekt, moet je je identiteit verifiëren: een geldig identiteitsdocument, je BSN en een bevestiging dat je in Nederland mag werken. Dit volgt de Wet op de identificatieplicht. Shifts bekijken is vrij. Boeken is geblokkeerd tot de verificatie klaar is. We bewaren alleen de laatste 4 cijfers van je BSN.

3. Boeken en annuleren
Elke shift heeft een contract. Je boekt door dat contract te lezen en te tekenen. Een geboekte shift staat op Aankomend. Boeken levert geen betaling op. Annuleer op tijd als je niet kunt werken. Herhaald niet verschijnen kan toekomstige boekingen beperken.

4. Inchecken, uren en goedkeuring
Als je aankomt, check je in. De shift wordt Actief / Aan het werk. Check uit als je klaar bent. Daarna wachten de uren op goedkeuring van de werkgever. Extra Shift schrijft geen loon bij als je alleen door de boekingsschermen tikt.

5. Instant Payment en loon
Het getoonde netto is een schatting na loonbelasting. Nadat de werkgever je uren goedkeurt, kun je 90% van dat goedgekeurde loon als Instant Payment naar je eigen IBAN aanvragen. De overige 10% volgt met de loonstrook. Extra Shift rekent werkenden €0,00 van het loon. Een uitbetalingsverzoek wordt vastgelegd als Aangevraagd / in behandeling, met IBAN en tijdstip, en het bedrag gaat van je beschikbare saldo af.

6. Gedrag
Kom op tijd, volg de veiligheidsregels op locatie en behandel collega's met respect. Deel geen account van iemand anders. Dien geen valse uren in.

7. Aansprakelijkheid
Extra Shift levert het platform met redelijke zorg. De werkgever is verantwoordelijk voor de werkplek, het werk zelf en de loonbetaling. Extra Shift is niet aansprakelijk voor gemiste shifts, besluiten van de werkgever of vertraging bij de bank, behalve waar het Nederlandse recht die beperking niet toestaat.

8. Nederlands recht
Op deze voorwaarden is Nederlands recht van toepassing. Geschillen gaan naar de bevoegde rechter in Nederland, tenzij dwingend recht anders bepaalt.

De app is beschikbaar in het Engels en het Nederlands.`;

const PRIVACY_EN = `This privacy policy explains how Extra Shift processes personal data under the GDPR / AVG.

1. Controller
${COMPANY_EN}

2. Data we process
- Account and contact: name, email, phone, city, language.
- Identity verification: identity document image, last 4 digits of BSN, right-to-work confirmation.
- Pay: IBAN in your own name, payout requests and timestamps.
- Work: shifts booked, check-in and check-out, hours, employer approval, ratings.
- Location: used to show distance and to confirm you are at the shift when you check in.
- Support messages and technical logs needed to run the app.

3. Legal bases
We process data to perform the contract with you, to meet legal duties such as identification and payroll records, for legitimate interests such as fraud prevention and platform security, and with consent where we ask for it (for example location permission).

4. Retention
Account data stays while your account is active and for the period needed for payroll, tax and legal claims. Identity images are kept only as long as needed for verification and legal duties. Location used for check-in is not kept as a tracking history.

5. Sharing
We share necessary data with the employer or agency on your shift, with payroll and payment providers that send Instant Payment to your IBAN, and with processors that host the app. We do not sell your data.

6. Your GDPR rights
You can ask for access, correction, deletion, restriction, objection and portability. You can withdraw consent where processing is based on consent. You can complain to the Dutch Data Protection Authority (Autoriteit Persoonsgegevens).

7. Security
We use access control, encrypted connections and limited retention. No system is perfect; contact us if you suspect misuse.

8. Contact
Questions and requests: info@extrashift.nl · https://extrashift.nl`;

const PRIVACY_NL = `Dit privacybeleid legt uit hoe Extra Shift persoonsgegevens verwerkt onder de AVG.

1. Verwerkingsverantwoordelijke
${COMPANY_NL}

2. Welke gegevens we verwerken
- Account en contact: naam, e-mail, telefoon, stad, taal.
- Identiteitsverificatie: foto van je identiteitsdocument, laatste 4 cijfers van je BSN, bevestiging van het recht om te werken.
- Betaling: IBAN op jouw naam, uitbetalingsverzoeken en tijdstippen.
- Werk: geboekte shifts, in- en uitchecken, uren, goedkeuring door de werkgever, beoordelingen.
- Locatie: om afstand te tonen en te bevestigen dat je bij de shift bent als je incheckt.
- Supportberichten en technische logs die nodig zijn om de app te laten werken.

3. Grondslagen
We verwerken gegevens om de overeenkomst met jou uit te voeren, om wettelijke plichten zoals identificatie en loonadministratie na te komen, voor gerechtvaardigde belangen zoals fraudepreventie en beveiliging, en met toestemming waar we daarom vragen (bijvoorbeeld locatietoestemming).

4. Bewaartermijnen
Accountgegevens blijven bewaard zolang je account actief is en daarna zolang nodig voor loon, belasting en juridische claims. Identiteitsfoto's bewaren we alleen zolang nodig voor verificatie en wettelijke plichten. Locatie voor inchecken bewaren we niet als volggeschiedenis.

5. Delen
We delen noodzakelijke gegevens met de werkgever of het bureau van je shift, met loon- en betaalpartijen die Instant Payment naar je IBAN sturen, en met verwerkers die de app hosten. We verkopen je gegevens niet.

6. Jouw AVG-rechten
Je kunt inzage, correctie, verwijdering, beperking, bezwaar en overdraagbaarheid vragen. Je kunt toestemming intrekken als de verwerking daarop steunt. Je kunt een klacht indienen bij de Autoriteit Persoonsgegevens.

7. Beveiliging
We gebruiken toegangsbeheer, versleutelde verbindingen en beperkte bewaartermijnen. Geen systeem is perfect; mail ons als je misbruik vermoedt.

8. Contact
Vragen en verzoeken: info@extrashift.nl · https://extrashift.nl`;

export const LegalScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'Legal'>>();
  const { state } = useApp();
  const nl = state.language === 'nl';
  const privacy = route.params.page === 'privacy';
  const title = privacy ? 'Privacy' : (nl ? 'Voorwaarden' : 'Terms');
  const body = privacy ? (nl ? PRIVACY_NL : PRIVACY_EN) : (nl ? TERMS_NL : TERMS_EN);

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
