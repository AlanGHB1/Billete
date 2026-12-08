# Índice del mapa «Billete Simple · Mapa»

> Generado con `pnpm design:extract` a partir de `docs/diseno/Billete Simple · Mapa.html`.
> No lo edites a mano: vuelve a generarlo si cambia el mapa.
> Las capturas quedan en `docs/diseno/pantallas/` (no se versionan).

82 pantallas en 26 secciones. «Captura» indica el archivo y, entre paréntesis, el `id` interno del mapa.

## Entrada

Al abrir la app por primera vez · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| R1 | Bienvenida | Al abrir la app. · Logo y una frase: «Gana dinero con tus videos» · Crear cuenta / Ya tengo cuenta · Mirar sin cuenta | R2, S2 | 00-00-R1.webp (R1) |
| R2 | Crear cuenta | El país se detecta por el número (e IP) y solo se confirma: «¿Vives en Venezuela? Sí, vivo aquí / No, cambiar». Lo mínimo, con las casillas «Tengo 18 años o más» y «Acepto los Términos y la Política de privacidad». Sin las dos, Continuar, Apple y Google quedan apagados. · Número de teléfono y código por SMS · O Apple / Google · Nombre y país | R3 | 00-01-R2.webp (R2) |
| R3 | Así funciona | Los 3 pasos y «Haz el recorrido», que abre el recorrido guiado sobre la app. · Los 3 pasos con dibujo: Elige, Publica, Cobra · Video de 30 segundos · Botón «Empezar» | S1 («Empezar»), A1 | 00-02-R3.webp (R3) |
| S1 | Inicio | Con campana de avisos arriba. La tarjeta Billetera de la versión completa, «Tu siguiente paso» (Elige / Publica / Cobra) y tus trabajos. | S2, S5, S6, S7 | 00-03-S01.webp (S01) |

## Ya tengo cuenta

Entrar · recuperar si cambiaste de número · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| R2b | Entrar | Desde R1 «Ya tengo cuenta» (es la alternativa a R2). Teléfono y código por mensaje; al entrar va a Inicio. Si cambiaste de número: «¿Cambiaste de número?». · Teléfono y código de 4 números · «Mandar el código otra vez» · O Apple / Google | R2d («¿Cambiaste de número?») | 01-01-E1.webp (E1) |
| R2d | ¿Cambiaste de número? | Número nuevo y cómo confirmamos que eres tú: con tu TikTok conectado o con tu cédula (si ya cobraste). · Con mi TikTok · Con mi cédula · «No tengo ninguno de los dos» → Ayuda | R2e («Continuar») | 01-02-REC1.webp (REC1) |
| R2e | Confirma tu número nuevo | Código al número nuevo. Tu número viejo ya no entra; tu dinero y tus videos se quedan. |  | 01-03-REC2.webp (REC2) |

## Términos

Pantalla lateral de R2 · se abre desde las casillas · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| R2c | Términos y privacidad | Pantalla lateral: se abre al tocar «Términos» o «Política de privacidad» en las casillas de R2 (y de S0c). «Entendido» vuelve a la pantalla de la que viniste. · 18+ obligatorio para cobrar · Vistas reales · No vendemos tus datos · puedes borrar tu cuenta |  | 02-01-TE1.webp (TE1) |

## País

Pantalla lateral de R2 · prefijo y formas de cobro · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| R2f | ¿En qué país vives? | Solo si tocas «No, cambiar» en R2/S0c. 8 países de LATAM con su prefijo; abajo, cómo cobras en ese país (PayPal, Binance, Nequi, Yape…) y «Siempre te pagamos en dólares». |  | 03-01-CT1.webp (CT1) |

## Solo mirar

