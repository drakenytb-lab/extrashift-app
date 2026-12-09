import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ALL_SECTORS } from '../data/seedShifts';
import type { TranslationSchema } from '../i18n/nl';
import { theme } from '../theme/tokens';
import type { SectorId } from '../types';

export const SECTOR_ICONS: Record<SectorId | 'all', keyof typeof Ionicons.glyphMap> = {
  all: 'apps-outline',
  logistics: 'cube-outline',
  production: 'cog-outline',
  food: 'restaurant-outline',
  cleaning: 'sparkles-outline',
  hospitality: 'cafe-outline',
  engineering: 'construct-outline',
  transport: 'car-outline',
};

interface SectorChipsProps {
  selectedSector: SectorId | 'all';
  onSelectSector: (sector: SectorId | 'all') => void;
  sectorLabels: TranslationSchema['sectors'];
}

export const SectorChips: React.FC<SectorChipsProps> = ({
  selectedSector,
  onSelectSector,
  sectorLabels,
}) => {
  const items: Array<SectorId | 'all'> = ['all', ...ALL_SECTORS];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {items.map((sector) => {
        const active = selectedSector === sector;
        return (
          <Pressable
            key={sector}
            onPress={() => onSelectSector(sector)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Ionicons
              name={SECTOR_ICONS[sector]}
              size={14}
              color={active ? theme.colors.white : theme.colors.primary}
            />
            <Text style={[styles.label, active && styles.labelActive]}>
              {sectorLabels[sector]}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: 8,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  labelActive: {
    color: theme.colors.white,
  },
});
