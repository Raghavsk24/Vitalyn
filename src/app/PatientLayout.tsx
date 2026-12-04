import { Navigate } from 'react-router';
import { useCurrentUser } from '@/data';
import { useProfile } from '@/features/profile/profile';
import { VoiceHome } from '@/features/voice/VoiceHome';
import { PATIENT_WELCOME_PATH } from './paths';

/** The patient's dashboard, reached after the welcome questions the first time. */
export function PatientHomeRoute() {
  const profile = useProfile(useCurrentUser()!.id);
  return profile.onboarded ? <VoiceHome /> : <Navigate to={PATIENT_WELCOME_PATH} replace />;
}
