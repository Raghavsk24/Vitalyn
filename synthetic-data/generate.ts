/**
 * Writes `health-sample.json`: invented wearable readings, cuff readings and
 * voice agent conversations for one invented older adult. Nothing here was
 * measured or said by anyone.
 *
 * Run with `node synthetic-data/generate.ts`. The output depends only on this
 * file: no clock, no `Math.random`. Dates are stored as `daysAgo` (1 is
 * yesterday) so the website can show them relative to today.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

export const SEED = 20260101;
export const DAYS = 35;
/** The last week differs from the weeks before, so there is something to notice. */
const RECENT_DAYS = 7;
/** Nights without the watch, so the website has to cope with gaps. */
const NIGHTS_WITHOUT_WATCH = [4, 19];

/** mulberry32: a small seeded generator returning numbers in [0, 1). */
function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (value: number, digits = 0) => Number(value.toFixed(digits));
const pad = (value: number) => String(value).padStart(2, '0');

function createDay(daysAgo: number, random: () => number) {
  /** A number within `spread` of `center`, more often near it. */
  const around = (center: number, spread: number, digits = 0) =>
    round(center + (random() + random() - 1) * spread, digits);
  const recent = daysAgo <= RECENT_DAYS;

  const resting = around(recent ? 69 : 62, 3);
  const heart = {
    min: resting - around(8, 3),
    avg: resting + around(12, 4),
    max: resting + around(48, 14),
    resting,
    walkingAvg: resting + around(34, 6),
    hrvMs: around(recent ? 24 : 32, 5),
  };

  const noWatch = NIGHTS_WITHOUT_WATCH.includes(daysAgo);
  // Drawn even for a missing night, so a gap does not shift later days.
  const asleep = around(recent ? 332 : 418, 40);
  const rem = round(asleep * around(0.21, 0.04, 3));
  const deep = round(asleep * around(0.14, 0.04, 3));
  const sleep = {
    remMin: rem,
    deepMin: deep,
    coreMin: asleep - rem - deep,
    awakeMin: around(recent ? 52 : 31, 14),
  };
  const bloodOxygenAvg = around(95.8, 1.2, 1);
  const bloodOxygen = { avg: bloodOxygenAvg, min: round(bloodOxygenAvg - around(3.2, 1.4, 1), 1) };
  const respiratoryRate = around(recent ? 15.4 : 14.8, 1, 1);
  const wristTempF = around(0, 0.7, 1);

  const mobility = {
    steadinessPct: around(recent ? 68 : 74, 5),
    walkingSpeedMph: around(recent ? 2.14 : 2.3, 0.14, 2),
    stepLengthIn: around(recent ? 23.1 : 24, 0.9, 1),
    doubleSupportPct: around(recent ? 31.4 : 30.2, 1.4, 1),
    asymmetryPct: Math.max(0, around(recent ? 5.2 : 3.4, 2.2, 1)),
  };

  const steps = around(recent ? 2750 : 4300, 900);
  const activity = {
    steps,
    distanceMi: round(steps * (mobility.stepLengthIn / 63360), 2),
    activeKcal: round(steps * 0.052 + around(45, 25)),
    exerciseMin: Math.max(0, around(recent ? 8 : 19, 9)),
    standHours: around(recent ? 7 : 9, 2),
    flights: Math.max(0, around(recent ? 1 : 3, 2)),
  };

  const environment = {
    noiseDb: around(54, 8),
    daylightMin: Math.max(0, around(recent ? 31 : 68, 24)),
    mindfulMin: Math.max(0, around(5, 6)),
  };

  const cuffTime = `08:${pad(around(25, 20))}`;
  const systolic = around(recent ? 137 : 130, 8);
  const diastolic = around(recent ? 83 : 79, 5);
  // No reading on some days, as with a real cuff.
  const measured = random() > 0.2 || daysAgo === 1;

  return {
    daysAgo,
    heart,
    bloodOxygen: noWatch ? null : bloodOxygen,
    respiratoryRate: noWatch ? null : respiratoryRate,
    wristTempF: noWatch ? null : wristTempF,
    sleep: noWatch ? null : sleep,
    mobility,
    activity,
    environment,
    bloodPressure: measured ? { time: cuffTime, systolic, diastolic } : null,
  };
}

