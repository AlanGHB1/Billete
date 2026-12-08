import { createConfig } from '@billete/config/eslint';
import nextPlugin from '@next/eslint-plugin-next';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';

export default createConfig(
  { tsconfigRootDir: import.meta.dirname },
  { ignores: ['next-env.d.ts'] },
  nextPlugin.configs['core-web-vitals'],
  reactHooks.configs.flat['recommended-latest'],
  // Accesibilidad (CLAUDE.md §5): etiquetas, roles, foco…
  jsxA11y.flatConfigs.recommended,
);
