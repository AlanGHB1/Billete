import { FONT_SCALE_PREFS, type FontScalePref } from '@billete/shared';
import { typography, type TypographyToken } from '@billete/ui-tokens';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useWindowDimensions, type TextStyle } from 'react-native';
import { FONT_SCALE_KEY, readPreference, savePreference } from '../lib/preferences-store';

/**
 * S6h «Tamaño de letra». `system` (por defecto) deja que el teléfono decida, como siempre.
 * Las otras opciones valen solo para Billete.
 *
 * PROVISIONAL: los multiplicadores son la pregunta abierta #10 (decisiones.md). «Muy grande»
 * usa el +30 % que muestra S1·A+; «Grande» queda en medio. Cambiarlos aquí basta.
 */
export const FONT_SCALE_MULTIPLIERS: Record<Exclude<FontScalePref, 'system'>, number> = {
  normal: 1,
  large: 1.15,
  xlarge: 1.3,
};

/**
 * Factor final: `null` si manda el teléfono; si no, el multiplicador elegido, pero nunca menor
 * que el tamaño que pide el teléfono (CLAUDE.md §0.8).
 */
export function fontScaleFactor(preference: FontScalePref, systemScale: number): number | null {
  if (preference === 'system') return null;
  return Math.max(FONT_SCALE_MULTIPLIERS[preference], systemScale || 1);
}

interface FontScaleValue {
  preference: FontScalePref;
  setPreference: (preference: FontScalePref) => void;
  /**
   * Cuánto se multiplica cada tamaño de la escala, o `null` si manda el teléfono.
   * Nunca es menor que el tamaño que pide el teléfono (CLAUDE.md §0.8: respetar el sistema):
   * «Normal» no achica la letra de quien la tiene grande en todo el teléfono.
   */
  factor: number | null;
}

const FontScaleContext = createContext<FontScaleValue>({
  preference: 'system',
  setPreference: () => undefined,
  factor: null,
});

export function FontScaleProvider({
  children,
  initialPreference,
}: {
  children: ReactNode;
  /** Para tests. En la app se lee lo guardado en el teléfono. */
  initialPreference?: FontScalePref;
}) {
  const { fontScale: systemScale } = useWindowDimensions();
  const [preference, setState] = useState<FontScalePref>(
    () => initialPreference ?? readPreference(FONT_SCALE_KEY, FONT_SCALE_PREFS, 'system'),
  );
  const setPreference = useCallback((next: FontScalePref) => {
    setState(next);
    savePreference(FONT_SCALE_KEY, next);
  }, []);

  const factor = fontScaleFactor(preference, systemScale);

  const value = useMemo(
    () => ({ preference, setPreference, factor }),
    [preference, setPreference, factor],
  );
  return <FontScaleContext value={value}>{children}</FontScaleContext>;
}

export function useFontScale(): FontScaleValue {
  return useContext(FontScaleContext);
}

/**
 * Tamaño de un texto de la escala con la preferencia de la persona. Sin preferencia propia
 * devuelve `undefined` y el texto crece con el teléfono (`allowFontScaling`, como siempre).
 * Con una opción propia, el tamaño ya viene calculado y el teléfono no lo vuelve a agrandar.
 */
export function useScaledType(variant: TypographyToken): {
  style: TextStyle | undefined;
  allowFontScaling: boolean | undefined;
} {
  const { factor } = useFontScale();
  if (factor === null) return { style: undefined, allowFontScaling: undefined };
  const base = typography[variant];
  return {
    style: {
      fontSize: Math.round(base.fontSize * factor),
      lineHeight: Math.round(base.lineHeight * factor),
    },
    allowFontScaling: false,
  };
}
