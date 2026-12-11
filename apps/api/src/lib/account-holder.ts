import { users, type Database } from '@billete/db';
import { AppError, type UserStatus } from '@billete/shared';
import { eq } from 'drizzle-orm';
import type { Context } from 'hono';
import type { AppEnv } from '../types';

/** Lo que los módulos de dinero necesitan saber de la persona: su país y si está activa. */
export interface AccountHolder {
  id: string;
  countryCode: string | null;
  status: UserStatus;
}

/** Id de quien hace la petición. Usar detrás de `requireSession`. */
export function currentUserId(c: Context<AppEnv>): string {
  const user = c.get('user');
  if (!user) throw new AppError('UNAUTHORIZED');
  return user.id;
}

export async function getAccountHolder(db: Database, userId: string): Promise<AccountHolder> {
  const [row] = await db
    .select({ id: users.id, countryCode: users.countryCode, status: users.status })
    .from(users)
    .where(eq(users.id, userId));
  if (!row) throw new AppError('UNAUTHORIZED');
  return row;
}

/** Para lo que mueve dinero o datos de cobro: una cuenta bloqueada o borrada no puede. */
export function assertActive(holder: AccountHolder): void {
  if (holder.status !== 'active') throw new AppError('FORBIDDEN', 'Cuenta no activa');
}
