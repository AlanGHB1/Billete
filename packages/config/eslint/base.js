// @ts-check
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Configuración base de ESLint para todo el monorepo.
 *
 * Cada paquete crea su `eslint.config.js` así:
 *
 *   import { createConfig } from '@billete/config/eslint';
 *   export default createConfig({ tsconfigRootDir: import.meta.dirname });
 *
 * y agrega lo propio (React, React Native, Next…) como argumentos extra.
 *
 * @param {{ tsconfigRootDir: string }} options
 * @param {...import('eslint').Linter.Config | import('eslint').Linter.Config[]} extra
 */
export function createConfig({ tsconfigRootDir }, ...extra) {
  return defineConfig(
    globalIgnores([
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/.expo/**',
      '**/.turbo/**',
      '**/coverage/**',
    ]),

    js.configs.recommended,

    // TypeScript con reglas que usan tipos (detectan promesas sin await, etc.)
    {
      files: ['**/*.{ts,tsx,mts,cts}'],
      extends: [tseslint.configs.recommendedTypeChecked],
      languageOptions: {
        parserOptions: { projectService: true, tsconfigRootDir },
      },
      rules: {
        '@typescript-eslint/no-explicit-any': 'error',
        '@typescript-eslint/no-floating-promises': 'error',
        '@typescript-eslint/consistent-type-imports': 'error',
        '@typescript-eslint/switch-exhaustiveness-check': 'error',
        '@typescript-eslint/no-unused-vars': [
          'error',
          { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
        ],
      },
    },

    // Archivos JS de configuración y scripts (corren en Node)
    {
      files: ['**/*.{js,mjs,cjs}'],
      languageOptions: { globals: { ...globals.node } },
    },

    // Reglas generales
    {
      rules: {
        eqeqeq: ['error', 'smart'],
        // En la API se usa el logger (pino); en la app, nada de console.log
        'no-console': ['warn', { allow: ['warn', 'error'] }],
      },
    },

    ...extra,
  );
}
