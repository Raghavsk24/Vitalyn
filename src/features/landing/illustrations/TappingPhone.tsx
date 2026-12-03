import { Drift } from '../motion';
import { Illustration } from './Illustration';
import { OrganizerArt, phoneButtonCentre } from './OrganizerArt';
import {
  GREEN_SOFT,
  NAVY,
  SILVER,
  SILVER_SHADE,
  SKY,
  SKY_SHADE,
  WHITE,
  WOOD,
  WOOD_SHADE,
} from './palette';
import { Head, Limb, OUTLINE } from './people';

const SKIN = '#F0C3A0';
const SWEATER = '#4A4C6A';
const ORGANIZER = { x: 46, y: 428, scale: 1.5 };

/** An older man tapping “I took it” on the phone in the organizer. */
export function TappingPhone() {
  const [bx, by] = phoneButtonCentre;
  const tipX = ORGANIZER.x + bx * ORGANIZER.scale + 40;
  const tipY = ORGANIZER.y + by * ORGANIZER.scale + 9;
  return (
    <Illustration label="An older man with white hair, a moustache and glasses taps the “I took it” button on the phone that stands in his Vitalyn pill organizer.">
      <circle cx={330} cy={232} r={220} fill={GREEN_SOFT} />

      {/* A clock on the wall. */}
      <circle cx={576} cy={80} r={34} fill={WHITE} {...OUTLINE} />
      <path d="M576 60v20l14 8" fill="none" {...OUTLINE} strokeWidth={3} strokeLinecap="round" />

      <rect x={392} y={218} width={178} height={160} rx={28} fill={WOOD_SHADE} {...OUTLINE} />

      <path d="M462 188h36v36h-36z" fill={SKIN} {...OUTLINE} />
      <path d="M386 380c0-110 26-162 70-170h50c46 8 70 62 70 170z" fill={SWEATER} {...OUTLINE} />
      <path d="M454 211l26 30 28-30-12-4h-32z" fill={WHITE} {...OUTLINE} />
      <path d="M454 211l8 34 18-4 20 6 8-36" fill="none" {...OUTLINE} />
      <path d="M481 241v112" fill="none" {...OUTLINE} />
      <circle cx={491} cy={272} r={4} fill={SKY} />
      <circle cx={491} cy={306} r={4} fill={SKY} />

      <Head
        x={480}
        y={148}
        skin={SKIN}
        hair="balding"
        hairColor={SILVER}
        hairShade={SILVER_SHADE}
        glasses
        look={-8}
        tilt={-5}
      />

      <path d="M34 340h572l20 108H14z" fill={WOOD} {...OUTLINE} />
      <path d="M14 448h612v18H14z" fill={WOOD_SHADE} {...OUTLINE} />

      <OrganizerArt id="tap" {...ORGANIZER} />

      {/* A ring where the finger meets the screen. */}
      <Drift as="g" opacity={0.25} seconds={2.8}>
        <circle cx={tipX} cy={tipY} r={17} fill="none" stroke={NAVY} strokeWidth={2.5} strokeDasharray="4 6" />
      </Drift>

      {/* Reaching arm and pointing hand. */}
      <Limb d={`M424 266Q388 340 ${tipX + 62} ${tipY + 20}`} color={SWEATER} />
      <path
        d={`M${tipX + 1} ${tipY - 3}c3-5 9-4 14-1l18 9c8-8 21-8 31 0l-8 32c-10 6-24 4-31-5-6 2-12-2-9-7-7 1-10-6-4-9-4-3-3-8 1-10l-9-3c-5-2-6-3-3-6z`}
        fill={SKIN}
        {...OUTLINE}
      />

      {/* The other arm resting beside a mug. */}
      <Limb d="M542 268Q590 330 566 372Q546 390 500 386" color={SWEATER} />
      <path
        d="M501 372c-17-5-38 0-40 11-1 6 6 7 12 6-4 8 5 13 16 12s20-4 21-10z"
        fill={SKIN}
        {...OUTLINE}
      />
      <path d="M422 348h12q17 2 15 17t-22 13" fill="none" stroke={NAVY} strokeWidth={9} />
      <path d="M422 348h12q17 2 15 17t-22 13" fill="none" stroke={SKY} strokeWidth={4} />
      <path d="M390 338h42l-3 52q-18 8-36 0z" fill={SKY} {...OUTLINE} />
      <ellipse cx={411} cy={338} rx={21} ry={6} fill={SKY_SHADE} {...OUTLINE} />
    </Illustration>
  );
}
