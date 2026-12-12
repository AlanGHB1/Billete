import { Stack } from 'expo-router';
import { useTheme } from '../../src/theme';

/** Perfil (S6). «¿Cerrar sesión?» y «Borrar mi cuenta» se abren como hojas, como en el mapa. */
export default function PerfilLayout() {
  const { palette } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.bg } }}>
      {/* Hoja estándar del sistema (`modal`): la `formSheet` salía vacía en Expo Go (decisiones.md). */}
      <Stack.Screen name="cerrar-sesion" options={{ presentation: 'modal' }} />
      <Stack.Screen name="borrar-cuenta" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
