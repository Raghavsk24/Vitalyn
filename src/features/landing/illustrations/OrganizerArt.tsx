/**
 * The printed organizer with a phone in its stand, projected from the dimensions
 * in cad/src/pill_organizer.scad (millimetres): x runs left to right, y front to
 * back and z up. The view is from the front, a little right of centre and above.
 */
import type { ReactNode } from 'react';
import { GREEN, GREEN_SHADE, NAVY, SKY, SKY_DEEP, SKY_SHADE, SKY_SOFT, WHITE } from './palette';

const WIDTH = 179.8;
const DEPTH = 143.9;
const HEIGHT = 19.6;
const CELL_W = 22;
const CELL_D = 25;
const WALL = 1.6;
const TIME_STRIP = 13;
const APRON = 20;
const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const LABEL_Y = APRON + 2 * CELL_D + 3 * WALL + 4.5;

const SHEAR = 0.35;
const RISE = 0.9;
const RECEDE = 0.55;

/** The screen position of a point on the model. */
export function project(x: number, y: number, z: number): [number, number] {
  return [x + SHEAR * y, -(RISE * z + RECEDE * y)];
}

type Point = [number, number, number];
const points = (corners: Point[]) =>
  corners.map((corner) => project(...corner).map((v) => v.toFixed(1)).join(',')).join(' ');

/** Maps flat drawing coordinates (right, towards the front) onto a level surface. */
const onSurface = (x: number, y: number, z: number) => {
  const [e, f] = project(x, y, z);
  return `matrix(1 0 ${-SHEAR} ${RECEDE} ${e.toFixed(1)} ${f.toFixed(1)})`;
};

function Face({ corners, fill }: { corners: Point[]; fill: string }) {
  return (
    <polygon
      points={points(corners)}
      fill={fill}
      stroke={NAVY}
      strokeWidth={0.9}
      strokeLinejoin="round"
    />
  );
}

const cellX = (day: number) => TIME_STRIP + WALL + day * (CELL_W + WALL);
const cellY = (row: number) => APRON + WALL + row * (CELL_D + WALL);

/** Row 0 is the front (PM) row, row 1 the back (AM) row. */
function Compartment({
  id,
  day,
  row,
  pills,
}: {
  id: string;
  day: number;
  row: number;
  pills: boolean;
}) {
  const x = cellX(day);
  const y = cellY(row);
  const clip = `${id}-cell-${day}-${row}`;
  const opening: Point[] = [
    [x, y, HEIGHT],
    [x + CELL_W, y, HEIGHT],
    [x + CELL_W, y + CELL_D, HEIGHT],
    [x, y + CELL_D, HEIGHT],
  ];
  const [cx, cy] = project(x + 8, y + 16, 15);
  return (
    <g>
      <clipPath id={clip}>
        <polygon points={points(opening)} />
      </clipPath>
      <polygon points={points(opening)} fill={SKY_DEEP} />
      <g clipPath={`url(#${clip})`}>
        {/* The curved floor, seen through the opening. */}
        <polygon
          points={points([
            [x + 4, y, 12],
            [x + CELL_W, y, 12],
            [x + CELL_W, y + CELL_D - 6, 12],
            [x + 4, y + CELL_D - 6, 12],
          ])}
          fill={SKY_SHADE}
        />
        {pills && (
          <g stroke={NAVY} strokeWidth={0.7}>
            <ellipse cx={cx} cy={cy} rx={4.6} ry={3} fill={WHITE} />
            <rect
              x={cx + 2}
              y={cy - 1}
              width={10}
              height={4.6}
              rx={2.3}
              fill={GREEN}
              transform={`rotate(-18 ${cx + 7} ${cy + 1})`}
            />
          </g>
        )}
      </g>
      <polygon points={points(opening)} fill="none" stroke={NAVY} strokeWidth={0.7} />
    </g>
  );
}

const SIN = 0.342;
const COS = 0.94;
const SLOT_BACK: [number, number] = [102.7, 8.34];
const REST_TOP: [number, number] = [128.4, 78.8];
const REST_BACK: [number, number] = [135.9, 76.1];
const REST_X = 39.9;
const REST_W = 100;

const PHONE_W = 72;
const PHONE_X = (WIDTH - PHONE_W) / 2;
const PHONE_T = 8;
/** Where the phone's front face comes out of the slot, and where it ends. */
const PHONE_FOOT = 9.1;
const PHONE_H = 147;

/** A point on the phone: across, up along the leaning phone, and how far behind its face. */
const phonePoint = (x: number, s: number, behind = 0): Point => [
  x,
  SLOT_BACK[0] - COS * (PHONE_T - behind) + SIN * s,
  SLOT_BACK[1] + SIN * (PHONE_T - behind) + COS * s,
];

