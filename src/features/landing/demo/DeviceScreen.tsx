/** What the device shows: its AI companion, and the day's health readings. */
import * as m from 'motion/react-m';
import { GREEN, NAVY, WHITE } from '../illustrations/palette';
import { useReducedMotion } from '../motion';
import { useCycle } from './useDay';

export const INSIGHTS = [
  { topic: 'Heart', lines: ['Your heart rate is steady', 'and resting well today.'] },
  { topic: 'Sleep', lines: ['You slept 7 hours 20 minutes,', 'longer than the night before.'] },
  { topic: 'Fitness', lines: ['A short walk after lunch', 'would reach your step goal.'] },
  { topic: 'Vitals', lines: ['Oxygen and blood pressure', 'are in your usual range.'] },
] as const;

const MUTED = '#B4B6C6';

/** The AI: a green dot with a ring that breathes slowly. */
function Orb() {
  const still = useReducedMotion();
  return (
    <g transform="translate(372 198)">
      <m.circle
        r={24}
        fill="none"
        stroke={GREEN}
        strokeOpacity={0.45}
        animate={still ? undefined : { scale: [1, 1.12, 1] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      />
      <circle r={17} fill={GREEN} />
      <path d="M-7 -2v4M-2.5 -6v12M2.5 -4v8M7 -2v4" stroke={NAVY} strokeWidth={2.2} strokeLinecap="round" />
    </g>
  );
}

function Reading({
  x,
  label,
  value,
  unit,
  active,
  children,
}: {
  x: number;
  label: string;
  value: string;
  unit: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <g transform={`translate(${x} 242)`}>
      <rect width={96} height={94} rx={10} fill={WHITE} fillOpacity={active ? 0.12 : 0.05} />
      <text x={10} y={18} fontSize={10.5} fill={active ? GREEN : MUTED}>
        {label}
      </text>
      <text x={10} y={41} fontSize={18} fontWeight={600} fill={WHITE}>
        {value}
      </text>
      <text x={10} y={55} fontSize={9.5} fill={MUTED}>
        {unit}
      </text>
      {children}
    </g>
  );
}

export function DeviceScreen({ heading }: { heading: string }) {
  const at = useCycle(INSIGHTS.length, 3600);
  const still = useReducedMotion();
  const insight = INSIGHTS[at]!;
  const active = (topic: string) => insight.topic === topic;
  return (
    <g data-screen-ui fontFamily="system-ui, 'Segoe UI', Arial, sans-serif">
      <text x={346} y={148} fontSize={11} fontWeight={600} letterSpacing={1} fill={WHITE}>
        VITALYN AI
      </text>
      <text x={742} y={148} fontSize={10.5} textAnchor="end" fill={MUTED}>
        {heading}
      </text>

      <Orb />
      <m.g
        key={insight.topic}
        initial={still ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
      >
        <text x={414} y={193} fontSize={16} fill={WHITE}>
          <tspan x={414}>{insight.lines[0]}</tspan>
          <tspan x={414} dy={22}>
            {insight.lines[1]}
          </tspan>
        </text>
      </m.g>

      <Reading x={340} label="Heart" value="72" unit="bpm, resting" active={active('Heart')}>
        <path d="M10 77h18l5-11 7 20 6-14 4 5h36" fill="none" stroke={GREEN} strokeWidth={1.6} strokeLinejoin="round" />
      </Reading>
      <Reading x={444} label="Sleep" value="7h 20m" unit="last night" active={active('Sleep')}>
        {[13, 20, 11, 23, 17, 9, 19, 15].map((height, index) => (
          <rect key={index} x={10 + index * 9.8} y={85 - height} width={5} height={height} rx={2} fill={GREEN} />
        ))}
      </Reading>
      <Reading x={548} label="Fitness" value="3,240" unit="steps today" active={active('Fitness')}>
        <rect x={10} y={74} width={76} height={5} rx={2.5} fill={WHITE} fillOpacity={0.15} />
        <rect x={10} y={74} width={50} height={5} rx={2.5} fill={GREEN} />
      </Reading>
      <Reading x={652} label="Vitals" value="98%" unit="blood oxygen" active={active('Vitals')}>
        <text x={10} y={80} fontSize={11} fill={GREEN}>
          BP 122 / 78
        </text>
      </Reading>
    </g>
  );
}
