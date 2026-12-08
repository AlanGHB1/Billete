import { describe, expect, it } from 'vitest';
import { colors, COLOR_TOKENS, type ColorScheme } from './colors';
import { AA, contrast, flatten, parseColor, TEXT_PAIRS, textPairContrast } from './contrast';

describe('parseColor y contrast', () => {
  it('lee hex y rgba', () => {
    expect(parseColor('#3E3A52')).toEqual([62, 58, 82, 1]);
    expect(parseColor('rgba(30,30,30,0.64)')).toEqual([30, 30, 30, 0.64]);
    expect(parseColor('rgb(1, 2, 3)')).toEqual([1, 2, 3, 1]);
  });

  it('rechaza lo que no es un color', () => {
    expect(() => parseColor('#FFF')).toThrow();
    expect(() => parseColor('azul')).toThrow();
    expect(() => parseColor('rgba(1,2)')).toThrow();
    expect(() => parseColor('rgba(1,2,3,1.5)')).toThrow();
  });

  it('mezcla la transparencia sobre el fondo', () => {
    expect(flatten('rgba(0,0,0,0.5)', '#FFFFFF')).toEqual([127.5, 127.5, 127.5]);
    expect(() => flatten('rgba(0,0,0,0.5)', 'rgba(255,255,255,0.5)')).toThrow();
  });

  it('da los valores de referencia de WCAG', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrast('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
    expect(contrast('#767676', '#FFFFFF')).toBeCloseTo(4.54, 2);
  });
});

describe('paleta', () => {
  it.each(['light', 'dark'] as const)('todos los colores de %s se pueden leer', (scheme) => {
    for (const token of COLOR_TOKENS) {
      expect(() => parseColor(colors[scheme][token])).not.toThrow();
    }
  });

  it.each(['light', 'dark'] as const)('los fondos base de %s son sólidos', (scheme) => {
    for (const token of ['bg', 'surface', 'cardBase', 'action', 'danger'] as const) {
      expect(parseColor(colors[scheme][token])[3]).toBe(1);
    }
  });
});

/** Todo texto llega a AA (4,5:1) en los dos modos, también el de tamaño grande. */
describe.each(['light', 'dark'] as const)('contraste AA en %s', (scheme: ColorScheme) => {
  const palette = colors[scheme];
  it.each(TEXT_PAIRS)('$name', (pair) => {
    expect(textPairContrast(palette, pair)).toBeGreaterThanOrEqual(AA.text);
  });
});
