import React from 'react';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';

/** Brand-purple Extra Shift mark with a headset, used only for support. */
export function SupportMark({ size = 46 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Circle cx={32} cy={32} r={32} fill="#7C3AED" />
      <Circle cx={32} cy={32} r={26} fill="#F4F0FE" />
      <Path
        d="M18 30a14 14 0 0 1 28 0"
        stroke="#7C3AED"
        strokeWidth={3.2}
        fill="none"
        strokeLinecap="round"
      />
      <Path d="M16 30v6a4 4 0 0 0 4 4h2v-14h-2a4 4 0 0 0-4 4z" fill="#7C3AED" />
      <Path d="M48 30v6a4 4 0 0 1-4 4h-2v-14h2a4 4 0 0 1 4 4z" fill="#7C3AED" />
      <Path d="M28 46h8a6 6 0 0 0 6-6" stroke="#7C3AED" strokeWidth={2.6} fill="none" strokeLinecap="round" />
      <SvgText x={32} y={38} textAnchor="middle" fontSize={13} fontWeight="700" fill="#7C3AED">
        ES
      </SvgText>
    </Svg>
  );
}
