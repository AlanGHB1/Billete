import type { ThemePref } from '@billete/shared';
import { colors, themeVariables, type ColorScheme, type Palette } from '@billete/ui-tokens';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { vars } from 'nativewind';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, useColorScheme, View } from 'react-native';

interface ThemeValue {
  /** El modo que se ve ahora. */
  scheme: ColorScheme;
  /** Colores del modo actual, para lo que no acepta `className` (iconos SVG, indicadores). */
  palette: Palette;
  /** Lo que eligió la persona: como el teléfono, claro u oscuro. */
  preference: ThemePref;
  setPreference: (preference: ThemePref) => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

// Las variables `--color-*` de cada modo. Las clases (`bg-surface`, `text-money`…) las leen.
const schemeVariables = {
  light: vars(themeVariables('light')),
  dark: vars(themeVariables('dark')),
};

/**
 * Tema claro u oscuro con la paleta Luma (CLAUDE.md §5). Sigue al teléfono salvo que la persona
 * elija otro modo. La preferencia todavía no se guarda: llega con Perfil › Ajustes (S6).
 */
export function ThemeProvider({
  children,
  initialPreference = 'system',
}: {
  children: ReactNode;
  initialPreference?: ThemePref;
}) {
  const system = useColorScheme();
  const [preference, setPreference] = useState<ThemePref>(initialPreference);
  const scheme: ColorScheme =
    preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
  const palette = colors[scheme];

  // Fondo de la ventana: evita destellos blancos al cambiar de pantalla en modo oscuro.
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(palette.bg);
  }, [palette.bg]);

  const value = useMemo(
    () => ({ scheme, palette, preference, setPreference }),
    [scheme, palette, preference],
  );

  return (
    <ThemeContext value={value}>
      <View style={[styles.root, schemeVariables[scheme]]}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        {children}
      </View>
    </ThemeContext>
  );
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme se usa dentro de <ThemeProvider>');
  return value;
}

const styles = StyleSheet.create({ root: { flex: 1 } });
