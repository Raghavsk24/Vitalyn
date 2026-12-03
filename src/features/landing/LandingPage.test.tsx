import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { LandingPage } from './index';

const renderPage = () =>
  render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>,
  );

/** A reduced-motion setting that a test can change while the page is open. */
function motionSetting(initial: boolean) {
  let reduce = initial;
  const listeners = new Set<() => void>();
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) =>
      ({
        get matches() {
          return reduce && query.includes('prefers-reduced-motion');
        },
        media: query,
        onchange: null,
        addEventListener: (_: string, listener: () => void) => listeners.add(listener),
        removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
        addListener() {},
        removeListener() {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  );
  return (next: boolean) =>
    act(() => {
      reduce = next;
      listeners.forEach((listener) => listener());
    });
}

const states = (container: HTMLElement, name: string) =>
  new Set(
    [...container.querySelectorAll(`[data-${name}]`)].map((el) => el.getAttribute(`data-${name}`)),
  );

const section = (name: string) => screen.getByRole('region', { name });

describe('landing page', () => {
  it('says what Vitalyn is under one main landmark and heading', () => {
    renderPage();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
    expect(screen.getByRole('heading', { level: 1, name: 'Vitalyn' })).toBeInTheDocument();
    expect(screen.getByText('For adults 65 and older, and their families')).toBeInTheDocument();
    expect(document.title).toBe('Vitalyn');
  });

  it('has every section', () => {
    renderPage();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'How it works',
      'The smart pill organizer',
      'AI voice agent',
      'The family dashboard',
      'What Vitalyn does not do',
      'Start with this week',
    ]);
  });

  it('links to sign up, sign in and privacy', () => {
    renderPage();
    const targets = (name: string) =>
      screen.getAllByRole('link', { name }).map((link) => link.getAttribute('href'));
    // Header, hero and closing call to action.
    expect(targets('Sign up')).toEqual(['/signup', '/signup', '/signup']);
    expect(targets('Sign in')).toEqual(['/login', '/login', '/login']);
    const footer = within(screen.getByRole('contentinfo'));
    expect(footer.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy');
  });

  it('points every in-page link at something on the page', () => {
    const { container } = renderPage();
    const anchors = [...container.querySelectorAll('a[href^="#"]')];
    expect(anchors.length).toBeGreaterThan(0);
    for (const anchor of anchors) {
      expect(container.querySelector(anchor.getAttribute('href')!)).not.toBeNull();
    }
  });

  it('describes three illustrations of older adults', () => {
    renderPage();
    expect(screen.getAllByRole('img', { name: /older (woman|man)/i })).toHaveLength(3);
  });

  it('draws the organizer with 14 compartments in each illustration', () => {
    const { container } = renderPage();
    const organizers = container.querySelectorAll('[data-organizer]');
    expect(organizers).toHaveLength(3);
    for (const organizer of organizers) {
      expect(organizer.querySelectorAll('[data-compartment]')).toHaveLength(14);
    }
    const ids = [...container.querySelectorAll('[id]')].map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('lets a visitor try the 14 compartments', async () => {
    const user = userEvent.setup();
    renderPage();
    const group = within(screen.getByRole('group', { name: 'Organizer compartments' }));
    expect(group.getAllByRole('button')).toHaveLength(14);
    expect(screen.getByText('“Open the Monday morning compartment”')).toBeInTheDocument();

    const friday = group.getByRole('button', { name: 'Friday evening compartment' });
    await user.click(friday);
    expect(friday).toHaveAttribute('aria-pressed', 'true');
    expect(group.getAllByRole('button', { pressed: true })).toHaveLength(1);
    expect(screen.getByText('“Open the Friday evening compartment”')).toBeInTheDocument();
    expect(screen.getByText(/in the front row/)).toBeInTheDocument();
  });

  it('presents the voice agent as coming soon and without diagnosis', async () => {
    const user = userEvent.setup();
    renderPage();
    const voice = within(section('AI voice agent'));
    expect(voice.getByText('Coming soon', { selector: 'span' })).toBeInTheDocument();
    expect(voice.getByText(/does not work yet/)).toHaveTextContent('will not diagnose');
    await user.click(voice.getByRole('tab', { name: 'Meals' }));
    expect(voice.getByText('Have you had something to eat today?')).toBeInTheDocument();
  });

  it('labels the health preview as sample data', async () => {
    const user = userEvent.setup();
    renderPage();
    const family = within(section('The family dashboard'));
    expect(family.getByText(/Health data is sample data today/)).toBeInTheDocument();
    await user.click(family.getByRole('tab', { name: 'Health data' }));
    expect(within(family.getByRole('tabpanel')).getByText('Sample data')).toBeInTheDocument();
  });

  it('states what Vitalyn does not do', () => {
    renderPage();
    const limits = section('What Vitalyn does not do');
    for (const text of [
      /not a medical device/,
      /cannot contact emergency services/,
      /no sensors, electronics or lock/,
      /No automated phone calls/,
      /No wearable is connected/,
    ]) {
      expect(limits).toHaveTextContent(text);
    }
  });

  it('claims nothing it cannot back up', () => {
    const { container } = renderPage();
    expect(container.textContent).not.toMatch(
      /HIPAA|encrypt|certified|FDA|testimonial|clinically|trusted by/i,
    );
  });
});

describe('motion', () => {
  it('can be paused and resumed', async () => {
    motionSetting(false);
    const user = userEvent.setup();
    const { container } = renderPage();
    expect(states(container, 'drift')).toEqual(new Set(['on']));

    await user.click(screen.getByRole('button', { name: 'Pause animation' }));
    expect(states(container, 'drift')).toEqual(new Set(['off']));

    await user.click(screen.getByRole('button', { name: 'Play animation' }));
    expect(states(container, 'drift')).toEqual(new Set(['on']));
  });

  it('stops completely, with nothing faded out, under reduced motion', () => {
    motionSetting(true);
    const { container } = renderPage();
    expect(states(container, 'drift')).toEqual(new Set(['off']));
    expect(states(container, 'reveal')).toEqual(new Set(['shown']));
    for (const element of container.querySelectorAll<HTMLElement>('[data-reveal], [data-drift]')) {
      expect(element.style.opacity).not.toBe('0');
    }
    expect(screen.queryByRole('button', { name: /animation/ })).not.toBeInTheDocument();
  });

  it('follows the setting when it changes while the page is open', () => {
    const setReduced = motionSetting(false);
    const { container } = renderPage();
    expect(states(container, 'reveal')).toEqual(new Set(['waiting']));
    setReduced(true);
    expect(states(container, 'drift')).toEqual(new Set(['off']));
    expect(states(container, 'reveal')).toEqual(new Set(['shown']));
  });
});
