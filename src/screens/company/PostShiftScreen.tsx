import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { brandConfig } from '../../config/brand';
import { DUTCH_STATUTORY_MINIMUM_HOURLY_WAGE, meetsMinimumWage } from '../../config/wage';
import { initialsFromName } from '../../lib/companyMark';
import { geocodeAddress } from '../../lib/geocode';
import { companyOwnsShift } from '../../lib/ownership';
import {
  ALL_SECTORS,
  SHIFT_REQUIREMENT_PRESETS,
  getUpcomingDates,
} from '../../data/seedShifts';
import { SECTOR_DEFAULT_PHOTO, SHIFT_PHOTOS } from '../../data/shiftPhotos';
import { formatEuro, formatShortWeekday, interpolate, parseLocalISODate } from '../../i18n';
import { useApp } from '../../state/AppContext';
import { CompanyLogo } from '../../components/CompanyLogo';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SECTOR_ICONS } from '../../components/SectorChips';
import type { CompanyTabParamList } from '../../navigation/types';
import { theme } from '../../theme/tokens';
import type { SectorId, ShiftPhotoKey, TimeOfDay, WorkMode } from '../../types';
import { showAlert } from '../../utils/alerts';
import { hapticSelection, hapticSuccess } from '../../utils/haptics';
import { pickLibraryImage } from '../../utils/pickImage';

const TIME_PRESETS: Array<{
  key: string;
  label: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  breakMinutes: number;
  timeOfDay: TimeOfDay;
}> = [
  {
    key: 'day',
    label: '08:00–16:30 (8h)',
    startTime: '08:00',
    endTime: '16:30',
    durationHours: 8,
    breakMinutes: 30,
    timeOfDay: 'morning',
  },
  {
    key: 'afternoon',
    label: '14:00–22:00 (7.5h)',
    startTime: '14:00',
    endTime: '22:00',
    durationHours: 7.5,
    breakMinutes: 30,
    timeOfDay: 'afternoon',
  },
  {
    key: 'evening',
    label: '17:30–22:00 (4.5h)',
    startTime: '17:30',
    endTime: '22:00',
    durationHours: 4.5,
    breakMinutes: 0,
    timeOfDay: 'evening',
  },
  {
    key: 'night',
    label: '22:30–06:30 (7.5h)',
    startTime: '22:30',
    endTime: '06:30',
    durationHours: 7.5,
    breakMinutes: 30,
    timeOfDay: 'night',
  },
];

const PHOTO_KEYS = Object.keys(SHIFT_PHOTOS) as ShiftPhotoKey[];

function hoursBetween(start: string, end: string): number {
  const parse = (value: string) => {
    const [h, m] = value.split(':').map(Number);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
    return h * 60 + m;
  };
  const startMin = parse(start);
  const endMin = parse(end);
  if (startMin == null || endMin == null) return 0;
  let diff = endMin - startMin;
  if (diff <= 0) diff += 24 * 60;
  return Math.round((diff / 60) * 10) / 10;
}

const QUICK_TEMPLATES: Array<{
  label: string;
  sector: SectorId;
  photoKey: ShiftPhotoKey;
  title: string;
  rate: number;
  spots: number;
  dutchRequired: boolean;
  requirements: string[];
  summary: string;
}> = [
  {
    label: '🍽️ Kitchen',
    sector: 'hospitality',
    photoKey: 'hospitality_kitchen',
    title: 'Kitchen service',
    rate: 16,
    spots: 2,
    dutchRequired: false,
    requirements: ['Closed shoes', 'Able to stand for the full shift'],
    summary: 'Prep, plating and a clean station during service. The restaurant pays you directly.',
  },
  {
    label: '🏨 Hotel',
    sector: 'hospitality',
    photoKey: 'hotel',
    title: 'Hotel housekeeping',
    rate: 16.5,
    spots: 3,
    dutchRequired: false,
    requirements: ['Comfortable shoes', 'Reliable punctuality'],
    summary: 'Reset rooms to the hotel standard. The hotel hires and pays you directly.',
  },
  {
    label: '📦 Warehouse',
    sector: 'logistics',
    photoKey: 'parcel_warehouse',
    title: 'Warehouse order picker',
    rate: 17,
    spots: 4,
    dutchRequired: false,
    requirements: ['Safety shoes (S3)', 'Valid ID'],
    summary: 'Pick and stage orders in the warehouse. The company pays you directly.',
  },
  {
    label: '🚜 Forklift',
    sector: 'logistics',
    photoKey: 'ept_forklift',
    title: 'Forklift / heftruck driver',
    rate: 19,
    spots: 1,
    dutchRequired: false,
    requirements: ['EPT or forklift certificate', 'Safety shoes (S3)'],
    summary: 'Move pallets between the dock and the aisles. Certificate required.',
  },
];

