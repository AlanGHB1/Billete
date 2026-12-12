import {
  balanceSchema,
  kycSchema,
  movementsPageSchema,
  payoutAccountListSchema,
  payoutMethodListSchema,
  payoutsPageSchema,
  type Balance,
  type Kyc,
  type KycUpsert,
  type Movement,
  type Payout,
  type PayoutAccount,
  type PayoutAccountCreate,
  type PayoutCreate,
  type PayoutMethod,
} from '@billete/shared';
import type { z } from 'zod';
import { ApiError, newIdempotencyKey } from '../../lib/api';
import { readDemo, setDemoResponse } from '../../lib/demo';

/**
 * **Simulación de la API en modo demo** (sin `EXPO_PUBLIC_API_URL`). Esto NO es lógica de la app:
 * imita lo que hacen los servicios de `apps/api/src/modules/{kyc,payout-accounts,payouts,wallet}`
 * para que, en Expo Go, guardar datos, guardar la cuenta y retirar se vean como de verdad.
 * Las pantallas nunca llaman a esto: solo `api.ts`, como respuesta `demo` de cada escritura.
 *
 * Lo que cambia se guarda con `setDemoResponse` (en memoria; al cerrar la app vuelve la foto).
 */

export const DINERO_PATHS = {
  balance: '/v1/me/balance',
  movements: '/v1/me/movements',
  pendingEarnings: '/v1/me/pending-earnings',
  kyc: '/v1/me/kyc',
  methods: '/v1/me/payout-methods',
  accounts: '/v1/me/payout-accounts',
  payouts: '/v1/payouts',
  payout: (id: string) => `/v1/payouts/${id}`,
} as const;

function read<T>(path: string, schema: z.ZodType<T>): T {
  const body = readDemo(path, { guest: false });
  if (body === undefined) throw new ApiError('NOT_FOUND', 404);
  return schema.parse(body);
}

// ── Igual que `apps/api/src/lib/mask.ts` ────────────────────────────────────
const DOT = '•';

function maskTail(value: string, visible = 4): string {
  const digits = value.replace(/\D/g, '');
  const source = digits.length > 0 ? digits : value;
  const count = Math.min(visible, Math.max(0, source.length - 2));
  const shown = count > 0 ? source.slice(-count) : '';
  return `${DOT.repeat(Math.max(3, source.length - shown.length))}${shown}`;
}

function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  if (at < 1) return maskTail(email);
  return `${email.slice(0, 1)}${DOT.repeat(3)}${email.slice(at)}`;
}

// ── «Tus datos» (kyc/service.ts › upsertKyc) ───────────────────────────────
const DOCUMENT_TYPE_BY_COUNTRY: Readonly<Record<string, string>> = { VE: 'cedula' };

export function demoUpsertKyc(input: KycUpsert): Kyc {
  const { countryCode } = read(DINERO_PATHS.methods, payoutMethodListSchema);
  if (!countryCode) throw new ApiError('COUNTRY_NOT_AVAILABLE', 403);
  const now = new Date().toISOString();
  // El verificador falso de la API acepta todo al instante.
  const kyc: Kyc = {
    status: 'verified',
    kyc: {
      legalName: input.legalName,
      documentType: DOCUMENT_TYPE_BY_COUNTRY[countryCode] ?? 'national_id',
      documentNumberMasked: maskTail(input.documentNumber.toUpperCase(), 3),
      city: input.city,
      countryCode,
      verifiedAt: now,
      updatedAt: now,
    },
  };
  setDemoResponse(DINERO_PATHS.kyc, kyc);
  return kyc;
}

// ── Cuenta para cobrar (payout-accounts/service.ts › createAccount) ────────
export function demoCreateAccount(input: PayoutAccountCreate): PayoutAccount {
  const methods = read(DINERO_PATHS.methods, payoutMethodListSchema);
  if (!methods.items.some((item) => item.method === input.method)) {
    throw new ApiError('PAYOUT_METHOD_NOT_AVAILABLE', 422);
  }
  const accounts = read(DINERO_PATHS.accounts, payoutAccountListSchema);
  // Sin código solo se guarda la primera; cambiarla pide un código que aún no existe.
  if (accounts.items.length > 0) throw new ApiError('VERIFICATION_CODE_REQUIRED', 403);

  const now = new Date().toISOString();
  const account: PayoutAccount = {
    id: newIdempotencyKey(),
    method: input.method,
    destinationMasked:
      input.method === 'paypal' ? maskEmail(input.destination) : maskTail(input.destination),
    isPrimary: true,
    verifiedAt: null,
    createdAt: now,
  };
  setDemoResponse(DINERO_PATHS.accounts, { items: [account] });

  // wallet/service.ts: el aviso de retiro fallido se va al guardar otra cuenta.
  const balance = read(DINERO_PATHS.balance, balanceSchema);
  if (balance.notice === 'payout_failed') {
    setDemoResponse(DINERO_PATHS.balance, { ...balance, notice: null });
  }
  return account;
}