Sin cuenta · campañas privadas con candado · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| S0a | Trabajos · solo mirar | Desde «Solo quiero mirar». Ves los trabajos sin cuenta; al tocar cualquiera te pide registrarte. Las campañas privadas salen con candado y sin detalles. · Cualquier trabajo → Inicia sesión · Privadas: foto borrosa, candado y «Privada» · En las privadas no se ve la marca ni cuánto paga | S0b («Tocar un trabajo») | 04-00-G1.webp (G1) |
| S0b | Inicia sesión | Se abre al tocar cualquier trabajo sin cuenta. · «Crea tu cuenta para continuar» · Crear mi cuenta / Ya tengo cuenta | S0c («Crear mi cuenta») | 04-01-G2.webp (G2) |
| S0c | Crear cuenta · vuelve al trabajo | Desde S0b. Igual que R2, pero arriba dice a qué trabajo te llevamos después. · «Después te llevamos a: Streamer de Warzone» · Al terminar abre ese trabajo (S3) |  | 04-02-G3.webp (G3) |
| S0d | Entrar · vuelve al trabajo | Desde S0b «Ya tengo cuenta». Al entrar abre el trabajo que tocaste (S3). |  | 04-03-G4.webp (G4) |

## Elige y publica

Trabajos → detalle → conectar redes (1ª vez) → subir tu video · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| S2 | Trabajos | Tarjetas grandes, una por fila, con filtros de nombre claro. Las campañas privadas dicen «Privada · por invitación» y tienen el botón «Pedir acceso». | S3 («Quiero este») | 05-00-S02.webp (S02) |
| S3 | Detalle del trabajo | «Haz el recorrido de este trabajo» (en lugar del video), cuánto te pagan con calculadora y 3 reglas. | S4 («Quiero este trabajo») | 05-01-S03.webp (S03) |
| S4 | Mi trabajo | Lo ganado y «Subir mi video»; luego «Cómo hacer tu video» (video de 1 min + 4 pasos) y «¿Dudas? Escríbele al admin»; abajo tus videos con su estado. Tocar un video «No se aceptó» abre su detalle. | S4b («Subir mi video»), S3 | 05-02-S04.webp (S04) |
| S4b | Conecta tus redes (1ª vez) | Antes del primer video. Así contamos las vistas y sabemos que el video es tuyo. · TikTok o Instagram · «No publicamos nada por ti» · «Ahora no» | S4c («Conectar») | 05-03-V0a.webp (V0a) |
| S4c | Redes conectadas | Confirmación y botón «Subir mi video». También se abre desde Perfil › Mis redes. | S4a («Subir mi video») | 05-04-V0b.webp (V0b) |
| S4a | Subir mi video | Hoja corta. Si algo falla se ve la fila «Errores al subir»; al enviar el primero, «¿Activamos las notificaciones?». · Pega el link de tu video · Confirmas tú las 3 reglas: vertical, #WarzoneClips, mención · Botón «Enviar» | S4 | 05-05-V1.webp (V1) |
| S4f | Video: cómo hacer tu video | Desde Mi trabajo › «Mira cómo se hace». Video de 1 minuto con subtítulos en español. |  | 05-06-VT1.webp (VT1) |
| S4g | Chat con el admin | Desde Mi trabajo › «¿Dudas? Escríbele al admin». Chat con quien lleva la campaña, solo para dudas del trabajo; dinero y cuenta van a Ayuda. |  | 05-07-CH1.webp (CH1) |

## Campaña privada

Con sesión: se pide acceso · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| S2b | Pedir acceso | Desde S2. Con sesión, las campañas privadas se ven con «Privada · por invitación» y el botón «Pedir acceso». · Requisitos que ya cumples · Código de invitación opcional · Botón «Pedir acceso» | S2c | 06-00-PA1.webp (PA1) |
| S2c | ¡Pedido enviado! | Te avisamos con un mensaje en 1 o 2 días. |  | 06-01-PA2.webp (PA2) |

## Cobra

