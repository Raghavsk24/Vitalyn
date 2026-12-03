import type { Role } from '@/data';

export const LOGIN_PATH = '/login';
export const SIGNUP_PATH = '/signup';
export const PRIVACY_PATH = '/privacy';
/** Where a patient invites and removes family. */
export const PATIENT_FAMILY_PATH = '/patient/family';

export const HOME_PATH: Record<Role, string> = {
  patient: '/patient',
  family: '/family',
};
