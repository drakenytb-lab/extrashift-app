import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AVAILABLE_CERTIFICATES } from '../data/seedShifts';
import { formatEuro, formatShortDate, type TranslationSchema } from '../i18n';
import { theme } from '../theme/tokens';
import type { LanguageCode, Shift, WorkerProfile } from '../types';
import { hapticSuccess } from '../utils/haptics';
import { last4 } from '../utils/profileReady';
import { CompanyLogo } from './CompanyLogo';
import { PrimaryButton } from './PrimaryButton';

export interface ApplyConfirmPayload {
  note: string;
  shiftIds: string[];
  activeForHours: number;
  profilePatch?: Partial<WorkerProfile>;
}

interface ApplyModalProps {
  visible: boolean;
  shift: Shift;
  siblingShifts: Shift[];
  profile: WorkerProfile;
  needsProfile: boolean;
  language: LanguageCode;
  t: TranslationSchema;
  onClose: () => void;
  onConfirm: (payload: ApplyConfirmPayload) => void;
}

type StepId = 'about' | 'identity' | 'pay' | 'confirm';
type IdKind = 'passport' | 'id' | 'residence';

const WINDOWS = [24, 48, 168] as const;

export const ApplyModal: React.FC<ApplyModalProps> = ({
  visible,
  shift,
  siblingShifts,
  profile,
  needsProfile,
  language,
  t,
  onClose,
  onConfirm,
}) => {
  const steps = useMemo<StepId[]>(
    () => (needsProfile ? ['about', 'identity', 'pay', 'confirm'] : ['confirm']),
    [needsProfile]
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phone);
  const [city, setCity] = useState(profile.city);
  const [idKind, setIdKind] = useState<IdKind>('passport');
  const [idNumber, setIdNumber] = useState('');
  const [bsn, setBsn] = useState('');
  const [iban, setIban] = useState(profile.iban);
  const [selectedIds, setSelectedIds] = useState<string[]>([shift.id]);
  const [activeForHours, setActiveForHours] = useState<number>(48);
  const [checkedSkills, setCheckedSkills] = useState<Record<number, boolean>>({});
  const [savedSkills, setSavedSkills] = useState<string[]>(profile.certificates);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const requirements = shift.requirements[language] ?? [];

  useEffect(() => {
    if (!visible) return;
    setStepIndex(0);
    setFullName(profile.fullName);
    setPhone(profile.phone);
    setCity(profile.city);
    setIdKind('passport');
    setIdNumber('');
    setBsn('');
    setIban(profile.iban);
    setSelectedIds([shift.id]);
    setActiveForHours(48);
    setCheckedSkills({});
    setSavedSkills(profile.certificates);
    setNote('');
    setError('');
  }, [visible, profile, shift.id]);

  const step = steps[stepIndex] ?? 'confirm';
  const estTotal = shift.hourlyRate * shift.durationHours;

  const toggleShift = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  };

  const toggleSkillChip = (skill: string) => {
    setSavedSkills((prev) =>
      prev.includes(skill) ? prev.filter((item) => item !== skill) : [...prev, skill]
    );
  };

  const goNext = () => {
    setError('');
    if (step === 'about') {
      if (fullName.trim().length < 2 || phone.replace(/\D/g, '').length < 8 || city.trim().length < 2) {
        setError(t.applyModal.missingFields);
        return;
      }
    }
    if (step === 'identity') {
      const bsnDigits = bsn.replace(/\D/g, '');
      if (idNumber.trim().length < 6 || bsnDigits.length < 8 || bsnDigits.length > 9) {
        setError(t.applyModal.missingFields);
        return;
      }
    }
    if (step === 'pay') {
      if (iban.replace(/\s/g, '').length < 8) {
        setError(t.applyModal.missingFields);
        return;
      }
    }
    if (step === 'confirm') {
      const allSkills = requirements.every((_, index) => checkedSkills[index]);
      if (!allSkills || selectedIds.length === 0) {
        setError(t.applyModal.missingFields);
        return;
      }
      hapticSuccess();
      onConfirm({
        note,
        shiftIds: selectedIds,
        activeForHours,
        profilePatch: needsProfile
          ? {
              fullName: fullName.trim(),
              phone: phone.trim(),
              city: city.trim(),
              iban: iban.replace(/\s/g, '').toUpperCase(),
              idVerified: true,
              rightToWorkNl: true,
              idDocumentLast4: last4(idNumber),
              bsnLast4: last4(bsn.replace(/\D/g, '')),
              certificates: savedSkills,
            }
          : savedSkills.join('|') !== profile.certificates.join('|')
            ? { certificates: savedSkills }
            : undefined,
      });
      return;
    }
    setStepIndex((index) => Math.min(steps.length - 1, index + 1));
  };

  const windowLabel = (hours: number) => {
    if (hours === 24) return t.applyModal.window24;
    if (hours === 48) return t.applyModal.window48;
    return t.applyModal.window7;
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <Text style={styles.title}>
                {step === 'about'
                  ? t.applyModal.aboutTitle
                  : step === 'identity'
                    ? t.applyModal.identityTitle
                    : step === 'pay'
                      ? t.applyModal.payTitle
                      : shift.instantConfirm
                        ? t.applyModal.titleInstant
                        : t.applyModal.titleRequest}
              </Text>
              {steps.length > 1 && (
                <View style={styles.dotsRow}>
                  {steps.map((s, idx) => (
                    <View
                      key={s}
                      style={[
                        styles.dot,
                        idx === stepIndex
                          ? styles.dotActive
                          : idx < stepIndex
                            ? styles.dotDone
                            : undefined,
                      ]}
                    />
                  ))}
                  <Text style={styles.stepCount}>
                    {stepIndex + 1}/{steps.length}
                  </Text>
                </View>
              )}
            </View>
            <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={theme.colors.ink} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.subtitle}>
              {step === 'about'
                ? t.applyModal.aboutSub
                : step === 'identity'
                  ? t.applyModal.identitySub
                  : step === 'pay'
                    ? t.applyModal.paySub
                    : t.applyModal.subtitle}
            </Text>

            <View style={styles.summaryBox}>
              <CompanyLogo
                name={shift.companyName}
                initials={shift.companyInitials}
                color={shift.companyColor}
                size={40}
                borderRadius={12}
              />
              <View style={styles.summaryTextCol}>
                <Text style={styles.shiftTitle} numberOfLines={1}>
                  {shift.title[language]}
                </Text>
                <Text style={styles.companyLine} numberOfLines={1}>
                  {shift.companyName} · {shift.city}
                </Text>
              </View>
              <View style={styles.summaryPayCol}>
                <Text style={styles.payLine}>
                  {formatEuro(shift.hourlyRate)}
                  <Text style={styles.payUnit}>{t.common.perHour}</Text>
                </Text>
                <Text style={styles.payEst}>~{formatEuro(estTotal)}</Text>
              </View>
            </View>

            {step === 'about' && (
              <View style={styles.block}>
                <Field
                  label={t.welcomeAuth.fullNameLabel}
                  value={fullName}
                  onChange={setFullName}
                  placeholder={t.onboarding.fullNamePlaceholder}
                />
                <Field
                  label={t.applyModal.phoneLabel}
                  value={phone}
                  onChange={setPhone}
                  placeholder="+31 6 0000 0000"
                  keyboardType="phone-pad"
                />
                <Field
                  label={t.welcomeAuth.cityLabel}
                  value={city}
                  onChange={setCity}
                  placeholder={t.onboarding.cityPlaceholder}
                />
              </View>
            )}

            {step === 'identity' && (
              <View style={styles.block}>
                <View style={styles.choiceRow}>
                  {(
                    [
                      ['passport', t.applyModal.idPassport],
                      ['id', t.applyModal.idCard],
                      ['residence', t.applyModal.idResidence],
                    ] as const
                  ).map(([kind, label]) => {
                    const active = idKind === kind;
                    return (
                      <Pressable
                        key={kind}
                        onPress={() => setIdKind(kind)}
                        style={[styles.choice, active && styles.choiceActive]}
                      >
                        <Text style={[styles.choiceText, active && styles.choiceTextActive]}>
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Field
                  label={t.applyModal.idNumberLabel}
                  value={idNumber}
                  onChange={setIdNumber}
                  placeholder="NX0000000"
                  autoCapitalize="characters"
                />
                <Field
                  label={t.applyModal.bsnLabel}
                  value={bsn}
                  onChange={setBsn}
                  placeholder="000000000"
                  keyboardType="number-pad"
                />
                <View style={styles.noteCard}>
                  <Ionicons name="shield-checkmark-outline" size={18} color={theme.colors.primary} />
                  <Text style={styles.noteCardText}>{t.applyModal.identitySub}</Text>
                </View>
              </View>
            )}

            {step === 'pay' && (
              <View style={styles.block}>
                <Field
                  label={t.applyModal.ibanLabel}
                  value={iban}
                  onChange={setIban}
                  placeholder="NL00 BANK 0000 0000 00"
                  autoCapitalize="characters"
                />
                <View style={styles.noteCard}>
                  <Ionicons name="information-circle-outline" size={18} color={theme.colors.primary} />
                  <Text style={styles.noteCardText}>{t.shiftDetail.paidByCompany}</Text>
                </View>
              </View>
            )}

            {step === 'confirm' && (
              <View style={styles.block}>
                <Text style={styles.sectionLabel}>{t.applyModal.datesTitle}</Text>
                {siblingShifts.map((item) => {
                  const active = selectedIds.includes(item.id);
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => toggleShift(item.id)}
                      style={[styles.dateRow, active && styles.dateRowActive]}
                    >
                      <Ionicons
                        name={active ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={active ? theme.colors.primary : theme.colors.inkMuted}
                      />
                      <Text style={styles.dateText}>
                        {formatShortDate(item.dateISO, language)} · {item.startTime}–{item.endTime}
                      </Text>
                      <Text style={styles.dateSpots}>
                        {item.spotsLeft} {t.common.spotsLeft}
                      </Text>
                    </Pressable>
                  );
                })}

                <Text style={styles.sectionLabel}>{t.applyModal.windowTitle}</Text>
                <View style={styles.choiceRow}>
                  {WINDOWS.map((hours) => {
                    const active = activeForHours === hours;
                    return (
                      <Pressable
                        key={hours}
                        onPress={() => setActiveForHours(hours)}
                        style={[styles.choice, active && styles.choiceActive]}
                      >
                        <Text style={[styles.choiceText, active && styles.choiceTextActive]}>
                          {windowLabel(hours)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.sectionLabel}>{t.applyModal.skillsTitle}</Text>
                <Text style={styles.skillsHint}>{t.applyModal.skillsHint}</Text>
                {requirements.map((req, index) => {
                  const active = Boolean(checkedSkills[index]);
                  return (
                    <Pressable
                      key={`${req}-${index}`}
                      onPress={() =>
                        setCheckedSkills((prev) => ({ ...prev, [index]: !prev[index] }))
                      }
                      style={styles.checkRow}
                    >
                      <Ionicons
                        name={active ? 'checkbox' : 'square-outline'}
                        size={22}
                        color={active ? theme.colors.primary : theme.colors.inkMuted}
                      />
                      <Text style={styles.checkText}>{req}</Text>
                    </Pressable>
                  );
                })}

                <Text style={styles.sectionLabel}>{t.profile.certificatesSection}</Text>
                <View style={styles.skillWrap}>
                  {AVAILABLE_CERTIFICATES.map((skill) => {
                    const active = savedSkills.includes(skill);
                    return (
                      <Pressable
                        key={skill}
                        onPress={() => toggleSkillChip(skill)}
                        style={[styles.skillChip, active && styles.skillChipActive]}
                      >
                        <Text style={[styles.skillChipText, active && styles.skillChipTextActive]}>
                          {skill}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.sectionLabel}>{t.applyModal.noteLabel}</Text>
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder={t.applyModal.notePlaceholder}
                  placeholderTextColor={theme.colors.inkMuted}
                  style={styles.noteInput}
                  multiline
                />
              </View>
            )}

            {error ? <Text style={styles.error}>{error}</Text> : null}
            <View style={styles.scrollPad} />
          </ScrollView>

          <View style={styles.footer}>
            {stepIndex > 0 ? (
              <PrimaryButton
                label={t.common.back}
                variant="outline"
                onPress={() => {
                  setError('');
                  setStepIndex((index) => Math.max(0, index - 1));
                }}
                style={styles.footerBtn}
              />
            ) : null}
            <PrimaryButton
              label={
                step === 'confirm'
                  ? shift.instantConfirm
                    ? t.applyModal.confirmInstant
                    : t.applyModal.sendRequest
                  : t.applyModal.next
              }
              onPress={goNext}
              icon={step === 'confirm' ? 'checkmark-circle-outline' : 'arrow-forward'}
              style={styles.footerBtn}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const Field: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'phone-pad' | 'number-pad';
  autoCapitalize?: 'none' | 'words' | 'characters';
}> = ({ label, value, onChange, placeholder, keyboardType = 'default', autoCapitalize = 'words' }) => (
  <View style={styles.field}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={theme.colors.inkMuted}
      keyboardType={keyboardType}
      autoCapitalize={autoCapitalize}
      autoCorrect={false}
      style={styles.input}
    />
  </View>
);

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.48)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingBottom: 18,
    maxHeight: '92%',
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.border,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerCopy: { flex: 1, gap: 6 },
  title: { fontSize: 20, fontFamily: 'PlusJakartaSans_800ExtraBold', color: theme.colors.ink, letterSpacing: -0.3 },
  dotsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: {
    width: 8,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.border,
  },
  dotDone: {
    backgroundColor: theme.colors.primaryBright,
  },
  dotActive: {
    width: 22,
    backgroundColor: theme.colors.primary,
  },
  stepCount: { fontSize: 11, fontFamily: 'PlusJakartaSans_800ExtraBold', color: theme.colors.primary, marginLeft: 4 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { marginTop: 8 },
  subtitle: { fontSize: 13, lineHeight: 19, color: theme.colors.inkSecondary, marginBottom: 12 },
  summaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: theme.colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
    marginBottom: 14,
  },
  summaryTextCol: { flex: 1 },
  shiftTitle: { fontSize: 15, fontFamily: 'PlusJakartaSans_800ExtraBold', color: theme.colors.ink },
  companyLine: { fontSize: 12, fontFamily: 'PlusJakartaSans_600SemiBold', color: theme.colors.inkSecondary, marginTop: 2 },
  summaryPayCol: { alignItems: 'flex-end' },
  payLine: { fontSize: 17, fontFamily: 'PlusJakartaSans_800ExtraBold', color: theme.colors.ink },
  payUnit: { fontSize: 11, fontFamily: 'PlusJakartaSans_700Bold', color: theme.colors.primary },
  payEst: { fontSize: 11, fontFamily: 'PlusJakartaSans_600SemiBold', color: theme.colors.inkMuted, marginTop: 1 },
  block: { gap: 10 },
  field: { gap: 5 },
  fieldLabel: { fontSize: 12, fontFamily: 'PlusJakartaSans_800ExtraBold', color: theme.colors.inkNav },
  input: {
    backgroundColor: theme.colors.formSurface,
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.ink,
  },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: {
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  choiceActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  choiceText: { fontSize: 13, fontFamily: 'PlusJakartaSans_700Bold', color: theme.colors.ink },
  choiceTextActive: { color: theme.colors.white },
  noteCard: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    backgroundColor: theme.colors.secondarySurface,
    borderRadius: 14,
    padding: 12,
  },
  noteCardText: { flex: 1, fontSize: 12, lineHeight: 18, color: theme.colors.primaryDark, fontFamily: 'PlusJakartaSans_600SemiBold' },
  sectionLabel: {
    marginTop: 6,
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  dateRowActive: {
    borderColor: theme.colors.primaryBorder,
    backgroundColor: theme.colors.secondarySurface,
  },
  dateText: { flex: 1, fontSize: 13, fontFamily: 'PlusJakartaSans_700Bold', color: theme.colors.ink },
  dateSpots: { fontSize: 11, fontFamily: 'PlusJakartaSans_700Bold', color: theme.colors.inkMuted },
  skillsHint: { fontSize: 12, lineHeight: 16, color: theme.colors.inkSecondary },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  checkText: { flex: 1, fontSize: 13, fontFamily: 'PlusJakartaSans_600SemiBold', color: theme.colors.ink, lineHeight: 18 },
  skillWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillChip: {
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 11,
    paddingVertical: 7,
    backgroundColor: theme.colors.surface,
  },
  skillChipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  skillChipText: { fontSize: 12, fontFamily: 'PlusJakartaSans_700Bold', color: theme.colors.ink },
  skillChipTextActive: { color: theme.colors.white },
  noteInput: {
    backgroundColor: theme.colors.formSurface,
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    borderRadius: 14,
    padding: 12,
    minHeight: 68,
    fontSize: 14,
    color: theme.colors.ink,
    textAlignVertical: 'top',
  },
  error: { marginTop: 8, color: theme.colors.danger, fontSize: 12, fontFamily: 'PlusJakartaSans_700Bold' },
  scrollPad: { height: 8 },
  footer: { flexDirection: 'row', gap: 10, paddingTop: 10 },
  footerBtn: { flex: 1 },
});