const FLOOR_LANG_CODES = ['EN', 'NL', 'RO', 'HU', 'PL'];

export const PostShiftScreen: React.FC = () => {
  const tabNav = useNavigation<BottomTabNavigationProp<CompanyTabParamList>>();
  const route = useRoute<RouteProp<CompanyTabParamList, 'PostShift'>>();
  const { state, t, publishCompanyShift, updateCompanyShift } = useApp();
  const editingShift = state.shifts.find(
    (item) => item.id === route.params?.shiftId && companyOwnsShift(item, state)
  );

  const upcomingDates = useMemo(() => getUpcomingDates(7), []);
  const [sector, setSector] = useState<SectorId>('logistics');
  const [photoKey, setPhotoKey] = useState<ShiftPhotoKey>('parcel_warehouse');
  const [customPhotoUri, setCustomPhotoUri] = useState<string | undefined>(
    state.companyProfile.coverPhotoUri
  );
  const [title, setTitle] = useState('Kitchen service');
  const [city, setCity] = useState(state.companyProfile.city);
  const [address, setAddress] = useState(state.companyProfile.address);
  const [clientName, setClientName] = useState('');
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [dateISO, setDateISO] = useState(upcomingDates[0]);
  const [timePresetKey, setTimePresetKey] = useState('day');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [urgent, setUrgent] = useState(false);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [pinNote, setPinNote] = useState('');
  const [hourlyRate, setHourlyRate] = useState(16);
  const [spotsTotal, setSpotsTotal] = useState(4);
  const [workMode, setWorkMode] = useState<WorkMode>('flex');
  const [directPayEligible, setDirectPayEligible] = useState(true);
  const [instantConfirm, setInstantConfirm] = useState(true);
  const [dutchRequired, setDutchRequired] = useState(false);
  const [requirements, setRequirements] = useState<string[]>([
    'Safety shoes (S3)',
    'Valid ID / BSN',
  ]);
  const [customReq, setCustomReq] = useState('');
  const [acceptedLanguages, setAcceptedLanguages] = useState<string[]>(['EN', 'NL', 'PL']);
  const [summary, setSummary] = useState(
    'Prep, plating and a clean station during service. The company pays you directly.'
  );

  const selectedTime =
    TIME_PRESETS.find((p) => p.key === timePresetKey) ?? TIME_PRESETS[0];
  const durationHours = hoursBetween(startTime, endTime) || selectedTime.durationHours;

  const perWorkerEst = Number((hourlyRate * durationHours).toFixed(2));
  const platformFeeEst = Number(
    (brandConfig.platformFeePerHour * durationHours).toFixed(2)
  );
  const companyTotalPerWorker = Number((perWorkerEst + platformFeeEst).toFixed(2));
  const totalMaxEst = Number((companyTotalPerWorker * spotsTotal).toFixed(2));

  const toggleLanguage = (code: string) => {
    setAcceptedLanguages((prev) =>
      prev.includes(code)
        ? prev.length > 1
          ? prev.filter((c) => c !== code)
          : prev
        : [...prev, code]
    );
  };

  const toggleRequirement = (req: string) => {
    setRequirements((prev) =>
      prev.includes(req) ? prev.filter((r) => r !== req) : [...prev, req]
    );
  };

  const addCustomRequirement = () => {
    const clean = customReq.trim();
    if (!clean) return;
    if (!requirements.includes(clean)) {
      setRequirements((prev) => [...prev, clean]);
    }
    setCustomReq('');
  };

  const handleToggleDutchRequired = (val: boolean) => {
    setDutchRequired(val);
    if (val && !acceptedLanguages.includes('NL')) {
      setAcceptedLanguages((prev) => ['NL', ...prev]);
    }
  };

  const applyTemplate = (tpl: (typeof QUICK_TEMPLATES)[number]) => {
    hapticSelection();
    setSector(tpl.sector);
    setPhotoKey(tpl.photoKey);
    setCustomPhotoUri(undefined);
    setTitle(tpl.title);
    setHourlyRate(tpl.rate);
    setSpotsTotal(tpl.spots);
    setDutchRequired(tpl.dutchRequired);
    setRequirements(tpl.requirements);
    setSummary(tpl.summary);
    setStartTime('09:00');
    setEndTime('17:00');
    if (tpl.dutchRequired) {
      setAcceptedLanguages(['NL', 'EN']);
    }
  };

  const handlePickShiftPhoto = async () => {
    const uri = await pickLibraryImage(
      [16, 9],
      0.85,
      t.profile.photoPermissionTitle,
      t.profile.photoPermissionBody
    );
    if (uri) {
      hapticSuccess();
      setCustomPhotoUri(uri);
    }
  };

  const hydratedId = useRef<string | null>(null);
  useEffect(() => {
    if (!editingShift) {
      hydratedId.current = null;
      return;
    }
    if (hydratedId.current === editingShift.id) return;
    hydratedId.current = editingShift.id;
    setSector(editingShift.sector);
    setPhotoKey(editingShift.photoKey);
    setCustomPhotoUri(editingShift.customPhotoUri);
    setTitle(editingShift.title.en);
    setCity(editingShift.city);
    setAddress(editingShift.address);
    setClientName(editingShift.clientName ?? '');
    setRightsConfirmed(true);
    setDateISO(editingShift.dateISO);
    setStartTime(editingShift.startTime);
    setEndTime(editingShift.endTime);
    setUrgent(Boolean(editingShift.urgent));
    setHourlyRate(editingShift.hourlyRate);
    setSpotsTotal(editingShift.spotsTotal);
    setWorkMode(editingShift.workMode);
    setDirectPayEligible(editingShift.directPayEligible);
    setInstantConfirm(editingShift.instantConfirm);
    setDutchRequired(editingShift.dutchRequired);
    setAcceptedLanguages(editingShift.acceptedLanguages);
    setSummary(editingShift.summary.en);
    if (editingShift.latitude != null && editingShift.longitude != null) {
      setPin({ lat: editingShift.latitude, lng: editingShift.longitude });
    }
  }, [editingShift]);

  useEffect(() => {
    const query = `${address.trim()}, ${city.trim()}, Netherlands`;
    if (address.trim().length < 4) {
      setPin(null);
      setPinNote('');
      return;
    }
    let cancel = false;
    const timer = setTimeout(() => {
      void geocodeAddress(query).then((point) => {
        if (cancel) return;
        setPin(point);
        setPinNote(point ? t.market.addressPin : t.market.addressPinMissing);
      });
    }, 1100);
    return () => {
      cancel = true;
      clearTimeout(timer);
    };
  }, [address, city, t.market.addressPin, t.market.addressPinMissing]);

  const handlePublish = async () => {
    if (!rightsConfirmed) {
      showAlert(t.postShift.title, t.postShift.rightsRequired);
      return;
    }
    if (!meetsMinimumWage(hourlyRate) || durationHours <= 0) {
      showAlert(
        t.postShift.title,
        interpolate(t.market.minWageError, { wage: DUTCH_STATUTORY_MINIMUM_HOURLY_WAGE.toFixed(2) })
      );
      return;
    }
    const located = pin ?? (await geocodeAddress(`${address.trim()}, ${city.trim()}, Netherlands`));
    const draft = {
      sector,
      title,
      summary,
      city,
      address,
      dateISO,
      startTime,
      endTime,
      durationHours,
      breakMinutes: selectedTime.breakMinutes,
      timeOfDay: selectedTime.timeOfDay,
      hourlyRate,
      spotsTotal,
      workMode,
      directPayEligible,
      instantConfirm,
      dutchRequired,
      requirements,
      photoKey,
      customPhotoUri,
      acceptedLanguages,
      urgent: urgent && dateISO === upcomingDates[0],
      latitude: located?.lat ?? null,
      longitude: located?.lng ?? null,
      clientName: clientName.trim() || undefined,
    };
    const created = editingShift
      ? updateCompanyShift(editingShift.id, draft)
      : publishCompanyShift(draft);
    if (!created) {
      if (editingShift?.urgent && hourlyRate + 1e-9 < editingShift.hourlyRate) {
        showAlert(t.market.cannotLower, t.market.cannotLower);
        return;
      }
      showAlert(
        t.postShift.title,
        interpolate(t.market.minWageError, { wage: DUTCH_STATUTORY_MINIMUM_HOURLY_WAGE.toFixed(2) })
      );
      return;
    }
    hapticSuccess();

    const titleText = editingShift ? t.postShift.savedTitle : t.postShift.publishedTitle;
    const bodyText = editingShift ? t.postShift.savedBody : t.postShift.publishedBody;
    showAlert(titleText, bodyText, () => tabNav.navigate('CompanyDashboard'));
  };

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Text style={styles.screenTitle}>{editingShift ? t.companyDashboard.editShift : t.postShift.title}</Text>
            <Text style={styles.subtitle}>{editingShift ? t.postShift.editBanner : t.postShift.subtitle}</Text>
          </View>
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Quick Templates */}
          <Text style={styles.sectionLabel}>{t.postShift.quickTemplates}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalGap}
          >
            {QUICK_TEMPLATES.map((tpl) => (
              <Pressable
                key={tpl.title}
                onPress={() => applyTemplate(tpl)}
                style={styles.templateChip}
              >
                <Text style={styles.templateText}>{tpl.label}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Sector */}
          <Text style={styles.sectionLabel}>{t.postShift.sectorLabel}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalGap}
          >
            {ALL_SECTORS.map((item) => {
              const active = sector === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => {
                    setSector(item);
                    setPhotoKey(SECTOR_DEFAULT_PHOTO[item]);
                    setCustomPhotoUri(undefined);
                  }}
                  style={[styles.sectorChip, active && styles.chipActive]}
                >
                  <Ionicons
                    name={SECTOR_ICONS[item]}
                    size={14}
                    color={active ? theme.colors.white : theme.colors.primary}
                  />
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {t.sectors[item]}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Shift Cover Photo Preview + Picker */}
          <Text style={styles.sectionLabel}>{t.postShift.photoPreviewLabel}</Text>
          <View style={styles.photoPreviewBox}>
            <Image
              source={customPhotoUri ? { uri: customPhotoUri } : SHIFT_PHOTOS[photoKey]}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
            />
            <LinearGradient
              colors={['transparent', 'rgba(6,26,53,0.34)']}
              locations={[0.5, 1]}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.previewOverlay}>
              <View style={styles.previewRibbon}>
                <CompanyLogo
                  name={state.companyProfile.companyName}
                  initials={initialsFromName(state.companyProfile.companyName)}
                  logoUri={state.companyProfile.logoUri}
                  color={theme.colors.primary}
                  size={24}
                  borderRadius={7}
                  borderWidth={0}
                />
                <Text style={styles.previewRibbonText} numberOfLines={1}>
                  {clientName.trim() || state.companyProfile.companyName}
                </Text>
                <Ionicons name="checkmark-circle" size={13} color={theme.colors.primary} />
              </View>
            </View>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalGap}
          >
            <Pressable
              onPress={handlePickShiftPhoto}
              style={[styles.uploadThumbBtn, Boolean(customPhotoUri) && styles.photoThumbActive]}
            >
              <Ionicons name="cloud-upload-outline" size={16} color={theme.colors.primary} />
              <Text style={styles.uploadThumbText}>{t.postShift.uploadCustomPhoto}</Text>
            </Pressable>

            {PHOTO_KEYS.map((key) => {
              const active = !customPhotoUri && photoKey === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => {
                    setCustomPhotoUri(undefined);
                    setPhotoKey(key);
                  }}
                  style={[styles.photoThumbBtn, active && styles.photoThumbActive]}
                >
                  <Image
                    source={SHIFT_PHOTOS[key]}
                    style={StyleSheet.absoluteFill}
                    resizeMode="cover"
                  />
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Role Title & Location */}
          <Text style={styles.sectionLabel}>{t.postShift.shiftTitleLabel}</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={t.postShift.shiftTitlePlaceholder}
            placeholderTextColor={theme.colors.inkMuted}
            style={styles.input}
          />

          <View style={styles.twoCol}>
            <View style={styles.flex1}>
              <Text style={styles.sectionLabel}>{t.postShift.cityLabel}</Text>
              <TextInput value={city} onChangeText={setCity} style={styles.input} />
            </View>
            <View style={styles.flex15}>
              <Text style={styles.sectionLabel}>{t.postShift.addressLabel}</Text>
              <TextInput value={address} onChangeText={setAddress} style={styles.input} />
              {pinNote ? <Text style={styles.feeHint}>{pinNote}</Text> : null}
            </View>
          </View>

          <Text style={styles.sectionLabel}>{t.postShift.clientLabel}</Text>
          <TextInput
            value={clientName}
            onChangeText={setClientName}
            placeholder={t.postShift.clientPlaceholder}
            placeholderTextColor={theme.colors.inkMuted}
            style={styles.input}
          />
          <Text style={styles.feeHint}>{t.postShift.clientHint}</Text>

          <Pressable
            onPress={() => setRightsConfirmed((value) => !value)}
            style={styles.rightsRow}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: rightsConfirmed }}
          >
            <Ionicons
              name={rightsConfirmed ? 'checkbox' : 'square-outline'}
              size={22}
              color={rightsConfirmed ? theme.colors.primary : theme.colors.inkMuted}
            />
            <Text style={styles.rightsText}>{t.postShift.rightsConfirm}</Text>
          </Pressable>

          {/* Date Selector */}
          <Text style={styles.sectionLabel}>{t.postShift.dateLabel}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalGap}
          >
            {upcomingDates.map((dIso) => {
              const active = dateISO === dIso;
              const day = parseLocalISODate(dIso).getDate();
              const wk = formatShortWeekday(dIso, state.language);
              return (
                <Pressable
                  key={dIso}
                  onPress={() => setDateISO(dIso)}
                  style={[styles.dateChip, active && styles.chipActive]}
                >
                  <Text style={[styles.dateWk, active && styles.chipTextActive]}>{wk}</Text>
                  <Text style={[styles.dateDay, active && styles.chipTextActive]}>{day}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.steppersRow}>
            <View style={styles.stepperCard}>
              <Text style={styles.stepperLabel}>Start</Text>
              <TextInput
                value={startTime}
                onChangeText={setStartTime}
                placeholder="09:00"
                style={styles.input}
                autoCapitalize="none"
              />
            </View>
            <View style={styles.stepperCard}>
              <Text style={styles.stepperLabel}>End</Text>
              <TextInput
                value={endTime}
                onChangeText={setEndTime}
                placeholder="17:00"
                style={styles.input}
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={styles.toggleRow}>
            <View style={styles.toggleCopy}>
              <Text style={styles.toggleTitle}>{t.market.urgentToggle}</Text>
              <Text style={styles.toggleSub}>{t.market.urgentHint}</Text>
            </View>
            <Switch
              value={urgent && dateISO === upcomingDates[0]}
              onValueChange={(value) => {
                setUrgent(value);
                if (value) setDateISO(upcomingDates[0]);
              }}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
            />
          </View>
          <Text style={styles.feeHint}>
            {interpolate(t.market.minWageError, {
              wage: DUTCH_STATUTORY_MINIMUM_HOURLY_WAGE.toFixed(2).replace('.', ','),
            })}
          </Text>

          {/* Time Preset */}
          <Text style={styles.sectionLabel}>{t.postShift.timePresetLabel}</Text>
          <View style={styles.wrapRow}>
            {TIME_PRESETS.map((preset) => {
              const active = timePresetKey === preset.key;
              return (
                <Pressable
                  key={preset.key}
                  onPress={() => {
                    setTimePresetKey(preset.key);
                    setStartTime(preset.startTime);
                    setEndTime(preset.endTime);
                  }}
                  style={[styles.optionChip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {preset.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Hourly Rate & Spots Steppers */}
          <View style={styles.steppersRow}>
            <View style={styles.stepperCard}>
              <Text style={styles.stepperLabel}>{t.postShift.hourlyRateLabel}</Text>
              <View style={styles.stepperControls}>
                <Pressable
                  onPress={() =>
                    setHourlyRate((r) =>
                      Math.max(DUTCH_STATUTORY_MINIMUM_HOURLY_WAGE, Number((r - 0.5).toFixed(2)))
                    )
                  }
                  style={styles.stepBtn}
                >
                  <Ionicons name="remove" size={18} color={theme.colors.navy} />
                </Pressable>
                <Text style={styles.stepValue}>{formatEuro(hourlyRate)}</Text>
                <Pressable
                  onPress={() => setHourlyRate((r) => Math.min(35, Number((r + 0.5).toFixed(2))))}
                  style={styles.stepBtn}
                >
                  <Ionicons name="add" size={18} color={theme.colors.navy} />
                </Pressable>
              </View>
            </View>

            <View style={styles.stepperCard}>
              <Text style={styles.stepperLabel}>{t.postShift.spotsLabel}</Text>
              <View style={styles.stepperControls}>
                <Pressable
                  onPress={() => setSpotsTotal((s) => Math.max(1, s - 1))}
                  style={styles.stepBtn}
                >
                  <Ionicons name="remove" size={18} color={theme.colors.navy} />
                </Pressable>
                <Text style={styles.stepValue}>{spotsTotal}</Text>
                <Pressable
                  onPress={() => setSpotsTotal((s) => Math.min(15, s + 1))}
                  style={styles.stepBtn}
                >
                  <Ionicons name="add" size={18} color={theme.colors.navy} />
                </Pressable>
              </View>
            </View>
          </View>

          {/* Work Mode & Languages */}
          <Text style={styles.sectionLabel}>{t.postShift.workModeLabel}</Text>
          <View style={styles.wrapRow}>
            {(
              [
                { key: 'flex', label: t.onboarding.flexModeTitle },
                { key: 'direct', label: t.onboarding.directModeTitle },
              ] as const
            ).map((opt) => {
              const active = workMode === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => setWorkMode(opt.key)}
                  style={[styles.optionChip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionLabel}>{t.postShift.languagesLabel}</Text>
          <View style={styles.wrapRow}>
            {FLOOR_LANG_CODES.map((code) => {
              const active = acceptedLanguages.includes(code);
              return (
                <Pressable
                  key={code}
                  onPress={() => toggleLanguage(code)}
                  style={[styles.langChip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {code}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Toggles */}
          <View style={styles.togglesCard}>
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>{t.postShift.dutchRequiredToggle}</Text>
              <Switch
                value={dutchRequired}
                onValueChange={handleToggleDutchRequired}
                trackColor={{ false: theme.colors.border, true: '#d97706' }}
                thumbColor={theme.colors.white}
              />
            </View>
            <View style={styles.toggleDivider} />
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>{t.postShift.directPayToggle}</Text>
              <Switch
                value={directPayEligible}
                onValueChange={setDirectPayEligible}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                thumbColor={theme.colors.white}
              />
            </View>
            <View style={styles.toggleDivider} />
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>{t.postShift.instantBookToggle}</Text>
              <Switch
                value={instantConfirm}
                onValueChange={setInstantConfirm}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                thumbColor={theme.colors.white}
              />
            </View>
          </View>

          {/* Shift Requirements Presets & Custom Input */}
          <Text style={styles.sectionLabel}>{t.postShift.requirementsLabel}</Text>
          <View style={styles.wrapRow}>
            {Array.from(new Set([...SHIFT_REQUIREMENT_PRESETS, ...requirements])).map((req) => {
              const active = requirements.includes(req);
              return (
                <Pressable
                  key={req}
                  onPress={() => toggleRequirement(req)}
                  style={[styles.reqChip, active && styles.reqChipActive]}
                >
                  <Ionicons
                    name={active ? 'checkmark-circle' : 'add-circle-outline'}
                    size={14}
                    color={active ? theme.colors.white : theme.colors.primary}
                  />
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {req}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.customReqRow}>
            <TextInput
              value={customReq}
              onChangeText={setCustomReq}
              placeholder={t.postShift.requirementsPlaceholder}
              placeholderTextColor={theme.colors.inkMuted}
              style={[styles.input, styles.flex1]}
              returnKeyType="done"
              onSubmitEditing={addCustomRequirement}
            />
            <Pressable onPress={addCustomRequirement} style={styles.addReqBtn}>
              <Ionicons name="add" size={20} color={theme.colors.white} />
            </Pressable>
          </View>

          {/* Summary */}
          <Text style={styles.sectionLabel}>{t.postShift.summaryLabel}</Text>
          <TextInput
            value={summary}
            onChangeText={setSummary}
            placeholder={t.postShift.summaryPlaceholder}
            placeholderTextColor={theme.colors.inkMuted}
            multiline
            numberOfLines={3}
            style={[styles.input, styles.textArea]}
          />

          {/* Live Cost Estimate Card */}
          <LinearGradient
            colors={theme.gradients.brand}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.costCard}
          >
            <Text style={styles.costTitle}>{t.postShift.costCardTitle}</Text>
            <View style={styles.costRow}>
              <Text style={styles.costLabel}>{t.postShift.workerPayLabel}</Text>
              <Text style={styles.costValue}>{formatEuro(perWorkerEst)}</Text>
            </View>
            <View style={styles.costRow}>
              <Text style={styles.costLabel}>{t.postShift.platformFeeLabel}</Text>
              <Text style={styles.costValue}>{formatEuro(platformFeeEst)}</Text>
            </View>
            <View style={styles.costRow}>
              <Text style={styles.costLabel}>{t.postShift.companyTotalLabel}</Text>
              <Text style={styles.costValue}>{formatEuro(companyTotalPerWorker)}</Text>
            </View>
            <View style={styles.costRow}>
              <Text style={styles.costLabel}>
                {interpolate(t.postShift.totalMaxEst, { spots: spotsTotal })}
              </Text>
              <Text style={styles.costTotal}>{formatEuro(totalMaxEst)}</Text>
            </View>
            <Text style={styles.costNote}>{t.postShift.platformFeeNote}</Text>
          </LinearGradient>

          <PrimaryButton
            label={editingShift ? t.postShift.saveCta : t.postShift.publishCta}
            icon="rocket-outline"
            onPress={handlePublish}
            style={styles.publishBtn}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerLeft: {
    flex: 1,
  },
  screenTitle: {
    fontSize: 22,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.navy,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 12,
    color: theme.colors.inkSecondary,
    marginTop: 2,
  },
  flex: {
    flex: 1,
  },
  flex1: {
    flex: 1,
  },
  flex15: {
    flex: 1.5,
  },
  scrollContent: {
    padding: theme.spacing.lg,
    paddingBottom: 130,
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.inkSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginTop: 14,
    marginBottom: 8,
  },
  horizontalGap: {
    gap: 8,
  },
  templateChip: {
    backgroundColor: theme.colors.secondarySurface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  templateText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primaryDark,
  },
  sectorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dateChip: {
    width: 52,
    height: 54,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateWk: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkMuted,
  },
  dateDay: {
    fontSize: 16,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  langChip: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primaryBorder,
  },
  chipText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  chipTextActive: {
    color: theme.colors.white,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    borderRadius: theme.radius.input,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.ink,
  },
  textArea: {
    minHeight: 74,
    textAlignVertical: 'top',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  steppersRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  stepperCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 15,
    padding: 12,
  },
  stepperLabel: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.inkSecondary,
    marginBottom: 8,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: theme.colors.secondarySurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    fontSize: 16,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.navy,
  },
  togglesCard: {
    marginTop: 14,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 15,
    paddingHorizontal: 14,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    gap: 12,
  },
  toggleCopy: { flex: 1, gap: 2 },
  toggleTitle: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  toggleSub: {
    fontSize: 12,
    lineHeight: 16,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: theme.colors.inkMuted,
  },
  feeHint: {
    fontSize: 12,
    color: theme.colors.inkMuted,
    fontFamily: 'PlusJakartaSans_500Medium',
    marginBottom: 8,
  },
  rightsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 4,
    marginBottom: 16,
  },
  rightsText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.ink,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  toggleLabel: {
    flex: 1,
    paddingRight: 10,
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  photoPreviewBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 8,
    backgroundColor: theme.colors.navy,
  },
  previewOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    padding: 10,
    justifyContent: 'flex-end',
  },
  previewRibbon: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 4,
    maxWidth: '85%',
    shadowColor: '#1F1F26',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 5,
    elevation: 3,
  },
  previewRibbonText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.navy,
    flexShrink: 1,
  },
  uploadThumbBtn: {
    height: 45,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: theme.colors.secondarySurface,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  uploadThumbText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.primaryDark,
  },
  photoThumbBtn: {
    width: 80,
    height: 45,
    position: 'relative',
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  photoThumbActive: {
    borderColor: theme.colors.primary,
  },
  reqChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  reqChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  customReqRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  addReqBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleDivider: {
    height: 1,
    backgroundColor: theme.colors.mutedSurface,
  },
  costCard: {
    marginTop: 18,
    borderRadius: 22,
    padding: 18,
    gap: 7,
    ...theme.shadow.floating,
  },
  costTitle: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.white,
    marginBottom: 4,
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  costLabel: {
    fontSize: 13,
    color: theme.colors.onDarkSubtle,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  costValue: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.white,
  },
  costTotal: {
    fontSize: 20,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.white,
  },
  costNote: {
    fontSize: 12,
    lineHeight: 17,
    color: theme.colors.onDarkSubtle,
    marginTop: 4,
  },
  publishBtn: {
    marginTop: 16,
  },
});
