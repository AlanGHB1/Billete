import { describe, expect, it } from 'vitest';
import { COLOR_TOKENS, walletPastelColors, withOpacity } from './colors';
import { kebab } from './css';
import { tailwindColorName, tailwindTheme } from './tailwind';
import { typography } from './typography';

describe('tema de Tailwind', () => {
  it('trae un color por cada token, apuntando a su variable CSS', () => {
    for (const token of COLOR_TOKENS) {
      const name = tailwindColorName(token);
      expect(tailwindTheme.colors[name]).toBe(`var(--color-${name})`);
    }
    expect(tailwindTheme.colors['card-base']).toBe('var(--color-card-base)');
  });

  it('no trae la paleta por defecto de Tailwind ni ningún hex', () => {
    expect(Object.keys(tailwindTheme.colors)).not.toContain('blue');
    for (const value of Object.values(tailwindTheme.colors)) {
      expect(value).not.toMatch(/^#/);
    }
  });

  it('trae la escala de letra con su interlineado', () => {
    expect(Object.keys(tailwindTheme.fontSize)).toEqual(Object.keys(typography).map(kebab));
    expect(Object.keys(tailwindTheme.fontSize)).toContain('large-title');
    expect(tailwindTheme.fontSize.body).toEqual([
      '17px',
      { lineHeight: '22px', fontWeight: '400' },
    ]);
  });
});

describe('withOpacity', () => {
  it('convierte hex + opacidad a rgba', () => {
    expect(withOpacity('#DEC4F2', 0.95)).toBe('rgba(222,196,242,0.95)');
    expect(() => withOpacity('#FFF', 0.5)).toThrow();
    expect(() => withOpacity('#FFFFFF', 2)).toThrow();
  });

  it('arma los pasteles de la tarjeta de cada modo', () => {
    expect(walletPastelColors('dark').menta).toBe('rgba(208,226,214,0.22)');
  });
});
