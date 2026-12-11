import {
  balanceSchema,
  kycSchema,
  movementsPageSchema,
  payoutAccountListSchema,
  payoutMethodListSchema,
  payoutsPageSchema,
  pendingEarningsSchema,
} from '@billete/shared';
import type { ZodType } from 'zod';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createMoneyTestbed, type MoneyTestbed } from '../src/test-utils/money';
import { moneyDemoEndpoints } from './demo-endpoints.money';

/** Cada ruta de la foto de demo responde 200 con la forma que espera la app. */
const SCHEMAS: Record<(typeof moneyDemoEndpoints)[number]['path'], ZodType> = {
  '/v1/me/balance': balanceSchema,
  '/v1/me/movements': movementsPageSchema,
  '/v1/me/pending-earnings': pendingEarningsSchema,
  '/v1/me/kyc': kycSchema,
  '/v1/me/payout-methods': payoutMethodListSchema,
  '/v1/me/payout-accounts': payoutAccountListSchema,
  '/v1/payouts': payoutsPageSchema,
};

let bed: MoneyTestbed;
let token: string;

beforeAll(async () => {
  bed = await createMoneyTestbed();
  token = await bed.sessionFor(bed.mariaId);
});

afterAll(async () => {
  await bed.close();
});

describe('moneyDemoEndpoints', () => {
  it.each(moneyDemoEndpoints.map((endpoint) => [endpoint.path]))(
    '%s responde para María con su esquema de @billete/shared',
    async (path) => {
      const res = await bed.call('GET', path, { token });
      expect(res.status).toBe(200);
      expect(SCHEMAS[path].safeParse(await res.json()).success).toBe(true);
    },
  );
});
