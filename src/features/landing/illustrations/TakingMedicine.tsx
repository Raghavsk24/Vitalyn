import { Drift } from '../motion';
import { Illustration } from './Illustration';
import { compartmentCentre, OrganizerArt } from './OrganizerArt';
import {
  CREAM,
  GREEN,
  GREEN_SHADE,
  GREEN_SOFT,
  NAVY,
  SILVER,
  SILVER_SHADE,
  SKY,
  SKY_SOFT,
  WHITE,
  WOOD,
  WOOD_SHADE,
} from './palette';
import { Head, Limb, OUTLINE } from './people';

const SKIN = '#C98F6B';
const ORGANIZER = { x: 268, y: 434, scale: 1.45 };

/** An older woman at her kitchen table, putting a pill back over its compartment. */
export function TakingMedicine() {
  const [cx, cy] = compartmentCentre(0, 0);
  const pillX = ORGANIZER.x + cx * ORGANIZER.scale;
  const pillY = ORGANIZER.y + cy * ORGANIZER.scale - 17;
  return (
    <Illustration label="An older woman with silver hair and glasses sits at her kitchen table and takes a pill from the Monday evening compartment of the Vitalyn organizer. Her phone stands in the organizer and shows an “I took it” button.">
      <circle cx={338} cy={236} r={222} fill={SKY_SOFT} />

      {/* Window and shelf. */}
      <rect x={22} y={52} width={96} height={128} rx={8} fill={WHITE} {...OUTLINE} />
      <path d="M70 52v128M22 112h96" fill="none" {...OUTLINE} />
      <path d="M30 104q18 -26 34 -4v4z" fill={GREEN_SOFT} />
      <circle cx={94} cy={82} r={11} fill={CREAM} />
      <path d="M502 106h112" fill="none" {...OUTLINE} strokeWidth={4} />
      <path
        d="M548 80c-22-2-30-18-28-30 16 0 28 10 28 30zM550 80c0-22 12-36 30-38 2 18-10 36-30 38zM549 80c-8-18-4-34 2-42 8 10 8 28-2 42z"
        fill={GREEN}
        {...OUTLINE}
      />
      <path d="M531 80h38l-5 24h-28z" fill={WOOD_SHADE} {...OUTLINE} />

      {/* Chair back. */}
      <rect x={82} y={238} width={178} height={140} rx={26} fill={WOOD_SHADE} {...OUTLINE} />

      {/* Cardigan over a light top. */}
      <path d="M154 196h34v34h-34z" fill={SKIN} {...OUTLINE} />
      <path
        d="M82 380c0-102 22-156 66-164h46c44 8 68 62 68 164z"
        fill={GREEN}
        {...OUTLINE}
      />
      <path d="M148 216q23 26 46 0l-12 134h-22z" fill={CREAM} {...OUTLINE} />
      <path d="M148 216l-6 24 20 18M194 216l6 24-20 18" fill="none" {...OUTLINE} />
      <path d="M152 222q19 40 38 0" fill="none" stroke={WHITE} strokeWidth={3} strokeDasharray="1 7" strokeLinecap="round" />

      <Head
        x={171}
        y={158}
        skin={SKIN}
        hair="bun"
        hairColor={SILVER}
        hairShade={SILVER_SHADE}
        glasses
        look={5}
        tilt={5}
      />

      {/* Table. */}
      <path d="M34 342h572l20 108H14z" fill={WOOD} {...OUTLINE} />
      <path d="M14 450h612v18H14z" fill={WOOD_SHADE} {...OUTLINE} />

      {/* A glass of water. */}
      <path d="M44 336h46l-5 70q-18 8-36 0z" fill={WHITE} {...OUTLINE} />
      <path d="M47 362q20 7 40 0l-3 40q-17 6-34 0z" fill={SKY} />

      <OrganizerArt id="hero" {...ORGANIZER} />

      {/* Left arm resting, right arm reaching to the compartment. */}
      <Limb d="M112 262Q76 322 104 356Q122 370 158 366" color={GREEN} />
      <path
        d="M158 353c16-6 38-1 40 9 1 5-5 7-11 6 4 8-4 13-15 12-10-1-20-3-22-9z"
        fill={SKIN}
        {...OUTLINE}
      />
      <Limb d={`M232 262Q248 332 ${pillX - 54} ${pillY - 8}`} color={GREEN} />
      <path
        d={`M${pillX - 48} ${pillY - 22}c14-6 34-4 46 8 4 5-1 10-7 7l-12-6c-1 6 3 10 6 14 2 6-4 9-9 5-8-6-18-8-27-9z`}
        fill={SKIN}
        {...OUTLINE}
      />
      <path d={`M${pillX - 56} ${pillY - 24}l10 29`} fill="none" stroke={GREEN_SHADE} strokeWidth={8} />
      <Drift as="g" y={-5} seconds={3.2}>
        <rect
          x={pillX - 5}
          y={pillY - 8}
          width={19}
          height={10}
          rx={5}
          fill={WHITE}
          stroke={NAVY}
          strokeWidth={2}
          transform={`rotate(28 ${pillX + 4} ${pillY - 3})`}
        />
      </Drift>
    </Illustration>
  );
}
