import React from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { theme } from '../theme/tokens';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const DEFAULT_BRAND_MARK = require('../../assets/brand-logo-plus.png');

interface WorkerAvatarProps {
  avatarUri?: string;
  size?: number;
  borderRadius?: number;
  borderColor?: string;
  borderWidth?: number;
  backgroundColor?: string;
  style?: StyleProp<ViewStyle>;
}

export const WorkerAvatar: React.FC<WorkerAvatarProps> = ({
  avatarUri,
  size = 46,
  borderRadius = 14,
  borderColor = theme.colors.border,
  borderWidth = 1,
  backgroundColor = 'rgba(123, 47, 247, 0.08)',
  style,
}) => {
  if (avatarUri) {
    return (
      <Image
        source={{ uri: avatarUri }}
        style={[
          {
            width: size,
            height: size,
            borderRadius,
            borderColor,
            borderWidth,
            backgroundColor: theme.colors.background,
          },
          style as never,
        ]}
        resizeMode="cover"
      />
    );
  }

  const innerSize = Math.max(24, Math.round(size * 0.86));

  return (
    <View
      style={[
        styles.defaultContainer,
        {
          width: size,
          height: size,
          borderRadius,
          borderColor,
          borderWidth,
          backgroundColor,
        },
        style,
      ]}
    >
      <Image
        source={DEFAULT_BRAND_MARK}
        style={{ width: innerSize, height: innerSize, borderRadius: Math.max(4, borderRadius - 4) }}
        resizeMode="contain"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  defaultContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
