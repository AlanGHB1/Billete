import {
  accounts,
  auditLog,
  campaignAccessRequests,
  campaignMembers,
  campaignSlotAlerts,
  conversations,
  devices,
  idempotencyKeys,
  messages,
  notificationPrefs,
  notifications,
  payoutAccounts,
  payouts,
  sessions,
  socialAccounts,
  staffRoles,
  termsVersions,
  userKyc,
  users,
  type Database,
} from '@billete/db';
import type { FontScalePref, PayoutStatus, ThemePref } from '@billete/shared';
import { and, count, eq, inArray, isNull, notInArray, or, sql } from 'drizzle-orm';

/**
 * Acceso a datos del perfil y del borrado de cuenta (único lugar con sus queries).
 * `Database` acepta también una transacción abierta por el servicio.
 */

const profileColumns = {
  id: users.id,
  name: users.name,
  firstName: users.firstName,
  lastName: users.lastName,
  phoneE164: users.phoneE164,
  countryCode: users.countryCode,
  image: users.image,
  themePref: users.themePref,
  fontScalePref: users.fontScalePref,
  termsVersionAccepted: users.termsVersionAccepted,
  termsAcceptedAt: users.termsAcceptedAt,
  status: users.status,
};

export type ProfileRow = Awaited<ReturnType<typeof findProfile>> & {};

export async function findProfile(db: Database, userId: string, options: { lock?: boolean } = {}) {
  const query = db.select(profileColumns).from(users).where(eq(users.id, userId));
  const [row] = await (options.lock ? query.for('update') : query);
  return row;
}

export async function updateProfile(
  db: Database,
  userId: string,
  fields: {
    name?: string;
    firstName?: string;
    lastName?: string;
    themePref?: ThemePref;
    fontScalePref?: FontScalePref;
  },
): Promise<void> {
  await db.update(users).set(fields).where(eq(users.id, userId));
}

/**
 * La URL de una versión de los términos: la del país de la persona o, si no hay, la general
 * (`country_code` vacío).
 */
export async function findTermsUrl(
  db: Database,
  version: string,
  countryCode: string | null,
): Promise<string | null> {
  const rows = await db
    .select({ url: termsVersions.url, countryCode: termsVersions.countryCode })
    .from(termsVersions)
    .where(
      and(
        eq(termsVersions.version, version),
        countryCode
          ? or(isNull(termsVersions.countryCode), eq(termsVersions.countryCode, countryCode))
          : isNull(termsVersions.countryCode),
      ),
    );
  const own = rows.find((row) => row.countryCode !== null);
  return (own ?? rows[0])?.url ?? null;
}

export async function countPayouts(
  db: Database,
  userId: string,
  statuses?: readonly PayoutStatus[],
): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(payouts)
    .where(
      and(
        eq(payouts.userId, userId),
        statuses ? inArray(payouts.status, [...statuses]) : undefined,
      ),
    );
  return row?.total ?? 0;
}

export async function hasStaffRole(db: Database, userId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: staffRoles.id })
    .from(staffRoles)
    .where(eq(staffRoles.userId, userId))
    .limit(1);
  return row !== undefined;
}

// ── Borrar cuenta (S6e) ────────────────────────────────────────────────────

/** Texto que queda en lugar de los mensajes de una cuenta borrada (el chat del equipo sigue). */
export const DELETED_MESSAGE_BODY = 'Mensaje borrado';

/**
 * Anonimiza la cuenta dentro de la transacción del servicio. **El ledger, los retiros y los
 * videos no se tocan** (el dinero es sagrado y queda auditado): siguen apuntando a la misma
 * persona, que ya no tiene datos personales.
 */
export async function anonymizeUser(
  db: Database,
  input: { userId: string; keepKyc: boolean; at: Date },
): Promise<void> {
  const { userId, at } = input;

  // Persona: sin nombre, teléfono, correo ni foto. El número queda libre para otra cuenta.
  await db
    .update(users)
    .set({
      name: 'Cuenta borrada',
      firstName: null,
      lastName: null,
      email: null,
      emailVerified: false,
      image: null,
      phoneE164: null,
      phoneVerified: false,
      status: 'deleted',
      updatedAt: at,
    })
    .where(eq(users.id, userId));

  // Cerrar todas las sesiones y quitar Apple/Google: ya no se puede entrar.
  await db.delete(sessions).where(eq(sessions.userId, userId));
  await db.delete(accounts).where(eq(accounts.userId, userId));

  // Sin notificaciones ni push.
  await db.delete(devices).where(eq(devices.userId, userId));
  await db.delete(notifications).where(eq(notifications.userId, userId));
  await db.delete(notificationPrefs).where(eq(notificationPrefs.userId, userId));

  // «Borramos tus datos y tu cédula». Si ya cobró alguna vez, se guardan cifrados mientras se
  // confirma qué exige la ley (PROVISIONAL, decisiones.md).
  if (!input.keepKyc) await db.delete(userKyc).where(eq(userKyc.userId, userId));

  // Cuentas para cobrar: las que nunca se usaron se borran; las de retiros viejos se archivan.
  const usedAccounts = db
    .select({ id: payouts.payoutAccountId })
    .from(payouts)
    .where(eq(payouts.userId, userId));
  await db
    .delete(payoutAccounts)
    .where(and(eq(payoutAccounts.userId, userId), notInArray(payoutAccounts.id, usedAccounts)));
  await db
    .update(payoutAccounts)
    .set({ isPrimary: false, archivedAt: at })
    .where(and(eq(payoutAccounts.userId, userId), isNull(payoutAccounts.archivedAt)));

  // «Desconectamos tu TikTok e Instagram» y «dejamos de contar las vistas»: sin tokens no se
  // pueden leer más vistas. La cuenta queda libre para conectarla a otra persona.
  await db
    .update(socialAccounts)
    .set({
      tokensEnc: null,
      status: 'revoked',
      handle: '',
      externalId: sql`'deleted:' || ${socialAccounts.id}`,
      followerCount: null,
    })
    .where(eq(socialAccounts.userId, userId));

  // Trabajos: sale de los que tenía y se borran sus avisos y pedidos pendientes.
  await db
    .update(campaignMembers)
    .set({ status: 'left' })
    .where(and(eq(campaignMembers.userId, userId), eq(campaignMembers.status, 'active')));
  await db.delete(campaignSlotAlerts).where(eq(campaignSlotAlerts.userId, userId));
  await db
    .delete(campaignAccessRequests)
    .where(
      and(eq(campaignAccessRequests.userId, userId), eq(campaignAccessRequests.status, 'pending')),
    );

  // Conversaciones: se cierran y sus mensajes pierden el texto y la captura.
  await db
    .update(messages)
    .set({ body: DELETED_MESSAGE_BODY, attachmentPath: null })
    .where(eq(messages.senderId, userId));
  await db.update(conversations).set({ status: 'closed' }).where(eq(conversations.userId, userId));

  // Las respuestas guardadas para reintentos pueden llevar datos (mensajes, nombres).
  await db.delete(idempotencyKeys).where(eq(idempotencyKeys.userId, userId));
}

export async function insertAudit(
  db: Database,
  input: { actorId: string; action: string; entityId: string; after: Record<string, unknown> },
): Promise<void> {
  await db.insert(auditLog).values({
    actorId: input.actorId,
    action: input.action,
    entityType: 'user',
    entityId: input.entityId,
    after: input.after,
  });
}
