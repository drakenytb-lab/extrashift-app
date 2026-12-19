import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../state/AppContext';
import { PrimaryButton } from '../components/PrimaryButton';
import { AppBackground } from '../components/home/ScreenChrome';
import type { RootStackParamList } from '../navigation/types';
import { pickLibraryImage } from '../utils/pickImage';
import { workerIsVerified, workerVerificationPending } from '../utils/profileReady';
import { isValidBsn } from '../utils/bsn';
import { currentUserId } from '../services/sync';
import { supabase } from '../lib/supabaseClient';
import { isValidIban, normalizeIban } from '../utils/iban';
import { openPersonaInquiry } from '../lib/persona';
import { formatIban, workerDisplayName } from '../i18n/shiftCopy';
import { PhoneField } from '../components/PhoneField';
import { CheckMarkBox } from '../components/CheckMarkBox';
import { last4 } from '../utils/profileReady';

export const ProfilePageScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ProfilePage'>>();
  const { state, t, updateProfile, submitVerification, refreshRemote } = useApp();
  const [verifyError, setVerifyError] = useState('');
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [refreshBusy, setRefreshBusy] = useState(false);
  const [refreshNote, setRefreshNote] = useState('');
  const [restartVerify, setRestartVerify] = useState(false);
  const page = route.params.page;
  const nl = state.language === 'nl';
  const [city, setCity] = useState(state.profile.city);
  const [phone, setPhone] = useState(state.profile.phone);
  const [email, setEmail] = useState(state.profile.email);
  const [skill, setSkill] = useState('');
  const [iban, setIban] = useState('');
  const [focus, setFocus] = useState('');
  const [bsn, setBsn] = useState('');
  const [rightToWork, setRightToWork] = useState(Boolean(state.profile.rightToWorkNl));

  useEffect(() => {
    if (page === 'language' || page === 'work' || page === 'preview' || page === 'documents') {
      navigation.goBack();
    }
  }, [page, navigation]);

  useEffect(() => {
    if (page === 'identity') void refreshRemote();
    // refreshRemote is recreated each render; identity open is the trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const title =
    page === 'personal' ? (nl ? 'Persoonlijke gegevens' : 'Personal details')
    : page === 'identity' ? (nl ? 'Verificatie' : 'Verification')
    : page === 'certificates' ? (nl ? 'Certificaten en vaardigheden' : 'Certificates and skills')
    : page === 'iban' ? 'IBAN'
    : '';

  const [personalError, setPersonalError] = useState('');
  const [ibanError, setIbanError] = useState('');

  const savePersonal = () => {
    const nextEmail = email.trim().toLowerCase();
    const applyLocal = () => {
      updateProfile({
        city: city.trim() || state.profile.city,
        phone: phone.trim(),
        email: nextEmail || state.profile.email,
      });
      navigation.goBack();
    };
    if (!supabase || !nextEmail || nextEmail === state.profile.email.trim().toLowerCase()) {
      applyLocal();
      return;
    }
    void supabase.auth.updateUser({ email: nextEmail }).then(({ error }) => {
      if (error) {
        setPersonalError(error.message);
        return;
      }
      setPersonalError(nl ? 'Bevestig het nieuwe e-mailadres via de link in je inbox.' : 'Confirm the new email address with the link in your inbox.');
      applyLocal();
    }).catch((error: unknown) => {
      setPersonalError(error instanceof Error ? error.message : 'Could not update email.');
    });
  };

  const requestIban = () => {
    const next = normalizeIban(iban);
    if (!isValidIban(next)) {
      setIbanError(nl ? 'Dit IBAN is ongeldig. Voorbeeld: NL91ABNA0417164300.' : 'This IBAN is invalid. Example: NL91ABNA0417164300.');
      return;
    }
    setIbanError('');
    updateProfile({ iban: next, ibanPending: undefined });
    navigation.goBack();
  };

  return (
    <View style={styles.root}>
      <AppBackground />
      <SafeAreaView edges={['top']} style={styles.bar}>
        <Pressable onPress={() => navigation.goBack()} style={({ pressed }) => [styles.back, pressed && { opacity: 0.7 }]}>
          <Ionicons name="arrow-back" size={20} color="#15131F" />
        </Pressable>
        <Text style={styles.title}>{title}</Text>
      </SafeAreaView>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {page === 'personal' ? (
          <View style={styles.card}>
            <Text style={styles.field}>{t.profile.name}</Text>
            <View style={styles.locked}>
              <Text style={styles.lockedText}>{workerDisplayName(state.profile.fullName, state.profile.email, state.language)}</Text>
            </View>
            <Text style={styles.hint}>
              {nl
                ? 'Je volledige naam kan alleen via support worden gewijzigd.'
                : 'Your full name can only be changed through support.'}
            </Text>
            <Field label={nl ? 'Stad' : 'City'} value={city} onChangeText={setCity} placeholder={nl ? 'Bijv. Tilburg' : 'e.g. Tilburg'} focused={focus === 'city'} onFocus={() => setFocus('city')} />
            <Text style={styles.field}>{nl ? 'Telefoon' : 'Phone'}</Text>
            <PhoneField value={phone} onChange={setPhone} language={state.language} />
            <Field label="Email" value={email} onChangeText={setEmail} placeholder="name@email.com" keyboardType="email-address" focused={focus === 'email'} onFocus={() => setFocus('email')} />
            {personalError ? <Text style={styles.error}>{personalError}</Text> : null}
            <PrimaryButton label={t.profile.saveChanges} onPress={savePersonal} />
          </View>
        ) : null}
        {page === 'identity' ? (
          workerIsVerified(state.profile) ? (
            <View style={styles.card}>
              <View style={[styles.badge, { backgroundColor: '#DCFCE7' }]}>
                <Ionicons name="checkmark-circle" size={16} color="#15803D" />
                <Text style={[styles.badgeText, { color: '#15803D' }]}>{nl ? 'Identiteit geverifieerd ✓' : 'Identity verified ✓'}</Text>
              </View>
              <Text style={styles.lead}>
                {nl
                  ? 'Je identiteit is blijvend geverifieerd. Je kunt shifts boeken.'
                  : 'Your identity is verified permanently. You can book shifts.'}
              </Text>
            </View>
          ) : workerVerificationPending(state.profile) && !restartVerify ? (
            <View style={styles.card}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{nl ? 'Verificatie in behandeling' : 'Verification in progress'}</Text>
              </View>
              <Text style={styles.lead}>{nl ? '1. BSN en werkrecht — Opgeslagen ✓' : '1. BSN & Right to work — Saved ✓'}</Text>
              <Text style={styles.lead}>{nl ? '2. ID en selfie (Persona) — Ingediend ✓' : '2. ID & Selfie (Persona) — Submitted ✓'}</Text>
              <Text style={styles.lead}>{nl ? '3. Eindcontrole — In behandeling (meestal binnen 24 uur)' : '3. Final review — In progress (usually under 24h)'}</Text>
              {refreshNote ? <Text style={styles.hint}>{refreshNote}</Text> : null}
              <PrimaryButton
                label={refreshBusy ? (nl ? 'Status ophalen…' : 'Checking status…') : (nl ? 'Status vernieuwen' : 'Refresh status')}
                disabled={refreshBusy}
                loading={refreshBusy}
                onPress={() => {
                  setRefreshBusy(true);
                  setRefreshNote('');
                  void refreshRemote().then((result) => {
                    setRefreshBusy(false);
                    if (!result.ok) {
                      setRefreshNote(result.error || (nl ? 'Status kon niet worden vernieuwd.' : 'Status could not be refreshed.'));
                      return;
                    }
                    const fresh = result.verificationStatus;
                    setRefreshNote(
                      fresh === 'pending' || fresh === 'in_progress' || fresh === 'submitted'
                        ? (nl ? 'Nog in behandeling' : 'Still pending review')
                        : (nl ? 'Bijgewerkt' : 'Updated')
                    );
                  }).catch((error: unknown) => {
                    setRefreshBusy(false);
                    setRefreshNote(error instanceof Error ? error.message : (nl ? 'Status kon niet worden vernieuwd.' : 'Status could not be refreshed.'));
                  });
                }}
              />
              <PrimaryButton
                variant="outline"
                label={nl ? 'Verificatie opnieuw starten' : 'Restart / Retry verification'}
                onPress={() => {
                  setRestartVerify(true);
                  setVerifyError('');
                }}
              />
            </View>
          ) : (
          <View style={styles.card}>
            <Text style={styles.lead}>
              {nl
                ? 'Verificatie is vereist om te werken. Vul je BSN in, bevestig je werkrecht en rond ID en selfie af met Persona.'
                : 'Verification is required to work. Enter your BSN, confirm your right to work, then complete ID and selfie with Persona.'}
            </Text>
            {state.profile.verificationStatus === 'rejected' ? (
              <Text style={styles.error}>{state.profile.verificationNote || (nl ? 'Verificatie is afgewezen. Probeer opnieuw met Persona.' : 'Verification was rejected. Retry with Persona.')}</Text>
            ) : (
              <Text style={styles.hint}>{nl ? 'Niet geverifieerd' : 'Not verified'}</Text>
            )}
            <Field
              label="BSN"
              value={bsn}
              onChangeText={setBsn}
              placeholder="123456789"
              keyboardType="phone-pad"
              focused={focus === 'bsn'}
              onFocus={() => setFocus('bsn')}
            />
            <Pressable onPress={() => setRightToWork((value) => !value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <CheckMarkBox checked={rightToWork} />
              <Text style={styles.lead}>{nl ? 'Ik heb het recht om in Nederland te werken.' : 'I have the right to work in the Netherlands.'}</Text>
            </Pressable>
            {verifyError ? <Text style={styles.error}>{verifyError}</Text> : null}
            <PrimaryButton
              label={verifyBusy ? (nl ? 'Persona openen…' : 'Opening Persona…') : (state.profile.verificationStatus === 'rejected' ? (nl ? 'Opnieuw met Persona' : 'Retry with Persona') : (nl ? 'Verifieer ID en selfie met Persona' : 'Verify ID & Selfie with Persona'))}
              onPress={() => {
                const digits = bsn.replace(/\D/g, '');
                if (!isValidBsn(digits)) {
                  setVerifyError(nl ? 'BSN is ongeldig. Vul 9 cijfers in die de 11-proef halen.' : 'BSN is invalid. Enter 9 digits that pass the Dutch 11-proof check.');
                  return;
                }
                if (!rightToWork) {
                  setVerifyError(nl ? 'Vink aan dat je in Nederland mag werken.' : 'Tick the box confirming you have the right to work in the Netherlands.');
                  return;
                }
                setVerifyBusy(true);
                setVerifyError('');
                void (async () => {
                  updateProfile({ bsnLast4: last4(digits), rightToWorkNl: true });
                  const referenceId = (await currentUserId()) || state.sessionEmail || 'local-worker';
                  const redirect = await openPersonaInquiry(referenceId);
                  if (!redirect) {
                    setVerifyBusy(false);
                    setVerifyError(nl ? 'Verificatie is niet afgerond. Tik hieronder om het opnieuw te proberen.' : "Verification wasn't completed. Tap below to try again.");
                    return;
                  }
                  const failed = redirect.status === 'failed' || redirect.status === 'declined';
                  const approved = redirect.status === 'approved' || redirect.status === 'completed';
                  const error = await submitVerification({
                    bsnLast4: last4(digits),
                    rightToWorkNl: true,
                    personaInquiryId: redirect.inquiryId,
                    personaStatus: redirect.status || 'submitted',
                    status: approved ? 'approved' : failed ? 'rejected' : 'pending',
                  });
                  setVerifyBusy(false);
                  if (error) setVerifyError(error);
                  else setRestartVerify(false);
                })();
              }}
            />
          </View>
          )
        ) : null}
        {page === 'certificates' ? (
          <View style={styles.card}>
            <Text style={styles.lead}>
              {nl ? 'Typ je eigen vaardigheden. Er is geen vaste lijst.' : 'Type your own skills. There is no fixed list.'}
            </Text>
            <Field label={nl ? 'Vaardigheid' : 'Skill'} value={skill} onChangeText={setSkill} placeholder={nl ? 'Bijv. EPT, HACCP, barista' : 'e.g. EPT, HACCP, barista'} focused={focus === 'skill'} onFocus={() => setFocus('skill')} />
            <PrimaryButton
              label={nl ? 'Toevoegen' : 'Add'}
              onPress={() => {
                const next = skill.trim();
                if (next.length < 2 || state.profile.certificates.includes(next)) return;
                updateProfile({ certificates: [...state.profile.certificates, next] });
                setSkill('');
              }}
            />
            <View style={styles.wrap}>
              {state.profile.certificates.map((cert) => (
                <Pressable key={cert} onPress={() => updateProfile({ certificates: state.profile.certificates.filter((item) => item !== cert) })} style={styles.chipOn}>
                  <Text style={styles.chipTextOn}>{cert}  ×</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
        {page === 'iban' ? (
          <View style={styles.card}>
            <Text style={styles.lead}>
              {nl
                ? 'Het IBAN moet op dezelfde naam staan als het account.'
                : 'The IBAN must be in the same name as the account.'}
            </Text>
            <Text style={styles.field}>{nl ? 'Huidig IBAN' : 'Current IBAN'}</Text>
            <View style={styles.locked}>
              <Text style={styles.lockedText}>{state.profile.iban || (nl ? 'Nog geen IBAN' : 'No IBAN yet')}</Text>
            </View>
            <Field
              label={nl ? 'Nieuw IBAN' : 'New IBAN'}
              value={iban}
              onChangeText={(value) => { setIban(formatIban(value)); setIbanError(''); }}
              placeholder="NL00 BANK 0000 0000 00"
              autoCapitalize="characters"
              focused={focus === 'iban'}
              onFocus={() => setFocus('iban')}
              iban
            />
            {ibanError ? <Text style={styles.error}>{ibanError}</Text> : null}
            <PrimaryButton label={nl ? 'IBAN opslaan' : 'Save IBAN'} onPress={requestIban} />
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
};

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  focused,
  onFocus,
  keyboardType,
  autoCapitalize,
  iban,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  focused?: boolean;
  onFocus?: () => void;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  autoCapitalize?: 'none' | 'characters';
  iban?: boolean;
}) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={styles.field}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#A7A3B5"
        onFocus={onFocus}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize || 'sentences'}
        style={[styles.input, focused && styles.inputOn, iban && styles.ibanInput]}
        autoCorrect={false}
        spellCheck={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 8 },
  back: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 22, color: '#15131F' },
  body: { padding: 16, paddingBottom: 48 },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 16, borderWidth: 1, borderColor: '#EFEBF8', gap: 8 },
  lead: { fontFamily: 'PlusJakartaSans_500Medium', fontSize: 14, lineHeight: 21, color: '#3A3748' },
  hint: { fontFamily: 'PlusJakartaSans_500Medium', fontSize: 12, lineHeight: 17, color: '#6B6880', marginBottom: 8 },
  error: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 13, lineHeight: 18, color: '#B42318', marginBottom: 8 },
  field: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 12, color: '#5B21B6', marginBottom: 6 },
  input: {
    backgroundColor: '#F7F5FB',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E7D9FF',
    paddingHorizontal: 14,
    minHeight: 48,
    fontSize: 16,
    color: '#15131F',
    letterSpacing: 0,
  },
  inputOn: { borderColor: '#7C3AED', backgroundColor: '#fff' },
  ibanInput: { letterSpacing: 0, fontFamily: 'PlusJakartaSans_600SemiBold' },
  locked: { backgroundColor: '#F4F0FE', borderRadius: 14, minHeight: 48, justifyContent: 'center', paddingHorizontal: 14 },
  lockedText: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 16, color: '#15131F' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: '#F3ECFF', borderRadius: 16,
    borderCurve: 'continuous', paddingHorizontal: 10, paddingVertical: 6 },
  badgeText: { fontFamily: 'PlusJakartaSans_800ExtraBold', color: '#7C3AED', fontSize: 12 },
  upload: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F7F3FF', borderRadius: 14, padding: 14 },
  uploadText: { fontFamily: 'PlusJakartaSans_700Bold', color: '#5B21B6', fontSize: 15 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chipOn: { backgroundColor: '#7C3AED', borderRadius: 16,
    borderCurve: 'continuous', paddingHorizontal: 12, paddingVertical: 8 },
  chipTextOn: { color: '#fff', fontFamily: 'PlusJakartaSans_700Bold', fontSize: 13 },
  pending: { backgroundColor: '#FFF7ED', borderRadius: 14, padding: 12, gap: 4 },
  pendingTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', color: '#C2410C', fontSize: 14 },
});
