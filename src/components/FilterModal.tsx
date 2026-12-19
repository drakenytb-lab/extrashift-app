import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { interpolate, type TranslationSchema } from '../i18n';
import { theme } from '../theme/tokens';
import type { ShiftFilters, SortOption, TimeOfDay, WorkMode } from '../types';
import { DistanceSlider } from './DistanceSlider';
import { PrimaryButton } from './PrimaryButton';

interface FilterModalProps {
  visible: boolean;
  filters: ShiftFilters;
  t: TranslationSchema;
  onClose: () => void;
  onApply: (patch: Partial<ShiftFilters>) => void;
  onReset: () => void;
}

const MIN_RATES = [0, 19, 21, 23, 25];

export const FilterModal: React.FC<FilterModalProps> = ({
  visible,
  filters,
  t,
  onClose,
  onApply,
  onReset,
}) => {
  const [draft, setDraft] = useState<ShiftFilters>(filters);
  const [sliderDragging, setSliderDragging] = useState(false);

  useEffect(() => {
    if (visible) {
      setDraft(filters);
      setSliderDragging(false);
    }
  }, [visible, filters]);

  const sortOptions: Array<{ key: SortOption; label: string }> = [
    { key: 'recommended', label: t.filters.sortRecommended },
    { key: 'rate_desc', label: t.filters.sortRateDesc },
    { key: 'earliest', label: t.filters.sortEarliest },
    { key: 'closest', label: t.filters.sortClosest },
  ];

  const timeOptions: Array<{ key: TimeOfDay | 'all'; label: string }> = [
    { key: 'all', label: t.filters.allTimes },
    { key: 'morning', label: t.filters.morning },
    { key: 'afternoon', label: t.filters.afternoon },
    { key: 'evening', label: t.filters.evening },
    { key: 'night', label: t.filters.night },
  ];

  const modeOptions: Array<{ key: WorkMode | 'all'; label: string }> = [
    { key: 'all', label: t.filters.allModes },
    { key: 'flex', label: t.filters.flexOnly },
    { key: 'direct', label: t.filters.directOnly },
  ];

  const handleApply = () => {
    onApply(draft);
    onClose();
  };

  const handleReset = () => {
    onReset();
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>{t.filters.title}</Text>
            <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={theme.colors.ink} />
            </Pressable>
          </View>

          <ScrollView
            scrollEnabled={!sliderDragging}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
          >
            <Text style={styles.sectionLabel}>{t.filters.sortBy}</Text>
            <View style={styles.chipWrap}>
              {sortOptions.map((opt) => {
                const active = draft.sort === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setDraft({ ...draft, sort: opt.key })}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>{t.discover.radiusSection}</Text>
            <DistanceSlider
              value={draft.maxDistanceKm}
              onChange={(val) => setDraft((prev) => ({ ...prev, maxDistanceKm: val }))}
              allNlLabel={t.discover.radiusAllNL}
              nearestHint={interpolate(t.discover.nearestTopLabel, { count: 5 })}
              onSlidingStart={() => setSliderDragging(true)}
              onSlidingEnd={() => setSliderDragging(false)}
            />

            <Text style={styles.sectionLabel}>{t.filters.minRate}</Text>
            <View style={styles.chipWrap}>
              {MIN_RATES.map((rate) => {
                const active = draft.minRate === rate;
                return (
                  <Pressable
                    key={rate}
                    onPress={() => setDraft({ ...draft, minRate: rate })}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {rate === 0 ? t.common.all : `€${rate}+${t.common.perHour}`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>{t.filters.timeOfDay}</Text>
            <View style={styles.chipWrap}>
              {timeOptions.map((opt) => {
                const active = draft.timeOfDay === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setDraft({ ...draft, timeOfDay: opt.key })}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>{t.filters.workMode}</Text>
            <View style={styles.chipWrap}>
              {modeOptions.map((opt) => {
                const active = draft.workMode === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setDraft({ ...draft, workMode: opt.key })}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>{t.filters.noDutchOnly}</Text>
              <Switch
                value={draft.noDutchOnly}
                onValueChange={(val) => setDraft({ ...draft, noDutchOnly: val })}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                thumbColor={theme.colors.white}
              />
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>{t.filters.directPayOnly}</Text>
              <Switch
                value={draft.directPayOnly}
                onValueChange={(val) => setDraft({ ...draft, directPayOnly: val })}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                thumbColor={theme.colors.white}
              />
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>{t.filters.instantOnly}</Text>
              <Switch
                value={draft.instantConfirmOnly}
                onValueChange={(val) => setDraft({ ...draft, instantConfirmOnly: val })}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                thumbColor={theme.colors.white}
              />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <PrimaryButton
              label={t.common.reset}
              variant="outline"
              onPress={handleReset}
              style={styles.resetBtn}
            />
            <PrimaryButton
              label={t.filters.applyFilters}
              onPress={handleApply}
              style={styles.applyBtn}
            />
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
    maxHeight: '86%',
    paddingBottom: 24,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.border,
    alignSelf: 'center',
    marginTop: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.mutedSurface,
  },
  title: {
    fontSize: 19,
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
  scrollBody: {
    paddingHorizontal: 20,
    paddingBottom: 16,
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
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: theme.colors.mutedSurface,
  },
  switchLabel: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.mutedSurface,
  },
  resetBtn: {
    flex: 1,
  },
  applyBtn: {
    flex: 2,
  },
});
