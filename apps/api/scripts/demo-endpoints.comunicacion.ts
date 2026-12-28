import { campaignMembers, conversations, users, type Database } from '@billete/db';
import { DEMO_PHONE } from '@billete/db/seeds';
import { and, asc, eq } from 'drizzle-orm';
import type { DemoEndpoint } from './demo-endpoints';

/**
 * Rutas GET de Notificaciones, «Escríbenos», chat con el admin y Perfil (fases 8 y 9) que la app
 * necesita en **modo demo** (sin API), para la foto de `pnpm --filter api demo:snapshot`. Todas van
 * con la sesión de María (`auth: true`).
 *
 * Es una función porque los IDs del seed demo son aleatorios: lee de la base ya sembrada las
 * conversaciones de María y los trabajos que tomó (los únicos con chat). Las listas van sin
 * `?cursor=&limit=` (el límite por defecto es 20): si la app las pide con query, hay que añadirla
 * aquí igual.
 */

export async function comunicacionDemoEndpoints(db: Database): Promise<DemoEndpoint[]> {
  const [maria] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.phoneE164, DEMO_PHONE));
  if (!maria) throw new Error('falta María: corre el seed demo antes');

  const [chats, joined] = await Promise.all([
    db
      .select({ id: conversations.id })
      .from(conversations)
      .where(eq(conversations.userId, maria.id))
      .orderBy(asc(conversations.id)),
    db
      .select({ campaignId: campaignMembers.campaignId })
      .from(campaignMembers)
      .where(and(eq(campaignMembers.userId, maria.id), eq(campaignMembers.status, 'active')))
      .orderBy(asc(campaignMembers.campaignId)),
  ]);

  const paths = [
    // S6, S6a, S6d, S6e
    '/v1/me',
    '/v1/me/terms',
    '/v1/me/deletion',
    // S8, campana de S1, S6g
    '/v1/me/notifications',
    '/v1/me/notifications/unread-count',
    '/v1/me/notification-settings',
    // Mis conversaciones y sus mensajes
    '/v1/me/conversations',
    // S7 «Tus mensajes»: solo las de «Escríbenos»
    '/v1/me/conversations?type=support',
    ...chats.map((chat) => `/v1/me/conversations/${chat.id}/messages`),
    // S4g: cabecera del chat de cada trabajo que tomó
    ...joined.map((member) => `/v1/campaigns/${member.campaignId}/chat`),
  ];
  return paths.map((path) => ({ path, auth: true }));
}
