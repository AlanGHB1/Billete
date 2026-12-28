/**
 * `pnpm.cmd --filter api demo:snapshot`: genera la foto de demo de la app
 * (`apps/mobile/src/lib/demo/snapshot.json`) con las respuestas reales de la API sobre el seed
 * demo, más los escenarios de retiro (`DEMO_SCENARIOS`). Las rutas están en `demo-endpoints.ts`. Es un archivo generado: no se edita a mano.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDemoSnapshotWithScenarios } from './demo-snapshot';

const OUTPUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../mobile/src/lib/demo/snapshot.json',
);

const snapshot = await buildDemoSnapshotWithScenarios();
await mkdir(dirname(OUTPUT), { recursive: true });
await writeFile(OUTPUT, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
console.warn(`Foto de demo escrita en ${OUTPUT} (${Object.keys(snapshot).length} rutas).`);
