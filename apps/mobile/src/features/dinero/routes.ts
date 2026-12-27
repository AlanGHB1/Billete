/**
 * Direcciones del flujo de dinero, en un solo sitio. Mi dinero es la pestaña `(tabs)/mi-dinero`
 * (CLAUDE.md §6).
 */
export const MONEY_HREF = '/mi-dinero';
export const HOME_HREF = '/inicio';
export const JOBS_HREF = '/trabajos';
export const WRITE_US_HREF = '/ayuda/escribenos';
export const PROFILE_HREF = '/perfil';
export const MY_DATA_HREF = '/perfil/mis-datos';

export const WITHDRAW_HREFS = {
  start: '/retirar',
  kyc: '/retirar/datos',
  account: '/retirar/cuenta',
  amount: '/retirar/monto',
  done: '/retirar/listo',
} as const;

export const payoutHref = (id: string) => `/dinero/retiro/${encodeURIComponent(id)}`;

export interface FlowStep {
  current: number;
  total: number;
}

/**
 * Paso del flujo «Retirar» para «Retirar mi dinero · 2 de 3», con los parámetros `paso` y `de`.
 * La primera vez son 3; si ya tiene datos y cuenta, S5b va sola y sin número.
 */
export function stepOf(paso: string | undefined, de: string | undefined): FlowStep | null {
  const current = Number(paso);
  const total = Number(de);
  if (!Number.isInteger(current) || !Number.isInteger(total)) return null;
  if (total < 2 || total > 3 || current < 1 || current > total) return null;
  return { current, total };
}

/** Parámetros del paso siguiente (vacío si este no llevaba número). */
export function nextStepParams(step: FlowStep | null): { paso?: string; de?: string } {
  return step ? { paso: String(step.current + 1), de: String(step.total) } : {};
}
