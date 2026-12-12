# Modelo de datos

El esquema vive en `packages/db/schema/*.ts` (Drizzle) y las migraciones en `packages/db/migrations/`.
Este documento explica **qué hay y por qué**; el detalle exacto de cada columna está en el código.

## Cómo se cambia

1. Editar el esquema en `packages/db/schema/`.
2. `pnpm db:generate` crea la migración SQL. Revisarla antes de subirla.
3. `pnpm db:migrate` la aplica (usa `DIRECT_DATABASE_URL`).

- **Nunca** se edita una migración ya aplicada, y **nunca** se usa `drizzle-kit push`.
- Lo que Drizzle no sabe expresar (triggers, permisos) va en una migración escrita a mano: `pnpm --filter @billete/db generate --custom --name=<nombre>`.
- El CI falla si el esquema cambió y falta la migración.

## Convenciones

| Qué               | Cómo                                                                                                                                                     |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| IDs               | `id uuid` v7 (ordenable por fecha), generado en el servidor. Referencias públicas cortas en un campo aparte (`campaign_invite_codes.code`).              |
| Fechas            | `created_at` y `updated_at` en todas las tablas, `timestamptz` (UTC).                                                                                    |
| Nombres           | Columnas en `snake_case` explícito; en TypeScript, `camelCase`.                                                                                          |
| Dinero            | `*_cents integer` + `currency` (`USD`). Nunca `float`. Los saldos salen del ledger.                                                                      |
| Enums             | `pgEnum` con los valores de `@billete/shared` (`states.ts`, `enums.ts`): una sola fuente.                                                                |
| Datos sensibles   | Columnas `*_enc` con el texto cifrado (AES-256-GCM, §13): `v1.<iv>.<tag>.<cifrado>` en base64url, clave `ENCRYPTION_KEY` (`apps/api/src/lib/crypto.ts`). |
| Reglas en la base | `CHECK`, `UNIQUE` e índices parciales para lo que nunca debe pasar (ver cada tabla). La API valida primero; la base es la red de seguridad.              |

## Seguridad (Supabase)

- **RLS activado en las 40 tablas, sin políticas**: nadie que no sea el dueño de las tablas lee ni escribe nada.
- La migración `0002_revoke_public_roles` además **quita todos los permisos** a `anon` y `authenticated` (los roles de la API REST de Supabase), también para las tablas que se creen después.
- La API se conecta con el usuario dueño (`postgres`), que no está sujeto a RLS.
- **Para el equipo:** desactivar también la Data API de Supabase en el panel del proyecto (Settings › API).
- Los tests lo comprueban simulando los roles de Supabase (`packages/db/src/migrations.test.ts`).

## Diagrama (lo principal)

```mermaid
erDiagram
  countries ||--o{ users : "vive en"
  countries ||--o{ country_payout_methods : "cobra con"
  users ||--o| user_kyc : "datos para cobrar"
  users ||--o{ payout_accounts : "cuentas para cobrar"
  users ||--o{ social_accounts : "TikTok / Instagram"
  users ||--o{ campaign_members : "toma"
  campaigns ||--o{ campaign_members : ""
  campaigns ||--o{ campaign_rules : "reglas ✓ ✕"
  campaigns ||--o{ campaign_steps : "4 pasos"
  campaigns ||--o{ campaign_access_requests : "privada"
  users ||--o{ submissions : "envía"
  campaigns ||--o{ submissions : ""
  social_accounts ||--o{ submissions : "publicado en"
  submissions ||--o| submission_appeals : "una apelación"
  submissions ||--o{ view_snapshots : "vistas en el tiempo"
  ledger_transactions ||--|{ ledger_entries : "suman 0"
  ledger_accounts ||--o{ ledger_entries : ""
  users ||--o{ payouts : "retira"
  payout_accounts ||--o{ payouts : "a"
  users ||--o{ notifications : ""
  users ||--o{ conversations : ""
  conversations ||--o{ messages : ""
```

## Tablas por área

### Personas — `schema/users.ts`, `schema/staff.ts`

