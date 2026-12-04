/**
 * An older woman at her table beside the finished Vitalyn device: a solid blue
 * body with a dark screen above 14 lidded compartments.
 */
import * as m from 'motion/react-m';
import { Illustration } from '../illustrations/Illustration';
import { PLUS_PATH } from '../illustrations/logo';
import {
  CREAM,
  DEVICE,
  DEVICE_DARK,
  GREEN,
  GREEN_SOFT,
  NAVY,
  SILVER,
  SILVER_SHADE,
  SKY,
  SKY_SOFT,
  WHITE,
  WOOD,
  WOOD_SHADE,
} from '../illustrations/palette';
import { Head, OUTLINE } from '../illustrations/people';
import { DeviceScreen } from './DeviceScreen';
import { DAYS, TimeOfDay, type Dose } from './schedule';
import type { Phase } from './useDay';

const SKIN = '#C98F6B';
const TIMES = Object.values(TimeOfDay);
const CELL = { width: 43, height: 27 };
/** The device has a finer outline than the people and furniture. */
const EDGE = { stroke: NAVY, strokeWidth: 1.4, strokeLinejoin: 'round' as const };

const cellCorner = (day: number, row: number) => ({
  x: 306 + day * 49 - row * 5,
  y: 373 + row * 35,
});

interface Point {
  x: number;
  y: number;
}

const SHOULDER_LEFT: Point = { x: 112, y: 262 };
const SHOULDER_RIGHT: Point = { x: 232, y: 262 };
const MOUTH: Point = { x: 189, y: 193 };
const REST_RIGHT: Point = { x: 248, y: 380 };
const REST_LEFT: Point = { x: 112, y: 382 };
const SIP: Point = { x: 146, y: 232 };

const MOVE = { duration: 0.75, ease: 'easeInOut' } as const;

/** A sleeve from the shoulder to the hand, bending towards `bend`. */
function Arm({ from, bend, to }: { from: Point; bend: Point; to: Point }) {
  const d = `M${from.x} ${from.y}Q${bend.x} ${bend.y} ${to.x} ${to.y}`;
  return (
    <g fill="none" strokeLinecap="round">
      <m.path d={d} initial={false} animate={{ d }} transition={MOVE} stroke={NAVY} strokeWidth={32} />
      <m.path d={d} initial={false} animate={{ d }} transition={MOVE} stroke={GREEN} strokeWidth={28} />
    </g>
  );
}

function Pills() {
  return (
    <g stroke={NAVY} strokeWidth={1.2}>
      <circle cx={-6} cy={0} r={5} fill={WHITE} />
      <rect x={-1} y={-2} width={15} height={8} rx={4} fill={GREEN} transform="rotate(-22 6 2)" />
    </g>
  );
}

function Glass() {
  return (
    <>
      <path d="M-20 -34h40l-4 62q-16 7 -32 0z" fill={WHITE} {...OUTLINE} />
      <path d="M-17 -8q17 6 34 0l-2 33q-15 6 -30 0z" fill={SKY} />
    </>
  );
}

function Device({ dose, index, emptied, phase }: { dose: Dose; index: number; emptied: boolean; phase: Phase }) {
  const time = dose.time === TimeOfDay.Morning ? '8:00 AM' : '8:00 PM';
  return (
    <g data-device>
      <defs>
        <linearGradient id="shell" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2F6FD2" />
          <stop offset="1" stopColor={DEVICE} />
        </linearGradient>
      </defs>
      <ellipse cx={546} cy={482} rx={285} ry={12} fill={NAVY} opacity={0.12} />

      {/* Screen housing and screen. */}
      <rect x={318} y={112} width={452} height={254} rx={26} fill="url(#shell)" {...EDGE} />
      <rect x={329} y={123} width={430} height={226} rx={17} fill={NAVY} />
      <DeviceScreen heading={`${DAYS[dose.day]!.slice(0, 3)} ${time}`} />
      <circle cx={544} cy={117.5} r={1.8} fill={NAVY} />

      {/* Tray deck and front. */}
      <path d="M298 362h492q8 0 10 9l12 79H278l11-80q2-8 9-8z" fill={DEVICE} {...EDGE} />
      <path d="M278 450h534v16q0 16-18 16H296q-18 0-18-16z" fill={DEVICE_DARK} {...EDGE} />

      {DAYS.flatMap((day, column) =>
        TIMES.map((slot, row) => {
          const { x, y } = cellCorner(column, row);
          const at = column * TIMES.length + row;
          const chosen = at === index;
          const empty = at < index || (chosen && emptied);
          const open = chosen && phase !== 'wait' && phase !== 'rest';
          return (
            <g key={`${day}-${slot}`} data-compartment>
              <rect
                x={x}
                y={y}
                {...CELL}
                rx={7}
                fill={DEVICE_DARK}
                stroke={chosen ? WHITE : NAVY}
                strokeWidth={chosen ? 2 : 0.8}
              />
              {!empty && (
                <g transform={`translate(${x + 20} ${y + 15}) scale(.9)`}>
                  <Pills />
                </g>
              )}
              {!open && (
                <rect x={x + 2} y={y + 2} width={CELL.width - 4} height={CELL.height - 4} rx={5} fill={WHITE} fillOpacity={0.14} />
              )}
            </g>
          );
        }),
      )}

      {/* Speaker. */}
      <g fill={DEVICE_DARK}>
        {[0, 1, 2, 3, 4].flatMap((row) =>
          [0, 1, 2, 3, 4, 5].map((column) => (
            <circle key={`${row}-${column}`} cx={680 + column * 17 - row} cy={378 + row * 14} r={2.6} />
          )),
        )}
      </g>

      <path d={PLUS_PATH} transform="translate(487 458) scale(.5)" fill={GREEN} />
      <text
        x={560}
        y={471}
        fontSize={13}
        fontWeight={700}
        letterSpacing={3.5}
        textAnchor="middle"
        fill={WHITE}
        fontFamily="Arial, sans-serif"
      >
        VITALYN
      </text>
      <circle cx={788} cy={466} r={3} fill={GREEN} />
    </g>
  );
}

