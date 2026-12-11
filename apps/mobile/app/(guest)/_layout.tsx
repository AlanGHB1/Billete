import { Stack } from 'expo-router';
import { useTheme } from '../../src/theme';

/** Solo mirar, sin cuenta (fase 2). S0b «Solo estás mirando» se abre como hoja, como en el mapa. */
export default function GuestLayout() {
  const { palette } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.bg } }}>
      {/* Hoja estándar del sistema (`modal`): la `formSheet` salía vacía en Expo Go (decisiones.md). */}
      <Stack.Screen name="solo-mirando" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
