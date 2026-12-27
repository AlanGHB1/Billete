import type { Database } from '@billete/db';
import { sql } from 'drizzle-orm';

/** La consulta más simple posible: solo comprueba que la base responde. */
export async function pingDatabase(db: Database): Promise<void> {
  await db.execute(sql`select 1`);
}
