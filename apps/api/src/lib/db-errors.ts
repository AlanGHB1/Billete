/** Código de Postgres de un error de la base (Drizzle lo envuelve en `cause`). */
function pgCode(error: unknown): string | undefined {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && current; depth++) {
    if (typeof current === 'object' && 'code' in current && typeof current.code === 'string') {
      return current.code;
    }
    current = typeof current === 'object' && 'cause' in current ? current.cause : undefined;
  }
  return undefined;
}

/** La base rechazó un valor repetido (índice único). Pasa si dos peticiones llegan a la vez. */
export function isUniqueViolation(error: unknown): boolean {
  return pgCode(error) === '23505';
}
