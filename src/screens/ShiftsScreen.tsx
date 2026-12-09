import React, { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { calculateDistanceKm } from '../data/dutchCities';
import { toLocalISODate } from '../data/seedShifts';
import { interpolate } from '../i18n';
import { useApp } from '../state/AppContext';
import { DateStrip } from '../components/DateStrip';
import { EmptyState } from '../components/EmptyState';
import { ExtraShiftLogo } from '../components/ExtraShiftLogo';
import { FilterModal } from '../components/FilterModal';
import { LanguageButton } from '../components/LanguageButton';
import { LanguagePickerModal } from '../components/LanguagePickerModal';
import { LocationRadiusModal } from '../components/LocationRadiusModal';
import { SectorChips } from '../components/SectorChips';
import { ShiftCard } from '../components/ShiftCard';
import type { RootStackParamList } from '../navigation/types';
import { theme } from '../theme/tokens';
import { hapticSelection } from '../utils/haptics';

const MIN_RATE_CHIPS = [0, 19, 21, 23, 25] as const;

export const ShiftsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    state,
    t,
    setLanguage,
    updateProfile,
    setFilters,
    resetFilters,
    toggleSaveShift,
  } = useApp();
  const [filterVisible, setFilterVisible] = useState(false);
  const [langVisible, setLangVisible] = useState(false);
  const [locVisible, setLocVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const listRef = useRef<FlatList>(null);

  const todayISO = toLocalISODate(new Date());
  const { filters } = state;

  const firstName = state.profile.fullName.trim().split(/\s+/)[0] ?? '';
  const greetingText = firstName
    ? interpolate(t.discover.greetingNamed, { name: firstName })
    : t.discover.greetingAnon;

  const unreadMessages = state.threads.reduce((acc, th) => acc + th.unreadCount, 0);

  const upcomingShifts = useMemo(
    () => state.shifts.filter((s) => s.dateISO >= todayISO),
    [state.shifts, todayISO]
  );

  const availableDates = useMemo(
    () => new Set(upcomingShifts.map((s) => s.dateISO)),
    [upcomingShifts]
  );

  const applicationByShift = useMemo(() => {
    const map = new Map<string, (typeof state.applications)[number]>();
    for (const app of state.applications) {
      if (app.status !== 'cancelled' && !map.has(app.shiftId)) {
        map.set(app.shiftId, app);
      }
    }
    return map;
  }, [state.applications]);

  const filteredShiftEntries = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const isZeroKmNearest = filters.maxDistanceKm === 0;

    const entries = upcomingShifts
      .map((shift) => ({
        shift,
        distanceKm: calculateDistanceKm(state.profile.city, shift.city, shift.distanceKm),
      }))
      .filter(({ shift, distanceKm }) => {
        if (!isZeroKmNearest && filters.maxDistanceKm !== null && distanceKm > filters.maxDistanceKm) {
          return false;
        }
        if (filters.selectedDate && shift.dateISO !== filters.selectedDate) return false;
        if (filters.sector !== 'all' && shift.sector !== filters.sector) return false;
        if (filters.minRate > 0 && shift.hourlyRate < filters.minRate) return false;
        if (filters.timeOfDay !== 'all' && shift.timeOfDay !== filters.timeOfDay) return false;
        if (filters.workMode !== 'all' && shift.workMode !== filters.workMode) return false;
        if (filters.directPayOnly && !shift.directPayEligible) return false;
        if (filters.instantConfirmOnly && !shift.instantConfirm) return false;
        if (filters.noDutchOnly && shift.dutchRequired) return false;

        if (q.length > 0) {
          const haystack = [
            shift.title[state.language],
            shift.companyName,
            shift.city,
            t.sectors[shift.sector],
            ...shift.requirements[state.language],
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      });

    if (isZeroKmNearest) {
      return [...entries]
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, 5);
    }

    return [...entries].sort((a, b) => {
      switch (filters.sort) {
        case 'rate_desc':
          return b.shift.hourlyRate - a.shift.hourlyRate;
        case 'earliest':
          return (
            a.shift.dateISO.localeCompare(b.shift.dateISO) ||
            a.shift.startTime.localeCompare(b.shift.startTime)
          );
        case 'closest':
          return a.distanceKm - b.distanceKm;
        default:
          return 0;
      }
    });
  }, [upcomingShifts, filters, state.profile.city, state.language, t.sectors]);

  const nearestCitiesSummary = useMemo(() => {
    if (filters.maxDistanceKm !== 0) return '';
    const uniqueCities = Array.from(
      new Set(filteredShiftEntries.map((item) => item.shift.city))
    );
    return uniqueCities.slice(0, 4).join(' · ');
  }, [filters.maxDistanceKm, filteredShiftEntries]);

  const radiusLabel =
    filters.maxDistanceKm === null
      ? t.discover.radiusAllNL
      : filters.maxDistanceKm === 0
        ? interpolate(t.discover.nearestTopLabel, { count: filteredShiftEntries.length })
        : interpolate(t.discover.radiusLabel, { km: filters.maxDistanceKm });

  const activeFilterCount =
    (filters.minRate > 0 ? 1 : 0) +
    (filters.timeOfDay !== 'all' ? 1 : 0) +
    (filters.workMode !== 'all' ? 1 : 0) +
    (filters.directPayOnly ? 1 : 0) +
    (filters.instantConfirmOnly ? 1 : 0) +
    (filters.noDutchOnly ? 1 : 0) +
    (filters.maxDistanceKm !== 50 ? 1 : 0) +
    (filters.sort !== 'recommended' ? 1 : 0);

  const hasAnyFilter =
    activeFilterCount > 0 ||
    filters.query.trim().length > 0 ||
    filters.selectedDate !== todayISO ||
    filters.sector !== 'all';

  const handleLogoPress = () => {
    hapticSelection();
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
    setFilters({ query: '', sector: 'all', selectedDate: todayISO });
  };

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 500);
  };

  return (
    <View style={styles.root}>
      {/* Temper-Clean White Greeting Header */}
      <SafeAreaView edges={['top']} style={styles.header}>
        <View style={styles.topBar}>
          <ExtraShiftLogo variant="light" size="sm" onPress={handleLogoPress} />
          <View style={styles.topActions}>
            <Pressable
              onPress={() => navigation.navigate('Messages')}
              style={styles.iconCircleBtn}
              hitSlop={6}
            >
              <Ionicons name="chatbubble-ellipses-outline" size={18} color={theme.colors.ink} />
              {unreadMessages > 0 && <View style={styles.unreadDot} />}
            </Pressable>
            <LanguageButton
              language={state.language}
              label={t.common.languageBtnLabel}
              onPress={() => setLangVisible(true)}
            />
          </View>
        </View>

        <View style={styles.greetingRow}>
          <Text style={styles.greetingTitle} numberOfLines={2}>
            {greetingText}
          </Text>
          <Pressable onPress={() => setLocVisible(true)} style={styles.locPill}>
            <Ionicons name="location" size={14} color={theme.colors.primary} />
            <Text style={styles.locPillText} numberOfLines={1}>
              {state.profile.city || 'Tilburg'} · {radiusLabel}
            </Text>
            <Ionicons name="chevron-down" size={13} color={theme.colors.primaryDark} />
          </Pressable>
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={theme.colors.inkMuted} />
            <TextInput
              value={filters.query}
              onChangeText={(text) => setFilters({ query: text })}
              placeholder={t.common.searchPlaceholder}
              placeholderTextColor={theme.colors.inkMuted}
              style={styles.searchInput}
              returnKeyType="search"
            />
            {filters.query.length > 0 && (
              <Pressable onPress={() => setFilters({ query: '' })} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={theme.colors.inkMuted} />
              </Pressable>
            )}
          </View>

          <Pressable
            onPress={() => setFilterVisible(true)}
            style={[
              styles.filterBtn,
              activeFilterCount > 0 && styles.filterBtnActive,
            ]}
          >
            <Ionicons
              name="options-outline"
              size={20}
              color={activeFilterCount > 0 ? theme.colors.white : theme.colors.ink}
            />
            {activeFilterCount > 0 && (
              <View style={styles.filterCountBadge}>
                <Text style={styles.filterCountText}>{activeFilterCount}</Text>
              </View>
            )}
          </Pressable>
        </View>
      </SafeAreaView>

      {/* Simple Horizontal Filter Strips: Date, Category, Min Rate */}
      <View style={styles.stripContainer}>
        <DateStrip
          selectedDate={filters.selectedDate}
          onSelectDate={(selectedDate) => setFilters({ selectedDate })}
          availableDates={availableDates}
          language={state.language}
          allLabel={t.common.all}
        />

        <SectorChips
          selectedSector={filters.sector}
          onSelectSector={(sector) => setFilters({ sector })}
          sectorLabels={t.sectors}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.rateStrip}
        >
          {MIN_RATE_CHIPS.map((rate) => {
            const active = filters.minRate === rate;
            return (
              <Pressable
                key={rate}
                onPress={() => {
                  hapticSelection();
                  setFilters({ minRate: rate });
                }}
                style={[styles.quickChip, active && styles.quickChipActive]}
              >
                <Text style={[styles.quickChipText, active && styles.quickChipTextActive]}>
                  {rate === 0
                    ? t.discover.allRatesChip
                    : interpolate(t.discover.minRateChip, { rate })}
                </Text>
              </Pressable>
            );
          })}

          <Pressable
            onPress={() => {
              hapticSelection();
              setFilters({ noDutchOnly: !filters.noDutchOnly });
            }}
            style={[styles.quickChip, filters.noDutchOnly && styles.quickChipActive]}
          >
            <Text style={[styles.quickChipText, filters.noDutchOnly && styles.quickChipTextActive]}>
              {t.discover.noDutchRequired}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              hapticSelection();
              setFilters({ directPayOnly: !filters.directPayOnly });
            }}
            style={[styles.quickChip, filters.directPayOnly && styles.quickChipActive]}
          >
            <Ionicons
              name="wallet-outline"
              size={13}
              color={filters.directPayOnly ? theme.colors.white : theme.colors.primary}
            />
            <Text
              style={[styles.quickChipText, filters.directPayOnly && styles.quickChipTextActive]}
            >
              {t.discover.directPay}
            </Text>
          </Pressable>
        </ScrollView>
      </View>

      <View style={styles.resultsBar}>
        <Text style={styles.resultsCount}>
          {interpolate(
            filteredShiftEntries.length === 1
              ? t.discover.shiftAvailable
              : t.discover.shiftsAvailable,
            { count: filteredShiftEntries.length }
          )}
        </Text>
        {hasAnyFilter && (
          <Pressable onPress={resetFilters} hitSlop={8}>
            <Text style={styles.resetLink}>{t.discover.resetFilters}</Text>
          </Pressable>
        )}
      </View>

      {filters.maxDistanceKm === 0 && nearestCitiesSummary.length > 0 && (
        <View style={styles.nearestBanner}>
          <Ionicons name="locate" size={14} color={theme.colors.primary} />
          <Text style={styles.nearestBannerText} numberOfLines={1}>
            {interpolate(t.discover.nearestBanner, { cities: nearestCitiesSummary })}
          </Text>
        </View>
      )}

      <FlatList
        ref={listRef}
        data={filteredShiftEntries}
        keyExtractor={(item) => item.shift.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.primary}
          />
        }
        renderItem={({ item }) => (
          <ShiftCard
            shift={item.shift}
            language={state.language}
            t={t}
            saved={state.savedShiftIds.includes(item.shift.id)}
            applicationStatus={applicationByShift.get(item.shift.id)?.status}
            distanceKmOverride={item.distanceKm}
            onPress={() => navigation.navigate('ShiftDetail', { shiftId: item.shift.id })}
            onToggleSave={() => toggleSaveShift(item.shift.id)}
          />
        )}
        ListEmptyComponent={
          filters.selectedDate !== null ? (
            <EmptyState
              icon="calendar-outline"
              title={t.discover.noShiftsTitle}
              body={t.discover.noShiftsBody}
              actionLabel={t.discover.showAllDates}
              onAction={() => setFilters({ selectedDate: null })}
            />
          ) : filters.maxDistanceKm !== null && filters.maxDistanceKm > 0 && filters.maxDistanceKm < 100 ? (
            <EmptyState
              icon="navigate-outline"
              title={t.discover.noShiftsTitle}
              body={t.discover.noShiftsBody}
              actionLabel={t.discover.expandRadiusBtn}
              onAction={() => setFilters({ maxDistanceKm: 100 })}
            />
          ) : (
            <EmptyState
              icon="search-outline"
              title={t.discover.noShiftsTitle}
              body={t.discover.noShiftsBody}
              actionLabel={t.discover.resetFilters}
              onAction={resetFilters}
            />
          )
        }
      />

      <FilterModal
        visible={filterVisible}
        filters={filters}
        t={t}
        onClose={() => setFilterVisible(false)}
        onApply={setFilters}
        onReset={resetFilters}
      />

      <LocationRadiusModal
        visible={locVisible}
        city={state.profile.city}
        maxDistanceKm={filters.maxDistanceKm}
        t={t}
        onClose={() => setLocVisible(false)}
        onSave={(city, maxDistanceKm) => {
          updateProfile({ city });
          setFilters({ maxDistanceKm });
        }}
      />

      <LanguagePickerModal
        visible={langVisible}
        activeLanguage={state.language}
        title={t.languageSelect.title}
        onSelect={(lang) => setLanguage(lang, true)}
        onClose={() => setLangVisible(false)}
      />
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
    paddingTop: 8,
    paddingBottom: 12,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    marginBottom: 12,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  unreadDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.primary,
    borderWidth: 1.5,
    borderColor: theme.colors.surface,
  },
  greetingRow: {
    paddingHorizontal: theme.spacing.lg,
    marginBottom: 12,
    gap: 8,
  },
  greetingTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: theme.colors.ink,
    letterSpacing: -0.6,
    lineHeight: 27,
  },
  locPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.secondarySurface,
    borderWidth: 1,
    borderColor: theme.colors.primaryBorder,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  locPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primaryDark,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.background,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.ink,
  },
  filterBtn: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtnActive: {
    backgroundColor: theme.colors.primary,
  },
  filterCountBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: theme.colors.indigo,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterCountText: {
    color: theme.colors.white,
    fontSize: 10,
    fontWeight: '800',
  },
  stripContainer: {
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingBottom: 4,
  },
  rateStrip: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: 8,
    gap: 8,
    alignItems: 'center',
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  quickChipActive: {
    backgroundColor: theme.colors.primary,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  quickChipTextActive: {
    color: theme.colors.white,
  },
  resultsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 12,
  },
  resultsCount: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.inkSecondary,
  },
  resetLink: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  nearestBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginHorizontal: theme.spacing.lg,
    marginBottom: 12,
    backgroundColor: theme.colors.secondarySurface,
    borderWidth: 1,
    borderColor: theme.colors.primaryBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  nearestBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primaryDark,
  },
  listContent: {
    paddingBottom: 28,
  },
});
