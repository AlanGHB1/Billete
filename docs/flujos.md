# Flujos de la app móvil

Sacados de las flechas y notas del mapa «Billete Simple · Mapa» (ver `docs/diseno/indice.md`).
Los códigos son los del mapa; las rutas de Expo Router están en el CLAUDE.md §6.
Las líneas punteadas son casos de error o caminos que el mapa describe en las notas, sin flecha.

## 1. Entrada (primera vez)

```mermaid
flowchart LR
  R1["R1 · Bienvenida"] -->|"Crear cuenta"| R2["R2 · Crear cuenta"]
  R1 -->|"Ya tengo cuenta"| R2b["R2b · Entrar"]
  R1 -->|"Mirar sin cuenta"| S0a["S0a · Trabajos · solo mirar"]
  R2 -.->|"No, cambiar"| R2f["R2f · ¿En qué país vives?"]
  R2f -.->|"Listo"| R2
  R2 -.->|"Términos / Privacidad"| R2c["R2c · Términos y privacidad"]
  R2c -.->|"Entendido"| R2
  R2 -->|"Continuar"| R3["R3 · Así funciona"]
  R3 -->|"Empezar"| S1["S1 · Inicio"]
  R3 -->|"Haz el recorrido"| TA["Recorrido · Así funciona"]
  R2b -->|"Entrar"| S1
  R2b -->|"¿Cambiaste de número?"| R2d["R2d · ¿Cambiaste de número?"]
  R2d -->|"Continuar"| R2e["R2e · Confirma tu número nuevo"]
  R2e --> S1
  R2d -.->|"No tengo ninguno de los dos"| S7a["S7a · Escríbenos"]
```

- En R2, **Continuar, Apple y Google quedan apagados** hasta marcar «Tengo 18 años o más» y «Acepto los Términos…».
- El país se detecta por el número (y la IP) y la persona **solo lo confirma**: «¿Vives en Venezuela? Sí, vivo aquí / No, cambiar».
- **Se agrega al mapa:** la persona **elige WhatsApp o SMS** para recibir el código. Son dos botones iguales y ninguno es plan B; el código tiene **6 dígitos**. Ver `docs/decisiones.md`.

## 2. Solo mirar (sin cuenta) · vuelve al trabajo

```mermaid
flowchart LR
  S0a["S0a · Trabajos · solo mirar"] -->|"Tocar un trabajo"| S0b["S0b · Inicia sesión"]
  S0b -->|"Crear mi cuenta"| S0c["S0c · Crear cuenta · vuelve al trabajo"]
  S0b -->|"Ya tengo cuenta"| S0d["S0d · Entrar · vuelve al trabajo"]
  S0c -->|"returnTo"| S3["S3 · Detalle del trabajo"]
  S0d -->|"returnTo"| S3
```

- En S0a, las campañas privadas se ven con la foto borrosa, un candado y «Privada»: **sin marca y sin cuánto paga**.
- S0c dice arriba «Después te llevamos a: <trabajo>».

## 3. Elige y publica

```mermaid
flowchart LR
  S2["S2 · Trabajos"] -->|"Quiero este"| S3["S3 · Detalle"]
  S2 -->|"Ver detalles (lleno)"| S3L["S3·lleno · Trabajo lleno"]
  S2 -->|"Pedir acceso (privada)"| S2b["S2b · Pedir acceso"]
  S2b -->|"Pedir acceso"| S2c["S2c · ¡Pedido enviado!"]
  S3 -->|"Quiero este trabajo"| S4["S4 · Mi trabajo"]
  S3 -->|"Haz el recorrido de este trabajo"| TT["Recorrido · Cómo se hace"]
  S4 -->|"Subir mi video (1.ª vez)"| S4b["S4b · Conecta tus redes"]
  S4b -->|"Conectar"| S4c["S4c · Redes conectadas"]
  S4c -->|"Subir mi video"| S4a["S4a · Subir mi video"]
  S4 -->|"Subir mi video"| S4a
  S4a -.->|"link no válido"| E1["S4a·! · Link no válido"]
  S4a -.->|"faltan reglas"| E2["S4a·!! · Faltan reglas"]
  S4a -->|"Enviar (1.er video)"| S4d["S4d · ¿Activamos las notificaciones?"]
  S4a -->|"Enviar (desde el 2.º)"| S4e["S4e · ¡Video enviado!"]
  S4e -->|"Listo"| S4
  S4e -->|"Subir otro video"| S4a
  S4 -->|"Mira cómo se hace"| S4f["S4f · Video explicativo"]
  S4 -->|"¿Dudas? Escríbele al admin"| S4g["S4g · Chat con el admin"]
  S4 -->|"video «No se aceptó»"| RX["S4·✕ · Video no aceptado"]
  RX -->|"Subir otro video"| S4a
  RX -->|"No estoy de acuerdo"| AP["S4·? · Pide otra revisión"]
  AP -->|"Pedir otra revisión"| APok["S4·✓ · Lo revisamos otra vez"]
```

