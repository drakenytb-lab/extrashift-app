import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { TranslationSchema } from '../i18n';
import { theme } from '../theme/tokens';
import type { UserRole } from '../types';
import { hapticSelection } from '../utils/haptics';

interface RoleSwitcherPillProps {
  activeRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  t: TranslationSchema;
}

export const RoleSwitcherPill: React.FC<RoleSwitcherPillProps> = ({
  activeRole,
  onChangeRole,
  t,
}) => {
  const selectRole = (role: UserRole) => {
    if (role === activeRole) return;
    hapticSelection();
    onChangeRole(role);
  };

  return (
    <View style={styles.track}>
      <Pressable
        onPress={() => selectRole('worker')}
        style={[styles.tab, activeRole === 'worker' && styles.tabActiveWorker]}
      >
        <Ionicons
          name="person-outline"
          size={13}
          color={activeRole === 'worker' ? theme.colors.white : theme.colors.inkSecondary}
        />
        <Text
          style={[
            styles.label,
            activeRole === 'worker' && styles.labelActive,
          ]}
          numberOfLines={1}
        >
          {t.roles.worker}
        </Text>
      </Pressable>

      <Pressable
        onPress={() => selectRole('company')}
        style={[styles.tab, activeRole === 'company' && styles.tabActiveCompany]}
      >
        <Ionicons
          name="business-outline"
          size={13}
          color={activeRole === 'company' ? theme.colors.white : theme.colors.inkSecondary}
        />
        <Text
          style={[
            styles.label,
            activeRole === 'company' && styles.labelActive,
          ]}
          numberOfLines={1}
        >
          {t.roles.company}
        </Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: theme.colors.mutedSurface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 16,
    borderCurve: 'continuous',
    padding: 3,
    gap: 2,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    borderCurve: 'continuous',
  },
  tabActiveWorker: {
    backgroundColor: theme.colors.primary,
  },
  tabActiveCompany: {
    backgroundColor: theme.colors.indigo,
  },
  label: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.inkSecondary,
  },
  labelActive: {
    color: theme.colors.white,
  },
});
