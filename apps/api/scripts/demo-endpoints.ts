/**
 * Rutas `GET` cuya respuesta se guarda en la foto de demo de la app
 * (`apps/mobile/src/lib/demo/snapshot.json`), pedidas como la usuaria demo María.
 *
 * Para que una pantalla nueva funcione en modo demo (Expo Go sin API), añade aquí su ruta tal
 * como la pide la app, con su query si la lleva (`/v1/campaigns?limit=20`), y vuelve a generar
 * la foto con `pnpm.cmd --filter api demo:snapshot`. La clave en la foto será `"GET <ruta>"`.
 */
export const DEMO_ENDPOINTS: readonly string[] = ['/v1/countries'];
