import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { atLocalTime, createSeedData } from '../../data';
import { WeekGrid } from './WeekGrid';

const NOON = atLocalTime('2026-03-10', '12:00');

describe('WeekGrid', () => {
  const rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1);

  it('shows 7 days from today with morning and evening columns', () => {
    render(<WeekGrid doses={createSeedData(NOON).doses} now={NOON} />);

    expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
      'Day',
      'Morning',
      'Evening',
    ]);
    expect(rows()).toHaveLength(7);
    expect(rows()[0]).toHaveTextContent('Today Tue, Mar 10');
    expect(rows()[6]).toHaveTextContent('Mon, Mar 16');
  });

  it('shows the status of each dose, and marks empty slots', () => {
    const doses = createSeedData(NOON).doses.map((dose) =>
      dose.date === '2026-03-10' ? { ...dose, status: 'taken' as const } : dose,
    );
    render(<WeekGrid doses={doses.filter((dose) => dose.date <= '2026-03-11')} now={NOON} />);

    const [, todayMorning] = rows()[0]!.children;
    expect(todayMorning).toHaveTextContent('Sample blood pressure tablet');
    expect(todayMorning).toHaveTextContent('Sample vitamin D capsule');
    expect(todayMorning).toHaveTextContent('Taken');
    expect(rows()[1]).toHaveTextContent('Scheduled');
    expect(within(rows()[2]!).getAllByText('No dose')).toHaveLength(2);
  });
});
