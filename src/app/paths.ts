import type { Role } from '@/data';

export const LOGIN_PATH = '/login';
export const SIGNUP_PATH = '/signup';
export const FORGOT_PASSWORD_PATH = '/forgot-password';
export const RESET_PASSWORD_PATH = '/reset-password';
/** Where a patient sees today's medicines and records them. */
export const PATIENT_MEDICINES_PATH = '/patient/medicines';
/** Where a patient invites and removes family. */
export const PATIENT_FAMILY_PATH = '/patient/family';
/** The patient's health experts. */
export const PATIENT_EXPERTS_PATH = '/patient/experts';
/** The patient's details, history and documents. */
export const PATIENT_SETTINGS_PATH = '/patient/settings';
/** The first-time questions. */
export const PATIENT_WELCOME_PATH = '/patient/welcome';

export const HOME_PATH: Record<Role, string> = {
  patient: '/patient',
  family: '/family',
};
