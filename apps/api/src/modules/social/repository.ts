import { socialAccounts, type Database, type Transaction } from '@billete/db';
import type { SocialPlatform } from '@billete/shared';
import { and, asc, eq, ne } from 'drizzle-orm';

/** Acceso a datos de las redes conectadas (único lugar con sus queries). */

type Db = Database | Transaction;

export type SocialAccountRow = typeof socialAccounts.$inferSelect;

/** Las de la persona que no desconectó, de la primera que conectó a la última. */
export function listConnected(db: Db, userId: string) {
  return db
    .select()
    .from(socialAccounts)
    .where(and(eq(socialAccounts.userId, userId), ne(socialAccounts.status, 'revoked')))
    .orderBy(asc(socialAccounts.connectedAt), asc(socialAccounts.id));
}

/** La de esa red que la persona no desconectó (como mucho una por red). */
export async function findConnected(
  db: Db,
  userId: string,
  platform: SocialPlatform,
): Promise<SocialAccountRow | undefined> {
  const [row] = await db
    .select()
    .from(socialAccounts)
    .where(
      and(
        eq(socialAccounts.userId, userId),
        eq(socialAccounts.platform, platform),
        ne(socialAccounts.status, 'revoked'),
      ),
    )
    .orderBy(asc(socialAccounts.id))
    .limit(1);
  return row;
}

/** La cuenta de la red, sea de quien sea (una cuenta de TikTok solo puede estar en una persona). */
export async function findByExternalId(
  db: Db,
  platform: SocialPlatform,
  externalId: string,
): Promise<SocialAccountRow | undefined> {
  const [row] = await db
    .select()
    .from(socialAccounts)
    .where(and(eq(socialAccounts.platform, platform), eq(socialAccounts.externalId, externalId)))
    .for('update');
  return row;
}

export async function insertAccount(
  db: Db,
  values: typeof socialAccounts.$inferInsert,
): Promise<SocialAccountRow> {
  const [row] = await db.insert(socialAccounts).values(values).returning();
  if (!row) throw new Error('social: no se pudo guardar la cuenta');
  return row;
}

export async function updateAccount(
  db: Db,
  id: string,
  set: Partial<typeof socialAccounts.$inferInsert>,
): Promise<SocialAccountRow> {
  const [row] = await db
    .update(socialAccounts)
    .set(set)
    .where(eq(socialAccounts.id, id))
    .returning();
  if (!row) throw new Error('social: no se encontró la cuenta');
  return row;
}
