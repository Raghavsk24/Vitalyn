import { screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { SEED_IDS } from '../../data';
import { renderWithStore } from '../../data/testing';
import { HealthPage, HealthTopicPage } from './HealthPage';
import { TOPICS } from './topics';

const renderAt = (route: string) =>
  renderWithStore(
    <Routes>
      <Route path="/patient/health" element={<HealthPage />} />
      <Route path="/patient/health/:topicId" element={<HealthTopicPage />} />
    </Routes>,
    { route, userId: SEED_IDS.patient },
  );

describe('health data', () => {
  it('shows ten topics, opens one and goes back', async () => {
    const { actions } = renderAt('/patient/health');
    const list = screen.getByRole('list', { name: 'Health topics' });
    expect(within(list).getAllByRole('link')).toHaveLength(10);
    await actions.click(within(list).getByRole('link', { name: /Falls and balance/ }));
    expect(screen.getByRole('heading', { level: 1, name: 'Falls and balance' })).toBeInTheDocument();
    await actions.click(screen.getByRole('link', { name: 'Back to health data' }));
    expect(screen.getByRole('list', { name: 'Health topics' })).toBeInTheDocument();
  });

  it('ticks off each of the nine rules', () => {
    renderAt('/patient/health');
    const items = within(screen.getByRole('list', { name: 'Rules' })).getAllByRole('listitem');
    expect(items).toHaveLength(9);
    for (const item of items) expect(item).toHaveTextContent(/Met|Not met|Not enough readings/);
  });

  it.each(TOPICS.map((topic) => [topic.id, topic.name]))('draws the %s topic', (id, name) => {
    renderAt(`/patient/health/${id}`);
    expect(screen.getByRole('heading', { level: 1, name })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 3 }).length).toBeGreaterThan(0);
  });

  it('returns an unknown topic to the list', () => {
    renderAt('/patient/health/nothing');
    expect(screen.getByRole('list', { name: 'Health topics' })).toBeInTheDocument();
  });
});
