import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { theme } from '../theme/tokens';

interface CompanyLogoProps {
  name: string;
  initials: string;
  color: string;
  size?: number;
  borderRadius?: number;
  borderColor?: string;
  borderWidth?: number;
  style?: StyleProp<ViewStyle>;
}

/** Our own placeholder badge: company initials on a soft brand tint. */
export const CompanyLogo: React.FC<CompanyLogoProps> = ({
  name,
  initials,
  size = 46,
  borderRadius = 13,
  borderColor = theme.colors.border,
  borderWidth = 1,
  style,
}) => {
  const text = (initials || name.trim().slice(0, 2)).slice(0, 2).toUpperCase();
  return (
    <View
      style={[
        styles.box,
        { width: size, height: size, borderRadius, borderColor, borderWidth },
        style,
      ]}
    >
      <Text style={[styles.text, { fontSize: Math.max(11, size * 0.34) }]}>{text}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    backgroundColor: '#F1EAFE',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  text: {
    color: '#5B21B6',
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    letterSpacing: 0,
  },
});
