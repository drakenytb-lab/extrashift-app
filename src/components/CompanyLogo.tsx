import React from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { getCompanyLogo } from '../data/companyLogos';
import { theme } from '../theme/tokens';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const DEFAULT_BRAND_MARK = require('../../assets/brand-logo-plus.png');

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

export const CompanyLogo: React.FC<CompanyLogoProps> = ({
  name,
  size = 46,
  borderRadius = 13,
  borderColor = theme.colors.border,
  borderWidth = 1,
  style,
}) => {
  const logoSource = getCompanyLogo(name) ?? DEFAULT_BRAND_MARK;
  const innerSize = Math.max(18, size - 4);

  return (
    <View
      style={[
        styles.logoContainer,
        {
          width: size,
          height: size,
          borderRadius,
          borderColor,
          borderWidth,
        },
        style,
      ]}
    >
      <Image
        source={logoSource}
        style={{
          width: innerSize,
          height: innerSize,
          borderRadius: Math.max(4, borderRadius - 3),
        }}
        resizeMode="contain"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  logoContainer: {
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