Retirar dinero · la 1ª vez pide tus datos y tu cuenta · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| S5 | Mi dinero | La tarjeta Billetera de la versión completa, el botón «Retirar mi dinero», lo que está en camino y movimientos. | S5a («Retirar») | 07-00-S05.webp (S05) |
| S5a | Tus datos (1ª vez) | Solo el primer retiro. · Nombre como en tu documento · Ciudad y dirección · Se piden una sola vez | S5a2 | 07-01-W1.webp (W1) |
| S5a2 | Cuenta para cobrar (1ª vez) | Solo el primer retiro: PayPal o Binance y el correo o Pay ID donde llega el dinero. · PayPal: correo · Binance: Pay ID · Aviso: revisa que esté bien escrito | S5b | 07-02-Wc.webp (Wc) |
| S5b | ¿Cuánto y a dónde? | Una sola pantalla. · Monto con botones $5 / $10 / Todo · PayPal o Binance · Botón «Retirar» | S5c | 07-03-W2.webp (W2) |
| S5c | ¡Listo! | Confirmación. · «Tu dinero llega en 1 o 2 días» · Volver a Inicio | S1 | 07-04-W3.webp (W3) |

## Primera vez

Inicio y Mi dinero en $0 · menos de $5 · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| S1·0 | Inicio · primera vez | Usuario nuevo: tarjeta en $0.00, «Tu siguiente paso» en Elige y «Todavía no tienes trabajos». · «Tu primer dinero llega con tu primer video» · Paso 1 · Elige marcado · Botón «Ver trabajos» |  | 08-00-IN1.webp (IN1) |
| S5·0 | Mi dinero · primera vez | En $0: «Retirar» apagado, «Así llega tu dinero» en 3 pasos y «Aún no hay movimientos». |  | 08-01-BN1.webp (BN1) |
| S5·<5 | Mi dinero · menos de $5 | Con $3.70: «Te faltan $1.30 para retirar» con barra de progreso, «Retirar» apagado y «Hacer otro video para llegar antes». |  | 08-02-BP1.webp (BP1) |

## Errores

Link no válido · no cumple las reglas · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| S4a·! | Link no válido | El texto pegado no es un link de TikTok/Instagram: borde rojo, por qué, cómo copiarlo bien y el recorrido paso a paso. |  | 09-00-ER1.webp (ER1) |
| S4a·!! | Faltan reglas por confirmar | No es una revisión automática: la persona marca cada regla. Las que faltan salen en rojo con cómo arreglarlas, y «Enviar» queda apagado hasta marcarlas todas. · ☐ Es vertical → grábalo de pie · ☐ Tiene #WarzoneClips → agrégalo en la descripción · «Enviar» apagado hasta marcar todo |  | 09-01-ER2.webp (ER2) |

## Video no aceptado

