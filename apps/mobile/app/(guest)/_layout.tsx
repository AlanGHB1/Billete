import { Stack } from 'expo-router';
import { useTheme } from '../../src/theme';

/** Solo mirar, sin cuenta (fase 2). S0b «Solo estás mirando» se abre como hoja, como en el mapa. */
export default function GuestLayout() {
  const { palette } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.bg } }}>
      <Stack.Screen name="solo-mirando" options={{ presentation: 'formSheet' }} />
    </Stack>
  );
}
