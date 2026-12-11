import { describe, expect, it } from 'vitest';
import { DEMO_ENDPOINTS } from './demo-endpoints';
import { buildDemoSnapshot, snapshotKey } from './demo-snapshot';

describe('foto de demo de la app', () => {
  it('la lista de rutas no está vacía, no se repite y son GET de /v1 o /api/auth', () => {
    expect(DEMO_ENDPOINTS.length).toBeGreaterThan(0);
    expect(new Set(DEMO_ENDPOINTS).size).toBe(DEMO_ENDPOINTS.length);
    for (const path of DEMO_ENDPOINTS) expect(path).toMatch(/^\/(v1|api\/auth)\//);
  });

  it('entra como María y guarda cada ruta con su clave «GET /ruta», en JSON válido', async () => {
    const snapshot = await buildDemoSnapshot();
    expect(Object.keys(snapshot)).toEqual(DEMO_ENDPOINTS.map(snapshotKey));
    expect(JSON.parse(JSON.stringify(snapshot))).toEqual(snapshot);
    const countries = snapshot['GET /v1/countries'] as { items: { code: string }[] };
    expect(countries.items.map((country) => country.code)).toContain('VE');
  });

  it('una ruta que no responde 200 hace fallar la foto', async () => {
    await expect(buildDemoSnapshot({ endpoints: ['/v1/no-existe'] })).rejects.toThrow(
      'GET /v1/no-existe respondió 404',
    );
  });
});
