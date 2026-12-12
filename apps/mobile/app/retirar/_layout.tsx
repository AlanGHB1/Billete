import { Stack } from 'expo-router';
import { useTheme } from '../../src/theme';

/** «Retirar mi dinero» (S5a → S5a2 → S5b → S5c): una sola hoja con sus pasos dentro. */
export default function WithdrawLayout() {
  const { palette } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.bg } }} />
  );
}
