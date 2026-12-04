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
  {
    id: 'diabetes',
    name: 'Diabetes',
    focus: 'Blood sugar',
    problems: [
      'My sugar reading is high',
      'I feel shaky before meals',
      'I am often thirsty',
    ],
    steps: [
      'Write down your readings with the time and what you ate.',
      'Try to keep regular meal times.',
      'Do not change insulin or diabetes medicine without asking your doctor.',
    ],
    referral: 'Your doctor or a diabetes educator, with your written readings.',
    urgent: 'Call 911 for fainting, a seizure, or confusion that does not clear after sugar.',
  },
  {
    id: 'heart',
    name: 'Heart Health',
    focus: 'Heartbeat and breathlessness',
    problems: [
      'My heart is racing',
      'My ankles are swollen',
      'I tire quickly on stairs',
    ],
    steps: [
      'Note when it happens and how long it lasts.',
      'Weigh yourself each morning and write it down.',
      'Keep taking your heart medicine unless your doctor says otherwise.',
    ],
    referral: 'Your doctor, who may refer you to a cardiologist.',
    urgent: 'Call 911 for chest pain or pressure, fainting or sudden trouble breathing.',
  },
  {
    id: 'arthritis',
    name: 'Arthritis',
    focus: 'Sore, stiff joints',
    problems: [
      'My knees ache',
      'My hands are stiff',
      'Stairs hurt my joints',
    ],
    steps: [
      'Warm the joint before moving it.',
      'Try gentle movement such as walking or stretching.',
      'Ask your pharmacist before taking any pain medicine.',
    ],
    referral: 'Your doctor, who may refer you to a rheumatologist or physical therapist.',
    urgent: 'Get care today for a hot, red, swollen joint with fever.',
  },
  {
    id: 'sleep',
    name: 'Sleep',
    focus: 'Rest and tiredness',
    problems: [
      'I cannot fall asleep',
      'I wake up at night',
      'I am tired all day',
    ],
    steps: [
      'Go to bed and get up at the same times.',
      'Avoid caffeine after lunch.',
      'Keep the bedroom dark, quiet and cool.',
    ],
    referral: 'Your doctor, who can check for sleep apnea or medicine effects.',
    urgent: 'Call 911 if someone cannot be woken or is struggling to breathe.',
  },
  {
    id: 'vision',
    name: 'Vision',
    focus: 'Eyes and seeing',
    problems: [
      'My sight is blurry',
      'Glare bothers me at night',
      'Reading has become hard',
    ],
    steps: [
      'Use bright, even light for reading.',
      'Note which eye is affected and when it started.',
      'Bring your glasses and eye drops to the appointment.',
    ],
    referral: 'An eye doctor (optometrist or ophthalmologist).',
    urgent: 'Call 911 or get emergency care for sudden loss of sight, flashes or a curtain over your vision.',
  },
  {
    id: 'hearing',
    name: 'Hearing',
    focus: 'Ears and hearing',
    problems: [
      'People seem to mumble',
      'My ears are ringing',
      'The television is never loud enough',
    ],
    steps: [
      'Face the person speaking and turn down background noise.',
      'Do not put cotton swabs in your ears.',
      'Write down when the ringing or muffling started.',
    ],
    referral: 'Your doctor or an audiologist for a hearing test.',
    urgent: 'Get care today for sudden hearing loss, especially in one ear.',
  },
  {
    id: 'balance',
    name: 'Falls & Balance',
    focus: 'Staying steady',
    problems: [
      'I nearly fell',
      'I feel unsteady walking',
      'I am afraid of falling',
    ],
    steps: [
      'Clear loose rugs and cords from walkways.',
      'Use night lights and hold the rail on stairs.',
      'Ask your pharmacist whether a medicine could cause dizziness.',
    ],
    referral: 'Your doctor, who may refer you to a physical therapist.',
    urgent: 'Call 911 after a fall with a head blow, severe pain or being unable to get up.',
  },
  {
    id: 'breathing',
    name: 'Breathing',
    focus: 'Lungs and cough',
    problems: [
      'I get short of breath',
      'I have a lasting cough',
      'I wheeze at night',
    ],
    steps: [
      'Sit upright and breathe out slowly through pursed lips.',
      'Stay away from smoke.',
      'Use inhalers as your doctor showed you.',
    ],
    referral: 'Your doctor, who may refer you to a lung specialist.',
    urgent: 'Call 911 for severe trouble breathing, blue lips or chest pain.',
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
