import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../theme/tokens';
import { FrostedGlass } from './home/FrostedGlass';
import { poppinsTextStyle } from './home/poppinsAlign';
import { hapticSelection } from '../utils/haptics';

function TabIcon({ name, color }: { name: string; color: string }) {
  if (name === 'Shifts') {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Rect x={3} y={8} width={18} height={12} rx={2.5} stroke={color} strokeWidth={1.8} />
        <Path d="M9 8V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v2M3 13.5h18M10.5 13.5v1.5h3v-1.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      </Svg>
    );
  }
  if (name === 'Money') {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path d="M5 7.5A2.5 2.5 0 0 1 7.5 5H18v3" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        <Rect x={3.5} y={7.5} width={17} height={12} rx={2.8} stroke={color} strokeWidth={1.8} />
        <Path d="M20.5 12.5h-3.5a1.8 1.8 0 0 0 0 3.6h3.5" stroke={color} strokeWidth={1.8} />
      </Svg>
    );
  }
  if (name === 'Profile') {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Circle cx={12} cy={8} r={4} stroke={color} strokeWidth={1.8} />
        <Path d="M4.5 20.5c.8-4 3.9-6 7.5-6s6.7 2 7.5 6" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      </Svg>
    );
  }
  return null;
}

/** Clean floating tab bar: near-white pill, soft shadow, thin icons. */
export const FloatingTabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.outer,
        { paddingBottom: Math.max(insets.bottom, 12) },
      ]}
    >
      <View style={styles.shadow}>
        <FrostedGlass style={styles.glass}>
          <View style={styles.row}>
            {state.routes.map((route, index) => {
              const { options } = descriptors[route.key];
              const focused = state.index === index;
              const color = focused ? '#7C3AED' : '#6B6880';
              const iconName = route.name === 'Shifts' || route.name === 'Money' || route.name === 'Profile' ? route.name : '';
              const label =
                typeof options.tabBarLabel === 'string'
                  ? options.tabBarLabel
                  : (options.title ?? route.name);
              const badge = options.tabBarBadge;
              const onPress = () => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) {
                  hapticSelection();
                  navigation.navigate(route.name, route.params);
                }
              };
              return (
                <Pressable
                  key={route.key}
                  accessibilityRole="button"
                  accessibilityState={focused ? { selected: true } : {}}
                  onPress={onPress}
                  style={[styles.item, focused && styles.itemActive]}
                >
                  <View>
                    {iconName ? <TabIcon name={iconName} color={color} /> : options.tabBarIcon?.({ focused, color, size: 22 })}
                    {badge !== undefined && badge !== null && (
                      <View style={styles.badge}>
                        <Text style={styles.badgeText}>{String(badge)}</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.label, poppinsTextStyle(11), { color }, focused && styles.labelOn]} numberOfLines={1}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </FrostedGlass>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
  },
  shadow: {
    borderRadius: 30,
    shadowColor: '#15131F',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 30,
    elevation: 8,
  },
  glass: {
    height: 64,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    backgroundColor: 'transparent',
  },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 7 },
  item: {
    flex: 1,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 25,
    gap: 2,
  },
  itemActive: {
    backgroundColor: 'rgba(255,255,255,0.78)',
  },
  label: { fontSize: 11, fontFamily: 'Poppins_500Medium', color: '#6B6880' },
  labelOn: { fontFamily: 'Poppins_600SemiBold', color: '#7C3AED' },
  badge: {
    position: 'absolute',
    top: -5,
    right: -9,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 10, fontFamily: 'PlusJakartaSans_800ExtraBold' },
});
