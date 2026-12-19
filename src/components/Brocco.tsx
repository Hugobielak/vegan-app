import { useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop, LinearGradient } from 'react-native-svg';

export type BroccoMood = 'happy' | 'joy' | 'wow' | 'wave';

const FLORETS: [number, number, number][] = [
  [100, 52, 36], [62, 70, 30], [138, 70, 30], [44, 100, 24], [156, 100, 24], [80, 92, 30], [120, 92, 30], [100, 80, 30],
];

/** Brocco, la mascotte. Dessin vectoriel original (viewBox 200 x 240). */
export function Brocco({ mood = 'happy', size = 120, label = 'Brocco' }: { mood?: BroccoMood; size?: number; label?: string }) {
  const u = useId().replace(/:/g, '');
  const arm = (d: string) => <Path d={d} stroke="#A9D581" strokeWidth={12} fill="none" strokeLinecap="round" />;
  const eye = (cx: number, cy: number, k = 1) => (
    <G key={cx}>
      <Ellipse cx={cx} cy={cy} rx={9 * k} ry={10.5 * k} fill="#FFFFFF" />
      <Circle cx={cx + 0.5} cy={cy + 1} r={7 * k} fill={`url(#${u}ir)`} />
      <Circle cx={cx + 0.5} cy={cy + 1} r={3.6 * k} fill="#1E140C" />
      <Circle cx={cx + 3 * k} cy={cy - 2.5 * k} r={2.4 * k} fill="#FFFFFF" />
      <Circle cx={cx - 2.5 * k} cy={cy + 4 * k} r={1.1 * k} fill="#FFFFFF" opacity={0.8} />
    </G>
  );
  return (
    <Svg width={size} height={size * 1.2} viewBox="0 0 200 240" accessibilityLabel={label} accessible={!!label}>
      <Defs>
        <RadialGradient id={`${u}fl`} cx="38%" cy="30%" r="70%">
          <Stop offset="0" stopColor="#9ED67A" /><Stop offset="0.55" stopColor="#5FAA45" /><Stop offset="1" stopColor="#2F7A33" />
        </RadialGradient>
        <RadialGradient id={`${u}bd`} cx="40%" cy="28%" r="80%">
          <Stop offset="0" stopColor="#E6F7C8" /><Stop offset="0.55" stopColor="#B9E08E" /><Stop offset="1" stopColor="#86BC63" />
        </RadialGradient>
        <LinearGradient id={`${u}st`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#8CC66B" /><Stop offset="1" stopColor="#B9E08E" />
        </LinearGradient>
        <RadialGradient id={`${u}ir`} cx="45%" cy="40%" r="60%">
          <Stop offset="0" stopColor="#9A6A3E" /><Stop offset="1" stopColor="#4A2E18" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={100} cy={228} rx={46} ry={7} fill="#2E2A3A" opacity={0.12} />
      <Path d="M80 206 C78 218 80 224 88 224 C96 224 96 216 94 206 Z" fill="#9CCB76" />
      <Path d="M106 206 C104 216 104 224 112 224 C120 224 122 218 120 206 Z" fill="#9CCB76" />
      <Path d="M64 140 C62 124 138 124 136 140 C142 170 140 200 120 210 C108 216 92 216 80 210 C60 200 58 170 64 140 Z" fill={`url(#${u}bd)`} />
      <Path d="M126 150 C134 168 132 192 118 206 C130 200 138 186 138 168 C138 158 134 152 126 150 Z" fill="#7FB45C" opacity={0.5} />
      <Ellipse cx={82} cy={160} rx={9} ry={15} fill="#FFFFFF" opacity={0.18} />
      <Path d="M84 140 C76 124 62 112 54 104 M116 140 C124 124 138 112 146 104 M92 136 C90 120 86 110 82 100 M108 136 C110 120 114 110 118 100"
        stroke={`url(#${u}st)`} strokeWidth={12} fill="none" strokeLinecap="round" />
      {FLORETS.map(([x, y, r], i) => (
        <G key={i}>
          <Circle cx={x} cy={y} r={r} fill={`url(#${u}fl)`} />
          {[[-0.35, -0.2], [0.2, -0.38], [0.38, 0.12], [-0.1, 0.36], [-0.42, 0.18], [0.05, -0.02]].map(([dx, dy], j) => (
            <Circle key={j} cx={x + dx * r} cy={y + dy * r} r={r * 0.2} fill="#7CC25A" opacity={0.45} />
          ))}
          <Ellipse cx={x - r * 0.3} cy={y - r * 0.38} rx={r * 0.42} ry={r * 0.26} fill="#E4F8C8" opacity={0.35} />
        </G>
      ))}
      {mood === 'joy' ? <>{arm('M66 164 C52 158 46 144 48 130')}{arm('M134 164 C148 158 154 144 152 130')}</>
        : mood === 'wave' ? <>{arm('M66 166 C56 172 52 182 56 190')}{arm('M134 164 C146 156 152 142 150 128')}</>
        : <>{arm('M66 166 C56 172 52 182 56 190')}{arm('M134 166 C144 172 148 182 144 190')}</>}
      <Path d="M78 146 Q86 142 92 145" stroke="#5E9A45" strokeWidth={3} fill="none" strokeLinecap="round" />
      <Path d="M108 145 Q114 142 122 146" stroke="#5E9A45" strokeWidth={3} fill="none" strokeLinecap="round" />
      {mood === 'joy' ? (
        <>
          <Path d="M78 164 Q86 154 94 164" stroke="#2A1A0E" strokeWidth={4} fill="none" strokeLinecap="round" />
          <Path d="M106 164 Q114 154 122 164" stroke="#2A1A0E" strokeWidth={4} fill="none" strokeLinecap="round" />
          <Path d="M88 176 Q100 192 112 176 Z" fill="#6B2A1C" />
        </>
      ) : (
        <>
          {eye(86, 162, mood === 'wow' ? 1.12 : 1)}
          {eye(114, 162, mood === 'wow' ? 1.12 : 1)}
          {mood === 'wow' ? <Ellipse cx={100} cy={184} rx={5} ry={6} fill="#6B2A1C" />
            : <Path d="M91 178 Q100 186 109 178" stroke="#5A2A18" strokeWidth={3} fill="none" strokeLinecap="round" />}
        </>
      )}
      <Ellipse cx={74} cy={176} rx={7} ry={4.5} fill="#F4927A" opacity={0.45} />
      <Ellipse cx={126} cy={176} rx={7} ry={4.5} fill="#F4927A" opacity={0.45} />
    </Svg>
  );
}
