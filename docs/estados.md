# Máquinas de estado

Fuente: CLAUDE.md §9, más lo que agrega el mapa de diseño (los códigos entre paréntesis son pantallas del mapa).
En la API, cada máquina vive en `modules/<módulo>/state.ts` como un mapa `{ desde: [hacia…] }`. Cualquier otra transición lanza `INVALID_TRANSITION`.

> **Propuesta** = texto que no está ni en el CLAUDE.md ni en el mapa. Hay que confirmarlo antes de usarlo (ver `docs/decisiones.md › Preguntas abiertas #8`).

---

## Video enviado (`submissions.status`)

```mermaid
stateDiagram-v2
  [*] --> submitted
  submitted --> in_review: review
  in_review --> counting: accept
  in_review --> rejected: reject
  rejected --> appealed: appeal
  appealed --> counting: accept
  appealed --> rejected_final: reject
  counting --> payable: window_closed
  payable --> paid: released
  paid --> [*]
  rejected_final --> [*]
```

| Estado           | Texto en la app                                          | Etiqueta        | De dónde sale                                                                                                         |
| ---------------- | -------------------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------- |
| `submitted`      | «En revisión · menos de 1 hora»                          | neutra          | Mapa S4e: apenas se envía, en Mi trabajo aparece «En revisión».                                                       |
| `in_review`      | «En revisión · menos de 1 hora»                          | neutra          | CLAUDE.md §9 · mapa S4                                                                                                |
| `counting`       | «Contando vistas»                                        | acción (suave)  | CLAUDE.md §9 · mapa S4                                                                                                |
| `payable`        | **Propuesta:** «Revisando tus vistas»                    | neutra          | El mapa (P2) dice «cuando termina, lo revisamos y el video pasa a «Te pagamos»», pero no le pone texto a ese momento. |
| `paid`           | «Te pagamos»                                             | dinero          | CLAUDE.md §9 · mapa S4                                                                                                |
| `rejected`       | «No se aceptó» + el motivo                               | peligro (suave) | CLAUDE.md §9 · mapa S4 y S4·✕                                                                                         |
| `appealed`       | **Propuesta:** «Lo revisamos otra vez»                   | neutra          | Es el título de la pantalla S4·✓.                                                                                     |
| `rejected_final` | **Propuesta:** «No se aceptó», sin «No estoy de acuerdo» | peligro (suave) | El mapa (S4·?) permite apelar una sola vez por video.                                                                 |

**Reglas que agrega el mapa**

- **Una sola apelación por video** (S4·?).
- La apelación se responde en **2 días** (S4·✓). Si se acepta, «cuenta las vistas desde el día que lo subiste»: falta aclarar qué día es (pregunta abierta #9).
- **Motivos de rechazo** más comunes (recorrido «Video no aceptado»): música con derechos de autor, falta el hashtag del trabajo y video no vertical. Van a un enum `rejection_reason_code`, con el texto del motivo y qué hacer.
- **Motivos de la apelación** (S4·?): música libre, sí tiene el hashtag, sí es vertical y otra, más un comentario opcional.
- Si el trabajo termina, **los videos ya enviados siguen contando vistas** hasta su `counting_ends_at` (S4·fin).

**No está en el mapa (hay que proponerlo; CLAUDE.md §10.1):**

- cómo se ve un video con las ganancias congeladas (puntaje 40–69);
- cómo se ve un video al que no se le pagan las vistas sospechosas (puntaje 70 o más), con su opción de apelar.

### Dinero de un video

- En `counting`: cada captura crea un `earning_accrual` en la cuenta `pending` del usuario («en camino»).
- En `payable → paid`: `earning_release` mueve el dinero de `pending` a `available`.

---

## Retiro (`payouts.status`)

```mermaid
stateDiagram-v2
  [*] --> requested
  requested --> processing
  processing --> completed: provider_ok
  processing --> failed: provider_fail
  failed --> reversed: auto
  completed --> [*]
  reversed --> [*]
```

| Estado                | Dinero (ledger)                                                                                  | Lo que ve la persona                                                                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `requested`           | `payout`: `available → payout_clearing` (y `fee`: `available → fees`, si hay comisión)           | S5c «¡Listo! Tu dinero llega en 1 o 2 días»                                                                                                        |
| `processing`          | —                                                                                                | S5·→ «Retiro en camino»: Enviado → PayPal lo procesa → Llega, con fecha límite y «Escríbenos» si pasan más de 2 días                               |
| `completed`           | `payout_settlement`: `payout_clearing → external`                                                | Movimiento «Retiraste a PayPal»                                                                                                                    |
| `failed` → `reversed` | `payout_reversal`: `payout_clearing → available` (y `fees → available`: se devuelve la comisión) | S5·! «Tu retiro no llegó · No perdiste nada: te devolvimos los $X a tu Billetera», el botón «Corregir mi correo» y el movimiento «Retiro devuelto» |

---

## Acceso a una campaña privada (`campaign_access_requests.status`)

```mermaid
stateDiagram-v2
  [*] --> pending
  [*] --> approved: código de invitación válido
  pending --> approved
  pending --> rejected
```

- S2b «Pedir acceso»: requisitos que ya cumples y código de invitación (opcional).
- S2c «¡Pedido enviado!»: «Te avisamos en 1 o 2 días» (el canal es la pregunta abierta #5).

---

## Trabajo (`campaigns.status`)

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> active
  active --> full: sin lugares
  full --> active: se abren lugares
  active --> ended: termina la fecha
  full --> ended: termina la fecha
  ended --> [*]
```

| Estado   | Lo que ve la persona                                                                                                                            |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `active` | S2: «Termina en 6 días» o «Quedan 40 lugares»                                                                                                   |
| `full`   | S2: «Se llenó · sin lugares por ahora» + «Ver detalles». S3·lleno: «Este trabajo se llenó», «Avísame si se abren lugares», «Ver otros trabajos» |
| `ended`  | S4·fin: «Trabajo terminado»: ya no se suben videos y los que hay siguen contando vistas. En Inicio: «Terminó · ganaste $3.90»                   |

«Avísame si se abren lugares» necesita guardar quién pidió el aviso. La propuesta de tabla está en `docs/modelo-datos.md`.
