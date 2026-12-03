/** Building blocks for the cartoon people: older adults, drawn flat with a navy outline. */
import { NAVY, ROSE, WHITE } from './palette';

export const OUTLINE = { stroke: NAVY, strokeWidth: 2, strokeLinejoin: 'round' as const };
const LINE = { stroke: NAVY, strokeWidth: 2, strokeLinecap: 'round' as const, fill: 'none' };

export type Hair = 'bun' | 'balding' | 'curls';

const CURLS: [number, number, number][] = [
  [-38, -10, 13],
  [-35, -28, 15],
  [-21, -41, 16],
  [-2, -47, 17],
  [18, -43, 16],
  [33, -30, 15],
  [39, -11, 13],
];

/** A head centred on (x, y), about 90 wide and 110 tall. */
export function Head({
  x,
  y,
  skin,
  hair,
  hairColor,
  hairShade,
  glasses = false,
  talking = false,
  tilt = 0,
  look = 0,
}: {
  x: number;
  y: number;
  skin: string;
  hair: Hair;
  hairColor: string;
  hairShade: string;
  glasses?: boolean;
  talking?: boolean;
  tilt?: number;
  /** Turns the face to the left (negative) or right. */
  look?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      {hair === 'bun' && (
        <>
          <circle cx={-look * 2} cy={-56} r={22} fill={hairColor} {...OUTLINE} />
          <path d={`M${-look * 2 - 12} -62q12 -10 24 0`} {...LINE} stroke={hairShade} />
          <path
            d="M-46 14C-58 -30 -34 -54 0 -54s58 24 46 68c-8 6-16 4-20 0H-26c-4 4-12 6-20 0z"
            fill={hairColor}
            {...OUTLINE}
          />
        </>
      )}
      {hair === 'curls' &&
        CURLS.map(([cx, cy, r]) => (
          <circle key={cx} cx={cx} cy={cy} r={r} fill={hairColor} {...OUTLINE} />
        ))}

      <ellipse cx={-40} cy={4} rx={8} ry={11} fill={skin} {...OUTLINE} />
      <ellipse cx={40} cy={4} rx={8} ry={11} fill={skin} {...OUTLINE} />
      {hair === 'bun' && (
        <>
          <circle cx={-41} cy={17} r={3.5} fill={WHITE} {...OUTLINE} strokeWidth={1.4} />
          <circle cx={41} cy={17} r={3.5} fill={WHITE} {...OUTLINE} strokeWidth={1.4} />
        </>
      )}
      <path
        d="M-39 -6C-39 -34 -22 -45 0 -45s39 11 39 39c0 32-17 52-39 52S-39 26-39 -6z"
        fill={skin}
        {...OUTLINE}
      />

      {hair === 'bun' && (
        <>
          <path
            d="M-40 -8C-42 -34 -22 -47 2 -46c22 1 40 14 38 40C24 -12 10 -24 6 -34 -4 -20 -22 -10 -40 -8z"
            fill={hairColor}
            {...OUTLINE}
          />
          <path d="M-30 -22q14 -6 24 -18M18 -32q6 8 16 14" {...LINE} stroke={hairShade} />
        </>
      )}
      {hair === 'curls' && (
        <path
          d="M-37 -17q4 -13 15 -9 4 -13 17 -8 9 -11 20 -2 14 -5 17 9 7 3 7 11c-3-20-19-29-39-29s-34 10-37 28z"
          fill={hairColor}
          {...OUTLINE}
        />
      )}
      {hair === 'balding' && (
        <>
          <path d="M-39 9c-11-3-16-21-8-32 4-5 9-6 14-4-2 6 0 10 3 12-6 5-9 14-9 24z" fill={hairColor} {...OUTLINE} />
          <path d="M39 9c11-3 16-21 8-32-4-5-9-6-14-4 2 6 0 10-3 12 6 5 9 14 9 24z" fill={hairColor} {...OUTLINE} />
          <path d="M-8 -45q3 -9 12 -8M2 -45q6 -8 13 -4" {...LINE} stroke={hairShade} />
          <path d="M-13 -30q13 -4 26 0" {...LINE} strokeWidth={1.4} opacity={0.4} />
        </>
      )}

      <g transform={`translate(${look} 0)`}>
        <path
          d="M-26 -12q9 -7 19 -2M7 -14q10 -5 19 2"
          {...LINE}
          stroke={hair === 'balding' ? hairColor : hairShade}
          strokeWidth={hair === 'balding' ? 5.5 : 3}
        />
        <circle cx={-16} cy={1} r={3.4} fill={NAVY} />
        <circle cx={16} cy={1} r={3.4} fill={NAVY} />
        <path d="M-25 1l-5 -2M25 1l5 -2" {...LINE} strokeWidth={1.4} />
        <circle cx={-24} cy={15} r={6.5} fill={ROSE} opacity={0.55} />
        <circle cx={24} cy={15} r={6.5} fill={ROSE} opacity={0.55} />
        <path d="M2 4q7 12 -3 14" {...LINE} />
        <path d="M-18 19q-6 7 -3 14M18 19q6 7 3 14" {...LINE} strokeWidth={1.4} opacity={0.45} />
        {talking ? (
          <path d="M-11 26q11 -3 22 0q-3 13 -11 13t-11 -13z" fill="#8E3F45" {...OUTLINE} />
        ) : (
          <path d="M-12 28q12 11 24 0" {...LINE} strokeWidth={2.4} />
        )}
        {hair === 'balding' && (
          <path
            d="M0 21c7-4 18-2 21 8-7 3-14 2-21-3-7 5-14 6-21 3 3-10 14-12 21-8z"
            fill={hairColor}
            {...OUTLINE}
          />
        )}
        {glasses && (
          <g {...LINE} strokeWidth={2.4}>
            <rect x={-30} y={-9} width={26} height={21} rx={9} fill={WHITE} fillOpacity={0.18} />
            <rect x={4} y={-9} width={26} height={21} rx={9} fill={WHITE} fillOpacity={0.18} />
            <path d={`M-4 -1q4 -4 8 0M-30 -2L${-40 - look} -3M30 -2L${40 - look} -3`} />
          </g>
        )}
      </g>
    </g>
  );
}

/** A sleeve or leg: a thick rounded line with the same outline as everything else. */
export function Limb({ d, color, width = 30 }: { d: string; color: string; width?: number }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={NAVY} strokeWidth={width + 4} />
      <path d={d} stroke={color} strokeWidth={width} />
    </g>
  );
}
