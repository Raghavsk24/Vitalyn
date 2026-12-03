import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HealthSection } from './HealthSection';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 2, 10, 12, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

async function renderSection(tab?: string) {
  const actions = userEvent.setup();
  render(<HealthSection />);
  if (tab) await actions.click(screen.getByRole('tab', { name: tab }));
  return actions;
}

const panel = () => screen.getByRole('tabpanel');
/** A panel by its heading. Role queries over a tab full of charts are very slow in jsdom. */
const region = (name: string) =>
  within(panel()).getByText(name, { selector: 'h3' }).closest('section')!;

/** Every group of section 5.4 of the specification, by the tab that shows it. */
const GROUPS: [string, string[]][] = [
  [
    'Heart',
    [
      'Heart rate through yesterday',
      'Daily heart rate range',
      'Resting and walking heart rate',
      'Heart rate variability',
      'ECG recordings',
      'Heart notifications',
      'Cardio fitness (VO2 max)',
    ],
  ],
  [
    'Blood pressure',
    ['Latest cuff reading', 'Cuff blood pressure', 'Hypertension notifications from the watch'],
  ],
  [
    'Breathing and body',
    [
      'Blood oxygen',
      'Overnight respiratory rate',
      'Overnight wrist temperature',
      'Breathing notifications',
    ],
  ],
  ['Sleep', ['Sleep stages by night', 'Time asleep']],
  [
    'Mobility and safety',
    [
      'Falls',
      'Walking steadiness',
      'Walking speed',
      'Step length',
      'Double support time',
      'Walking asymmetry',
    ],
  ],
  [
    'Activity',
    [
      'Steps',
      'Walking and running distance',
      'Active energy',
      'Exercise minutes',
      'Stand hours',
      'Flights climbed',
    ],
  ],
  ['Environment and mind', ['Noise exposure', 'Time in daylight', 'Mindful minutes']],
];

describe('health section', () => {
  it('says that everything is invented and nothing is connected', async () => {
    await renderSection();
    const section = screen.getByRole('region', { name: 'Health and conversations' });
    expect(section).toHaveTextContent('Sample data');
    expect(section).toHaveTextContent('Everything in this section is invented');
    expect(section).toHaveTextContent('No watch, cuff or voice agent is connected.');
  });

  it('opens on summary cards and notable changes, with the rules stated', async () => {
    await renderSection();
    const cards = within(screen.getByRole('list', { name: 'Summary' })).getAllByRole('listitem');
    expect(cards).toHaveLength(8);
    for (const card of cards) expect(card).toHaveTextContent('Sample data');
    const changes = region('Notable changes');
    expect(changes).toHaveTextContent('not a diagnosis or medical advice');
    expect(changes).toHaveTextContent('Time asleep was lower');
    expect(changes).toHaveTextContent('High heart rate notification, 3 days ago (Sat, Mar 7)');
    expect(changes).toHaveTextContent('listed when the averages differ by 45 minutes or more.');
  });

  it.each(GROUPS)('shows every part of the %s group, each labelled', async (tab, titles) => {
    await renderSection(tab);
    for (const title of titles) expect(region(title)).toHaveTextContent('Sample data');
  });

  it('says that blood pressure comes from a cuff, not the watch', async () => {
    await renderSection('Blood pressure');
    expect(panel()).toHaveTextContent('Apple Watch does not measure blood pressure.');
    expect(panel()).toHaveTextContent('separate blood pressure cuff recorded in Apple Health');
    expect(region('Hypertension notifications from the watch')).toHaveTextContent(
      'It is not a blood pressure reading.',
    );
  });

  it('puts a chart into words and into a table', async () => {
    const actions = await renderSection('Activity');
    const steps = region('Steps');
    expect(steps).toHaveTextContent(/Steps: latest [\d,]+ steps, yesterday\./);
    expect(within(steps).queryByRole('table')).not.toBeInTheDocument();
    await actions.click(within(steps).getByText('Daily values: steps'));
    const table = await within(steps).findByRole('table');
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(36);
    expect(rows[1]).toHaveTextContent('Mon, Mar 9');
  });

  it('presents conversations as a preview of an agent that does not exist', async () => {
    await renderSection('Conversations');
    expect(panel()).toHaveTextContent('Preview of a voice agent that does not exist yet.');
    const newest = region('Yesterday at 8:08 AM');
    for (const term of ['Mood', 'Sleep', 'Appetite', 'Pain', 'Concerns', 'Follow-ups']) {
      expect(newest).toHaveTextContent(term);
    }
    expect(newest).toHaveTextContent('Voice agent');
    expect(region('Concerns mentioned')).toHaveTextContent('Needs a lift to the pharmacy');
    expect(region('Suggested follow-ups')).toHaveTextContent('Arrange a lift to the pharmacy');
  });
});
