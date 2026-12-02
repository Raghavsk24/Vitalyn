import { NavLink, Outlet } from 'react-router';
import { AlertsBanner } from '../features/alerts';
import { FamilyDashboardPage } from '../features/family';

const TABS = [
  { to: '/family', label: 'Dashboard', end: true },
  { to: '/family/medications', label: 'Medications', end: false },
  { to: '/family/alerts', label: 'Alerts', end: false },
];

export function FamilyLayout() {
  return (
    <div className="stack">
      <nav className="tabs" aria-label="Family">
        {TABS.map((tab) => (
          <NavLink key={tab.to} to={tab.to} end={tab.end} className="tabs__link">
            {tab.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}

export function FamilyDashboardRoute() {
  return (
    <>
      <AlertsBanner />
      <FamilyDashboardPage />
    </>
  );
}
