# Registro de decisiones

Formato: **fecha · decisión · motivo · alternativas**. Lo más nuevo, arriba.
Las decisiones de arranque (paleta, países, hosting, valores iniciales…) están en el CLAUDE.md §17.

---

## Preguntas abiertas

Diferencias entre el mapa «Billete Simple · Mapa» y el CLAUDE.md, o cosas que ninguno de los dos define. Mientras no se respondan, **no se construye esa parte**.

| #   | Tema                                   | Qué dice el mapa                                                                                          | Qué dice el CLAUDE.md                                                   | Afecta                                                                                                                                                    |
| --- | -------------------------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Botones rápidos del retiro**         | S5b: $5 / $10 / Todo                                                                                      | Mínimo de $10 (ya decidido, ver abajo): el botón de $5 no puede existir | Fase 7. ¿Qué montos rápidos se muestran? Propuesta: los devuelve la API según el mínimo y el saldo.                                                       |
| 5   | **Respuestas «por mensaje»**           | S7a: «Te respondemos por mensaje al +58…»; S2c: «Te avisamos con un mensaje»                              | Soporte y avisos dentro de la app (`conversations`, `notifications`)    | Fase 8: ¿WhatsApp/SMS (cuesta por mensaje y depende del proveedor pendiente) o notificación?                                                              |
| 6   | **Borrar la cuenta con saldo**         | S6e: «Si borras la cuenta, ese dinero se pierde»                                                          | Solo «avisa si hay saldo» (§13)                                         | Fase 9. Es una regla legal y de negocio: consultar con abogado o contador.                                                                                |
| 7   | **Comisión de Binance ($0.50)**        | «Retirar $22.50» con «$0.50» en Binance                                                                   | Valor tomado del diseño (§17), pero no dice si se descuenta o se suma   | Fase 7 · `TODO(negocio)`. La API la **descuenta** del monto (provisional, 2026-12-12): con «Todo» se puede retirar todo el saldo.                         |
| 8   | **Textos de estados que faltan**       | «En revisión · menos de 1 hora», «Contando vistas», «Te pagamos», «No se aceptó», «Lo revisamos otra vez» | Solo 4 textos (§9)                                                      | Fase 4. Hay una propuesta en `docs/estados.md`.                                                                                                           |
| 9   | **Apelación aceptada**                 | «Cuenta las vistas desde el día que lo subiste»                                                           | —                                                                       | Fase 8: ¿el día en que se publicó en TikTok o el día en que se envió a Billete?                                                                           |
| 10  | **Tamaño de letra propio**             | Normal / Grande / Muy grande (S6h). S1·A+ muestra el texto un 30 % más grande.                            | Respetar el tamaño del sistema                                          | Fase 9: faltan los multiplicadores de cada opción.                                                                                                        |
| 11  | **Calculadora de S3**                  | «Si tu video llega a 10.000… ganas $20.00»                                                                | La app no calcula dinero (§3, §16)                                      | Fase 3. Se aplicó la propuesta el 2026-12-12 (`earningExamples` en el detalle); falta el OK del equipo.                                                   |
| 15  | **Volver a pedir acceso tras un «no»** | —                                                                                                         | —                                                                       | Fase 3. Hoy, tras un rechazo solo se entra con código (`ACCESS_REJECTED`). ¿Se puede volver a pedir pasado un tiempo? ¿Cuánto?                            |
| 16  | **Requisitos al tomar un trabajo**     | S2b: «Tener 1.000 seguidores o más · ya lo cumples»                                                       | `min_followers` (§8), sin decir cuándo se exige                         | Fase 4. Hoy la API solo informa si se cumplen; no bloquea «Quiero este trabajo» ni «Pedir acceso». ¿Se exige al tomarlo o al subir el video?              |
| 14  | **Identificador en las tiendas**       | —                                                                                                         | —                                                                       | Antes de la primera build con EAS: `ios.bundleIdentifier` y `android.package` no se cambian nunca más. Propuesta: `app.billete`.                          |
| 17  | **«+$X esta semana»**                  | S5: «+$4.20 esta semana» junto a «Tu dinero»                                                              | —                                                                       | Fase 6. La API suma lo que pasó a «Tu dinero» por videos en los **últimos 7 días** (provisional). ¿Semana del calendario? ¿Cuenta lo que sigue en camino? |
| 18  | **Plazo máximo de un retiro**          | S5·→: «Puede tardar 1 o 2 días» y «A más tardar el jueves 17»                                             | —                                                                       | Fase 7. La API usa 48 h para PayPal y 1 h para Binance («llega en minutos»), **provisional**, para `expected_by`.                                         |
| 19  | **Documento y verificación (KYC)**     | S5a: «Número de cédula»                                                                                   | «Documento por país» (§12); no hay proveedor de verificación            | Fase 7. ¿Qué documento se pide en EE. UU. (hoy `national_id`, provisional)? ¿Qué proveedor verifica (hoy uno falso que acepta todo)?                      |
| 20  | **Límites de retiro**                  | —                                                                                                         | Solo el mínimo de $10                                                   | Fase 7. ¿Máximo por retiro, por día o por mes? ¿Un solo retiro en camino a la vez? Hoy no hay ninguno.                                                    |

| 36 | **«Ganaste $X en Billete»** | S6: «Ganaste $124.80 en Billete» bajo el nombre | — | Fase 9. ¿Qué suma: todo lo que pasó a «Tu dinero», también lo retirado, también lo en camino? La app solo lo muestra si la API manda `totalEarnedCents`; hoy no se ve. |
| 37 | **Escríbenos sin sesión** | R2d «No tengo ninguno de los dos» → S7a | — | Fase 8. ¿`POST /v1/support/messages` acepta mensajes sin sesión (recuperar la cuenta)? Si sí, con qué límite anti-abuso. La app ya lo deja escribir sin sesión. |
| 38 | **Cambiar el teléfono desde Mis datos** | S6a: «Tu teléfono» parece editable | §13: lo sensible pide código | Fase 9. ¿Se cambia desde Mis datos con código al número nuevo (como R2e)? Hoy es solo lectura y remite a Escríbenos. |
| 39 | **Corregir «Tus datos» de cobro** | S6a: nombre completo, cédula, ciudad y dirección editables | KYC cifrado, la API no devuelve la dirección ni el documento | Fase 7. ¿Se pueden corregir después del primer retiro? ¿Se vuelven a verificar? ¿Piden código como la cuenta de cobro? Hoy es solo lectura (enmascarado). |

Las preguntas 2 (largo del código), 3 (canal del código), 4 (verde fuera del dinero), 12 (contraste en modo claro) y 13 (Binance en EE. UU.) se resolvieron el 2026-12-07: ver las decisiones de abajo.

**Se resuelve con datos, no hace falta decidir:**

- Los países del selector R2f (el mapa muestra 8 de LATAM; el lanzamiento es VE + EE. UU.) salen de `countries.enabled`.
- «Cédula» depende del país (§12).
- «TikTok, Reels o Shorts» es texto de la campaña: en los seeds va «TikTok o Instagram».

---

## 2026-12-12 · Perfil, Ayuda, tema y letra guardados y aviso sin conexión (fases 8 y 9, solo app)

