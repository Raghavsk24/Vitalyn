import { BrowserRouter, Route, Routes } from 'react-router';
import { DataProvider, useCurrentUser, type DataStore, type SessionStorageLike } from '@/data';
import { AlertsPage, AlertsRuntime } from '@/features/alerts';
import { FamilyAccessPage, SignInPage, SignUpPage } from '@/features/auth';
import { ExpertPage, ExpertsPage } from '@/features/experts';
import { MedicationsPage, MedicationsRuntime } from '@/features/medications';
import { AppShell } from './AppShell';
import { FamilyDashboardRoute, FamilyLayout } from './FamilyLayout';
import { PatientHomeRoute, PatientLayout } from './PatientLayout';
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
          shell: <AppShell />,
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
              <Route element={<RequireRole role="patient" />}>
                <Route path="patient" element={<PatientLayout />}>
                  <Route index element={<PatientHomeRoute />} />
                  <Route path="family" element={<FamilyAccessPage />} />
                  <Route path="experts" element={<ExpertsPage />} />
                  <Route path="experts/:expertId" element={<ExpertPage />} />
                </Route>
              </Route>
              <Route element={<RequireRole role="family" />}>
                <Route path="family" element={<FamilyLayout />}>
                  <Route index element={<FamilyDashboardRoute />} />
                  <Route path="medications" element={<MedicationsPage />} />
                  <Route path="alerts" element={<AlertsPage />} />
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
