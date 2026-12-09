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
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { brandConfig } from '../config/brand';
import {
  findDemoCompany,
  findDemoWorker,
  TEST_COMPANY_ACCOUNTS,
  TEST_WORKER_ACCOUNTS,
} from '../data/testAccounts';
import { interpolate } from '../i18n';
import { useApp } from '../state/AppContext';
import { CompanyLogo } from '../components/CompanyLogo';
import { ExtraShiftLogo } from '../components/ExtraShiftLogo';
import { LanguageButton } from '../components/LanguageButton';
import { LanguagePickerModal } from '../components/LanguagePickerModal';
import { theme } from '../theme/tokens';
import type { UserRole, WorkerProfile } from '../types';
import { hapticError, hapticSelection, hapticSuccess } from '../utils/haptics';
import { workerCanApply } from '../utils/profileReady';

type AuthView = 'landing' | 'email' | 'code';
type AuthMode = 'login' | 'signup';

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

const ProgressDots: React.FC<{ step: 0 | 1 | 2 }> = ({ step }) => (
  <View style={styles.dotsRow}>
    {[0, 1, 2].map((idx) => (
      <View
        key={idx}
        style={[
          styles.progressDot,
          idx === step
            ? styles.progressDotActive
            : idx < step
              ? styles.progressDotDone
              : undefined,
        ]}
      />
    ))}
  </View>
);

