import {
  balanceSchema,
  kycSchema,
  payoutAccountListSchema,
  payoutSchema,
  type Balance,
  type Payout,
} from '@billete/shared';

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
