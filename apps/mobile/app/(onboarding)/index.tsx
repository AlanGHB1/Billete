import { Redirect } from 'expo-router';
import { useSessionStatus } from '../../src/features/auth';
import { WelcomeScreen } from '../../src/features/onboarding';

// R1. Con la sesión guardada en el teléfono, la app abre directamente Inicio.
export default function Entrada() {
  const status = useSessionStatus();
  if (status === 'signedIn') return <Redirect href="/inicio" />;
  return <WelcomeScreen />;
}