export function DeviceScene({ dose, index, phase }: { dose: Dose; index: number; phase: Phase }) {
  const corner = cellCorner(dose.day, TIMES.indexOf(dose.time));
  const target = { x: corner.x + CELL.width / 2, y: corner.y + CELL.height / 2 };
  const atCell = phase === 'reach' || phase === 'grab';
  const atMouth = phase === 'mouth' || phase === 'swallow';
  const drinking = phase === 'drink';
  const holding = phase === 'grab' || phase === 'mouth';
  const emptied = holding || phase === 'swallow' || drinking || phase === 'rest';

  const right = atCell ? target : atMouth ? MOUTH : REST_RIGHT;
  const rightBend = atCell
    ? { x: 262, y: target.y + 28 }
    : atMouth
      ? { x: 304, y: 306 }
      : { x: 284, y: 344 };
  const left = drinking ? SIP : REST_LEFT;

  return (
    <Illustration
      viewBox="0 36 826 472"
      label="An older woman with silver hair and glasses takes her pills beside the Vitalyn device, whose screen shows an AI companion with heart, sleep, fitness and oxygen readings."
    >
      <circle cx={420} cy={272} r={234} fill={SKY_SOFT} />

      {/* Window. */}
      <rect x={22} y={72} width={96} height={128} rx={8} fill={WHITE} {...OUTLINE} />
      <path d="M70 72v128M22 132h96" fill="none" {...OUTLINE} />
      <path d="M30 124q18 -26 34 -4v4z" fill={GREEN_SOFT} />
      <circle cx={94} cy={102} r={11} fill={CREAM} />

      {/* Chair, neck and cardigan. */}
      <rect x={82} y={238} width={178} height={150} rx={26} fill={WOOD_SHADE} {...OUTLINE} />
      <path d="M154 196h34v34h-34z" fill={SKIN} {...OUTLINE} />
      <path d="M82 390c0-112 22-166 66-174h46c44 8 68 72 68 174z" fill={GREEN} {...OUTLINE} />
      <path d="M148 216q23 26 46 0l-12 144h-22z" fill={CREAM} {...OUTLINE} />

      <Head
        x={171}
        y={158}
        skin={SKIN}
        hair="bun"
        hairColor={SILVER}
        hairShade={SILVER_SHADE}
        glasses
        talking={atMouth || phase === 'rest'}
        look={5}
        tilt={drinking ? -9 : 5}
      />

      {/* Table. */}
      <path d="M26 362h774l20 120H6z" fill={WOOD} {...OUTLINE} />
      <path d="M6 482h814v18H6z" fill={WOOD_SHADE} {...OUTLINE} />

      <Device dose={dose} index={index} emptied={emptied} phase={phase} />

      {/* Arms, hands, glass and pills. */}
      <Arm from={SHOULDER_LEFT} bend={drinking ? { x: 62, y: 300 } : { x: 68, y: 344 }} to={left} />
      <m.g
        initial={false}
        animate={{ x: left.x + (drinking ? 12 : -48), y: left.y + (drinking ? -10 : 0) }}
        transition={MOVE}
      >
        <m.g initial={false} animate={{ rotate: drinking ? 38 : 0 }} transition={MOVE}>
          <Glass />
        </m.g>
      </m.g>
      <m.g initial={false} animate={{ x: left.x, y: left.y }} transition={MOVE}>
        <circle r={14} fill={SKIN} {...OUTLINE} />
      </m.g>

      <Arm from={SHOULDER_RIGHT} bend={rightBend} to={right} />
      <m.g initial={false} animate={{ x: right.x, y: right.y }} transition={MOVE}>
        <circle r={14} fill={SKIN} {...OUTLINE} />
        {holding && (
          <g data-held-pills transform="translate(-9 -7)">
            <Pills />
          </g>
        )}
      </m.g>

      {phase === 'swallow' && (
        <m.g
          initial={{ x: 183, y: 196, opacity: 1 }}
          animate={{ x: 172, y: 238, opacity: 0 }}
          transition={{ duration: 0.65 }}
        >
          <Pills />
        </m.g>
      )}
    </Illustration>
  );
}
