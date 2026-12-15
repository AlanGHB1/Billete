import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Los tests de módulos levantan un Postgres en memoria (PGlite) y aplican las migraciones:
    // con todo el monorepo corriendo a la vez, tarda más de los 10 s que da Vitest.
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
