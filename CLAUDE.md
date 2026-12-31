# CLAUDE.md — Billete (app de clipping)

> Este es el archivo de instrucciones del proyecto para Claude. **Léelo completo al empezar cada sesión.** Lo más importante está arriba.
> Las secciones marcadas con **`DECISIÓN PENDIENTE`** o **`TODO(negocio)`** todavía no están cerradas: **no inventes valores**; pregunta.

---

## 0. Reglas de oro (no negociables)

1. **Pregunta antes de suponer.** Si algo no está en este archivo, en `docs/` o en el diseño, pregunta. Nunca inventes datos de negocio: tarifas, mínimos, comisiones, plazos, países ni métodos de pago.
2. **El dinero es sagrado.**
   - Los montos son **enteros en centavos de USD** (`amount_cents: integer`). Nunca `float`.
   - El saldo **se calcula desde el ledger**, nunca se guarda «a mano».
   - Cada operación de dinero es **idempotente** y queda **auditada**.
3. **El servidor decide, la app muestra.** La app nunca calcula saldos, estados de videos ni estados de retiros: los pide a la API.
4. **Un solo origen de verdad para tipos y validación:** los esquemas Zod de `packages/shared`. La app, la API y el panel usan los mismos.
5. **Secretos fuera del código.**
   - Nunca leas, imprimas ni hagas commit de `.env*`.
   - La app móvil **no** tiene claves de Supabase ni de proveedores: solo habla con nuestra API.
6. **Datos sensibles** (documento de identidad, dirección, cuentas de cobro):
   - se guardan cifrados;
   - nunca van a logs, a PostHog ni a Sentry.
7. **Diseño = guía.** El mapa «Billete Simple» define el flujo y el estilo. Si falta un botón o una pantalla, **propón** la solución siguiendo el mismo estilo y avisa. No rediseñes lo que ya está aprobado.
8. **Accesible para cualquier edad.**
   - Áreas táctiles de 44 pt o más.
   - Sin alturas fijas en elementos con texto (usar `min-height`).
   - Respeta el tamaño de letra del sistema.
   - Una acción principal por pantalla.
9. **Cambios pequeños y verificables.** Antes de decir «listo», pasa `typecheck`, `lint` y `test` del paquete que tocaste. Si no puedes, dilo.
10. **Registra las decisiones** en `docs/decisiones.md` (fecha · decisión · motivo · alternativas).

---

## 1. Qué es Billete

- Es una app de **clipping**. Marcas, artistas, streamers y podcasts publican **trabajos** (campañas) con material: un stream, canciones, episodios.
- El **creador** elige un trabajo, hace un video corto **vertical** a partir del material, lo publica en **TikTok o Instagram** con el **hashtag propio de la campaña** (ej. `#WarzoneClips`) y la mención que pide el trabajo, y **pega el link** en Billete.
- **Una persona del equipo revisa** cada video. Si se acepta, contamos sus vistas durante una **ventana** (en el diseño son 7 días) y le pagamos una **tarifa por cada 1.000 vistas** o **por video**, según la campaña.
- El creador **retira** su dinero en **USD** por PayPal o Binance (más métodos por país, configurables).
- **Público:** LATAM (foco principal en **Venezuela**, lanzamiento internacional), de adolescentes a personas mayores, con poca experiencia en apps, teléfonos de gama media y conexión irregular.
- **Hay tres superficies:**
  1. **App móvil del creador:** Expo / React Native. Es lo que está diseñado en el mapa.
  2. **Panel de administración web:** Next.js. Lo usan el equipo y los admins de campaña.
  3. **API:** Hono, con jobs en segundo plano.

---

## 2. Stack (decidido)

| Capa | Tecnología | Notas |
|---|---|---|
| Monorepo | **pnpm workspaces + Turborepo** | Node LTS. La versión se fija en `.nvmrc` y en `packageManager`. |
| Lenguaje | **TypeScript `strict`** en todo | `noUncheckedIndexedAccess: true` |
| App móvil | **Expo** (SDK estable más reciente al crear el repo) + **Expo Router** | Builds con **EAS Build**, OTA con **EAS Update**. **iOS y Android** desde el lanzamiento. |
| Estilos móvil | **NativeWind** (Tailwind para RN) | Tokens en `packages/ui-tokens` |
| Estado servidor (app y panel) | **TanStack Query** | Caché persistida para el modo sin conexión |
| Estado local | **Zustand** (mínimo) | Solo UI: hojas abiertas, pasos de un formulario… |
| Formularios | **react-hook-form + Zod** | Esquemas de `packages/shared` |
| API | **Hono** (Node) | Validación con `@hono/zod-validator`; cliente tipado con `hono/client` |
| Base de datos | **Postgres en Supabase** + **Drizzle ORM** | Supabase se usa como Postgres y como Storage. **No** usamos Supabase Auth ni su API REST pública. |
| Archivos | **Supabase Storage** | Buckets privados, URLs firmadas que emite la API |
| Login | **Better Auth** (en nuestra API) | Teléfono + código por **WhatsApp o SMS** (el usuario elige), Apple y Google. Ver §7. |
| Envío de códigos | WhatsApp: ej. WhatsApp Cloud API (Meta) · SMS: ej. Twilio | **DECISIÓN PENDIENTE:** proveedor según precio en VE y EE. UU. Better Auth genera y valida el código; el proveedor solo lo entrega |
| Jobs / colas | **pg-boss** (cola sobre Postgres) en un proceso *worker* de Railway | Sin otro proveedor. Alternativa: Trigger.dev, si hace falta. |
| Hosting API + worker | **Railway** | Dos servicios: `api` y `worker` |
| Panel admin | **Next.js (App Router)** + Tailwind + componentes propios | Hosting: **Railway** (`admin.billete.app`) |
| Notificaciones push | **Expo Notifications** (Expo Push Service) | El token se guarda por dispositivo |
| i18n | **i18next + react-i18next + expo-localization** | Español primero |
| Teléfonos | **libphonenumber-js** | Detección de país y formato E.164 |
| Analítica | **PostHog** | Eventos sin datos personales sensibles |
| Errores | **Sentry** (app, panel y API) | Con limpieza de PII |
| Revisión de código | **CodeRabbit** en cada PR | |
| Tests | **Vitest** (packages, API) · **jest-expo + RN Testing Library** (app) · **Maestro** (E2E móvil) · **Playwright** (E2E panel) | |
| Lint / formato | **ESLint + Prettier** | Configuración compartida en `packages/config` |

