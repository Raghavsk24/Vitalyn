import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { DataProvider, useCurrentUser, type DataStore, type SessionStorageLike } from '@/data';
import { AlertsRuntime } from '@/features/alerts';
import { SignInPage, SignUpPage } from '@/features/auth';
import { ExpertPage, ExpertsPage } from '@/features/experts';
import { HealthPage, HealthTopicPage } from '@/features/health';
import { MedicationsRuntime } from '@/features/medications';
import { PatientPage } from '@/features/patient';
import { OnboardingPage } from '@/features/profile/OnboardingPage';
import { SettingsPage } from '@/features/profile/SettingsPage';
import { AppShell } from './AppShell';
import { FamilyDashboardRoute, FamilyLayout } from './FamilyLayout';
import { PatientHomeRoute } from './PatientLayout';
import { HOME_PATH } from './paths';
import { publicRoutes } from './publicRoutes';
import { RequireRole } from './RequireRole';
import { SignedOutOnly } from './SignedOutOnly';

/** Background work of the features, mounted once whenever someone is signed in. */
function Runtimes() {
  const user = useCurrentUser();
  if (!user) return null;
  return (
    <>
      <MedicationsRuntime />
      <AlertsRuntime />
    </>
  );
}

/** Everything below the router and data provider; tests render this. */
export function AppRoutes() {
  return (
    <>
      <Runtimes />
      <Routes>
        {publicRoutes({
          login: (
            <SignedOutOnly>
              <SignInPage />
            </SignedOutOnly>
          ),
          signup: (
            <SignedOutOnly>
              <SignUpPage />
            </SignedOutOnly>
          ),
          children: (
            <>
              {/* The welcome questions fill the screen, without the app frame. */}
              <Route element={<RequireRole role="patient" />}>
                <Route path="patient/welcome" element={<OnboardingPage />} />
              </Route>
              <Route element={<AppShell />}>
                <Route element={<RequireRole role="patient" />}>
                  <Route path="patient">
                    <Route index element={<PatientHomeRoute />} />
                    <Route path="medicines" element={<PatientPage />} />
                    <Route path="health" element={<HealthPage />} />
                    <Route path="health/:topicId" element={<HealthTopicPage />} />
                    <Route path="experts" element={<ExpertsPage />} />
                    <Route path="experts/:expertId" element={<ExpertPage />} />
                    <Route path="settings" element={<SettingsPage />} />
                  </Route>
                </Route>
                <Route element={<RequireRole role="family" />}>
                  <Route path="family" element={<FamilyLayout />}>
                    <Route index element={<FamilyDashboardRoute />} />
                    {/* The family sees the dashboard and nothing else. */}
                    <Route path="*" element={<Navigate to={HOME_PATH.family} replace />} />
                  </Route>
                </Route>
              </Route>
            </>
          ),
        })}
      </Routes>
    </>
  );
}

export interface AppProps {
  store: DataStore;
  /** Where the signed-in user is kept; defaults to this tab's session storage. */
  sessionStorage?: SessionStorageLike;
}

export function App({ store, sessionStorage }: AppProps) {
  return (
    <DataProvider store={store} sessionStorage={sessionStorage}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </DataProvider>
  );
}
