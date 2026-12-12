import { THEME_PREFS, type FontScalePref, type ThemePref } from '@billete/shared';
import { colors, themeVariables, type ColorScheme, type Palette } from '@billete/ui-tokens';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { vars } from 'nativewind';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { StyleSheet, useColorScheme, View } from 'react-native';
import { readPreference, savePreference, THEME_KEY } from '../lib/preferences-store';
import { FontScaleProvider } from './FontScale';

interface ThemeValue {
  /** El modo que se ve ahora. */
  scheme: ColorScheme;
  /** Colores del modo actual, para lo que no acepta `className` (iconos SVG, indicadores). */
  palette: Palette;
  /** Lo que eligió la persona: como el teléfono, claro u oscuro. */
  preference: ThemePref;
  /** Cambia el tema y lo guarda en el teléfono (`billete.theme`). */
  setPreference: (preference: ThemePref) => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

// Las variables `--color-*` de cada modo. Las clases (`bg-surface`, `text-money`…) las leen.
const schemeVariables = {
  light: vars(themeVariables('light')),
  dark: vars(themeVariables('dark')),
};

/**
 * Tema claro u oscuro con la paleta Luma (CLAUDE.md §5) y tamaño de letra (S6h). Sigue al
 * teléfono salvo que la persona elija otra cosa en Perfil. Lo elegido se guarda en el teléfono y
 * se lee sin esperar al abrir, así el primer dibujo ya sale con el tema bueno (sin parpadeo).
 *
 * Pendiente: sincronizar `themePref` con la cuenta cuando exista `PATCH /v1/me`.
 */
export function ThemeProvider({
  children,
  initialPreference,
  initialFontScale,
}: {
  children: ReactNode;
  /** Para tests. En la app se lee lo guardado en el teléfono. */
  initialPreference?: ThemePref;
  initialFontScale?: FontScalePref;
}) {
  const system = useColorScheme();
  const [preference, setState] = useState<ThemePref>(
    () => initialPreference ?? readPreference(THEME_KEY, THEME_PREFS, 'system'),
  );
  const setPreference = useCallback((next: ThemePref) => {
    setState(next);
    savePreference(THEME_KEY, next);
  }, []);
  const scheme: ColorScheme =
    preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
  const palette = colors[scheme];

  // Fondo de la ventana: evita destellos blancos al cambiar de pantalla en modo oscuro.
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(palette.bg);
  }, [palette.bg]);

  const value = useMemo(
    () => ({ scheme, palette, preference, setPreference }),
    [scheme, palette, preference, setPreference],
  );

  return (
    <ThemeContext value={value}>
      <FontScaleProvider initialPreference={initialFontScale}>
        <View style={[styles.root, schemeVariables[scheme]]}>
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          {children}
        </View>
      </FontScaleProvider>
    </ThemeContext>
  );
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme se usa dentro de <ThemeProvider>');
  return value;
}

const styles = StyleSheet.create({ root: { flex: 1 } });
