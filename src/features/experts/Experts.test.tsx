import { screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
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

  it('returns an unknown expert to the list', () => {
    renderAt('/patient/experts/nobody');
    expect(screen.getByRole('heading', { level: 1, name: 'Health Experts' })).toBeInTheDocument();
  });
});
