import React, { useState } from 'react';
import {
  Image,
  InputAccessoryView,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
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
import { readWebEntry } from '../lib/deviceLanguage';
import { isDemoMode, supabase } from '../lib/supabaseClient';
import { signInWithApple, signInWithGoogle } from '../lib/oauth';
import { fetchWorkerProfile, pushWorkerProfile, remoteSignIn, remoteSignUp } from '../services/sync';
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
import { isValidIban, normalizeIban } from '../utils/iban';
import { PhoneField } from '../components/PhoneField';
import { getShot } from '../shot/iosShot';

type AuthView = 'landing' | 'email' | 'method' | 'details' | 'code';
type AuthMode = 'login' | 'signup';

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function GoogleMark() {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18">
      <Path d="M17.6 9.2c0-.6-.1-1.2-.2-1.8H9v3.4h4.8c-.2 1.1-.8 2-1.8 2.7v2.2h2.9c1.7-1.6 2.7-3.9 2.7-6.5z" fill="#4285F4" />
      <Path d="M9 18c2.4 0 4.5-.8 6-2.2l-2.9-2.2c-.8.6-1.9.9-3.1.9-2.4 0-4.4-1.6-5.1-3.8H.9v2.3C2.4 16 5.5 18 9 18z" fill="#34A853" />
      <Path d="M3.9 10.7A5.4 5.4 0 0 1 3.6 9c0-.6.1-1.2.3-1.7V5H.9A9 9 0 0 0 0 9c0 1.4.3 2.8.9 4l3-2.3z" fill="#FBBC05" />
      <Path d="M9 3.6c1.3 0 2.5.5 3.4 1.3L15 2.3C13.5.9 11.4 0 9 0 5.5 0 2.4 2 .9 5l3 2.3C4.6 5.2 6.6 3.6 9 3.6z" fill="#EA4335" />
    </Svg>
  );
}

