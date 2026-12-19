import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getLanguageOption } from '../i18n';
import { theme } from '../theme/tokens';
import type { LanguageCode } from '../types';

interface LanguageButtonProps {
  language: LanguageCode;
  label?: string;
  onPress: () => void;
}

export const LanguageButton: React.FC<LanguageButtonProps> = ({
  language,
  onPress,
}) => {
  const current = getLanguageOption(language);

  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel="Language"
      testID="lang-button"
    >
      <Text style={styles.flag}>{current.flag}</Text>
      <Text style={styles.code} numberOfLines={1}>
        {current.shortCode}
      </Text>
      <Ionicons name="chevron-down" size={14} color={theme.colors.inkSecondary} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 16,
    borderCurve: 'continuous',
    paddingHorizontal: 12,
    height: 38,
    flexShrink: 0,
  },
  pressed: {
    opacity: 0.85,
    backgroundColor: theme.colors.secondarySurface,
  },
  flag: {
    fontSize: 15,
  },
  code: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    letterSpacing: 0.3,
  },
});
