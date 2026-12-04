import { act, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SEED_IDS, type Alert, type AlertCall, type AppData } from '../../data';
import { createTestStore, renderWithStore } from '../../data/testing';
import { AppRoutes } from '../../app/App';
import { AlertsBanner, AlertsPage } from './index';

const NOW = new Date(2026, 2, 10, 10, 0, 0);

const alert = (id: string, overrides: Partial<Alert> = {}): Alert => ({
  id,
  type: 'missed_dose',
  sourceId: id,
  createdAt: NOW.toISOString(),
  message: `Made-up alert ${id}.`,
  ...overrides,
});

const storeWith = (alerts: Alert[], mutate?: (draft: AppData) => void) =>
  createTestStore({
    now: NOW,
    mutate: (draft) => {
      draft.alerts = alerts;
      mutate?.(draft);
    },
  });

const items = () => screen.queryAllByRole('listitem');

describe('AlertsBanner', () => {
  it('shows nothing when every alert is acknowledged', () => {
    renderWithStore(<AlertsBanner />, { userId: SEED_IDS.family });
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('lists unacknowledged alerts and acknowledges them', async () => {
    const store = storeWith([
      alert('open', { call: { status: 'mocked', at: NOW.toISOString() } }),
      alert('done', { acknowledgedAt: NOW.toISOString() }),
    ]);
    const { actions } = renderWithStore(<AlertsBanner />, { store });
    const banner = screen.getByRole('region', { name: '1 alert needs attention' });
    expect(banner).toHaveTextContent('Made-up alert open.');
    expect(banner).toHaveTextContent('no real call is placed');
    expect(banner).not.toHaveTextContent('Made-up alert done.');

    await actions.click(screen.getByRole('button', { name: 'Acknowledge' }));
    expect(store.getState().alerts[0]?.acknowledgedAt).toBeDefined();
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('shows an alert that arrives while it is open', () => {
    const store = storeWith([]);
    renderWithStore(<AlertsBanner />, { store });
    act(() => store.update((draft) => void draft.alerts.push(alert('late'))));
    expect(screen.getByRole('status')).toHaveTextContent('1 alert needs attention');
    expect(items()).toHaveLength(1);
  });

  it('lists a few, red flags first, and links to the rest', () => {
    const store = storeWith([
      alert('a'),
      alert('b'),
      alert('c'),
      alert('flag', { type: 'red_flag', createdAt: new Date(2026, 2, 9).toISOString() }),
    ]);
    renderWithStore(<AlertsBanner />, { store });
    expect(items()).toHaveLength(3);
    expect(items()[0]).toHaveTextContent('Made-up alert flag.');
    expect(screen.getByRole('link', { name: 'View all 4 alerts' })).toHaveAttribute(
      'href',
      '/family/alerts',
    );
  });
});

describe('AlertsPage', () => {
  it('says that calls are mocked and shows what a call would say', () => {
    renderWithStore(<AlertsPage />, { userId: SEED_IDS.family });
    const calls = screen.getByRole('region', { name: 'Phone calls' });
    expect(calls).toHaveTextContent('Phone calls are mocked: no real call is placed.');
    expect(calls).toHaveTextContent('Daniel Sample');
    expect(calls).toHaveTextContent('This is an automated call from Vitalyn.');
    expect(calls).toHaveTextContent('not an emergency service');
  });

  it('lists the history newest first', () => {
    const store = storeWith([
      alert('older', { createdAt: new Date(2026, 2, 8).toISOString() }),
      alert('newer', { acknowledgedAt: NOW.toISOString() }),
    ]);
    renderWithStore(<AlertsPage />, { store });
    const [first, second] = items();
    expect(first).toHaveTextContent('Made-up alert newer.');
    expect(first).toHaveTextContent('Acknowledged Tue, Mar 10');
    expect(within(first!).queryByRole('button')).not.toBeInTheDocument();
    expect(second).toHaveTextContent('Made-up alert older.');
    expect(within(second!).getByRole('button', { name: 'Acknowledge' })).toBeInTheDocument();
  });

  it.each<[AlertCall['status'] | undefined, string]>([
    ['mocked', 'Call mocked: no real call was placed.'],
    ['queued', 'Call requested: result not known.'],
    ['failed', 'Call failed. It will not be retried.'],
    ['cooldown', 'No call was placed.'],
    [undefined, 'No call yet.'],
  ])('reports a %s call', (status, text) => {
    const call = status ? { status, at: NOW.toISOString(), detail: 'Extra detail.' } : undefined;
    renderWithStore(<AlertsPage />, { store: storeWith([alert('a', { call })]) });
    expect(items()[0]).toHaveTextContent(text);
    if (status) expect(items()[0]).toHaveTextContent('Extra detail.');
  });

  it('says when there are no alerts', () => {
    renderWithStore(<AlertsPage />, { store: storeWith([]) });
    expect(screen.getByText('No alerts yet.')).toBeInTheDocument();
  });

  it('sets the grace period', async () => {
    const { actions, store } = renderWithStore(<AlertsPage />);
    expect(screen.queryByText(/demo/i)).not.toBeInTheDocument();
    const quick = screen.getByRole('button', { name: '30 minutes' });
    expect(screen.getByRole('button', { name: '2 hours' })).toBeInTheDocument();
    const usual = screen.getByRole('button', { name: '60 minutes (usual)' });
    expect(usual).toHaveAttribute('aria-pressed', 'true');

    await actions.click(quick);
    expect(store.getState().settings.graceMinutes).toBe(30);
    expect(quick).toHaveAttribute('aria-pressed', 'true');
    expect(usual).toHaveAttribute('aria-pressed', 'false');

    await actions.click(usual);
    expect(store.getState().settings.graceMinutes).toBe(60);
  });
});

describe('in the app', () => {
  it('turns lapsed doses into alerts and mocked calls the family can see', async () => {
    const store = createTestStore({
      // Seeded an hour and a half ago, so the dose that was due then has lapsed.
      now: new Date(Date.now() - 90 * 60_000),
    });
    const before = store.getState().alerts.length;
    renderWithStore(<AppRoutes />, { store, userId: SEED_IDS.family, route: '/family' });

    const banner = await screen.findByRole('region', { name: /needs? attention/ });
    expect(await within(banner).findByText('Call mocked: no real call was placed.')).toBeVisible();
    const raised = store.getState().alerts.slice(before);
    expect(raised.length).toBeGreaterThan(0);
    expect(raised.filter((item) => item.call?.status === 'mocked')).toHaveLength(1);
  });
});
