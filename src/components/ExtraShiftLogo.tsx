import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme/tokens';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const BRAND_MARK = require('../../assets/brand-logo-plus.png');

interface ExtraShiftLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  onPress?: () => void;
}

export const ExtraShiftLogo: React.FC<ExtraShiftLogoProps> = ({
  variant = 'light',
  size = 'md',
  showWordmark = true,
  onPress,
}) => {
  const iconSize = size === 'sm' ? 32 : size === 'lg' ? 84 : 44;
  const fontSize = size === 'sm' ? 18 : size === 'lg' ? 30 : 22;
  const monoFontSize = size === 'sm' ? 18 : size === 'lg' ? 40 : 24;
  const onDark = variant === 'dark';

  const content = (
    <View style={styles.row}>
      {onDark ? (
        <View style={[styles.darkMarkBox, { width: iconSize, height: iconSize }]}>
          <Text style={[styles.darkMonogram, { fontSize: monoFontSize }]}>ES</Text>
        </View>
      ) : (
        <Image
          source={BRAND_MARK}
          style={{ width: iconSize, height: iconSize }}
          resizeMode="contain"
        />
      )}

      {showWordmark && (
        <View style={styles.wordmarkRow}>
          <Text
            style={[
              styles.wordExtra,
              { fontSize, color: onDark ? theme.colors.white : theme.colors.ink },
            ]}
          >
            Extra
          </Text>
          <Text
            style={[
              styles.wordShift,
              { fontSize, color: onDark ? theme.colors.cyanSoft : theme.colors.primary },
            ]}
          >
            Shift
          </Text>
        </View>
      )}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        hitSlop={8}
        accessibilityRole="button"
        style={({ pressed }) => [pressed && styles.pressed]}
      >
        {content}
      </Pressable>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pressed: {
    opacity: 0.78,
  },
  darkMarkBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkMonogram: {
    color: theme.colors.white,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontStyle: 'italic',
    letterSpacing: -1.4,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  wordExtra: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    letterSpacing: -0.6,
  },
  wordShift: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontStyle: 'italic',
    letterSpacing: -0.6,
  },
});