- **S4a no hace una revisión automática:** la persona marca cada regla. Las que faltan salen en rojo con cómo arreglarlas, y «Enviar» queda apagado hasta marcarlas todas.
- **Las reglas salen de la campaña** (`campaign_rules`): en el ejemplo, vertical, `#WarzoneClips` y mención.
- **El mapa no dice a dónde lleva S4d** después de «Sí, avísame» o «Ahora no». Propuesta: a S4e.

### Qué pide cada pantalla a la API (Fase 3)

Formas de respuesta en `packages/shared/src/jobs.ts`. Dinero en centavos, calculado por la API.

| Pantalla                           | Petición                                                   | Sesión                 |
| ---------------------------------- | ---------------------------------------------------------- | ---------------------- |
| S0a Solo mirar / S2 Trabajos       | `GET /v1/campaigns?category=&cursor=&limit=`               | opcional               |
| S3 Detalle, S3·lleno, cabecera S2b | `GET /v1/campaigns/:id`                                    | opcional               |
| S3 «Quiero este trabajo»           | `POST /v1/campaigns/:id/join`                              | sí + `Idempotency-Key` |
| S2b «Pedir acceso» → S2c           | `POST /v1/campaigns/:id/access-requests` `{ inviteCode? }` | sí + `Idempotency-Key` |
| S3·lleno «Avísame si se abren…»    | `PUT` / `DELETE /v1/campaigns/:id/slot-alert`              | sí                     |
| S1 «Tus trabajos»                  | `GET /v1/me/campaigns?cursor=&limit=`                      | sí                     |
| S1 «Tu siguiente paso»             | `GET /v1/me/next-step`                                     | sí                     |

- **Sin sesión**, las privadas llegan como `{ locked: true, id, visibility: 'private' }`: ni marca ni pago (S0a). Tocarla lleva a S0b con `returnTo`.
- **Con sesión**, cada trabajo trae `viewer` (`joined`, `access`, `slotAlert`). Una privada sin acceso muestra tarjeta, pago y requisitos, pero `content` (descripción, hashtag, reglas) llega `null`.
- **El botón de S2/S3 sale de los datos:** `status: 'full'` → «Ver detalles» / «Avísame»; `access: 'none' | 'rejected'` → «Pedir acceso»; `access: 'pending'` → pedido enviado; `joined` → ir a Mi trabajo.

### Qué pide cada pantalla a la API (Fase 4 · Publicar)

Formas en `packages/shared/src/submissions.ts`, `social.ts` y `myWorkSchema` (`jobs.ts`). Todo con sesión.

| Pantalla                          | Petición                                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------ |
| S4 Mi trabajo / S4·fin            | `GET /v1/me/campaigns/:id`                                                           |
| S4 «Tus videos»                   | `GET /v1/me/submissions?campaignId=&cursor=&limit=`                                  |
| S4b / S4c / S6c Mis redes         | `GET /v1/me/social-accounts`                                                         |
| S4b «Conectar»                    | `POST /v1/me/social-accounts` `{ platform, code, redirectUri? }` + `Idempotency-Key` |
| S6c «Desconectar TikTok»          | `DELETE /v1/me/social-accounts/:platform`                                            |
| S4a «Enviar mi video» → S4d o S4e | `POST /v1/submissions` `{ campaignId, url, confirmedRuleIds }` + `Idempotency-Key`   |
| S4·✕ Video no aceptado            | `GET /v1/submissions/:id`                                                            |
| S4·? «Pedir otra revisión» → S4·✓ | `POST /v1/submissions/:id/appeal` `{ reason, note? }` + `Idempotency-Key`            |

- **«Subir mi video»:** si `socialConnected` es `false`, abre antes S4b. Si `canSubmit` es `false` (trabajo terminado), el botón sale apagado con «Ya no se pueden subir videos» y `countingUntil`.
- **Errores de S4a:** `SUBMISSION_LINK_INVALID` → S4a·!; `SUBMISSION_RULES_NOT_CONFIRMED` → S4a·!!; `SOCIAL_ACCOUNT_REQUIRED` → S4b. La app puede revisar el link antes con `parseVideoLink` de `@billete/shared`.
- **Después de enviar:** `isFirstSubmission: true` → S4d «¿Activamos las notificaciones?»; si no, S4e. El video queda `in_review` («En revisión · menos de 1 hora»).
- **«No estoy de acuerdo»** solo si `canAppeal`. La revisión del equipo no tiene ruta todavía (panel, fase 5).

