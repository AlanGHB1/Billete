import {
  balanceSchema,
  kycSchema,
  movementsPageSchema,
  payoutAccountListSchema,
  payoutSchema,
  type Balance,
  type Payout,
} from '@billete/shared';
import { readDemo, setDemoResponse } from '../../../lib/demo';

/**
 * Datos de prueba de Mi dinero (solo tests). Todos pasan por el esquema de `@billete/shared`:
 * si la API cambia la forma, estos tests fallan.
 */

export const PAYOUT_ID = '00000000-0000-7000-8000-0000000000a1';
export const ACCOUNT_ID = '00000000-0000-7000-8000-0000000000b1';

export const balanceOf = (overrides: Partial<Balance>): Balance =>
  balanceSchema.parse({
    currency: 'USD',
    availableCents: 2250,
    pendingCents: 1020,
    thisWeekCents: 420,
    minPayoutCents: 1000,
    missingCents: 0,
    pendingCoversMissing: false,
    canWithdraw: true,
    notice: null,
    latestPayoutId: null,
    ...overrides,
  });

export const payoutOf = (overrides: Partial<Payout>): Payout =>
  payoutSchema.parse({
    id: PAYOUT_ID,
    status: 'processing',
    method: 'paypal',
    destinationMasked: 'm•••@gmail.com',
    currency: 'USD',
    amountCents: 2250,
    feeCents: 0,
    netCents: 2250,
    failureCode: null,
    etaTextKey: 'payouts:eta_one_to_two_days',
    expectedBy: '2026-12-17T15:00:00.000Z',
    createdAt: '2026-12-15T14:30:00.000Z',
    completedAt: null,
    failedAt: null,
    reversedAt: null,
    ...overrides,
  });

export const verifiedKyc = kycSchema.parse({
  status: 'verified',
  kyc: {
    legalName: 'María José González',
    documentType: 'cedula',
    documentNumberMasked: '•••••553',
    city: 'Caracas',
    countryCode: 'VE',
    verifiedAt: '2026-12-12T15:00:00.000Z',
    updatedAt: '2026-12-12T15:00:00.000Z',
  },
});

export const paypalAccounts = payoutAccountListSchema.parse({
  items: [
    {
      id: ACCOUNT_ID,
      method: 'paypal',
      destinationMasked: 'm•••@gmail.com',
      isPrimary: true,
      verifiedAt: null,
      createdAt: '2026-12-12T15:00:00.000Z',
    },
  ],
});

export const emptyPage = { items: [], nextCursor: null };

/**
 * María como antes de su primer retiro: sin «Tus datos», sin cuenta, sin retiros y con sus
 * $22.50. La foto de demo ya trae su primer retiro (Diego, 27/12); los tests del flujo de
 * primera vez parten de aquí.
 */
export function asFirstTimeMaria(): void {
  const demo = (path: string) => readDemo(path, { guest: false });
  const balance = balanceSchema.parse(demo('/v1/me/balance'));
  const movements = movementsPageSchema.parse(demo('/v1/me/movements'));
  setDemoResponse('/v1/me/kyc', { status: 'missing', kyc: null });
  setDemoResponse('/v1/me/payout-accounts', { items: [] });
  setDemoResponse('/v1/payouts', emptyPage);
  setDemoResponse('/v1/me/balance', {
    ...balance,
    availableCents: balance.availableCents + FIRST_PAYOUT_CENTS,
    latestPayoutId: null,
    notice: null,
  });
  setDemoResponse('/v1/me/movements', {
    ...movements,
    items: movements.items.filter((item) => item.kind !== 'payout'),
  });
}

/** El retiro de ejemplo de la foto de demo (`apps/api/scripts/demo-snapshot.ts`). */
const FIRST_PAYOUT_CENTS = 1000;
