import { screen, within } from '@testing-library/react';
import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SEED_IDS } from '../data';
import { loadProfile, saveProfile } from '../features/profile/profile';
import { createTestStore, renderWithStore, type RenderWithStoreOptions } from '../data/testing';
import { AppRoutes } from './App';

// The shell is tested against fake features, so these tests do not depend on
// what the feature screens contain.
const mounts = vi.hoisted(() => ({ alerts: 0, medications: 0 }));

vi.mock('../features/patient', () => ({ PatientPage: () => <h1>fake patient</h1> }));
vi.mock('../features/family', () => ({ FamilyDashboardPage: () => <h1>fake dashboard</h1> }));
vi.mock('../features/health', () => ({
  HealthSection: () => <p>fake health</p>,
  HealthPage: () => <h1>fake health data</h1>,
  HealthTopicPage: () => <h1>fake health topic</h1>,
}));
vi.mock('../features/landing', () => ({ LandingPage: () => <h1>fake landing</h1> }));
vi.mock('../features/auth', () => ({
  SignInPage: () => <h1>fake sign in</h1>,
  SignUpPage: () => <h1>fake sign up</h1>,
  ForgotPasswordPage: () => <h1>fake forgot password</h1>,
  ResetPasswordPage: () => <h1>fake reset password</h1>,
  FamilyAccess: () => <p>fake family access</p>,
  LinkPatientPage: () => <h1>fake link patient</h1>,
}));
vi.mock('../features/medications', () => ({
  MedicationsRuntime: function FakeRuntime() {
    useEffect(() => {
      mounts.medications += 1;
    }, []);
    return null;
  },
}));
vi.mock('../features/alerts', () => ({
  FamilySettings: () => <p>fake family settings</p>,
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
  saveProfile(SEED_IDS.patient, { onboarded: true });
});

describe('public pages', () => {
  const PAGES: [string, string][] = [
    ['/', 'fake landing'],
  ];
  const ACCOUNT_PAGES: [string, string][] = [
    ['/login', 'fake sign in'],
    ['/signup', 'fake sign up'],
  ];

  it.each([...PAGES, ...ACCOUNT_PAGES])('shows %s to a signed-out visitor', (route, title) => {
    renderApp({ route });
    expect(path()).toBe(route);
    expect(heading(title)).toBeInTheDocument();
  });

  it.each(PAGES)('shows %s to someone signed in', (route, title) => {
    renderApp({ route, userId: SEED_IDS.patient });
    expect(heading(title)).toBeInTheDocument();
  });

  it.each(ACCOUNT_PAGES)('sends someone signed in from %s to their home', (route) => {
    renderApp({ route, userId: SEED_IDS.family });
    expect(path()).toBe('/family');
  });

  it('shows the landing page without the app shell', () => {
    renderApp({ route: '/', userId: SEED_IDS.family });
    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument();
  });

  it('sends an unknown address to the landing page', () => {
    renderApp({ route: '/nowhere' });
    expect(path()).toBe('/');
  });
});

describe('role guard', () => {
  it.each(['/patient', '/patient/health', '/family', '/family/medications', '/family/alerts'])(
    'sends a signed-out visitor from %s to sign-in',
    (route) => {
      renderApp({ route });
      expect(path()).toBe('/login');
      expect(heading('fake sign in')).toBeInTheDocument();
    },
  );

  it.each<[string, string]>([
    ['/patient', SEED_IDS.patient],
    ['/family', SEED_IDS.family],
  ])('marks %s with its role for screen sizing', (route, userId) => {
    renderApp({ route, userId });
    const screenRoot = screen.getByRole('main').firstElementChild;
    expect(screenRoot).toHaveAttribute('data-screen', route.slice(1));
  });

  it.each(['/family', '/family/medications', '/family/alerts'])(
    'keeps a patient out of %s',
    (route) => {
      renderApp({ userId: SEED_IDS.patient, route });
      expect(path()).toBe('/patient');
      expect(heading('Talk to Vitalyn')).toBeInTheDocument();
    },
  );

  it('keeps a family member out of the patient view', () => {
    renderApp({ userId: SEED_IDS.family, route: '/patient' });
    expect(path()).toBe('/family');
  });

  it('treats an unknown stored user as signed out', () => {
    renderApp({ userId: 'user-deleted', route: '/patient' });
    expect(path()).toBe('/login');
  });
});

describe('family layout', () => {
  it('offers only the dashboard, with the banner, health data and alert settings', () => {
    renderApp({ userId: SEED_IDS.family, route: '/family' });
    expect(screen.getByText('fake banner')).toBeInTheDocument();
    expect(screen.getByText('fake health')).toBeInTheDocument();
    expect(screen.getByText('fake family settings')).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Family' });
    expect(within(nav).getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Dashboard',
    ]);
    expect(screen.queryByRole('link', { name: 'Medications' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Alerts' })).not.toBeInTheDocument();
  });

  it.each(['/family/medications', '/family/alerts', '/family/anything'])(
    'sends a family member from %s back to the dashboard',
    (route) => {
      renderApp({ userId: SEED_IDS.family, route });
      expect(path()).toBe('/family');
      expect(screen.getByText('fake health')).toBeInTheDocument();
    },
  );
});

describe('feature runtimes', () => {
  it('are not mounted while signed out', () => {
    renderApp();
    expect(mounts).toEqual({ alerts: 0, medications: 0 });
  });

  it('are mounted once and survive navigation', async () => {
    const { actions } = renderApp({ userId: SEED_IDS.family, route: '/family' });
    await actions.click(screen.getByRole('link', { name: 'Dashboard' }));
    expect(mounts).toEqual({ alerts: 1, medications: 1 });
  });

  it('are mounted for the patient too', () => {
    renderApp({ userId: SEED_IDS.patient, route: '/patient' });
    expect(mounts).toEqual({ alerts: 1, medications: 1 });
  });
});

describe('patient layout', () => {
  it('moves between the screens in the side panel', async () => {
    const { actions } = renderApp({ userId: SEED_IDS.patient, route: '/patient' });
    expect(heading('Talk to Vitalyn')).toBeInTheDocument();
    await actions.click(screen.getByRole('link', { name: 'Health Experts' }));
    expect(heading('Health Experts')).toBeInTheDocument();
    await actions.click(screen.getByRole('link', { name: 'My medicines' }));
    expect(heading('fake patient')).toBeInTheDocument();
    await actions.click(screen.getByRole('link', { name: 'Health data' }));
    expect(heading('fake health data')).toBeInTheDocument();
    await actions.click(screen.getByRole('link', { name: 'Settings' }));
    expect(heading('Settings')).toBeInTheDocument();
  });

  it('collapses the side panel and remembers it', async () => {
    const { actions } = renderApp({ userId: SEED_IDS.patient, route: '/patient' });
    await actions.click(screen.getByRole('button', { name: 'Collapse side panel' }));
    expect(screen.getByRole('button', { name: 'Expand side panel' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Health Experts' })).toBeInTheDocument();
    expect(window.localStorage.getItem('vitalyn.sidebar')).toBe('collapsed');
  });

  it('opens settings from the account menu', async () => {
    const { actions } = renderApp({ userId: SEED_IDS.patient, route: '/patient' });
    await actions.click(screen.getByRole('button', { name: 'Signed in as Rose Sample' }));
    await actions.click(screen.getByRole('menuitem', { name: 'Settings' }));
    expect(path()).toBe('/patient/settings');
  });

  it('asks the welcome questions once, one at a time', async () => {
    window.localStorage.clear();
    const { actions } = renderApp({ userId: SEED_IDS.patient, route: '/patient' });
    expect(path()).toBe('/patient/welcome');
    await actions.click(screen.getByRole('button', { name: 'Continue' }));
    await actions.type(screen.getByRole('textbox'), 'Austin, Texas');
    await actions.click(screen.getByRole('button', { name: 'Continue' }));
    await actions.type(screen.getByRole('spinbutton'), '72');
    await actions.click(screen.getByRole('button', { name: 'Continue' }));
    await actions.click(screen.getByRole('button', { name: 'Diabetes' }));
    await actions.click(screen.getByRole('button', { name: 'Continue' }));
    await actions.upload(
      screen.getByLabelText('Upload medical documents'),
      new File(['x'], 'report.pdf'),
    );
    expect(await screen.findByText('report.pdf')).toBeInTheDocument();
    await actions.click(screen.getByRole('button', { name: 'Finish' }));
    expect(path()).toBe('/patient');
    expect(loadProfile(SEED_IDS.patient)).toMatchObject({
      name: 'Rose Sample',
      location: 'Austin, Texas',
      age: '72',
      history: 'Diabetes',
      onboarded: true,
      documents: [{ name: 'report.pdf' }],
    });
  });
});

describe('an unlinked family member', () => {
  it.each(['/family', '/family/medications', '/family/alerts'])(
    'is asked to link instead of seeing %s',
    (route) => {
      const store = createTestStore({
        mutate: (draft) => {
          for (const user of draft.users) delete user.patientId;
        },
      });
      renderApp({ store, userId: SEED_IDS.family, route });
      expect(heading('fake link patient')).toBeInTheDocument();
      expect(screen.queryByRole('navigation', { name: 'Family' })).not.toBeInTheDocument();
    },
  );
});

describe('shell', () => {
  it('offers no demo controls', () => {
    renderApp({ userId: SEED_IDS.patient, route: '/patient' });
    expect(screen.queryByRole('button', { name: /demo/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/prototype|made-up/i)).not.toBeInTheDocument();
  });
});
