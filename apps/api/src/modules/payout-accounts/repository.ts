import { countryPayoutMethods, payoutAccounts, type Database } from '@billete/db';
import type { PayoutMethod } from '@billete/shared';
import { and, asc, count, desc, eq, gt, isNull, ne } from 'drizzle-orm';

export type PayoutAccountRow = typeof payoutAccounts.$inferSelect;
export type CountryMethodRow = typeof countryPayoutMethods.$inferSelect;

/** Métodos activos en un país (los valores viven en la base, editables desde el panel). */
export async function findCountryMethods(
  db: Database,
  countryCode: string,
): Promise<CountryMethodRow[]> {
  return db
    .select()
    .from(countryPayoutMethods)
    .where(
      and(
        eq(countryPayoutMethods.countryCode, countryCode),
        eq(countryPayoutMethods.enabled, true),
      ),
    )
    .orderBy(asc(countryPayoutMethods.method));
}

/** El método en el país, aunque esté apagado (para mostrar retiros viejos). */
export async function findCountryMethod(
  db: Database,
  countryCode: string,
  method: PayoutMethod,
): Promise<CountryMethodRow | undefined> {
  const [row] = await db
    .select()
    .from(countryPayoutMethods)
    .where(
      and(
        eq(countryPayoutMethods.countryCode, countryCode),
        eq(countryPayoutMethods.method, method),
      ),
    );
  return row;
}

export async function listActiveAccounts(
  db: Database,
  userId: string,
): Promise<PayoutAccountRow[]> {
  return db
    .select()
    .from(payoutAccounts)
    .where(and(eq(payoutAccounts.userId, userId), isNull(payoutAccounts.archivedAt)))
    .orderBy(desc(payoutAccounts.isPrimary), asc(payoutAccounts.createdAt));
}

/** Cuántas cuentas tuvo la persona, archivadas incluidas. */
export async function countAllAccounts(db: Database, userId: string): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(payoutAccounts)
    .where(eq(payoutAccounts.userId, userId));
  return row?.total ?? 0;
}

/** Una cuenta de la persona (activa o archivada). Nunca la de otra persona. */
export async function findOwnAccount(
  db: Database,
  userId: string,
  id: string,
): Promise<PayoutAccountRow | undefined> {
  const [row] = await db
    .select()
    .from(payoutAccounts)
    .where(and(eq(payoutAccounts.id, id), eq(payoutAccounts.userId, userId)));
  return row;
}

/** La cuenta de cualquier persona, por id (para procesar un retiro). */
export async function findAccountById(
  db: Database,
  id: string,
): Promise<PayoutAccountRow | undefined> {
  const [row] = await db.select().from(payoutAccounts).where(eq(payoutAccounts.id, id));
  return row;
}

export async function insertAccount(
  db: Database,
  values: Pick<
    typeof payoutAccounts.$inferInsert,
    'userId' | 'method' | 'destinationEnc' | 'destinationMasked' | 'isPrimary'
  >,
): Promise<PayoutAccountRow> {
  const [row] = await db.insert(payoutAccounts).values(values).returning();
  if (!row) throw new Error('payout_accounts: no se pudo guardar');
  return row;
}

export async function archiveAccount(db: Database, id: string, at: Date): Promise<void> {
  await db
    .update(payoutAccounts)
    .set({ archivedAt: at, isPrimary: false })
    .where(eq(payoutAccounts.id, id));
}

/** Tras archivar la principal, la cuenta activa más nueva pasa a ser la principal. */
export async function promoteNewestToPrimary(
  db: Database,
  userId: string,
  exceptId: string,
): Promise<void> {
  const [next] = await db
    .select({ id: payoutAccounts.id })
    .from(payoutAccounts)
    .where(
      and(
        eq(payoutAccounts.userId, userId),
        isNull(payoutAccounts.archivedAt),
        ne(payoutAccounts.id, exceptId),
      ),
    )
    .orderBy(desc(payoutAccounts.createdAt))
    .limit(1);
  if (next) {
    await db.update(payoutAccounts).set({ isPrimary: true }).where(eq(payoutAccounts.id, next.id));
  }
}

/** ¿Guardó una cuenta después de esa fecha? (corrigió su cuenta tras un retiro fallido). */
export async function hasAccountCreatedAfter(
  db: Database,
  userId: string,
  after: Date,
): Promise<boolean> {
  const [row] = await db
    .select({ id: payoutAccounts.id })
    .from(payoutAccounts)
    .where(and(eq(payoutAccounts.userId, userId), gt(payoutAccounts.createdAt, after)))
    .limit(1);
  return Boolean(row);
}

/** La primera vez que un retiro llega bien, la cuenta queda verificada. */
export async function markVerified(db: Database, id: string, at: Date): Promise<void> {
  await db
    .update(payoutAccounts)
    .set({ verifiedAt: at })
    .where(and(eq(payoutAccounts.id, id), isNull(payoutAccounts.verifiedAt)));
}