---

## 3. Estructura del repositorio

```
billete/
├── CLAUDE.md                    ← este archivo
├── docs/
│   ├── decisiones.md            ← registro de decisiones (ADR corto)
│   ├── modelo-datos.md          ← diagrama y explicación de tablas
│   ├── estados.md               ← máquinas de estado (video, retiro, acceso)
│   ├── flujos.md                ← flujos del mapa en Mermaid
│   ├── glosario.md              ← vocabulario oficial de la UI
│   └── diseno/                  ← exportes del mapa «Billete Simple» y paletas
├── apps/
│   ├── mobile/                  ← Expo
│   ├── admin/                   ← Next.js
│   └── api/                     ← Hono (+ entrypoint del worker)
├── packages/
│   ├── shared/                  ← Zod, tipos, enums de estados, errores, constantes
│   ├── db/                      ← esquema Drizzle, migraciones, seeds
│   ├── auth/                    ← configuración de Better Auth compartida
│   ├── ui-tokens/               ← paleta claro/oscuro, tipografía, espaciados, radios
│   └── config/                  ← eslint, tsconfig y prettier base
├── .github/workflows/           ← CI
├── turbo.json
├── pnpm-workspace.yaml
└── .env.example                 ← lista de variables, SIN valores reales
```

### 3.1 `apps/mobile`

```
apps/mobile/
├── app/                         ← SOLO rutas (Expo Router). Sin lógica: importan de features/
│   ├── _layout.tsx              ← providers (Query, Auth, Theme, i18n, Sentry, PostHog)
│   ├── (onboarding)/            ← bienvenida, crear cuenta, entrar, recuperar, país, términos
│   ├── (guest)/                 ← «Solo mirar»: trabajos invitado, inicia sesión
│   ├── (tabs)/                  ← inicio · trabajos · mi-dinero · ayuda
│   ├── trabajo/[id]/            ← detalle, mi-trabajo, chat admin, video
│   ├── subir/                   ← hoja de subir video (modal)
│   ├── retirar/                 ← flujo de retiro (modales)
│   ├── perfil/                  ← mis datos, cómo cobro, mis redes, ajustes…
│   ├── notificaciones/          ← lista de notificaciones y ajustes
│   └── recorrido/[id].tsx       ← tutoriales guiados (coach marks)
├── src/
│   ├── features/                ← UNA carpeta por funcionalidad (ver abajo)
│   ├── ui/                      ← componentes base del design system
│   ├── lib/                     ← apiClient, queryClient, i18n, storage seguro, analytics
│   ├── hooks/                   ← hooks genéricos (useNetwork, useAppState…)
│   └── theme/                   ← provider de tema claro/oscuro, lectura de tokens
├── assets/
├── locales/es/*.json            ← textos (nunca strings sueltos en componentes)
├── app.config.ts
├── eas.json
└── tailwind.config.ts           ← importa tokens de @billete/ui-tokens
```

**Cada `features/<nombre>/` contiene:**

```
features/dinero/
├── api.ts          ← funciones que llaman a la API (usan apiClient)
├── queries.ts      ← hooks de TanStack Query (useBalance, useMovements…)
├── components/     ← componentes propios de la funcionalidad
├── screens/        ← pantallas completas (app/ solo las re-exporta)
└── index.ts        ← API pública de la funcionalidad
```

Funcionalidades: `auth`, `onboarding`, `trabajos`, `mi-trabajo`, `subir-video`, `dinero`, `retiros`, `notificaciones`, `perfil`, `ayuda`, `recorridos`, `chat`, `soporte`.

**Regla:** una funcionalidad no importa el interior de otra; solo su `index.ts`.

### 3.2 `apps/api`

```
apps/api/src/
├── index.ts                 ← arranque HTTP
├── worker.ts                ← arranque del worker (pg-boss)
├── app.ts                   ← Hono app, middlewares globales, montaje de módulos
├── middleware/              ← auth, rateLimit, idempotency, requestId, errorHandler, roles
├── modules/
│   ├── auth/                ← Better Auth (handler) + extensiones (recuperar cuenta)
│   ├── users/               ← perfil, país, preferencias, borrar cuenta
│   ├── kyc/                 ← datos para cobrar (cifrados)
│   ├── social/              ← cuentas TikTok/Instagram conectadas
│   ├── campaigns/           ← trabajos, reglas, pasos, acceso privado
│   ├── submissions/         ← videos enviados, revisión, apelaciones
│   ├── metrics/             ← vistas (snapshots), cálculo de ganancias
│   ├── ledger/              ← movimientos de dinero y saldos
│   ├── payouts/             ← retiros, métodos de cobro, proveedores, webhooks
│   ├── notifications/       ← push + bandeja de notificaciones + preferencias
│   ├── support/             ← «Escríbenos» y chat con el admin de la campaña
│   ├── countries/           ← países, prefijos y métodos disponibles
│   └── admin/               ← endpoints exclusivos del panel
├── jobs/                    ← definiciones de jobs (ver §10)
├── providers/               ← adaptadores: whatsapp-sms, paypal, binance, tiktok, instagram, storage, push
└── lib/                     ← logger, crypto, errors, pagination, money
```

**Cada módulo sigue capas:**

```
modules/payouts/
├── routes.ts        ← HTTP: valida (Zod), llama al servicio, responde. SIN lógica de negocio
├── service.ts       ← reglas de negocio (casos de uso)
├── repository.ts    ← acceso a datos (Drizzle). Único lugar con queries
├── state.ts         ← máquina de estados (transiciones permitidas)
├── events.ts        ← eventos de dominio que emite (para jobs y notificaciones)
└── *.test.ts
```