function AppleMark() {
  return (
    <Svg width={16} height={18} viewBox="0 0 16 20">
      <Path
        d="M13.1 10.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.8-3.5.8-.7 0-1.9-.8-3.1-.8-1.6 0-3.1 1-3.9 2.4-1.7 2.9-.4 7.2 1.2 9.6.8 1.2 1.8 2.5 3 2.5 1.2 0 1.7-.8 3.1-.8s1.9.8 3.2.8 2.1-1.2 2.9-2.4c.9-1.3 1.3-2.6 1.3-2.6s-2.5-1-2.5-3.8zM10.7 3.4c.6-.8 1.1-1.9 1-3-.9.1-2 .6-2.7 1.4-.6.7-1.2 1.9-1 2.9 1 .1 2-.5 2.7-1.3z"
        fill="#111111"
      />
    </Svg>
  );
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
    signUpLocal,
    signInLocal,
    refreshRemote,
    reportSyncError,
  } = useApp();

  const employerEntry = readWebEntry().portal === 'employer';
  const [view, setView] = useState<AuthView>(
    getShot()?.screen === 'details' || getShot()?.screen === 'country' ? 'details' : employerEntry ? 'email' : 'landing'
  );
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
  const [signupPhone, setSignupPhone] = useState('+31');
  const [signupIban, setSignupIban] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [nameError, setNameError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [ibanError, setIbanError] = useState('');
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

  const handleEmailContinue = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!isEmail(cleanEmail)) {
      hapticError();
      setErrorMsg(t.welcomeAuth.errorEmail);
      return;
    }

    if (authRole === 'worker') {
      hapticSelection();
      setErrorMsg('');
      setView('method');
      return;
    }

    if (!isDemoMode) {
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
          bsnLast4: '1234',
          rightToWorkNl: true,
          idPhotoUri: 'demo',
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
      city: demo?.city || registered?.city || '',
      phone: signupPhone.trim() || demo?.phone || registered?.phone || '',
      email: cleanEmail,
      iban: signupIban.replace(/\s/g, '').toUpperCase() || demo?.iban || '',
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

  const enterWorker = async (cleanEmail: string, nameValue = '') => {
    setEmail(cleanEmail);
    if (nameValue.trim()) setFullName(nameValue.trim());
    setAuthRole('worker');
    const remote = await fetchWorkerProfile();
    if (remote?.fullName?.trim()) {
      completeOnboarding({ ...remote, email: cleanEmail }, 'worker', { sessionEmail: cleanEmail });
      await refreshRemote();
      return;
    }
    setView('details');
  };

  const finishOAuth = (emailValue: string, nameValue: string) => {
    const cleanEmail = emailValue.trim().toLowerCase();
    if (!cleanEmail) {
      setView('details');
      return;
    }
    void enterWorker(cleanEmail, nameValue);
  };

  const handleGoogle = async () => {
    hapticSelection();
    setBusy(true);
    setErrorMsg('');
    const result = await signInWithGoogle(state.language);
    setBusy(false);
    if (!result.ok) {
      if (!result.cancelled && result.message) {
        hapticError();
        setErrorMsg(result.message);
      }
      return;
    }
    hapticSuccess();
    finishOAuth(result.email, result.fullName);
  };

  const handleApple = async () => {
    hapticSelection();
    setBusy(true);
    setErrorMsg('');
    const result = await signInWithApple(state.language);
    setBusy(false);
    if (!result.ok) {
      if (!result.cancelled && result.message) {
        hapticError();
        setErrorMsg(result.message);
      }
      return;
    }
    hapticSuccess();
    finishOAuth(result.email, result.fullName);
  };

  const sendEmailCode = async () => {
    const cleanEmail = email.trim().toLowerCase();
    setCode('');
    setErrorMsg('');
    setCodeSent(false);
    if (!supabase) {
      setErrorMsg(state.language === 'nl' ? 'Inloggen is nu niet beschikbaar.' : 'Sign-in is not available right now.');
      return;
    }
    const { error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: { shouldCreateUser: true },
    });
    if (error) {
      setCodeSent(false);
      setErrorMsg(error.message);
      return;
    }
    setCodeSent(true);
    setView('code');
  };

  const handleCodeSubmit = () => {
    if (!/^\d{6}$/.test(code.trim())) {
      hapticError();
      setErrorMsg(state.language === 'nl' ? 'Vul de 6 cijfers uit je e-mail in.' : 'Enter the 6 digits from your email.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const finish = () => {
      hapticSuccess();
      Keyboard.dismiss();
      if (authRole === 'company') {
        finishCompany(cleanEmail);
        return;
      }
      void enterWorker(cleanEmail);
    };
    if (!supabase || !codeSent) {
      hapticError();
      setErrorMsg(state.language === 'nl' ? 'Vraag eerst een nieuwe code aan.' : 'Request a new code first.');
      return;
    }
    void supabase.auth.verifyOtp({ email: cleanEmail, token: code.trim(), type: 'email' }).then(async ({ data, error }) => {
      if (error || !data.session) {
        hapticError();
        setErrorMsg(error?.message || (state.language === 'nl' ? 'Die code klopt niet. Kijk in je e-mail en probeer opnieuw.' : 'That code does not match. Check your email and try again.'));
        return;
      }
      finish();
    }).catch((caught: unknown) => {
      hapticError();
      setErrorMsg(caught instanceof Error ? caught.message : (state.language === 'nl' ? 'De code kon niet worden gecontroleerd.' : 'The code could not be checked.'));
    });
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
      ? (state.language === 'nl' ? 'Vul de code uit je e-mail in.' : 'Enter the code from your email.')
      : authRole === 'company'
        ? t.welcomeAuth.companyLoginSub
        : authMode === 'login'
          ? t.welcomeAuth.workerLoginSub
          : t.welcomeAuth.workerSignupSub;

  const nlUi = state.language === 'nl';
  const nextButton = (label: string, onPress: () => void) => (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.primaryBtnOuter, pressed && styles.btnPressed]}>
      <LinearGradient colors={theme.gradients.primaryButton} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primaryBtnInner}>
        <Text style={styles.primaryBtnText}>{label}</Text>
      </LinearGradient>
    </Pressable>
  );

  if (view === 'method') {
    return (
      <View style={styles.root}>
        <AppBackground />
        <SafeAreaView style={styles.landingSafe}>
          <View style={[styles.landingTopBar, { justifyContent: 'space-between' }]}>
            <BackButton onPress={() => setView('landing')} />
            <LanguageButton language={state.language} onPress={() => setLangModalOpen(true)} />
          </View>
          <View style={{ gap: 14, marginTop: 36, paddingBottom: 32 }}>
            <Text style={styles.authTitle}>{nlUi ? 'Hoe wil je verder?' : 'How do you want to continue?'}</Text>
            <Text style={styles.authSub}>{email}</Text>
            {nextButton(nlUi ? 'Code per e-mail' : 'Email me a code', () => { void sendEmailCode(); })}
            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
          </View>
        </SafeAreaView>
        <LanguagePickerModal visible={langModalOpen} activeLanguage={state.language} title={t.languageSelect.title} onSelect={(lang) => setLanguage(lang, true)} onClose={() => setLangModalOpen(false)} />
      </View>
    );
  }

  if (view === 'code' && authRole === 'worker') {
    const accessoryId = 'extrashift-code-bar';
    return (
      <View style={styles.root}>
        <AppBackground />
        <SafeAreaView style={styles.flex1}>
          <KeyboardAvoidingView style={styles.flex1} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={[styles.landingTopBar, { justifyContent: 'space-between', paddingHorizontal: 24 }]}>
              <BackButton onPress={() => { Keyboard.dismiss(); setView('landing'); }} />
              <LanguageButton language={state.language} onPress={() => setLangModalOpen(true)} />
            </View>
            <ScrollView
              keyboardDismissMode="interactive"
              keyboardShouldPersistTaps="handled"
              alwaysBounceVertical
              contentContainerStyle={styles.codeScroll}
            >
              <Text style={styles.authTitle}>{nlUi ? 'Code' : 'Code'}</Text>
              <Text style={styles.authSub}>
                {nlUi ? 'Vul de 6 cijfers uit je e-mail in.' : 'Enter the 6 digits from your email.'}
              </Text>
              <TextInput
                value={code}
                onChangeText={(txt) => {
                  setErrorMsg('');
                  setCode(txt.replace(/\D/g, '').slice(0, 6));
                }}
                keyboardType="number-pad"
                inputMode="numeric"
                placeholder="000000"
                placeholderTextColor={theme.colors.inkMuted}
                style={styles.codeInput}
                testID="welcome-code"
                accessibilityLabel="Login code"
                inputAccessoryViewID={Platform.OS === 'ios' ? accessoryId : undefined}
              />
              {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
              {nextButton(nlUi ? 'Volgende' : 'Next', handleCodeSubmit)}
              <Pressable onPress={() => { void sendEmailCode(); }} style={({ pressed }) => [styles.resend, pressed && { opacity: 0.6 }]}>
                <Text style={styles.resendText}>{nlUi ? 'Stuur de code opnieuw' : 'Send the code again'}</Text>
              </Pressable>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
        {Platform.OS === 'ios' ? (
          <InputAccessoryView nativeID={accessoryId}>
            <View style={styles.codeBar}>
              <View style={styles.codeGrab} />
              <Pressable onPress={() => Keyboard.dismiss()} hitSlop={8}>
                <Text style={styles.resendText}>{nlUi ? 'Klaar' : 'Done'}</Text>
              </Pressable>
            </View>
          </InputAccessoryView>
        ) : null}
        <LanguagePickerModal visible={langModalOpen} activeLanguage={state.language} title={t.languageSelect.title} onSelect={(lang) => setLanguage(lang, true)} onClose={() => setLangModalOpen(false)} />
      </View>
    );
  }

  if (view === 'details') {
    return (
      <View style={styles.root}>
        <AppBackground />
        <SafeAreaView style={styles.landingSafe}>
          <View style={[styles.landingTopBar, { justifyContent: 'flex-end' }]}>
            <LanguageButton language={state.language} onPress={() => setLangModalOpen(true)} />
          </View>
          <ScrollView contentContainerStyle={{ gap: 16, paddingTop: 28, width: '100%' }} keyboardShouldPersistTaps="handled">
            <Text style={styles.authTitle}>{nlUi ? 'Je gegevens' : 'Your details'}</Text>
            <TextInput value={fullName} onChangeText={(value) => { setFullName(value); setNameError(''); }} placeholder={nlUi ? 'Volledige naam' : 'Full name'} placeholderTextColor={theme.colors.inkMuted} style={[styles.input, { letterSpacing: 0 }]} />
            {nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}
            <PhoneField value={signupPhone} onChange={(value) => { setSignupPhone(value); setPhoneError(''); }} language={state.language} />
            {phoneError ? <Text style={styles.errorText}>{phoneError}</Text> : null}
            <TextInput
              value={signupIban}
              onChangeText={(value) => { setSignupIban(normalizeIban(value)); setIbanError(''); }}
              placeholder="IBAN"
              placeholderTextColor={theme.colors.inkMuted}
              autoCapitalize="characters"
              autoCorrect={false}
              style={[styles.input, { letterSpacing: 0 }]}
            />
            {ibanError ? <Text style={styles.errorText}>{ibanError}</Text> : null}
            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
          </ScrollView>
          <View style={styles.bottomActions}>
            {nextButton(nlUi ? 'Volgende' : 'Next', () => {
              const nextNameError = fullName.trim().length < 2
                ? (nlUi ? 'Vul je volledige naam in. Minimaal 2 letters.' : 'Enter your full name. At least 2 letters.')
                : '';
              const nextPhoneError = signupPhone.replace(/\D/g, '').length < 10
                ? (nlUi ? 'Vul een geldig telefoonnummer in, inclusief landcode.' : 'Enter a valid phone number, including the country code.')
                : '';
              const nextIbanError = !isValidIban(signupIban)
                ? (nlUi ? 'Dit IBAN is ongeldig. Voorbeeld: NL91ABNA0417164300.' : 'This IBAN is invalid. Example: NL91ABNA0417164300.')
                : '';
              setNameError(nextNameError);
              setPhoneError(nextPhoneError);
              setIbanError(nextIbanError);
              if (nextNameError || nextPhoneError || nextIbanError) {
                hapticError();
                setErrorMsg('');
                return;
              }
              const cleanIban = normalizeIban(signupIban);
              setSignupIban(cleanIban);
              const cleanEmail = email.trim().toLowerCase();
              finishWorker(cleanEmail, fullName.trim());
              void (async () => {
                const message = await pushWorkerProfile({
                  ...state.profile,
                  fullName: fullName.trim(),
                  phone: signupPhone.trim(),
                  iban: cleanIban,
                  email: cleanEmail,
                  city: state.profile.city,
                });
                if (message) reportSyncError(message);
                await refreshRemote();
              })();
            })}
          </View>
        </SafeAreaView>
        <LanguagePickerModal visible={langModalOpen} activeLanguage={state.language} title={t.languageSelect.title} onSelect={(lang) => setLanguage(lang, true)} onClose={() => setLangModalOpen(false)} />
      </View>
    );
  }

  if (view === 'landing') {
    const nl = state.language === 'nl';
    return (
      <View style={styles.root}>
        <AppBackground />
        <SafeAreaView style={styles.landingSafe}>
          <View style={styles.loginHeader}>
            <View />
            <LanguageButton
              language={state.language === 'nl' ? 'nl' : 'en'}
              onPress={() => setLangModalOpen(true)}
            />
          </View>

          <KeyboardAvoidingView style={styles.flex1} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.loginScroll}
              showsVerticalScrollIndicator={false}
            >
              <Pressable onLongPress={() => setDevAccounts(true)} delayLongPress={700} style={styles.loginLogoWrap}>
                <Image source={require('../../assets/brand-logo-plus.png')} style={styles.loginMark} resizeMode="contain" />
              </Pressable>
              <Text style={styles.loginTitle}>{nl ? 'Inloggen of aanmelden' : 'Log in or sign up'}</Text>
              <Text style={styles.loginSub}>
                {nl
                  ? 'Log in op je account of meld je aan als nieuwe gebruiker met je e-mailadres.'
                  : 'Log in to your account or sign up as a new user with your email address.'}
              </Text>
              <TextInput
                value={email}
                onChangeText={(txt) => {
                  setErrorMsg('');
                  setEmail(txt);
                }}
                placeholder="Email"
                placeholderTextColor={theme.colors.inkMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                style={styles.loginInput}
                testID="welcome-email"
                accessibilityLabel="Email"
              />
              {errorMsg ? <Text style={[styles.errorText, { marginTop: 12 }]}>{errorMsg}</Text> : null}
              <Pressable
                onPress={() => {
                  const cleanEmail = email.trim().toLowerCase();
                  if (!isEmail(cleanEmail)) {
                    hapticError();
                    setErrorMsg(t.welcomeAuth.errorEmail);
                    return;
                  }
                  setAuthRole('worker');
                  setAuthMode('signup');
                  setErrorMsg('');
                  void sendEmailCode();
                }}
                style={({ pressed }) => [styles.nextPill, pressed && styles.btnPressed]}
                testID="welcome-next"
                accessibilityRole="button"
                accessibilityLabel={nl ? 'Volgende' : 'Next'}
              >
                <Text style={styles.nextPillText}>{busy ? (nl ? 'Even geduld…' : 'Please wait…') : (nl ? 'Volgende' : 'Next')}</Text>
              </Pressable>

              <View style={styles.orRow}>
                <View style={styles.orLine} />
                <Text style={styles.orText}>{nl ? 'of' : 'or'}</Text>
                <View style={styles.orLine} />
              </View>

              <Pressable onPress={() => { void handleApple(); }} style={({ pressed }) => [styles.oauthBtn, pressed && styles.btnPressed]}>
                <AppleMark />
                <Text style={styles.oauthText}>{nl ? 'Ga verder met Apple' : 'Continue with Apple'}</Text>
              </Pressable>
              <Pressable onPress={() => { void handleGoogle(); }} style={({ pressed }) => [styles.oauthBtn, pressed && styles.btnPressed]}>
                <GoogleMark />
                <Text style={styles.oauthText}>{nl ? 'Ga verder met Google' : 'Continue with Google'}</Text>
              </Pressable>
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
                  if (view === 'code') setView('email');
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
              {view === 'email' ? (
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
                  {null}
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
                  {null}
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

            {false && devAccounts && authRole === 'worker' && view === 'email' ? (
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

            {false && view === 'email' && authRole === 'company' ? (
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
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 14,
    borderCurve: 'continuous',
    paddingHorizontal: 12,
    paddingVertical: 7,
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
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
    borderRadius: 16,
    borderCurve: 'continuous',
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
    borderRadius: 16,
    borderCurve: 'continuous',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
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
    borderRadius: 12,
    borderCurve: 'continuous',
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
    letterSpacing: 0,
  },
  loginMark: { width: 108, height: 108 },
  loginHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    minHeight: 44,
  },
  loginScroll: {
    flexGrow: 1,
    paddingTop: 28,
    paddingBottom: 32,
  },
  loginLogoWrap: { alignItems: 'center', marginBottom: 28 },
  loginTitle: {
    fontSize: 30,
    lineHeight: 36,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    letterSpacing: -0.7,
    textAlign: 'center',
  },
  loginSub: {
    marginTop: 10,
    marginBottom: 28,
    fontSize: 15,
    lineHeight: 22,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: theme.colors.inkSecondary,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  loginInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7DFF4',
    borderRadius: 18,
    paddingHorizontal: 16,
    height: 54,
    fontSize: 16,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.ink,
  },
  nextPill: {
    marginTop: 14,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextPillText: {
    fontSize: 16,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: '#FFFFFF',
  },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 22, marginBottom: 14 },
  orLine: { flex: 1, height: 1, backgroundColor: '#E7DFF4' },
  orText: { fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 13, color: '#8A8799' },
  oauthBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7DFF4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 10,
  },
  oauthText: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: '#15131F' },
  codeScroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingBottom: 24, gap: 16 },
  codeBar: {
    backgroundColor: '#F4F1FA',
    borderTopWidth: 1,
    borderTopColor: '#E7DFF4',
    minHeight: 44,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeGrab: { width: 36, height: 4, borderRadius: 2, backgroundColor: '#D9D0E6' },
  resend: { alignSelf: 'center', paddingVertical: 8 },
  resendText: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: '#5B21B6' },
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
    borderRadius: 16,
    borderCurve: 'continuous',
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
