import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import { poppinsCapHeight } from './poppinsAlign';

export function AmberBolt({ fontSize }: { fontSize: number }) {
  const size = poppinsCapHeight(fontSize);
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      <Path d="M9.4 1.1 3.2 8.8h3.8l-.9 6.1 6.6-8.2H8.7L9.4 1.1z" fill="#F5C400" />
    </Svg>
  );
}

export function WhiteBolt({ fontSize }: { fontSize: number }) {
  const size = poppinsCapHeight(fontSize);
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      <Path d="M9.4 1.1 3.2 8.8h3.8l-.9 6.1 6.6-8.2H8.7L9.4 1.1z" fill="#FFFFFF" />
    </Svg>
  );
}

export function BuildingMark({ fontSize }: { fontSize: number }) {
  const size = poppinsCapHeight(fontSize);
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      <Path d="M1.6 14.2V6.2L8 2.4l6.4 3.8v7.8H1.6z" fill="#5C6E82" />
      <Rect x="3.4" y="7.2" width="2" height="1.7" rx="0.2" fill="#E7EEF5" />
      <Rect x="7" y="7.2" width="2" height="1.7" rx="0.2" fill="#E7EEF5" />
      <Rect x="10.6" y="7.2" width="2" height="1.7" rx="0.2" fill="#E7EEF5" />
      <Rect x="6.6" y="10.6" width="2.8" height="3.6" fill="#E7EEF5" />
    </Svg>
  );
}