### 3.3 `apps/admin`

```
apps/admin/src/app/
├── (auth)/login
├── revision/            ← cola de videos «en revisión»
├── apelaciones/
├── campanas/            ← crear/editar, reglas, pasos, video, lugares, privada
├── accesos/             ← solicitudes a campañas privadas, códigos de invitación
├── chats/               ← conversaciones con creadores por campaña
├── soporte/             ← bandeja de «Escríbenos»
├── pagos/               ← retiros, fallos, reintentos, devoluciones
├── usuarios/            ← ficha, verificación, bloqueos
├── paises/              ← países y métodos de cobro activos
├── metricas/
└── auditoria/           ← registro de acciones del equipo
```

---

## 4. Patrones de diseño y convenciones de código

**Generales**
- **Nombres:** código en **inglés** (variables, tablas, rutas de la API). Textos de UI en **español** (archivos de `locales/`). Comentarios en español cuando ayuden.
- **Archivos:** `kebab-case.ts`. Componentes en `PascalCase.tsx`. Hooks: `useAlgo.ts`.
- **Errores tipados:** `AppError` con `code` (enum en `packages/shared/errors.ts`), `httpStatus` y `userMessageKey` (clave i18n).
  - La API responde siempre `{ error: { code, message } }`.
  - La app traduce `code` a un texto en español.
- **Fechas:** se guardan en **UTC** (`timestamptz`) y se muestran en la zona del usuario.
- **Dinero:** `amount_cents` entero + `currency` (`'USD'` por ahora). Se formatea con `Intl.NumberFormat` en un solo helper (`formatMoney`). **Nunca** sumes floats.
- **IDs:** UUID v7 (ordenables). Para referencias públicas cortas (ej. código de invitación) usa un campo aparte.
- **Paginación:** por cursor (`?cursor=&limit=`). Nunca `offset` en listas largas.
- **Sin `any`.** Si es inevitable, `unknown` + validación con Zod.

**App móvil**
- **Pantallas «tontas»:** reciben datos de hooks de `queries.ts` y renderizan. Nada de `fetch` dentro de componentes.
- **Claves de query** centralizadas por funcionalidad: `dineroKeys.balance()`, `dineroKeys.movements(cursor)`.
- **Mutaciones:** `useMutation` con `onSuccess` que invalida las queries afectadas. Las actualizaciones optimistas **solo** en cosas sin dinero (marcar aviso como leído, interruptores).
- **Estados obligatorios en cada pantalla** (los del diseño): cargando (skeleton), vacío, error con reintento, sin conexión (franja «Sin conexión · ves lo último que cargamos») y éxito.
- **Navegación:** las hojas (subir video, retirar, pedir acceso, cerrar sesión…) son **modales** de Expo Router (`presentation: 'formSheet'` o `'modal'`).
- **Token de sesión** en **expo-secure-store**. Nunca en AsyncStorage.

**API**
- **Patrón: rutas → servicio → repositorio.** Las transacciones de base de datos se abren en el **servicio**.
- **Máquinas de estado explícitas** (`state.ts`): un mapa `{ desde: [hacia…] }`. Cualquier transición no permitida lanza `INVALID_TRANSITION`. Ver `docs/estados.md`.
- **Idempotencia:** los endpoints que mueven dinero o crean cosas (retirar, enviar video, pedir acceso) exigen el header `Idempotency-Key`. Se guarda en la tabla `idempotency_keys` con la respuesta.
- **Eventos de dominio → jobs:** el servicio escribe una fila en `outbox_events` **dentro de la misma transacción**, y el worker la procesa (patrón *transactional outbox*). Así no se pierden notificaciones ni pagos.
- **Proveedores externos detrás de interfaces** (`providers/`), con una implementación real y una *fake* para tests y desarrollo.
- **Webhooks:**
  - se verifica la firma;
  - se guarda el evento crudo (`provider_events`);
  - se procesa en un job;
  - se responde 200 rápido.
- **Rate limit** por IP y por usuario (más estricto en el login y en pedir códigos).
- **Logs** estructurados (pino) con `requestId`. Nunca datos personales.

---

## 5. Diseño visual (de la app y el panel)

**Fuente de verdad visual:** el mapa «Billete Simple» (exportado en `docs/diseno/`). Úsalo para el flujo, los textos, la jerarquía y los estados.

**Estilo**
- iOS 26 / Liquid Glass.
- Tipografía del sistema (**SF Pro** en iOS).
- Fondo **sólido**; el gradiente de la Billetera va **solo dentro** de la tarjeta y de las burbujas.
- Iconos **SVG** (sin emojis).

**Colores con función fija** (no mezclar)
- **Verde = solo dinero** (montos, «+$», pagado).
- **Color de acción** = botones, enlaces, selección.
- **Ámbar** = «en camino» o lleno.
- **Rojo** = errores y acciones destructivas.

**Paleta: Luma, en claro y en oscuro (decidido).**
- La misma familia de color en los dos modos; solo cambia la luminosidad.
- **El diseño del mapa usa el azul anterior en el modo claro: al construir, reemplázalo por los tokens Luma.**
- Los valores viven en `packages/ui-tokens` como variables (`--color-bg`, `--color-surface`, `--color-action`, `--color-money`…) con versión `light` y `dark`. Ningún componente usa un hex directo.
- **En claro, cuatro colores están oscurecidos respecto del mapa** para llegar a contraste AA (decidido el 2026-12-07, ver `docs/decisiones.md`). Al construir, se usan los de esta tabla.

