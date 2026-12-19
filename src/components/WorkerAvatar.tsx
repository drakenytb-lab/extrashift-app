import React from 'react';
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/tokens';

interface WorkerAvatarProps {
  avatarUri?: string;
  initials?: string;
  size?: number;
  borderRadius?: number;
  borderColor?: string;
  borderWidth?: number;
  backgroundColor?: string;
  style?: StyleProp<ViewStyle>;
}

export const WorkerAvatar: React.FC<WorkerAvatarProps> = ({
  avatarUri,
  initials,
  size = 46,
  borderRadius = 14,
  borderColor = theme.colors.border,
  borderWidth = 1,
  backgroundColor = '#F4F0FE',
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

  const letters = (initials || '').trim().slice(0, 2).toUpperCase();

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
      {letters ? (
        <Text style={[styles.initials, { fontSize: Math.max(14, Math.round(size * 0.34)) }]}>{letters}</Text>
      ) : (
        <Ionicons name="person" size={Math.round(size * 0.46)} color="#7C3AED" />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  defaultContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initials: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: '#5B21B6',
  },
});
