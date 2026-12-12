import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Poppins hhea metrics. iOS uses these for the line box.
 * Ascender 1050 and descender -350 are not symmetric around the em center,
 * and a 1.25em lineHeight is tighter than the font's 1.4em line box, so
 * React Native skips its baseline correction. The shift below puts the
 * midpoint of the ascender and descender on the line-box center.
 */
const UNITS_PER_EM = 1000;
const ASCENDER = 1050;
const DESCENDER = -350;

export function poppinsLineHeight(fontSize: number): number {
  return Math.round(fontSize * 1.25);
}

/** Cap box that centers on the ascender/descender midpoint (0.7em). */
export function poppinsCapHeight(fontSize: number): number {
  const centerAboveBaseline = ((ASCENDER + DESCENDER) / 2 / UNITS_PER_EM) * fontSize;
  return Math.round(centerAboveBaseline * 2);
}

/**
 * Pixels to move the text so its metric center matches the line-box center.
 * Negative moves the glyphs up. iOS only: web already centers the content area.
 */
export function iosPoppinsTranslateY(fontSize: number): number {
  const ascenderPx = (ASCENDER / UNITS_PER_EM) * fontSize;
  const centerAboveBaseline = ((ASCENDER + DESCENDER) / 2 / UNITS_PER_EM) * fontSize;
  const visualCenterFromTop = ascenderPx - centerAboveBaseline;
  const boxCenter = poppinsLineHeight(fontSize) / 2;
  return boxCenter - visualCenterFromTop;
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
