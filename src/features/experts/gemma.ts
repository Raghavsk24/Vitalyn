/** Replies from Gemma, fetched through our server function; see `supabase/functions/expert-reply`. */
import type { ExpertMessage } from '../../../supabase/functions/expert-reply/handler';

export type { ExpertMessage };

export interface GemmaReply {
  text: string;
  /** The health expert Vitalyn is handing the patient to. */
  connect?: string;
}

export interface ExpertRequest {
  expert: string;
  messages: ExpertMessage[];
}

/** The server has no `GEMINI_API_KEY`, so Gemma cannot answer. Not a fault of the connection. */
export class ExpertNotConfigured extends Error {
  constructor() {
    super('Gemma has no API key on the server.');
    this.name = 'ExpertNotConfigured';
  }
}

/** Turns a refusal from the server into the right error. */
export function expertRefusal(status: number): Error {
  return status === 503 ? new ExpertNotConfigured() : new Error(`Expert reply failed: ${status}`);
}

type Transport = (request: ExpertRequest) => Promise<unknown>;

/** The local development server answers this address itself. */
const localServer: Transport = async (request) => {
  const response = await fetch('/api/expert-reply', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (!response.ok) throw expertRefusal(response.status);
  return response.json();
};

let transport = localServer;

/** A server-backed website sends the request its own way. */
export function setExpertTransport(next: Transport) {
  transport = next;
}

/** Off unless the website was built with `VITE_EXPERT_AI=true`. */
export const gemmaEnabled = () => import.meta.env.VITE_EXPERT_AI === 'true';

/** The last turns of the talk, which is all the server accepts. */
const recent = (messages: ExpertMessage[]) => {
  const kept = messages.slice(-11);
  return kept.slice(kept.findIndex((message) => message.from === 'patient'));
};

export async function askGemma({ expert, messages }: ExpertRequest): Promise<GemmaReply> {
  const data = (await transport({ expert, messages: recent(messages) })) as Partial<GemmaReply>;
  if (typeof data?.text !== 'string' || !data.text) throw new Error('Expert reply was empty.');
  return typeof data.connect === 'string'
    ? { text: data.text, connect: data.connect }
    : { text: data.text };
}

export type Consent = 'yes' | 'no' | null;

const consentKey = (userId: string) => `vitalyn.expert-ai.${userId}`;

export const readConsent = (userId: string) =>
  window.localStorage.getItem(consentKey(userId)) as Consent;

export const saveConsent = (userId: string, consent: 'yes' | 'no') =>
  window.localStorage.setItem(consentKey(userId), consent);