| Tabla             | Para qué                                                                                                                                                                                                                                                                 | Reglas en la base                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| `users`           | Creadores y equipo. Es también el modelo `user` de Better Auth (`name`, `email`, `email_verified`, `image`, más `phone_e164`/`phone_verified`). Desde la fase 2, `first_name` y `last_name` por separado; `name` = «nombre apellido». Con teléfono, `email` queda vacío. | Teléfono único y en E.164. Versión y fecha de términos van juntas.              |
| `user_kyc`        | «Tus datos» (S5a). Documento y dirección cifrados.                                                                                                                                                                                                                       | Uno por persona.                                                                |
| `payout_accounts` | PayPal / Binance (S5a2, S6b). Destino cifrado + `destination_masked` para mostrar sin descifrar. Al cambiarla, la vieja se archiva.                                                                                                                                      | Una sola principal activa por persona.                                          |
| `social_accounts` | TikTok / Instagram conectados (tokens cifrados, seguidores, primera vez vista).                                                                                                                                                                                          | Una cuenta de TikTok no puede estar en dos personas.                            |
| `devices`         | Token de Expo para las notificaciones push.                                                                                                                                                                                                                              | Token único.                                                                    |
| `staff_roles`     | Roles del panel (§9).                                                                                                                                                                                                                                                    | `campaign_admin` siempre con campaña; los demás, globales. Sin roles repetidos. |

### Login — `schema/auth.ts` (fase 2, migración `0003_auth_tables`)

Las usa Better Auth 1.7 a través de `packages/auth`. Solo las lee la API.

| Tabla           | Para qué                                                                                                        | Reglas en la base                             |
| --------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `sessions`      | Una por dispositivo. `token` es el `Authorization: Bearer`. Duran 60 días y se renuevan con el uso.             | Token único. Se borran con la persona.        |
| `accounts`      | Apple y Google (tarea 8). Con teléfono no hay fila. Sus tokens irán cifrados.                                   | Un proveedor + id solo una vez.               |
| `verifications` | Códigos pendientes («123456:2» = código e intentos fallidos). Duran 5 minutos y se borran al usarse.            | —                                             |
| `rate_limits`   | Contadores del límite por IP (20 códigos por hora).                                                             | Clave única.                                  |
| `otp_requests`  | Cada código pedido: límite por número (5 por hora), espera de 30 s y gasto en mensajes. Solo **hashes** (HMAC). | Índice por número y fecha para contar rápido. |

### Países — `schema/countries.ts`

| Tabla                    | Para qué                                                                                 | Reglas en la base                                |
| ------------------------ | ---------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `countries`              | Países con prefijo y locale. Se activan desde el panel.                                  | Código ISO de 2 letras, prefijo `+` y dígitos.   |
| `country_payout_methods` | Métodos por país con comisión, mínimo y clave del texto «llega en…». Editables en panel. | Uno por país y método. Comisión ≥ 0, mínimo > 0. |

### Trabajos — `schema/campaigns.ts`

| Tabla                      | Para qué                                                                              | Reglas en la base                                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `campaigns`                | El trabajo: pago, presupuesto, lugares, fechas, ventana, hashtag, privacidad, estado. | Tarifa > 0, lugares tomados ≤ totales, fin después del inicio, ventana > 0, hashtag con `#` y sin espacios. |
| `campaign_rules`           | Reglas ✓ / ✕ de S3. El checklist de S4a sale de aquí.                                 | Orden único por campaña.                                                                                    |
| `campaign_steps`           | Los 4 pasos de «Cómo hacer tu video».                                                 | Orden único por campaña.                                                                                    |
| `campaign_assets`          | Video explicativo y material (en Storage o enlace externo).                           | Exactamente una de las dos ubicaciones.                                                                     |
| `campaign_members`         | Quién tomó el trabajo y desde cuándo (el video tiene que publicarse después).         | Una vez por persona y campaña.                                                                              |
| `campaign_invite_codes`    | Códigos para campañas privadas.                                                       | Código único; usos ≤ máximo.                                                                                |
| `campaign_access_requests` | «Pedir acceso» (S2b).                                                                 | Un solo pedido pendiente por persona y campaña.                                                             |
| `campaign_slot_alerts`     | «Avísame si se abren lugares» (trabajo lleno).                                        | Uno por persona y campaña.                                                                                  |

