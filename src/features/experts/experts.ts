/**
 * The health experts and their placeholder replies. No AI is connected: every
 * reply is fixed text, written to guide and refer, never to diagnose.
 */
export interface Expert {
  id: string;
  name: string;
  focus: string;
  problems: readonly string[];
  steps: readonly string[];
  referral: string;
  urgent: string;
}

export const EXPERTS: readonly Expert[] = [
  {
    id: 'memory',
    name: 'Memory & Alzheimer’s',
    focus: 'Forgetfulness and confusion',
    problems: ['I keep forgetting things', 'I feel confused at times', 'I lose track of the day'],
    steps: [
      'Write down when it happens and what you were doing.',
      'Keep a calendar and your daily things in one place.',
      'Ask someone you trust to come to your next appointment.',
    ],
    referral: 'Your primary care doctor, who can arrange a memory check or a specialist.',
    urgent: 'Call 911 if confusion starts suddenly, or with trouble speaking or a drooping face.',
  },
  {
    id: 'blood-pressure',
    name: 'Blood Pressure',
    focus: 'High or low readings',
    problems: ['My reading seems high', 'I feel dizzy when I stand', 'I have questions about salt'],
    steps: [
      'Sit quietly for five minutes before measuring, and write the reading down.',
      'Stand up slowly, holding something steady.',
      'Do not change or stop a medicine without asking your doctor or pharmacist.',
    ],
    referral: 'Your doctor or pharmacist, with your written readings.',
    urgent: 'Call 911 for chest pain, trouble breathing, fainting, sudden weakness or a bad headache.',
  },
  {
    id: 'back-pain',
    name: 'Back Pain',
    focus: 'Aches and stiffness',
    problems: ['My lower back aches', 'I am stiff in the morning', 'It hurts to get up'],
    steps: [
      'Note where it hurts, when it started and what makes it worse.',
      'Keep moving gently if you can, and avoid heavy lifting.',
      'Ask your pharmacist before taking any pain medicine.',
    ],
    referral: 'Your doctor, who may refer you to a physical therapist.',
    urgent: 'Call 911 after a bad fall, or for new numbness, leg weakness or loss of bladder control.',
  },
  {
    id: 'depression',
    name: 'Depression',
    focus: 'Mood and loneliness',
    problems: ['I have been feeling low', 'I feel lonely', 'I have lost interest in things'],
    steps: [
      'Tell one person you trust how you have been feeling.',
      'Plan one small thing for today, such as a short walk or a phone call.',
      'Try to keep regular times for sleep and meals.',
    ],
    referral: 'Your doctor or a licensed counselor.',
    urgent: 'If you think about harming yourself, call or text 988 now, or call 911.',
  },
];

export interface ExpertReply {
  steps: readonly string[];
  referral: string;
  dashboardNote: string;
  familyText: string;
}

/**
 * PLACEHOLDER for the AI expert. Replace with the real agent; until then the
 * reply ignores the wording of the problem beyond repeating it, and nothing is
 * saved or sent.
 */
export function askExpert(expert: Expert, problem: string, patientName: string): ExpertReply {
  return {
    steps: expert.steps,
    referral: expert.referral,
    dashboardNote: `${expert.name}: “${problem}”`,
    familyText: `Vitalyn: ${patientName} talked about ${expert.name.toLowerCase()}: “${problem}” You may want to check in.`,
  };
}
