import { act, screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { SEED_IDS } from '../../data';
import { renderWithStore } from '../../data/testing';
import { ExpertPage } from './ExpertPage';
import { EXPERTS } from './experts';
import { ExpertsPage } from './ExpertsPage';
import { VoiceHome } from '../voice/VoiceHome';

const renderAt = (route: string) =>
  renderWithStore(
    <Routes>
      <Route path="/patient" element={<VoiceHome />} />
      <Route path="/patient/experts" element={<ExpertsPage />} />
      <Route path="/patient/experts/:expertId" element={<ExpertPage />} />
    </Routes>,
    { route, userId: SEED_IDS.patient },
  );

describe('health experts', () => {
  it('lists a card for each expert and opens one', async () => {
    const { actions } = renderAt('/patient/experts');
    const list = screen.getByRole('list', { name: 'Experts' });
    expect(within(list).getAllByRole('link')).toHaveLength(EXPERTS.length);
    await actions.click(screen.getByRole('link', { name: /Back Pain/ }));
    expect(screen.getByRole('heading', { level: 1, name: 'Back Pain' })).toBeInTheDocument();
  });

  it('shows advice and who to talk to, changing nothing', async () => {
    const { actions, store } = renderAt('/patient/experts/blood-pressure');
    const before = store.getState();
    await actions.click(screen.getByRole('button', { name: 'My reading seems high' }));
    expect(screen.getByRole('region', { name: 'What to do' })).toHaveTextContent('Who to talk to:');
    expect(store.getState()).toBe(before);
  });

  it('shows the crisis line before anything is asked', () => {
    renderAt('/patient/experts/depression');
    expect(screen.getByText(/988/)).toBeInTheDocument();
  });

  it('listens, then answers what it heard aloud', async () => {
    let heard: FakeRecognition | undefined;
    class FakeRecognition {
      lang = '';
      interimResults = false;
      onresult: ((event: unknown) => void) | null = null;
      onerror = null;
      onend: (() => void) | null = null;
      start = () => {
        heard = this;
      };
      stop = () => this.onend?.();
      abort = () => {};
    }
    vi.stubGlobal('SpeechRecognition', FakeRecognition);
    const speak = vi.fn();
    vi.stubGlobal('speechSynthesis', { speak, cancel: vi.fn() });
    vi.stubGlobal('SpeechSynthesisUtterance', class {});
    const { actions, unmount, store } = renderAt('/patient/experts/back-pain');

    await actions.click(screen.getByRole('button', { name: 'Start talking' }));
    expect(heard).toBeUndefined();
    await actions.click(screen.getByRole('button', { name: 'Use microphone' }));
    act(() => heard!.onresult!({ results: [[{ transcript: 'My back hurts' }]] }));
    expect(screen.getByRole('status')).toHaveTextContent('My back hurts');
    await actions.click(screen.getByRole('button', { name: 'Stop talking' }));

    expect(screen.getByRole('region', { name: 'What to do' })).toBeInTheDocument();
    expect(speak).toHaveBeenCalledOnce();
    // What was said aloud is kept as a note for family, with no red flag.
    const note = store.getState().checkIns.at(-1)!;
    expect(note.note).toBe('Told the Back Pain expert: My back hurts');
    expect(note.redFlag).toBe(false);
    unmount();
    vi.unstubAllGlobals();
  });

  it('keeps the microphone off when the patient prefers to type, and saves no note for typing', async () => {
    const start = vi.fn();
    vi.stubGlobal('SpeechRecognition', class { start = start; stop = () => {}; abort = () => {}; });
    const { actions, store } = renderAt('/patient/experts/back-pain');
    const notes = store.getState().checkIns.length;
    await actions.click(screen.getByRole('button', { name: 'Start talking' }));
    await actions.click(screen.getByRole('button', { name: 'I will type' }));
    expect(start).not.toHaveBeenCalled();
    await actions.type(screen.getByRole('textbox', { name: 'Or type your problem' }), 'My back aches');
    await actions.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByRole('region', { name: 'What to do' })).toBeInTheDocument();
    expect(store.getState().checkIns).toHaveLength(notes);
    vi.unstubAllGlobals();
  });

  it('says so when the server has no Gemma key', async () => {
    vi.stubEnv('VITE_EXPERT_AI', 'true');
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    window.localStorage.setItem(`vitalyn.expert-ai.${SEED_IDS.patient}`, 'yes');
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'not_configured' }, { status: 503 })));
    const { actions } = renderAt('/patient/experts/back-pain');
    await actions.click(screen.getByRole('button', { name: 'My lower back aches' }));
    expect(await screen.findByText(/no API key on this server/)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'What to do' })).toBeInTheDocument();
    window.localStorage.clear();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('takes a typed problem where the browser cannot listen', async () => {
    const { actions } = renderAt('/patient/experts/memory');
    expect(screen.queryByRole('button', { name: 'Start talking' })).not.toBeInTheDocument();
    await actions.type(screen.getByRole('textbox', { name: 'Or type your problem' }), 'I forget');
    await actions.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByRole('region', { name: 'What to do' })).toBeInTheDocument();
  });

  it('asks first, then shows what Gemma answers', async () => {
    vi.stubEnv('VITE_EXPERT_AI', 'true');
    const send = vi.fn(async () => Response.json({ text: 'That sounds sore. Since when?' }));
    vi.stubGlobal('fetch', send);
    const { actions } = renderAt('/patient/experts/back-pain');

    await actions.click(screen.getByRole('button', { name: 'My lower back aches' }));
    expect(send).not.toHaveBeenCalled();
    await actions.click(screen.getByRole('button', { name: 'Use Gemma' }));

    expect(await screen.findByText('That sounds sore. Since when?')).toBeInTheDocument();
    expect(send).toHaveBeenCalledOnce();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('sends nothing when Gemma is declined, and falls back when it fails', async () => {
    vi.stubEnv('VITE_EXPERT_AI', 'true');
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const send = vi.fn(async () => new Response(null, { status: 502 }));
    vi.stubGlobal('fetch', send);
    const declined = renderAt('/patient/experts/back-pain');
    await declined.actions.click(screen.getByRole('button', { name: 'My lower back aches' }));
    await declined.actions.click(screen.getByRole('button', { name: 'Keep basic replies' }));
    expect(screen.getByRole('region', { name: 'What to do' })).toBeInTheDocument();
    expect(send).not.toHaveBeenCalled();
    declined.unmount();

    window.localStorage.clear();
    const failing = renderAt('/patient/experts/back-pain');
    await failing.actions.click(screen.getByRole('button', { name: 'My lower back aches' }));
    await failing.actions.click(screen.getByRole('button', { name: 'Use Gemma' }));
    expect(await screen.findByText(/Gemma could not be reached/)).toBeInTheDocument();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('talks with Vitalyn, which hands a health problem to an expert', async () => {
    vi.stubEnv('VITE_EXPERT_AI', 'true');
    const replies = [
      { text: 'Lovely. What did you do?' },
      { text: 'Connecting you now.', connect: 'Back Pain' },
      { text: 'Where does your back hurt?' },
    ];
    const send = vi.fn(async (_url: string, _init: RequestInit) => Response.json(replies.shift()));
    vi.stubGlobal('fetch', send);
    const { actions } = renderAt('/patient');
    const say = async (text: string) => {
      await actions.type(screen.getByRole('textbox', { name: 'Or type to Vitalyn' }), text);
      await actions.click(screen.getByRole('button', { name: 'Send' }));
    };

    await say('I had a nice morning');
    await actions.click(screen.getByRole('button', { name: 'Use Gemma' }));
    expect(await screen.findByText('Lovely. What did you do?')).toBeInTheDocument();
    await say('My back hurts');

    expect(await screen.findByText('Where does your back hurt?')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Back Pain' })).toBeInTheDocument();
    const last = JSON.parse(String(send.mock.calls[2]![1].body));
    expect(last).toEqual({ expert: 'Back Pain', messages: [{ from: 'patient', text: 'My back hurts' }] });
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('listens again after reading a spoken exchange aloud', async () => {
    vi.stubEnv('VITE_EXPERT_AI', 'true');
    window.localStorage.setItem(`vitalyn.expert-ai.${SEED_IDS.patient}`, 'yes');
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ text: 'And then?' })));
    const heard: { onresult: ((event: unknown) => void) | null; onend: (() => void) | null }[] = [];
    class FakeRecognition {
      onresult = null;
      onend: (() => void) | null = null;
      start = () => void heard.push(this);
      stop = () => this.onend?.();
      abort = () => {};
    }
    vi.stubGlobal('SpeechRecognition', FakeRecognition);
    const speak = vi.fn((utterance: { onend: () => void }) => act(() => utterance.onend()));
    vi.stubGlobal('speechSynthesis', { speak, cancel: vi.fn() });
    vi.stubGlobal('SpeechSynthesisUtterance', class {});
    const { actions, unmount } = renderAt('/patient');

    await actions.click(screen.getByRole('button', { name: 'Start listening' }));
    await actions.click(screen.getByRole('button', { name: 'Use microphone' }));
    act(() => heard[0]!.onresult!({ results: [[{ transcript: 'Hello' }]] }));
    await actions.click(screen.getByRole('button', { name: 'Stop listening' }));

    expect(await screen.findByText('And then?')).toBeInTheDocument();
    expect(heard).toHaveLength(2);
    unmount();
    window.localStorage.clear();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('returns an unknown expert to the list', () => {
    renderAt('/patient/experts/nobody');
    expect(screen.getByRole('heading', { level: 1, name: 'Health Experts' })).toBeInTheDocument();
  });
});
