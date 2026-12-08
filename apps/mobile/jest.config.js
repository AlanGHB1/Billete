/** @type {import('jest').Config} */
module.exports = {
  // jest-expo ya transforma los paquetes de React Native y Expo, también con pnpm.
  preset: 'jest-expo',
  setupFilesAfterEnv: ['./jest.setup.ts'],
};
