import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Cada archivo levanta un Postgres en memoria (PGlite) y aplica las migraciones.
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
