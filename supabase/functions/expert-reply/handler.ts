/**
 * Answers one turn of a talk with a health expert, using Gemma through the
 * Gemini API. The key stays on the server.
 *
 * Request: `POST` with `{ "expert": "Back Pain", "messages": [{ "from":
 * "patient" | "doctor", "text": "..." }] }`, ending with the patient. Response:
 * `{ "text": "..." }`. Nothing is stored here.
 *
 * With `"expert": "Vitalyn"` the model is the app's host instead, and the
 * response may add `"connect": "Back Pain"` to hand the patient to an expert.
 */

export const DEFAULT_MODEL = 'gemma-4-26b-a4b-it';
export const MAX_MESSAGES = 12;
export const MAX_TEXT_LENGTH = 1500;
const MAX_BODY_LENGTH = 24_000;
const TIMEOUT_MS = 30_000;
/** The free tier is often briefly overloaded, so such refusals are tried again. */
const ATTEMPTS = 3;
const RETRY_MS = 800;
const EXPERT_NAME = /^[A-Za-z &’-]{1,40}$/;

export const HOST = 'Vitalyn';
/** The experts Vitalyn can hand over to; the names match the website's list. */
export const TOPICS = [
  'Memory & Alzheimer’s',
  'Blood Pressure',
  'Back Pain',
  'Depression',
  'Diabetes',
  'Heart Health',
  'Arthritis',
  'Sleep',
  'Vision',
  'Hearing',
  'Falls & Balance',
  'Breathing',
];

export interface ExpertMessage {
  from: 'patient' | 'doctor';
  text: string;
}

export interface HandlerDependencies {
  apiKey: string | undefined;
  model?: string;
  /** The website's origin, for browser requests. */
  allowedOrigin?: string;
  /** Absent only on the local development server. */
  isSignedIn?: (token: string) => Promise<boolean>;
  fetch: typeof fetch;
}

const SAFETY = [
  'You are not a doctor: never diagnose, and never recommend starting, stopping or changing a medicine or dose.',
  'If there is chest pain, trouble breathing, signs of a stroke, a serious fall or another emergency, tell them to call 911 now. If they may harm themselves, tell them to call or text 988 now.',
  'Use plain, warm words, under 80 words, with no lists or formatting.',
];

export const instructions = (expert: string) =>
  [
    ...(expert === HOST
      ? [
          'You are Vitalyn, a friendly voice companion in an app for older adults. Your reply is read aloud.',
          'Chat naturally about their day and anything else, and ask at most one follow-up question.',
          `The app has health experts for these topics: ${TOPICS.join('; ')}.`,
          'As soon as they mention a health problem that fits one of those topics, say in one short sentence that you are connecting them, then add a last line reading exactly "CONNECT: <topic>" with the topic copied from that list. Otherwise never write that line.',
        ]
      : [
          `You are the friendly "${expert}" companion in Vitalyn, an app for older adults. Your reply is read aloud.`,
          'Listen, show you understood, and ask at most one follow-up question.',
          'You may share general everyday wellbeing information and say what kind of professional to talk to.',
        ]),
    ...SAFETY,
  ].join(' ');

const plain = (name: string) => name.toLowerCase().replace(/[’']/g, '').trim();

/** Takes the hand-over line out of what the model wrote. */
function readReply(raw: string, expert: string): { text: string; connect?: string } {
  if (expert !== HOST) return { text: raw };
  const line = /CONNECT:[ \t]*([^\n]*)/i.exec(raw);
  if (!line) return { text: raw };
  const text = raw.replace(line[0], '').replace(/["*]+\s*$/, '').trim();
  const asked = plain(line[1]!.replace(/["*.<>]/g, ''));
  const connect = TOPICS.find((topic) => plain(topic) === asked);
  if (!connect) return { text };
  return { text: text || `I am connecting you with our ${connect} expert.`, connect };
}

function readInput(text: string): { expert: string; messages: ExpertMessage[] } | null {
  if (text.length > MAX_BODY_LENGTH) return null;
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return null;
  }
  const { expert, messages } = (body ?? {}) as { expert?: unknown; messages?: unknown };
  if (typeof expert !== 'string' || !EXPERT_NAME.test(expert)) return null;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
    return null;
  }
  const valid = messages.every((item: Partial<ExpertMessage> | null) => {
    if (item?.from !== 'patient' && item?.from !== 'doctor') return false;
    return typeof item.text === 'string' && !!item.text.trim() && item.text.length <= MAX_TEXT_LENGTH;
  });
  const list = messages as ExpertMessage[];
  return valid && list[0]!.from === 'patient' && list.at(-1)!.from === 'patient'
    ? { expert, messages: list }
    : null;
}

interface Generated {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
}

export function createHandler({
  apiKey,
  model = DEFAULT_MODEL,
  allowedOrigin,
  isSignedIn,
  fetch: fetcher,
}: HandlerDependencies): (request: Request) => Promise<Response> {
  const cors: Record<string, string> = allowedOrigin
    ? {
        'Access-Control-Allow-Origin': allowedOrigin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
        Vary: 'Origin',
      }
    : {};
  const reply = (status: number, body: Record<string, string>) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });

  return async (request) => {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return reply(405, { error: 'method_not_allowed' });
    if (isSignedIn) {
      const token = /^Bearer ([^\s]+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1];
      if (!token || !(await isSignedIn(token))) return reply(401, { error: 'unauthenticated' });
    }
    const input = readInput(await request.text());
    if (!input) return reply(400, { error: 'invalid_request' });
    if (!apiKey) return reply(503, { error: 'not_configured' });

    try {
      const signal = AbortSignal.timeout(TIMEOUT_MS);
      const send = () =>
        fetcher(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: instructions(input.expert) }] },
              contents: input.messages.map(({ from, text }) => ({
                role: from === 'patient' ? 'user' : 'model',
                parts: [{ text }],
              })),
              generationConfig: {
                temperature: 0.6,
                maxOutputTokens: 2048,
                // A spoken conversation cannot wait for long reasoning.
                thinkingConfig: { thinkingLevel: 'minimal' },
              },
            }),
            signal,
          },
      );
      let response = await send();
      for (let attempt = 1; attempt < ATTEMPTS && [500, 503].includes(response.status); attempt++) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_MS * attempt));
        response = await send();
      }
      if (!response.ok) {
        console.error('Gemma refused the request.', response.status);
        return reply(502, { error: 'model_unavailable' });
      }
      const data = (await response.json()) as Generated;
      const text = (data.candidates?.[0]?.content?.parts ?? [])
        // The model's own reasoning is not part of the answer.
        .filter((part) => !part.thought)
        .map((part) => part.text ?? '')
        .join('')
        .trim()
        .slice(0, MAX_TEXT_LENGTH);
      const answer = readReply(text, input.expert);
      return answer.text ? reply(200, answer) : reply(502, { error: 'empty_reply' });
    } catch (error) {
      console.error('Gemma could not be reached.', error instanceof Error ? error.name : error);
      return reply(502, { error: 'model_unavailable' });
    }
  };
}
