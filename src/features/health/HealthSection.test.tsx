import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HealthSection } from './HealthSection';

describe('health section', () => {
  it('is labelled as not built and claims no connection', () => {
    render(<HealthSection />);
    const card = screen.getByRole('region', { name: 'Health data' });
    expect(card).toHaveTextContent('Coming soon');
    expect(card).toHaveTextContent('Nothing is connected.');
  });
});
