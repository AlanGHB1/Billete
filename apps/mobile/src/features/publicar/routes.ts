/**
 * Rutas de Publicar (Expo Router). Las pantallas solo navegan con estas funciones, así cambiar una
 * ruta es cambiarla aquí y en `app/`.
 *
 * S4 vive en `/mi-trabajo/:id` (y no en `trabajo/:id/mi-trabajo` como dice CLAUDE.md §6) porque
 * `trabajo/` es de Trabajos (fase 3); ver docs/decisiones.md.
 */
export const publicarRoutes = {
  myWork: (campaignId: string) => `/mi-trabajo/${campaignId}`,
  explainer: (campaignId: string) => `/mi-trabajo/${campaignId}/video`,
  chat: (campaignId: string) => `/mi-trabajo/${campaignId}/chat`,
  submit: (campaignId: string) => `/subir/${campaignId}`,
  notificationsAsk: '/subir/permiso-notificaciones',
  sent: '/subir/enviado',
  connect: '/perfil/redes/conectar',
  video: (submissionId: string) => `/video/${submissionId}`,
  appeal: (submissionId: string) => `/video/${submissionId}/apelar`,
  appealSent: (submissionId: string) => `/video/${submissionId}/revision`,
  help: '/ayuda/escribenos',
  home: '/inicio',
} as const;

/**
 * Pantallas de Publicar que se abren como hoja (`presentation: 'modal'`; la `formSheet` salía vacía
 * en Expo Go, decisiones.md 2026-12-11). Las registra `app/_layout.tsx`.
 */
export const PUBLICAR_SHEETS = [
  'subir/[campaignId]',
  'subir/permiso-notificaciones',
  'subir/enviado',
  'perfil/redes/conectar',
  'video/[id]/apelar',
  'mi-trabajo/[id]/video',
] as const;
