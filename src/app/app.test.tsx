import { screen } from '@testing-library/react';
import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SEED_IDS } from '../data';
import { createTestStore, renderWithStore, type RenderWithStoreOptions } from '../data/testing';
import { AppRoutes } from './App';

// The shell is tested against fake features, so these tests do not depend on
// what the feature screens contain.
const mounts = vi.hoisted(() => ({ alerts: 0, medications: 0 }));

vi.mock('../features/patient', () => ({ PatientPage: () => <h1>fake patient</h1> }));
vi.mock('../features/family', () => ({ FamilyDashboardPage: () => <h1>fake dashboard</h1> }));
vi.mock('../features/medications', () => ({
  MedicationsPage: () => <h1>fake medications</h1>,
  MedicationsRuntime: function FakeRuntime() {
    useEffect(() => {
      mounts.medications += 1;
    }, []);
    return null;
  },
}));
vi.mock('../features/alerts', () => ({
  AlertsPage: () => <h1>fake alerts</h1>,
  AlertsBanner: () => <p>fake banner</p>,
  AlertsRuntime: function FakeRuntime() {
    useEffect(() => {
      mounts.alerts += 1;
    }, []);
    return null;
  },
}));

function CurrentPath() {
  return <output data-testid="path">{useLocation().pathname}</output>;
}

const renderApp = (options: RenderWithStoreOptions = {}) =>
  renderWithStore(
    <>
      <AppRoutes />
      <CurrentPath />
    </>,
    options,
  );

const path = () => screen.getByTestId('path').textContent;
const heading = (name: string) => screen.getByRole('heading', { level: 1, name });

beforeEach(() => {
  mounts.alerts = 0;
  mounts.medications = 0;
});

describe('mock sign-in', () => {
  it.each([
    ['Rose Sample', '/patient', 'fake patient'],
    ['Daniel Sample', '/family', 'fake dashboard'],
  ])('signs in %s and shows their home screen', async (name, expectedPath, title) => {
    const { actions } = renderApp();
    expect(heading('Sign in')).toBeInTheDocument();
    await actions.click(screen.getByRole('button', { name: `Continue as ${name}` }));
    expect(path()).toBe(expectedPath);
    expect(heading(title)).toBeInTheDocument();
    expect(screen.getByText(`Signed in as ${name}`)).toBeInTheDocument();
  });

  it('signs out back to the sign-in screen', async () => {
    const { actions } = renderApp({ userId: SEED_IDS.family, route: '/family/alerts' });
    await actions.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(path()).toBe('/');
    expect(heading('Sign in')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument();
  });
});

describe('role guard', () => {
  it.each(['/patient', '/family', '/family/medications', '/family/alerts', '/nowhere'])(
    'sends a signed-out visitor from %s to sign-in',
    (route) => {
      renderApp({ route });
      expect(path()).toBe('/');
      expect(heading('Sign in')).toBeInTheDocument();
    },
  );

  it.each(['/family', '/family/medications', '/family/alerts'])(
    'keeps a patient out of %s',
    (route) => {
      renderApp({ userId: SEED_IDS.patient, route });
      expect(path()).toBe('/patient');
      expect(heading('fake patient')).toBeInTheDocument();
    },
  );

  it('keeps a family member out of the patient view', () => {
    renderApp({ userId: SEED_IDS.family, route: '/patient' });
    expect(path()).toBe('/family');
  });

  it('treats an unknown stored user as signed out', () => {
    renderApp({ userId: 'user-deleted', route: '/patient' });
    expect(path()).toBe('/');
  });
});

describe('family layout', () => {
  it('navigates between tabs and shows the alerts banner on the dashboard only', async () => {
    const { actions } = renderApp({ userId: SEED_IDS.family, route: '/family' });
    const tab = (name: string) => screen.getByRole('link', { name });
    expect(screen.getByText('fake banner')).toBeInTheDocument();
    expect(tab('Dashboard')).toHaveAttribute('aria-current', 'page');

    await actions.click(tab('Medications'));
    expect(path()).toBe('/family/medications');
    expect(heading('fake medications')).toBeInTheDocument();
    expect(tab('Medications')).toHaveAttribute('aria-current', 'page');
    expect(tab('Dashboard')).not.toHaveAttribute('aria-current');
    expect(screen.queryByText('fake banner')).not.toBeInTheDocument();

    await actions.click(tab('Alerts'));
    expect(heading('fake alerts')).toBeInTheDocument();
  });
});

describe('feature runtimes', () => {
  it('are not mounted while signed out', () => {
    renderApp();
    expect(mounts).toEqual({ alerts: 0, medications: 0 });
  });

  it('are mounted once and survive navigation', async () => {
    const { actions } = renderApp({ userId: SEED_IDS.family, route: '/family' });
    await actions.click(screen.getByRole('link', { name: 'Alerts' }));
    await actions.click(screen.getByRole('link', { name: 'Medications' }));
    expect(mounts).toEqual({ alerts: 1, medications: 1 });
  });

  it('are mounted for the patient too', () => {
    renderApp({ userId: SEED_IDS.patient, route: '/patient' });
    expect(mounts).toEqual({ alerts: 1, medications: 1 });
  });
});

describe('shell', () => {
  it.each<[string, string | null]>([
    ['/', null],
    ['/patient', SEED_IDS.patient],
    ['/family', SEED_IDS.family],
  ])('shows the prototype notice on %s', (route, userId) => {
    renderApp({ route, userId });
    const notice = screen.getByRole('complementary', { name: 'Prototype notice' });
    expect(notice).toHaveTextContent(/not a medical device/i);
    expect(notice).toHaveTextContent(/no medical advice/i);
    expect(notice).toHaveTextContent(/cannot contact emergency services/i);
  });

  it('resets demo data only after confirmation', async () => {
    const store = createTestStore();
    store.update((draft) => {
      draft.medications = [];
    });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { actions } = renderApp({ store, userId: SEED_IDS.patient, route: '/patient' });
    const reset = screen.getByRole('button', { name: 'Reset demo data' });

    await actions.click(reset);
    expect(store.getState().medications).toHaveLength(0);

    confirm.mockReturnValue(true);
    await actions.click(reset);
    expect(store.getState().medications).toHaveLength(2);
    expect(path()).toBe('/patient');
  });
});
