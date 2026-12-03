import { Drift } from '../motion';
import { Illustration } from './Illustration';
import { OrganizerArt } from './OrganizerArt';
import {
  CREAM,
  GREEN,
  GREEN_SHADE,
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

const SKIN = '#8D5B43';
const TOP = '#A7CDEF';
const SKIRT = '#4A4C6A';

/** An older woman in an armchair, in a planned spoken check-in with the phone. */
export function TalkingCheckIn() {
  return (
    <Illustration label="A picture of the planned voice check-in: an older woman with short white curls sits in an armchair with a cup of tea, talking with the phone on her Vitalyn organizer, which asks “How did you sleep?”. This feature is coming soon.">
      <circle cx={322} cy={240} r={222} fill={SKY_SOFT} />
      <ellipse cx={320} cy={450} rx={300} ry={20} fill={NAVY} opacity={0.07} />

      {/* Armchair. */}
      <path d="M366 420V196q0-62 62-62h80q62 0 62 62v224z" fill={GREEN} {...OUTLINE} />
      <path d="M392 150q-14 24-8 66M545 150q14 24 8 66" fill="none" {...OUTLINE} opacity={0.35} />

      <path d="M338 448V322q0-26 32-26t32 26v126z" fill={GREEN} {...OUTLINE} />

      {/* Top and neck. */}
      <path d="M451 208h34v36h-34z" fill={SKIN} {...OUTLINE} />
      <path d="M397 372c0-92 20-134 54-142h40c36 8 56 50 56 142z" fill={TOP} {...OUTLINE} />
      <path d="M448 230q21 28 44 0" fill={SKIN} {...OUTLINE} />

      <Head
        x={466}
        y={170}
        skin={SKIN}
        hair="curls"
        hairColor={SILVER}
        hairShade={SILVER_SHADE}
        glasses
        talking
        look={-9}
        tilt={-4}
      />

      {/* Lap and legs. */}
      <Limb d="M388 380L386 436" color={SKIRT} width={38} />
      <Limb d="M446 384L444 436" color={SKIRT} width={38} />
      <path d="M390 342h156q20 22 6 52H370q-14-30 20-52z" fill={SKIRT} {...OUTLINE} />
      <path d="M412 394q6-22 2-40" fill="none" {...OUTLINE} />
      <path d="M361 432h42q10 2 10 18h-62q0-14 10-18zM421 432h42q10 2 10 18h-62q0-14 10-18z" fill={NAVY} />

      {/* Chair arms, in front. */}
      <path d="M535 448V322q0-26 32-26t32 26v126z" fill={GREEN} {...OUTLINE} />
      <path d="M535 326q32 14 64 0" fill="none" {...OUTLINE} opacity={0.35} />

      {/* Arms holding a cup of tea. */}
      <Limb d="M416 268Q386 322 420 336L446 338" color={TOP} width={26} />
      <Limb d="M532 270Q558 326 520 340L494 340" color={TOP} width={26} />
      <path d="M489 312h8q14 1 12 13t-18 10" fill="none" stroke={NAVY} strokeWidth={8} />
      <path d="M489 312h8q14 1 12 13t-18 10" fill="none" stroke={WHITE} strokeWidth={3.5} />
      <path d="M447 304h46l-4 36q-19 10-38 0z" fill={WHITE} {...OUTLINE} />
      <path d="M450 316h40" fill="none" stroke={GREEN_SHADE} strokeWidth={5} />
      <path d="M438 325c8-6 20-4 22 4s-4 16-14 17q-10 1-12-8zM502 325c-8-6-20-4-22 4s4 16 14 17q10 1 12-8z" fill={SKIN} {...OUTLINE} />
      <Drift as="g" y={-6} opacity={0.35} seconds={4}>
        <path d="M460 292q-8-8 0-16M476 292q-8-8 0-16" fill="none" stroke={NAVY} strokeWidth={2} strokeLinecap="round" opacity={0.5} />
      </Drift>

      {/* Side table. */}
      <path d="M68 400v52M286 400v52" fill="none" stroke={NAVY} strokeWidth={14} strokeLinecap="round" />
      <path d="M68 400v52M286 400v52" fill="none" stroke={WOOD_SHADE} strokeWidth={10} strokeLinecap="round" />
      <path d="M42 322h268l14 74H28z" fill={WOOD} {...OUTLINE} />
      <path d="M28 396h296v14H28z" fill={WOOD_SHADE} {...OUTLINE} />

      <OrganizerArt id="voice" x={46} y={388} scale={1.1} screen="listening" />

      {/* The question the phone asks. */}
      <path
        d="M54 40h250q18 0 18 18v44q0 18-18 18H216l-22 28-2-28H54q-18 0-18-18V58q0-18 18-18z"
        fill={CREAM}
        {...OUTLINE}
      />
      <text x={179} y={88} textAnchor="middle" fontFamily="Arial, sans-serif" fontSize={22} fontWeight={700} fill={NAVY}>
        How did you sleep?
      </text>

      {/* Sound travelling between them. */}
      <g fill="none" stroke={NAVY} strokeWidth={3} strokeLinecap="round">
        <Drift as="g" x={-5} opacity={0.3} seconds={2.6}>
          <path d="M356 196q-10 12 0 24" />
        </Drift>
        <Drift as="g" x={-7} opacity={0.3} seconds={2.6} delay={0.35}>
          <path d="M337 188q-18 20 0 40" />
        </Drift>
      </g>
      <circle cx={602} cy={96} r={7} fill={SKY} />
      <circle cx={580} cy={122} r={4} fill={SKY} />
    </Illustration>
  );
}
