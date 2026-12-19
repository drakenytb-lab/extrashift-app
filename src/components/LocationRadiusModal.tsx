import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DUTCH_CITIES } from '../data/dutchCities';
import { interpolate, type TranslationSchema } from '../i18n';
import { theme } from '../theme/tokens';
import { DistanceSlider } from './DistanceSlider';
import { PrimaryButton } from './PrimaryButton';

interface LocationRadiusModalProps {
  visible: boolean;
  city: string;
  maxDistanceKm: number | null;
  t: TranslationSchema;
  onClose: () => void;
  onSave: (city: string, maxDistanceKm: number | null) => void;
}

export const LocationRadiusModal: React.FC<LocationRadiusModalProps> = ({
  visible,
  city,
  maxDistanceKm,
  t,
  onClose,
  onSave,
}) => {
  const [selectedCity, setSelectedCity] = useState(city);
  const [selectedRadius, setSelectedRadius] = useState<number | null>(maxDistanceKm);
  const [search, setSearch] = useState('');
  const [sliderDragging, setSliderDragging] = useState(false);

  useEffect(() => {
    if (visible) {
      setSelectedCity(city);
      setSelectedRadius(maxDistanceKm);
      setSearch('');
      setSliderDragging(false);
    }
  }, [visible, city, maxDistanceKm]);

  const filteredCities = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return DUTCH_CITIES;
    return DUTCH_CITIES.filter((c) => c.name.toLowerCase().includes(q));
  }, [search]);

  const handleConfirm = () => {
    onSave(selectedCity, selectedRadius);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>{t.discover.locationModalTitle}</Text>
            <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={theme.colors.ink} />
            </Pressable>
          </View>

          <ScrollView
            scrollEnabled={!sliderDragging}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scroll}
          >
            <View style={styles.searchBox}>
              <Ionicons name="search" size={17} color={theme.colors.inkMuted} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder={t.discover.locationSearchPlaceholder}
                placeholderTextColor={theme.colors.inkMuted}
                style={styles.searchInput}
                autoCorrect={false}
              />
              {search.length > 0 && (
                <Pressable onPress={() => setSearch('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={17} color={theme.colors.inkMuted} />
                </Pressable>
              )}
            </View>

            <View style={styles.chipWrap}>
              {filteredCities.map((c) => {
                const active = selectedCity.toLowerCase() === c.name.toLowerCase();
                return (
                  <Pressable
                    key={c.name}
                    onPress={() => setSelectedCity(c.name)}
                    style={[styles.cityChip, active && styles.chipActive]}
                  >
                    <Ionicons
                      name="location-outline"
                      size={13}
                      color={active ? theme.colors.white : theme.colors.primary}
                    />
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {c.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>{t.discover.radiusSection}</Text>
            <DistanceSlider
              value={selectedRadius}
              onChange={setSelectedRadius}
              allNlLabel={t.discover.radiusAllNL}
              nearestHint={interpolate(t.discover.nearestTopLabel, { count: 5 })}
              onSlidingStart={() => setSliderDragging(true)}
              onSlidingEnd={() => setSliderDragging(false)}
            />
          </ScrollView>

          <View style={styles.footer}>
            <PrimaryButton label={t.filters.applyFilters} onPress={handleConfirm} />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.48)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '84%',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 26,
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.border,
    alignSelf: 'center',
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    paddingBottom: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.ink,
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.inkSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 18,
    marginBottom: 10,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderCurve: 'continuous',
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  chipTextActive: {
    color: theme.colors.white,
  },
  footer: {
    paddingTop: 12,
  },
});
