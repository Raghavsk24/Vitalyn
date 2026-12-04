import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LandingPage } from './index';

const renderPage = () =>
  render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>,
  );

function reducedMotion() {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) =>
      ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        onchange: null,
        addEventListener() {},
        removeEventListener() {},
        addListener() {},
        removeListener() {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  );
}

/** Runs timers a little at a time, letting React schedule the next one. */
const pass = (ms: number) => {
  for (let elapsed = 0; elapsed < ms; elapsed += 100) act(() => void vi.advanceTimersByTime(100));
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('landing page', () => {
  it('introduces the device', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Vitalyn' })).toBeInTheDocument();
    expect(screen.getByText(/embedded healthcare IoT device/)).toBeInTheDocument();
    expect(document.title).toBe('Vitalyn');
  });

  it('has four tabs that each lead somewhere', () => {
    const { container } = renderPage();
    const nav = screen.getByRole('navigation', { name: 'On this page' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'Home',
      'Problem',
      'How it Works',
      'Demo',
    ]);
    for (const link of links) {
      expect(container.querySelector(link.getAttribute('href')!)).not.toBeNull();
    }
  });

  it('offers sign in and get started in the header and hero', () => {
    renderPage();
    for (const [name, path] of [
      ['Sign in', '/login'],
      ['Get started', '/signup'],
    ] as const) {
      const links = screen.getAllByRole('link', { name });
      expect(links.map((link) => link.getAttribute('href'))).toEqual([path, path]);
    }
  });

  it('ends with the logo and nothing else', () => {
    renderPage();
    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent(/^Vitalyn$/);
    expect(within(footer).queryByRole('link')).not.toBeInTheDocument();
  });

});

describe('the sections', () => {
  it('states the problem in three figures', () => {
    const { container } = renderPage();
    const problem = container.querySelector('#problem')!;
    for (const figure of ['63M', '26%', '11%+']) expect(problem).toHaveTextContent(figure);
  });

  it('runs from the tray to the family', () => {
    renderPage();
    const flow = screen.getByRole('list', { name: 'From tray to family' });
    expect(
      within(flow)
        .getAllByRole('heading')
        .map((heading) => heading.textContent),
    ).toEqual(['Tray', 'Check-in', 'Cloud', 'Trends', 'Family']);
  });

  it('walks through a dose on both screens', () => {
    renderPage();
    expect(screen.getByText('Time for your morning medicine')).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Take the pills' }));
    expect(screen.getByText('Open the Monday morning compartment')).toBeInTheDocument();
    expect(screen.getByText('Marked taken')).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'If it is missed' }));
    expect(screen.getByText('1 alert needs attention')).toBeInTheDocument();
  });
});

it('names its four features', () => {
  renderPage();
  const list = screen.getByRole('list', { name: 'Features' });
  expect(
    within(list)
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  ).toEqual(['Healthcare IoT', 'Pill Tracking', 'AI Diagnosis', 'Emergency Alerts']);
});

describe('the picture', () => {
  it('needs no controls', () => {
    const { container } = renderPage();
    const hero = within(container.querySelector<HTMLElement>('#home')!);
    expect(hero.queryByRole('button')).not.toBeInTheDocument();
    expect(hero.queryByRole('tab')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-compartment]')).toHaveLength(14);
  });

  it('takes the pills and moves through the week by itself', () => {
    const { container } = renderPage();
    expect(screen.getByText('Monday Morning')).toBeInTheDocument();
    pass(3800);
    expect(container.querySelector('[data-held-pills]')).not.toBeNull();
    pass(7000);
    expect(screen.getByText('Monday Evening')).toBeInTheDocument();
    pass(10500);
    expect(screen.getByText('Tuesday Morning')).toBeInTheDocument();
  });

  it('shows the AI and sample health readings on the screen', () => {
    const { container } = renderPage();
    const ui = container.querySelector('[data-screen-ui]')!;
    for (const text of [/VITALYN AI/, /Heart/, /Sleep/, /Fitness/, /Vitals/]) {
      expect(ui).toHaveTextContent(text);
    }
    expect(ui).toHaveTextContent('heart rate is steady');
    pass(3800);
    expect(ui).toHaveTextContent('You slept');
  });

  it('stays still under reduced motion', () => {
    reducedMotion();
    const { container } = renderPage();
    pass(20000);
    expect(screen.getByText('Monday Morning')).toBeInTheDocument();
    expect(container.querySelector('[data-held-pills]')).toBeNull();
  });
});