## 4. Cobra

```mermaid
flowchart LR
  S5["S5 · Mi dinero"] -->|"Retirar (1.ª vez)"| S5a["S5a · Tus datos"]
  S5a --> S5a2["S5a2 · Cuenta para cobrar"]
  S5a2 --> S5b["S5b · ¿Cuánto y a dónde?"]
  S5 -->|"Retirar (desde la 2.ª)"| S5b
  S5b -->|"Retirar"| S5c["S5c · ¡Listo!"]
  S5c -->|"Volver a Inicio"| S1["S1 · Inicio"]
  S5c -->|"Ver cómo va mi retiro"| S5t["S5·→ · Retiro en camino"]
  S5t -.->|"pasan más de 2 días"| S7a["S7a · Escríbenos"]
  S5f["S5·! · Retiro que falló"] -->|"Corregir mi correo"| S5a2
```

- **Estados de Mi dinero:** S5·0 en $0 («Retirar» apagado, «Así llega tu dinero»); S5·<5 por debajo del mínimo (barra de progreso, «Te faltan $X»); S5·→ en camino; S5·! retiro fallido.
- El mínimo ($10, guardado en la base) y el «te faltan» **los devuelve la API** (CLAUDE.md §11); ningún texto lleva el monto escrito. Los botones rápidos de S5b son la pregunta abierta #1.

### Qué pide cada pantalla a la API (Mi dinero y retiros)

Formas en `packages/shared/src/wallet.ts` y `payouts.ts`, en camelCase. Todo con sesión.

| Pantalla                            | Petición                                                                            |
| ----------------------------------- | ----------------------------------------------------------------------------------- |
| S1 tarjeta Billetera / S5 Mi dinero | `GET /v1/me/balance` (`availableCents`, `pendingCents`, `missingCents`, `notice`…)  |
| S5 «Movimientos»                    | `GET /v1/me/movements?cursor=&limit=`                                               |
| S5 «en camino»                      | `GET /v1/me/pending-earnings`                                                       |
| S5a / S6a Tus datos                 | `GET` / `PUT /v1/me/kyc` `{ legalName, documentNumber, city, address }`             |
| S5a2 / S5b métodos del país         | `GET /v1/me/payout-methods`                                                         |
| S5a2 / S6b cuentas para cobrar      | `GET /v1/me/payout-accounts` · `POST` `{ method, destination }` + `Idempotency-Key` |
| S5b «Retirar» → S5c                 | `POST /v1/payouts` `{ payoutAccountId, amountCents }` + `Idempotency-Key`           |
| S5·→ / S5·! / S6b «Tus retiros»     | `GET /v1/payouts/:id` · `GET /v1/payouts?cursor=&limit=`                            |

## 5. Perfil, ayuda y notificaciones

```mermaid
flowchart LR
  S1["S1 · Inicio"] -->|"avatar"| S6["S6 · Perfil"]
  S1 -->|"campana"| S8["S8 · Notificaciones"]
  S6 --> S6a["S6a · Mis datos"]
  S6a --> S6e["S6e · Borrar mi cuenta"]
  S6 --> S6b["S6b · Cómo cobro"]
  S6 --> S6c["S6c · Mis redes"]
  S6 --> S6d["S6d · Términos y privacidad"]
  S6 --> S6g["S6g · Ajustes de notificaciones"]
  S6 --> S6h["S6h · Tamaño de letra"]
  S6 --> S6f["S6f · ¿Cerrar sesión?"]
  S6 --> S7["S7 · Ayuda"]
  S8 -->|"Ajustes"| S6g
  S7 -->|"una pregunta"| REC["Recorridos"]
  S7 -->|"¿No encuentras tu respuesta?"| S7a["S7a · Escríbenos"]
  S7a -->|"Enviar"| S7b["S7b · ¡Mensaje enviado!"]
```

- Cada notificación de S8 abre su pantalla (deep link).
- **S6b · Cambiar la cuenta de cobro** pide un código por mensaje (CLAUDE.md §13).

### Qué pide cada pantalla a la API (fases 8 y 9)

Formas en `packages/shared/src/notifications.ts`, `conversations.ts` y `profile.ts`. Todo con sesión.

