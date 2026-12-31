# Registro de decisiones

Formato: **fecha · decisión · motivo · alternativas**. Lo más nuevo, arriba.
Las decisiones de arranque (paleta, países, hosting, valores iniciales…) están en el CLAUDE.md §17.

---

## Preguntas abiertas

Diferencias entre el mapa «Billete Simple · Mapa» y el CLAUDE.md, o cosas que ninguno de los dos define. Mientras no se respondan, **no se construye esa parte**.

| #   | Tema                                     | Qué dice el mapa                                                                                          | Qué dice el CLAUDE.md                                                     | Afecta                                                                                                                                                                                                                                                                           |
| --- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Botones rápidos del retiro**           | S5b: $5 / $10 / Todo                                                                                      | Mínimo de $10 (ya decidido, ver abajo): el botón de $5 no puede existir   | Fase 7. ¿Qué montos rápidos se muestran? Propuesta: los devuelve la API según el mínimo y el saldo.                                                                                                                                                                              |
| 5   | **Respuestas «por mensaje»**             | S7a: «Te respondemos por mensaje al +58…»; S2c: «Te avisamos con un mensaje»                              | Soporte y avisos dentro de la app (`conversations`, `notifications`)      | Fase 8: ¿WhatsApp/SMS (cuesta por mensaje y depende del proveedor pendiente) o notificación?                                                                                                                                                                                     |
| 6   | **Borrar la cuenta con saldo**           | S6e: «Si borras la cuenta, ese dinero se pierde»                                                          | Solo «avisa si hay saldo» (§13)                                           | Fase 9. Es una regla legal y de negocio: consultar con abogado o contador.                                                                                                                                                                                                       |
| 7   | **Comisión de Binance ($0.50)**          | «Retirar $22.50» con «$0.50» en Binance                                                                   | Valor tomado del diseño (§17), pero no dice si se descuenta o se suma     | Fase 7 · `TODO(negocio)`. La API la **descuenta** del monto (provisional, 2026-12-12): con «Todo» se puede retirar todo el saldo.                                                                                                                                                |
| 8   | **Textos de estados que faltan**         | «En revisión · menos de 1 hora», «Contando vistas», «Te pagamos», «No se aceptó», «Lo revisamos otra vez» | Solo 4 textos (§9)                                                        | Fase 4. Hay una propuesta en `docs/estados.md`.                                                                                                                                                                                                                                  |
| 9   | **Apelación aceptada**                   | «Cuenta las vistas desde el día que lo subiste»                                                           | —                                                                         | Fase 8: ¿el día en que se publicó en TikTok o el día en que se envió a Billete?                                                                                                                                                                                                  |
| 10  | **Tamaño de letra propio**               | Normal / Grande / Muy grande (S6h). S1·A+ muestra el texto un 30 % más grande.                            | Respetar el tamaño del sistema                                            | Fase 9: faltan los multiplicadores de cada opción.                                                                                                                                                                                                                               |
| 11  | **Calculadora de S3**                    | «Si tu video llega a 10.000… ganas $20.00»                                                                | La app no calcula dinero (§3, §16)                                        | Fase 3. Se aplicó la propuesta el 2026-12-12 (`earningExamples` en el detalle); falta el OK del equipo.                                                                                                                                                                          |
| 15  | **Volver a pedir acceso tras un «no»**   | —                                                                                                         | —                                                                         | Fase 3. Hoy, tras un rechazo solo se entra con código (`ACCESS_REJECTED`). ¿Se puede volver a pedir pasado un tiempo? ¿Cuánto?                                                                                                                                                   |
| 16  | **Requisitos al tomar un trabajo**       | S2b: «Tener 1.000 seguidores o más · ya lo cumples»                                                       | `min_followers` (§8), sin decir cuándo se exige                           | Fase 4. Hoy la API solo informa si se cumplen; no bloquea «Quiero este trabajo» ni «Pedir acceso». ¿Se exige al tomarlo o al subir el video?                                                                                                                                     |
| 14  | **Identificador en las tiendas**         | —                                                                                                         | —                                                                         | Antes de la primera build con EAS: `ios.bundleIdentifier` y `android.package` no se cambian nunca más. Propuesta: `app.billete`.                                                                                                                                                 |
| 17  | **«+$X esta semana»**                    | S5: «+$4.20 esta semana» junto a «Tu dinero»                                                              | —                                                                         | Fase 6. La API suma lo que pasó a «Tu dinero» por videos en los **últimos 7 días** (provisional). ¿Semana del calendario? ¿Cuenta lo que sigue en camino?                                                                                                                        |
| 18  | **Plazo máximo de un retiro**            | S5·→: «Puede tardar 1 o 2 días» y «A más tardar el jueves 17»                                             | —                                                                         | Fase 7. La API usa 48 h para PayPal y 1 h para Binance («llega en minutos»), **provisional**, para `expectedBy`.                                                                                                                                                                 |
| 19  | **Documento y verificación (KYC)**       | S5a: «Número de cédula»                                                                                   | «Documento por país» (§12); no hay proveedor de verificación              | Fase 7. ¿Qué documento se pide en EE. UU. (hoy `national_id`, provisional)? ¿Qué proveedor verifica (hoy uno falso que acepta todo)?                                                                                                                                             |
| 20  | **Límites de retiro**                    | —                                                                                                         | Solo el mínimo de $10                                                     | Fase 7. ¿Máximo por retiro, por día o por mes? ¿Un solo retiro en camino a la vez? Hoy no hay ninguno.                                                                                                                                                                           |
| 21  | **Cuándo se gana el pago por video**     | «$5 por cada video»                                                                                       | `pay_model = per_video` (§8), sin decir cuándo se asienta                 | Fase 4. La API asienta la tarifa en «en camino» al **aceptar** el video (`earning_accrual`, provisional) y pasaría a «Tu dinero» al cerrar la ventana, como los de vistas. ¿Es así? ¿Se paga aunque no tenga vistas?                                                             |
| 22  | **Revisión automática del link**         | S4a: «No es una revisión automática»                                                                      | §10.1: el link se cruza con la cuenta y se miran fecha, hashtag y mención | Fase 4. Hoy la API rechaza al enviar si el video no es de su cuenta o si se publicó **antes de tomar el trabajo**; el hashtag y la mención los mira la persona del equipo. ¿Se rechaza también solo si falta el hashtag en la descripción?                                       |
| 23  | **Desconectar una red con videos**       | S6c: «Si desconectas tu TikTok, dejamos de contar las vistas de tus videos y no podrás cobrar por ellos»  | —                                                                         | Fase 4. Hoy desconectar solo borra los tokens; los videos quedan como están. ¿Se pierde lo que estaba «en camino»? ¿Se avisa o se impide si hay videos contando vistas?                                                                                                          |
| 24  | **Límite de videos por trabajo**         | —                                                                                                         | —                                                                         | Fase 4. Hoy no hay límite de videos por persona y trabajo (ni por día). ¿Hace falta uno?                                                                                                                                                                                         |
| 25  | **Instagram desde el lanzamiento**       | S4b: «Conecta tu TikTok o Instagram»                                                                      | §10.1: Instagram «más adelante», solo cuentas profesionales               | Fase 4. Hoy se puede conectar Instagram y enviar sus links (proveedor falso). ¿Se apaga Instagram hasta tener su API, o se acepta y se revisa a mano?                                                                                                                            |
| 26  | **Qué apagan los interruptores de S6g**  | «Elige qué te avisamos» y «Avisos en tu teléfono»                                                         | §10: «push + fila en notifications, respetando las preferencias»          | Fase 8. Hoy (provisional) solo apagan el **push**; la lista S8 guarda todo. ¿También se quitan de la lista?                                                                                                                                                                      |
| 27  | **Dinero que queda al borrar la cuenta** | S6e: «Si borras la cuenta, ese dinero se pierde»                                                          | —                                                                         | Fase 9 (sigue de #6). Hoy el ledger no se toca: el dinero queda asentado a nombre de la cuenta anonimizada. ¿Vuelve a la marca, se paga por soporte, se pierde?                                                                                                                  |
| 28  | **Qué se guarda tras borrar la cuenta**  | S6e: «Borramos tus datos y tu cédula»                                                                     | §10 `accounts.delete`: «respetando lo que exija la ley guardar»           | Fase 9 · legal. Hoy, si ya cobró alguna vez, «Tus datos» se guardan cifrados (PROVISIONAL); los videos y los retiros se quedan. ¿Cuánto tiempo y qué exactamente?                                                                                                                |
| 29  | **Leer la respuesta de «Escríbenos»**    | S7b: «También verás la respuesta en Avisos»; S7a: número para responder                                   | —                                                                         | Hecha el 2026-12-28 (Diego): `/ayuda/mensajes/:id` con aspecto de chat y «Tus mensajes» en Ayuda (ver su entrada). El campo del número de S7a no se guarda (ligado a #5).                                                                                                        |
| 30  | **Textos del push**                      | —                                                                                                         | Expo Push (§2)                                                            | Fase 8. Expo pide el título y el texto ya escritos: ¿se copian al servidor los de `notifications.json` o se escriben otros más cortos?                                                                                                                                           |
| 31  | **Plazo de respuesta de la marca**       | S2c: «Te avisamos con un mensaje en 1 o 2 días»                                                           | —                                                                         | Fase 3/5. ¿La marca tiene un plazo para decidir? Hoy S2c dice «Te avisamos cuando decida», sin plazo ni canal (el canal es la #5).                                                                                                                                               |
| 32  | **Nombre en el saludo de Inicio**        | S1: «Hola, María»                                                                                         | —                                                                         | Fase 3. La app aún no tiene de dónde leer el nombre (no hay `GET /v1/me`). Hoy dice «Hola». ¿Se añade el nombre a una ruta `me` o a la sesión?                                                                                                                                   |
| 36  | **«Ganaste $X en Billete»**              | S6: «Ganaste $124.80 en Billete» bajo el nombre                                                           | —                                                                         | Fase 9. ¿Qué suma: todo lo que pasó a «Tu dinero», también lo retirado, también lo en camino? Hoy la API suma lo que pasó a «Tu dinero» por videos (también lo ya retirado); la app no lo muestra con $0.                                                                        |
| 37  | **Escríbenos sin sesión**                | R2d «No tengo ninguno de los dos» → S7a                                                                   | —                                                                         | Fase 8. `POST /v1/me/conversations` pide sesión, así que quien cambió de número y no puede entrar (R2d) no puede escribir: la app le pide entrar. ¿Hace falta una ruta sin sesión para recuperar la cuenta? Si sí, con qué límite anti-abuso y qué número guarda para responder. |
| 38  | **Cambiar el teléfono desde Mis datos**  | S6a: «Tu teléfono» parece editable                                                                        | §13: lo sensible pide código                                              | Fase 9. ¿Se cambia desde Mis datos con código al número nuevo (como R2e)? Hoy es solo lectura y remite a Escríbenos.                                                                                                                                                             |
| 39  | **Corregir «Tus datos» de cobro**        | S6a: nombre completo, cédula, ciudad y dirección editables                                                | KYC cifrado, la API no devuelve la dirección ni el documento              | Fase 7. ¿Se pueden corregir después del primer retiro? ¿Se vuelven a verificar? ¿Piden código como la cuenta de cobro? Hoy es solo lectura (enmascarado).                                                                                                                        |
| 41  | **«Contamos tus vistas durante 7 días»** | S5·0: texto fijo con 7 días                                                                               | La ventana es por campaña (`view_window_days`; 7 por defecto, §17)        | Fase 6. La app lo deja fijo (PROVISIONAL). Si una campaña usa otra ventana, ¿se cambia el texto («unos días») o lo manda la API?                                                                                                                                                 |
| 42  | **Avisar si el retiro no llega**         | S5·→: «¿Pasaron más de 2 días? Escríbenos»                                                                | —                                                                         | Fase 7. Con Binance (1 h) «2 días» no encaja: la app dice «¿No llegó para el {fecha de `expectedBy`}? Escríbenos». ¿Vale así?                                                                                                                                                    |
| 46  | **Casillas y pistas de S4a**             | S4a: «Es un video vertical», «Tiene el hashtag #WarzoneClips»; S4a·!!: una pista distinta por regla       | `campaign_rules`: solo `text` y `kind` (§8)                               | Fase 4. Hoy la casilla usa el texto de la regla («No uses música con derechos de autor.») y una pista igual para todas. ¿Se añade a cada regla un texto corto para confirmar y su pista («grábalo de pie»)?                                                                      |

Las preguntas 2 (largo del código), 3 (canal del código), 4 (verde fuera del dinero), 12 (contraste en modo claro) y 13 (Binance en EE. UU.) se resolvieron el 2026-12-07: ver las decisiones de abajo.

**Se resuelve con datos, no hace falta decidir:**

- Los países del selector R2f (el mapa muestra 8 de LATAM; el lanzamiento es VE + EE. UU.) salen de `countries.enabled`.
- «Cédula» depende del país (§12).
- «TikTok, Reels o Shorts» es texto de la campaña: en los seeds va «TikTok o Instagram».

---

## 2026-12-31 · Revisión de la app, bloque 1: datos al día y navegación

- **Decisión — datos al día:** TanStack Query escucha si la app vuelve del segundo plano (`focusManager` + `AppState`) y si vuelve la red (`onlineManager` + NetInfo), con `networkMode: 'always'` para que una petición sin red falle y enseñe X1 en vez de quedarse «cargando». Las pantallas con datos se pueden **deslizar para recargar** (`Screen refreshable`, también la lista de Trabajos). El retiro en camino, la campana y los dos chats se ponen al día solos mientras se ven (60 s / 60 s / 15 s). **Motivo:** antes, lo que cargaba una pantalla no cambiaba hasta cerrar la app. **Alternativas:** push en tiempo real (llega con las notificaciones de verdad).
- **Decisión — caché guardada en el teléfono (Diego, 2026-12-31: «Sí, guardarlo»):** `PersistQueryClientProvider` + AsyncStorage (`billete.cache`), 24 h. Solo una **lista blanca**: trabajos, países, saldo/movimientos/en camino/retiros, notificaciones y lo de Publicar. **Nunca** identidad (KYC), cuentas de cobro, perfil, redes ni chats. Se borra al cambiar de sesión (salir, otra cuenta o 401). **Motivo:** conexión irregular (CLAUDE.md §1, §2 «caché persistida»): con la franja X3 se ve lo último cargado. **Alternativas:** MMKV (no funciona en Expo Go); no guardar nada.
- **Decisión — una sola caché por dato:** Inicio usa el saldo de Mi dinero y Perfil usa «Tus datos» de Mi dinero (`useBalance`, `useKyc` de `features/dinero`). **Motivo:** antes había dos copias que podían decir cosas distintas.
- **Decisión — demo solo a propósito:** la app entra en modo demo sin `EXPO_PUBLIC_API_URL` **solo** en desarrollo o con `EXPO_PUBLIC_DEMO=1` (lo usa la vista previa web). Una app publicada sin dirección de la API enseña «Esta versión no funciona» (`BlockedBuild`). **Motivo:** una build mal configurada no puede enseñar datos inventados como si fueran reales. (No se tocó `.env.example`: se documenta aquí.)
- **Decisión — cliente de API más robusto:** una respuesta tardía de una sesión anterior no renueva ni borra la sesión actual; el HTML de un proxy o de una wifi con página de acceso da `SERVICE_UNAVAILABLE`/`INTERNAL_ERROR` en vez de un fallo raro; una respuesta que no encaja con el esquema es un `ApiError`.
- **Decisión — pantallas de la cuenta protegidas:** `app/_layout` envuelve las rutas con sesión en `Stack.Protected`. Al cerrar sesión, borrar la cuenta o caducar la sesión, Expo Router las quita todas y queda **solo** la Bienvenida (`useCollapseStackOnSignOut` quita la copia que dejaba debajo). Mientras se lee la sesión guardada, la Bienvenida no asoma. **Alternativas:** `dismissAll` + `replace('/')` en cada salida (lo de antes: dejaba Inicio escondida debajo). Con la sesión caducada se vuelve a la Bienvenida, no a «Entrar» con `returnTo` (pendiente si hace falta).
- **Decisión — S4b como hoja:** «Conecta tus redes» pasa de `perfil/redes/conectar` a `redes/conectar`, porque `perfil/` tiene su propia pila y allí la hoja no se registraba (se abría como pantalla normal). CLAUDE.md §6 actualizado.
- **Decisión — pestañas sin «Atrás»:** Mi dinero y Ayuda ya no enseñan flecha; las cuatro pestañas llevan arriba a la derecha el mismo botón de Perfil (silueta sobre lila), como en el mapa. Pasa a `src/ui/ProfileButton`.
- **Decisión — navegación sin copias:** el recorrido «Cómo se hace» desde S3 vuelve a esa misma pantalla (`aqui=1`) en vez de abrir otra encima; terminar o saltar un recorrido deja la pestaña sola (sin R3 debajo); «Ver otros trabajos»/«Ver el trabajo» tras pedir acceso y las salidas de S5c usan `dismissTo`; «Completar tus datos» desde S5b usa `replace`; Inicio cambia de pestaña con `navigate`. Durante un recorrido no se puede deslizar para volver. La app va solo en vertical. Lo comprueba `src/app-navigation.test.tsx` con las rutas reales.
- **Decisión — «hoy/ayer» al día:** Mi dinero y el retiro en camino calculan «hoy» al volver a la pantalla o al llegar datos (`useScreenNow`), no solo al abrirla.

---

## 2026-12-28 · Recorridos guiados (A1–A4, L1–L3, P1–P4, R1–R3, T1–T4) con `CoachMark`

- **Decisión:** los 5 recorridos del mapa van **sobre las pantallas reales**, como dice el CLAUDE.md (§6): un velo oscurece la pantalla, deja un hueco con un aro claro sobre el elemento del paso y pone al lado la burbuja «Recorrido · 1 de 4» con el nombre del recorrido, el título, el texto, los puntos, «Paso anterior», «Siguiente» (o «Empezar» / «Entendido» en el último) y «Saltar». Colores Luma (el mapa usa el azul antiguo).
- **Cómo funciona:**
  - `lib/tours.ts` dice qué pasos tiene cada recorrido, en qué pantalla va cada uno y qué elemento señala. Las pantallas marcan esos elementos con `<CoachMarkTarget id=…>` (`src/ui/CoachMark.tsx`).
  - `/recorrido/[id]` prepara el recorrido y se reemplaza por la pantalla del primer paso; «Siguiente» abre la pantalla del paso siguiente y «Paso anterior» vuelve a la anterior. Al terminar o saltar: «Así funciona» lleva a Inicio (A4 → S1 en el mapa), los de Ayuda vuelven a Ayuda y «Cómo se hace» se queda en el detalle.
  - La capa va **dentro de cada pantalla** (`Screen` y la lista de Trabajos), no en la raíz, para quedar también encima de la hoja de «Subir mi video» (L2, L3). Si el elemento está fuera de la vista, la pantalla se desplaza sola.
  - Qué trabajo se usa: «Cómo se hace» usa el trabajo desde el que se abre; los demás, el primero en el que la persona ya está (Mi trabajo y Subir) y, para «Mira cuánto ganarías», el primer trabajo abierto y público.
- **Sin cifras en el código:** «Cuando tengas $5 o más» (A4) y «Desde $5» (P4) del mapa dicen $5, pero el mínimo es $10 y lo da la API: el texto usa `minPayoutCents` del saldo. «$2 por cada 1.000 vistas» (T2) sale de la tarifa del trabajo y «las 3 reglas» (T3, L3), de sus reglas. Si el dato no llega, el paso usa un texto sin la cifra.
- **Mientras dura el recorrido no se puede tocar la pantalla** (solo la burbuja); la barra de pestañas queda bajo el mismo velo. Así nadie envía un video ni retira por error a mitad de un paso. El botón «Atrás» de Android hace de «Paso anterior» (o de «Saltar» en el primero).
- **Si el elemento no aparece** (otro estado: sin videos rechazados, sin trabajos, retiro en camino…), la burbuja sale abajo sin hueco a los 1,5 s: el recorrido nunca se queda colgado.
- **Entradas nuevas:** R3 «Haz el recorrido»; S3 «1. Cómo se hace · Haz el recorrido de este trabajo» (las secciones pasan a 2. Cuánto te pagan y 3. Las reglas, como en el mapa); S4 «¿Cómo se hace? Haz el recorrido» bajo «Subir mi video». Las 4 preguntas de Ayuda ya abren su recorrido (antes, una pantalla provisional).
- **Textos que no da el mapa** (propuestos con el mismo tono): T1 «Aquí te contamos qué video pide este trabajo y con qué material se hace» (el del mapa es el de Warzone; cada trabajo tiene el suyo) y T2 «Te pagan {tarifa}. Mira aquí cuánto ganarías con tu video» (el del mapa pide tocar un número, y el pago por video no tiene calculadora). El nombre de T es «Cómo se hace este trabajo» (el mapa pone el del trabajo).
- **De paso:** token de color nuevo `scrim` (el velo) en `@billete/ui-tokens`, porque ningún componente puede usar un color suelto. La flecha de desarrollador tiene los 18 pasos (los de «Video no aceptado» como NA1–NA3, para no chocar con R1–R3 de la entrada) y corta el recorrido al saltar de pantalla.
- **Alternativas:** pantallas aparte con capturas fijas (fácil, pero se quedan viejas en cuanto cambia una pantalla y no enseñan la app de la persona); una capa única en la raíz (quedaría debajo de las hojas modales); dejar tocar el elemento señalado (en L3 o A4 haría un envío o un retiro de verdad).
- **Pendiente:** el enlace al recorrido «Copiar el link» desde S4a·! (link no válido, dentro de la hoja); recordar si la persona ya hizo un recorrido (hoy no se guarda); probarlo con letra muy grande en un teléfono pequeño.

## 2026-12-28 · Retiro en camino (S5·→) y retiro que no llegó (S5·!) en la demo

- **Qué faltaba:** las dos pantallas existían, pero en la demo el retiro de María ya había llegado, así que no se podían ver; y el detalle del retiro (`GET /v1/payouts/:id`) no estaba en la foto: tocar «Retiraste a PayPal» en Mi dinero o en Cómo cobro daba error.
- **Decisión:** la foto suma el detalle de cada retiro de María y dos **escenarios** hechos por la API de verdad, repitiendo su cobro con el proveedor falso en otro estado: `payout_in_flight` (PayPal lo procesa: $12.50 disponibles y el seguimiento en Mi dinero) y `payout_failed` (PayPal no encontró el correo: la API lo devuelve, $22.50 disponibles y «Tu retiro no llegó · Corregir mi correo»). Solo se guardan las claves que cambian (`SCENARIO <nombre> GET …`). Nada inventado a mano: el estado, el ledger y el aviso los calcula la API.
- **Cómo se ven:** la flecha de desarrollador tiene S5·→ y S5·!; abren Mi dinero con el escenario puesto (en el mapa, RT1 y RT2 son Mi dinero con la tarjeta del retiro). Al saltar a otra pantalla con la flecha, se vuelve a la foto normal. Son páginas solo de desarrollo (`app/dev/`), que se quitan antes de publicar.
- **De paso:**
  - En «Tu retiro no llegó», el importe devuelto va en verde (es dinero, CLAUDE.md §5), como en el mapa.
  - En el script de la foto, la cuenta de cobro de María se fecha con el reloj de la demo. Con la hora real parecía creada después del retiro devuelto y la API daba el correo por corregido (sin aviso). La foto normal no cambia.
- **Alternativas:** escribir a mano en la app un retiro «en camino» y otro «fallido» (datos inventados que se pueden desalinear de la API); que María tuviera de verdad varios retiros en su historial (cambiaría su saldo y sus movimientos de siempre).

## 2026-12-28 · Respuesta de «Escríbenos» y «Tus mensajes» (pregunta #29)

- **Decisión (Diego: «como el chat del admin»):** `/ayuda/mensajes/:id` se ve como S4g: lo que escribió la persona a la derecha, la respuesta del «Equipo de Billete» a la izquierda y una caja abajo para contestar en la misma conversación (`POST /v1/me/conversations/:id/messages`, con `Idempotency-Key`). Arriba, «Sobre: Mi video» con el tema que eligió en S7a. Se abre desde la notificación «Te respondimos».
- **Cerrada:** si el equipo terminó la conversación no hay caja; sale «Esta conversación terminó» con «Escribir otra vez» (S7a, conversación nueva). Si se cierra mientras escribe, la API responde `CONVERSATION_CLOSED`: se ve el aviso y la pantalla pasa a cerrada.
- **Decisión (Diego: «sí, lista en Ayuda»):** S7 tiene «Tus mensajes» encima de «¿No encuentras tu respuesta?», con las conversaciones de «Escríbenos» (`GET /v1/me/conversations?type=support`): tema, fecha, el último mensaje en dos líneas y su estado («Te respondimos», «Esperando respuesta» o «Terminada»; el estado es texto, no solo color). Solo con sesión y si hay alguna; si la lista no carga, no se muestra (no tapa la Ayuda). Muestra la primera página (20).
- **Piezas:** la cabecera, la lista y la caja del chat salen de S4g a `publicar/components/ChatThread.tsx` y Ayuda las usa por `publicar/index.ts`. La foto de demo suma `GET /v1/me/conversations?type=support`; en demo, escribir desde S7a o contestar actualiza la lista y los mensajes.
- **Arreglos de paso** (salieron en la vista previa): en el chat, un mensaje largo no saltaba de línea y se salía por la derecha (también en S4g); `IconButton` ponía `bg-surface` además del fondo pedido y ganaba el blanco (el botón de enviar quedaba casi invisible; ahora el gris de las cabeceras y hojas y el lila del perfil salen como se pidieron). En la foto de demo, las fechas del seed posteriores a la hora real (el fin de «[Marca de moda]») se movían cada vez que se generaba: ahora solo se fijan las fechas creadas mientras corre el script.
- **Alternativas:** una «carta» con «Tu mensaje» y «Te respondimos» y un botón «Responder» (más distinta del resto de la app); solo desde la notificación (si se pierde, no hay forma de volver a leerla).

## 2026-12-28 · X1 «No hay conexión» y X2 «Algo salió mal» a pantalla completa

- **Decisión (Diego: «cuando no hay nada que enseñar»):** salen a pantalla completa solo cuando lo principal de una pestaña no carga y no hay nada guardado. Si solo falla un bloque, cada pantalla sigue con su aviso pequeño, y con datos guardados basta la franja X3.
  - **Inicio:** si no cargan ni el saldo, ni «Tu siguiente paso», ni «Tus trabajos».
  - **Trabajos (y «Solo mirar»):** si la lista no carga sin filtro elegido. Con un filtro, el aviso pequeño deja volver a «Todos».
  - **Mi dinero:** si no carga el saldo.
  - Las pestañas siguen visibles debajo, para ir a otra parte.
- **Cuál de las dos:** X1 si el error es `OFFLINE` o el teléfono dice que no hay red; X2 para cualquier otro error. X2 lleva «Si sigue pasando, escríbenos».
- **Si una pantalla se rompe** (error al dibujarla), `app/_layout.tsx` enseña X2 con «Reintentar» en vez de una pantalla en blanco (`RootErrorBoundary`). Ahí sin «escríbenos»: con la app rota, mejor no navegar.
- **Colores:** el mapa pinta X2 en naranja; aquí va con el rojo suave de errores (`danger-soft`), porque el ámbar es solo «en camino» o «lleno» (CLAUDE.md §5). X1 en gris (`fill`). Botón «Reintentar» con el color de acción Luma.
- **Piezas:** `OfflineScreen`, `ErrorScreen` y `LoadFailureScreen` en `src/ui` (globales, no rutas, CLAUDE.md §6); icono nuevo `Warning`. Para verlas con la flecha de desarrollador y en la vista previa web hay dos páginas solo de desarrollo (`app/dev/`), que se quitan antes de publicar.
- **Alternativas:** solo cuando la app se rompe (X1 casi no se vería); siempre que falle algo (taparía también lo que sí cargó).

## 2026-12-28 · S6c Mis redes: desconectar se confirma antes

- **Decisión:** «Mis redes» muestra TikTok e Instagram con su estado (conectada con su usuario, caducada «vuelve a conectarlo» o «No conectado» con «Conectar», el mismo login de prueba que S4b). «Desconectar TikTok» usa `DELETE /v1/me/social-accounts/:platform`, que ya existía en la API.
- **Confirmación (propuesta, no está en el mapa):** desconectar deja de contar las vistas de sus videos y no podrá cobrar por ellos, así que al tocarlo aparece una tarjeta roja suave «¿Desconectar tu TikTok?» con ese mismo aviso, «Sí, desconectar» y «Cancelar». Mismos componentes y textos del mapa.
- **Dónde vive:** en `features/publicar` (`MySocialsScreen`), junto a S4b/S4c, que ya tenían las consultas de redes; `perfil/redes` la toma de su `index.ts`. El cuadrito con el logo se comparte (`PlatformTile`). En modo demo, desconectar la última red vuelve a pedir una red en «Mi trabajo», como en la API.
- **Alternativas:** desconectar sin confirmar (como dibuja el mapa; demasiado fácil perder el conteo de vistas por un toque); una hoja aparte (más pasos para algo que ya se explica en la misma pantalla).

## 2026-12-27 · S6b Cómo cobro: pantalla ahora, código para cambiar la cuenta después

- **Decisión (Diego):** «Cómo cobro» se construye ya con los datos reales de la API (métodos del país, cuenta guardada enmascarada, datos para cobrar y retiros). Cambiar o agregar otra cuenta exige un código que confirma que eres tú (CLAUDE.md §13) y ese código aún no existe: la API responde `VERIFICATION_CODE_REQUIRED`.
  - Sin ninguna cuenta, «Agregar» lleva a S5a2 (`/retirar/cuenta`), que sí funciona.
  - Con una cuenta guardada, «Cambiar mi PayPal» y «Agregar» muestran un aviso provisional («Esto llega muy pronto… Si lo necesitas ya, escríbenos») con enlace a Escríbenos.
- **La pantalla vive en `features/dinero`** (`PayoutSettingsScreen`), porque sus datos son de Mi dinero; la ruta `perfil/como-cobro` la toma de su `index.ts`. Así Perfil no copia consultas de cuentas ni de retiros.
- **Diseño:** los cuadritos de PayPal y Binance usan el lila de la paleta (como en S5a2), no los colores de cada marca del mapa (azul y amarillo), porque ningún componente usa colores sueltos. Un retiro devuelto se muestra sin signo y en gris: el dinero volvió a la Billetera. Tocar «Tus datos» abre Mis datos; tocar un retiro abre su detalle (S5·→).
- **Foto de demo (Diego: «Darle datos a María»):** María ya hizo su primer retiro: datos para cobrar, PayPal principal (`m•••@example.com`) y 0 que llegaron; le quedan 2.50. Las fechas de esas filas se fijan en la foto y los ID siguen estables. Los tests del primer retiro parten de `asFirstTimeMaria()`.
- **Arreglo de paso:** el degradado pastel lleva medidas explícitas (100 %): en la web el SVG medía 300 de ancho y se cortaba (también en la Bienvenida). En el móvil no cambia nada.
- **Pendiente:** el código para cambiar la cuenta de cobro (API + pantalla), que quitará el aviso provisional.
- **Alternativas:** construir ya el código (más grande, toca la API y el envío de mensajes); dejar la pantalla en construcción hasta tenerlo.

## 2026-12-27 · Vista previa de pantallas en el navegador (TEMPORAL, solo desarrollo)

- **Decisión (Diego):** después de cada pantalla nueva, Diego recibe su captura a tamaño iPhone, en claro y en oscuro, al lado de la del mapa. Para eso la app se puede generar para web (`react-native-web` y `@expo/metro-runtime`, instalados con `expo install`) y una herramienta fuera del repo (`Billete\vista-previa\capturar.mjs`) la abre en Chrome sin ventana y toma las capturas.
- **Cómo:** la web va siempre en **modo demo** (sin API). `src/dev/webPreview.ts` lee `?sesion=maria` o `?sesion=invitado` para abrir cada pantalla con o sin la sesión de María; en el teléfono o con una API de verdad no hace nada. En la web, la sesión vive solo en memoria (no hay `expo-secure-store`).
- **Límites:** la web no es una plataforma de Billete; solo sirve para mirar. Algunos dibujos se ven distinto en web (p. ej. el degradado pastel de la tarjeta de Bienvenida): lo que vale es Expo Go.
- **Se quita antes de publicar** con el resto de `src/dev/` (ver la entrada de la flecha de desarrollador). Las dos librerías web pueden quedarse o quitarse; no van en la app del teléfono.
- **Alternativas:** capturas de Diego desde Expo Go (lento para él) o un simulador de iOS (no hay Mac).

## 2026-12-27 · Tarea 6: se queda la base de Diego y se suman las ideas de Alan

- **Decisión (Diego):** Alan y Diego hicieron la tarea 6 por separado (rama `alan` y rama `diego`), y unirlas daba 24 choques. Se queda la capa de datos de `diego` (`apiRequest`, sesión en `expo-secure-store`, modo demo y pantallas ya conectadas), y se traen las ideas buenas de Alan:
  - **Cliente tipado `hono/client`** (`src/lib/apiClient.ts`). La API encadena sus rutas (`v1Routes` en `app.ts`) para que el tipo `AppType` llegue a la app. Por dentro usa `apiRequest`, así que tiene el mismo modo demo, la misma sesión y los mismos errores. Se usa para leer (empezando por los países). Lo que cambia datos sigue con `apiRequest`, que lleva la respuesta demo y la `Idempotency-Key`. Las pantallas que ya existen pasan al cliente tipado poco a poco.
  - **Dirección automática:** con `EXPO_PUBLIC_API_URL=auto`, en desarrollo la app busca la API en la computadora que sirve Expo Go, en el puerto 3000. Sin la variable sigue el **modo demo**, como hasta ahora, para que Expo Go funcione sin servidor. Con `--tunnel` no sirve: hace falta la dirección del túnel de la API.
  - **Espera máxima de 15 s:** pasado ese tiempo, la petición cuenta como sin conexión (`OFFLINE`).
  - **Reintentos:** solo sin conexión o con un error del servidor (5xx), hasta 2 veces. Lo que cambia datos nunca se reintenta solo.
  - **Países desde la API:** `GET /v1/countries` devuelve también `minPayoutCents` (el más bajo de los métodos activos). La app ya no lleva la lista de países activos: mientras carga o si falla, ningún país está activo y se ofrece «Reintentar». «Así funciona» dice «Lo retiras desde $10» con el mínimo del país, y sin la cifra si no sabe el país.
  - **Errores del código en su sitio:** un código equivocado, vencido o con demasiados intentos se dice debajo de las 6 casillas; cualquier otro error (sin conexión…), sobre el botón principal.
  - **Cabeceras del login en `@billete/shared`** (`AUTH_BASE_PATH`, `OTP_CHANNEL_HEADER`, `AUTH_INTENT_HEADER`): las usan la app y `packages/auth`.
  - **Cerrar sesión sin conexión** ya funcionaba así en `diego`: se olvida en el teléfono aunque no llegue al servidor.
- **Motivo:** la capa de `diego` ya movía todas las pantallas de las fases 3 a 9 y el modo demo. Rehacerla sobre la de Alan era repetir trabajo y perder el demo. Sus ideas mejoran la base sin cambiarla.
- **Alternativas:** quedarse con la de Alan y reconectar todas las pantallas (mucho trabajo, sin modo demo), o dejar las dos (código repetido).

## 2026-12-15 · Alan une el trabajo de Diego y sigue con la tarea 6

- **Decisión:** Alan pasó la rama `diego` a su rama `alan` sin cambios y la propuso a `main` en el PR #2. Las correcciones de la revisión de CodeRabbit van en ese mismo PR. Después, Alan sigue con la **tarea 6** (conectar Crear cuenta y Entrar con la API); la tarea 8 (Apple y Google) queda para el final.
- **Cómo se une:** con «Create a merge commit», no con «Squash», para que la rama `diego` y `main` compartan la misma historia y Diego pueda actualizar sin conflictos.
- **Motivo:** Alan y Diego no pueden coordinarse ahora. Así ninguno trabaja sobre una versión vieja del otro.

## 2026-12-15 · Correcciones de la revisión de CodeRabbit (PR #2)

**Login (servidor)**

- **Decisión:** de las rutas de Better Auth, la API solo deja pasar las que usa la app: pedir el código, verificarlo, leer la sesión y cerrarla (`AUTH_ALLOWED_ROUTES`). El resto responde `NOT_FOUND`. Apple y Google (tarea 8) se suman a esa lista.
- **Motivo:** Better Auth trae más rutas. Con `update-user`, una cuenta podía cambiar su nombre, su país, su 18+ y su versión de términos sin las validaciones del alta. Con `verify` y `updatePhoneNumber`, podía cambiar el número saltándose el flujo de recuperación (R2d–R2e).
- **Decisión:** como segunda barrera, el servidor rechaza (`FORBIDDEN`) cualquier cambio de nombre, apellido, país, 18+ o términos fuera del alta, y cualquier `updatePhoneNumber`. Cambiar esos datos tendrá su propio camino en la API (Perfil › Mis datos), con sus reglas.
- **Decisión:** el límite por número (30 s entre códigos y 5 por hora) toma un candado de Postgres por número (`pg_advisory_xact_lock`) mientras lo revisa. Dos pedidos simultáneos ya no se cuelan los dos.
- **Decisión:** si hay `DATABASE_URL`, `BETTER_AUTH_SECRET` es obligatoria también en desarrollo. El secreto de desarrollo está en el repositorio, que es público: nunca debe usarse con una base de datos de verdad.
- **Decisión (segunda revisión):** `OTP_PROVIDER=console` solo arranca con la base en memoria o una base en la misma computadora (`localhost`, `127.0.0.1`, `[::1]`), sea cual sea `NODE_ENV`. Con una base compartida (Supabase), la API no arranca hasta tener el proveedor real. **Motivo:** quien lee la consola puede entrar con cualquier número. Antes solo lo impedía `NODE_ENV=production`, y una instancia compartida arrancada en modo desarrollo quedaba expuesta. **Consecuencia:** probar el login contra Supabase espera al proveedor de WhatsApp/SMS (CLAUDE.md §17). Aplicar migraciones no cambia: usa `pnpm db:migrate`, no la API.
- **Riesgo aceptado:** el límite por número guarda el número como hash con `BETTER_AUTH_SECRET`. Al rotar ese secreto, durante la hora siguiente el límite por número empieza de cero; el límite por IP sigue. Rotar es raro y el efecto dura como mucho una hora. Si se automatiza la rotación, se usará una clave aparte y estable para esos hashes.
- **Pendiente antes de exponer la API:** comprobar que la migración `0003_auth_tables` está aplicada en la base que usa la API.
- **No se cambia: `Idempotency-Key` en `verify`.** CLAUDE.md la pide para retirar, enviar un video y pedir acceso. En el login, el código sirve una sola vez y el teléfono es único, así que repetir la petición nunca crea una segunda cuenta: si la primera respuesta se perdió, se pide otro código y se entra a la cuenta ya creada. Se aclaró en `.coderabbit.yaml`.
- **Sigue aceptado:** Better Auth guarda el código sin cifrar (como mucho 5 minutos). Al 15/12 la última versión estable sigue siendo la 1.7.30. Cuando salga una estable con `storeOTP`, se actualiza y se activa `storeOTP: "encrypted"`, con una prueba.
- **Pendiente antes de desplegar en Railway:** confirmar qué cabecera trae la IP real del cliente detrás del proxy de Railway, y configurar `advanced.ipAddress` (`ipAddressHeaders` y `trustedProxies`) para que nadie pueda falsificarla y saltarse el límite de 20 códigos por IP. El límite por número no depende de esto. Hoy Better Auth solo confía en un `x-forwarded-for` de un solo valor.

**API**

- **Decisión:** `GET /health/ready` responde `SERVICE_UNAVAILABLE` (503, código nuevo) con la forma de error de siempre.
- **Decisión:** países y salud siguen las capas de CLAUDE.md §3.2: la ruta llama al servicio y las consultas viven en `repository.ts`. La respuesta de `GET /v1/countries` tiene su esquema en `packages/shared` (`countryListSchema`), con el enum de métodos de cobro. Así la app de la tarea 6 usará el mismo contrato.

**App**

- **Decisión — Bienvenida:** ya no tiene alto fijo. El contenido mide **al menos** la pantalla. Si no cabe, la imagen de ejemplo se achica justo lo que falta, hasta **96 pt**. Si ni así cabe (letra muy grande), la pantalla se desplaza: nada queda cortado (CLAUDE.md §0.8). Con letra normal se ve igual que antes; se mantiene la decisión del 11/12.
- **Decisión:** el código vale solo para el número al que se mandó (`useCodeRequest`, compartido por R2, R2b y R2e). Si el número cambia, también al elegir otro país, hay que pedir otro código. Si vuelve al mismo número, el código de antes sigue valiendo. El aviso «Te lo mandamos por…» dice el canal del último envío, no el que esté marcado ahora.
- **Decisión:** en Crear cuenta, si después de confirmar el país se escribe un número de **otro** país (por ejemplo, un «+34…»), la confirmación se anula y se vuelve a preguntar. Elegir a mano un país distinto al del número sigue permitido (alguien que vive en EE. UU. con un número venezolano).
- **Decisión:** «Sí, vivo aquí» confirma el país que muestra la tarjeta. Antes confirmaba siempre el del número.
- **Decisión:** el nombre y el apellido no dejan escribir más de 60 caracteres (`PERSON_NAME_MAX_LENGTH`). Así nunca aparece un error confuso por largo.
- **Accesibilidad:** el texto de las casillas se toca en una zona de 44 pt. Las acciones de la tarjeta de país y los enlaces de Términos y Privacidad tienen etiqueta para el lector de pantalla, que incluye el texto visible. Con letra grande, el título de las hojas baja de línea y el «✕» sigue a la vista. El campo del teléfono avisa a la pantalla al salir sin perder su borde de foco. Al pegar el código «123 456» ya no se pierde el último dígito.
- **CodeRabbit:** se apagó su ESLint, que no lograba instalar las dependencias. El lint lo corre nuestro CI.

## 2026-12-12 · Flecha de desarrollador para recorrer las pantallas (TEMPORAL)

- **Decisión:** en modo desarrollo (Expo Go) sale abajo a la derecha de cada pantalla una cápsula «‹ S1 · 11/46 ›». Las flechas van a la pantalla anterior o siguiente del mapa, y el centro abre la lista para saltar a cualquiera. En modo demo entra con la sesión de María sin pedir código (o la cierra para ver la entrada). Archivos: `apps/mobile/src/dev/` (`screens.ts` con la lista, `DevNavigator.tsx`) y una línea en `src/ui/Screen.tsx`.
- **Motivo:** Diego quiere revisar todas las pantallas en Expo Go sin repetir el login ni el recorrido completo.
- **Seguridad:** solo se dibuja con `__DEV__` (falso en las builds publicadas) y nunca en los tests. **Se quita antes de publicar:** borrar `src/dev/`, las líneas que lo usan (`src/ui/Screen.tsx`, `features/trabajos/components/JobsList.tsx`, `features/publicar/screens/AdminChatScreen.tsx` y `applyPreviewSession` en `app/_layout.tsx`), la carpeta `app/dev/` (X1 y X2 para la flecha) y las claves `dev` de `locales/es/common.json`.
- **Alternativas:** un menú oculto con gesto (más difícil de descubrir para Diego) o enlaces profundos `exp://…/--/ruta` (no evitan el login).

---

## 2026-12-12 · Notificaciones en la app (fase 8: S8)

- **Decisión — ruta y código:** S8 en `app/notificaciones/index.tsx` (sustituye a `NotificationsPlaceholder`, que se quitó de `features/trabajos`), con el código en `src/features/notificaciones` (`api.ts`, `queries.ts`, `demo.ts`, `format.ts`, `routes.ts`, `components/`, `screens/`). «Ajustes» abre S6g (`/perfil/notificaciones`). Se dice «Notificaciones», nunca «Avisos» (CLAUDE.md §5).
- **Decisión — API real:** solo las rutas que existen en `apps/api/src/modules/notifications/routes.ts`: `GET /v1/me/notifications?limit=20&cursor=` (por páginas, con «Ver más notificaciones»), `GET /v1/me/notifications/unread-count` y `POST /v1/me/notifications/read` con `{ ids }` o `{ all: true }`, todo validado con los esquemas de `@billete/shared`. Marcar como leídas es optimista (CLAUDE.md §4: no es dinero) y vuelve atrás si la API falla; el contador final es el que responde la API.
- **Decisión — secciones:** «Nuevos» = `isNew` de la API y «Antes» = el resto; la app no decide qué es nuevo. Sin nuevas, solo «Antes»; sin ninguna, estado vacío.
- **Decisión — al salir de S8 se marcan todas como leídas** (`{ all: true }`), como describen el esquema y la decisión de servidor del mismo día: ya se vieron, y así el punto rojo se apaga. Tocar una nueva la marca enseguida (`{ ids }`). **Alternativa:** marcar solo al tocar (el punto no se apagaría nunca sin tocar todas).
- **Decisión — textos:** se arman con `type` + `params` en el namespace `notifications` que ya existía (se amplió con `screen`, `row`, `time`, `methods` y `generic`; no se creó otro namespace porque `titleKey` de la API ya apunta ahí). `amountCents` se muestra con `formatMoney` (la app no hace cuentas) y `method` con su nombre («PayPal»). Un tipo que esta versión no conoce muestra «Tienes una notificación nueva · Actualiza Billete para verla completa».
- **Decisión — enlaces:** solo se abre el `deepLink` si es una ruta interna (`/…`, misma regla que `returnTo`: sin `//`, `https:`, esquemas ni query). Si no vale, tocarla solo la marca como leída. Una notificación ya leída y sin enlace válido no es un botón (no haría nada).
- **Decisión — iconos:** un círculo por tipo con fondos suaves Luma, como los movimientos de Mi dinero (no los círculos azules del mapa): ✓ aceptado, + pagado (verde, solo dinero), candado para «te aceptó», ✕ rojo para «no se aceptó», avión de papel para «el dinero llegó», ! rojo para retiro fallido, burbuja para respuestas, cuadros para trabajos nuevos y campana para novedades o tipos desconocidos. El punto de «nueva» va en color de enlace y el lector de pantalla oye «Nueva.» (no solo color).
- **Decisión — fecha:** «Ahora», «Hace 10 min», «Hace 2 h» (mismo día), «Ayer» y «12 oct», en la zona del teléfono.
- **Decisión — campana de Inicio:** punto con el token `notificationDot` cuando `unread-count` es mayor que 0. El punto es dibujo; el botón dice «Notificaciones: tienes 3 nuevas» (o «1 nueva»). Si el contador no carga, la campana sigue sin punto. `HomeScreen` solo importa `useUnreadCount` y `NOTIFICATIONS_HREF` de `features/notificaciones/index.ts`.
- **Decisión — demo:** los GET salen de la foto; `POST …/read` lo imita `features/notificaciones/demo.ts` (marca con la hora de ahora las que estaban sin leer y baja el contador) con `setDemoResponse`, en memoria.
- **Pendiente:** push real y abrir la app desde un push; deslizar para recargar; el estado sin conexión usa la franja global de `Screen`.

---

## 2026-12-12 · Pantallas de Trabajos en la app (fase 3: S0a, S1, S2, S2b, S2c, S3)

- **Decisión — pestañas:** grupo `(tabs)` (como el CLAUDE.md §3.1) con Inicio, Trabajos y Mi dinero en una cápsula y **Ayuda aparte en un círculo**, como en las capturas de S1, S2 y S5. Perfil se abre desde el avatar (`/perfil`, lo construye otra tarea). Mi dinero (fase 6) y Ayuda (fase 8) son provisionales. Las rutas `/inicio` y `/trabajo/[id]` no cambian. Sin sesión, las pestañas vuelven a la Bienvenida. **Alternativas:** tres pestañas sin Ayuda (el mapa la muestra).
- **Decisión — rutas:** `trabajo/[id]/index` (S3), `trabajo/[id]/pedir-acceso` (S2b y S2c en la misma hoja `modal`, como el CLAUDE.md §6), `trabajo/[id]/mi-trabajo` (provisional, fase 4) y `notificaciones/index` (provisional, fase 8; «Notificaciones» y no «Avisos», §5).
- **Decisión — S0a sin barra de pestañas:** la captura G1 la muestra, pero sin cuenta solo Trabajos tiene sentido; se deja «Atrás» a la Bienvenida. **Alternativa:** la barra con las otras pestañas abriendo S0b.
- **Decisión — Billetera en Inicio:** usa `GET /v1/me/balance` (fase 6) con el esquema de `@billete/shared`. Mientras carga, un bloque gris en el monto; si falla (en demo, hasta que la foto tenga la ruta), dice «No pudimos cargar tu saldo» con «Reintentar». Nunca un monto inventado. Con $0 y nada en camino: «Tu primer dinero llega con tu primer video» (S1·0). La consulta vive en `features/trabajos` hasta que exista `features/dinero`.
- **Decisión — «Tu siguiente paso» y «Tus trabajos»:** como los manda la API; tocar «Subir mi video» o un trabajo de la lista abre «Mi trabajo» (S4·fin también sale de ahí, fase 4). Solo se muestra la primera página de «Tus trabajos» (20).
- **Decisión — S3:** sin «1. Cómo se hace · Haz el recorrido» (los recorridos son de la fase 9): las secciones empiezan en «Cuánto te pagan», como en S3·lleno. La calculadora empieza en el ejemplo del medio (10.000) y la app no calcula: muestra `earningExamples`. ✓ de las reglas en color de acción (verde = solo dinero). Debajo, «Contamos las vistas de cada video durante N días» (`viewWindowDays`). Variantes: lleno (avisar/quitar aviso), terminado, ya dentro («Ir a mi trabajo»), privada sin acceso (aviso + «Pedir acceso», o «Tengo un código» tras un «no»), pendiente, sin sesión (S0b con `returnTo`) y privada con candado.
- **Decisión — S2:** las públicas activas dicen «Termina en N días» y las privadas «Quedan N lugares», como en la captura. Las tarifas redondas se ven «$2» (se quitan los «.00» de `formatMoney`). Sin foto (el seed no trae), el icono de la categoría. El botón de cada tarjeta lleva el nombre del trabajo para el lector de pantalla («Quiero este: Streamer de Warzone»). Además de cargar al llegar al final, hay un botón «Ver más trabajos» (accesible).
- **Decisión — S2b/S2c:** el código se valida con el esquema compartido antes de mandarlo. Un código que no sirve sale junto al campo. Con código válido: «¡Ya tienes acceso!» y «Ver el trabajo». S2c no promete plazo ni canal (preguntas #31 y #5). La `Idempotency-Key` se repite si la persona reintenta tras un error y se renueva tras un éxito.
- **Decisión — modo demo:** «Quiero este trabajo» toma un lugar en la foto, lo agrega a «Tus trabajos» y pasa «Tu siguiente paso» a «Publica»; «Pedir acceso» deja el pedido pendiente (o aprobado con cualquier código bien escrito, menos `NOVALE`, que simula uno que no sirve); el aviso de lugares se guarda en el detalle. Todo con `setDemoResponse`, en memoria.
- **Arreglo — caché:** `DataProvider` (tarea 6) vaciaba la caché con `clear()` también al montar y cancelaba en silencio las peticiones ya lanzadas: la pantalla se quedaba «cargando» (p. ej. al abrir un enlace a un trabajo). Ahora solo actúa al cambiar la sesión y usa `resetQueries()`.
- **Componentes nuevos en `src/ui`:** `TabBar`, `Skeleton`/`SkeletonGroup` e iconos (`icons/app.tsx`). `WalletCard` acepta no tener saldo (bloque gris).
- **Pendiente:** la foto de demo con las rutas de Trabajos y `/v1/me/balance` (otro agente); S4 Mi trabajo; recorridos; foto de cada trabajo; el icono de candado dentro del botón «Pedir acceso» (el `Button` aún no admite icono).

---

## 2026-12-12 · Perfil, Ayuda, tema y letra guardados y aviso sin conexión (fases 8 y 9, solo app)

- **Decisión — pantallas:** S6 Perfil (`/perfil`), S6a Mis datos (`/perfil/mis-datos`), S6d Términos (`/perfil/terminos`), S6e Borrar mi cuenta (`/perfil/borrar-cuenta`, hoja), S6f ¿Cerrar sesión? (`/perfil/cerrar-sesion`, hoja), S6g Notificaciones (`/perfil/notificaciones`), S6h Tamaño de letra (`/perfil/tamano-letra`) y Tema (`/perfil/tema`, el mapa no lo dibuja). S6b Cómo cobro (`/perfil/como-cobro`) y S6c Mis redes (`/perfil/redes`) son provisionales (fases 7 y 4). S7 Ayuda (`/ayuda`), S7a Escríbenos (`/ayuda/escribenos`, sustituye la provisional) y S7b ¡Mensaje enviado! (`/ayuda/enviado`); los recorridos (`/recorrido/[id]`) son provisionales (fase 9). Código en `src/features/perfil` y `src/features/ayuda`, textos en los namespaces `perfil` y `ayuda`.
- **Decisión — Ayuda es la pestaña `/ayuda`:** `app/(tabs)/ayuda.tsx` reexporta `HelpScreen` de `features/ayuda` (al unir se quitó `app/ayuda/index.tsx`, que chocaba con ella). Escríbenos y ¡Mensaje enviado! siguen en `app/ayuda/escribenos.tsx` y `app/ayuda/enviado.tsx`.
- **Decisión — tema guardado:** `ThemeProvider` guarda la elección en `expo-secure-store` (`billete.theme`) y la lee **sin esperar** (`SecureStore.getItem`) al abrir: el primer dibujo ya sale con el tema elegido, sin parpadeo. Se guarda en el teléfono aunque no haya sesión. Cuando exista `PATCH /v1/me` con `themePref`, se sincronizará con la cuenta (pendiente). **Motivo:** ya estaba instalada; nada en AsyncStorage (CLAUDE.md §4). **Alternativas:** AsyncStorage (librería nueva y menos estricta); guardar solo en la cuenta (no vale sin sesión ni sin conexión).
- **Decisión — botón de tema de la Bienvenida: se queda** (ahora también guarda). Diego lo pidió para ver los dos modos sin entrar; quitarlo es decisión suya. El sitio completo (con «Como el teléfono») es Perfil › Tema.
- **Decisión — tamaño de letra:** `FontScaleProvider` (dentro de `ThemeProvider`) guarda la opción (`billete.fontScale`) y `Text` y `Field` de `src/ui` la aplican: con una opción propia calculan el tamaño (`fontSize` y `lineHeight` de la escala × factor) y apagan `allowFontScaling` para no escalar dos veces; con «Igual que en mi teléfono» no tocan nada. El factor **nunca es menor que el tamaño del teléfono** (CLAUDE.md §0.8). Multiplicadores **PROVISIONALES** (#10): Normal 1, Grande 1,15, Muy grande 1,3 (el +30 % de S1·A+). No escalan todavía `OtpInput`, `PhoneField` ni las iniciales del avatar. **Alternativas:** multiplicar encima del tamaño del teléfono (con letra grande del sistema quedaría enorme); cambiar el `rem` de NativeWind (no afecta a lo que no usa `rem` y obliga a redibujar todo).
- **Decisión — API (alineada al unir con la API real):** la app usa los esquemas de `@billete/shared` y las rutas de `apps/api`: `GET/PATCH /v1/me` (`meSchema`: `phone { e164, display }`, `terms`, `totalEarnedCents`…), `GET /v1/me/terms` (S6d: versión, fecha y enlace a los Términos completos), `GET /v1/me/kyc`, `GET/PUT /v1/me/notification-settings`, `GET /v1/me/deletion` y `DELETE /v1/me` con `{ acknowledgedAvailableCents, acknowledgedPendingCents }`, y «Escríbenos» con `POST /v1/me/conversations` (`{ topic, body }`, `Idempotency-Key`). Sustituye a las rutas que se habían supuesto (`/v1/me/deletion-check`, `/v1/support/messages`).
- **Decisión — demo:** los GET salen de la foto (ya trae las rutas de Perfil). Las mutaciones imitan a la API: `PATCH` recompone `name` y guarda con `setDemoResponse`; `DELETE` responde `{ deleted: true }`, `ACCOUNT_DELETION_BLOCKED` con un retiro en camino o `ACCOUNT_BALANCE_CHANGED` si el dinero cambió; «Escríbenos» devuelve la conversación nueva con su primer mensaje (`features/perfil/demo.ts`, `features/ayuda/api.ts`).
- **Decisión — borrar cuenta con saldo:** manda la API (decisión de servidor del mismo día): se puede borrar con dinero, salvo con un retiro en camino. Con dinero, aviso en ámbar («Todavía tienes $X», lo que está en camino) y «Retíralo antes: con la cuenta borrada ya no podrás cobrarlo desde la app»; la acción principal es «Primero retirar mi dinero». La app **no** dice «ese dinero se pierde» (pregunta #27). Si el dinero cambió mientras miraba, enseña el error y vuelve a pedir el aviso con el monto nuevo. «Primero retirar mi dinero» cierra la hoja; llevará a Mi dinero (S5) cuando exista la pestaña.
- **Decisión — «Ganaste $X en Billete»:** con $0 no se muestra (no hay nada que celebrar todavía).
- **Decisión — Mis datos:** nombre y apellido en dos campos (como R2) con `PATCH /v1/me`. El teléfono y «Para cobrar» son solo de lectura (#38, #39); la foto muestra las iniciales (no hay librería para elegir imágenes instalada). Las cuentas del seed solo traen `name`: se parte en nombre y apellido para el formulario.
- **Decisión — Notificaciones:** se dice «Notificaciones» (CLAUDE.md §5). Los interruptores son optimistas y vuelven atrás si la API falla. La fila «Notificaciones en tu teléfono» solo abre los ajustes del teléfono: saber si el permiso está dado necesita `expo-notifications` (fase 8, S4d).
- **Decisión — Ayuda:** las 4 preguntas del mapa se despliegan con una respuesta escrita (tomada de los pasos de cada recorrido del mapa, sin montos: «desde el mínimo para retirar», decisión del 2026-12-07) y un botón al recorrido (provisional). Se añade «Así funciona Billete» (R3 con `?from=help`, decidido el 2026-12-11).
- **Decisión — Escríbenos:** tema obligatorio y mensaje de al menos 10 letras (límite técnico; como mucho 2000, el de la API). La API pide sesión: **sin sesión**, la pantalla explica que hay que entrar y lleva a Entrar (pregunta #37). El número «Te respondemos por mensaje al» es el de la cuenta y solo de lectura, porque la API no guarda otro (#29); si la cuenta no tiene teléfono, no se muestra. «Agregar una captura» está apagado hasta tener `expo-image-picker` y subida de archivos. El texto «Te respondemos por mensaje» sigue el mapa mientras #5 siga abierta.
- **Decisión — sin conexión (X3):** `OfflineBanner` en `src/ui` y `Screen` lo muestra solo arriba de cualquier pantalla cuando `@react-native-community/netinfo` (viene en Expo Go, instalado con `expo install`) dice que no hay red o no hay internet; «Reintentar» vuelve a mirar la conexión y repide los datos de la pantalla. Es oscuro en claro y claro en oscuro (colores `text` y `bg` invertidos). X1 (pantalla completa) y X2 quedan pendientes.
- **Arreglo:** `DataProvider` vaciaba la caché también al abrir la app y al terminar de leer la sesión; las consultas que ya habían empezado se quedaban colgadas para siempre. Ahora solo se vacía al entrar o salir de verdad.
- **Componentes nuevos en `src/ui`:** `Avatar` (iniciales en lila de selección, AA en los dos modos; el degradado durazno-lila del mapa no da contraste con el texto en oscuro), `OfflineBanner`, `SwitchRow` (la fila entera es el interruptor, 44 pt), iconos (`Person`, `LinkIcon`, `Bell`, `TextSize`, `Document`, `SignOut`, `Trash`, `WifiOff`, `ImageIcon`, `Tap`, `Contrast`), `ListRow` con `leading` y `titleTone`, `Button` `dangerSoft` y el tono de texto `inverse`. Están en el catálogo.
- **Pendiente:** sincronizar tema y letra con la cuenta (`PATCH /v1/me` ya acepta `themePref` y `fontScalePref`); avisar si hay Términos nuevos (`upToDate: false`, sin diseño); X1/X2; foto de perfil; S6b y S6c; recorridos; mostrar el estado del permiso de notificaciones; llevar «Primero retirar mi dinero» a S5; el avatar de Inicio que abre `/perfil` (lo hace el agente de Inicio).

---

## 2026-12-12 · Pantallas de Publicar en la app (fase 4: S4, S4a–S4g, S4·✕/?/✓)

- **Decisión — rutas:** S4 en `trabajo/[id]/mi-trabajo`, S4f en `trabajo/[id]/video` y S4g en `trabajo/[id]/chat`, como dice el CLAUDE.md §6. Mientras se construía vivieron en `/mi-trabajo/:id` para no pisar a Trabajos; al unir las dos fases (12/12) se movieron a su sitio, así coinciden con `deepLinks.myJob`/`deepLinks.campaignChat` de `@billete/shared` y con el botón «Quiero este trabajo» de S3. El resto sigue §6: S4a `subir/[campaignId]`, S4d `subir/permiso-notificaciones`, S4e `subir/enviado`, S4b/S4c `perfil/redes/conectar`, S4·✕ `video/[id]`, S4·? `video/[id]/apelar` y S4·✓ `video/[id]/revision` (pantalla propia, §6 no la nombra). Las hojas usan `presentation: 'modal'` (lista `PUBLICAR_SHEETS`, registrada en `app/_layout.tsx`).- **Decisión — modo demo coherente con la API:** `features/publicar/demo.ts` repite las reglas y el orden de errores de los servicios (`CAMPAIGN_ENDED`, link, reglas, red conectada, duplicado; `APPEAL_NOT_ALLOWED`; `SOCIAL_ACCOUNT_ALREADY_CONNECTED`; `invalid` → `SOCIAL_AUTH_FAILED`) y actualiza los GET con `setDemoResponse`: el video nuevo sale «En revisión» arriba de «Tus videos» y suma en «Mi trabajo» y «Tus trabajos»; la red conectada aparece y `socialConnected` pasa a `true`; la apelación deja el video `appealed` con su motivo; el mensaje abre la conversación si no existía. «Primer video» = la suma de `videos.total` de `/v1/me/campaigns` es 0 (como `countByUser`). Con la foto, María ya tiene videos: en demo siempre sale S4e salvo que se vacíe esa lista.
- **Decisión — conectar la red:** el login real de TikTok (Login Kit) necesita la app **aprobada por TikTok**, y el de Instagram su API de cuentas profesionales; no hay ninguno. `socialLogin.ts` manda un código de prueba (PROVISIONAL): `maria.clips` en demo y `prueba.<6 cifras>` con API (el proveedor falso usa el código como usuario). S4b y S4c son una sola pantalla: sin redes activas, S4b; con alguna, S4c.
- **Decisión — S4d sin permiso real:** la app no tiene `expo-notifications`, así que «Sí, activar notificaciones» no pide permiso ni registra el teléfono (`PUT /v1/me/devices`); las dos respuestas llevan a S4e (propuesta de `docs/flujos.md`). Se cambió la nota del mapa («Después tu teléfono te pedirá permiso…», que sería falsa) por «Puedes cambiarlo cuando quieras en Perfil › Notificaciones». Se conecta en la fase 8.
- **Decisión — S4f sin reproductor:** no se instaló ninguno; «Ver el video» abre el enlace fuera (navegador o app donde está publicado), sin subtítulos ni velocidad propios. Sin video (el seed no tiene), estado vacío con los pasos.
- **Decisión — «Pegar»:** se instaló `expo-clipboard` (~58.0.4, funciona en Expo Go). Con el portapapeles vacío, avisa con texto.
- **Decisión — S4a:** el link se revisa al pegarlo, al salir del campo y al enviar, con `parseVideoLink`. Las reglas que faltan se marcan en rojo **después** de tocar «Enviar» y desde ahí el botón queda apagado hasta marcarlas (S4a·!!). Pista igual para todas las reglas (pregunta #46). La `Idempotency-Key` cambia si cambia lo que se manda; un reintento del mismo envío repite la clave.
- **Desvíos del mapa:** «Estás dentro» va en color de enlace, no en verde (verde = solo dinero); se añade «Y $X en camino» con `pendingCents`; sin admin (`admin: null`) no se muestra la tarjeta del chat; no hay enlaces a recorridos («Haz el recorrido», «Ver el recorrido paso a paso»: fase 9); sin imágenes en el seed, las fichas muestran la inicial; si la red no da título, «Video del 12 de diciembre».
- **Decisión — caché:** `DataProvider` ya no vacía la caché al montarse, solo cuando cambia la sesión; vaciarla al montar dejaba en «Cargando…» las consultas que ya habían empezado.
- **Pendiente:** estados X1/X3 de sin conexión (componentes globales), `Skeleton`/`EmptyState` en `src/ui` (hoy hay `LoadingState`/`ErrorState` propios de Publicar), clave de «Tus trabajos» (`['jobs']` provisional en `queries.ts`, ajustar a la de Trabajos al unir), recorridos, push real.

---

## 2026-12-12 · Mi dinero y Retirar en la app (fases 6 y 7: S5, S5·0, S5·<5, S5·→, S5·!, S5a–S5c)

- **Decisión — rutas:** Mi dinero es la pestaña `(tabs)/mi-dinero` (al unir con Trabajos se quitó la ruta provisional `app/dinero/index.tsx` y `MONEY_HREF` pasó a `/mi-dinero`), el retiro en `app/dinero/retiro/[id].tsx` (S5·→ / S5·!) y el flujo en `app/retirar/` (`index` decide el paso, `datos`, `cuenta`, `monto`, `listo`). `retirar/index` mira la API: sin «Tus datos» → S5a; sin cuenta → S5a2; si no, S5b. **Motivo:** CLAUDE.md §6 y flujos.md § 4.
- **Decisión — hojas:** todo el flujo `retirar/` es una sola hoja (`presentation: 'modal'` en `app/_layout.tsx`) con sus pasos dentro (`app/retirar/_layout.tsx`), con «Retirar mi dinero · 1 de 3» y «✕». En Borrar mi cuenta (S6e), «Primero retirar mi dinero» cierra la hoja y abre Mi dinero.
- **Decisión — montos rápidos (#1):** la API no los propone, así que S5b ofrece solo **el mínimo del método** (`minPayoutCents`) y **«Todo»** (`availableCents`), con «Todo» elegido. Si el mínimo no es menor que el saldo, solo «Todo». El botón dice «Retirar $X» con ese monto; la comisión sale de la API (`feeCents`) y S5c muestra lo que llega (`netCents`). La app no hace cuentas de dinero. **Alternativas:** $5 / $10 / Todo del mapa ($5 es menor que el mínimo).
- **Decisión — «Te faltan $X»:** el monto, el mínimo y «con lo que viene en camino ya llegas» salen de la API (`missingCents`, `minPayoutCents`, `pendingCoversMissing`). La barra solo dibuja `availableCents / minPayoutCents` (proporción visual, no dinero). Nuevo componente `ProgressBar` en `src/ui` (con test y ejemplo en el catálogo).
- **Decisión — estados de Mi dinero:** S5·0 si todo está en 0 y nunca retiró; S5·<5 si tiene algo pero le falta para el mínimo; con `payout_in_flight` se pide `GET /v1/payouts/:id` y se muestra S5·→; con `payout_failed`, S5·! con «Corregir mi correo» (o «Corregir mi Pay ID») → `retirar/cuenta?corregir=1`. Con un aviso arriba, su tarjeta es la acción principal y se esconde «Retirar mi dinero» (como en las capturas). «En camino» se lista por video con la fecha en que termina de contar. Los movimientos van paginados por cursor («Ver más movimientos»).
- **Decisión — cambiar la cuenta:** hoy la API responde `VERIFICATION_CODE_REQUIRED` al guardar una segunda cuenta; la pantalla muestra ese texto («primero confirmamos que eres tú con un código») y no sigue. Falta el código por mensaje (ya pendiente en la API).
- **Decisión — errores de S5b:** `INSUFFICIENT_FUNDS` y `PAYOUT_BELOW_MINIMUM` muestran su texto y vuelven a pedir saldo y métodos (la pantalla se actualiza con los números nuevos); `KYC_REQUIRED` muestra su texto y «Completar mis datos». Una `Idempotency-Key` por pedido distinto; reintentar lo mismo reutiliza la clave.
- **Decisión — textos de la API:** `etaTextKey` llega como `payouts:eta_one_to_two_days`; el texto vive en `dinero:eta.*` (tres formas: «Llega en…», «en…», «Puede tardar…»). Una clave desconocida no muestra plazo. El tipo de documento de S5a sale de `kyc.documentType` y, antes de guardar, del país (VE → cédula; resto, «documento», ligado a #19). S5c dice «Te avisaremos cuando llegue» sin «con un mensaje» (ligado a #5). S5·! muestra el destino enmascarado que manda la API (CLAUDE.md §13).
- **Decisión — modo demo:** `features/dinero/demo.ts` imita los servicios de la API (mismo orden de reglas y errores, mismo enmascarado, verificador falso que acepta todo, proveedor falso que deja el retiro en `processing`, comisión descontada, idempotencia) y actualiza con `setDemoResponse` el saldo, el aviso, la KYC, las cuentas, los movimientos y los retiros. Es simulación del servidor, no lógica de la app. No hay forma de ver un retiro fallido en demo sin tocar la foto.
- **Arreglos fuera de la carpeta:** `src/lib/query.tsx` vaciaba la caché (`clear()`) al montar y dejaba cargando para siempre las pantallas que ya pedían datos; ahora solo actúa cuando la sesión cambia de verdad (quita las inactivas y reinicia las activas). `Chip` con `accessibilityRole="radio"` anuncia también `checked`.

---

## 2026-12-12 · App ↔ API y modo demo (tarea 6)

- **Decisión:** la app habla con la API con `fetch` propio (`apps/mobile/src/lib/api.ts`) y TanStack Query, y manda `Authorization: Bearer` (CLAUDE.md §7). El token vive cifrado en `expo-secure-store` (clave `billete.session`) y una copia en memoria (`src/lib/session.ts`, zustand). Si la API manda `set-auth-token`, se guarda el nuevo (renovación de 60 días); con 401, la sesión se olvida. **Motivo:** el login por teléfono ya funciona con Bearer; el cliente de Better Auth y `@better-auth/expo` usan cookies por defecto y no aportan nada al teléfono. **Alternativas:** cliente de Better Auth (se valorará con Apple/Google, tarea 8); `hc<AppType>` de Hono (obliga a que la app compile los tipos del servidor).
- **Decisión — modo demo:** sin `EXPO_PUBLIC_API_URL` la app no llama a ningún servidor. Los GET salen de la foto `src/lib/demo/snapshot.json` (`pnpm --filter api demo:snapshot`, respuestas reales de la API sobre el seed demo; `GET …` con la sesión de María y `GUEST GET …` sin sesión). Lo que cambia datos responde lo que diga su función `demo` y puede sobrescribir lo que devolverán los GET (`setDemoResponse`), solo en memoria. En el login demo vale cualquier código de 6 dígitos menos `111111` (simula uno incorrecto). **Motivo:** Diego prueba en Expo Go sin poder llegar a la API de su PC (firewall/túnel pendiente). **Alternativas:** servidor falso (MSW), que no funciona bien en Expo Go.
- **Decisión — errores:** la app muestra siempre el texto de `locales/es/errors.json` del código de la API (`useErrorText`), nunca el mensaje técnico; un código que esta versión no conoce muestra el genérico, y sin conexión, `errors:offline`.
- **Decisión:** al entrar o salir se vacía la caché de datos, para no enseñar a nadie lo que veía otra sesión. Con sesión guardada, la app abre Inicio en vez de la Bienvenida.
- **Pendiente:** firewall o túnel para que el móvil llegue a la API de la PC (con Diego); la Bienvenida no tiene pantalla de carga mientras lee la sesión (dura milisegundos).

---

## 2026-12-12 · API de notificaciones, «Escríbenos», chat con el admin y perfil (fases 8 y 9, solo servidor)

- **Decisión — módulos:** `notifications`, `support` y `users` en `apps/api/src/modules` (rutas → servicio → repositorio), con esquemas en `@billete/shared` (`notifications.ts`, `conversations.ts`, `profile.ts`). Las rutas están en `docs/flujos.md` § 5. Todo el JSON en camelCase. **Alternativas:** un solo módulo de comunicación.
- **Decisión — interruptores de S6g:** solo deciden el **push**; la lista S8 guarda todo, porque es el historial de tus videos y tu dinero (pregunta #26). **Alternativa:** quitar también de la lista.
- **Decisión — categoría nueva `replies`** (migración `0004_notification_replies`): las respuestas del equipo, del admin y de las marcas («[Marca] te aceptó») siempre avisan; no tienen interruptor. **Motivo:** la persona está esperando esa respuesta. **Alternativa:** colgarlas de «Mis videos» o «Novedades» (se podrían apagar sin querer).
- **Decisión — «Nuevos» y «Antes»:** una sola lista por fecha con `isNew` (= sin leer); la app agrupa. Marcar como leídas es `POST …/read` con `{ ids }` o `{ all: true }`, sin `Idempotency-Key` (ya es idempotente). El texto lo arma la app con `titleKey` + `params` (namespace `notifications`); el `deepLink` lo guarda la API con los helpers `deepLinks` de `@billete/shared`.
- **Decisión — push:** interfaz `PushSender` con implementación falsa que solo escribe en el log (token enmascarado). Sin worker, se manda justo después de confirmar la transacción; si falla, no rompe la petición (la notificación ya está en S8). El evento `notification.created` va al outbox para el job `notifications.send`. Un token que registra otra cuenta pasa a ella (un teléfono, una cuenta abierta).
- **Decisión — «Escríbenos»:** cada envío abre una conversación nueva con su tema. La captura es solo una ruta `screenshots/<id de la persona>/<uuid>.<ext>` (no se puede apuntar a archivos ajenos); la subida irá a Supabase Storage con URL firmada que emitirá la API (pendiente). Si el equipo la cerró, se escribe otra (`CONVERSATION_CLOSED`). El número de S7a no se guarda (pregunta #29, ligada a #5).
- **Decisión — chat con el admin (S4g):** solo con el trabajo tomado y activo (`CAMPAIGN_NOT_JOINED`). Uno por persona y trabajo; el primer mensaje lo abre. El admin es el primer `campaign_admin` del trabajo; se muestra su nombre de pila.
- **Decisión — respuestas del equipo:** sin ruta pública (el panel es la fase 5). `replyAsStaff` exige `support`/`superadmin` en «Escríbenos» y el `campaign_admin` de ese trabajo o `superadmin` en su chat, y crea la notificación en la misma transacción.
- **Decisión — perfil:** `GET /v1/me` devuelve el teléfono en E.164 y formateado con `formatPhone` (es el suyo; el mapa lo muestra entero en S6a). Sale «+58 412 5550134», el formato de libphonenumber, no el «+58 412 555 0134» del mapa. `photoUrl` siempre `null` (sin Storage). `totalEarnedCents` («Ganaste $X en Billete») suma desde el ledger lo que pasó a «Tu dinero» por videos. `PATCH` cambia nombre, apellido, tema y tamaño de letra; el teléfono no (va por R2d).
- **Decisión — borrar la cuenta (S6e), lo más prudente con la pregunta #6 abierta:**
  - se **anonimiza**: sin nombre, teléfono (queda libre), correo ni foto; se cierran todas las sesiones y se quitan Apple/Google, los teléfonos, las notificaciones y los ajustes; TikTok/Instagram quedan desconectados y sin tokens (no se pueden contar más vistas); sale de sus trabajos; sus mensajes quedan como «Mensaje borrado»;
  - **el ledger, los retiros y los videos no se tocan**: el dinero sigue asentado y auditado (pregunta #27);
  - con un retiro en camino no se puede (`ACCOUNT_DELETION_BLOCKED`);
  - la app repite el dinero que mostró; si cambió, `ACCOUNT_BALANCE_CHANGED`: nadie pierde dinero que no vio;
  - si ya cobró alguna vez, «Tus datos» se guardan cifrados (PROVISIONAL, pregunta #28); si no, se borran;
  - se hace en la misma petición (no hay worker) y deja `audit_log` (sin datos personales) y el evento `account.deleted` para borrar los archivos de Storage cuando exista. Las cuentas del equipo no se borran desde la app.
  - **Alternativas:** bloquear el borrado con dinero (deja atrapado a quien tiene menos del mínimo); mover el dinero a otra cuenta (decisión de negocio que no nos toca).
- **Decisión — Ayuda (S7):** las 4 preguntas frecuentes son recorridos sobre pantallas reales, así que van **en la app** (`locales`), sin endpoint. La tabla `faq_items` queda para preguntas de texto editables desde el panel, si llegan.
- **Códigos de error nuevos:** `CAMPAIGN_NOT_JOINED`, `CONVERSATION_CLOSED`, `ACCOUNT_DELETION_BLOCKED` y `ACCOUNT_BALANCE_CHANGED`, con su texto en `locales/es/errors.json`.
- **Demo:** `apps/api/scripts/demo-endpoints.comunicacion.ts` (`comunicacionDemoEndpoints(db)`) lista 11 rutas GET con la sesión de María. El seed demo suma `seedDemoCommunication` al final: notificaciones, chat y «Escríbenos» hechos con sus propios datos (no se inventan retiros ni accesos: por eso no salen «Tu dinero llegó a PayPal» ni «[Marca de moda] te aceptó» del mapa).
- **Pendiente:** que los demás módulos llamen a `createNotification` (video aceptado, pago, retiro, acceso); el worker y el `PushSender` real; la subida de capturas y fotos; la pantalla para leer la respuesta de «Escríbenos»; el límite de envíos en «Escríbenos».

---

## 2026-12-12 · API de Publicar (fase 4: S4, S4a–S4g, S4·✕/?/✓, S6c)

- **Decisión — rutas** (todas con sesión): `GET /v1/me/campaigns/:id` («Mi trabajo»: ganado, reglas, pasos, video explicativo, admin, `canSubmit`, `countingUntil`, `socialConnected`), `GET /v1/me/submissions?campaignId=&cursor=&limit=` («Tus videos», paginado aparte porque puede crecer), `POST /v1/submissions`, `GET /v1/submissions/:id`, `POST /v1/submissions/:id/appeal`, `GET|POST /v1/me/social-accounts` y `DELETE /v1/me/social-accounts/:platform`. Esquemas en `@billete/shared` (`submissions.ts`, `social.ts`, `myWorkSchema` en `jobs.ts`). Sin cambios en el esquema de la base. **Alternativas:** meter los videos dentro de «Mi trabajo» (sin paginar).
- **Decisión — subir un video:** `Idempotency-Key` obligatoria; el link se entiende con `parseVideoLink` (compartido con la app, sin `URL` para que funcione en Hermes): TikTok `/@usuario/video/<id>` y links cortos, Instagram `/reel/`, `/reels/`, `/p/`. Orden de errores: `CAMPAIGN_NOT_JOINED`, `CAMPAIGN_ENDED`, `SUBMISSION_LINK_INVALID` (S4a·!), `SUBMISSION_RULES_NOT_CONFIRMED` (S4a·!!, tienen que estar **todas** las reglas, ni más ni menos), `SOCIAL_ACCOUNT_REQUIRED` (→ S4b), `SUBMISSION_VIDEO_NOT_FOUND`, `SUBMISSION_VIDEO_TOO_OLD` (pregunta #22), `SUBMISSION_DUPLICATE`. Un trabajo **lleno** deja subir a quien ya está dentro. La respuesta lleva `isFirstSubmission` (S4d o S4e).
- **Decisión — estado inicial:** el video queda en `in_review` («En revisión») al enviarlo: la búsqueda en la red ya se hizo, así que `submitted → in_review` pasa en el mismo momento. Se escribe `submission.submitted` en el outbox. **Alternativa:** dejarlo en `submitted` hasta que un job lo pase a la cola.
- **Decisión — apelación:** un solo motivo (el mapa usa botones de opción) + comentario opcional de hasta 500 caracteres; solo desde `rejected` y una vez por video (`APPEAL_NOT_ALLOWED`). El motivo y la nota del revisor se ven mientras el video está rechazado o apelado.
- **Decisión — revisión sin panel:** `modules/submissions/review.ts` (`acceptSubmission`, `rejectSubmission`), sin ruta pública, con `audit_log` y outbox en la misma transacción. Aceptar una apelación cuenta la ventana desde el día del envío (provisional, #9). Pago por video: asienta la tarifa al aceptar (provisional, #21). `other` exige nota.
- **Decisión — redes:** interfaz `SocialProvider` (`apps/api/src/providers/social.ts`) con proveedor **falso** sin red (en el login falso el `code` es el usuario; `invalid` falla). Tokens cifrados con `ENCRYPTION_KEY`; nunca salen de la API. Una cuenta de la red solo en una persona (`SOCIAL_ACCOUNT_IN_USE`) y una activa por red y persona (`SOCIAL_ACCOUNT_ALREADY_CONNECTED`); reconectar la misma la reactiva. Nueva variable `SOCIAL_PROVIDER` (`fake`); producción no arranca con ella.
- **Seed demo:** se añadió la nota del revisor de «Clip con música» (texto de S4·✕). Los videos de María ya estaban en los estados de las capturas.
- **Pendiente:** video explicativo desde Storage (URL firmada; hoy solo enlaces externos y el seed no tiene ninguno), chat con el admin (fase 8), cola de revisión en el panel (fase 5), jobs de vistas y cierre de ventana, proveedor real de TikTok (falta la aprobación).

---

## 2026-12-12 · Foto de demo completa y estable

- **Decisión:** `demo:snapshot` junta países, Trabajos, Mi dinero y Publicar (`demoEndpoints(db)` en `apps/api/scripts/demo-endpoints.ts`). Claves: `"GET /v1/ruta"` con la sesión de María y `"GUEST GET /v1/ruta"` sin sesión (`snapshotKey(path, { guest })`). Formato documentado en `demo-snapshot.ts` y en `apps/mobile/src/lib/demo/README.md`. **Motivo:** la misma ruta responde distinto con y sin sesión (privadas con candado).
- **Decisión — estable entre ejecuciones:** reloj fijo `DEMO_NOW` (2026-12-12 15:00 UTC) para el seed y la API (nuevo `now` en `createApp`, que usan Trabajos y Mi dinero), y al final cada UUID se cambia por uno fijo (`00000000-0000-7000-8000-00000000000N`) en orden de aparición, en claves y cuerpos a la vez. **Motivo:** el seed usa UUID v7 aleatorios en 20 tablas; fijarlos a mano en el seed era mucho cambio y frágil. **Alternativas:** UUID constantes en `seeds/demo.ts`; dejar la foto cambiar en cada ejecución (diffs enormes). **Límite:** si se añade una ruta que muestra IDs nuevos antes que otros, los números fijos se reordenan (la foto sigue siendo coherente).

---

## 2026-12-12 · Una sola base para `Idempotency-Key`

- **Decisión:** `apps/api/src/lib/idempotency.ts` es la única implementación (reservar, guardar respuesta, soltar). Encima hay dos formas de usarla: `runIdempotent` (la clave, el dinero y la respuesta en **una** transacción: retiros y cuentas para cobrar) y el middleware `middleware/idempotency.ts` (reserva antes de la ruta y guarda la respuesta 2xx después: Trabajos y videos, cuyos servicios abren su propia transacción). Mismas reglas en las dos: formato de la clave de `@billete/shared` (8–128 caracteres), 24 h, `IDEMPOTENCY_KEY_MISMATCH` y `IDEMPOTENCY_KEY_IN_PROGRESS` (el middleware antes respondía `CONFLICT`). **Motivo:** un solo sitio con las reglas sin perder la garantía transaccional del retiro. **Alternativas:** pasar todo al middleware (el retiro perdería la garantía de «todo o nada»), o pasar todo a `runIdempotent` (obliga a cada servicio a recibir la transacción de fuera).

---

## 2026-12-12 · camelCase en toda la API

- **Decisión:** todo el JSON de la API (lo que entra y lo que sale) va en camelCase, también Mi dinero, «Tus datos», cuentas para cobrar y retiros (`availableCents`, `payoutAccountId`, `destinationMasked`, `expectedBy`…). Las columnas de la base siguen en snake_case. Se corrigió el ejemplo del CLAUDE.md §11. **Motivo:** una sola convención para la app; Trabajos, países y la paginación (`nextCursor`) ya la usaban. **Alternativas:** snake_case en todo (habría que cambiar Trabajos y la app).
- **No cambia:** lo que se guarda en jsonb y no sale por la API tal cual (`outbox_events.payload`, `submissions.checklist_confirmed`, `notifications.body_params`) y el cuerpo de los webhooks falsos (imita el formato del proveedor).

---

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
- **Decisión — JSON en camelCase** (`rateCents`, `endsAt`), como `/v1/countries`. Vale también para el dinero (`availableCents`, `pendingCents`…): ver la entrada «camelCase en toda la API».
- **Códigos de error nuevos:** `CAMPAIGN_ENDED`, `CAMPAIGN_FULL`, `CAMPAIGN_NOT_FULL`, `ACCESS_REQUIRED`, `ACCESS_NOT_NEEDED`, `ACCESS_REJECTED` e `INVITE_CODE_INVALID`, con su texto en `locales/es/errors.json`.
- **Pendiente:** la tarjeta Billetera de S1 (`/v1/me/balance`, fase 6); avisar a la marca de un pedido nuevo y a la persona cuando se decide (fase 5 y 8, outbox); `imageUrl` es `null` en el seed (no hay imágenes en Storage).

---

## 2026-12-12 · API de «Mi dinero» y retiros (fases 6 y 7, solo servidor)

- **Decisión — rutas** (siguen CLAUDE.md §11, `me/` para lo de la persona, en vez de `/v1/wallet`): `GET /v1/me/balance`, `GET /v1/me/movements`, `GET /v1/me/pending-earnings`, `GET|PUT /v1/me/kyc`, `GET /v1/me/payout-methods`, `GET|POST /v1/me/payout-accounts`, `DELETE /v1/me/payout-accounts/:id`, `GET|POST /v1/payouts`, `GET /v1/payouts/:id` y `POST /v1/webhooks/:provider`. Campos en camelCase, como el resto de la API (decidido el 2026-12-12 al unir las fases 3, 6 y 7; la paginación ya usaba `nextCursor`). Esquemas en `@billete/shared` (`wallet.ts`, `payouts.ts`). **Motivo:** CLAUDE.md manda sobre la propuesta del plan. **Alternativas:** `/v1/wallet`.
- **Decisión — saldos:** siempre desde el ledger (`modules/ledger`), que revisa en el servicio que cada asiento sume 0 antes de escribir (la base lo vuelve a revisar). «Movimientos» = lo que entró y salió de «Tu dinero» (`available`), una fila por transacción; lo «en camino» se explica aparte, por video, con su fecha de fin de conteo. La API decide el aviso de arriba: `payout_in_flight` o `payout_failed` (hasta que la persona guarde otra cuenta o pida otro retiro), y devuelve `missingCents` y `pendingCoversMissing` para «Te faltan $X» (la app no calcula). **Alternativas:** movimientos por entrada del ledger (mostraría la comisión y el retiro mezclados con cuentas del sistema).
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
