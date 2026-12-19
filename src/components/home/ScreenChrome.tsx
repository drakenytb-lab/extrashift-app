import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { ReactNode } from 'react';
import GorhomBottomSheet, {
  BottomSheetBackdrop,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Mockup page background (home frame, 390×844):
 * background:#fff;
 * background-image: radial-gradient(125% 58% at 100% -8%,
 *   rgba(186,148,255,.62) 0%, rgba(214,196,255,.30) 34%, rgba(255,255,255,0) 70%);
 * One layer behind the header and the content, so scrolling never shows a seam.
 */
export function AppBackground() {
  const id = useRef(`esGlow${Math.random().toString(36).slice(2, 8)}`).current;
  const wash = useRef(`esWash${Math.random().toString(36).slice(2, 8)}`).current;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#FBF8FF' }]} />
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={id} cx="100%" cy="-8%" rx="125%" ry="58%" fx="100%" fy="0%">
            <Stop offset="0" stopColor="#BA94FF" stopOpacity="0.72" />
            <Stop offset="0.34" stopColor="#D6C4FF" stopOpacity="0.38" />
            <Stop offset="0.7" stopColor="#FFFFFF" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={wash} cx="0%" cy="100%" rx="90%" ry="42%" fx="8%" fy="100%">
            <Stop offset="0" stopColor="#C4B5FD" stopOpacity="0.28" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${wash})`} />
      </Svg>
    </View>
  );
}

const backCircle = {
  width: 40,
  height: 40,
  borderRadius: 20,
  backgroundColor: '#fff',
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  shadowColor: '#15131F',
  shadowOpacity: 0.08,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
};

export function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={backCircle} accessibilityRole="button" accessibilityLabel="Back" testID="nav-back" hitSlop={8}>
      <Ionicons name="chevron-back" size={22} color="#15131F" />
    </Pressable>
  );
}

export function ScreenHeader({
  title,
  onBack,
  right,
}: {
  title: string;
  onBack?: () => void;
  right?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: Math.max(insets.top, 20) + 8 }]}>
      {onBack ? <BackButton onPress={onBack} /> : <View style={{ width: 40 }} />}
      <Text allowFontScaling={false} numberOfLines={1} style={styles.headerTitle}>
        {title}
      </Text>
      {right ?? null}
    </View>
  );
}

export function Screen({
  children,
  header,
  scroll = true,
  contentContainerStyle,
}: {
  children: React.ReactNode;
  header?: React.ReactNode;
  scroll?: boolean;
  contentContainerStyle?: object;
}) {
  const insets = useSafeAreaInsets();
  const body = scroll ? (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[{ paddingHorizontal: 20, paddingBottom: insets.bottom + 32 }, contentContainerStyle]}
    >
      {children}
    </ScrollView>
  ) : (
    children
  );
  return (
    <View style={styles.screen}>
      <AppBackground />
      {header}
      {body}
    </View>
  );
}

const HIDDEN_Y = 720;

/** Backdrop fades 0→0.45 in 250ms. The sheet springs up (damping 20). No drag gesture. */
export function BottomSheet({
  visible,
  onClose,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const [rendered, setRendered] = useState(visible);
  const backdrop = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(HIDDEN_Y)).current;

  const open = () => {
    translateY.setValue(HIDDEN_Y);
    backdrop.setValue(0);
    Animated.parallel([
      Animated.timing(backdrop, { toValue: 1, duration: 250, useNativeDriver: true }),
      Animated.spring(translateY, {
        toValue: 0,
        damping: 20,
        stiffness: 220,
        mass: 0.85,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const close = () => {
    Animated.parallel([
      Animated.timing(backdrop, { toValue: 0, duration: 250, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: HIDDEN_Y, duration: 250, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (finished) setRendered(false);
    });
  };

  useEffect(() => {
    if (visible) setRendered(true);
  }, [visible]);

  useEffect(() => {
    if (!rendered) return;
    if (visible) open();
    else close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, rendered]);

  if (!rendered) return null;

  const opacity = backdrop.interpolate({ inputRange: [0, 1], outputRange: [0, 0.45] });

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.sheetRoot}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#15131F', opacity }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Dismiss" />
        </Animated.View>
        <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>{children}</Animated.View>
      </View>
    </Modal>
  );
}

const SHEET_GRABBER = 8 + 5 + 16;

function SheetGrabber() {
  return (
    <View style={styles.sheetGrab}>
      <View style={styles.sheetGrabBar} />
    </View>
  );
}

/**
 * Classic bottom sheet: full width, square bottom corners, only the top
 * corners rounded. Height is the measured content plus the home-indicator
 * inset and 12pt. Taller than the screen becomes a full-height scrolling sheet.
 */
export function FittedSheet({ children }: { children: React.ReactNode }) {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const closing = useRef(false);
  const [contentH, setContentH] = useState(0);
  const windowHeight = Dimensions.get('window').height;
  const bottomPad = insets.bottom + 8;
  const sheetH = Math.min(windowHeight - 12, (contentH || 420) + bottomPad + SHEET_GRABBER);

  const dismiss = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.45}
        pressBehavior="close"
      />
    ),
    []
  );

  return (
    <GestureHandlerRootView style={styles.sheetHost}>
      <GorhomBottomSheet
        snapPoints={[sheetH]}
        enableDynamicSizing={false}
        enableOverDrag={false}
        enablePanDownToClose
        enableContentPanningGesture
        enableHandlePanningGesture
        bottomInset={0}
        detached={false}
        handleComponent={SheetGrabber}
        backgroundStyle={styles.sheetFace}
        backdropComponent={renderBackdrop}
        onClose={dismiss}
      >
        <BottomSheetView style={{ paddingHorizontal: 20, paddingTop: 4 }}>
          <View
            onLayout={(event) => {
              const next = Math.ceil(event.nativeEvent.layout.height);
              if (next > 40 && Math.abs(next - contentH) > 2) setContentH(next);
            }}
          >
            {children}
          </View>
          <View style={{ height: bottomPad }} />
        </BottomSheetView>
      </GorhomBottomSheet>
    </GestureHandlerRootView>
  );
}

/** Bold X, centered in the light-purple circle. An SVG so the glyph has no font offset. */
export function SheetCloseButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Close"
      testID="sheet-close"
      hitSlop={8}
      style={styles.sheetClose}
    >
      <Svg width={16} height={16} viewBox="0 0 24 24">
        <Path
          d="M6 6l12 12M18 6L6 18"
          stroke="#7C3AED"
          strokeWidth={3}
          strokeLinecap="round"
        />
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 22,
    paddingBottom: 10,
  },
  headerTitle: {
    flex: 1,
    fontFamily: 'Poppins_700Bold',
    fontSize: 20,
    letterSpacing: -0.4,
    color: '#15131F',
  },
  backMark: { fontSize: 30, lineHeight: 32, color: '#15131F', marginTop: -2, fontFamily: 'Poppins_500Medium' },
  sheetRoot: { flex: 1, justifyContent: 'flex-end' },
  sheetHost: { flex: 1, backgroundColor: 'transparent' },
  sheetFace: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  sheetGrab: { alignItems: 'center', marginTop: 8, marginBottom: 16 },
  sheetGrabBar: { width: 36, height: 5, borderRadius: 3, backgroundColor: '#C7C7CC' },
  sheetClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F4F0FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
    maxHeight: '88%',
  },
});
