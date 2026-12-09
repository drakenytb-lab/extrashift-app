import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { hapticSelection } from '../utils/haptics';

interface StarRatingPickerProps {
  value: number;
  onChange: (stars: number) => void;
  size?: number;
}

const STARS = [1, 2, 3, 4, 5] as const;

export const StarRatingPicker: React.FC<StarRatingPickerProps> = ({
  value,
  onChange,
  size = 34,
}) => {
  return (
    <View style={styles.row}>
      {STARS.map((star) => {
        const active = star <= value;
        return (
          <Pressable
            key={star}
            onPress={() => {
              hapticSelection();
              onChange(star);
            }}
            hitSlop={8}
            accessibilityRole="button"
            style={({ pressed }) => [styles.starBtn, pressed && styles.pressed]}
          >
            <Ionicons
              name={active ? 'star' : 'star-outline'}
              size={size}
              color={active ? '#F59E0B' : '#CBD5E1'}
            />
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  starBtn: {
    padding: 4,
  },
  pressed: {
    transform: [{ scale: 0.92 }],
  },
});
