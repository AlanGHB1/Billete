# Foto de demo (`snapshot.json`)

Respuestas reales de la API sobre el seed demo, para el **modo demo** (sin `EXPO_PUBLIC_API_URL`).
Archivo generado: no se edita a mano. Se regenera con `pnpm.cmd --filter api demo:snapshot`.

## Claves

- Con sesión (la usuaria demo María): `"GET /v1/ruta?query"` → `"GET /v1/me/balance"`.
- Sin sesión (invitado, «Solo mirar»): `"GUEST GET /v1/ruta?query"` → `"GUEST GET /v1/campaigns"`.
- La ruta va igual que la pide la app, query incluida y en el mismo orden (`/v1/campaigns?category=clip`).
- El valor es el cuerpo JSON de la respuesta 200, tal cual (camelCase, dinero en centavos).
- Si una clave no está, la ruta no está en la foto: añádela en `apps/api/scripts/demo-endpoints*.ts`.

La forma de la clave la define `snapshotKey(path, { guest })` en `apps/api/scripts/demo-snapshot.ts`.

## Datos

- Los IDs son fijos (`00000000-0000-7000-8000-000000000001`…) y coinciden entre claves y cuerpos.
- La foto se genera con un reloj fijo (`DEMO_NOW`, 2026-12-12 15:00 UTC): `daysLeft` y los textos
  relativos que manda la API no cambian; las fechas absolutas son de esos días.
- Las escrituras (`POST`, `PUT`, `DELETE`) no están en la foto: se simulan en la app por funcionalidad.
