import { createConfig } from '@billete/config/eslint';
import reactHooks from 'eslint-plugin-react-hooks';

export default createConfig(
  { tsconfigRootDir: import.meta.dirname },
  { ignores: ['expo-env.d.ts', 'nativewind-env.d.ts'] },
  reactHooks.configs.flat['recommended-latest'],
  // Configuración de Babel, Metro y Jest: CommonJS (así las leen esas herramientas).
  { files: ['*.js'], languageOptions: { sourceType: 'commonjs' } },
);