Por qué · subir otro · pedir otra revisión · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| S4·✕ | Video no aceptado | Desde S4, al tocar un video «No se aceptó». El motivo exacto y qué hacer: «Subir otro video» o «No estoy de acuerdo». | S4·? («No estoy de acuerdo») | 10-00-RD1.webp (RD1) |
| S4·? | Pide otra revisión | Por qué crees que está bien (música libre, sí tiene #WarzoneClips, sí es vertical, otra) y un comentario opcional. Una vez por video. | S4·✓ («Pedir otra revisión») | 10-01-AP1.webp (AP1) |
| S4·✓ | Lo revisamos otra vez | Una persona responde en 2 días. Si te damos la razón, cuenta las vistas desde el día que lo subiste. |  | 10-02-AP2.webp (AP2) |

## Avisos

Permiso tras el primer video · lista desde la campana · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| S4d | ¿Activamos las notificaciones? | Después de enviar el primer video. Explica qué notificaciones mandamos antes de que el teléfono pida permiso. Botón «Sí, activar notificaciones». · Video aceptado · te pagamos · una marca te acepta · «Sí, avísame» / «Ahora no» |  | 11-00-AV1.webp (AV1) |
| S8 | Avisos | Desde la campana de Inicio (con punto rojo si hay nuevos). Cada aviso abre su pantalla. · Nuevos y Antes · Aceptado, pagado, marca te aceptó, no se aceptó, dinero llegó |  | 11-01-AV2.webp (AV2) |

## Después de enviar

Confirmación y estado «En revisión» · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| S4e | ¡Video enviado! | A partir del 2º video (el 1º muestra «¿Activamos las notificaciones?»). Lo revisamos en menos de 1 hora; en Mi trabajo aparece «En revisión». · Video con «En revisión» · Listo / Subir otro video |  | 12-00-VE1.webp (VE1) |

## Trabajo lleno o terminado

Sin lugares · ya terminó · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| S3·lleno | Trabajo lleno | Desde S2 «Ver detalles» en un trabajo sin lugares. Aviso «Este trabajo se llenó», «Avísame si se abren lugares» y «Ver otros trabajos». |  | 13-00-TL1.webp (TL1) |
| S4·fin | Trabajo terminado | Desde Inicio › Tus trabajos. Ya no se suben videos; los que hay siguen contando vistas hasta el 19 de octubre. |  | 13-01-TT1.webp (TT1) |

## Después de retirar

En camino · falló · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| S5·→ | Retiro en camino | Desde S5c «Ver cómo va mi retiro». Enviado → PayPal lo procesa → llega, con fecha límite y «Escríbenos» si pasan más de 2 días. |  | 14-00-RT1.webp (RT1) |
| S5·! | Retiro que falló | El correo de PayPal no existe: el dinero vuelve a la tarjeta y el botón «Corregir mi correo» abre la cuenta para cobrar. |  | 14-01-RT2.webp (RT2) |

## Escríbenos

Una persona responde en 24 h · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| S7a | Escríbenos | Desde Ayuda («¿No encuentras tu respuesta?»), Retiro en camino y Recuperar cuenta. Tema, mensaje, captura opcional y número para responder. | S7b («Enviar») | 15-00-ESC1.webp (ESC1) |
| S7b | ¡Mensaje enviado! | Respuesta en menos de 24 horas por mensaje y en Avisos. |  | 15-01-ESC2.webp (ESC2) |

## Sin conexión y errores

Se usan en cualquier pantalla · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| X1 | No hay conexión | Pantalla completa cuando no carga nada. «Tu dinero y tus videos están a salvo» y «Reintentar». |  | 16-00-SC1.webp (SC1) |
| X2 | Algo salió mal | Error general: «No es tu culpa», «Reintentar» y «Si sigue pasando, escríbenos». |  | 16-01-SC2.webp (SC2) |
| X3 | Aviso sin conexión | Si la señal se va mientras usas la app: aviso oscuro arriba («ves lo último que cargamos») y la pantalla sigue visible. Ejemplo en Mi dinero. |  | 16-02-SC3.webp (SC3) |

## Perfil y ayuda

Siempre a mano · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| S6 | Perfil | Desde el avatar. · Foto y nombre · Mis datos y cómo cobro · Ayuda: preguntas y recorridos · Avisos · Tamaño de letra · Términos y privacidad · Cerrar sesión | S7 | 17-00-P1.webp (P1) |
| S7 | Ayuda | Preguntas frecuentes; cada una abre un recorrido guiado sobre la app. | A1, L1, P1, R1 | 17-01-H1.webp (H1) |
| S6a | Mis datos | Foto, nombre y teléfono; y los datos para cobrar (como en tu cédula). «Guardar cambios». |  | 17-02-MD.webp (MD) |
| S6b | Cómo cobro | PayPal principal, agregar Binance, cambiar cuenta (con código por mensaje), tus datos y tus retiros. |  | 17-03-CC.webp (CC) |
| S6c | Mis redes | TikTok conectado, conectar Instagram y «Desconectar TikTok» con aviso de lo que pasa. |  | 17-04-MR.webp (MR) |
| S6d | Términos y privacidad | Desde Perfil. Lo que aceptaste, siempre a mano. «Volver a Perfil». |  | 17-05-TEP.webp (TEP) |
| S6e | Borrar mi cuenta | Desde Mis datos. Avisa si aún tienes dinero («Primero retirar mi dinero») y qué se borra. · «No se puede deshacer» · Aviso del dinero que te queda · Borrar mi cuenta en rojo |  | 17-06-BC.webp (BC) |

## Ajustes

Cerrar sesión · avisos · tamaño de letra · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| S6f | ¿Cerrar sesión? | Desde Perfil › Cerrar sesión. «Tu dinero y tus videos se quedan», cómo volver a entrar, y «Seguir con mi sesión» como botón principal. |  | 18-00-CS1.webp (CS1) |
| S6g | Ajustes de avisos | Desde Perfil › Avisos o «Ajustes» en S8. Interruptores: Mi dinero, Mis videos, Trabajos nuevos, Novedades. Recomienda dejar «Mi dinero» encendido. |  | 18-01-AA1.webp (AA1) |
| S6h | Tamaño de letra | Desde Perfil. Por defecto «Igual que en mi teléfono»; o Normal / Grande / Muy grande solo para Billete, con vista previa. |  | 18-02-TX1.webp (TX1) |
| S1·A+ | Inicio con letra grande | Cómo se ve Inicio con el texto grande del teléfono: el texto crece 30% y los botones y etiquetas se reacomodan sin cortarse. |  | 18-03-TX2.webp (TX2) |

## Prueba · claro y oscuro Luma

Solo Inicio · misma paleta en los dos modos · *Prueba*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| Claro | Luma claro · pareja del oscuro | Inicio claro con la paleta Luma (la misma familia que el oscuro O2): fondo sólido #F4F3F8, tarjeta con los 4 pasteles, botón tinta violeta #3E3A52, enlaces #6B5B95, dinero salvia #3F8A5E. |  | 19-00-LVC.webp (LVC) |
| O2 | Luma oscuro · Sólido | Modo oscuro elegido: carbón #1A191E sólido, burbujas con el pastel Luma muy bajo, tarjeta con lila, azul, durazno y menta suaves; botón lila #E2D4F7 con texto oscuro; dinero en menta. |  | 19-01-LV2.webp (LV2) |

## Paletas de color

Claro actual · claro Luma (propuesta) · oscuro · *Referencia*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| Paleta | Paleta · modo claro | Colores del modo claro: fondo #F2F2F7, burbujas blancas, gradiente Billetera (rosa, azul, lila, menta), azul #0071E3 para acciones, verde #1A7F4B solo para dinero, ámbar #A35A00 y rojo #D70015. |  | 20-00-PAL1.webp (PAL1) |
| Paleta | Paleta · modo claro (Luma) | Propuesta: el modo claro con la misma familia que el oscuro. Mismos 4 pasteles (más fuertes), acción en tinta violeta #3E3A52 con texto blanco, enlaces #6B5B95, dinero en verde salvia #3F8A5E y en camino mantequilla #F4E7BE. |  | 20-01-PAL3.webp (PAL3) |
| Paleta | Paleta · modo oscuro (Luma O2) | Colores del modo oscuro elegido: fondo #1A191E sólido, burbujas #242329, pasteles Luma bajos en la tarjeta, botón lila #E2D4F7 con texto #1E1E1E, dinero en menta #A6DDB9 y en camino #F4E7BE. |  | 20-02-PAL2.webp (PAL2) |

## Recorrido · Así funciona

Desde «Haz el recorrido» (R3) o la pregunta «¿Cómo hago mi primer video?» · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| A1 | Elige un trabajo | Mira los trabajos y toca «Quiero este» en el que te guste. | A2 («Siguiente») | 21-00-App1.webp (App1) |
| A2 | Mira cuánto ganarías | Toca un número de vistas y te decimos cuánto ganas con ese trabajo. | A3 («Siguiente») | 21-01-App2.webp (App2) |
| A3 | Sube tu video | Publica en TikTok o Instagram y toca aquí para pegar el link. La primera vez te pedimos conectar tu TikTok. | A4 («Siguiente») | 21-02-App3.webp (App3) |
| A4 | Cobra tu dinero | Cuando tengas $5 o más, toca aquí. La primera vez te pedimos tus datos y tu PayPal o Binance. | S1 | 21-03-App4.webp (App4) |

## Recorrido · Copiar el link

Pregunta «¿Cómo copio el link de TikTok?» · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| L1 | Primero, copia el link en TikTok | En TikTok abre tu video, toca «Compartir» y luego «Copiar enlace». Después vuelve aquí y toca este botón. | L2 («Siguiente») | 22-00-Link1.webp (Link1) |
| L2 | Toca «Pegar» | El link que copiaste aparece solo. No tienes que escribir nada. | L3 («Siguiente») | 22-01-Link2.webp (Link2) |
| L3 | Envíalo | Marca las 3 reglas si tu video las cumple y toca aquí. Una persona lo revisa en menos de 1 hora. | S7 | 22-02-Link3.webp (Link3) |

## Recorrido · Cuándo me pagan

Pregunta «¿Cuándo me pagan?» · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| P1 | Contamos tus vistas 7 días | Mientras dice «Contando vistas», tu video sigue sumando dinero. | P2 («Siguiente») | 23-00-Pago1.webp (Pago1) |
| P2 | Luego te pagamos | Cuando termina, lo revisamos y el video pasa a «Te pagamos». | P3 («Siguiente») | 23-01-Pago2.webp (Pago2) |
| P3 | Dinero en camino | Es lo que todavía está contando vistas. Pronto podrás retirarlo. | P4 («Siguiente») | 23-02-Pago3.webp (Pago3) |
| P4 | Retíralo cuando quieras | Desde $5 lo mandas a tu PayPal o Binance. Si tienes menos, te decimos cuánto te falta. | S7 | 23-03-Pago4.webp (Pago4) |

## Recorrido · Video no aceptado

Pregunta «¿Por qué no se aceptó mi video?» · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| R1 | Aquí ves si no se aceptó | Si un video no cumple las reglas, aparece en rojo en «Tus videos». | R2 («Siguiente») | 24-00-Rechazo1.webp (Rechazo1) |
| R2 | Y aquí, el motivo | Lo más común: música con derechos de autor, falta el hashtag del trabajo o el video no es vertical. | R3 («Siguiente») | 24-01-Rechazo2.webp (Rechazo2) |
| R3 | Sube otro video | Puedes volver a intentarlo cuando quieras. Antes de enviarlo, confirma que cumple las reglas. | S7 | 24-02-Rechazo3.webp (Rechazo3) |

## Recorrido · Cómo se hace

Desde S3 «Haz el recorrido de este trabajo» · *Diseñado*

| Código | Pantalla | Qué hace | Lleva a | Captura (id) |
|---|---|---|---|---|
| T1 | Qué tienes que hacer | Mira el stream, busca las mejores jugadas y recórtalas en videos cortos de 15 a 45 segundos. | T2 («Siguiente») | 25-00-Trab1.webp (Trab1) |
| T2 | Cuánto ganas | Te pagan $2 por cada 1.000 vistas. Toca un número para ver cuánto ganarías. | T3 («Siguiente») | 25-01-Trab2.webp (Trab2) |
| T3 | Cumple las 3 reglas | Video vertical de 15 a 45 segundos, con #WarzoneClips, mencionando al streamer y sin música con derechos de autor. | T4 («Siguiente») | 25-02-Trab3.webp (Trab3) |
| T4 | Empieza | Toca aquí cuando lo tengas claro. Después subes tu video desde «Mi trabajo». |  | 25-03-Trab4.webp (Trab4) |
