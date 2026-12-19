import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

const AMBER = '#FACC15';

/** Visible ink height, about a full cap plus a little (0.85–1.0 × fontSize). */
function markHeight(fontSize: number): number {
  return Math.round(fontSize * 0.95);
}

export function AmberBolt({ fontSize, outlined = false }: { fontSize: number; outlined?: boolean }) {
  const height = markHeight(fontSize);
  const width = Math.round(height * (9.8 / 14));
  return (
    <Svg width={width} height={height} viewBox="2.2 0.2 11.4 15.6">
      <Path
        d="M9.4 1.1 3.2 8.8h3.8l-.9 6.1 6.6-8.2H8.7L9.4 1.1z"
        fill={AMBER}
        stroke={outlined ? '#111111' : 'none'}
        strokeWidth={outlined ? 0.9 : 0}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function BuildingMark({ fontSize }: { fontSize: number }) {
  const height = markHeight(fontSize);
  const width = Math.round(height * (13 / 12));
  return (
    <Svg width={width} height={height} viewBox="1.5 2.3 13 12">
      <Path d="M1.6 14.2V6.2L8 2.4l6.4 3.8v7.8H1.6z" fill="#5C6E82" />
      <Rect x="3.4" y="7.2" width="2" height="1.7" rx="0.2" fill="#E7EEF5" />
      <Rect x="7" y="7.2" width="2" height="1.7" rx="0.2" fill="#E7EEF5" />
      <Rect x="10.6" y="7.2" width="2" height="1.7" rx="0.2" fill="#E7EEF5" />
      <Rect x="6.6" y="10.6" width="2.8" height="3.6" fill="#E7EEF5" />
    </Svg>
  );
}
