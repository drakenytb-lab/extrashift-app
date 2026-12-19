import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
interface LiveMarkProps {
  /** Short word after the dot, usually LIVE. */
  label?: string;
  compact?: boolean;
}

/** Recording-style live mark: pulsing red dot, LIVE, and a work emoji. */
export const LiveMark: React.FC<LiveMarkProps> = ({ label = 'LIVE', compact = false }) => {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.2,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <View
      style={[styles.pill, compact && styles.pillCompact]}
      accessibilityRole="text"
      accessibilityLabel={`${label} shifts`}
    >
      <Animated.View style={[styles.dot, { opacity }]} />
      <Text style={[styles.live, compact && styles.liveCompact]}>{label}</Text>
      <Text style={styles.emoji}>{compact ? '🦺' : '👷'}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#111114',
    borderRadius: 16,
    borderCurve: 'continuous',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pillCompact: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E11D48',
  },
  live: {
    color: '#FFFFFF',
    fontSize: 11,
    letterSpacing: 0.8,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  liveCompact: {
    fontSize: 10,
    letterSpacing: 0.6,
  },
  emoji: {
    fontSize: 13,
  },
});