| Token | Claro (Luma) | Oscuro (Luma O2) |
|---|---|---|
| bg (sólido) | `#F4F3F8` | `#1A191E` |
| surface (burbuja) | `#FFFFFF` | `#242329` |
| card-base | `#F7F5FB` | `#2A2830` |
| text | `#1E1E1E` | `#F4F2F8` |
| text-2 | `rgba(30,30,30,.64)` (AA; el mapa usa `.56`) | `rgba(239,236,246,.6)` |
| separator | `rgba(30,30,30,.10)` | `rgba(255,255,255,.08)` |
| action / on-action | `#3E3A52` / `#FFFFFF` (hover `#4A4562`, presionado `#35314A`) | `#E2D4F7` / `#1E1E1E` (hover `#EADFFA`, presionado `#D6C5F0`) |
| link | `#6B5B95` | `#CDB8F0` |
| money (solo dinero) | `#326D4A` (AA también sobre su ficha; el mapa usa `#3F8A5E`; provisional) | `#A6DDB9` |
| pending (en camino) | texto `#876110` sobre `#F4E7BE` (AA; el mapa usa `#9A6F12`) | `#F4E7BE` |
| tab activa | lila `#E2D4F7` al 80 % | lila al 16 % |
| danger (texto, borde, botón) | `#AE413D` (5.8:1 sobre blanco · 5.3:1 sobre bg · 4.5:1 sobre danger-soft; el mapa usa `#B4433F`) · texto blanco encima | `#F2A7A0` (9.0:1 sobre bg) · texto `#1E1E1E` encima |
| danger-soft (fondo de aviso / botón suave) | `#F6DEDB` | `rgba(242,167,160,.14)` |
| gradiente tarjeta | lila `#DEC4F2`, azul `#C3D7F2`, durazno `#F3DDD1`, menta `#D0E2D6` (90–95 %) | los mismos al 22–38 % sobre `#2A2830` |

**Componentes base** (`apps/mobile/src/ui/`, con equivalente en el panel):
- `Screen`, `Header`, `TabBar`, `Bubble`, `WalletCard`, `Button` (primary/soft/danger/link), `Chip`, `StatusPill`.
- `MoneyText`, `ProgressBar`, `Sheet`, `Field`, `OtpInput`, `Checkbox`, `Switch`, `ListRow`, `EmptyState`, `Skeleton`, `OfflineBanner`, `CoachMark` (recorridos) y `Avatar`.

**Accesibilidad**
- `allowFontScaling` activo.
- Los textos usan tamaños de la escala de tokens.
- **Prohibido** `height` fijo en contenedores con texto: usar `minHeight` y `flexWrap`.
- Contraste AA. Nunca comunicar solo con color.
- Etiquetas `accessibilityLabel` en todo lo táctil.

**Copy**
- Español latino neutro, con **tuteo**.
- Se dice **«Notificaciones»** en toda la app: la campana, la pantalla S8, Perfil › Notificaciones y los ajustes. **«Avisos» del mapa se renombra** al construir.
- Ningún hashtag fijo de la marca: **cada campaña define su hashtag**.
- Los errores dicen qué pasó y qué hacer.
- Glosario oficial en `docs/glosario.md`.

---

## 6. Mapa de pantallas → rutas (app móvil)

Los códigos son los del mapa «Billete Simple».

| Código | Pantalla | Ruta |
|---|---|---|
| R1 | Bienvenida | `(onboarding)/index` |
| R2 | Crear cuenta (nombre, teléfono, **elegir WhatsApp o SMS**, confirmar país, 18+, términos) | `(onboarding)/crear-cuenta` |
| R2b | Entrar | `(onboarding)/entrar` |
| R2c | Términos y privacidad (lateral) | `(onboarding)/terminos` |
| R2d / R2e | ¿Cambiaste de número? / Confirma el número nuevo | `(onboarding)/recuperar` · `/recuperar/confirmar` |
| R2f | ¿En qué país vives? (solo si toca «No, cambiar») | `(onboarding)/pais` |
| R3 | Así funciona | `(onboarding)/asi-funciona` |
| S0a–S0d | Solo mirar · inicia sesión · crear/entrar que **vuelve al trabajo** | `(guest)/…` (con param `returnTo`) |
| S1 | Inicio (tarjeta, «Tu siguiente paso», tus trabajos, campana) | `(tabs)/inicio` |
| S2 | Trabajos (filtros, privadas con «Pedir acceso», lleno con «Ver detalles») | `(tabs)/trabajos` |
| S2b / S2c | Pedir acceso / Pedido enviado | `trabajo/[id]/pedir-acceso` |
| S3 | Detalle del trabajo (+ trabajo lleno) | `trabajo/[id]` |
| S4 | Mi trabajo (ganado, subir, **cómo hacer tu video: video + 4 pasos**, **chat con el admin**, tus videos) | `trabajo/[id]/mi-trabajo` |
| S4f / S4g | Video explicativo / Chat con el admin | `trabajo/[id]/video` · `trabajo/[id]/chat` |
| S4b / S4c | Conecta tus redes (primera vez) | `redes/conectar` (hoja; Mis redes S6c sigue en `perfil/redes`) |
| S4a | Subir mi video (link + **checklist que confirma la persona**) | `subir/[campaignId]` |
| S4d / S4e | ¿Activamos las notificaciones? (1.er video) / Video enviado | `subir/permiso-notificaciones` · `subir/enviado` |
| S4·✕ / ? / ✓ | Video no aceptado · Pedir otra revisión · Revisión pedida | `video/[id]` · `video/[id]/apelar` |
| S5 | Mi dinero (+ estados $0, menos de $5, retiro en camino, retiro fallido) | `(tabs)/mi-dinero` |
| S5a / S5a2 / S5b / S5c | Tus datos (1.ª vez) / Cuenta para cobrar / ¿Cuánto y a dónde? / ¡Listo! | `retirar/datos` · `retirar/cuenta` · `retirar/monto` · `retirar/listo` |
| S6, S6a–S6h | Perfil, Mis datos, Cómo cobro, Mis redes, Términos, Borrar cuenta, Cerrar sesión, Ajustes de notificaciones, Tamaño de letra | `perfil/…` |
| S7 / S7a / S7b | Ayuda (FAQ con recorridos + «Escríbenos») / Escríbenos / Enviado | `(tabs)/ayuda` · `ayuda/escribenos` |
| S8 | Notificaciones | `notificaciones/index` |
| X1–X3 | Sin conexión, Algo salió mal, franja sin conexión | componentes globales, no rutas |
| Recorridos | Así funciona, Copiar el link, Cuándo me pagan, Video no aceptado, Cómo se hace este trabajo | `recorrido/[id]` sobre pantallas reales (`CoachMark`) |

