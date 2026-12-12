import { outboxEvents, type Database } from '@billete/db';

/**
 * Escribe un evento de dominio en `outbox_events` (CLAUDE.md §4, *transactional outbox*). Se
 * llama con la transacción del cambio que lo causa; el worker (cuando exista) lo despacha.
 * El `payload` lleva solo ids y códigos: **nunca** textos ni datos personales.
 */
export async function writeOutboxEvent(
  db: Database,
  type: string,
  payload: Record<string, string | number | boolean | null>,
): Promise<void> {
  await db.insert(outboxEvents).values({ type, payload });
}
