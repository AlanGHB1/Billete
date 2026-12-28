/**
 * SOLO PARA DESARROLLO. Lista de pantallas que recorre la flecha de desarrollador (`DevNavigator`),
 * en el orden del mapa de diseño. Se quita antes de publicar la app (ver docs/decisiones.md).
 *
 * `session`: 'out' = la flecha cierra la sesión antes de ir (pantallas de entrada y «Solo mirar»);
 * 'in' = entra con la sesión demo de María sin pedir código; sin valor = da igual.
 * Los IDs son los fijos de la foto de demo (src/lib/demo/snapshot.json).
 */
const WARZONE = '00000000-0000-7000-8000-000000000001';
const FULL = '00000000-0000-7000-8000-000000000002';
const PRIVATE = '00000000-0000-7000-8000-000000000003';
const REJECTED_VIDEO = '00000000-0000-7000-8000-00000000001f';

export interface DevScreen {
  id: string;
  name: string;
  href: string;
  session?: 'in' | 'out';
}

export const DEV_SCREENS: DevScreen[] = [
  // Entrada (fase 2)
  { id: 'R1', name: 'Bienvenida', href: '/', session: 'out' },
  { id: 'R2', name: 'Crear cuenta', href: '/crear-cuenta', session: 'out' },
  { id: 'R2c', name: 'Términos', href: '/terminos', session: 'out' },
  { id: 'R2f', name: 'País', href: '/pais', session: 'out' },
  { id: 'R2b', name: 'Entrar', href: '/entrar', session: 'out' },
  { id: 'R2d', name: '¿Cambiaste de número?', href: '/recuperar', session: 'out' },
  // R2e necesita el número nuevo y el método (si no, vuelve a R2d): van de ejemplo (número 555).
  {
    id: 'R2e',
    name: 'Confirma tu número nuevo',
    href: '/recuperar/confirmar?phone=%2B584125550123&method=tiktok',
    session: 'out',
  },
  { id: 'R3', name: 'Así funciona', href: '/asi-funciona', session: 'out' },
  { id: 'S0a', name: 'Trabajos · solo mirar', href: '/mirar', session: 'out' },
  { id: 'S0b', name: 'Solo estás mirando', href: '/solo-mirando', session: 'out' },
  // Trabajos (fase 3)
  { id: 'S1', name: 'Inicio', href: '/inicio', session: 'in' },
  { id: 'S2', name: 'Trabajos', href: '/trabajos', session: 'in' },
  { id: 'S3', name: 'Detalle del trabajo', href: `/trabajo/${WARZONE}`, session: 'in' },
  { id: 'S3·lleno', name: 'Trabajo lleno', href: `/trabajo/${FULL}`, session: 'in' },
  { id: 'S2b', name: 'Pedir acceso', href: `/trabajo/${PRIVATE}/pedir-acceso`, session: 'in' },
  // Publicar (fase 4)
  { id: 'S4', name: 'Mi trabajo', href: `/trabajo/${WARZONE}/mi-trabajo`, session: 'in' },
  { id: 'S4f', name: 'Cómo hacer tu video', href: `/trabajo/${WARZONE}/video`, session: 'in' },
  { id: 'S4g', name: 'Chat con el admin', href: `/trabajo/${WARZONE}/chat`, session: 'in' },
  { id: 'S4b', name: 'Conecta tus redes', href: '/perfil/redes/conectar', session: 'in' },
  { id: 'S4a', name: 'Subir mi video', href: `/subir/${WARZONE}`, session: 'in' },
  {
    id: 'S4d',
    name: '¿Activamos las notificaciones?',
    href: '/subir/permiso-notificaciones',
    session: 'in',
  },
  { id: 'S4e', name: '¡Video enviado!', href: '/subir/enviado', session: 'in' },
  { id: 'S4·✕', name: 'Video no aceptado', href: `/video/${REJECTED_VIDEO}`, session: 'in' },
  {
    id: 'S4·?',
    name: 'Pide otra revisión',
    href: `/video/${REJECTED_VIDEO}/apelar`,
    session: 'in',
  },
  {
    id: 'S4·✓',
    name: 'Lo revisamos otra vez',
    href: `/video/${REJECTED_VIDEO}/revision`,
    session: 'in',
  },
  // Mi dinero y Retirar (fases 6 y 7)
  { id: 'S5', name: 'Mi dinero', href: '/mi-dinero', session: 'in' },
  // Sin `/retirar` (salta solo al paso que toca) ni S5c `/retirar/listo` (necesita un retiro
  // hecho; si no, vuelve a Mi dinero): S5c se ve retirando de verdad en S5b, en modo demo.
  { id: 'S5a', name: 'Tus datos', href: '/retirar/datos', session: 'in' },
  { id: 'S5a2', name: 'Cuenta para cobrar', href: '/retirar/cuenta', session: 'in' },
  { id: 'S5b', name: '¿Cuánto y a dónde?', href: '/retirar/monto', session: 'in' },
  // El retiro de María en camino o devuelto (escenarios de la foto; solo en modo demo).
  { id: 'S5·→', name: 'Retiro en camino', href: '/dev/retiro-en-camino', session: 'in' },
  { id: 'S5·!', name: 'Tu retiro no llegó', href: '/dev/retiro-fallido', session: 'in' },
  // Comunicación, Perfil y Ayuda (fases 8 y 9)
  { id: 'S8', name: 'Notificaciones', href: '/notificaciones', session: 'in' },
  { id: 'S6', name: 'Perfil', href: '/perfil', session: 'in' },
  { id: 'S6a', name: 'Mis datos', href: '/perfil/mis-datos', session: 'in' },
  { id: 'S6b', name: 'Cómo cobro', href: '/perfil/como-cobro', session: 'in' },
  { id: 'S6c', name: 'Mis redes', href: '/perfil/redes', session: 'in' },
  { id: 'S6d', name: 'Términos y privacidad', href: '/perfil/terminos', session: 'in' },
  { id: 'S6g', name: 'Ajustes de notificaciones', href: '/perfil/notificaciones', session: 'in' },
  { id: 'S6h', name: 'Tamaño de letra', href: '/perfil/tamano-letra', session: 'in' },
  { id: 'Tema', name: 'Tema', href: '/perfil/tema', session: 'in' },
  { id: 'S6e', name: 'Borrar mi cuenta', href: '/perfil/borrar-cuenta', session: 'in' },
  { id: 'S6f', name: '¿Cerrar sesión?', href: '/perfil/cerrar-sesion', session: 'in' },
  { id: 'S7', name: 'Ayuda', href: '/ayuda', session: 'in' },
  { id: 'S7a', name: 'Escríbenos', href: '/ayuda/escribenos', session: 'in' },
  { id: 'S7b', name: '¡Mensaje enviado!', href: '/ayuda/enviado', session: 'in' },
  // Propuesta (no está en el mapa): la respuesta del equipo, con la conversación de María.
  {
    id: 'S7c',
    name: 'Respuesta de Escríbenos',
    href: '/ayuda/mensajes/00000000-0000-7000-8000-000000000028',
    session: 'in',
  },
  // Recorridos guiados (fase 9): `/recorrido/<id>?paso=N` con la sesión de María. «No se aceptó»
  // lleva NA1–NA3 para no chocar con R1–R3 de la entrada.
  {
    id: 'A1',
    name: 'Así funciona · Elige un trabajo',
    href: '/recorrido/asi-funciona?paso=1',
    session: 'in',
  },
  {
    id: 'A2',
    name: 'Así funciona · Cuánto ganarías',
    href: '/recorrido/asi-funciona?paso=2',
    session: 'in',
  },
  {
    id: 'A3',
    name: 'Así funciona · Sube tu video',
    href: '/recorrido/asi-funciona?paso=3',
    session: 'in',
  },
  {
    id: 'A4',
    name: 'Así funciona · Cobra tu dinero',
    href: '/recorrido/asi-funciona?paso=4',
    session: 'in',
  },
  {
    id: 'L1',
    name: 'Copiar el link · Copia en TikTok',
    href: '/recorrido/copiar-link?paso=1',
    session: 'in',
  },
  {
    id: 'L2',
    name: 'Copiar el link · Pegar',
    href: '/recorrido/copiar-link?paso=2',
    session: 'in',
  },
  {
    id: 'L3',
    name: 'Copiar el link · Envíalo',
    href: '/recorrido/copiar-link?paso=3',
    session: 'in',
  },
  {
    id: 'P1',
    name: 'Cuándo me pagan · Contando vistas',
    href: '/recorrido/cuando-me-pagan?paso=1',
    session: 'in',
  },
  {
    id: 'P2',
    name: 'Cuándo me pagan · Te pagamos',
    href: '/recorrido/cuando-me-pagan?paso=2',
    session: 'in',
  },
  {
    id: 'P3',
    name: 'Cuándo me pagan · En camino',
    href: '/recorrido/cuando-me-pagan?paso=3',
    session: 'in',
  },
  {
    id: 'P4',
    name: 'Cuándo me pagan · Retíralo',
    href: '/recorrido/cuando-me-pagan?paso=4',
    session: 'in',
  },
  {
    id: 'NA1',
    name: 'Video no aceptado · Dónde se ve',
    href: '/recorrido/video-no-aceptado?paso=1',
    session: 'in',
  },
  {
    id: 'NA2',
    name: 'Video no aceptado · El motivo',
    href: '/recorrido/video-no-aceptado?paso=2',
    session: 'in',
  },
  {
    id: 'NA3',
    name: 'Video no aceptado · Sube otro',
    href: '/recorrido/video-no-aceptado?paso=3',
    session: 'in',
  },
  {
    id: 'T1',
    name: 'Cómo se hace · Qué hacer',
    href: '/recorrido/como-se-hace?trabajo=00000000-0000-7000-8000-000000000001&paso=1',
    session: 'in',
  },
  {
    id: 'T2',
    name: 'Cómo se hace · Cuánto ganas',
    href: '/recorrido/como-se-hace?trabajo=00000000-0000-7000-8000-000000000001&paso=2',
    session: 'in',
  },
  {
    id: 'T3',
    name: 'Cómo se hace · Las reglas',
    href: '/recorrido/como-se-hace?trabajo=00000000-0000-7000-8000-000000000001&paso=3',
    session: 'in',
  },
  {
    id: 'T4',
    name: 'Cómo se hace · Empieza',
    href: '/recorrido/como-se-hace?trabajo=00000000-0000-7000-8000-000000000001&paso=4',
    session: 'in',
  },
  // Estados globales (X1, X2): no son rutas; estas páginas solo existen en desarrollo.
  { id: 'X1', name: 'No hay conexión', href: '/dev/sin-conexion' },
  { id: 'X2', name: 'Algo salió mal', href: '/dev/algo-salio-mal' },
  // Catálogo de componentes
  { id: 'UI', name: 'Catálogo de componentes', href: '/catalogo' },
];

/** Posición de la pantalla actual en la lista (o -1 si no está). Compara sin los parámetros. */
export function devIndexOf(pathname: string): number {
  return DEV_SCREENS.findIndex((s) => s.href.split('?')[0] === pathname);
}
