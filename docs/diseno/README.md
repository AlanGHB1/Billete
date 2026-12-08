# Diseño · «Billete Simple»

## Qué hay en esta carpeta

| Archivo | Qué es | ¿Manda? |
|---|---|---|
| `Billete Simple · Mapa.html` | **El mapa completo**: 82 pantallas en 26 secciones, con notas y flechas de navegación. Incluye la prueba de la paleta Luma (claro y oscuro) y las paletas de referencia. | **Sí. Es la fuente de verdad.** |
| `Billete Simple.html` | Versión anterior: comparativa «actual vs. simple» de 5 pantallas (S1–S5). | No, solo referencia. Quedó superada por el mapa (ej.: usa `#BILLETE` y el video en S3; el mapa usa el hashtag de la campaña y «Haz el recorrido»). |
| `Billete Simple.md` | Texto de introducción de la comparativa anterior. | No. |
| `indice.md` | Índice en texto de las 82 pantallas del mapa (código, notas, a dónde lleva cada una). Generado. | Es el mapa en texto. |
| `pantallas/` | Capturas sueltas de cada pantalla del mapa. **No se versiona.** | — |

Para regenerar `indice.md` y `pantallas/` (por ejemplo, si llega un mapa nuevo):

```
pnpm design:extract
```

## Cómo usar el diseño al construir

- **Flujo, textos, jerarquía y estados:** del mapa.
- **Colores:** el mapa está dibujado con el azul anterior (`#0071E3`), salvo la sección «Prueba · claro y oscuro Luma». **Al construir se usan los tokens Luma** de `packages/ui-tokens` (ver CLAUDE.md §5). Ningún hex del mapa se copia a un componente.
- **«Avisos» se dice «Notificaciones»** en toda la app (CLAUDE.md §5).
- **Hashtag:** cada campaña define el suyo (en el mapa, `#WarzoneClips`).
- **Si una pantalla no existe en el mapa:** se propone con los mismos componentes y se anota en `docs/decisiones.md`.
- Las diferencias encontradas entre el mapa y el CLAUDE.md están en `docs/decisiones.md › Preguntas abiertas`.

## Paleta Luma (leída del mapa: secciones «Paletas de color» y «Prueba · claro y oscuro»)

Complementa la tabla del CLAUDE.md §5 con lo que el mapa agrega:

| Token | Claro | Oscuro |
|---|---|---|
| Pastel lila (tarjeta) | `#DEC4F2` · 95 % | `#DEC4F2` · 38 % |
| Pastel azul | `#C3D7F2` · 95 % | `#C3D7F2` · 30 % |
| Pastel durazno | `#F3DDD1` · 95 % | `#F3DDD1` · 28 % |
| Pastel menta | `#D0E2D6` · 90 % | `#D0E2D6` · 22 % |
| Barra de pestañas | `rgba(255,255,255,.72)` | `rgba(38,37,43,.82)` |
| Pestaña activa | lila 80 % | lila 16 % |
| Chip EMV (tarjeta) | `#EDE7F6` | `#3A3842` |
| Punto de notificación nueva | `#E08A8A` | `#E08A8A` |
| Avatar | degradado hacia `#E2D4F7` | degradado hacia `#E2D4F7` |
| En camino | texto `#9A6F12` sobre `#F4E7BE` | texto `#F4E7BE` sobre fondo tenue del mismo tono |

**En la app, cuatro colores claros son más oscuros que en el mapa** (texto secundario, dinero, «en camino» y rojo), para llegar a contraste AA: se usan los de `packages/ui-tokens` y el CLAUDE.md §5 (decisión del 2026-12-07).

Los tamaños de letra, espaciados y radios no vienen como valores en el mapa (son capturas): se miden de las capturas y se fijan en `packages/ui-tokens`, anotando la decisión.