/** One reading an hour through yesterday, inside that day's lowest and highest. */
function createHourlyHeartRate(
  { min, avg, max }: { min: number; avg: number; max: number },
  random: () => number,
) {
  const walkHour = 10;
  return Array.from({ length: 24 }, (_, hour) => {
    const asleep = hour < 6 || hour >= 23;
    const center = asleep ? min + 4 : avg + 2;
    const value = round(center + (random() + random() - 1) * 7);
    const bpm = hour === 3 ? min : hour === walkHour ? max : Math.min(max, Math.max(min, value));
    return { time: `${pad(hour)}:00`, bpm };
  });
}

const ECG = [
  { daysAgo: 29, time: '09:12', result: 'Sinus rhythm', averageBpm: 64 },
  { daysAgo: 15, time: '19:40', result: 'Inconclusive', averageBpm: 71 },
  { daysAgo: 15, time: '19:43', result: 'Sinus rhythm', averageBpm: 69 },
  { daysAgo: 3, time: '14:26', result: 'Sinus rhythm', averageBpm: 88 },
];

const CARDIO_FITNESS = [
  { daysAgo: 33, vo2Max: 22.4 },
  { daysAgo: 26, vo2Max: 22.6 },
  { daysAgo: 19, vo2Max: 22.1 },
  { daysAgo: 12, vo2Max: 21.9 },
  { daysAgo: 5, vo2Max: 21.2 },
];

/** Notifications and falls. No irregular rhythm, low heart rate or sleep apnea ones happened. */
const EVENTS = [
  {
    daysAgo: 18,
    time: '07:05',
    kind: 'fall',
    detail: 'The watch detected a hard fall. The wearer answered that they were OK.',
  },
  {
    daysAgo: 12,
    time: '10:00',
    kind: 'hypertension',
    detail: 'The watch sent a possible hypertension notification. It is not a blood pressure reading.',
  },
  {
    daysAgo: 3,
    time: '14:20',
    kind: 'high_heart_rate',
    detail: 'Heart rate stayed above 120 BPM for 10 minutes while the wearer seemed inactive.',
  },
];

interface Turn {
  speaker: 'agent' | 'patient';
  text: string;
}

const agent = (text: string): Turn => ({ speaker: 'agent', text });
const patient = (text: string): Turn => ({ speaker: 'patient', text });