**Navegación sin cuenta:** cualquier acción que requiera sesión lleva a S0b con `returnTo`. Después de crear la cuenta o entrar, se vuelve **exactamente** a ese trabajo.

---

## 7. Autenticación (Better Auth, propia)

- **Dónde vive:** el handler de Better Auth se monta en la API (`/api/auth/*`), y las tablas de auth están en nuestra base de datos (Supabase).
- **Métodos:**
  1. **Teléfono + código de 6 dígitos.** El usuario **elige el canal** en la pantalla: **«Recibir código por WhatsApp»** o **«por SMS»**. Los dos se ven siempre; no son un plan B. El canal elegido viaja en la petición y el adaptador `providers/whatsapp-sms` envía por ese canal.
  2. **Apple** (obligatorio en iOS si hay login social) y **Google**.
- **Proveedor de envío: pendiente.** Se programa contra la interfaz `OtpSender { send(phone, code, channel: 'whatsapp' | 'sms') }`:
  - en desarrollo y tests se usa `ConsoleOtpSender`, que escribe el código en el log del servidor y acepta `000000` solo si `NODE_ENV !== 'production'`;
  - en producción, la app no arranca si `OTP_PROVIDER` no está configurado.
- **Reglas del código:**
  - caduca a los 5 min;
  - máx. 5 intentos;
  - reenviar después de 30 s;
  - límite de envíos por número y por IP (anti-abuso y anti-costos).
- **Sesión:** el token va en `expo-secure-store` y el cliente lo manda como `Authorization: Bearer`. Se renueva; cerrar sesión revoca en el servidor.
- **País:** se detecta con el número (`libphonenumber-js`) y con la IP (lado servidor), y la persona **confirma** (R2: «¿Vives en Venezuela? Sí, vivo aquí / No, cambiar»).
- **Recuperar por cambio de número** (R2d–R2e):
  - se verifica con la cuenta de TikTok conectada (OAuth) **o** con el documento + datos de un cobro previo;
  - el número viejo se desactiva;
  - si no tiene ninguno, crea un ticket de soporte.
- **Panel admin:** correo + contraseña + **2FA obligatoria** (plugin de Better Auth) y roles (§9).
- **Edad:** «Tengo 18 años o más» obligatorio. Se guarda la fecha de aceptación de términos y su versión.

---

## 8. Modelo de datos (resumen — detalle en `docs/modelo-datos.md`)

Esquema en `packages/db/schema/*.ts` (Drizzle). Todas las tablas llevan `id`, `created_at` y `updated_at`.

**Personas**
- `users`:
  - perfil: name, phone_e164 (único), country_code, locale;
  - aceptaciones: terms_version_accepted, terms_accepted_at, is_adult_confirmed;
  - status (`active|blocked|deleted`);
  - preferencias: font_scale_pref, theme_pref.
- Tablas de **Better Auth**: sesiones, cuentas OAuth, verificaciones.
- `user_kyc`: legal_name, document_type, document_number_**enc**, city, address_**enc**, country_code, verified_at.
- `payout_accounts`: user_id, method (`paypal|binance|…`), destination_**enc** (correo / Pay ID), is_primary, verified_at.
- `social_accounts`: user_id, platform (`tiktok|instagram`), handle, external_id, tokens_**enc**, connected_at, status.
- `devices`: user_id, expo_push_token, platform, last_seen_at.
- `staff_roles`: user_id, role (`superadmin|campaign_admin|reviewer|support`), campaign_id (nullable).

**Países**
- `countries`: code, name, dial_code, enabled, default_locale.
- `country_payout_methods`: country_code, method, enabled, fee_cents, min_payout_cents, eta_text_key. (Valores reales: `TODO(negocio)`.)

**Campañas**
- `campaigns`:
  - title, brand_name, category, image_url, description;
  - pago: pay_model (`per_1k_views|per_video`), rate_cents;
  - budget_cents, slots_total, slots_taken;
  - starts_at, ends_at, view_window_days (diseño: 7);
  - visibility (`public|private`), required_hashtag (ej. `#WarzoneClips`), required_mention;
  - min_followers, status (`draft|active|full|ended`).
- `campaign_rules`: campaign_id, text, kind (`do|dont`), order. **El checklist que la persona confirma** sale de aquí.
- `campaign_steps`: los 4 pasos de «Cómo hacer tu video».
- `campaign_assets`: videos explicativos y material.
- `campaign_members`: campaign_id, user_id, joined_at, status.
- `campaign_access_requests`: user_id, campaign_id, status (`pending|approved|rejected`), invite_code_used.
- `campaign_invite_codes`.

**Videos**
- `submissions`:
  - campaign_id, user_id, url, platform, external_video_id;
  - checklist_confirmed (jsonb con las reglas marcadas);
  - status (ver §9), rejection_reason_code, rejection_note;
  - risk_score, risk_signals (jsonb), earnings_frozen (bool) (ver §10.1);
  - reviewed_by, reviewed_at;
  - counting_started_at, counting_ends_at.
- `submission_appeals`: submission_id, reason, note, status, resolved_by.
- `view_snapshots`: submission_id, views, captured_at. Es la fuente del cálculo; se guarda en forma de serie.

**Dinero (ledger de doble entrada)**
- `ledger_accounts`: owner_type (`user|system`), owner_id, kind (`available|pending|campaign_budget|payout_clearing|fees`).
- `ledger_transactions`: type (`earning_accrual|earning_release|payout|payout_reversal|fee|adjustment`), reference_type/id, idempotency_key, created_by.
- `ledger_entries`: transaction_id, account_id, amount_cents (**+ / −**). **La suma de cada transacción debe ser 0** (check en el servicio y test).
- **Saldo** = suma de las entradas por cuenta. Se puede usar una vista materializada o una cache por cuenta, actualizada **en la misma transacción**.

