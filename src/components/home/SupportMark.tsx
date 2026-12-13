import React from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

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
        <LinearGradient id="aiFace" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#8B5CF6" />
          <Stop offset="1" stopColor="#5B21B6" />
        </LinearGradient>
      </Defs>
      <Circle cx={32} cy={32} r={32} fill="url(#aiFace)" />
      <Circle cx={32} cy={34} r={16} fill="#F5F3FF" />
      <Circle cx={26} cy={32} r={2.2} fill="#5B21B6" />
      <Circle cx={38} cy={32} r={2.2} fill="#5B21B6" />
      <Path d="M26 39c2.2 2.4 9.8 2.4 12 0" stroke="#7C3AED" strokeWidth={2} fill="none" strokeLinecap="round" />
      <Path d="M32 10l1.6 4.6L38 16.2 33.6 17.8 32 22.4 30.4 17.8 26 16.2l4.4-1.6z" fill="#FDE68A" />
      <Path d="M46 18l1 2.8 2.8 1-2.8 1L46 25.6l-1-2.8-2.8-1 2.8-1z" fill="#fff" />
    </Svg>
  );
}

export function LiveAgentMark({ size = 46 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <LinearGradient id="agentFace" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#7C3AED" />
          <Stop offset="1" stopColor="#4C1D95" />
        </LinearGradient>
      </Defs>
      <Circle cx={32} cy={32} r={32} fill="url(#agentFace)" />
      <Circle cx={32} cy={26} r={8} fill="#F5F3FF" />
      <Path d="M18 48c2.4-9 8.2-13 14-13s11.6 4 14 13" fill="#F5F3FF" />
      <Path d="M16 28c2-8 8-12 16-12s14 4 16 12" stroke="#FDE68A" strokeWidth={2.4} fill="none" />
      <Rect x={14} y={27} width={6} height={10} rx={3} fill="#FDE68A" />
      <Rect x={44} y={27} width={6} height={10} rx={3} fill="#FDE68A" />
      <Path d="M20 37v2a2 2 0 0 0 2 2h2" stroke="#FDE68A" strokeWidth={2} fill="none" strokeLinecap="round" />
    </Svg>
  );
}