const CONVERSATIONS = [
  {
    daysAgo: 13,
    time: '08:10',
    turns: [
      agent('Good morning. How are you feeling today?'),
      patient('Pretty good. I slept right through until six.'),
      agent('Have you had breakfast?'),
      patient('Oatmeal and a banana. I am going to walk to the mailbox and back.'),
      agent('Is anything hurting?'),
      patient('Nothing worth mentioning.'),
    ],
    insights: {
      mood: { label: 'Good', score: 4 },
      sleep: 'Said they slept through until six.',
      appetite: 'Ate oatmeal and a banana.',
      pain: 'None mentioned.',
      concerns: [],
      followUps: [],
    },
  },
  {
    daysAgo: 9,
    time: '08:22',
    turns: [
      agent('Good morning. How did you sleep?'),
      patient('Not bad. I woke up once.'),
      agent('How are you feeling?'),
      patient('All right. My left knee is a bit stiff on the stairs.'),
      agent('I will note the knee. Anything else on your mind?'),
      patient('My granddaughter is visiting at the weekend, so I am looking forward to that.'),
    ],
    insights: {
      mood: { label: 'Good', score: 4 },
      sleep: 'Woke up once.',
      appetite: 'Not discussed.',
      pain: 'Stiff left knee on the stairs.',
      concerns: ['Stiff left knee'],
      followUps: ['Ask how the knee is on the stairs.'],
    },
  },
  {
    daysAgo: 6,
    time: '08:05',
    turns: [
      agent('Good morning. How did you sleep?'),
      patient('Poorly. The knee kept waking me.'),
      agent('I am sorry to hear that. Have you eaten?'),
      patient('Just toast. I was not very hungry.'),
      agent('Did you get outside yesterday?'),
      patient('No, I stayed in. Walking was not appealing.'),
    ],
    insights: {
      mood: { label: 'Low', score: 2 },
      sleep: 'Slept poorly; woken by knee pain.',
      appetite: 'Only toast; not very hungry.',
      pain: 'Knee pain at night.',
      concerns: ['Knee pain disturbing sleep', 'Stayed indoors'],
      followUps: ['Ask about the knee and whether they want help arranging a visit about it.'],
    },
  },
  {
    daysAgo: 4,
    time: '19:30',
    turns: [
      agent('Good evening. How was your day?'),
      patient('Long. I forgot to put my watch on charge, so it has to charge tonight.'),
      agent('All right. Are you in any pain?'),
      patient('The knee is about the same.'),
      agent('How was dinner?'),
      patient('I had some soup. Half of it, anyway.'),
    ],
    insights: {
      mood: { label: 'Okay', score: 3 },
      sleep: 'Not discussed. Watch to be charged overnight.',
      appetite: 'Ate about half a bowl of soup.',
      pain: 'Knee about the same.',
      concerns: ['Eating less than usual'],
      followUps: ['Ask what they have been eating this week.'],
    },
  },
  {
    daysAgo: 2,
    time: '08:15',
    turns: [
      agent('Good morning. How are you today?'),
      patient('Tired. I was up twice and could not settle.'),
      agent('Is anything worrying you?'),
      patient('I do not like asking, but I could use a lift to the pharmacy this week.'),
      agent('I will note that for your family. Have you had breakfast?'),
      patient('Yes, an egg and toast.'),
    ],
    insights: {
      mood: { label: 'Okay', score: 3 },
      sleep: 'Up twice and could not settle.',
      appetite: 'Ate an egg and toast.',
      pain: 'Not discussed.',
      concerns: ['Tired after broken sleep', 'Needs a lift to the pharmacy'],
      followUps: ['Arrange a lift to the pharmacy this week.'],
    },
  },
  {
    daysAgo: 1,
    time: '08:08',
    turns: [
      agent('Good morning. How did you sleep?'),
      patient('A little better, but still short.'),
      agent('How are you feeling?'),
      patient('Better than the other day. My daughter called, which cheered me up.'),
      agent('Is anything hurting?'),
      patient('The knee, going down the stairs.'),
    ],
    insights: {
      mood: { label: 'Okay', score: 3 },
      sleep: 'A little better but still short.',
      appetite: 'Not discussed.',
      pain: 'Knee when going down stairs.',
      concerns: ['Knee pain on the stairs'],
      followUps: ['Call again this week; a call seemed to lift their mood.'],
    },
  },
];

export function generateHealthSample(seed = SEED) {
  const random = createRandom(seed);
  // Oldest first.
  const daily = Array.from({ length: DAYS }, (_, index) => createDay(DAYS - index, random));
  return {
    notice:
      'Invented sample data for the Vitalyn website. It describes no real person and was not recorded by any device.',
    seed,
    days: DAYS,
    person: { name: 'Alex Sample', age: 78 },
    daily,
    hourlyHeartRate: createHourlyHeartRate(daily[daily.length - 1]!.heart, random),
    ecg: ECG,
    cardioFitness: CARDIO_FITNESS,
    events: EVENTS,
    conversations: CONVERSATIONS,
  };
}

export const OUTPUT_PATH = new URL('./health-sample.json', import.meta.url);

export function serialize(sample: ReturnType<typeof generateHealthSample>): string {
  return `${JSON.stringify(sample, null, 2)}\n`;
}

const invoked = process.argv[1];
if (invoked && import.meta.url === pathToFileURL(resolve(invoked)).href) {
  writeFileSync(OUTPUT_PATH, serialize(generateHealthSample()));
  console.log(`Wrote ${fileURLToPath(OUTPUT_PATH)}`);
}