**Retiros**
- `payouts`: user_id, payout_account_id, amount_cents, fee_cents, status (ver §9), provider, provider_ref, failure_code, idempotency_key.
- `provider_events`: webhooks crudos (provider, event_id único, payload, processed_at).

**Comunicación**
- `notifications`: user_id, type, title_key, body_params, deep_link, read_at.
- `notification_prefs`: user_id, money, videos, new_jobs, news.
- `conversations`: type (`campaign_admin|support`), campaign_id, user_id, topic, status.
- `messages`: conversation_id, sender_id, body, attachment_path.

**Sistema**
- `idempotency_keys`, `outbox_events`, `audit_log` (actor, acción, entidad, antes/después).
- `terms_versions`, `faq_items`.

**Supabase**
- **RLS activado en todas las tablas sin políticas para `anon` ni `authenticated`** (deny all). Solo accede la API con su conexión de servidor.
- La API REST pública de Supabase queda desactivada para nuestras tablas.
- Storage: buckets **privados** (`avatars`, `screenshots`, `kyc`, `chat`) y URLs firmadas de corta duración.

---

## 9. Máquinas de estado (detalle en `docs/estados.md`)

**Video (`submissions.status`)**

```
submitted ──review──▶ in_review ──accept──▶ counting ──window_closed──▶ payable ──released──▶ paid
                         │                                                   
                         └──reject──▶ rejected ──appeal──▶ appealed ──accept──▶ counting
                                                              └──reject──▶ rejected_final
```

**Textos de la UI por estado:**

| Estado | Texto |
|---|---|
| in_review | «En revisión · menos de 1 hora» |
| counting | «Contando vistas» |
| paid | «Te pagamos» |
| rejected | «No se aceptó» |

**Dinero de un video**
- Mientras está en `counting`, las ganancias se **acumulan** en la cuenta `pending` del usuario («en camino»).
- Al cerrar la ventana y verificar, pasan de `pending` a `available` (`earning_release`).

**Retiro (`payouts.status`)**

```
requested ──▶ processing ──provider_ok──▶ completed
                  └──provider_fail──▶ failed ──auto──▶ reversed (el dinero vuelve a available)
```

- `requested` mueve el dinero de `available` a `payout_clearing`.
- `reversed` lo devuelve. En la app: «Tu retiro no llegó · No perdiste nada».

**Acceso a campaña privada:** `pending → approved | rejected`. Con un código válido se aprueba al instante.

**Roles del panel**

| Rol | Qué puede hacer |
|---|---|
| `superadmin` | Todo |
| `campaign_admin` | Sus campañas: chat, accesos y métricas |
| `reviewer` | Revisión de videos y apelaciones |
| `support` | Bandeja «Escríbenos» y usuarios (solo lectura de KYC enmascarado) |

---

## 10. Jobs en segundo plano (pg-boss, en `apps/api/src/jobs`)

| Job | Cuándo | Qué hace |
|---|---|---|
| `outbox.dispatch` | continuo | procesa `outbox_events` → otros jobs |
| `notifications.send` | por evento | push (Expo) + fila en `notifications`, respetando las preferencias |
| `otp.send` | por petición | envía el código por el canal elegido; reintenta si el proveedor falla |
| `metrics.capture` | cada 6 h por video en `counting` (más seguido las primeras 48 h) | pide vistas a la **API oficial de TikTok** con el token del creador y guarda un `view_snapshot`. Ver §10.1 |
| `fraud.score` | después de cada captura | calcula el puntaje de riesgo del video (§10.1) y, si supera el umbral, lo pasa a revisión manual |
| `earnings.accrue` | después de cada captura | calcula lo ganado y crea `earning_accrual` |
| `submissions.close_window` | diario | cierra los videos al llegar a `counting_ends_at` → `payable` → `earning_release` |
| `payouts.process` | por retiro | llama a PayPal o Binance con idempotencia |
| `payouts.reconcile` | cada hora | consulta estados pendientes; maneja `failed → reversed` |
| `webhooks.process` | por webhook | procesa `provider_events` |
| `campaigns.update_status` | cada hora | `full` / `ended` según cupos y fechas; notifica «se abrieron lugares» |
| `accounts.delete` | por petición | borra o anonimiza los datos del usuario (respetando lo que exija la ley guardar) |

Todos los jobs son **idempotentes** y con reintentos con espera creciente.

### 10.1 Vistas y detección de vistas falsas

**Fuente de los datos:** la **API oficial de TikTok**, no el scraping del link (va contra los términos de TikTok y se rompe).
- El creador conecta su TikTok (Login Kit, OAuth) con los permisos `user.info.basic` + `video.list` (y `user.info.stats` para los seguidores).
- Con eso leemos sus videos y, de cada uno: `id`, `create_time`, `share_url`, `view_count`, `like_count`, `comment_count` y `share_count`.
- La API **no da** audiencia, espectadores únicos ni demografía. La detección se basa en **patrones**, no en usuarios.
- Instagram (más adelante): solo cuentas profesionales, con su API de insights.

**El link sirve para:**
1. **Encontrar el video:** se extrae el `id` del link y se cruza con la lista de videos de la cuenta conectada.
2. **Verificar que es suyo:** si el `id` no aparece en sus videos, se rechaza.
3. **Validar las reglas:** fecha de publicación posterior a la unión a la campaña, hashtag y mención en `video_description`.

**Señales de riesgo** (cada una suma puntos; el total se guarda en `submissions.risk_score` con el detalle en `risk_signals` jsonb):
- **Interacción anormal:**
  - muchas vistas con muy pocos likes, comentarios o shares, comparado con la mediana de la campaña y con el historial del propio creador;
  - un `share_count` o un `like_count` absurdos para las vistas.
