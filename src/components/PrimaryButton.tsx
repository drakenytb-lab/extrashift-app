import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/tokens';
import { hapticImpact } from '../utils/haptics';

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'success';
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  loading = false,
  style,
  compact = false,
}) => {
  const handlePress = () => {
    if (disabled || loading) return;
    hapticImpact();
    onPress();
  };

  const minHeight = compact ? 44 : 52;

  if (variant === 'primary') {
    return (
      <Pressable
        onPress={handlePress}
        disabled={disabled || loading}
        accessibilityRole="button"
        accessibilityLabel={label}
        testID={`btn-${label.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()}`}
        style={({ pressed }) => [
          styles.baseWrapper,
          { minHeight, opacity: disabled ? 0.45 : pressed ? 0.9 : 1 },
          style,
        ]}
      >
        <LinearGradient
          colors={theme.gradients.primaryButton}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.gradientFill, { minHeight }]}
        >
          {loading ? (
            <ActivityIndicator color={theme.colors.white} />
          ) : (
            <View style={styles.contentRow}>
              {icon && <Ionicons name={icon} size={18} color={theme.colors.white} />}
              <Text style={styles.primaryLabel}>{label}</Text>
            </View>
          )}
        </LinearGradient>
      </Pressable>
    );
  }

  const variantStyle =
    variant === 'secondary'
      ? styles.secondaryBtn
      : variant === 'danger'
        ? styles.dangerBtn
        : variant === 'success'
          ? styles.successBtn
          : styles.outlineBtn;

  const textColor =
    variant === 'secondary'
      ? theme.colors.primaryDark
      : variant === 'danger'
        ? theme.colors.danger
        : variant === 'success'
          ? theme.colors.white
          : theme.colors.ink;

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={`btn-${label.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()}`}
      style={({ pressed }) => [
        styles.solidBtn,
        variantStyle,
        { minHeight, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <View style={styles.contentRow}>
          {icon && <Ionicons name={icon} size={18} color={textColor} />}
          <Text style={[styles.otherLabel, { color: textColor }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  baseWrapper: {
    borderRadius: theme.radius.button,
    overflow: 'hidden',
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 14,
    elevation: 4,
  },
  gradientFill: {
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  solidBtn: {
    borderRadius: theme.radius.button,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  secondaryBtn: {
    backgroundColor: theme.colors.secondarySurface,
    borderColor: theme.colors.primaryBorder,
  },
  outlineBtn: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
  },
  dangerBtn: {
    backgroundColor: theme.colors.dangerBg,
    borderColor: theme.colors.dangerBorder,
  },
  successBtn: {
    backgroundColor: theme.colors.success,
    borderColor: theme.colors.success,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryLabel: {
    color: theme.colors.white,
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    letterSpacing: -0.1,
  },
  otherLabel: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_700Bold',
    letterSpacing: -0.1,
  },
});
