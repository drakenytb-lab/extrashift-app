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

export const SECTOR_EMOJI: Record<SectorId | 'all', string> = {
  all: '✨',
  logistics: '📦',
  production: '🏭',
  food: '🥐',
  cleaning: '🧼',
  hospitality: '☕',
  engineering: '🔧',
  transport: '🚴',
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
            <Text style={styles.emoji}>{SECTOR_EMOJI[sector]}</Text>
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
  emoji: { fontSize: 14 },
  container: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: 8,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 16,
    borderCurve: 'continuous',
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  chipActive: {
    backgroundColor: theme.colors.ink,
  },
  label: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  labelActive: {
    color: theme.colors.white,
  },
});
