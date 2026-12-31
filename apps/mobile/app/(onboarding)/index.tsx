import { Redirect } from 'expo-router';
import { View } from 'react-native';
import { useSessionStatus } from '../../src/features/auth';
import { WelcomeScreen } from '../../src/features/onboarding';

// R1. Con la sesión guardada en el teléfono, la app abre directamente Inicio. Mientras se lee
// (un instante) solo se pinta el fondo: así no asoma la Bienvenida a quien ya tiene cuenta.
export default function Entrada() {
  const status = useSessionStatus();
  if (status === 'loading') return <View className="flex-1 bg-bg" />;
  if (status === 'signedIn') return <Redirect href="/inicio" />;
  return <WelcomeScreen />;
}