### Videos — `schema/submissions.ts`

| Tabla                | Para qué                                                                                                                                                           | Reglas en la base                                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `submissions`        | El video enviado: link, datos que trae TikTok (id, título y portada de S4, descripción, duración, fecha), checklist confirmado, estado, revisión, riesgo, ventana. | Un mismo video no se envía dos veces. Rechazado ⇒ con motivo. Contando, por pagar o pagado ⇒ con ventana válida. |
| `submission_appeals` | «Pide otra revisión».                                                                                                                                              | Una por video.                                                                                                   |
| `view_snapshots`     | Serie de vistas, likes, comentarios y shares. Fuente del cálculo y de la detección de vistas falsas.                                                               | Conteos ≥ 0.                                                                                                     |

El checklist guarda una **copia del texto** de cada regla (`{ rule_id, text }`), por si la regla se edita después.

### Dinero — `schema/ledger.ts`

Ledger de **doble entrada**: cada movimiento es una `ledger_transactions` con dos o más `ledger_entries` que **suman 0**. El saldo de una cuenta es la suma de sus entradas.

**Cuentas** (`ledger_accounts`):

| Dueño      | Cuentas                               | Qué representa                                                                         |
| ---------- | ------------------------------------- | -------------------------------------------------------------------------------------- |
| `user`     | `available`, `pending`                | «Tu dinero» y «en camino».                                                             |
| `campaign` | `campaign_budget`                     | Lo que le queda al trabajo para pagar.                                                 |
| `system`   | `payout_clearing`, `fees`, `external` | Retiros en curso, comisiones cobradas, y la contrapartida del dinero que entra y sale. |

**Movimientos** (`ledger_transactions.type`):

