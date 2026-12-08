# Glosario de la app

Vocabulario oficial de la UI, sacado del mapa «Billete Simple · Mapa» y del CLAUDE.md §5.
Los textos viven en `apps/mobile/locales/es/*.json`, nunca sueltos en el código.

## Tono

- **Español latino neutro, con tuteo.** Frases cortas y palabras de todos los días.
- **Los errores dicen qué pasó y qué hacer**: «El texto pegado no es un link de TikTok… así se copia bien», no «URL inválida».
- **Tranquilizar cuando hay dinero en juego**: «No perdiste nada», «Tu dinero y tus videos están a salvo».
- **Sin jerga técnica ni financiera**: nada de «balance», «transacción», «KYC», «apelación» ni «ledger».

## Palabras oficiales

| Se dice                                                                                     | Para                                                              | No se dice                                                     |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------- |
| **Trabajo**                                                                                 | Lo que publica una marca (en el código y en el panel: _campaign_) | campaña (solo aparece en el chat: «Carlos lleva esta campaña») |
| **Quiero este** / **Quiero este trabajo**                                                   | Unirse a un trabajo                                               | postularse, aplicar                                            |
| **Estás dentro**                                                                            | Ya te uniste al trabajo                                           | inscrito                                                       |
| **Privada · por invitación** · **Pedir acceso** · **código de invitación**                  | Trabajos privados                                                 | restringido                                                    |
| **Se llenó · sin lugares por ahora** · **Avísame si se abren lugares**                      | Trabajo sin cupos                                                 | agotado                                                        |
| **Tu siguiente paso**: **Elige · Publica · Cobra**                                          | Los 3 pasos de la app                                             | onboarding                                                     |
| **Subir mi video** · **Pega el link de tu video** · **Enviar mi video**                     | Enviar el link de un video publicado                              | URL, enlace (salvo «Copiar enlace», que es el botón de TikTok) |
| **En revisión · menos de 1 hora** · **Contando vistas** · **Te pagamos** · **No se aceptó** | Estados de un video (ver `docs/estados.md`)                       | pendiente, aprobado, rechazado                                 |
| **Pide otra revisión** · **No estoy de acuerdo** · **Lo revisamos otra vez**                | Apelar un video no aceptado                                       | apelación, disputa                                             |
| **Mi dinero**                                                                               | La pestaña y la pantalla S5                                       | Billetera (como pestaña)                                       |
| **Tu Billetera**                                                                            | La tarjeta con el saldo                                           | —                                                              |
| **Tu dinero**                                                                               | Lo que puedes retirar (`available`)                               | balance, saldo disponible                                      |
| **En camino**                                                                               | Lo que todavía está contando vistas (`pending`)                   | pendiente                                                      |
| **esta semana**                                                                             | Lo ganado en la semana («+$4.20 esta semana»)                     | —                                                              |
| **Movimientos** · **Ganaste** · **Retiraste a PayPal** · **Retiro devuelto**                | La lista de lo ganado y lo retirado                               | transacciones                                                  |
| **Retirar mi dinero** · **¿Cuánto quieres retirar?** · **¿A dónde te lo mandamos?**         | El retiro                                                         | cobrar fondos, payout                                          |
| **Tus datos**                                                                               | Nombre como en tu documento, ciudad y dirección (1.er retiro)     | KYC, verificación de identidad                                 |
| **Cuenta para cobrar**                                                                      | El correo de PayPal o el Pay ID de Binance                        | método de pago                                                 |
| **Mis redes** · **Conecta tus redes**                                                       | TikTok o Instagram conectados                                     | vincular cuenta                                                |
| **Código que te llegó por mensaje** · **Mandar el código otra vez**                         | El código de entrada                                              | OTP, token                                                     |
| **¿Cambiaste de número?**                                                                   | Recuperar la cuenta                                               | recuperación                                                   |
| **Recorrido** · **Haz el recorrido**                                                        | Tutorial guiado sobre la app                                      | tutorial                                                       |
| **Escríbenos** · **¿Sobre qué es?**: Mi dinero · Mi video · Mi cuenta · Otra cosa           | Contactar al equipo                                               | soporte, ticket                                                |
| **¿Dudas? Escríbele al admin**                                                              | Chat con quien lleva el trabajo (solo dudas del trabajo)          | soporte                                                        |
| **Notificaciones**                                                                          | La campana, la lista S8 y sus ajustes                             | **avisos** (el mapa dice «Avisos»: se renombra al construir)   |
| **Tamaño de letra** · **Igual que en mi teléfono**                                          | Tamaño del texto                                                  | —                                                              |
| **Sin conexión · ves lo último que cargamos** · **Reintentar**                              | Sin señal                                                         | offline                                                        |
| **Algo salió mal** · **No es tu culpa**                                                     | Error general                                                     | error 500                                                      |
| **Cerrar sesión** · **Seguir con mi sesión**                                                | Salir de la cuenta                                                | logout                                                         |
| **Borrar mi cuenta** · **Primero retirar mi dinero**                                        | Eliminar la cuenta                                                | —                                                              |

**Categorías de trabajo** (S2, cada una con su icono de color): **Recortar videos** · **Editar videos** · **Página de fans** · **Salir en cámara**.

## Formatos (tal como se ven en el mapa)

| Qué                 | Formato                                      | Ejemplo                                                       |
| ------------------- | -------------------------------------------- | ------------------------------------------------------------- |
| Dinero              | `$` + punto decimal + 2 decimales            | `$22.50` · `$0.00`                                            |
| Dinero con signo    | `+` o `−` pegado al `$`                      | `+$12.40` · `−$20.00`                                         |
| Tarifa              | en palabras                                  | «Gana $2 por cada 1.000 vistas» · «Gana $5 por cada video»    |
| Vistas y cantidades | punto de miles                               | `1.000` · `10.000` · `3.400 vistas`                           |
| Fechas              | relativas si son recientes; si no, día y mes | «hoy», «ayer», «12 de octubre»                                |
| Plazos              | en palabras                                  | «Termina en 6 días», «llega en 1 o 2 días», «menos de 1 hora» |

Ojo: **el dinero usa punto decimal (`$22.50`) y las vistas usan punto de miles (`1.000`)**. `formatMoney` (en `packages/shared`) tiene que dar exactamente ese formato, sin importar el `locale` del teléfono.
