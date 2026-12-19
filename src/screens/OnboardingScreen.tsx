import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ALL_SECTORS } from '../data/seedShifts';
import { interpolate } from '../i18n';
import { useApp } from '../state/AppContext';
import { ExtraShiftLogo } from '../components/ExtraShiftLogo';
import { PrimaryButton } from '../components/PrimaryButton';
import { SECTOR_ICONS } from '../components/SectorChips';
import { AppBackground } from '../components/home/ScreenChrome';
import { theme } from '../theme/tokens';
import type { SectorId, UserRole, WorkMode } from '../types';
import { hapticSelection } from '../utils/haptics';

const HIGHLIGHT_ICONS: Array<keyof typeof Ionicons.glyphMap> = [
  'cash-outline',
  'calendar-outline',
  'wallet-outline',
  'globe-outline',
];

export const OnboardingScreen: React.FC = () => {
  const { state, t, completeOnboarding } = useApp();
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedRole, setSelectedRole] = useState<UserRole>(state.activeRole);
  const [fullName, setFullName] = useState(state.profile.fullName);
  const [city, setCity] = useState(state.profile.city);
  const [workMode, setWorkMode] = useState<WorkMode>(state.profile.workMode);
  const [preferredSectors, setPreferredSectors] = useState<SectorId[]>(
    state.profile.preferredSectors
  );

  const toggleSector = (sector: SectorId) => {
    setPreferredSectors((prev) =>
      prev.includes(sector) ? prev.filter((s) => s !== sector) : [...prev, sector]
    );
  };

  const handleStep1Next = () => {
    if (selectedRole === 'company') {
      completeOnboarding({}, 'company');
      return;
    }
    setStep(2);
  };

  const handleFinish = () => {
    completeOnboarding(
      {
        fullName: fullName.trim() || state.profile.fullName,
        city: city.trim() || state.profile.city,
        workMode,
        preferredSectors: preferredSectors.length > 0 ? preferredSectors : ['logistics'],
      },
      'worker'
    );
  };

  return (
    <View style={styles.root}>
      <AppBackground />
      <SafeAreaView edges={['top']} style={styles.topHeader}>
        <View style={styles.topRow}>
          <ExtraShiftLogo variant="light" size="sm" />
          <View style={styles.stepPill}>
            <Text style={styles.stepText}>
              {interpolate(t.onboarding.stepOf, { step })}
            </Text>
          </View>
        </View>
        <Text style={styles.heroTitle}>
          {step === 1 ? t.onboarding.welcomeTitle : t.onboarding.profileTitle}
        </Text>
        <Text style={styles.heroSubtitle}>
          {step === 1 ? t.onboarding.welcomeSubtitle : t.onboarding.profileSubtitle}
        </Text>
      </SafeAreaView>

      <KeyboardAvoidingView
        style={styles.bodyFlex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {step === 1 ? (
            <View style={styles.step1Wrap}>
              <View style={styles.roleSection}>
                <Text style={styles.roleHeader}>{t.roles.chooseRoleTitle}</Text>
                <Text style={styles.roleSub}>{t.roles.chooseRoleSubtitle}</Text>
                <View style={styles.roleRow}>
                  <Pressable
                    onPress={() => {
                      hapticSelection();
                      setSelectedRole('worker');
                    }}
                    style={[
                      styles.roleCard,
                      selectedRole === 'worker' && styles.roleCardActive,
                    ]}
                  >
                    <View
                      style={[
                        styles.roleIconCircle,
                        selectedRole === 'worker' && styles.roleIconCircleActive,
                      ]}
                    >
                      <Ionicons
                        name="person"
                        size={19}
                        color={
                          selectedRole === 'worker'
                            ? theme.colors.white
                            : theme.colors.primary
                        }
                      />
                    </View>
                    <Text style={styles.roleCardTitle}>{t.roles.workerCardTitle}</Text>
                    <Text style={styles.roleCardDesc}>{t.roles.workerCardDesc}</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      hapticSelection();
                      setSelectedRole('company');
                    }}
                    style={[
                      styles.roleCard,
                      selectedRole === 'company' && styles.roleCardActiveNavy,
                    ]}
                  >
                    <View
                      style={[
                        styles.roleIconCircle,
                        selectedRole === 'company' && styles.roleIconCircleNavy,
                      ]}
                    >
                      <Ionicons
                        name="business"
                        size={19}
                        color={
                          selectedRole === 'company'
                            ? theme.colors.white
                            : theme.colors.ink
                        }
                      />
                    </View>
                    <Text style={styles.roleCardTitle}>{t.roles.companyCardTitle}</Text>
                    <Text style={styles.roleCardDesc}>{t.roles.companyCardDesc}</Text>
                  </Pressable>
                </View>
              </View>

              <View style={styles.highlightsList}>
                {t.onboarding.highlights.map((item, idx) => (
                  <View key={idx} style={styles.highlightCard}>
                    <View style={styles.highlightIconBox}>
                      <Ionicons
                        name={HIGHLIGHT_ICONS[idx] ?? 'checkmark-circle-outline'}
                        size={20}
                        color={theme.colors.primary}
                      />
                    </View>
                    <View style={styles.highlightCopy}>
                      <Text style={styles.highlightTitle}>{item.title}</Text>
                      <Text style={styles.highlightDesc}>{item.desc}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <View style={styles.formBlock}>
              <Text style={styles.fieldLabel}>{t.onboarding.fullNameLabel}</Text>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder={t.onboarding.fullNamePlaceholder}
                placeholderTextColor={theme.colors.inkMuted}
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>{t.onboarding.cityLabel}</Text>
              <TextInput
                value={city}
                onChangeText={setCity}
                placeholder={t.onboarding.cityPlaceholder}
                placeholderTextColor={theme.colors.inkMuted}
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>{t.onboarding.workModeLabel}</Text>
              <View style={styles.modeRow}>
                <Pressable
                  onPress={() => setWorkMode('flex')}
                  style={[styles.modeCard, workMode === 'flex' && styles.modeCardActive]}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={20}
                    color={workMode === 'flex' ? theme.colors.primary : theme.colors.inkMuted}
                  />
                  <Text
                    style={[
                      styles.modeTitle,
                      workMode === 'flex' && styles.modeTitleActive,
                    ]}
                  >
                    {t.onboarding.flexModeTitle}
                  </Text>
                  <Text style={styles.modeDesc}>{t.onboarding.flexModeDesc}</Text>
                </Pressable>

                <Pressable
                  onPress={() => setWorkMode('direct')}
                  style={[styles.modeCard, workMode === 'direct' && styles.modeCardActive]}
                >
                  <Ionicons
                    name="briefcase-outline"
                    size={20}
                    color={workMode === 'direct' ? theme.colors.primary : theme.colors.inkMuted}
                  />
                  <Text
                    style={[
                      styles.modeTitle,
                      workMode === 'direct' && styles.modeTitleActive,
                    ]}
                  >
                    {t.onboarding.directModeTitle}
                  </Text>
                  <Text style={styles.modeDesc}>{t.onboarding.directModeDesc}</Text>
                </Pressable>
              </View>

              <Text style={styles.fieldLabel}>{t.onboarding.sectorsLabel}</Text>
              <View style={styles.sectorsWrap}>
                {ALL_SECTORS.map((sector) => {
                  const active = preferredSectors.includes(sector);
                  return (
                    <Pressable
                      key={sector}
                      onPress={() => toggleSector(sector)}
                      style={[styles.sectorPill, active && styles.sectorPillActive]}
                    >
                      <Ionicons
                        name={SECTOR_ICONS[sector]}
                        size={14}
                        color={active ? theme.colors.white : theme.colors.primary}
                      />
                      <Text
                        style={[
                          styles.sectorPillText,
                          active && styles.sectorPillTextActive,
                        ]}
                      >
                        {t.sectors[sector]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </ScrollView>

        <SafeAreaView edges={['bottom']} style={styles.footerSafe}>
          <View style={styles.footerRow}>
            {step === 2 && (
              <PrimaryButton
                label={t.common.back}
                variant="outline"
                onPress={() => setStep(1)}
                style={styles.backBtn}
              />
            )}
            <PrimaryButton
              label={
                step === 1
                  ? selectedRole === 'company'
                    ? t.companyDashboard.title
                    : t.onboarding.nextStep
                  : t.onboarding.startExploring
              }
              icon="arrow-forward"
              onPress={step === 1 ? handleStep1Next : handleFinish}
              style={styles.nextBtn}
            />
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  topHeader: {
    backgroundColor: 'transparent',
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 18,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  stepPill: {
    backgroundColor: theme.colors.secondarySurface,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  stepText: {
    color: theme.colors.primary,
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  heroTitle: {
    fontSize: 26,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    letterSpacing: -0.7,
    marginBottom: 4,
  },
  heroSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.inkSecondary,
  },
  bodyFlex: {
    flex: 1,
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 24,
  },
  step1Wrap: {
    gap: 16,
  },
  roleSection: {
    gap: 6,
  },
  roleHeader: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  roleSub: {
    fontSize: 12,
    color: theme.colors.inkSecondary,
    marginBottom: 6,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 10,
  },
  roleCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: 20,
    padding: 14,
    gap: 6,
    ...theme.shadow.card,
  },
  roleCardActive: {
    backgroundColor: theme.colors.secondarySurface,
    borderColor: theme.colors.primary,
  },
  roleCardActiveNavy: {
    backgroundColor: theme.colors.mutedSurface,
    borderColor: theme.colors.indigo,
  },
  roleIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: theme.colors.secondarySurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleIconCircleActive: {
    backgroundColor: theme.colors.primary,
  },
  roleIconCircleNavy: {
    backgroundColor: theme.colors.indigo,
  },
  roleCardTitle: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  roleCardDesc: {
    fontSize: 12,
    lineHeight: 16,
    color: theme.colors.inkSecondary,
  },
  highlightsList: {
    gap: 10,
  },
  highlightCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
  },
  highlightIconBox: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: theme.colors.secondarySurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightCopy: {
    flex: 1,
  },
  highlightTitle: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    marginBottom: 2,
  },
  highlightDesc: {
    fontSize: 12,
    lineHeight: 17,
    color: theme.colors.inkSecondary,
  },
  formBlock: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.inkNav,
    marginTop: 10,
    marginBottom: 4,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    borderRadius: theme.radius.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.ink,
    letterSpacing: 0,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modeCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: 16,
    padding: 13,
    gap: 5,
  },
  modeCardActive: {
    backgroundColor: theme.colors.secondarySurface,
    borderColor: theme.colors.primary,
  },
  modeTitle: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  modeTitleActive: {
    color: theme.colors.primaryDark,
  },
  modeDesc: {
    fontSize: 12,
    lineHeight: 16,
    color: theme.colors.inkSecondary,
  },
  sectorsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  sectorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderCurve: 'continuous',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  sectorPillActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  sectorPillText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  sectorPillTextActive: {
    color: theme.colors.white,
  },
  footerSafe: {
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  backBtn: {
    flex: 1,
  },
  nextBtn: {
    flex: 2,
  },
});
