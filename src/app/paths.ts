import type { Role } from '@/data';

export const LOGIN_PATH = '/login';
export const SIGNUP_PATH = '/signup';
export const PRIVACY_PATH = '/privacy';

export const HOME_PATH: Record<Role, string> = {
  patient: '/patient',
  family: '/family',
};