export type PhoneScreen = 'dose' | 'listening';

function Screen({ screen }: { screen: PhoneScreen }) {
  // Local coordinates: 64 wide and 128 tall, from the top left of the screen.
  const [e, f] = project(...phonePoint(PHONE_X + 4, PHONE_H - 5));
  const matrix = `matrix(1 0 ${(-SHEAR * SIN).toFixed(4)} ${(RISE * COS + RECEDE * SIN).toFixed(4)} ${e.toFixed(1)} ${f.toFixed(1)})`;
  return (
    <g transform={matrix} fontFamily="Arial, sans-serif" fontWeight={700} textAnchor="middle">
      <rect width={64} height={128} rx={6} fill={WHITE} />
      <rect x={22} y={4} width={20} height={4} rx={2} fill={NAVY} />
      {screen === 'dose' ? (
        <>
          <text x={32} y={23} fontSize={8} fill={NAVY}>
            Monday AM
          </text>
          <rect x={8} y={31} width={48} height={42} rx={5} fill={SKY_SOFT} />
          <circle cx={26} cy={49} r={7} fill={WHITE} stroke={NAVY} strokeWidth={1.4} />
          <rect
            x={30}
            y={50}
            width={19}
            height={9}
            rx={4.5}
            fill={GREEN}
            stroke={NAVY}
            strokeWidth={1.4}
            transform="rotate(-24 39 54)"
          />
          <rect x={8} y={82} width={48} height={20} rx={5} fill={GREEN} />
          <text x={32} y={95} fontSize={8.5} fill={NAVY}>
            I took it
          </text>
          <rect x={8} y={107} width={48} height={13} rx={4} fill={WHITE} stroke={NAVY} />
          <text x={32} y={116} fontSize={7} fill={NAVY}>
            Skip
          </text>
        </>
      ) : (
        <>
          <text x={32} y={23} fontSize={8} fill={NAVY}>
            Check-in
          </text>
          <circle cx={32} cy={60} r={24} fill={SKY_SOFT} />
          <circle cx={32} cy={60} r={16} fill={SKY} />
          <g stroke={NAVY} strokeWidth={3} strokeLinecap="round">
            <path d="M22 57v6M27 52v16M32 55v10M37 50v20M42 57v6" />
          </g>
          <rect x={8} y={96} width={48} height={18} rx={9} fill={NAVY} />
          <text x={32} y={107.5} fontSize={6.8} fill={WHITE}>
            Coming soon
          </text>
        </>
      )}
    </g>
  );
}

function Phone({ screen }: { screen: PhoneScreen }) {
  const left = PHONE_X;
  const right = PHONE_X + PHONE_W;
  return (
    <g>
      <Face
        fill="#45475C"
        corners={[
          phonePoint(right, PHONE_FOOT),
          phonePoint(right, PHONE_H),
          phonePoint(right, PHONE_H, PHONE_T),
          phonePoint(right, PHONE_FOOT, PHONE_T),
        ]}
      />
      <Face
        fill="#45475C"
        corners={[
          phonePoint(left, PHONE_H),
          phonePoint(right, PHONE_H),
          phonePoint(right, PHONE_H, PHONE_T),
          phonePoint(left, PHONE_H, PHONE_T),
        ]}
      />
      <Face
        fill={NAVY}
        corners={[
          phonePoint(left, PHONE_FOOT),
          phonePoint(right, PHONE_FOOT),
          phonePoint(right, PHONE_H),
          phonePoint(left, PHONE_H),
        ]}
      />
      <Screen screen={screen} />
    </g>
  );
}

/** The cross from cad/assets/logo_plus.svg, about 30 units square. */
export const PLUS_PATH =
  'M10.35 10.45V4.97C10.35 2.28 12.53.1 15.22.1s4.96 2.2 4.96 4.89v5.46h5.45c2.7 0 4.89 2.18 4.89 4.89s-2.2 4.93-4.89 4.93h-5.46v5.46c0 2.7-2.19 4.89-4.89 4.89s-4.93-2.19-4.93-4.89v-5.46H4.87C2.18 20.27 0 18.1 0 15.41s2.2-4.96 4.89-4.96z';

/**
 * Draws the organizer as SVG. Its front left bottom corner is at (x, y) of the
 * surrounding drawing; it is about 230 wide and 215 tall at scale 1. Use one per
 * page for each `id`.
 */
