import { act, screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { SEED_IDS } from '../../data';
import { renderWithStore } from '../../data/testing';
import { ExpertPage } from './ExpertPage';
import { EXPERTS } from './experts';
import { ExpertsPage } from './ExpertsPage';

const renderAt = (route: string) =>
  renderWithStore(
    <Routes>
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
    const { actions, unmount } = renderAt('/patient/experts/back-pain');

    await actions.click(screen.getByRole('button', { name: 'Start talking' }));
    act(() => heard!.onresult!({ results: [[{ transcript: 'My back hurts' }]] }));
    expect(screen.getByRole('status')).toHaveTextContent('My back hurts');
    await actions.click(screen.getByRole('button', { name: 'Stop talking' }));

    expect(screen.getByRole('region', { name: 'What to do' })).toBeInTheDocument();
    expect(speak).toHaveBeenCalledOnce();
    unmount();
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

  it('returns an unknown expert to the list', () => {
    renderAt('/patient/experts/nobody');
    expect(screen.getByRole('heading', { level: 1, name: 'Health Experts' })).toBeInTheDocument();
  });
});
