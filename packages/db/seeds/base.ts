import { CURRENT_TERMS_VERSION } from '@billete/shared';
import type { Database } from '../src/client';
import {
  countries,
  countryPayoutMethods,
  fraudRules,
  fraudScoreBands,
  ledgerAccounts,
  termsVersions,
} from '../schema';

/**
 * Configuración base: la que también va a producción. Solo valores ya decididos
 * (CLAUDE.md §10.1, §12, §17) o tomados del mapa. Es idempotente y **no pisa** lo que el equipo
 * haya cambiado desde el panel (si la fila existe, se deja como está).
 */

/** Los 8 países de R2f, más EE. UU. Lanzamiento: VE y US (§12); el resto se activa en el panel. */
export const BASE_COUNTRIES = [
  { code: 'VE', name: 'Venezuela', dialCode: '+58', defaultLocale: 'es-VE', enabled: true },
  { code: 'US', name: 'Estados Unidos', dialCode: '+1', defaultLocale: 'es-US', enabled: true },
  { code: 'CO', name: 'Colombia', dialCode: '+57', defaultLocale: 'es-CO', enabled: false },
  { code: 'MX', name: 'México', dialCode: '+52', defaultLocale: 'es-MX', enabled: false },
  { code: 'PE', name: 'Perú', dialCode: '+51', defaultLocale: 'es-PE', enabled: false },
  { code: 'AR', name: 'Argentina', dialCode: '+54', defaultLocale: 'es-AR', enabled: false },
  { code: 'CL', name: 'Chile', dialCode: '+56', defaultLocale: 'es-CL', enabled: false },
  { code: 'EC', name: 'Ecuador', dialCode: '+593', defaultLocale: 'es-EC', enabled: false },
  { code: 'DO', name: 'Rep. Dominicana', dialCode: '+1', defaultLocale: 'es-DO', enabled: false },
] as const;

/** §17: mínimo $10; PayPal sin costo, Binance $0.50. Tiempos de S5b: «1 o 2 días», «minutos». */
const MIN_PAYOUT_CENTS = 1000;
const paypal = {
  method: 'paypal',
  feeCents: 0,
  minPayoutCents: MIN_PAYOUT_CENTS,
  etaTextKey: 'payouts:eta_one_to_two_days',
} as const;
const binance = {
  method: 'binance',
  feeCents: 50,
  minPayoutCents: MIN_PAYOUT_CENTS,
  etaTextKey: 'payouts:eta_minutes',
} as const;

export const BASE_PAYOUT_METHODS = [
  { countryCode: 'VE', ...paypal, enabled: true },
  { countryCode: 'VE', ...binance, enabled: true },
  { countryCode: 'US', ...paypal, enabled: true },
  // Decidido (2026-12-07): en EE. UU., por ahora solo PayPal. Binance.com no atiende a residentes
  // de EE. UU.; queda cargado pero apagado, y se puede activar desde el panel.
  { countryCode: 'US', ...binance, enabled: false },
] as const;

/** Señales iniciales de §10.1. Se ajustan con datos reales desde el panel. */
export const BASE_FRAUD_RULES = [
  {
    key: 'low_engagement',
    description:
      'Interacción baja: (likes + comentarios + shares) / vistas por debajo del 25 % de la mediana de la campaña.',
    points: 30,
    params: { campaign_median_ratio_below: 0.25 },
  },
  {
    key: 'absurd_engagement',
    description:
      'Interacción absurda: likes / vistas por encima del 40 % o shares / vistas por encima del 15 %.',
    points: 20,
    params: { like_ratio_above: 0.4, share_ratio_above: 0.15 },
  },
  {
    key: 'sudden_spike',
    description:
      'Salto brusco: entre dos capturas, crecimiento de más de 10 veces el promedio de las anteriores y de más de 20.000 vistas.',
    points: 30,
    params: { growth_multiplier_above: 10, views_jump_above: 20000 },
  },
  {
    key: 'weak_account',
    description:
      'Cuenta débil: menos de 30 días desde que la vimos por primera vez o menos de 100 seguidores, con más de 50.000 vistas.',
    points: 20,
    params: { account_age_days_below: 30, followers_below: 100, views_above: 50000 },
  },
  {
    key: 'outside_history',
    description:
      'Fuera de su historial: vistas por encima de 20 veces la mediana de sus últimos videos.',
    points: 15,
    params: { recent_median_multiplier_above: 20 },
  },
  {
    key: 'shared_network',
    description:
      'Red compartida: mismo dispositivo, IP o cuenta de cobro que otra persona con videos en la misma campaña.',
    points: 40,
    params: {},
  },
  {
    key: 'duplicate_video',
    description: 'Video duplicado: misma duración (± 1 s) y misma descripción que otro envío.',
    points: 40,
    params: { duration_tolerance_seconds: 1 },
  },
] as const;

/** §10.1: 0–39 se paga, 40–69 se congela, 70 o más no se pagan las vistas sospechosas. */
export const BASE_FRAUD_SCORE_BANDS = [
  { action: 'pay', minScore: 0 },
  { action: 'freeze', minScore: 40 },
  { action: 'withhold_suspicious', minScore: 70 },
] as const;

/**
 * Términos vigentes (Alan, 2026-12-11: «2026-12-v1» provisional). Sin país = valen para todos.
 * La URL es provisional hasta que exista la página de los textos completos.
 */
export const BASE_TERMS_VERSIONS = [
  {
    version: CURRENT_TERMS_VERSION,
    countryCode: null,
    url: 'https://billete.app/terminos',
    publishedAt: new Date('2026-12-11T00:00:00Z'),
  },
] as const;

/** Cuentas del sistema en el ledger (ver docs/modelo-datos.md › Dinero). */
const SYSTEM_ACCOUNT_KINDS = ['payout_clearing', 'fees', 'external'] as const;

export async function seedBase(db: Database): Promise<void> {
  await db.transaction(async (tx) => {
    await tx
      .insert(countries)
      .values([...BASE_COUNTRIES])
      .onConflictDoNothing();
    await tx
      .insert(countryPayoutMethods)
      .values([...BASE_PAYOUT_METHODS])
      .onConflictDoNothing();
    await tx
      .insert(fraudRules)
      .values(BASE_FRAUD_RULES.map((rule) => ({ ...rule, params: { ...rule.params } })))
      .onConflictDoNothing();
    await tx
      .insert(fraudScoreBands)
      .values([...BASE_FRAUD_SCORE_BANDS])
      .onConflictDoNothing();
    await tx
      .insert(termsVersions)
      .values([...BASE_TERMS_VERSIONS])
      .onConflictDoNothing();
    await tx
      .insert(ledgerAccounts)
      .values(SYSTEM_ACCOUNT_KINDS.map((kind) => ({ ownerType: 'system' as const, kind })))
      .onConflictDoNothing();
  });
}