// ── Retiro (payouts/service.ts › requestPayout + processPayout) ────────────
/** Mismo plazo PROVISIONAL que la API para `expectedBy` (pregunta abierta #18). */
const ETA_MAX_HOURS: Readonly<Record<PayoutMethod, number>> = { paypal: 48, binance: 1 };
const HOUR_MS = 60 * 60 * 1000;

/** `Idempotency-Key` ya usadas: repetir el pedido devuelve lo mismo y no mueve dinero otra vez. */
const replays = new Map<string, Payout>();

export function resetDineroDemo(): void {
  replays.clear();
}

export function demoRequestPayout(input: PayoutCreate, idempotencyKey: string): Payout {
  const replay = replays.get(idempotencyKey);
  if (replay) return replay;

  // Mismo orden de reglas que la API.
  const kyc = read(DINERO_PATHS.kyc, kycSchema);
  if (kyc.status !== 'verified') throw new ApiError('KYC_REQUIRED', 403);

  const account = read(DINERO_PATHS.accounts, payoutAccountListSchema).items.find(
    (item) => item.id === input.payoutAccountId,
  );
  if (!account) throw new ApiError('NOT_FOUND', 404);

  const method = read(DINERO_PATHS.methods, payoutMethodListSchema).items.find(
    (item) => item.method === account.method,
  );
  if (!method) throw new ApiError('PAYOUT_METHOD_NOT_AVAILABLE', 422);
  if (input.amountCents < method.minPayoutCents || input.amountCents <= method.feeCents) {
    throw new ApiError('PAYOUT_BELOW_MINIMUM', 422);
  }

  const balance = read(DINERO_PATHS.balance, balanceSchema);
  if (balance.availableCents < input.amountCents) throw new ApiError('INSUFFICIENT_FUNDS', 422);

  const created = new Date();
  const id = newIdempotencyKey();
  const feeCents = method.feeCents;
  const netCents = input.amountCents - feeCents;
  const base: Omit<Payout, 'status'> = {
    id,
    method: account.method,
    destinationMasked: account.destinationMasked,
    currency: 'USD',
    amountCents: input.amountCents,
    feeCents,
    netCents,
    failureCode: null,
    etaTextKey: method.etaTextKey,
    expectedBy: new Date(created.getTime() + ETA_MAX_HOURS[account.method] * HOUR_MS).toISOString(),
    createdAt: created.toISOString(),
    completedAt: null,
    failedAt: null,
    reversedAt: null,
  };
  // La respuesta del POST es el retiro en `requested`; enseguida se manda al proveedor falso,
  // que lo deja en `processing` (lo que verán los GET).
  const response: Payout = { ...base, status: 'requested' };
  const processing: Payout = { ...base, status: 'processing' };
  replays.set(idempotencyKey, response);

  // Saldo: sale el monto entero (neto + comisión) y se recalcula lo que muestra la tarjeta.
  const availableCents = balance.availableCents - input.amountCents;
  const min = balance.minPayoutCents;
  const missingCents = min === null ? 0 : Math.max(0, min - availableCents);
  const nextBalance: Balance = {
    ...balance,
    availableCents,
    missingCents,
    pendingCoversMissing: missingCents > 0 && balance.pendingCents >= missingCents,
    canWithdraw: min !== null && availableCents >= min,
    notice: 'payout_in_flight',
    latestPayoutId: id,
  };
  setDemoResponse(DINERO_PATHS.balance, nextBalance);

  // Movimientos: un asiento `payout` (−neto) y, si hay comisión, uno `fee` (−comisión).
  const summary = { id, method: account.method, status: 'processing' as const, failureCode: null };
  const common = {
    currency: 'USD' as const,
    createdAt: base.createdAt,
    campaignTitle: null,
    videoTitle: null,
    payout: summary,
  };
  const added: Movement[] = [];
  if (feeCents > 0) {
    added.push({ ...common, id: newIdempotencyKey(), kind: 'payout_fee', amountCents: -feeCents });
  }
  added.push({ ...common, id: newIdempotencyKey(), kind: 'payout', amountCents: -netCents });
  const movements = read(DINERO_PATHS.movements, movementsPageSchema);
  setDemoResponse(DINERO_PATHS.movements, { ...movements, items: [...added, ...movements.items] });

  const payouts = read(DINERO_PATHS.payouts, payoutsPageSchema);
  setDemoResponse(DINERO_PATHS.payouts, { ...payouts, items: [processing, ...payouts.items] });
  setDemoResponse(DINERO_PATHS.payout(id), processing);

  return response;
}
