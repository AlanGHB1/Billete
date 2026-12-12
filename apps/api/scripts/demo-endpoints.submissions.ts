import { campaignMembers, submissions, users, type Database } from '@billete/db';
import { DEMO_PHONE } from '@billete/db/seeds';
import { asc, eq } from 'drizzle-orm';
import type { DemoEndpoint } from './demo-endpoints';

/**
 * Rutas GET de Publicar (fase 4) para la foto de demo, todas con la sesión de María:
 * - `/v1/me/social-accounts` (S4c, S6c «Mis redes»);
 * - `/v1/me/campaigns/:id` («Mi trabajo», S4) y `/v1/me/submissions?campaignId=:id` («Tus
 *   videos») de cada trabajo que tomó;
 * - `/v1/submissions/:id` de cada uno de sus videos (S4·✕ y los demás estados).
 *
 * Los IDs del seed son aleatorios: se leen de la base ya sembrada (la foto los cambia por fijos).
 */
export async function submissionsDemoEndpoints(db: Database): Promise<DemoEndpoint[]> {
  const [maria] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.phoneE164, DEMO_PHONE));
  if (!maria) throw new Error('falta María en el seed demo');

  const joined = await db
    .select({ campaignId: campaignMembers.campaignId })
    .from(campaignMembers)
    .where(eq(campaignMembers.userId, maria.id))
    .orderBy(asc(campaignMembers.campaignId));
  const videos = await db
    .select({ id: submissions.id })
    .from(submissions)
    .where(eq(submissions.userId, maria.id))
    .orderBy(asc(submissions.id));

  return [
    { path: '/v1/me/social-accounts', auth: true },
    ...joined.flatMap(({ campaignId }) => [
      { path: `/v1/me/campaigns/${campaignId}`, auth: true },
      { path: `/v1/me/submissions?campaignId=${campaignId}`, auth: true },
    ]),
    ...videos.map((video) => ({ path: `/v1/submissions/${video.id}`, auth: true })),
  ];
}