- **Curva de crecimiento:**
  - saltos bruscos entre snapshots (ej. +50.000 en 1 h tras días planos);
  - crecimiento en escalones exactos o redondos;
  - vistas que suben después de que la campaña pagó.
- **Cuenta:**
  - cuenta nueva o con pocos seguidores y pocos videos que de repente tiene vistas virales;
  - una proporción vistas/seguidores fuera de rango.
- **Red:** varias cuentas del mismo dispositivo, IP o método de cobro.
- **Contenido:** el mismo video subido por varias cuentas (comparar duración, portada, descripción).

**Acciones según el puntaje:**

| Puntaje | Acción |
|---|---|
| bajo | se paga normal |
| medio | se **congelan las ganancias** de ese video en `pending` hasta la revisión manual en el panel (cola «Riesgo») |
| alto | no se pagan las vistas sospechosas |

- Se avisa con un texto claro y la persona puede apelar.
- **Solo se pagan las vistas «limpias»:** si hay un salto sospechoso, el panel puede pagar hasta el último snapshot sano.
**Valores iniciales** (viven en la tabla `fraud_rules`, editables desde el panel; se ajustan con datos reales):

| Señal | Regla inicial | Puntos |
|---|---|---|
| Interacción baja | (likes + comentarios + shares) / vistas < 25 % de la mediana de la campaña | +30 |
| Interacción absurda | likes / vistas > 40 % o shares / vistas > 15 % | +20 |
| Salto brusco | entre dos snapshots, crecimiento > 10× el promedio de los anteriores y > 20.000 vistas | +30 |
| Cuenta débil | < 30 días de antigüedad (vista por primera vez) o < 100 seguidores, con > 50.000 vistas | +20 |
| Fuera de su historial | vistas > 20× la mediana de sus últimos videos | +15 |
| Red compartida | mismo dispositivo, IP o cuenta de cobro que otro usuario con videos en la misma campaña | +40 |
| Video duplicado | misma duración ± 1 s y misma descripción que otro envío | +40 |

- **0–39:** se paga normal.
- **40–69:** ganancias congeladas + revisión manual.
- **70 o más:** no se pagan las vistas sospechosas (se paga hasta el último snapshot sano) + aviso con opción de apelar.
- Cada decisión manual queda en `audit_log` para afinar los pesos más adelante.

---

## 11. API: convenciones

- Base: `/v1`. Recursos en plural e inglés: `/v1/campaigns`, `/v1/submissions`, `/v1/me/balance`, `/v1/payouts`.
- **Endpoints `me/`** para todo lo del usuario actual (`/v1/me`, `/v1/me/kyc`, `/v1/me/payout-accounts`, `/v1/me/notifications`).
- El **panel** usa `/v1/admin/*`, protegido por rol.
- **Validación:** `zValidator('json', schema)` con el esquema de `packages/shared`.
- **Respuestas:** el objeto directo, o `{ items, nextCursor }` en listas. En errores: `{ error: { code, message } }`.
- **Saldo** (`GET /v1/me/balance`): devuelve `availableCents`, `pendingCents`, `thisWeekCents`, `minPayoutCents` y `canWithdraw` (el JSON de la API va en camelCase; las columnas de la base, en snake_case). **La app no calcula «te faltan $X»: lo devuelve la API.**
- **Cliente tipado:** `hono/client`, exportado por `apps/api` como tipo (`AppType`) e importado en `apps/mobile/src/lib/apiClient.ts`.

---

## 12. Internacional

- **i18n desde el día 1.** Ningún string de UI en el código: todo va en `locales/<idioma>/<funcionalidad>.json`.
- **Países de lanzamiento: Venezuela y Estados Unidos.** El resto se activa desde el panel.
- **Formatos** con `Intl` según el `locale` del usuario.
- **Todo en USD.** La conversión a moneda local queda para una fase 2: solo como **referencia** («≈ Bs. X · tasa BCV de hoy»), con su fuente y fecha, desactivable, y **nunca** se usa para cálculos ni pagos.
- **Países y métodos de cobro** se activan desde el panel (tabla `countries` / `country_payout_methods`), sin publicar una nueva versión.
- **Documento de identidad** por país (cédula, DNI, CURP…): el formulario de «Tus datos» se arma según `country_code`.
- **Legal:** versiones de términos por país si hace falta (`terms_versions.country_code`).

---

## 13. Seguridad y privacidad

- **Cifrado a nivel de aplicación** (AES-256-GCM, clave en `ENCRYPTION_KEY`) para:
  - el número de documento;
  - la dirección;
  - los destinos de cobro;
  - los tokens OAuth.
- En el panel, el KYC se muestra **enmascarado** salvo para superadmin.
- **Auditoría** de toda acción del panel (aceptar o rechazar un video, aprobar un acceso, reintentar un pago, editar una campaña).
- **Cambiar la cuenta de cobro** exige un código por el canal del usuario (en el diseño: «te mandamos un código para confirmar que eres tú»).
- **Webhooks** con firma verificada y `event_id` único.
- **Datos personales:** sin PII en logs, Sentry ni PostHog. En PostHog se identifica por `user_id`, nunca por teléfono.
- **Borrar cuenta:** primero avisa si hay saldo («Primero retirar mi dinero»). Después anonimiza.

---

## 14. Variables de entorno (`.env.example`, sin valores)

```
# API
DATABASE_URL=                 # Supabase (pooler) para la app
DIRECT_DATABASE_URL=          # Supabase (directo) para migraciones
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=    # SOLO servidor (storage)
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=
APPLE_CLIENT_ID= / APPLE_*    GOOGLE_CLIENT_ID= / GOOGLE_CLIENT_SECRET=
OTP_PROVIDER=                 # ej. twilio
OTP_*                         # credenciales del proveedor WhatsApp/SMS
ENCRYPTION_KEY=
PAYPAL_* / BINANCE_*
TIKTOK_* / INSTAGRAM_*
EXPO_ACCESS_TOKEN=            # push
SENTRY_DSN=
POSTHOG_KEY=
# Mobile (EXPO_PUBLIC_* son PÚBLICAS: nada secreto aquí)
EXPO_PUBLIC_API_URL=
EXPO_PUBLIC_POSTHOG_KEY=
EXPO_PUBLIC_SENTRY_DSN=
```

