import React, { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/tokens';
import { hapticSelection } from '../utils/haptics';

interface DistanceSliderProps {
  value: number | null;
  onChange: (km: number | null) => void;
  allNlLabel: string;
  nearestHint: string;
  onSlidingStart?: () => void;
  onSlidingEnd?: () => void;
}

const MAX_KM = 100;
const THUMB_SIZE = 28;
const QUICK_TICKS = [0, 25, 50, 75, 100] as const;

export const DistanceSlider: React.FC<DistanceSliderProps> = ({
  value,
  onChange,
  allNlLabel,
  nearestHint,
  onSlidingStart,
  onSlidingEnd,
}) => {
  const [trackWidth, setTrackWidth] = useState(260);
  const [isDragging, setIsDragging] = useState(false);

  const trackRef = useRef<ComponentRef<typeof View>>(null);
  const trackLeftRef = useRef(0);
  const trackWidthRef = useRef(260);
  const lastKmRef = useRef<number | null>(value);
  const draggingRef = useRef(false);

  const onChangeRef = useRef(onChange);
  const onSlidingStartRef = useRef(onSlidingStart);
  const onSlidingEndRef = useRef(onSlidingEnd);

  onChangeRef.current = onChange;
  onSlidingStartRef.current = onSlidingStart;
  onSlidingEndRef.current = onSlidingEnd;

  useEffect(() => {
    if (!draggingRef.current) {
      lastKmRef.current = value;
    }
  }, [value]);

  const measureTrack = (afterMeasure?: () => void) => {
    const node = trackRef.current;
    if (node && typeof node.measureInWindow === 'function') {
      node.measureInWindow((x: number, _y: number, width: number) => {
        if (width > 0) {
          trackLeftRef.current = x;
          trackWidthRef.current = width;
          setTrackWidth((prev) => (Math.abs(prev - width) > 0.5 ? width : prev));
        }
        afterMeasure?.();
      });
    } else {
      afterMeasure?.();
    }
  };

  const commitFromPageX = (pageX: number) => {
    const usableWidth = Math.max(40, trackWidthRef.current - THUMB_SIZE);
    const relX = pageX - trackLeftRef.current - THUMB_SIZE / 2;
    const ratio = Math.max(0, Math.min(1, relX / usableWidth));
    const nextKm = Math.round(ratio * MAX_KM);

    if (nextKm !== lastKmRef.current) {
      lastKmRef.current = nextKm;
      if (nextKm === 0 || nextKm === 100 || nextKm % 5 === 0) {
        hapticSelection();
      }
      onChangeRef.current(nextKm);
    }
  };

  const finishDrag = () => {
    draggingRef.current = false;
    setIsDragging(false);
    onSlidingEndRef.current?.();
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderGrant: (evt: GestureResponderEvent) => {
          const startPageX = evt.nativeEvent.pageX;
          draggingRef.current = true;
          setIsDragging(true);
          onSlidingStartRef.current?.();
          measureTrack(() => {
            commitFromPageX(startPageX);
          });
        },
        onPanResponderMove: (evt: GestureResponderEvent) => {
          commitFromPageX(evt.nativeEvent.pageX);
        },
        onPanResponderRelease: finishDrag,
        onPanResponderTerminate: finishDrag,
      }),
    []
  );

  const clampedKm = value === null ? MAX_KM : Math.max(0, Math.min(MAX_KM, value));
  const fillRatio = clampedKm / MAX_KM;
  const isAllNl = value === null;
  const displayValue = isAllNl ? allNlLabel : `${clampedKm} km`;

  const thumbLeft = Math.max(
    0,
    Math.min(trackWidth - THUMB_SIZE, fillRatio * (trackWidth - THUMB_SIZE))
  );
  const fillWidth = isAllNl ? trackWidth : thumbLeft + THUMB_SIZE / 2;

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.valueBadge}>
          <Ionicons name="navigate" size={14} color={theme.colors.white} />
          <Text style={styles.valueBadgeText}>{displayValue}</Text>
        </View>

        <Pressable
          onPress={() => {
            hapticSelection();
            onChange(isAllNl ? 50 : null);
          }}
          style={[styles.allNlBtn, isAllNl && styles.allNlBtnActive]}
        >
          <Text style={[styles.allNlText, isAllNl && styles.allNlTextActive]}>
            {allNlLabel}
          </Text>
        </Pressable>
      </View>

      {/* Interactive 0–100 km Touch & Drag Bar (window-measured pageX for zero jumpiness) */}
      <View
        ref={trackRef}
        collapsable={false}
        style={styles.trackTouchArea}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w > 0) {
            trackWidthRef.current = w;
            setTrackWidth(w);
          }
          requestAnimationFrame(() => measureTrack());
        }}
        {...panResponder.panHandlers}
      >
        <View pointerEvents="none" style={styles.trackBg}>
          <View
            pointerEvents="none"
            style={[
              styles.trackFill,
              { width: fillWidth },
              isAllNl && styles.trackFillAllNl,
            ]}
          />
        </View>
        {!isAllNl && (
          <View
            pointerEvents="none"
            style={[
              styles.thumb,
              { left: thumbLeft },
              isDragging && styles.thumbDragging,
            ]}
          />
        )}
      </View>

      {/* Quick Tap Scale Ticks */}
      <View style={styles.ticksRow}>
        {QUICK_TICKS.map((tick) => {
          const active = !isAllNl && clampedKm === tick;
          return (
            <Pressable
              key={tick}
              onPress={() => {
                hapticSelection();
                onChange(tick);
              }}
              hitSlop={8}
            >
              <Text style={[styles.tickText, active && styles.tickTextActive]}>
                {tick === 0 ? '0 km' : `${tick}`}
                {tick === 100 ? ' km' : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {value === 0 && (
        <View style={styles.nearestNoteRow}>
          <Ionicons name="locate" size={14} color={theme.colors.primary} />
          <Text style={styles.nearestNoteText}>{nearestHint}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  valueBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.primary,
    borderRadius: 16,
    borderCurve: 'continuous',
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  valueBadgeText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.white,
  },
  allNlBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderCurve: 'continuous',
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  allNlBtnActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  allNlText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  allNlTextActive: {
    color: theme.colors.white,
  },
  trackTouchArea: {
    height: 44,
    justifyContent: 'center',
    position: 'relative',
  },
  trackBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.mutedSurface,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 4,
  },
  trackFillAllNl: {
    backgroundColor: theme.colors.primaryBright,
  },
  thumb: {
    position: 'absolute',
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: theme.colors.white,
    borderWidth: 3,
    borderColor: theme.colors.primary,
  },
  thumbDragging: {
    transform: [{ scale: 1.12 }],
  },
  ticksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: -2,
  },
  tickText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.inkMuted,
  },
  tickTextActive: {
    color: theme.colors.primary,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  nearestNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.secondarySurface,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 2,
  },
  nearestNoteText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.primaryDark,
    flex: 1,
  },
});