- **Decisión — pantallas:** S6 Perfil (`/perfil`), S6a Mis datos (`/perfil/mis-datos`), S6d Términos (`/perfil/terminos`), S6e Borrar mi cuenta (`/perfil/borrar-cuenta`, hoja), S6f ¿Cerrar sesión? (`/perfil/cerrar-sesion`, hoja), S6g Notificaciones (`/perfil/notificaciones`), S6h Tamaño de letra (`/perfil/tamano-letra`) y Tema (`/perfil/tema`, el mapa no lo dibuja). S6b Cómo cobro (`/perfil/como-cobro`) y S6c Mis redes (`/perfil/redes`) son provisionales (fases 7 y 4). S7 Ayuda (`/ayuda`), S7a Escríbenos (`/ayuda/escribenos`, sustituye la provisional) y S7b ¡Mensaje enviado! (`/ayuda/enviado`); los recorridos (`/recorrido/[id]`) son provisionales (fase 9). Código en `src/features/perfil` y `src/features/ayuda`, textos en los namespaces `perfil` y `ayuda`.
- **Decisión — Ayuda vive en `/ayuda` (`app/ayuda/index.tsx`)**, porque las pestañas son de otro agente. **Al unir:** si la barra de pestañas crea `(tabs)/ayuda`, chocan dos rutas `/ayuda`; esa pestaña debe reexportar `HelpScreen` de `features/ayuda` y se quita `app/ayuda/index.tsx` (con `git mv` o a mano por Diego).
- **Decisión — tema guardado:** `ThemeProvider` guarda la elección en `expo-secure-store` (`billete.theme`) y la lee **sin esperar** (`SecureStore.getItem`) al abrir: el primer dibujo ya sale con el tema elegido, sin parpadeo. Se guarda en el teléfono aunque no haya sesión. Cuando exista `PATCH /v1/me` con `themePref`, se sincronizará con la cuenta (pendiente). **Motivo:** ya estaba instalada; nada en AsyncStorage (CLAUDE.md §4). **Alternativas:** AsyncStorage (librería nueva y menos estricta); guardar solo en la cuenta (no vale sin sesión ni sin conexión).
- **Decisión — botón de tema de la Bienvenida: se queda** (ahora también guarda). Diego lo pidió para ver los dos modos sin entrar; quitarlo es decisión suya. El sitio completo (con «Como el teléfono») es Perfil › Tema.
- **Decisión — tamaño de letra:** `FontScaleProvider` (dentro de `ThemeProvider`) guarda la opción (`billete.fontScale`) y `Text` y `Field` de `src/ui` la aplican: con una opción propia calculan el tamaño (`fontSize` y `lineHeight` de la escala × factor) y apagan `allowFontScaling` para no escalar dos veces; con «Igual que en mi teléfono» no tocan nada. El factor **nunca es menor que el tamaño del teléfono** (CLAUDE.md §0.8). Multiplicadores **PROVISIONALES** (#10): Normal 1, Grande 1,15, Muy grande 1,3 (el +30 % de S1·A+). No escalan todavía `OtpInput`, `PhoneField` ni las iniciales del avatar. **Alternativas:** multiplicar encima del tamaño del teléfono (con letra grande del sistema quedaría enorme); cambiar el `rem` de NativeWind (no afecta a lo que no usa `rem` y obliga a redibujar todo).
- **Decisión — rutas de la API asumidas (alinear con la API de Perfil del otro agente):** `GET/PATCH /v1/me` (camelCase: `name`, `firstName`, `lastName`, `phoneE164`, `countryCode`, `termsVersionAccepted`, `termsAcceptedAt`, `themePref`, `fontScalePref`, `totalEarnedCents`), `GET /v1/me/kyc` (ya en `@billete/shared`), `GET/PUT /v1/me/notification-settings` (`money`, `videos`, `newJobs`, `news`), `GET /v1/me/deletion-check` (`availableCents`, `pendingCents`, `canDelete`), `DELETE /v1/me` y `POST /v1/support/messages` (`topic`: `money|video|account|other`, `message`, `replyPhoneE164`; con `Idempotency-Key`). Tipos locales en `features/perfil/types.ts` y `features/ayuda/api.ts`, marcados como pendientes de pasar a `@billete/shared`.
- **Decisión — demo:** la foto de demo solo trae `/v1/countries`. Si una ruta de Perfil no está en la foto, responde lo del seed demo (`features/perfil/demo.ts`: María González, +58 412 555 0134, términos `2026-12-demo`, notificaciones por defecto, $22.50 y $10.20 en camino, sin «Tus datos»). Los cambios (nombre, interruptores) se guardan en memoria con `setDemoResponse`. Cuando se regenere la foto con la API de Perfil, se usará la foto.
- **Decisión — borrar cuenta con saldo (#6 sigue abierta):** la app **no** dice «ese dinero se pierde» (lo dice el mapa) y solo deja borrar si la API responde `canDelete`. En demo, con saldo no se puede: es lo prudente hasta que haya respuesta legal. «Primero retirar mi dinero» cierra la hoja; llevará a Mi dinero (S5) cuando exista la pestaña.
- **Decisión — Mis datos:** nombre y apellido en dos campos (como R2) con `PATCH /v1/me`. El teléfono y «Para cobrar» son solo de lectura (#38, #39); la foto muestra las iniciales (no hay librería para elegir imágenes instalada). Las cuentas del seed solo traen `name`: se parte en nombre y apellido para el formulario.
- **Decisión — Notificaciones:** se dice «Notificaciones» (CLAUDE.md §5). Los interruptores son optimistas y vuelven atrás si la API falla. La fila «Notificaciones en tu teléfono» solo abre los ajustes del teléfono: saber si el permiso está dado necesita `expo-notifications` (fase 8, S4d).
- **Decisión — Ayuda:** las 4 preguntas del mapa se despliegan con una respuesta escrita (tomada de los pasos de cada recorrido del mapa, sin montos: «desde el mínimo para retirar», decisión del 2026-12-07) y un botón al recorrido (provisional). Se añade «Así funciona Billete» (R3 con `?from=help`, decidido el 2026-12-11).
- **Decisión — Escríbenos:** tema obligatorio, mensaje de al menos 10 letras (límite técnico) y número para responder (el de la cuenta si hay sesión; se puede cambiar). «Agregar una captura» está apagado hasta tener `expo-image-picker` y subida de archivos en la API. El texto «Te respondemos por mensaje» sigue el mapa mientras #5 siga abierta.
- **Decisión — sin conexión (X3):** `OfflineBanner` en `src/ui` y `Screen` lo muestra solo arriba de cualquier pantalla cuando `@react-native-community/netinfo` (viene en Expo Go, instalado con `expo install`) dice que no hay red o no hay internet; «Reintentar» vuelve a mirar la conexión y repide los datos de la pantalla. Es oscuro en claro y claro en oscuro (colores `text` y `bg` invertidos). X1 (pantalla completa) y X2 quedan pendientes.
- **Arreglo:** `DataProvider` vaciaba la caché también al abrir la app y al terminar de leer la sesión; las consultas que ya habían empezado se quedaban colgadas para siempre. Ahora solo se vacía al entrar o salir de verdad.
- **Componentes nuevos en `src/ui`:** `Avatar` (iniciales en lila de selección, AA en los dos modos; el degradado durazno-lila del mapa no da contraste con el texto en oscuro), `OfflineBanner`, `SwitchRow` (la fila entera es el interruptor, 44 pt), iconos (`Person`, `LinkIcon`, `Bell`, `TextSize`, `Document`, `SignOut`, `Trash`, `WifiOff`, `ImageIcon`, `Tap`, `Contrast`), `ListRow` con `leading` y `titleTone`, `Button` `dangerSoft` y el tono de texto `inverse`. Están en el catálogo.
- **Pendiente:** alinear tipos y rutas con la API de Perfil; sincronizar tema y letra con la cuenta; X1/X2; foto de perfil; S6b y S6c; recorridos; mostrar el estado del permiso de notificaciones; llevar «Primero retirar mi dinero» a S5; el avatar de Inicio que abre `/perfil` (lo hace el agente de Inicio).

---

## 2026-12-12 · App ↔ API y modo demo (tarea 6)

- **Decisión:** la app habla con la API con `fetch` propio (`apps/mobile/src/lib/api.ts`) y TanStack Query, y manda `Authorization: Bearer` (CLAUDE.md §7). El token vive cifrado en `expo-secure-store` (clave `billete.session`) y una copia en memoria (`src/lib/session.ts`, zustand). Si la API manda `set-auth-token`, se guarda el nuevo (renovación de 60 días); con 401, la sesión se olvida. **Motivo:** el login por teléfono ya funciona con Bearer; el cliente de Better Auth y `@better-auth/expo` usan cookies por defecto y no aportan nada al teléfono. **Alternativas:** cliente de Better Auth (se valorará con Apple/Google, tarea 8); `hc<AppType>` de Hono (obliga a que la app compile los tipos del servidor).
- **Decisión — modo demo:** sin `EXPO_PUBLIC_API_URL` la app no llama a ningún servidor. Los GET salen de la foto `src/lib/demo/snapshot.json` (`pnpm --filter api demo:snapshot`, respuestas reales de la API sobre el seed demo; `GET …` con la sesión de María y `GUEST GET …` sin sesión). Lo que cambia datos responde lo que diga su función `demo` y puede sobrescribir lo que devolverán los GET (`setDemoResponse`), solo en memoria. En el login demo vale cualquier código de 6 dígitos menos `111111` (simula uno incorrecto). **Motivo:** Diego prueba en Expo Go sin poder llegar a la API de su PC (firewall/túnel pendiente). **Alternativas:** servidor falso (MSW), que no funciona bien en Expo Go.
- **Decisión — errores:** la app muestra siempre el texto de `locales/es/errors.json` del código de la API (`useErrorText`), nunca el mensaje técnico; un código que esta versión no conoce muestra el genérico, y sin conexión, `errors:offline`.
- **Decisión:** al entrar o salir se vacía la caché de datos, para no enseñar a nadie lo que veía otra sesión. Con sesión guardada, la app abre Inicio en vez de la Bienvenida.
- **Pendiente:** firewall o túnel para que el móvil llegue a la API de la PC (con Diego); la Bienvenida no tiene pantalla de carga mientras lee la sesión (dura milisegundos).

## 2026-12-12 · API de Trabajos (Fase 3: S1, S2, S3 y privadas)

- **Decisión:** módulo `apps/api/src/modules/campaigns` (rutas → servicio → repositorio) con `GET /v1/campaigns`, `GET /v1/campaigns/:id`, `POST …/join`, `POST …/access-requests`, `PUT|DELETE …/slot-alert`, `GET /v1/me/campaigns` y `GET /v1/me/next-step`. Las formas de las respuestas están en `packages/shared/src/jobs.ts` (zod) y en `docs/flujos.md`. Sin cambios en el esquema.
- **Decisión — sin sesión:** las privadas salen solo como `{ locked: true, id, visibility }` (S0a: «no se ve la marca ni cuánto paga»). Con sesión se ve la tarjeta y los requisitos, pero la descripción, el hashtag y las reglas solo con acceso aprobado. **Motivo:** la marca elige quién participa. **Alternativa:** mostrar todo con sesión.
- **Decisión — estado que ve la persona** (`active | full | ended`): lo calcula la API con el estado, los lugares y las fechas, sin esperar al job horario `campaigns.update_status`. Tomar el último lugar pasa el trabajo a `full` en la misma transacción (con la fila bloqueada). La lista solo trae abiertos y llenos; el detalle también abre los terminados; los borradores y los que no empezaron no existen (`NOT_FOUND`).
- **Decisión — orden de la lista:** del más nuevo al más viejo. El seed demo crea los trabajos al revés para que salgan como en S2. **Alternativa:** del más viejo al más nuevo (coincidía con el mapa sin tocar el seed, pero esconde los nuevos al final).
- **Decisión — calculadora de S3** (pregunta #11): la API devuelve `earningExamples` para 1.000, 10.000 y 50.000 vistas (los del mapa), con enteros y redondeo hacia abajo. En el pago por video va vacía.
- **Decisión — «Tus trabajos»:** «ganaste» es lo que pasó a disponible por los videos de ese trabajo, y «en camino» lo que sigue en `pending`, sumado desde el ledger. «3 videos» cuenta los aceptados (contando vistas, por pagar o pagados); también va el total. Con el seed sale como S1: Warzone 3 videos y $18.60.
- **Decisión — «Tu siguiente paso»:** `publish` con el último trabajo tomado que no terminó; si no hay, `choose`. «Cobra» llega con el saldo (fase 6).
- **Decisión — pedir acceso:** con código válido se aprueba al momento y gasta un uso; sin código queda `pending`. Repetirlo devuelve el pedido que ya hay. Tras un «no», sin código responde `ACCESS_REJECTED` (pregunta #15). El código se escribe sin importar mayúsculas ni espacios. Todos los motivos de código inválido (no existe, de otro trabajo, vencido, anulado, sin usos) dan el mismo `INVITE_CODE_INVALID`, para no dar pistas.
- **Decisión — límite de códigos:** 10 códigos fallidos por persona y hora → `RATE_LIMITED`. Se guarda en la tabla `rate_limits` (la de Better Auth, con la clave `campaign-invite:<usuario>`), así sobrevive a reinicios. Es un límite técnico, como los del login.
- **Decisión — `Idempotency-Key`:** nuevo middleware (`middleware/idempotency.ts`) sobre `idempotency_keys`, obligatorio en `join` y `access-requests` (CLAUDE.md §4). Repite la respuesta guardada (24 h), `IDEMPOTENCY_KEY_MISMATCH` si cambia el cuerpo y solo guarda respuestas 2xx (un error se puede reintentar). El aviso de lugares usa `PUT`/`DELETE`, que ya son idempotentes, y no la pide.
- **Decisión — requisitos:** solo salen de `min_followers` (red conectada + seguidores, con `met`). No bloquean nada todavía (pregunta #16). El seed demo pone 1.000 seguidores en «[Marca de moda]», como S2b.
- **Decisión — JSON en camelCase** (`rateCents`, `endsAt`), como `/v1/countries`. El CLAUDE.md §11 escribe `available_cents` para el saldo: se decide al hacer `/v1/me/balance` (fase 6).
- **Códigos de error nuevos:** `CAMPAIGN_ENDED`, `CAMPAIGN_FULL`, `CAMPAIGN_NOT_FULL`, `ACCESS_REQUIRED`, `ACCESS_NOT_NEEDED`, `ACCESS_REJECTED` e `INVITE_CODE_INVALID`, con su texto en `locales/es/errors.json`.
- **Pendiente:** la tarjeta Billetera de S1 (`/v1/me/balance`, fase 6); avisar a la marca de un pedido nuevo y a la persona cuando se decide (fase 5 y 8, outbox); `imageUrl` es `null` en el seed (no hay imágenes en Storage).

---

## 2026-12-12 · API de «Mi dinero» y retiros (fases 6 y 7, solo servidor)

- **Decisión — rutas** (siguen CLAUDE.md §11, `me/` para lo de la persona, en vez de `/v1/wallet`): `GET /v1/me/balance`, `GET /v1/me/movements`, `GET /v1/me/pending-earnings`, `GET|PUT /v1/me/kyc`, `GET /v1/me/payout-methods`, `GET|POST /v1/me/payout-accounts`, `DELETE /v1/me/payout-accounts/:id`, `GET|POST /v1/payouts`, `GET /v1/payouts/:id` y `POST /v1/webhooks/:provider`. Campos en camelCase, como el resto de la API (decidido el 2026-12-12 al unir las fases 3, 6 y 7; el CLAUDE.md §11 escribe `available_cents`, pero la paginación ya usaba `nextCursor`). Esquemas en `@billete/shared` (`wallet.ts`, `payouts.ts`). **Motivo:** CLAUDE.md manda sobre la propuesta del plan. **Alternativas:** `/v1/wallet`.
- **Decisión — saldos:** siempre desde el ledger (`modules/ledger`), que revisa en el servicio que cada asiento sume 0 antes de escribir (la base lo vuelve a revisar). «Movimientos» = lo que entró y salió de «Tu dinero» (`available`), una fila por transacción; lo «en camino» se explica aparte, por video, con su fecha de fin de conteo. La API decide el aviso de arriba: `payout_in_flight` o `payout_failed` (hasta que la persona guarde otra cuenta o pida otro retiro), y devuelve `missing_cents` y `pending_covers_missing` para «Te faltan $X» (la app no calcula). **Alternativas:** movimientos por entrada del ledger (mostraría la comisión y el retiro mezclados con cuentas del sistema).
- **Decisión — retiro:** exige `Idempotency-Key` (tabla `idempotency_keys`; la respuesta se guarda en la misma transacción que el dinero), sesión, cuenta activa, «Tus datos» verificados (`KYC_REQUIRED`; el mapa los pide en el primer retiro), método activo en el país, monto ≥ mínimo del método (`PAYOUT_BELOW_MINIMUM`) y ≤ «Tu dinero» leído con la cuenta bloqueada (`INSUFFICIENT_FUNDS`; dos retiros a la vez no gastan lo mismo). La comisión se descuenta del monto y va en su propio asiento `fee`; si el retiro falla, `payout_reversal` devuelve todo, comisión incluida («No perdiste nada»).
- **Decisión — sin worker:** el repo todavía no tiene cola (pg-boss). El retiro se manda al proveedor **en la misma petición**, justo después de confirmar el pedido, y los webhooks se procesan justo después de guardarlos. Los eventos del outbox (`payout.requested`, `payout.completed`, `payout.reversed`) ya se escriben para cuando exista el worker. Si el proveedor no responde, el retiro queda en `processing` para la reconciliación (pendiente).
- **Decisión — proveedores:** interfaz `PayoutProvider` (`apps/api/src/providers`) con implementación **falsa** para PayPal y Binance, sin red: firma HMAC-SHA256 con fecha (se rechaza si tiene más de 5 min) en `x-fake-signature`. Las reales están descritas en su archivo (qué API y qué firma usan) y no se escribieron. Producción no arranca con `PAYOUT_PROVIDER=fake` ni sin `ENCRYPTION_KEY` (32 bytes en base64). «Tus datos» se verifican con un `KycVerifier` falso que acepta todo.
- **Decisión — datos sensibles:** documento, dirección y destino de cobro cifrados con AES-256-GCM (`v1.<iv>.<tag>.<cifrado>`). Las respuestas solo llevan lo enmascarado (`m•••@gmail.com`, `•••••4557`, `•••••553`); la dirección no se devuelve. **Desvío del mapa:** S5·! muestra el correo completo («maria.gonzales@gmail.com»); la API manda el enmascarado (CLAUDE.md §13).
- **Decisión — cuenta para cobrar:** sin código solo se guarda la **primera** (S5a2: «solo la primera vez»). Agregar otra o cambiarla responde `VERIFICATION_CODE_REQUIRED`: el código por mensaje (§13) **no está construido**, así que hoy «Corregir mi correo» y «Agregar Binance» no funcionan del todo. Las archivadas cuentan, para que borrar y volver a crear no se salte el código. **Alternativas:** dejar cambiar sin código hasta tenerlo (descartado: con una sesión robada se podría desviar el dinero).
- **Pendiente:** código para cambiar la cuenta, worker con `payouts.process`, `payouts.reconcile` y `webhooks.process`, proveedores reales, límites de retiro (#20) y ver qué hacer si PayPal devuelve un pago ya completado (hoy queda anotado como `INVALID_TRANSITION` en `provider_events`).
- **Demo:** con el seed, María está en su primer retiro ($22.50, sin datos ni cuenta). `apps/api/scripts/demo-endpoints.money.ts` lista las rutas GET para la foto de demo.

---

## 2026-12-11 · Botón de tema en la Bienvenida (provisional)

- **Decisión:** en la Bienvenida, a la derecha del logo, hay un botón redondo pequeño (`ThemeToggle`) que alterna **solo entre claro y oscuro**. El icono es el modo que se ve: sol es claro y luna es oscuro. Al abrir, la app empieza como el teléfono (Alan, #7). Diego pidió el botón y, el 12/12, quitar un tercer modo «como el teléfono» del botón.
- **Motivo:** la app tiene modo claro y oscuro (Luma), pero solo seguía al teléfono (Alan, #7). Diego quiere poder ver los dos sin cambiar el ajuste de su iPhone. Por defecto sigue siendo «como el teléfono».
- **Límites:**
  - La elección **no se guarda** al cerrar la app. Guardarla necesita almacenamiento local (una librería nueva) o la columna `users.theme_pref` con sesión.
  - El sitio definitivo es Perfil › Ajustes (S6). Allí se guardará y este botón se podrá quitar.
- **Alternativas:** esperar a Ajustes (S6); un botón con tres modos (como el teléfono, claro, oscuro), que Diego descartó por confuso.

---

## 2026-12-11 · «¿Cambiaste de número?» (R2d y R2e), solo la parte visual

- **Decisión:**
  - R2d y R2e se construyen como en el mapa, en `(onboarding)/recuperar` y `/recuperar/confirmar` (CLAUDE.md §6). Sustituyen la pantalla provisional `cambie-numero`. Lo pidió Diego.
  - R2d pide el número nuevo y cómo confirmar que eres tú: «Con mi TikTok» o «Con mi cédula». «No tengo ninguno de los dos · Escríbenos» lleva a `ayuda/escribenos`, que es provisional hasta la fase 8.
  - R2e lleva el selector WhatsApp/SMS, igual que R2 y R2b (decisión del 2026-12-07), y luego el código de 6 dígitos.
  - **Sin servidor todavía:** «Continuar» no comprueba TikTok ni la cédula, y «Confirmar y entrar» va a Inicio (provisional). El cambio real llegará con la API: comprobar que eres tú, desactivar el número viejo, y abrir un ticket si no tiene ninguna de las dos cosas (CLAUDE.md §7).
- **Desvíos del mapa:**
  - R2e no muestra «TikTok @maria.clips · eres tú», porque sería un dato inventado. Pone «Confirmaremos que eres tú con tu TikTok» (o «con tu cédula») y mantiene el aviso del número viejo.
  - El icono de TikTok es una nota musical dibujada con nuestro trazo, no el logo de la marca.
  - Ninguna forma de confirmar viene marcada de inicio: la persona elige una.
- **Pendiente:** no hay diseño de qué se pide con «Con mi cédula» (documento y datos de un cobro previo). Se diseña cuando exista el KYC.
- **Alternativas:** dejar la pantalla provisional hasta tener la API; descartado porque Diego quería verla.

---

## 2026-12-11 · La hoja de país lista todos los países; las hojas pasan a `modal`

- **Problema:** en Expo Go (iPhone), tocar el prefijo «+58» abría una hoja vacía (negra o gris). Lo mismo pasaba con «Solo estás mirando». Las dos usaban `presentation: 'formSheet'`. Además, la hoja solo tenía Venezuela y EE. UU.
- **Decisión:**
  - Las dos hojas usan `presentation: 'modal'`, la hoja estándar del sistema: en iPhone se desliza desde abajo y se cierra arrastrando; en Android ocupa la pantalla, con su margen arriba.
  - R2f lista **todos los países** (245) con su prefijo y un buscador por nombre (sin tildes) o por prefijo. Arriba van «Ya estamos aquí» (VE, EE. UU.) y luego el resto, por orden alfabético. Lo pidió Diego.
  - Los prefijos salen de libphonenumber (`listDialCodes` en `@billete/shared`) y los nombres de `locales/es/countries.json`, generado con los nombres en español del sistema. No se escriben a mano.
  - Elegir un país donde aún no estamos cambia el prefijo, pero no deja crear la cuenta. La hoja avisa «Todavía no estamos en España…» y la tarjeta de Crear cuenta muestra el aviso de siempre. Así se mantiene la decisión de Alan (solo países activos), que sigue decidiendo la API en la tarea 6.
- **Motivo:** quien vive fuera de VE/EE. UU. necesitaba poder escribir su número para ver el aviso, en vez de no encontrar su país. Con 245 países hace falta buscador, y la lista se desplaza entre una cabecera y un «Listo» fijos.
- **Alternativas:** arreglar `formSheet` (no hay forma de comprobarlo sin el móvil, y la hoja grande es la que mejor encaja con una lista larga); escribir la lista de prefijos a mano (se desactualiza); dejar solo los países activos (Diego lo descartó).

---

## 2026-12-11 · La Bienvenida va centrada y sin nada escondido abajo

- **Decisión:** en R1 el contenido mide justo lo que la pantalla y va centrado, así que nunca queda nada escondido abajo. Conserva el rebote suave al deslizar, igual que las demás pantallas (Diego: «tampoco la quiero extremadamente quieta»). Si falta sitio (móvil pequeño o letra grande), encoge la tarjeta del móvil de ejemplo, nunca los textos ni los botones. Se hace con `Screen centered`, que mide el alto visible.
- **Motivo:** es una portada de tres botones; tener que bajar para ver «Solo quiero mirar» parecía un fallo, pero una pantalla rígida se siente distinta al resto.
- **Alternativas:** pantalla fija sin desplazamiento (probada: demasiado quieta); centrada dentro del desplazamiento normal (probada: en el iPhone de Diego seguía quedando algo abajo); quitar la tarjeta de ejemplo en móviles pequeños (pierde lo que mejor explica la app).

---

## 2026-12-11 · La app siempre arranca en la Bienvenida

- **Problema:** en Expo Go (iPhone, por el túnel) la app abría en la lista de trabajos de «Solo mirar». Expo Go la abre con una dirección sin barra final (`exp://…on.expo.app`), que no coincide con «/»; entonces Expo Router abre la primera ruta por orden alfabético, `(guest)/mirar`.
- **Decisión:** la raíz (`app/_layout.tsx`) declara `unstable_settings.anchor = '(onboarding)'` (antes `initialRouteName`, que Expo 58 da por anticuado) (constante en `src/lib/navigation.ts`). Un test (`start.test.tsx`) abre la app con esa dirección y comprueba que sale la Bienvenida, y que «/mirar» sigue funcionando.
- **Alternativas:** declarar `(onboarding)` primero en el `Stack` (probado: no basta); renombrar los grupos para cambiar el orden alfabético (frágil).

---

## 2026-12-11 · «Solo mirar» (S0a–S0d) y volver al trabajo

- **Decisión:** S0b «Solo estás mirando» es una hoja (`formSheet`), como en el mapa, con candado en lila de selección (el mapa usaba el azul antiguo). «Crear mi cuenta» y «Ya tengo cuenta» abren R2 y R2b con dos parámetros: `returnTo` (la ruta del trabajo) y `returnLabel` (su nombre). Arriba del formulario aparece «Después te llevamos a · <trabajo>» (S0c, S0d).
- **Decisión:** al crear la cuenta desde S0c se pasa **por R3 «Así funciona»** (Alan: se ve una vez) y su «Empezar» lleva al trabajo. El mapa iba directo al trabajo; así nadie se salta R3. Al **entrar** (S0d) se va directo al trabajo.
- **Decisión (seguridad):** `returnTo` solo acepta rutas internas de la app (`/trabajo/123`). Una dirección de fuera (`https://…`, `//…`, `javascript:`) se ignora y se va a Inicio. Así un enlace fabricado no puede sacar a nadie de la app.
- **Provisional:** S0a todavía no lista trabajos (llegan con la fase 3 y la API). Muestra uno de ejemplo con el nombre del mapa («Streamer de Warzone») para probar el recorrido, y el detalle del trabajo es una pantalla provisional.
- **Alternativas:** guardar el destino en un estado global (se pierde si se cierra la app y no se puede probar con un enlace); ir directo al trabajo tras crear la cuenta (contradice «R3 una vez»).

## 2026-12-11 · Servidor del login con Better Auth (probado con base en memoria)

- **Decisión:** el login vive en un paquete nuevo, `packages/auth` (previsto en CLAUDE.md §3), con Better Auth **1.7.30 fijada exacta**. Lo usa la API y lo podrá usar el panel (fase 5). Teléfono + código de 6 dígitos, sesión por `Authorization: Bearer` de **60 días** que se renueva una vez al día con el uso (Alan, preguntas 10 y 12: varias sesiones a la vez).
- **Decisión:** **sin correo**. Better Auth pide correo en sus tipos, pero se probó (test con PGlite) que acepta crear la cuenta con `email` vacío. Así `users.email` sigue siendo opcional y no hay correos inventados. Alternativa descartada: un correo técnico `<id>@sin-correo.invalid`.
- **Decisión:** el canal (WhatsApp o SMS) viaja en la cabecera `x-otp-channel`, porque `send-otp` no admite campos extra en el cuerpo. «Entrar» manda `x-auth-intent: login`: si el número no tiene cuenta, responde `NEEDS_SIGN_UP` **solo después de acertar el código**, así nadie puede averiguar qué números están registrados.
- **Decisión:** el último control al crear la cuenta lo hace el servidor (`databaseHooks.user.create.before`): nombre y apellido válidos, país **activo** (si no, `COUNTRY_NOT_AVAILABLE`), 18+ marcado y términos `2026-12-v1` (si no, `TERMS_NOT_ACCEPTED`). Compone `name = "nombre apellido"` y pone la fecha de aceptación.
- **Decisión — límites:** 20 códigos por IP y hora (regla de Better Auth, guardada en la base para que sobreviva a reinicios), 5 por número y hora y 30 s entre envíos (nuestros, con la tabla `otp_requests`, que guarda **hashes HMAC**, nunca el número ni la IP), 5 intentos por código y caducidad de 5 minutos. Al pasarse, `RATE_LIMITED` u `OTP_RESEND_TOO_SOON` con `Retry-After`.
- **Decisión:** los errores de Better Auth se traducen a nuestra forma `{ error: { code, message } }` y a nuestros códigos (`OTP_INVALID`, `OTP_EXPIRED`, `OTP_TOO_MANY_ATTEMPTS`…). Su mensaje en inglés no se reenvía.
- **Decisión:** **no** se acepta el código `000000` en desarrollo (el plan lo proponía). Haría falta reemplazar la verificación de Better Auth (intentos y caducidad), lo que es menos seguro. En local, el código de verdad sale en la consola de la API con el número enmascarado (`+58••••••••34`).
- **Decisión:** sin `DATABASE_URL`, la API arranca en local con una **base en memoria** (PGlite, con migraciones y seed base): se puede probar el login sin claves de Supabase. En producción son obligatorias `DATABASE_URL`, `BETTER_AUTH_SECRET` y `BETTER_AUTH_URL`, y la API **no arranca** mientras `OTP_PROVIDER` sea `console` (falta el proveedor real, CLAUDE.md §17).
- **Decisión:** nuevas rutas `GET /health/ready` (comprueba la base) y `GET /v1/countries` (países activos con su prefijo y cómo se cobra, para R2 y R2f en la tarea 6).
- **Riesgo aceptado:** Better Auth 1.7.30 guarda el código sin cifrar en `verifications` durante como mucho 5 minutos (tabla con RLS que solo lee la API). Se revisa cuando salga la opción de guardarlo cifrado.
- **Pendiente:** aplicar la migración `0003_auth_tables` en Supabase necesita las claves y el OK de Alan. No se tocó Supabase.
- **Alternativas:** endpoints propios que llamen a Better Auth por dentro (se saltarían su límite por IP); guardar los límites en memoria (se pierden al reiniciar y no se comparten entre servidores).

## 2026-12-11 · Pantallas de entrada (R2, R2b, R2c, R2f, R3) sin servidor

- **Decisión:** las cinco pantallas se construyen ya, con el mismo orden y los mismos textos que el mapa, pero **sin red**: «Mandarme el código» solo muestra las casillas y «Continuar»/«Entrar» avanzan. La tarea 6 las conecta con la API (están marcadas con `Tarea 6:` en el código).
- **Decisión:** R2 lleva **nombre y apellido** en dos campos (Alan, pregunta 19), y el formulario usa React Hook Form + Zod con las reglas de `@billete/shared` (las mismas que usará la API).
- **Decisión:** el país se **deduce del número** y solo se confirma («¿Vives en Venezuela?»). Si el número es de un país donde no estamos: «Todavía no estamos en tu país» y no se puede seguir. «Continuar» necesita el país confirmado. La lista de países (VE, EE. UU.) y cómo se cobra en cada uno se copió del seed base y es **provisional**: en la tarea 6 la da `GET /v1/countries`.
- **Decisión:** el país elegido en la hoja R2f se comparte con R2 mediante un estado de interfaz (Zustand), no en la dirección: son dos pantallas distintas y el valor solo vive mientras la app está abierta.
- **Decisión:** se ocultan hasta su momento: Apple y Google con su «o» (tarea 8, Alan: al final), los enlaces «Leer los Términos completos» (aún no hay URL de la versión 2026-12-v1), el video de 30 s y «Haz el recorrido» de R3 (fase 9), y «¿Cambiaste de número?» lleva a una pantalla provisional.
- **Decisión:** R3 dice «Lo retiras desde $10.00» (Alan: mínimo $10; el mapa decía $5), calculado con `formatMoney(1000)`. Provisional hasta que lo dé la API.
- **Decisión:** las fichas de los iconos de R3 usan tonos Luma (el mapa tenía azul, morado y verde del diseño antiguo): lila de selección con el icono en color de enlace para «Elige» y «Publica», y verde suave del dinero para «Cobra», que sí es dinero.
- **Decisión:** R3 no lleva «Atrás» cuando llega de Crear cuenta (volver al formulario ya no tiene sentido); sí lo lleva con `?from=help`, para cuando se abra desde Ayuda (fase 8).
- **Decisión:** R2c (Términos) es una pantalla normal con «Atrás», como en el mapa; R2f (País) es una hoja (`formSheet`).
- **Decisión:** la tarea 4 (reglas compartidas) se hizo antes que la 3, porque R2 necesita `normalizePhone` y `detectCountry`.
- **Alternativas:** esperar al servidor para construir las pantallas (retrasa ver el flujo en el móvil); mostrar los 8 países del mapa apagados (confunde: no se pueden elegir).

## 2026-12-11 · Componentes del formulario y selector WhatsApp/SMS

- **Decisión:** el mapa no dibuja cómo se elige el canal del código. Se propone `ChannelPicker`, aprobado por Alan (pregunta 14 del test): dos botones iguales, «WhatsApp» y «SMS», debajo de «Tu teléfono», con el mismo alto y radio que los campos (54 pt, radio 14). El elegido va en el color de acción, como las fichas.
- **Decisión:** el código usa un solo campo de texto real, invisible, debajo de las 6 casillas (`OtpInput`). Así se puede pegar el código entero, el teléfono lo rellena solo desde el SMS (`oneTimeCode` / `sms-otp`) y el lector de pantalla oye «Código… 3 de 6 dígitos».
- **Decisión:** «Mandar el código otra vez» espera 30 s con la cuenta a la vista (`CountdownLink`): «Mandar el código otra vez (0:25)».
- **Otras piezas nuevas en `src/ui`:** `Header` e `IconButton` (botón redondo de 44 pt), `Field`, `PhoneField`, `Checkbox` (su texto puede llevar enlaces), `FormCard` (tarjeta pastel del formulario), `Divider` («o»), `SheetHeader` y los iconos SVG (`ArrowLeft`, `Close`, `Check`, `ChevronDown`, `ChatBubble`, `Message`, `Lock`). Se ven en el catálogo, sección «Formulario».
- **Alternativas:** un `TextInput` por casilla para el código (rompe pegar y autocompletar); un interruptor WhatsApp ↔ SMS (no se entiende que son dos opciones iguales).

## 2026-12-11 · Respuestas de Alan para la fase 2

Diego le pasó a Alan un test de 25 preguntas antes de empezar la fase 2 (entrada y login). Lo que respondió:

- **Git**
  - **Decisión:** Diego trabaja en su rama `diego` y la sube a GitHub. Las tareas se hacen en ramas locales `diego-<tarea>` y se unen a `diego` sin subirlas. `diego` llega a `main` con un pull request revisado por CodeRabbit.
  - **Motivo:** una rama por persona; `main` solo cambia con revisión.
  - **Nota:** se llaman `diego-<tarea>` y no `diego/<tarea>` porque Git no deja tener a la vez una rama `diego` y otra `diego/…` (choca con la carpeta interna de ramas).
- **Diseño**
  - **Decisión:** el mapa de `docs/diseno` es el último. El móvil de ejemplo de R1 va como **imagen**, con el hashtag cambiado a `#BILLETE`: «todo es Billete, nada de Moneto». El logo es texto con la letra del sistema. El tema sigue al del teléfono. El selector WhatsApp/SMS se propone con el mismo estilo del mapa.
  - **Alternativas:** dibujar el móvil con componentes (más trabajo, sin ganancia: es contenido de ejemplo).
- **Nombre y apellido por separado** (se aparta del mapa, que pide «Nombre»).
  - **Decisión:** dos campos en R2: «Tu nombre» y «Tu apellido».
  - **Motivo:** decisión de Alan; sirve para los datos de cobro.
  - **Cómo:** `users.first_name` y `users.last_name`; `users.name` (lo exige Better Auth) se compone en el servidor.
- **Login**
  - **Decisión:** código de 6 dígitos (ya decidido el 2026-12-07). Sesión de 60 días que se renueva con el uso. Varias sesiones a la vez. Límites: 5 códigos por número y 20 por IP cada hora. Solo Expo Go mientras se pueda. Si alguien intenta «Entrar» con un número sin cuenta, va a Crear cuenta con el número ya escrito.
  - **Motivo:** decisiones del equipo (CLAUDE.md §7 deja la sesión en manos del equipo).
- **Negocio**
  - **Decisión:** mínimo de retiro $10 (confirma la decisión provisional). Solo países activos; para el resto, «Todavía no estamos en tu país». Basta la casilla de 18+. Versión de términos `2026-12-v1`, provisional.
- **Orden y cierre**
  - **Decisión:** primero las pantallas, luego el servidor. «Así funciona» (R3) se ve una vez y luego desde Ayuda. Apple y Google, al final. Resúmenes de cada tarea por WhatsApp.

## 2026-12-11 · Bienvenida (R1): imagen de ejemplo y tarjeta

- **Decisión:** el móvil de R1 es un recorte de la captura del mapa (`00-00-R1.webp`) con `#MONETO` cambiado por `#BILLETE`, en `apps/mobile/assets/onboarding/phone-sample.png` (@1x, @2x y @3x; 132 × 200 pt). La etiqueta «+$12.40 por este video» **no** va dentro de la imagen: es texto de la app (verde de dinero, `formatMoney`), para que se lea con letra grande y cambie con el modo oscuro.
- **Decisión:** el degradado pastel de la Billetera pasa a un componente propio, `PastelGradient`, que usan la Billetera y la tarjeta de R1 (siempre dentro de una tarjeta, CLAUDE.md §5).
- **Riesgo aceptado:** el contenido del video de ejemplo (colores, texto «ESTO NO PUEDE SER LEGAL») viene de la captura y no sigue la paleta Luma: es contenido de TikTok de muestra, no parte de nuestra interfaz.
- **Alternativas:** dibujar el móvil con componentes; quitarlo. Se descartan: Alan pidió la imagen.

## 2026-12-08 · Repositorio público en GitHub

- **Decisión:** el repositorio `AlanGHB1/Billete` es **público** (decidido por el equipo).
- **Motivo:** CodeRabbit revisa gratis los repositorios públicos. En uno privado, el plan gratis solo hace resúmenes.
- **Riesgo aceptado:** quedan a la vista el CLAUDE.md, el diseño, el modelo de datos y **las reglas del antifraude con sus números** (CLAUDE.md §10.1 y `packages/db/seeds/base.ts`). Quien quiera inflar vistas puede ver cómo quedarse bajo los umbrales.
- **Pendiente antes del lanzamiento:** cargar los valores reales del antifraude desde el panel y **no** subirlos al repositorio. Los del repositorio quedan solo como ejemplo. Son dos tablas, y hay que cambiar las dos:
  - `fraud_rules`: las señales, sus umbrales y sus puntos;
  - `fraud_score_bands`: los puntajes que deciden la acción (hoy 40 = congelar y 70 = no pagar lo sospechoso).
- **Siempre:** nada de secretos, datos reales ni valores sensibles en el repositorio. Lo que se sube es público, y queda en el historial de git para siempre aunque después se borre.
- **Alternativas:** repositorio privado con `/code-review` de Claude Code o con CodeRabbit de pago.

## 2026-12-08 · Configuración de CodeRabbit

- **Decisión:** `.coderabbit.yaml` en la raíz (formato V2):
  - revisa en español, con tuteo;
  - perfil `assertive`;
  - no revisa archivos generados (lockfile, snapshots de migraciones, exportes HTML del mapa);
  - reglas por carpeta para lo crítico: dinero, datos personales, RLS, migraciones y accesibilidad.
  - El CLAUDE.md lo lee solo, como guía del proyecto.
- **Motivo:** CLAUDE.md §2 pide CodeRabbit en cada PR. `assertive` porque el proyecto mueve dinero y datos personales.
- **Alternativas:**
  - Perfil `chill`: menos comentarios. Se puede cambiar si hay demasiado ruido.
  - Formato V3 (documentos en `.coderabbit/instructions/`): es más nuevo y no hace falta todavía.
- **Costo:** gratis mientras el repositorio sea público (ver la decisión de arriba).

## 2026-12-08 · App móvil base (Fase 1 · paso 7)

- **Decisión:** `apps/mobile` con Expo SDK 58 (React Native 0.88), Expo Router, NativeWind, i18next y los primeros componentes base. Por ahora abre en un catálogo de diseño (`/catalogo`) hasta que exista la Bienvenida (R1).
  - **Componentes:** `Screen`, `Section`, `Text`, `Button` (principal, suave, destructivo y enlace, con estado de carga), `MoneyText`, `Chip`, `StatusPill`, `Bubble`, `ListRow` y `WalletCard`. El resto llega con sus pantallas.
  - **Tema:** sigue al teléfono o se elige claro u oscuro. Los colores son variables (`--color-*`) que se cambian en la raíz con `vars()` de NativeWind; salen de `themeVariables()`, nuevo en `@billete/ui-tokens`. La preferencia todavía no se guarda: llega con Perfil › Ajustes (S6).
  - **Expo Go** para probar en el teléfono, en vez del _dev client_ que menciona el CLAUDE.md §15. Mientras no usemos un módulo nativo que Expo Go no trae, es lo más rápido. El _dev client_ (build con EAS) llega cuando haga falta.
- **Ajustes técnicos:**
  - **NativeWind 4.2.7 con Tailwind 3.4**, la versión estable. NativeWind 5 (Tailwind 4, como el panel) sigue en RC. El tema sale de los mismos tokens, así que la app y el panel se ven iguales.
  - **1 rem = 16 pt** (`inlineRem: 16`). NativeWind usa 14 por defecto: `min-h-11` daba 38,5 en vez de 44 y todo el espaciado quedaba un 12 % más chico que el mapa.
  - `tailwind.config.js` y no `.ts` (el CLAUDE.md §3.1 dice `.ts`): el preset de NativeWind 4 no trae tipos.
  - `react-native-css-interop` y `babel-preset-expo` van como dependencias directas: con pnpm, la app solo ve lo que declara.
  - `react-dom` 19.3.0 instalado porque Expo lo pide como dependencia; no entra en la app de Android ni de iOS. La app usa React 19.3.0 (el que fija Expo) y el panel 19.3.1: pnpm deja que convivan.
  - `@parcel/watcher` (lo usa Jest) sin script de instalación: solo compila si no hay binario, y Windows, macOS y Linux lo traen.
  - Tests con jest-expo y Testing Library 14 (su `render` es asíncrono).
- **Motivo:** ver el diseño en el teléfono desde ya, con la misma base que tendrán las pantallas.
- **Alternativas:**
  - NativeWind 5 RC, para usar Tailwind 4 como el panel. Se espera a que salga estable.
  - `StyleSheet` sin NativeWind. Descartado: el CLAUDE.md §2 eligió NativeWind.

## 2026-12-08 · API y panel mínimos (Fase 1 · paso 6)

- **Decisión:**
  - **API:** Hono 4.13 en Node, con `requestId`, logs (pino) que ocultan datos personales, cabeceras de seguridad, límite de 1 MB por petición y errores siempre como `{ error: { code, message } }`. Por ahora solo `GET /health`; las rutas de negocio llegan con cada fase.
    - Código de error nuevo: `PAYLOAD_TOO_LARGE` (413).
    - El cliente tipado (`AppType`) se exporta desde `@billete/api/app-type` y el panel ya lo usa.
  - **Panel:** Next.js 16.5.0 en el puerto 3001, con una pantalla de inicio (estado de la API) y `/catalogo` (paleta Luma en claro y oscuro, contrastes, tipografía, radios y tamaños).
    - El tema de Tailwind se genera desde `@billete/ui-tokens` y **reemplaza** la paleta por defecto: solo existen nuestros colores (`bg-surface`, `text-money`…), así nadie puede usar un hex suelto.
    - Los textos del panel también van en `locales/es/*.json`.
    - Lint con las reglas de Next, de hooks de React y de accesibilidad (`jsx-a11y`).
  - **Worker:** se pospone hasta que haya jobs (fase 2 en adelante).
- **Motivo:** tener la base corriendo y algo que **ver** desde ya, sin adelantar lógica de negocio.
- **Versiones:**
  - Hono 5 y Next 16.5.1 salieron el mismo día; se usan Hono 4.13 y Next 16.5.0 (regla de pnpm de no instalar versiones recién publicadas).
  - `eslint-plugin-jsx-a11y` todavía no declara soporte para ESLint 10 (pnpm avisa), pero funciona; se revisa cuando publiquen la versión nueva.
- **Alternativas:** un panel con una librería de componentes (shadcn/ui, MUI). Se descartó: el CLAUDE.md pide componentes propios con los mismos tokens que la app.

## 2026-12-07 · En EE. UU., por ahora solo PayPal

- **Decisión:** en Estados Unidos se ofrece solo PayPal. La fila de Binance para US queda en la base, **apagada** (`country_payout_methods.enabled = false`); se activa desde el panel si cambia.
- **Motivo:** Binance.com no atiende a residentes de EE. UU.
- **Alternativas:** buscar otro método para EE. UU. más adelante.

## 2026-12-07 · Esquema de la base de datos (Fase 1 · paso 5)

- **Decisión:** `packages/db` con Drizzle 0.45 (la estable; la 1.0 sigue en RC) y 35 tablas. El detalle está en `docs/modelo-datos.md`. Lo que agrega o precisa respecto del CLAUDE.md §8:
  - **Tablas nuevas:**
    - `campaign_slot_alerts` («Avísame si se abren lugares»);
    - `fraud_rules` (§10.1 la nombra) y `fraud_score_bands` (los umbrales 40 y 70, editables);
    - `ledger_accounts.owner_type = campaign`.
  - **Ledger:**
    - cuenta del sistema `external`, la contrapartida del dinero que entra (marcas) y sale (retiros completados);
    - tipos `campaign_funding`, `earning_reversal` (vistas sospechosas que no se pagan) y `payout_settlement` (el proveedor confirmó).
    - Sin ellos, el presupuesto de las marcas y los retiros completados no tienen contra qué asentarse.
  - **Columnas nuevas:**
    - `submissions`: título, portada, descripción, duración y fecha del video, que salen de la API de TikTok (S4 muestra título y miniatura; §10.1 compara duración y descripción);
    - `payout_accounts.destination_masked` («m•••@gmail.com», para mostrar sin descifrar) y `archived_at`;
    - `social_accounts.follower_count`.
  - **Nombres:**
    - `campaign_rules.order` se llama `sort_order`, porque `order` es palabra reservada de SQL;
    - `users` trae los campos que pide Better Auth (`email`, `email_verified`, `image`, `phone_verified`). Sus tablas propias llegan en la Fase 2.
  - **Ajustes de notificaciones:** por defecto todo encendido menos «Novedades», como en el mapa (S6g).
  - **Locale de EE. UU.:** `es-US`, porque la app es en español.
- **Controles del dinero dentro de la base** (aprobado por el equipo):
  - cada transacción del ledger tiene al menos dos entradas y suman 0 (trigger diferido, al confirmar);
  - el ledger no se edita ni se borra.
- **Supabase:** RLS en todas las tablas sin políticas, más una migración que quita los permisos a `anon` y `authenticated`.
- **Tests:** con PGlite (Postgres en memoria), sin depender de Supabase.
- **Motivo:** CLAUDE.md §0.2 (el dinero es sagrado), §8 y §13. Las reglas que nunca deben romperse quedan también en la base, por si un error de código se escapa.
- **Alternativas:**
  - Validar solo en el servicio, sin triggers.
  - Un esquema propio en vez de `public` para esconder las tablas de la API REST de Supabase. Se descartó porque RLS más quitar permisos es suficiente y más simple.
  - Tests contra un Postgres en Docker.

## 2026-12-07 · Contraste AA en modo claro: cuatro colores más oscuros

- **Decisión:** en la paleta Luma clara se oscurecen cuatro colores, con el mismo tono, para que todo texto llegue a 4,5:1 (AA). El modo oscuro ya pasaba y no cambia. El CLAUDE.md §5 ya tiene los valores nuevos.

  | Token                         | Mapa                 | Ahora                | Contraste antes → ahora                              |
  | ----------------------------- | -------------------- | -------------------- | ---------------------------------------------------- |
  | `text2` (texto secundario)    | `rgba(30,30,30,.56)` | `rgba(30,30,30,.64)` | 3,78–3,90 → 4,84–5,02 (4,52 sobre la pestaña activa) |
  | `money`                       | `#3F8A5E`            | `#326D4A`            | 3,80–4,19 → 5,56–6,14; sobre su ficha 3,10 → 4,54    |
  | `pending` (texto «en camino») | `#9A6F12`            | `#876110`            | 3,66 → 4,54 sobre `pendingSoft`                      |
  | `danger`                      | `#B4433F`            | `#AE413D`            | 4,30 → 4,52 sobre `dangerSoft`; 5,80 sobre blanco    |

- **El verde es provisional:** se eligió la versión que pasa también sobre la ficha «+$4.20 esta semana» (un poco más apagada). Se puede volver a `#397C54` (pasa en los fondos, no en la ficha) cuando se vea en el teléfono.
- **Motivo:** CLAUDE.md §0.8 y §5 (contraste AA). El público incluye personas mayores y teléfonos de gama media con poco brillo.
- **Control:** los tests de `packages/ui-tokens` revisan cada par de texto y fondo en los dos modos; si alguien cambia un color y baja de 4,5:1, fallan.
- **Alternativas:** dejar los colores del mapa (no cumplen AA). Un verde intermedio `#397C54`.

## 2026-12-07 · Tokens de diseño medidos de las capturas del mapa

- **Decisión:** `packages/ui-tokens` tiene la paleta Luma tal como está aprobada (CLAUDE.md §5) más los tonos que el mapa agrega (pasteles de la tarjeta, barra de pestañas, ficha EMV, punto de notificación). Tipografía, espacios, radios y tamaños salen de **medir las capturas a 3×** (±1 pt): margen de pantalla 16, botón 56, campo 54, casilla del código 58, radio de tarjeta 24, escala de letra de 42 a 12 pt.
- **Derivados** (el mapa no los da): `moneySoft` y `pendingSoft` en oscuro siguen el patrón de `dangerSoft` oscuro (el color al 14 %).
- **Ajuste al mapa:** el selector «Sí / No» de R2 mide ~39 pt; se construye con 44 pt mínimo (§0.8).
- **Variables CSS:** `--color-bg`, `--color-card-base`, `--color-text-2`… generadas desde los mismos tokens para el panel.
- **Motivo:** el mapa es el diseño final (confirmado por el equipo) y no hay otros archivos del prototipo con los valores exactos; medir evita inventarlos.
- **Alternativas:** usar la escala de iOS tal cual (difiere en el monto grande, los montos de fila y los botones).

## 2026-12-07 · Mínimo de retiro: $10 (provisional)

- **Decisión:** se usa el valor del CLAUDE.md: **$10** (`min_payout_cents = 1000`), guardado en la base de datos y no en el código. **Ningún texto lleva el monto escrito**: «Podrás retirar cuando tengas $X o más», «Te faltan $X para retirar» y los recorridos A4 y P4 usan lo que devuelve la API (`min_payout_cents`, y el faltante ya calculado).
- **Motivo:** el CLAUDE.md es posterior al mapa. Y si el mínimo cambia, no hay que publicar una nueva versión de la app.
- **Alternativas:** los $5 del mapa. Queda abierto qué botones rápidos muestra S5b (pregunta #1).

## 2026-12-07 · Código de entrada de 6 dígitos

- **Decisión:** el código tiene **6 dígitos** (CLAUDE.md §7). `OtpInput` usa 6 casillas, no las 4 del mapa, con el mismo estilo: casillas blancas y la activa con borde de acción.
- **Motivo:** con 5 intentos máximos, 6 dígitos dan 1 en 200.000 de acertar al azar; 4 dígitos dan 1 en 2.000.
- **Alternativas:** 4 dígitos, como en el mapa.

## 2026-12-07 · La persona elige WhatsApp o SMS (no es un plan B)

- **Decisión:** las dos opciones se ven siempre y valen lo mismo. Ninguna es el respaldo de la otra.
- **Propuesta de diseño:** usa el mismo patrón que «Sí, vivo aquí / No, cambiar» de R2. Va en R2, R2b, S0c, S0d y R2e, debajo de «Tu teléfono».
  - Título «Recibir el código por:» y **dos botones iguales, lado a lado**: «WhatsApp» y «SMS», cada uno con su icono SVG. Con letra grande se apilan (`flexWrap`).
  - Al tocar uno se manda el código **por ese canal**. Ese botón muestra ✓ y aparecen las 6 casillas con «Te lo mandamos por WhatsApp al +58 412 555 0134».
  - «Mandar el código otra vez» se reemplaza por los mismos dos botones: se apagan 30 s, con la cuenta regresiva «Puedes pedir otro en 0:25», y después se puede pedir el código por cualquiera de los dos canales.
  - La acción principal sigue siendo «Continuar» o «Entrar», que queda apagada hasta escribir el código.
  - Se muestra para aprobar cuando se construya la Fase 2.
- **Motivo:** el CLAUDE.md §7 y el pedido del equipo. En VE mucha gente usa más WhatsApp que SMS, y viceversa.
- **Alternativas:** WhatsApp por defecto con SMS de respaldo (descartada por el equipo).

## 2026-12-07 · Verde = solo dinero (se ajusta el mapa)

- **Decisión:** el verde (`money`) se usa **solo para dinero**: montos, «+$», «Te pagamos» y la barra «Te faltan $X para retirar». Lo que el mapa pinta de verde sin ser dinero cambia así:
  - **Paso hecho** en «Tu siguiente paso» (Elige ✓): ✓ sobre un círculo lila suave (`action` con poca opacidad). Se distingue del paso actual (círculo `action` lleno con el número) y del siguiente (gris).
  - **Reglas ✓ de S3** y de los recorridos: ✓ en color `action`. Las ✕ siguen en `danger`.
  - **«Estás dentro ✓»** (S4): color `link`.
- **Motivo:** CLAUDE.md §5. Si el verde solo significa dinero, nadie confunde «hecho» con «ganaste».
- **Alternativas:** respetar el verde del mapa.

## 2026-12-07 · El mapa «Billete Simple · Mapa» es la fuente de verdad del diseño

- **Decisión:** el diseño vive en `docs/diseno/` (sin «ñ»). Manda el mapa de 82 pantallas. «Billete Simple.html/.md» (comparativa de 5 pantallas) queda solo como referencia.
- **Motivo:** el mapa es la versión completa y más nueva. La comparativa usa `#BILLETE` y el video en S3, y el mapa los reemplazó. La «ñ» en la ruta da problemas en Windows, git y CI.
- **Alternativas:** mantener `diseño/` en la raíz.

## 2026-12-07 · Pantallas del mapa extraídas con un script

- **Decisión:** `pnpm design:extract` (en `scripts/extract-design.mjs`) saca las 82 capturas a `docs/diseno/pantallas/` (ignorada en git) y genera `docs/diseno/indice.md` (versionado).
- **Motivo:** el HTML pesa 11 MB y tiene las imágenes incrustadas. Así se puede consultar cada pantalla y buscar en las notas sin abrirlo.
- **Alternativas:** versionar las capturas sueltas (duplica 11 MB en git).

## 2026-12-07 · Node 24 LTS

- **Decisión:** `.nvmrc` = `24`, y en el `package.json` raíz `engines.node` = `>=24.11.0 <25`.
- **Motivo:** es la versión instalada y tiene soporte LTS hasta abril de 2028.
- **Alternativas:** Node 26.

## 2026-12-07 · pnpm 12, sin saltarse la espera de versiones nuevas

- **Decisión:** `packageManager: pnpm@12.26.0`, instalado con `npm i -g pnpm` (en Windows, `corepack enable` pide administrador). Se respeta `minimumReleaseAge`, que no instala versiones recién publicadas: **no se agregan excepciones**. Si una versión es demasiado nueva, se usa la anterior (ej. typescript-eslint 8.74 en vez de 8.75).
- **Scripts de instalación:** pnpm 12 los bloquea por defecto. Solo se permiten los de `esbuild` (`allowBuilds` en `pnpm-workspace.yaml`), que lo necesitan drizzle-kit y tsx.
- **Motivo:** protege contra paquetes comprometidos que se publican y se retiran a las pocas horas.
- **Alternativas:** corepack. Aceptar las excepciones que pnpm agrega solo.

## 2026-12-07 · TypeScript 6.0, no 7

- **Decisión:** `typescript ~6.0.3` en todo el repo.
- **Motivo:** typescript-eslint 8.x solo admite TypeScript menor que 6.1. La 7 (compilador nativo) todavía no la admite.
- **Alternativas:** TypeScript 7 sin lint con tipos. Revisar cuando typescript-eslint la admita.

## 2026-12-07 · Paquetes internos sin build

- **Decisión:** los paquetes de `packages/` exportan TypeScript fuente; cada app los compila con su herramienta (Metro, Next con `transpilePackages`, esbuild o tsup en la API). En Turborepo se usa la tarea `transit` para que lint, typecheck y test se invaliden cuando cambia una dependencia.
- **Motivo:** menos pasos de build y ningún `dist/` desactualizado durante el desarrollo.
- **Alternativas:** compilar cada paquete con tsup.

## 2026-12-07 · Lint estricto con reglas que usan tipos

- **Decisión:** se usa `recommendedTypeChecked` de typescript-eslint, más `no-floating-promises`, `switch-exhaustiveness-check`, `consistent-type-imports` y `no-explicit-any`. Cada paquete corre `eslint --max-warnings 0`.
- **Motivo:** una promesa sin `await` en un flujo de dinero es un error silencioso, y un `switch` incompleto sobre estados deja casos sin manejar.
- **Alternativas:** el preset sin tipos (más rápido, detecta menos).

## 2026-12-07 · Finales de línea LF

- **Decisión:** `.gitattributes` con `eol=lf` y `.editorconfig`.
- **Motivo:** se desarrolla en Windows; sin esto, git mezcla CRLF y LF y los diffs se llenan de ruido.
- **Alternativas:** `core.autocrlf` en cada máquina.

## 2026-12-07 · Proyectos nativos no versionados

- **Decisión:** `apps/mobile/ios` y `apps/mobile/android` quedan fuera de git. Se generan con EAS Build o `expo prebuild`.
- **Motivo:** con EAS Build, la configuración nativa sale de `app.config.ts` y los plugins. Versionarla duplica la fuente de verdad.
- **Alternativas:** versionar las carpetas nativas (bare workflow).