export const WelcomeAuthScreen: React.FC = () => {
  const {
    state,
    t,
    setLanguage,
    completeOnboarding,
    updateCompanyProfile,
    registerWorkerAccount,
  } = useApp();

  const [view, setView] = useState<AuthView>('landing');
  const [authRole, setAuthRole] = useState<UserRole>('worker');
  const [authMode, setAuthMode] = useState<AuthMode>('signup');
  const [langModalOpen, setLangModalOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const openAuth = (role: UserRole, mode: AuthMode) => {
    hapticSelection();
    setErrorMsg('');
    setCode('');
    setAuthRole(role);
    setAuthMode(mode);
    setView('email');
  };

  const goLanding = () => {
    setErrorMsg('');
    setView('landing');
  };

  const handleEmailContinue = () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!isEmail(cleanEmail)) {
      hapticError();
      setErrorMsg(t.welcomeAuth.errorEmail);
      return;
    }

    if (authRole === 'company' && !findDemoCompany(cleanEmail)) {
      hapticError();
      setErrorMsg(t.welcomeAuth.errorCompanyEmail);
      return;
    }

    if (authRole === 'worker' && authMode === 'login') {
      const known =
        findDemoWorker(cleanEmail) ||
        (state.registeredWorkers ?? []).some(
          (account) => account.email.toLowerCase() === cleanEmail
        );
      if (!known) {
        hapticError();
        setErrorMsg(t.welcomeAuth.errorInvalidWorker);
        return;
      }
    }

    hapticSelection();
    setErrorMsg('');
    setCode('');
    setView('code');
  };

  const finishWorker = (cleanEmail: string) => {
    const demo = findDemoWorker(cleanEmail);
    const registered = (state.registeredWorkers ?? []).find(
      (account) => account.email.toLowerCase() === cleanEmail
    );

    if (state.profile.email.trim().toLowerCase() === cleanEmail && workerCanApply(state.profile)) {
      completeOnboarding({ email: cleanEmail }, 'worker');
      return;
    }

    if (demo?.profileReady) {
      completeOnboarding(
        {
          fullName: demo.fullName,
          city: demo.city,
          phone: demo.phone,
          email: demo.email,
          iban: demo.iban,
          idVerified: true,
          certificates: demo.certificates,
          kvkNumber: '',
          btwNumber: '',
        },
        'worker'
      );
      return;
    }

    const emptyProfile: Partial<WorkerProfile> = {
      fullName: demo?.fullName || registered?.fullName || '',
      city: demo?.city || registered?.city || '',
      phone: demo?.phone || registered?.phone || '',
      email: cleanEmail,
      iban: '',
      kvkNumber: '',
      btwNumber: '',
      certificates: [],
      idVerified: false,
      rating: 0,
      reliabilityScore: 100,
      completedShiftsCount: 0,
      preferredSectors: [],
      workMode: 'flex',
    };

    if (!registered) {
      registerWorkerAccount({
        email: cleanEmail,
        fullName: emptyProfile.fullName || '',
        city: emptyProfile.city || '',
        phone: emptyProfile.phone,
      });
    }

    completeOnboarding(emptyProfile, 'worker', { freshWorker: true });
  };

  const finishCompany = (cleanEmail: string) => {
    const match = findDemoCompany(cleanEmail);
    if (!match) {
      setErrorMsg(t.welcomeAuth.errorCompanyEmail);
      return;
    }
    updateCompanyProfile({
      companyName: match.companyName,
      city: match.city,
      address: match.address,
      kvkNumber: match.kvkNumber,
    });
    completeOnboarding({}, 'company');
  };

  const handleCodeSubmit = () => {
    if (code.trim() !== brandConfig.prototypeSignInCode) {
      hapticError();
      setErrorMsg(t.welcomeAuth.errorCode);
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    hapticSuccess();
    if (authRole === 'company') {
      finishCompany(cleanEmail);
      return;
    }
    finishWorker(cleanEmail);
  };

  const formTitle =
    view === 'code'
      ? t.welcomeAuth.codeTitle
      : authRole === 'company'
        ? t.welcomeAuth.companyLoginTitle
        : authMode === 'login'
          ? t.welcomeAuth.workerLoginTitle
          : t.welcomeAuth.workerSignupTitle;

  const formSubtitle =
    view === 'code'
      ? t.welcomeAuth.codeSub
      : authRole === 'company'
        ? t.welcomeAuth.companyLoginSub
        : authMode === 'login'
          ? t.welcomeAuth.workerLoginSub
          : t.welcomeAuth.workerSignupSub;

  if (view === 'landing') {
    return (
      <View style={styles.root}>
        <SafeAreaView style={styles.landingSafe}>
          <View style={styles.landingTopBar}>
            <ProgressDots step={0} />
            <LanguageButton
              language={state.language}
              label={t.common.languageBtnLabel}
              onPress={() => setLangModalOpen(true)}
            />
          </View>

          <View style={styles.heroCenter}>
            <View style={styles.logoHalo}>
              <ExtraShiftLogo variant="light" size="lg" showWordmark={false} />
            </View>
            <View style={styles.brandWordmarkRow}>
              <Text style={styles.wordmarkExtra}>Extra</Text>
              <Text style={styles.wordmarkShift}>Shift</Text>
            </View>

            <Text style={styles.bigHeadline}>{t.welcomeAuth.tagline}</Text>
            <Text style={styles.audience}>{t.welcomeAuth.audience}</Text>

            <View style={styles.pillRow}>
              <View style={styles.perkPill}>
                <Ionicons name="cash-outline" size={14} color={theme.colors.primary} />
                <Text style={styles.perkText}>{t.welcomeAuth.highlightRates}</Text>
              </View>
              <View style={styles.perkPill}>
                <Ionicons name="globe-outline" size={14} color={theme.colors.primary} />
                <Text style={styles.perkText}>{t.welcomeAuth.highlightLanguages}</Text>
              </View>
            </View>
          </View>

          <View style={styles.bottomActions}>
            <Pressable
              onPress={() => openAuth('worker', 'signup')}
              style={({ pressed }) => [styles.primaryBtnOuter, pressed && styles.btnPressed]}
            >
              <LinearGradient
                colors={theme.gradients.primaryButton}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.primaryBtnInner}
              >
                <Text style={styles.primaryBtnText}>{t.welcomeAuth.signupBtn}</Text>
              </LinearGradient>
            </Pressable>

            <Pressable
              onPress={() => openAuth('worker', 'login')}
              style={({ pressed }) => [styles.outlineBtn, pressed && styles.outlineBtnPressed]}
            >
              <Text style={styles.outlineBtnText}>{t.welcomeAuth.loginBtn}</Text>
            </Pressable>

            <View style={styles.clientSection}>
              <Pressable
                onPress={() => openAuth('company', 'login')}
                hitSlop={10}
                style={({ pressed }) => [styles.clientPillBtn, pressed && styles.btnPressed]}
              >
                <Ionicons name="business-outline" size={14} color={theme.colors.primary} />
                <Text style={styles.clientPromptLink}>{t.welcomeAuth.areYouClient}</Text>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>

        <LanguagePickerModal
          visible={langModalOpen}
          activeLanguage={state.language}
          title={t.languageSelect.title}
          onSelect={(lang) => setLanguage(lang, true)}
          onClose={() => setLangModalOpen(false)}
        />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.authSafe}>
        <KeyboardAvoidingView
          style={styles.flex1}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.authScroll}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.authTopBar}>
              <Pressable
                onPress={() => {
                  setErrorMsg('');
                  if (view === 'code') setView('email');
                  else goLanding();
                }}
                hitSlop={8}
                style={({ pressed }) => [styles.backBtn, pressed && styles.btnPressed]}
              >
                <Ionicons name="arrow-back" size={18} color={theme.colors.ink} />
                <Text style={styles.backText}>{t.common.back}</Text>
              </Pressable>

              <ProgressDots step={view === 'email' ? 1 : 2} />

              <LanguageButton
                language={state.language}
                label={t.common.languageBtnLabel}
                onPress={() => setLangModalOpen(true)}
              />
            </View>

            <Pressable onPress={goLanding} style={styles.authHeader}>
              <ExtraShiftLogo variant="light" size="md" showWordmark={false} />
              {authRole === 'company' && (
                <View style={styles.clientBadge}>
                  <Ionicons name="business-outline" size={13} color={theme.colors.primary} />
                  <Text style={styles.clientBadgeText}>{t.welcomeAuth.clientBadge}</Text>
                </View>
              )}
              <Text style={styles.authTitle}>{formTitle}</Text>
              <Text style={styles.authSub}>{formSubtitle}</Text>
            </Pressable>

            <View style={styles.formCard}>
              {view === 'email' ? (
                <View style={styles.fieldGroupLast}>
                  <Text style={styles.fieldLabel}>{t.welcomeAuth.emailLabel}</Text>
                  <TextInput
                    value={email}
                    onChangeText={(txt) => {
                      setErrorMsg('');
                      setEmail(txt);
                    }}
                    placeholder={
                      authRole === 'company'
                        ? t.welcomeAuth.workEmailPlaceholder
                        : t.welcomeAuth.emailPlaceholder
                    }
                    placeholderTextColor={theme.colors.inkMuted}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    style={styles.input}
                  />
                  {authRole === 'worker' ? (
                    <View style={styles.hintRow}>
                      <Ionicons name="shield-checkmark-outline" size={15} color={theme.colors.primary} />
                      <Text style={styles.hint}>{t.welcomeAuth.emailStepHint}</Text>
                    </View>
                  ) : null}
                </View>
              ) : (
                <View style={styles.fieldGroupLast}>
                  <Text style={styles.fieldLabel}>{t.welcomeAuth.codeLabel}</Text>
                  <TextInput
                    value={code}
                    onChangeText={(txt) => {
                      setErrorMsg('');
                      setCode(txt.replace(/\D/g, '').slice(0, 6));
                    }}
                    placeholder="000000"
                    placeholderTextColor={theme.colors.inkMuted}
                    keyboardType="number-pad"
                    style={styles.codeInput}
                  />
                  <View style={styles.prototypeBox}>
                    <Ionicons name="information-circle-outline" size={17} color={theme.colors.primaryDark} />
                    <Text style={styles.prototypeText}>
                      {interpolate(t.welcomeAuth.demoCodeNote, {
                        code: brandConfig.prototypeSignInCode,
                      })}
                    </Text>
                    <Pressable
                      onPress={() => {
                        hapticSelection();
                        setErrorMsg('');
                        setCode(brandConfig.prototypeSignInCode);
                      }}
                      style={styles.autofillPill}
                    >
                      <Text style={styles.autofillText}>
                        {interpolate(t.welcomeAuth.autofillCode, {
                          code: brandConfig.prototypeSignInCode,
                        })}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              )}

              {errorMsg ? (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle" size={16} color={theme.colors.danger} />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              ) : null}
            </View>

            <Pressable
              onPress={view === 'email' ? handleEmailContinue : handleCodeSubmit}
              style={({ pressed }) => [styles.authSubmitOuter, pressed && styles.btnPressed]}
            >
              <LinearGradient
                colors={theme.gradients.primaryButton}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.primaryBtnInner}
              >
                <Text style={styles.primaryBtnText}>
                  {view === 'email' ? t.welcomeAuth.sendCode : t.welcomeAuth.loginBtn}
                </Text>
              </LinearGradient>
            </Pressable>

            {authRole === 'worker' && view === 'email' ? (
              <View style={styles.switchModeRow}>
                <Text style={styles.switchModePrompt}>
                  {authMode === 'login'
                    ? t.welcomeAuth.switchToSignupPrompt
                    : t.welcomeAuth.switchToLoginPrompt}
                </Text>
                <Pressable
                  onPress={() => {
                    setErrorMsg('');
                    setAuthMode((mode) => (mode === 'login' ? 'signup' : 'login'));
                  }}
                  hitSlop={8}
                >
                  <Text style={styles.switchModeLink}>
                    {authMode === 'login' ? t.welcomeAuth.signupBtn : t.welcomeAuth.loginBtn}
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {authRole === 'worker' && view === 'email' ? (
              <View style={styles.demoCard}>
                <Text style={styles.demoTitle}>{t.welcomeAuth.demoWorkersTitle}</Text>
                {TEST_WORKER_ACCOUNTS.map((account) => (
                  <Pressable
                    key={account.email}
                    onPress={() => {
                      hapticSelection();
                      setErrorMsg('');
                      setEmail(account.email);
                    }}
                    style={styles.demoWorkerRow}
                  >
                    <View style={styles.demoWorkerInfo}>
                      <Text style={styles.demoEmail}>{account.email}</Text>
                      <Text style={styles.demoWorkerSub}>
                        {account.profileReady
                          ? t.welcomeAuth.demoWorkerVerified
                          : t.welcomeAuth.demoWorkerFresh}
                      </Text>
                    </View>
                    <Ionicons name="arrow-forward-circle-outline" size={20} color={theme.colors.primary} />
                  </Pressable>
                ))}
              </View>
            ) : null}

            {view === 'email' && authRole === 'company' ? (
              <View style={styles.demoCard}>
                <Text style={styles.demoTitle}>{t.welcomeAuth.demoAccessTitle}</Text>
                {TEST_COMPANY_ACCOUNTS.map((account) => (
                  <Pressable
                    key={account.email}
                    onPress={() => {
                      hapticSelection();
                      setErrorMsg('');
                      setEmail(account.email);
                    }}
                    style={styles.demoCompanyRow}
                  >
                    <CompanyLogo
                      name={account.companyName}
                      initials={account.companyName.slice(0, 2).toUpperCase()}
                      color={theme.colors.primary}
                      size={36}
                      borderRadius={10}
                    />
                    <View style={styles.demoWorkerInfo}>
                      <Text style={styles.demoName}>{account.companyName}</Text>
                      <Text style={styles.demoEmail}>{account.email}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : null}

            {authRole === 'company' ? (
              <View style={styles.subCard}>
                <Ionicons name="lock-closed-outline" size={16} color={theme.colors.primary} />
                <View style={styles.subCardTextWrap}>
                  <Text style={styles.subNote}>{t.welcomeAuth.clientSubscriptionNote}</Text>
                  <Text style={styles.subMailLink}>{t.welcomeAuth.clientContactCta}</Text>
                </View>
              </View>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <LanguagePickerModal
        visible={langModalOpen}
        activeLanguage={state.language}
        title={t.languageSelect.title}
        onSelect={(lang) => setLanguage(lang, true)}
        onClose={() => setLangModalOpen(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  flex1: { flex: 1 },
  landingSafe: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
  },
  landingTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  progressDot: {
    width: 8,
    height: 7,
    borderRadius: 4,
    backgroundColor: theme.colors.inputBorder,
  },
  progressDotDone: {
    backgroundColor: theme.colors.primaryBright,
  },
  progressDotActive: {
    width: 24,
    backgroundColor: theme.colors.primary,
  },
  heroCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 8,
  },
  logoHalo: {
    width: 112,
    height: 112,
    borderRadius: 32,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.card,
  },
  brandWordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  wordmarkExtra: {
    fontSize: 24,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    letterSpacing: -0.5,
  },
  wordmarkShift: {
    fontSize: 24,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontStyle: 'italic',
    color: theme.colors.primary,
    letterSpacing: -0.5,
  },
  bigHeadline: {
    marginTop: 16,
    fontSize: 32,
    lineHeight: 38,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    textAlign: 'center',
    letterSpacing: -1,
    paddingHorizontal: 6,
  },
  audience: {
    marginTop: 10,
    fontSize: 15,
    lineHeight: 22,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: theme.colors.inkSecondary,
    textAlign: 'center',
    paddingHorizontal: 14,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 18,
  },
  perkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    ...theme.shadow.soft,
  },
  perkText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkNav,
  },
  bottomActions: {
    paddingBottom: 24,
  },
  primaryBtnOuter: {
    height: 54,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 4,
  },
  primaryBtnInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.white,
    letterSpacing: 0.4,
  },
  outlineBtn: {
    marginTop: 10,
    height: 54,
    borderRadius: 16,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.soft,
  },
  outlineBtnPressed: { backgroundColor: theme.colors.secondarySurface },
  outlineBtnText: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    letterSpacing: 0.4,
  },
  btnPressed: { opacity: 0.88 },
  clientSection: { marginTop: 20, alignItems: 'center' },
  clientPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.secondarySurface,
  },
  clientPromptLink: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.primaryDark,
  },
  authSafe: { flex: 1 },
  authScroll: { paddingHorizontal: 22, paddingTop: 10, paddingBottom: 32 },
  authTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 18,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadow.soft,
  },
  backText: { fontSize: 13, fontFamily: 'PlusJakartaSans_700Bold', color: theme.colors.ink },
  clientBadge: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.secondarySurface,
    borderWidth: 1,
    borderColor: theme.colors.primaryBorder,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  clientBadgeText: { fontSize: 12, fontFamily: 'PlusJakartaSans_800ExtraBold', color: theme.colors.primaryDark },
  authHeader: { alignItems: 'center', marginBottom: 20 },
  authTitle: {
    marginTop: 12,
    fontSize: 26,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  authSub: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.inkSecondary,
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 8,
  },
  formCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 20,
    ...theme.shadow.card,
  },
  fieldGroupLast: { marginBottom: 0 },
  fieldLabel: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.inkNav,
    marginBottom: 8,
  },
  input: {
    backgroundColor: theme.colors.formSurface,
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    borderRadius: theme.radius.input,
    paddingHorizontal: 14,
    height: 50,
    fontSize: 16,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.ink,
  },
  codeInput: {
    backgroundColor: theme.colors.formSurface,
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    borderRadius: theme.radius.input,
    paddingHorizontal: 14,
    height: 58,
    fontSize: 28,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    letterSpacing: 8,
    textAlign: 'center',
    color: theme.colors.ink,
  },
  hintRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hint: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: theme.colors.inkSecondary,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  prototypeBox: {
    marginTop: 14,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    backgroundColor: theme.colors.secondarySurface,
    borderRadius: 14,
    padding: 12,
  },
  prototypeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.primaryDark,
  },
  autofillPill: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  autofillText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.white,
  },
  errorBox: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: theme.colors.dangerBg,
    borderWidth: 1,
    borderColor: theme.colors.dangerBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.danger,
  },
  demoCard: {
    marginTop: 18,
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 16,
    gap: 8,
    ...theme.shadow.soft,
  },
  demoTitle: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.inkSecondary,
    marginBottom: 2,
  },
  demoWorkerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: theme.colors.mutedSurface,
  },
  demoCompanyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: theme.colors.mutedSurface,
  },
  demoWorkerInfo: {
    flex: 1,
  },
  demoWorkerSub: {
    fontSize: 12,
    color: theme.colors.inkMuted,
    marginTop: 1,
  },
  demoName: { fontSize: 14, fontFamily: 'PlusJakartaSans_800ExtraBold', color: theme.colors.ink },
  demoEmail: { fontSize: 13, fontFamily: 'PlusJakartaSans_700Bold', color: theme.colors.primaryDark },
  authSubmitOuter: {
    height: 54,
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: 18,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
    elevation: 4,
  },
  switchModeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
    flexWrap: 'wrap',
  },
  switchModePrompt: { fontSize: 13, fontFamily: 'PlusJakartaSans_600SemiBold', color: theme.colors.inkMuted },
  switchModeLink: { fontSize: 13, fontFamily: 'PlusJakartaSans_800ExtraBold', color: theme.colors.primary },
  subCard: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: theme.colors.secondarySurface,
    borderWidth: 1,
    borderColor: theme.colors.primaryBorder,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  subCardTextWrap: { flex: 1 },
  subNote: {
    fontSize: 12,
    lineHeight: 17,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.primaryDark,
  },
  subMailLink: {
    marginTop: 5,
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primary,
  },
});