| Pantalla                                | Petición                                                                                           | Extra                                 |
| --------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------- |
| S8 Notificaciones                       | `GET /v1/me/notifications?cursor=&limit=`                                                          | `isNew` = «Nuevos»; el resto, «Antes» |
| S1 punto rojo de la campana             | `GET /v1/me/notifications/unread-count`                                                            |                                       |
| S8 tocar una / salir                    | `POST /v1/me/notifications/read` `{ ids }` o `{ all: true }`                                       | devuelve `{ unreadCount }`            |
| S6g Ajustes de notificaciones           | `GET` / `PUT /v1/me/notification-settings` `{ money, videos, newJobs, news }`                      | solo deciden el push                  |
| S4d «Sí, activar» / S6f cerrar sesión   | `PUT` / `DELETE /v1/me/devices` `{ expoPushToken, platform }`                                      |                                       |
| S7a «Enviar» → S7b                      | `POST /v1/me/conversations` `{ topic, body, attachmentPath? }`                                     | `Idempotency-Key`                     |
| Mis conversaciones (propuesta)          | `GET /v1/me/conversations?type=&cursor=&limit=`                                                    |                                       |
| Leer una conversación (propuesta) / S4g | `GET /v1/me/conversations/:id/messages?cursor=&limit=`                                             | del más nuevo al más viejo            |
| Seguir una conversación                 | `POST /v1/me/conversations/:id/messages` `{ body, attachmentPath? }`                               | `Idempotency-Key`                     |
| S4g cabecera del chat                   | `GET /v1/campaigns/:id/chat` → `{ campaign, admin, conversationId }`                               | solo si tomó el trabajo               |
| S4g «Escribe tu pregunta…»              | `POST /v1/campaigns/:id/chat/messages` `{ body }`                                                  | `Idempotency-Key`                     |
| S6, S6a, S6h, tema                      | `GET /v1/me` · `PATCH /v1/me` `{ firstName?, lastName?, themePref?, fontScalePref? }`              |                                       |
| S6d Términos y privacidad               | `GET /v1/me/terms`                                                                                 |                                       |
| S6e Borrar mi cuenta                    | `GET /v1/me/deletion` · `DELETE /v1/me` `{ acknowledgedAvailableCents, acknowledgedPendingCents }` | repite el dinero que vio              |

- **Las respuestas del equipo no tienen ruta pública:** el panel (fase 5) usará `replyAsStaff` de `modules/support`, que comprueba el rol y crea la notificación (`support_reply` o `chat_reply`).
- **Ayuda (S7):** las 4 preguntas frecuentes son recorridos sobre la app y van en la app (`locales`), sin endpoint.
- **La respuesta de «Escríbenos»** se abre desde su notificación o desde Ayuda › «Tus mensajes» en `/ayuda/mensajes/:id` (el mapa no la tiene; decidida el 2026-12-28, pregunta #29). Ahí se contesta en la misma conversación; si está cerrada, «Escribir otra vez» abre S7a.

## 6. Recorridos guiados (`recorrido/[id]`, con `CoachMark` sobre pantallas reales)

| Recorrido                  | Pasos                                                                                      | Se abre desde                                               |
| -------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| Así funciona               | Elige un trabajo → Mira cuánto ganarías → Sube tu video → Cobra tu dinero                  | R3 «Haz el recorrido» · Ayuda «¿Cómo hago mi primer video?» |
| Copiar el link             | Copia el link en TikTok → Toca «Pegar» → Envíalo                                           | Ayuda «¿Cómo copio el link de TikTok?» · S4a·! (pendiente)  |
| Cuándo me pagan            | Contamos tus vistas 7 días → Luego te pagamos → Dinero en camino → Retíralo cuando quieras | Ayuda «¿Cuándo me pagan?»                                   |
| Video no aceptado          | Aquí ves si no se aceptó → Y aquí, el motivo → Sube otro video                             | Ayuda «¿Por qué no se aceptó mi video?»                     |
| Cómo se hace (por trabajo) | Qué tienes que hacer → Cuánto ganas → Cumple las reglas → Empieza                          | S3 «Haz el recorrido de este trabajo» · S4 «¿Cómo se hace?» |

Los pasos de los recorridos usan códigos del mapa que chocan con los de las pantallas (R1–R3 y P1–P4). En el código se nombran por recorrido y paso (`lib/tours.ts`: `video-no-aceptado` › `where`), nunca con el código del mapa; en la flecha de desarrollador, «Video no aceptado» va como NA1–NA3.

Al terminar o saltar: «Así funciona» lleva a Inicio, los de Ayuda vuelven a Ayuda y «Cómo se hace» se queda en el detalle del trabajo.

## Componentes globales (no son rutas)

- **X1 · No hay conexión:** pantalla completa cuando no carga nada. «Tu dinero y tus videos están a salvo» + «Reintentar».
- **X2 · Algo salió mal:** «No es tu culpa» + «Reintentar» + «Si sigue pasando, escríbenos».
- **X3 · Franja sin conexión:** franja oscura arriba («Sin conexión · ves lo último que cargamos» + «Reintentar»). La pantalla sigue visible con los datos en caché.
