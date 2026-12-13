import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { AVAILABLE_CERTIFICATES } from '../data/seedShifts';
import { LANGUAGES } from '../i18n';
import { useApp } from '../state/AppContext';
import { WorkerAvatar } from '../components/WorkerAvatar';
import { PrimaryButton } from '../components/PrimaryButton';
import { AppBackground } from '../components/home/ScreenChrome';
import type { RootStackParamList } from '../navigation/types';

export const ProfilePageScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ProfilePage'>>();
  const { state, t, setLanguage, updateProfile, toggleCertificate, toggleSpokenLanguage } = useApp();
  const page = route.params.page;
  const nl = state.language === 'nl';
  const [fullName, setFullName] = useState(state.profile.fullName);
  const [city, setCity] = useState(state.profile.city);
  const [phone, setPhone] = useState(state.profile.phone);
  const [email, setEmail] = useState(state.profile.email);
  const worked = state.profile.completedShiftsCount > 0;

  const title =
    page === 'personal' ? (nl ? 'Persoonlijke gegevens' : 'Personal details')
    : page === 'language' ? t.profile.languageSection
    : page === 'work' ? t.profile.workModeSection
    : page === 'identity' ? (nl ? 'Identiteit' : 'Identity')
    : page === 'certificates' ? t.profile.certificatesSection
    : page === 'documents' ? (nl ? 'ID, BSN en contract' : 'ID, BSN and contract')
    : t.profile.previewCompany;

  const savePersonal = () => {
    updateProfile({
      fullName: fullName.trim() || state.profile.fullName,
      city: city.trim() || state.profile.city,
      phone: phone.trim(),
      email: email.trim(),
    });
    navigation.goBack();
  };

  return (
    <View style={styles.root}>
      <AppBackground />
      <SafeAreaView edges={['top']} style={styles.bar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.back}>
          <Ionicons name="arrow-back" size={20} color="#15131F" />
        </Pressable>
        <Text style={styles.title}>{title}</Text>
      </SafeAreaView>
      <ScrollView contentContainerStyle={styles.body}>
        {page === 'personal' ? (
          <View style={styles.card}>
            <Field label={t.profile.name} value={fullName} onChangeText={setFullName} />
            <Field label={t.profile.city} value={city} onChangeText={setCity} />
            <Field label={t.profile.phone} value={phone} onChangeText={setPhone} />
            <Field label={t.profile.email} value={email} onChangeText={setEmail} />
            <PrimaryButton label={t.profile.saveChanges} onPress={savePersonal} />
          </View>
        ) : null}
        {page === 'language' ? (
          <View style={styles.card}>
            {LANGUAGES.map((lang) => {
              const on = state.language === lang.code;
              return (
                <Pressable key={lang.code} onPress={() => setLanguage(lang.code, true)} style={[styles.row, on && styles.rowOn]}>
                  <Text style={styles.rowLabel}>{lang.nativeName}</Text>
                  {on ? <Ionicons name="checkmark" size={18} color="#7C3AED" /> : null}
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {page === 'work' ? (
          <View style={styles.card}>
            {(['flex', 'direct'] as const).map((mode) => {
              const on = state.profile.workMode === mode;
              const label = mode === 'flex' ? t.onboarding.flexModeTitle : t.onboarding.directModeTitle;
              return (
                <Pressable key={mode} onPress={() => updateProfile({ workMode: mode })} style={[styles.row, on && styles.rowOn]}>
                  <Text style={styles.rowLabel}>{label}</Text>
                  {on ? <Ionicons name="checkmark" size={18} color="#7C3AED" /> : null}
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {page === 'identity' ? (
          <View style={styles.card}>
            <Text style={styles.lead}>
              {state.profile.idVerified
                ? t.profile.idVerifiedLabel.replace('{last4}', state.profile.idDocumentLast4 || state.profile.bsnLast4 || '0000')
                : t.profile.idPendingLabel}
            </Text>
            <Text style={styles.lead}>{worked ? `${state.profile.rating.toFixed(1)} ★` : t.profile.noRating}</Text>
          </View>
        ) : null}
        {page === 'certificates' ? (
          <View style={styles.card}>
            <Text style={styles.lead}>{t.profile.certificatesHint}</Text>
            <View style={styles.wrap}>
              {AVAILABLE_CERTIFICATES.map((cert) => {
                const on = state.profile.certificates.includes(cert);
                return (
                  <Pressable key={cert} onPress={() => toggleCertificate(cert)} style={[styles.chip, on && styles.chipOn]}>
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{cert}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={[styles.lead, { marginTop: 12 }]}>{t.market.languagesSpoken}</Text>
            <View style={styles.wrap}>
              {['Dutch', 'English', 'Romanian', 'Hungarian', 'Polish'].map((language) => {
                const on = (state.profile.languagesSpoken ?? []).includes(language);
                return (
                  <Pressable key={language} onPress={() => toggleSpokenLanguage(language)} style={[styles.chip, on && styles.chipOn]}>
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{language}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
        {page === 'documents' ? (
          <View style={styles.card}>
            <Text style={styles.lead}>{t.profile.incompleteBody}</Text>
            <Pressable onPress={() => navigation.navigate('JoinOnboarding', {})} style={styles.row}>
              <Text style={styles.rowLabel}>{nl ? 'Documenten bijwerken' : 'Update documents'}</Text>
              <Ionicons name="chevron-forward" size={16} color="#8A8799" />
            </Pressable>
          </View>
        ) : null}
        {page === 'preview' ? (
          <View style={styles.preview}>
            {state.profile.coverUri ? null : <View style={styles.cover} />}
            <WorkerAvatar avatarUri={state.profile.avatarUri} size={84} borderRadius={28} borderWidth={3} borderColor="#fff" backgroundColor="#F4F0FE" />
            <Text style={styles.previewName}>{state.profile.fullName || state.profile.email}</Text>
            <Text style={styles.lead}>{worked ? `${state.profile.rating.toFixed(1)} ★ · ${state.profile.city}` : `${t.profile.noRating} · ${state.profile.city}`}</Text>
            <Text style={styles.lead}>{nl ? 'Zo zien bedrijven je profiel.' : 'This is how companies see your profile.'}</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
};

function Field({ label, value, onChangeText }: { label: string; value: string; onChangeText: (value: string) => void }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <Text style={styles.field}>{label}</Text>
      <TextInput value={value} onChangeText={onChangeText} style={styles.input} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 8 },
  back: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 22, color: '#15131F' },
  body: { padding: 16, paddingBottom: 40 },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 16, borderWidth: 1, borderColor: '#EFEBF8', gap: 8 },
  lead: { fontFamily: 'PlusJakartaSans_500Medium', fontSize: 14, lineHeight: 20, color: '#3A3748' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F3F0F8' },
  rowOn: { backgroundColor: '#F7F3FF', borderRadius: 12, paddingHorizontal: 10 },
  rowLabel: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: '#15131F' },
  field: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 12, color: '#6B6880', marginBottom: 4 },
  input: { backgroundColor: '#F7F5FB', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: '#15131F' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 999, borderWidth: 1, borderColor: '#E7D9FF', paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#fff' },
  chipOn: { backgroundColor: '#7C3AED', borderColor: '#7C3AED' },
  chipText: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 12, color: '#15131F' },
  chipTextOn: { color: '#fff' },
  preview: { backgroundColor: '#fff', borderRadius: 24, padding: 20, alignItems: 'center', gap: 8 },
  cover: { alignSelf: 'stretch', height: 110, borderRadius: 18, backgroundColor: '#EDE4FF', marginBottom: 8 },
  previewName: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 22, color: '#15131F' },
});
