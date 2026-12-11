import { countries, userKyc, type Database } from '@billete/db';
import { and, eq } from 'drizzle-orm';

export type KycRow = typeof userKyc.$inferSelect;

export async function findKyc(db: Database, userId: string): Promise<KycRow | undefined> {
  const [row] = await db.select().from(userKyc).where(eq(userKyc.userId, userId));
  return row;
}

export async function isCountryEnabled(db: Database, code: string): Promise<boolean> {
  const [row] = await db
    .select({ code: countries.code })
    .from(countries)
    .where(and(eq(countries.code, code), eq(countries.enabled, true)));
  return Boolean(row);
}

export async function upsertKyc(
  db: Database,
  values: Omit<typeof userKyc.$inferInsert, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<KycRow> {
  const [row] = await db
    .insert(userKyc)
    .values(values)
    .onConflictDoUpdate({
      target: userKyc.userId,
      set: {
        legalName: values.legalName,
        documentType: values.documentType,
        documentNumberEnc: values.documentNumberEnc,
        city: values.city,
        addressEnc: values.addressEnc,
        countryCode: values.countryCode,
        verifiedAt: values.verifiedAt ?? null,
        updatedAt: new Date(),
      },
    })
    .returning();
  if (!row) throw new Error('kyc: no se pudo guardar');
  return row;
}
