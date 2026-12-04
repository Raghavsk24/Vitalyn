/** The cartoon doctors, one for each expert, drawn like the people on the landing page. */
import { Head, Limb, OUTLINE, type Hair } from '../landing/illustrations/people';
import {
  GREEN,
  GREEN_SHADE,
  GREEN_SOFT,
  NAVY,
  ROSE,
  SILVER,
  SKY,
  SKY_DEEP,
  SKY_SOFT,
  WHITE,
  CREAM,
} from '../landing/illustrations/palette';

interface Look {
  skin: string;
  hair: Hair;
  hairColor: string;
  hairShade: string;
  glasses: boolean;
  shirt: string;
  background: string;
  /** What the doctor holds up. */
  prop: 'brain' | 'gauge' | 'spine' | 'heart';
}

const LOOKS: Record<string, Look> = {
  memory: {
    skin: '#F2C9A5',
    hair: 'bun',
    hairColor: '#E3E6EC',
    hairShade: '#9BA2B4',
    glasses: true,
    shirt: SKY,
    background: SKY_SOFT,
    prop: 'brain',
  },
  'blood-pressure': {
    skin: '#B9815B',
    hair: 'balding',
    hairColor: '#4A4452',
    hairShade: '#2F2B36',
    glasses: false,
    shirt: GREEN,
    background: GREEN_SOFT,
    prop: 'gauge',
  },
  'back-pain': {
    skin: '#8A5A3F',
    hair: 'curls',
    hairColor: '#3B2E2A',
    hairShade: '#1F1816',
    glasses: true,
    shirt: SKY_DEEP,
    background: CREAM,
    prop: 'spine',
  },
  depression: {
    skin: '#F6D3B8',
    hair: 'bun',
    hairColor: '#A8704A',
    hairShade: '#7A4C30',
    glasses: false,
    shirt: GREEN_SHADE,
    background: SKY_SOFT,
    prop: 'heart',
  },
};

function Prop({ kind }: { kind: Look['prop'] }) {
  switch (kind) {
    case 'brain':
      return (
        <g {...OUTLINE}>
          <path
            d="M-22 6c-10-3-10-18 1-20 0-11 15-15 21-7 8-8 23-3 22 8 11 3 10 18-1 20-1 10-14 13-21 6-8 7-21 3-22-7z"
            fill={ROSE}
          />
          <path d="M0 -20v32M-14 -6q9 0 8 9M14 -8q-9 2-7 11" fill="none" />
        </g>
      );
    case 'gauge':
      return (
        <g {...OUTLINE}>
          <circle r={22} fill={WHITE} />
          <path d="M-14 6a15 15 0 0 1 28 0" fill="none" />
          <path d="M0 5l9-13" fill="none" strokeLinecap="round" />
          <circle cy={5} r={3} fill={NAVY} />
        </g>
      );
    case 'spine':
      return (
        <g {...OUTLINE} fill={WHITE}>
          {[-24, -12, 0, 12, 24].map((y, index) => (
            <rect key={y} x={-12 + [0, 3, 4, 2, -2][index]!} y={y - 5} width={22} height={10} rx={4} />
          ))}
        </g>
      );
    case 'heart':
      return (
        <path
          d="M0 20C-30 2-26-22-11-22c6 0 10 4 11 8 1-4 5-8 11-8 15 0 19 24-11 42z"
          fill={ROSE}
          {...OUTLINE}
        />
      );
  }
}

/** Decorative: the expert's name is always written next to the drawing. */
export function Doctor({
  expertId,
  talking = false,
  className,
}: {
  expertId: string;
  talking?: boolean;
  className?: string;
}) {
  const look = LOOKS[expertId] ?? LOOKS.memory!;
  return (
    <svg viewBox="0 0 220 220" aria-hidden="true" className={className}>
      <circle cx={110} cy={110} r={108} fill={look.background} />
      {/* Coat, shirt and lapels */}
      <path d="M40 214c0-48 26-70 70-70s70 22 70 70q-70 14-140 0z" fill={WHITE} {...OUTLINE} />
      <path d="M90 146l20 44 20-44q-20-8-40 0z" fill={look.shirt} {...OUTLINE} />
      <path d="M90 146l-12 22 32 22M130 146l12 22-32 22M110 190v28" fill="none" {...OUTLINE} />
      {/* Stethoscope */}
      <path d="M80 152c-8 22-6 34 4 42M140 152c6 14 6 22 2 28" fill="none" stroke={NAVY} strokeWidth={4} />
      <circle cx={142} cy={184} r={8} fill={SILVER} {...OUTLINE} />
      <Head x={110} y={96} talking={talking} {...look} />
      <Limb d="M58 208q-8-18 6-30" color={WHITE} width={20} />
      <g transform="translate(62 170)">
        <Prop kind={look.prop} />
      </g>
    </svg>
  );
}