export function OrganizerArt({
  id,
  x,
  y,
  scale = 1,
  screen = 'dose',
  children,
}: {
  id: string;
  x: number;
  y: number;
  scale?: number;
  screen?: PhoneScreen;
  /** Drawn on top, in the organizer's own coordinates. */
  children?: ReactNode;
}) {
  const restRight = REST_X + REST_W;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} data-organizer>
      <ellipse cx={118} cy={-30} rx={142} ry={34} fill={NAVY} opacity={0.08} />
      <Face
        fill={SKY_SHADE}
        corners={[
          [0, 0, 0],
          [WIDTH, 0, 0],
          [WIDTH, 0, HEIGHT],
          [0, 0, HEIGHT],
        ]}
      />
      <Face
        fill={SKY_DEEP}
        corners={[
          [WIDTH, 0, 0],
          [WIDTH, DEPTH, 0],
          [WIDTH, DEPTH, HEIGHT],
          [WIDTH, 0, HEIGHT],
        ]}
      />
      <Face
        fill={SKY}
        corners={[
          [0, 0, HEIGHT],
          [WIDTH, 0, HEIGHT],
          [WIDTH, DEPTH, HEIGHT],
          [0, DEPTH, HEIGHT],
        ]}
      />

      {/* Compartments, back row first. */}
      {[1, 0].map((row) =>
        DAYS.map((day, index) => (
          <g key={`${day}-${row}`} data-compartment>
            <Compartment id={id} day={index} row={row} pills={row === 0 ? index % 3 !== 1 : index > 0} />
          </g>
        )),
      )}

      <g fontFamily="Arial, sans-serif" fontWeight={700} textAnchor="middle" fill={NAVY}>
        {DAYS.map((day, index) => (
          <g key={day} transform={onSurface(cellX(index) + CELL_W / 2, LABEL_Y, HEIGHT)}>
            <rect x={-10} y={-4.5} width={20} height={9} rx={4.4} fill={GREEN} />
            <text y={2.4} fontSize={6.6}>
              {day}
            </text>
          </g>
        ))}
        {['PM', 'AM'].map((time, row) => (
          <g key={time} transform={onSurface(7.3, cellY(row) + CELL_D / 2, HEIGHT)}>
            <rect x={-6.4} y={-5} width={12.8} height={10} rx={4.9} fill={GREEN} />
            <text y={2.4} fontSize={6.4}>
              {time}
            </text>
          </g>
        ))}
        <g transform={onSurface(WIDTH / 2, APRON / 2 + 0.4, HEIGHT)}>
          <rect x={-46} y={-9} width={92} height={18} rx={5} fill={WHITE} />
          <path d={PLUS_PATH} transform="translate(-39 -6.5) scale(.42)" fill={GREEN_SHADE} />
          <text x={9} y={5} fontSize={13.5} textLength={59} lengthAdjust="spacingAndGlyphs">
            VITALYN
          </text>
        </g>
      </g>

      {/* The phone slot across the tray. */}
      <Face
        fill={SKY_DEEP}
        corners={[
          [0, 87.7, HEIGHT],
          [WIDTH, 87.7, HEIGHT],
          [WIDTH, 106.8, HEIGHT],
          [0, 106.8, HEIGHT],
        ]}
      />

      {/* Backrest. */}
      <Face
        fill={SKY_DEEP}
        corners={[
          [restRight, 106.8, HEIGHT],
          [restRight, ...REST_TOP],
          [restRight, ...REST_BACK],
          [restRight, 141.8, HEIGHT],
        ]}
      />
      <Face
        fill="#9DC3E6"
        corners={[
          [REST_X, 106.8, HEIGHT],
          [restRight, 106.8, HEIGHT],
          [restRight, ...REST_TOP],
          [REST_X, ...REST_TOP],
        ]}
      />
      <Face
        fill={SKY_SOFT}
        corners={[
          [REST_X, ...REST_TOP],
          [restRight, ...REST_TOP],
          [restRight, ...REST_BACK],
          [REST_X, ...REST_BACK],
        ]}
      />

      <Phone screen={screen} />
      {/* The front edge of the slot stays in front of the phone. */}
      <polyline
        points={points([
          [0, 87.7, HEIGHT],
          [WIDTH, 87.7, HEIGHT],
        ])}
        stroke={NAVY}
        strokeWidth={0.9}
      />
      {children}
    </g>
  );
}

/** Where hands reach: the top of a compartment, and the green button on the phone. */
export const compartmentCentre = (day: number, row: number) =>
  project(cellX(day) + CELL_W / 2, cellY(row) + CELL_D / 2, HEIGHT);
export const phoneButtonCentre = project(...phonePoint(WIDTH / 2, PHONE_H - 5 - 92));
