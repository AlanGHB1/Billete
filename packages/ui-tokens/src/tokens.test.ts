import { describe, expect, it } from 'vitest';
import { COLOR_TOKENS, colors } from './colors';
import { cssVariables, cssVarName, themeVariables } from './css';
import { radii, sizes } from './layout';
import { typography } from './typography';

describe('variables CSS', () => {
  it('usan los nombres del CLAUDE.md', () => {
    expect(cssVarName('bg')).toBe('--color-bg');
    expect(cssVarName('cardBase')).toBe('--color-card-base');
    expect(cssVarName('text2')).toBe('--color-text-2');
    expect(cssVarName('onAction')).toBe('--color-on-action');
    expect(cssVarName('money')).toBe('--color-money');
  });

  it('traen los dos modos', () => {
    const css = cssVariables();
    expect(css).toContain(`--color-bg: ${colors.light.bg};`);
    expect(css).toContain(`--color-bg: ${colors.dark.bg};`);
    expect(css).toContain("[data-theme='dark']");
    expect(css).toContain('prefers-color-scheme: dark');
  });

  it('la app recibe un objeto por modo con todos los tokens', () => {
    for (const scheme of ['light', 'dark'] as const) {
      const vars = themeVariables(scheme);
      expect(Object.keys(vars)).toHaveLength(COLOR_TOKENS.length);
      expect(vars['--color-money']).toBe(colors[scheme].money);
      expect(vars['--color-text-2']).toBe(colors[scheme].text2);
    }
  });
});

describe('tamaños', () => {
  it('todo lo táctil mide 44 pt o más', () => {
    expect(sizes.touchMin).toBeGreaterThanOrEqual(44);
    for (const key of ['button', 'field', 'otpCell', 'iconButton', 'tabBar'] as const) {
      expect(sizes[key]).toBeGreaterThanOrEqual(sizes.touchMin);
    }
  });

  it('los radios no superan la mitad de lo que redondean', () => {
    expect(radii.field * 2).toBeLessThanOrEqual(sizes.field);
    expect(radii.checkbox * 2).toBeLessThanOrEqual(sizes.checkbox);
  });
});

describe('tipografía', () => {
  it('el interlineado nunca es menor que la letra', () => {
    for (const style of Object.values(typography)) {
      expect(style.lineHeight).toBeGreaterThanOrEqual(style.fontSize);
    }
  });

  it('va de mayor a menor', () => {
    const sizesInOrder = Object.values(typography).map((style) => style.fontSize);
    expect(sizesInOrder).toEqual([...sizesInOrder].sort((a, b) => b - a));
  });
});
