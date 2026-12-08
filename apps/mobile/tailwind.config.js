const { tailwindTheme } = require('@billete/ui-tokens');

/**
 * El mismo tema que el panel, salido de @billete/ui-tokens: solo existen nuestros colores
 * (`bg-surface`, `text-money`…), que apuntan a variables. El modo claro u oscuro cambia los
 * valores de esas variables (ver src/theme/ThemeProvider.tsx).
 *
 * En JavaScript y no en TypeScript: el preset de NativeWind 4 no trae tipos.
 *
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: tailwindTheme,
};
