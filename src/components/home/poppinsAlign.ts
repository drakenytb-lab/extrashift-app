import { Platform, type TextStyle, type ViewStyle } from 'react-native';

const UNITS_PER_EM = 1000;
const ASCENDER = 1050;
const DESCENDER = -350;

export function poppinsLineHeight(fontSize: number): number {
  return Math.round(fontSize * 1.25);
}

/** Cap box around the ascender/descender midpoint (0.7em). */
export function poppinsCapHeight(fontSize: number): number {
  const centerAboveBaseline = ((ASCENDER + DESCENDER) / 2 / UNITS_PER_EM) * fontSize;
  return Math.round(centerAboveBaseline * 2);
}

/**
 * iOS draws Poppins above the line-box center when lineHeight is tighter
 * than the font box (baseline correction is skipped). The home-v17
 * simulator shots, after an upward shift of ~0.8pt, still had the 14pt
 * LIVE cap center 4px (@3x, 1.33pt) above the segment center.
 * This downward shift removes that gap so the cap center lands on the
 * pill center. Positive moves the glyphs down.
 */
export function iosPoppinsTranslateY(fontSize: number): number {
  const points = ((4 / 3 - 0.8) / 14) * fontSize;
  return Math.round(points * 10) / 10;
}

export function poppinsTextStyle(fontSize: number, extra?: TextStyle): TextStyle {
  const lineHeight = poppinsLineHeight(fontSize);
  const shift = iosPoppinsTranslateY(fontSize);
  return {
    fontSize,
    lineHeight,
    height: lineHeight,
    includeFontPadding: false,
    textAlignVertical: 'center',
    ...(Platform.OS === 'ios' ? { transform: [{ translateY: shift }] } : null),
    ...extra,
  };
}

export function iconSlotStyle(fontSize: number): ViewStyle {
  const lineHeight = poppinsLineHeight(fontSize);
  return {
    width: lineHeight,
    height: lineHeight,
    alignItems: 'center',
    justifyContent: 'center',
  };
}
