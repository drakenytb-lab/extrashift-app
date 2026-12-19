import React, { useEffect, useMemo } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const MARK = require('../../assets/brand-logo-plus.png');

/** Soft branded wait state for startup and screen loads. */
export function AppLoading({ label }: { label?: string }) {
  const pulse = useMemo(() => new Animated.Value(0), []);
  const shimmer = useMemo(() => new Animated.Value(0), []);

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    const shimmerLoop = Animated.loop(
      Animated.timing(shimmer, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true })
    );
    pulseLoop.start();
    shimmerLoop.start();
    return () => {
      pulseLoop.stop();
      shimmerLoop.stop();
    };
  }, [pulse, shimmer]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.06] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] });
  const barX = shimmer.interpolate({ inputRange: [0, 1], outputRange: [-80, 80] });

  return (
    <LinearGradient colors={['#FFFFFF', '#F7F3FF']} style={styles.root}>
      <Animated.View style={{ transform: [{ scale }], opacity }}>
        <Image source={MARK} style={styles.mark} resizeMode="contain" />
      </Animated.View>
      <View style={styles.track}>
        <Animated.View style={[styles.bar, { transform: [{ translateX: barX }] }]} />
      </View>
      {label ? <Animated.Text style={styles.label}>{label}</Animated.Text> : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 22 },
  mark: { width: 92, height: 92 },
  track: {
    width: 128,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#EDE7FA',
    overflow: 'hidden',
  },
  bar: {
    width: 56,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#7C3AED',
  },
  label: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
    color: '#6B6880',
  },
});
