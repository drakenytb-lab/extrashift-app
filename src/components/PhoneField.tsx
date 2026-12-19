import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COUNTRY_DIALS, DEFAULT_COUNTRY, composePhone, findCountryByDial, nationalNumber, type CountryDial } from '../data/countryCodes';
import { getShot } from '../shot/iosShot';

export function PhoneField({
  value,
  onChange,
  placeholder,
  language = 'en',
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  language?: string;
}) {
  const insets = useSafeAreaInsets();
  const [countryIso, setCountryIso] = useState(() => findCountryByDial(value || DEFAULT_COUNTRY.dial).iso);
  const country = COUNTRY_DIALS.find((item) => item.iso === countryIso) ?? DEFAULT_COUNTRY;
  const [open, setOpen] = useState(getShot()?.screen === 'country');
  const [query, setQuery] = useState('');
  const national = nationalNumber(value, country);
  const nl = language === 'nl';

  useEffect(() => {
    const next = findCountryByDial(value || DEFAULT_COUNTRY.dial);
    if (value.trim().startsWith('+')) setCountryIso(next.iso);
  }, [value]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^\+/, '');
    if (!q) return COUNTRY_DIALS;
    return COUNTRY_DIALS.filter((item) =>
      item.name.toLowerCase().includes(q) ||
      item.iso.toLowerCase().includes(q) ||
      item.dial.replace('+', '').includes(q) ||
      item.dial.includes(query.trim())
    );
  }, [query]);

  const pick = (next: CountryDial) => {
    setCountryIso(next.iso);
    onChange(composePhone(next, national));
    setQuery('');
    setOpen(false);
    Keyboard.dismiss();
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <TouchableOpacity
          onPress={() => {
            Keyboard.dismiss();
            setOpen(true);
          }}
          style={styles.prefix}
          accessibilityRole="button"
          accessibilityLabel={nl ? 'Landcode' : 'Country code'}
          hitSlop={6}
        >
          <Text style={styles.flag}>{country.flag}</Text>
          <Text style={styles.dial}>{country.dial}</Text>
          <Ionicons name="chevron-down" size={14} color="#5B21B6" />
        </TouchableOpacity>
        <TextInput
          value={national}
          onChangeText={(text) => onChange(composePhone(country, text))}
          placeholder={placeholder || (nl ? 'Telefoon' : 'Phone')}
          placeholderTextColor="#A7A3B5"
          keyboardType="phone-pad"
          style={styles.input}
        />
      </View>
      <Modal
        visible={open}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setOpen(false)}
      >
        <View style={[styles.modal, { paddingTop: Math.max(insets.top, 16) + 8 }]}>
          <View style={styles.modalHead}>
            <Text style={styles.modalTitle}>{nl ? 'Landcode' : 'Country code'}</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={8}>
              <Text style={styles.close}>{nl ? 'Sluiten' : 'Close'}</Text>
            </Pressable>
          </View>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={nl ? 'Zoek land of kengetal' : 'Search country or prefix'}
            placeholderTextColor="#A7A3B5"
            style={styles.search}
            autoCorrect={false}
            autoCapitalize="none"
          />
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.iso}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            renderItem={({ item }) => (
              <TouchableOpacity onPress={() => pick(item)} style={styles.countryRow} accessibilityRole="button">
                <Text style={styles.flag}>{item.flag}</Text>
                <Text style={styles.countryName}>{item.name}</Text>
                <Text style={styles.countryDial}>{item.dial}</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, width: '100%' },
  prefix: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E7D9FF',
    backgroundColor: '#F7F5FB',
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  flag: { fontSize: 18 },
  dial: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: '#15131F', letterSpacing: 0 },
  input: {
    flex: 1,
    minWidth: 0,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E7D9FF',
    backgroundColor: '#F7F5FB',
    paddingHorizontal: 14,
    fontSize: 16,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#15131F',
    letterSpacing: 0,
  },
  modal: { flex: 1, backgroundColor: '#fff', paddingHorizontal: 16 },
  modalHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  modalTitle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 22, color: '#15131F' },
  close: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: '#7C3AED' },
  search: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E7D9FF',
    backgroundColor: '#F7F5FB',
    paddingHorizontal: 14,
    fontSize: 16,
    letterSpacing: 0,
    marginBottom: 8,
  },
  countryRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1ECFA' },
  countryName: { flex: 1, fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 15, color: '#15131F' },
  countryDial: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 14, color: '#5B21B6' },
});