| Tipo                | Entradas                                         | Cuándo                                                                                                        |
| ------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `campaign_funding`  | `external −` · `campaign_budget +`               | La marca carga el presupuesto.                                                                                |
| `earning_accrual`   | `campaign_budget −` · `pending +`                | Cada captura de vistas mientras el video está en `counting`.                                                  |
| `earning_reversal`  | `pending −` · `campaign_budget +`                | Vistas sospechosas que no se pagan (§10.1).                                                                   |
| `earning_release`   | `pending −` · `available +`                      | Se cerró la ventana y se verificó.                                                                            |
| `payout`            | `available −` · `payout_clearing +`              | La persona pide el retiro.                                                                                    |
| `fee`               | `available −` · `fees +`                         | Comisión del método (Binance), al pedir el retiro. Se descuenta del monto (provisional, pregunta abierta #7). |
| `payout_settlement` | `payout_clearing −` · `external +`               | El proveedor confirmó el pago.                                                                                |
| `payout_reversal`   | `payout_clearing −` · (`fees −`) · `available +` | El retiro falló: vuelve **todo**, comisión incluida («No perdiste nada»).                                     |
| `adjustment`        | cualquiera                                       | Corrección manual desde el panel: exige quién (`created_by`) y motivo.                                        |

**Lo que hace cumplir la propia base** (además del servicio):

- Cada transacción tiene **al menos dos entradas y suman 0**. Se revisa al confirmar la transacción de Postgres (trigger diferido, migración `0001_ledger_guards`). Por eso el servicio tiene que crear la transacción y sus entradas **dentro de una misma transacción de base de datos**.
- Transacciones y entradas **no se editan ni se borran** (ni con `TRUNCATE`). Un error se corrige con otro movimiento.
- Ninguna entrada vale 0. Cada `idempotency_key` se registra una sola vez.
- El tipo de cuenta corresponde a su dueño (una persona no puede tener una cuenta `fees`).

**Saldos:** por ahora se calculan con `SUM(amount_cents)` sobre `ledger_entries` (índice por `account_id`). Si hace falta velocidad, se agrega una cache por cuenta actualizada en la misma transacción (§8).

### Retiros — `schema/payouts.ts`

| Tabla             | Para qué                                                    | Reglas en la base                                                                 |
| ----------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `payouts`         | El retiro, su estado y la referencia del proveedor.         | Monto > 0, comisión ≥ 0, `idempotency_key` única, referencia única por proveedor. |
| `provider_events` | Webhooks crudos (se guardan, se responde 200, se procesan). | `(provider, event_id)` único.                                                     |

### Comunicación — `schema/communication.ts`

| Tabla                | Para qué                                                                                                                                                                                                     | Reglas en la base                                     |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| `notifications`      | Bandeja de S8: categoría (interruptor de S6g), tipo, clave del texto, parámetros, enlace. La categoría `replies` (migración `0004`) es para las respuestas a lo que pidió la persona y no tiene interruptor. | —                                                     |
| `notification_prefs` | Interruptores de S6g. Por defecto, los del mapa: todo encendido menos «Novedades».                                                                                                                           | Una fila por persona.                                 |
| `conversations`      | «Escríbenos» (`support`, con tema) y chat con el admin (`campaign_admin`, con campaña).                                                                                                                      | Cada tipo con lo suyo. Un chat por persona y campaña. |
| `messages`           | Mensajes, con captura opcional.                                                                                                                                                                              | Texto no vacío o adjunto.                             |

### Sistema — `schema/system.ts`

| Tabla               | Para qué                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------ |
| `idempotency_keys`  | Header `Idempotency-Key`: respuesta guardada + hash del cuerpo. Única por persona, ruta y clave. |
| `outbox_events`     | Transactional outbox: eventos que el worker despacha.                                            |
| `audit_log`         | Cada acción del panel (quién, qué, antes y después). Sin datos personales en claro.              |
| `terms_versions`    | Versiones de términos (por país si hace falta).                                                  |
| `faq_items`         | Preguntas de Ayuda, con el recorrido que abren.                                                  |
| `fraud_rules`       | Señales de vistas falsas con puntos y parámetros (§10.1), editables.                             |
| `fraud_score_bands` | Desde qué puntaje se congela (40) y desde cuál no se pagan las vistas sospechosas (70).          |

## Seeds — `packages/db/seeds/`

- **Base** (`seedBase`, también en producción con `pnpm --filter @billete/db seed:base`):
  - los 8 países del mapa más EE. UU. (activos: VE y US);
  - PayPal y Binance con el mínimo de $10 y las comisiones de §17;
  - las 7 reglas de vistas falsas y sus umbrales;
  - las cuentas del sistema del ledger;
  - los Términos vigentes, `2026-12-v1` (provisional, para todos los países).

  Si una fila ya existe, **no la pisa** (respeta lo cambiado desde el panel).

- **Demo** (`seedDemo`, con `pnpm db:seed`; nunca con `NODE_ENV=production`): los 5 trabajos de S2, María con sus videos de S4, **$22.50** disponibles y **$10.20** en camino, 7 notificaciones (2 sin leer) hechas con los datos del propio seed, el chat de S4g con Carlos (el admin de Warzone), una conversación de «Escríbenos» ya respondida por «Equipo de Billete» (rol `support`, `soporte.demo@billete.app`), y María con nombre y apellido por separado. Todo eso lo crea `seedDemoCommunication`, al final de `seedDemo`. «[Marca de moda]» pide 1.000 seguidores (S2b) y tiene el código de invitación de ejemplo `MODA-DEMO` (`DEMO_INVITE_CODE`). Los trabajos se crean en orden inverso para que la lista (del más nuevo al más viejo) salga como S2. No trae retiros ni datos para cobrar porque necesitan cifrado (Fase 7).

## Tests — `packages/db`

Corren contra **PGlite** (Postgres en memoria), con todas las migraciones aplicadas: no hace falta Supabase ni Docker. `@billete/db/testing` exporta `createTestDb()` para que la API use lo mismo.

## Pendiente para fases siguientes

- **Fase 3:** relaciones de Drizzle (`relations`) para las consultas con `with`, a medida que la API las necesite.
- **Fase 6:**
  - cómo marcar «el último snapshot sano» para pagar solo vistas limpias (§10.1);
  - la UI de ganancias congeladas.
- **Fase 7:** rotación de la clave de cifrado (el prefijo `v1` de cada valor dice con qué clave se cifró; falta el job que recifra).
