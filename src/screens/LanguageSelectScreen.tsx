import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LANGUAGES } from '../i18n';
import { useApp } from '../state/AppContext';
import { ExtraShiftLogo } from '../components/ExtraShiftLogo';
import { PrimaryButton } from '../components/PrimaryButton';
import { theme } from '../theme/tokens';
import { hapticSelection } from '../utils/haptics';

export const LanguageSelectScreen: React.FC = () => {
  const { state, t, setLanguage } = useApp();

  return (
    <LinearGradient colors={theme.gradients.whiteSplash} style={styles.root}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.logoWrap}>
            <ExtraShiftLogo variant="light" size="lg" />
          </View>

          <View style={styles.headerBlock}>
            <View style={styles.eyebrowPill}>
              <Ionicons name="globe-outline" size={13} color={theme.colors.primary} />
              <Text style={styles.eyebrow}>{t.languageSelect.eyebrow}</Text>
            </View>
            <Text style={styles.title}>{t.languageSelect.title}</Text>
            <Text style={styles.subtitle}>{t.languageSelect.subtitle}</Text>
          </View>

          <View style={styles.cardsContainer}>
            {LANGUAGES.map((lang) => {
              const selected = state.language === lang.code;
              return (
                <Pressable
                  key={lang.code}
                  onPress={() => {
                    hapticSelection();
                    setLanguage(lang.code, false);
                  }}
                  style={({ pressed }) => [
                    styles.langCard,
                    selected && styles.langCardActive,
                    pressed && styles.langCardPressed,
                  ]}
                >
                  <Text style={styles.flag}>{lang.flag}</Text>
                  <View style={styles.langInfo}>
                    <Text style={[styles.nativeName, selected && styles.nativeNameActive]}>
                      {lang.nativeName}
                    </Text>
                  </View>
                  <View style={[styles.codeBadge, selected && styles.codeBadgeActive]}>
                    <Text style={[styles.codeText, selected && styles.codeTextActive]}>
                      {lang.shortCode}
                    </Text>
                  </View>
                  <View style={[styles.checkCircle, selected && styles.checkCircleActive]}>
                    {selected && (
                      <Ionicons name="checkmark" size={15} color={theme.colors.white} />
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.helperText}>{t.languageSelect.helper}</Text>
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton
            label={t.languageSelect.continueInLanguage}
            icon="arrow-forward"
            onPress={() => setLanguage(state.language, true)}
          />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 16,
  },
  logoWrap: {
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  headerBlock: {
    marginBottom: 22,
  },
  eyebrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: theme.colors.secondarySurface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 10,
  },
  eyebrow: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    letterSpacing: 0.7,
    color: theme.colors.primary,
  },
  title: {
    fontSize: 32,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    letterSpacing: -0.9,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.inkSecondary,
  },
  cardsContainer: {
    gap: 10,
  },
  langCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 14,
    ...theme.shadow.card,
  },
  langCardActive: {
    backgroundColor: theme.colors.secondarySurface,
    borderColor: theme.colors.primary,
  },
  langCardPressed: {
    opacity: 0.9,
  },
  flag: {
    fontSize: 24,
  },
  langInfo: {
    flex: 1,
  },
  nativeName: {
    fontSize: 17,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  nativeNameActive: {
    color: theme.colors.primaryDark,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  codeBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: theme.colors.mutedSurface,
  },
  codeBadgeActive: {
    backgroundColor: theme.colors.primary,
  },
  codeText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.inkSecondary,
  },
  codeTextActive: {
    color: theme.colors.white,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: theme.colors.inputBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  helperText: {
    marginTop: 18,
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.inkMuted,
    textAlign: 'center',
  },
  footer: {
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 18,
  },
});
