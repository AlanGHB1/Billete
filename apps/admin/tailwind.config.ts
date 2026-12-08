import { tailwindTheme } from '@billete/ui-tokens';

/**
 * Tema del panel: sale de `@billete/ui-tokens` (los mismos tokens que la app).
 * Reemplaza los colores por defecto de Tailwind: solo existen los tokens (`bg-surface`,
 * `text-money`…). Se carga desde `src/app/globals.css` con `@config`.
 */
export default {
  theme: tailwindTheme,
};
