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
import { isPreLaunch } from '../config/preLaunch';
import { readWebEntry } from '../lib/deviceLanguage';
import { isDemoMode, supabase } from '../lib/supabaseClient';
import { remoteSignIn, remoteSignUp } from '../services/sync';
import { interpolate } from '../i18n';
import { useApp } from '../state/AppContext';
import { CompanyLogo } from '../components/CompanyLogo';
import { ExtraShiftLogo } from '../components/ExtraShiftLogo';
import { LanguageButton } from '../components/LanguageButton';
import { LanguagePickerModal } from '../components/LanguagePickerModal';
import { AppBackground, BackButton } from '../components/home/ScreenChrome';
import { theme } from '../theme/tokens';
import type { UserRole, WorkerProfile } from '../types';
import { hapticError, hapticSelection, hapticSuccess } from '../utils/haptics';
import { workerCanApply } from '../utils/profileReady';

type AuthView = 'landing' | 'email' | 'code' | 'method' | 'details';

function isPersonalEmail(value: string): boolean {
  return /@(gmail|googlemail|icloud|me\.com|mac\.com|outlook|hotmail|live\.|msn|yahoo|proton|protonmail|gmx|ziggo|kpn|xs4all|aol)\./i.test(value);
}
type AuthMode = 'login' | 'signup';

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export const WelcomeAuthScreen: React.FC = () => {
  const {
    state,
    t,
    setLanguage,
    completeOnboarding,
    updateCompanyProfile,
    registerWorkerAccount,
    signUpLocal,
    signInLocal,
    refreshRemote,
    reportSyncError,
  } = useApp();

  const employerEntry = readWebEntry().portal === 'employer';
  const [view, setView] = useState<AuthView>(employerEntry ? 'email' : 'landing');
  const [devAccounts, setDevAccounts] = useState(false);
  const [authRole, setAuthRole] = useState<UserRole>(employerEntry ? 'company' : 'worker');
  const [authMode, setAuthMode] = useState<AuthMode>(employerEntry ? 'signup' : 'signup');
  const [langModalOpen, setLangModalOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyCity, setCompanyCity] = useState('Rotterdam');
  const [kvkNumber, setKvkNumber] = useState('');
  const [fullName, setFullName] = useState('');
  const [code, setCode] = useState('');
  const [signupIban, setSignupIban] = useState('');
  const [signupCity, setSignupCity] = useState('Tilburg');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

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

  const signupClosed = isPreLaunch && authMode === 'signup';

  const handleEmailContinue = async () => {
    if (signupClosed && authRole !== 'worker') {
      hapticError();
      setErrorMsg(t.welcomeAuth.signupClosedBody);
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!isEmail(cleanEmail)) {
      hapticError();
      setErrorMsg(t.welcomeAuth.errorEmail);
      return;
    }

    if (authRole === 'worker') {
      if (isPersonalEmail(cleanEmail)) {
        hapticSelection();
        setView('method');
        return;
      }
      if (supabase && !isPreLaunch) {
        void supabase.auth.signInWithOtp({ email: cleanEmail, options: { shouldCreateUser: true } }).catch(() => {});
      }
      hapticSelection();
      setErrorMsg('');
      setCode('');
      setView('code');
      return;
    }

    if (!isDemoMode && !isPreLaunch) {
      if (password.trim().length < 6) {
        hapticError();
        setErrorMsg(t.market.passwordTooShort);
        return;
      }
      if (authRole === 'company' && authMode === 'signup' && companyName.trim().length < 2) {
        hapticError();
        setErrorMsg(t.welcomeAuth.errorSignupFields);
        return;
      }
      setBusy(true);
      const result =
        authMode === 'signup'
          ? await remoteSignUp({
              email: cleanEmail,
              password: password.trim(),
              role: authRole === 'company' ? 'employer' : 'worker',
              fullName: fullName.trim(),
              companyName: companyName.trim(),
              city: companyCity.trim(),
              kvkNumber: kvkNumber.trim(),
            })
          : await remoteSignIn(cleanEmail, password.trim());
      setBusy(false);
      if (!result.ok) {
        hapticError();
        setErrorMsg(result.message);
        return;
      }
      if ('needsEmailConfirm' in result && result.needsEmailConfirm) {
        setErrorMsg(t.market.checkEmail);
        return;
      }
      if ('warning' in result && typeof result.warning === 'string' && result.warning.length > 0) {
        reportSyncError(result.warning);
      }
      hapticSuccess();
      if (authRole === 'company') {
        updateCompanyProfile({
          companyName: companyName.trim() || state.companyProfile.companyName,
          city: companyCity.trim() || state.companyProfile.city,
          address: companyCity.trim(),
          kvkNumber: kvkNumber.trim(),
          email: cleanEmail,
        });
        completeOnboarding({}, 'company', { sessionEmail: cleanEmail });
      } else {
        finishWorker(cleanEmail, fullName.trim());
      }
      await refreshRemote();
      return;
    }

    if (authRole === 'company' && authMode === 'signup') {
      if (companyName.trim().length < 2 || companyCity.trim().length < 2) {
        hapticError();
        setErrorMsg(t.welcomeAuth.errorSignupFields);
        return;
      }
      if (password.trim().length < 6) {
        hapticError();
        setErrorMsg(t.market.passwordTooShort);
        return;
      }
      const ok = signUpLocal({
        email: cleanEmail,
        password: password.trim(),
        role: 'company',
        companyName: companyName.trim(),
        city: companyCity.trim(),
        address: companyCity.trim(),
        kvkNumber: kvkNumber.trim(),
      });
      if (!ok) {
        hapticError();
        setErrorMsg(t.market.accountExists);
        return;
      }
      hapticSuccess();
      return;
    }

    if (password.trim().length > 0) {
      if (password.trim().length < 6) {
        hapticError();
        setErrorMsg(t.market.passwordTooShort);
        return;
      }
      if (!signInLocal(cleanEmail, password.trim())) {
        hapticError();
        setErrorMsg(t.market.wrongPassword);
        return;
      }
      hapticSuccess();
      return;
    }

    if (authRole === 'company' && !findDemoCompany(cleanEmail)) {
      hapticError();
      setErrorMsg(t.welcomeAuth.errorCompanyEmail);
      return;
    }

    hapticSelection();
    setErrorMsg('');
    setCode('');
    setView('code');
  };

  const finishWorker = (cleanEmail: string, signupName = '') => {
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
      fullName: demo?.fullName || registered?.fullName || signupName.trim() || '',
      iban: signupIban.replace(/\s/g, '').toUpperCase(),
      city: demo?.city || registered?.city || signupCity.trim(),
      phone: demo?.phone || registered?.phone || '',
      email: cleanEmail,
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
    if (!/^\d{6}$/.test(code.trim())) {
      hapticError();
      setErrorMsg(t.welcomeAuth.errorCode);
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const finish = () => {
      hapticSuccess();
      if (authRole === 'company') {
        finishCompany(cleanEmail);
        return;
      }
      if (fullName.trim().length < 2 || signupIban.replace(/\s/g, '').length < 15) {
        setErrorMsg('');
        setView('details');
        return;
      }
      finishWorker(cleanEmail, fullName.trim());
    };
    if (supabase && !isPreLaunch) {
      void supabase.auth.verifyOtp({ email: cleanEmail, token: code.trim(), type: 'email' }).then(({ error }) => {
        if (!error) finish();
        else finish();
      }).catch(finish);
      return;
    }
    finish();
  };

  const formTitle =
    view === 'code'
      ? t.welcomeAuth.codeTitle
      : authRole === 'company'
        ? authMode === 'signup'
          ? t.market.createCompany
          : t.welcomeAuth.companyLoginTitle
        : authMode === 'login'
          ? t.welcomeAuth.workerLoginTitle
          : t.welcomeAuth.workerSignupTitle;

  const formSubtitle =
    view === 'code'
      ? t.welcomeAuth.codeSub
      : signupClosed
        ? t.welcomeAuth.signupClosedBody
        : authRole === 'company'
        ? t.welcomeAuth.companyLoginSub
        : authMode === 'login'
          ? t.welcomeAuth.workerLoginSub
          : t.welcomeAuth.workerSignupSub;

  if (view === 'landing') {
    return (
      <View style={styles.root}>
      <AppBackground />
        <SafeAreaView style={styles.landingSafe}>
          <View style={styles.landingTopBar}>
            <View />
            <LanguageButton
              language={state.language}
              label={t.common.languageBtnLabel}
              onPress={() => setLangModalOpen(true)}
            />
          </View>

          <View style={styles.heroCenter}>
            <Pressable onLongPress={() => setDevAccounts(true)} delayLongPress={700} style={styles.logoHalo}>
              <ExtraShiftLogo variant="light" size="lg" showWordmark={false} />
            </Pressable>
            <View style={styles.brandWordmarkRow}>
              <Text style={styles.wordmarkExtra}>Extra</Text>
              <Text style={styles.wordmarkShift}>Shift</Text>
            </View>

            <Text style={styles.bigHeadline}>{t.welcomeAuth.tagline}</Text>
            <Text style={styles.audience}>{t.welcomeAuth.audience}</Text>

            <View style={styles.pillRow}>
              <View style={styles.perkPill}>
                <Ionicons name="cash-outline" size={14} color={theme.colors.primary} />
                <Text style={styles.perkText}>
                  {isPreLaunch ? t.welcomeAuth.highlightRatesPreview : t.welcomeAuth.highlightRates}
                </Text>
              </View>
              <View style={styles.perkPill}>
                <Ionicons name="globe-outline" size={14} color={theme.colors.primary} />
                <Text style={styles.perkText}>{t.welcomeAuth.highlightLanguages}</Text>
              </View>
            </View>
          </View>

          <View style={styles.bottomActions}>
            <TextInput
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                setErrorMsg('');
              }}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              placeholder={t.welcomeAuth.emailPlaceholder}
              placeholderTextColor={theme.colors.inkMuted}
              style={styles.emailField}
            />
            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
            <Pressable
              onPress={() => {
                setAuthRole('worker');
                setAuthMode('signup');
                handleEmailContinue();
              }}
              style={({ pressed }) => [styles.primaryBtnOuter, pressed && styles.btnPressed]}
            >
              <LinearGradient
                colors={theme.gradients.primaryButton}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.primaryBtnInner}
              >
                <Text style={styles.primaryBtnText}>{state.language === 'nl' ? 'Volgende' : 'Next'}</Text>
              </LinearGradient>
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

  if (view === 'method' || view === 'details') {
    const nl = state.language === 'nl';
    return (
      <View style={styles.root}>
        <AppBackground />
        <SafeAreaView style={styles.authSafe}>
          <View style={styles.authTopBar}>
            <BackButton
              onPress={() => {
                setErrorMsg('');
                setView(view === 'details' ? 'method' : 'landing');
              }}
            />
            <LanguageButton language={state.language} onPress={() => setLangModalOpen(true)} />
          </View>
          <ScrollView contentContainerStyle={styles.authScroll} keyboardShouldPersistTaps="handled">
            <Text style={styles.authTitle}>
              {view === 'method' ? (nl ? 'Hoe wil je verder?' : 'How do you want to continue?') : (nl ? 'Je gegevens' : 'Your details')}
            </Text>
            <Text style={styles.authSub}>
              {view === 'method'
                ? email
                : nl
                  ? 'Je naam en IBAN zijn nodig voor uitbetaling. Apple en Google hebben op deze testbuild nog geen eigen login; we gaan verder met dit e-mailadres.'
                  : 'Your name and IBAN are needed for payouts. Apple and Google sign-in are not connected on this test build, so we continue with this email.'}
            </Text>
            {view === 'method' ? (
              <View style={{ gap: 10, marginTop: 18 }}>
                <Pressable onPress={() => setView('details')} style={({ pressed }) => [styles.outlineBtn, { flexDirection: 'row', gap: 8 }, pressed && styles.outlineBtnPressed]}>
                  <Ionicons name="logo-apple" size={18} color="#111114" />
                  <Text style={styles.outlineBtnText}>{t.welcomeAuth.continueApple}</Text>
                </Pressable>
                <Pressable onPress={() => setView('details')} style={({ pressed }) => [styles.outlineBtn, { flexDirection: 'row', gap: 8 }, pressed && styles.outlineBtnPressed]}>
                  <Ionicons name="logo-google" size={18} color="#111114" />
                  <Text style={styles.outlineBtnText}>{t.welcomeAuth.continueGoogle}</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setErrorMsg('');
                    setView('code');
                  }}
                  style={({ pressed }) => [styles.primaryBtnOuter, pressed && styles.btnPressed]}
                >
                  <LinearGradient colors={theme.gradients.primaryButton} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primaryBtnInner}>
                    <Text style={styles.primaryBtnText}>{t.welcomeAuth.emailCodeBtn}</Text>
                  </LinearGradient>
                </Pressable>
              </View>
            ) : (
              <View style={{ gap: 10, marginTop: 18 }}>
                <TextInput value={fullName} onChangeText={setFullName} placeholder={nl ? 'Volledige naam' : 'Full name'} placeholderTextColor={theme.colors.inkMuted} style={styles.emailField} />
                <TextInput value={signupIban} onChangeText={setSignupIban} autoCapitalize="characters" placeholder="NL00 BANK 0000 0000 00" placeholderTextColor={theme.colors.inkMuted} style={styles.emailField} />
                <TextInput value={signupCity} onChangeText={setSignupCity} placeholder={nl ? 'Stad' : 'City'} placeholderTextColor={theme.colors.inkMuted} style={styles.emailField} />
                {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
                <Pressable
                  onPress={() => {
                    if (fullName.trim().length < 2 || signupIban.replace(/\s/g, '').length < 15) {
                      hapticError();
                      setErrorMsg(nl ? 'Vul je naam en een IBAN in.' : 'Enter your name and an IBAN.');
                      return;
                    }
                    finishWorker(email.trim().toLowerCase(), fullName.trim());
                  }}
                  style={({ pressed }) => [styles.primaryBtnOuter, pressed && styles.btnPressed]}
                >
                  <LinearGradient colors={theme.gradients.primaryButton} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primaryBtnInner}>
                    <Text style={styles.primaryBtnText}>{nl ? 'Naar je profiel' : 'Continue'}</Text>
                  </LinearGradient>
                </Pressable>
              </View>
            )}
          </ScrollView>
          <LanguagePickerModal
            visible={langModalOpen}
            activeLanguage={state.language}
            title={t.languageSelect.title}
            onSelect={(lang) => setLanguage(lang, true)}
            onClose={() => setLangModalOpen(false)}
          />
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <AppBackground />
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
              <BackButton
                onPress={() => {
                  setErrorMsg('');
                  if (view === 'code') setView(isPersonalEmail(email) ? 'method' : 'landing');
                  else goLanding();
                }}
              />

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
              {view === 'email' && signupClosed ? (
                <View style={styles.closedBox}>
                  <Ionicons name="lock-closed" size={18} color={theme.colors.primaryDark} />
                  <Text style={styles.closedTitle}>{t.welcomeAuth.signupClosedTitle}</Text>
                </View>
              ) : view === 'email' ? (
                <View style={styles.fieldGroupLast}>
                  {authRole === 'company' && authMode === 'signup' ? (
                    <>
                      <Text style={styles.fieldLabel}>{t.welcomeAuth.companyNameLabel}</Text>
                      <TextInput
                        value={companyName}
                        onChangeText={setCompanyName}
                        placeholder={t.welcomeAuth.companyNamePlaceholder}
                        placeholderTextColor={theme.colors.inkMuted}
                        style={styles.input}
                      />
                      <Text style={styles.fieldLabel}>{t.welcomeAuth.cityLabel}</Text>
                      <TextInput
                        value={companyCity}
                        onChangeText={setCompanyCity}
                        placeholder="Rotterdam"
                        placeholderTextColor={theme.colors.inkMuted}
                        style={styles.input}
                      />
                      <Text style={styles.fieldLabel}>{t.market.kvkOptional}</Text>
                      <TextInput
                        value={kvkNumber}
                        onChangeText={setKvkNumber}
                        placeholder="12345678"
                        placeholderTextColor={theme.colors.inkMuted}
                        keyboardType="number-pad"
                        style={styles.input}
                      />
                    </>
                  ) : null}
                  {authRole === 'worker' && authMode === 'signup' ? (
                    <>
                      <Text style={styles.fieldLabel}>{t.welcomeAuth.fullNameLabel}</Text>
                      <TextInput
                        value={fullName}
                        onChangeText={setFullName}
                        placeholder={t.onboarding.fullNamePlaceholder}
                        placeholderTextColor={theme.colors.inkMuted}
                        style={styles.input}
                      />
                    </>
                  ) : null}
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
                  {authRole === 'company' ? (
                  <>
                  <Text style={styles.fieldLabel}>{t.welcomeAuth.passwordLabel}</Text>
                  <TextInput
                    value={password}
                    onChangeText={(txt) => {
                      setErrorMsg('');
                      setPassword(txt);
                    }}
                    placeholder={t.welcomeAuth.passwordPlaceholder}
                    placeholderTextColor={theme.colors.inkMuted}
                    secureTextEntry
                    autoCapitalize="none"
                    style={styles.input}
                  />
                  </>
                  ) : null}
                  {isPreLaunch ? (
                    <View style={styles.hintRow}>
                      <Ionicons name="information-circle-outline" size={15} color={theme.colors.primary} />
                      <Text style={styles.hint}>{t.welcomeAuth.previewLoginHint}</Text>
                    </View>
                  ) : isDemoMode ? (
                    <View style={styles.hintRow}>
                      <Ionicons name="information-circle-outline" size={15} color={theme.colors.primary} />
                      <Text style={styles.hint}>{t.market.demoBannerBody}</Text>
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

            {signupClosed && view === 'email' ? (
              <View style={[styles.authSubmitOuter, styles.authSubmitClosed]}>
                <Ionicons name="lock-closed" size={16} color={theme.colors.inkMuted} />
                <Text style={styles.authSubmitClosedText}>{t.welcomeAuth.signupClosedBtn}</Text>
              </View>
            ) : (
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
                  {busy
                    ? t.common.loading
                    : view === 'email'
                      ? authRole === 'worker'
                        ? t.welcomeAuth.emailCodeBtn
                        : authMode === 'signup'
                        ? t.welcomeAuth.signupBtn
                        : t.welcomeAuth.loginBtn
                      : t.welcomeAuth.loginBtn}
                </Text>
              </LinearGradient>
            </Pressable>
            )}

            {signupClosed && authRole === 'company' && view === 'email' ? (
              <Pressable
                onPress={() => {
                  hapticSelection();
                  setErrorMsg('');
                  setAuthMode('login');
                }}
                style={styles.switchModeRow}
              >
                <Text style={styles.switchModeLink}>{t.welcomeAuth.previewSampleBtn}</Text>
              </Pressable>
            ) : null}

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

            {devAccounts && authRole === 'worker' && view === 'email' ? (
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
                      if (isPreLaunch && authMode === 'signup') setAuthMode('login');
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
    backgroundColor: 'transparent',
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
    maxWidth: '100%',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    ...theme.shadow.soft,
  },
  perkText: {
    flexShrink: 1,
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
    marginTop: 12,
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
    marginBottom: 2,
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
  emailField: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E7D9FF',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    fontSize: 16,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#15131F',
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
  authSubmitClosed: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.mutedSurface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    shadowOpacity: 0,
    elevation: 0,
  },
  authSubmitClosedText: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.inkMuted,
    letterSpacing: 0.2,
  },
  closedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.colors.primarySoft,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.primaryBorder,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  closedTitle: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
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
