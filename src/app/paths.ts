import type { Role } from '@/data';

export const LOGIN_PATH = '/login';
export const SIGNUP_PATH = '/signup';
export const PRIVACY_PATH = '/privacy';
export const FORGOT_PASSWORD_PATH = '/forgot-password';
export const RESET_PASSWORD_PATH = '/reset-password';
/** Where a patient invites and removes family. */
export const PATIENT_FAMILY_PATH = '/patient/family';
/** The patient's health experts. */
export const PATIENT_EXPERTS_PATH = '/patient/experts';

export const HOME_PATH: Record<Role, string> = {
  patient: '/patient',
  family: '/family',
};
