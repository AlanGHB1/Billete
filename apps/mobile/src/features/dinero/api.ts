import {
  balanceSchema,
  kycSchema,
  movementsPageSchema,
  payoutAccountListSchema,
  payoutAccountSchema,
  payoutMethodListSchema,
  payoutSchema,
  payoutsPageSchema,
  pendingEarningsSchema,
  type KycUpsert,
  type PayoutAccountCreate,
  type PayoutCreate,
} from '@billete/shared';
import { apiRequest } from '../../lib/api';
import { DINERO_PATHS, demoCreateAccount, demoRequestPayout, demoUpsertKyc } from './demo';

/** Llamadas de Mi dinero y retiros. Todas con sesión; todo validado con `@billete/shared`. */

/** Movimientos por página (CLAUDE.md §4: paginación por cursor). */
export const MOVEMENTS_PAGE_SIZE = 20;

export const fetchBalance = () => apiRequest(DINERO_PATHS.balance, { schema: balanceSchema });

export function fetchMovements(cursor: string | null) {
  const query = cursor
    ? `?limit=${MOVEMENTS_PAGE_SIZE}&cursor=${encodeURIComponent(cursor)}`
    : `?limit=${MOVEMENTS_PAGE_SIZE}`;
  return apiRequest(`${DINERO_PATHS.movements}${query}`, { schema: movementsPageSchema });
}

export const fetchPendingEarnings = () =>
  apiRequest(DINERO_PATHS.pendingEarnings, { schema: pendingEarningsSchema });

export const fetchKyc = () => apiRequest(DINERO_PATHS.kyc, { schema: kycSchema });

export const fetchPayoutMethods = () =>
  apiRequest(DINERO_PATHS.methods, { schema: payoutMethodListSchema });

export const fetchPayoutAccounts = () =>
  apiRequest(DINERO_PATHS.accounts, { schema: payoutAccountListSchema });

export const fetchPayout = (id: string) =>
  apiRequest(DINERO_PATHS.payout(encodeURIComponent(id)), { schema: payoutSchema });

export const fetchPayouts = () => apiRequest(DINERO_PATHS.payouts, { schema: payoutsPageSchema });

/** S5a: `PUT /v1/me/kyc`. */
export const saveKyc = (input: KycUpsert) =>
  apiRequest(DINERO_PATHS.kyc, {
    method: 'PUT',
    body: input,
    schema: kycSchema,
    demo: () => demoUpsertKyc(input),
  });

/** S5a2: `POST /v1/me/payout-accounts` (con `Idempotency-Key`). */
export const createPayoutAccount = ({
  input,
  idempotencyKey,
}: {
  input: PayoutAccountCreate;
  idempotencyKey: string;
}) =>
  apiRequest(DINERO_PATHS.accounts, {
    method: 'POST',
    body: input,
    idempotencyKey,
    schema: payoutAccountSchema,
    demo: () => demoCreateAccount(input),
  });

/** S5b: `POST /v1/payouts` (con `Idempotency-Key`). */
export const requestPayout = ({
  input,
  idempotencyKey,
}: {
  input: PayoutCreate;
  idempotencyKey: string;
}) =>
  apiRequest(DINERO_PATHS.payouts, {
    method: 'POST',
    body: input,
    idempotencyKey,
    schema: payoutSchema,
    demo: () => demoRequestPayout(input, idempotencyKey),
  });
