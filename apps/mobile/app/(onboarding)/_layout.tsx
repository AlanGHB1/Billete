import { Stack } from 'expo-router';
import { useTheme } from '../../src/theme';

/** Entrada a la app (fase 2). R2f «País» se abre como hoja, igual que en el mapa. */
export default function OnboardingLayout() {
  const { palette } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.bg } }}>
      {/* Hoja estándar del sistema (`modal`): la `formSheet` salía vacía en Expo Go (decisiones.md). */}
      <Stack.Screen name="pais" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
