import React from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';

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

export function AiAssistantMark({ size = 46 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <LinearGradient id="ai" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#7C3AED" />
          <Stop offset="1" stopColor="#38BDF8" />
        </LinearGradient>
      </Defs>
      <Circle cx={32} cy={32} r={32} fill="url(#ai)" />
      <Path d="M32 14l2.2 8.2L42 24l-7.8 1.8L32 34l-2.2-8.2L22 24l7.8-1.8z" fill="#fff" />
      <Path d="M46 36l1.2 4.2L51 41.4l-3.8.8L46 46.4l-1.2-4.2-3.8-.8 3.8-.8z" fill="#E0F2FE" />
      <Circle cx={24} cy={42} r={3} fill="#fff" />
    </Svg>
  );
}

export function LiveAgentMark({ size = 46 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <LinearGradient id="agent" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#F59E0B" />
          <Stop offset="1" stopColor="#F97316" />
        </LinearGradient>
      </Defs>
      <Circle cx={32} cy={32} r={32} fill="url(#agent)" />
      <Circle cx={32} cy={26} r={7} fill="#fff" />
      <Path d="M18 46c2.2-8 8-12 14-12s11.8 4 14 12" fill="#fff" />
      <Path d="M16 30h6v8a3 3 0 0 1-3 3h-1a2 2 0 0 1-2-2zM48 30h-6v8a3 3 0 0 0 3 3h1a2 2 0 0 0 2-2z" fill="#7C2D12" />
    </Svg>
  );
}
