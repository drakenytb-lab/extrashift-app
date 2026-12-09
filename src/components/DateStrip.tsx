import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getUpcomingDates } from '../data/seedShifts';
import { formatShortWeekday, parseLocalISODate } from '../i18n';
import { theme } from '../theme/tokens';
import type { LanguageCode } from '../types';

interface DateStripProps {
  selectedDate: string | null;
  onSelectDate: (dateISO: string | null) => void;
  availableDates: Set<string>;
  language: LanguageCode;
  allLabel: string;
}

export const DateStrip: React.FC<DateStripProps> = ({
  selectedDate,
  onSelectDate,
  availableDates,
  language,
  allLabel,
}) => {
  const dates = React.useMemo(() => getUpcomingDates(14), []);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      <Pressable
        onPress={() => onSelectDate(null)}
        style={[styles.allPill, selectedDate === null && styles.pillActive]}
      >
        <Text style={[styles.allText, selectedDate === null && styles.textActive]}>
          {allLabel}
        </Text>
      </Pressable>

      {dates.map((dateISO) => {
        const active = selectedDate === dateISO;
        const hasShifts = availableDates.has(dateISO);
        const dayNum = parseLocalISODate(dateISO).getDate();
        const weekday = formatShortWeekday(dateISO, language);

        return (
          <Pressable
            key={dateISO}
            onPress={() => onSelectDate(active ? null : dateISO)}
            style={[styles.dayPill, active && styles.pillActive]}
          >
            <Text style={[styles.weekday, active && styles.textActiveSub]}>{weekday}</Text>
            <Text style={[styles.dayNum, active && styles.textActive]}>{dayNum}</Text>
            <View
              style={[
                styles.dot,
                hasShifts
                  ? active
                    ? styles.dotOnActive
                    : styles.dotAvailable
                  : styles.dotEmpty,
              ]}
            />
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: 6,
    paddingBottom: 8,
    gap: 8,
    alignItems: 'center',
  },
  allPill: {
    height: 56,
    minWidth: 56,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayPill: {
    height: 56,
    width: 48,
    borderRadius: 16,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  pillActive: {
    backgroundColor: theme.colors.primary,
  },
  allText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  weekday: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkMuted,
  },
  dayNum: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  textActive: {
    color: theme.colors.white,
  },
  textActiveSub: {
    color: theme.colors.cyanSoft,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 1,
  },
  dotAvailable: {
    backgroundColor: theme.colors.primary,
  },
  dotOnActive: {
    backgroundColor: theme.colors.white,
  },
  dotEmpty: {
    backgroundColor: 'transparent',
  },
});
