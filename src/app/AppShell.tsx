import { Bell, ChartLine, HeartPulse, LayoutDashboard, Pill, Settings } from 'lucide-react';
import { Outlet } from 'react-router';
import { usePatient, useSession } from '@/data';
import { AppFrame, type NavItem } from './AppFrame';
import {
  HOME_PATH,
  PATIENT_EXPERTS_PATH,
  PATIENT_HEALTH_PATH,
  PATIENT_MEDICINES_PATH,
  PATIENT_SETTINGS_PATH,
} from './paths';

const PATIENT_ITEMS: NavItem[] = [
  { to: HOME_PATH.patient, label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: PATIENT_MEDICINES_PATH, label: 'My medicines', icon: Pill },
  { to: PATIENT_EXPERTS_PATH, label: 'Health Experts', icon: HeartPulse },
  { to: PATIENT_HEALTH_PATH, label: 'Health data', icon: ChartLine },
  { to: PATIENT_SETTINGS_PATH, label: 'Settings', icon: Settings, footer: true },
];

const FAMILY_ITEMS: NavItem[] = [
  { to: HOME_PATH.family, label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/family/medications', label: 'Medications', icon: Pill },
  { to: '/family/alerts', label: 'Alerts', icon: Bell },
];

export function AppShell() {
  const { user, signOut } = useSession();
  const patient = usePatient();
  // Signed-out visitors are only passing through, on their way to sign-in.
  if (!user) return <Outlet />;
  const isPatient = user.role === 'patient';
  // A family member with nobody to follow has nowhere to go yet.
  const familyItems = patient ? FAMILY_ITEMS : [];
  return (
    <AppFrame
      user={user}
      navLabel={isPatient ? 'Patient' : 'Family'}
      items={isPatient ? PATIENT_ITEMS : familyItems}
      onSignOut={signOut}
    >
      <Outlet />
    </AppFrame>
  );
}