---

## 15. Comandos

```
pnpm i                         # instalar
pnpm dev                       # api + worker + admin + mobile (turbo)
pnpm --filter mobile dev       # Expo (dev client)
pnpm --filter api dev
pnpm --filter admin dev
pnpm db:generate               # drizzle-kit generate (nueva migración)
pnpm db:migrate                # aplicar migraciones
pnpm db:seed                   # datos de ejemplo (campañas Warzone, Podcast…)
pnpm typecheck && pnpm lint && pnpm test
eas build --profile preview    # build interno
eas update --branch preview    # OTA
```

---

## 16. Cómo trabajar (para Claude)

1. **Antes de escribir código:** di qué vas a cambiar, en qué archivos y por qué (un plan corto). En cambios grandes, espera el OK.
2. **Una tarea = un PR pequeño**, con *conventional commits* (`feat(payouts): …`, `fix(mobile): …`).
3. **Migraciones:**
   - se generan con `drizzle-kit generate`;
   - **nunca** se edita una migración ya aplicada;
   - nada destructivo sin aviso.
4. **Tests obligatorios** en:
   - ledger (la suma da 0, saldos);
   - máquinas de estado (transiciones válidas e inválidas);
   - idempotencia;
   - cálculo de ganancias;
   - webhooks.
5. **Al terminar:** typecheck, lint y tests. Resume qué cambió y qué quedó pendiente.
6. **Si el diseño no cubre un caso:** propón la pantalla o el estado con los mismos componentes y textos del glosario. Anótalo en `docs/decisiones.md`.
7. **Nunca:**
   - inventes valores de negocio;
   - hagas commit de secretos;
   - desactives RLS;
   - pongas lógica de dinero en el cliente;
   - uses `float` para dinero;
   - borres datos de usuarios fuera del job de borrado.

---

## 17. Decisiones

**Tomadas**
- **Paleta:** Luma en claro y en oscuro.
- **Lanzamiento:** **iOS y Android** a la vez.
- **Países:** **Venezuela y Estados Unidos** como principales.
- **Valores iniciales** (pueden cambiar; se guardan en la base de datos, no en el código):
  - **mínimo de retiro $10** (`min_payout_cents = 1000`);
  - comisiones del diseño (Binance $0.50, PayPal sin costo);
  - **ventana de conteo de 7 días**.
- **Vistas:** API oficial de TikTok con el creador conectado; el link se cruza con su lista de videos (§10.1).
- **Moneda:** todo en USD; la referencia en moneda local, en una fase 2.
- **Hosting:** todo en **Railway** (api, worker y admin). Las apps móviles se publican en App Store y Google Play.
- **Dominios:**
  - `billete.app` → web de publicidad;
  - `api.billete.app` → API;
  - `admin.billete.app` → panel.
  - El dominio también se usa para los **universal links / app links** (abrir la app desde un enlace) y para los correos.

**Pendientes**
- [ ] **Proveedor de envío de códigos** (se construye ya la interfaz con un proveedor *fake*; ver §7): WhatsApp (ej. WhatsApp Cloud API de Meta) y SMS (ej. Twilio). Better Auth gestiona el código, pero **el envío lo hace un proveedor que cobra por mensaje**. Comparar precios para VE y EE. UU.
- [ ] **Ajustar los umbrales** de la detección de vistas falsas con datos reales (los valores iniciales están en §10.1).
- [ ] **Entidad legal y jurisdicción** de los términos. Al pagar a personas en EE. UU. hay obligaciones fiscales y de identificación: consultar con un abogado o contador antes del lanzamiento.

---

## 18. Arranque: orden de trabajo

**Cuentas que debe crear el equipo** (Claude no las crea; pide las credenciales cuando haga falta):
- Supabase (proyecto + conexión a Postgres) · Railway (servicios `api`, `worker`, `admin`) · DNS de `billete.app`.
- Expo / EAS · Apple Developer · Google Play Console.
- **TikTok for Developers:** app con Login Kit y los permisos `user.info.basic`, `user.info.stats` y `video.list`. **La aprobación de TikTok tarda: pedirla al inicio.**
- PayPal (Payouts, cuenta empresa) y Binance Pay (comercio): también requieren aprobación.
- Sentry · PostHog · GitHub (con CodeRabbit).

**Fases**
1. **Base:**
   - monorepo, configuraciones, CI;
   - `ui-tokens` (Luma claro/oscuro) y componentes base con una pantalla de catálogo;
   - esquema inicial de la base de datos y seeds.
2. **Entrada:**
   - Better Auth (teléfono con `ConsoleOtpSender`, Apple, Google);
   - R1–R3, país, términos;
   - «Solo mirar» con `returnTo`.
3. **Trabajos:** S1, S2, S3 (con datos de seed), acceso a privadas.
4. **Publicar:**
   - conectar TikTok;
   - S4 Mi trabajo (pasos, video, chat);
   - S4a con checklist, envío y estados.
5. **Panel (primera versión):** login con 2FA, cola de revisión, campañas, accesos. Sin esto no se puede probar el flujo completo.
6. **Vistas y dinero:**
   - `metrics.capture`, `fraud.score`, ledger, ventana de conteo;
   - S5 Mi dinero y sus estados.
7. **Retiros:** KYC, cuentas de cobro, PayPal/Binance, webhooks, reconciliación, retiro fallido.
8. **Comunicación:** notificaciones (push + lista + ajustes), Escríbenos, chat admin, apelaciones.
9. **Pulido:**
   - recorridos (coach marks), sin conexión, tamaño de letra, borrar cuenta;
   - pruebas E2E y publicación en las tiendas.

Al cerrar cada fase: demo, tests en verde y `docs/decisiones.md` actualizado.
