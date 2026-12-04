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

  it('shows a labelled sample reply and changes nothing', async () => {
    const { actions, store } = renderAt('/patient/experts/blood-pressure');
    const before = store.getState();
    expect(screen.getByRole('button', { name: 'Talk to this expert' })).toBeDisabled();
    await actions.click(screen.getByRole('button', { name: 'My reading seems high' }));
    expect(screen.getByRole('region', { name: 'Sample reply' })).toHaveTextContent(
      'not a diagnosis',
    );
    expect(screen.getByRole('region', { name: 'Dashboard update (preview)' })).toHaveTextContent(
      'Not saved.',
    );
    expect(screen.getByRole('region', { name: 'Family text (preview)' })).toHaveTextContent(
      'Not sent.',
    );
    expect(store.getState()).toBe(before);
  });

  it('shows the crisis line before anything is asked', () => {
    renderAt('/patient/experts/depression');
    expect(screen.getByRole('region', { name: 'Urgent help' })).toHaveTextContent('988');
  });

  it('returns an unknown expert to the list', () => {
    renderAt('/patient/experts/nobody');
    expect(screen.getByRole('heading', { level: 1, name: 'Health Experts' })).toBeInTheDocument();
  });
});
