// Dirección de la API en los tests: la API de prueba (`src/test-api.ts`) responde en ella.
process.env.EXPO_PUBLIC_API_URL = 'http://api.test';

/** @type {import('jest').Config} */
module.exports = {
  // jest-expo ya transforma los paquetes de React Native y Expo, también con pnpm.
  preset: 'jest-expo',
  setupFilesAfterEnv: ['./jest.setup.ts'],
};
