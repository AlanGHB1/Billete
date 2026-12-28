import {
  myWorkSchema,
  payoutSchema,
  socialAccountListSchema,
  submissionDetailSchema,
  submissionListResponseSchema,
} from '@billete/shared';
import { describe, expect, it } from 'vitest';
import { COMMON_DEMO_ENDPOINTS } from './demo-endpoints';
import {
  buildDemoSnapshot,
  DEMO_NOW,
  DEMO_SCENARIOS,
  scenarioKeys,
  snapshotKey,
  stabilizeIds,
  stableUuid,
} from './demo-snapshot';

describe('snapshotKey', () => {
  it('con sesión «GET /ruta»; sin sesión «GUEST GET /ruta»', () => {
    expect(snapshotKey('/v1/me/balance')).toBe('GET /v1/me/balance');
    expect(snapshotKey('/v1/campaigns?category=clip', { guest: true })).toBe(
      'GUEST GET /v1/campaigns?category=clip',
    );
  });
});

describe('stabilizeIds', () => {
  it('cambia cada UUID por uno fijo, igual en claves y cuerpos', () => {
    const a = '0193b5a0-1111-7000-8000-aaaaaaaaaaaa';
    const b = '0193b5a0-2222-7000-8000-bbbbbbbbbbbb';
    expect(
      stabilizeIds({ [`GET /v1/campaigns/${b}`]: { id: b, items: [a, b] }, x: { ref: a } }),
    ).toEqual({
      [`GET /v1/campaigns/${stableUuid(1)}`]: {
        id: stableUuid(1),
        items: [stableUuid(2), stableUuid(1)],
      },
      x: { ref: stableUuid(2) },
    });
  });
});

describe('foto de demo de la app', () => {
  it('guarda cada ruta con su clave, en JSON válido, igual en cada ejecución', async () => {
    const [first, second] = await Promise.all([buildDemoSnapshot(), buildDemoSnapshot()]);
    expect(second).toEqual(first);
    expect(JSON.parse(JSON.stringify(first))).toEqual(first);

    const keys = Object.keys(first);
    for (const key of keys) expect(key).toMatch(/^(GUEST )?GET \/v1\//);
    for (const endpoint of COMMON_DEMO_ENDPOINTS) {
      expect(keys).toContain(snapshotKey(endpoint.path, { guest: !endpoint.auth }));
    }
    const countries = first['GUEST GET /v1/countries'] as { items: { code: string }[] };
    expect(countries.items.map((country) => country.code)).toContain('VE');

    // Sin sesión, una privada va con candado; con sesión, María ve la tarjeta.
    const guest = first['GUEST GET /v1/campaigns'] as { items: { locked: boolean }[] };
    const maria = first['GET /v1/campaigns'] as { items: { locked: boolean }[] };
    expect(guest.items.some((item) => item.locked)).toBe(true);
    expect(maria.items.every((item) => !item.locked)).toBe(true);
    // María ya hizo su primer retiro ($10 de $22.50, llegó): datos para cobrar y PayPal principal.
    expect(first['GET /v1/me/balance']).toMatchObject({ availableCents: 1250, pendingCents: 1020 });
    expect(first['GET /v1/me/kyc']).toMatchObject({ status: 'verified' });
    expect(first['GET /v1/me/payout-accounts']).toMatchObject({
      items: [{ method: 'paypal', isPrimary: true }],
    });
    expect(first['GET /v1/payouts']).toMatchObject({
      items: [{ status: 'completed', amountCents: 1000 }],
    });
    expect(JSON.stringify(first)).not.toContain('maria.gonzalez@example.com');

    // Las fechas del seed no se tocan al fijar las «en vivo», aunque caigan después de la hora
    // real: cada trabajo termina justo `daysLeft` días después del reloj de la demo.
    const DAY = 24 * 60 * 60 * 1000;
    const cards = first['GET /v1/campaigns'] as { items: { endsAt: string; daysLeft: number }[] };
    for (const card of cards.items) {
      expect(new Date(card.endsAt).getTime()).toBe(DEMO_NOW.getTime() + card.daysLeft * DAY);
    }

    // Publicar (fase 4): Mi trabajo, Tus videos y cada video, con su esquema de @billete/shared.
    const byPrefix = (prefix: string) => keys.filter((key) => key.startsWith(prefix));
    expect(socialAccountListSchema.safeParse(first['GET /v1/me/social-accounts']).success).toBe(
      true,
    );
    const myWork = byPrefix('GET /v1/me/campaigns/');
    expect(myWork).toHaveLength(2);
    for (const key of myWork) expect(myWorkSchema.safeParse(first[key]).success).toBe(true);
    for (const key of byPrefix('GET /v1/me/submissions?campaignId=')) {
      expect(submissionListResponseSchema.safeParse(first[key]).success).toBe(true);
    }
    const videos = byPrefix('GET /v1/submissions/');
    expect(videos).toHaveLength(7);
    for (const key of videos) {
      expect(submissionDetailSchema.safeParse(first[key]).success).toBe(true);
    }

    // S5·→ / S5·!: el detalle de su retiro, para abrirlo desde «Retiraste a PayPal».
    const payoutDetails = byPrefix('GET /v1/payouts/');
    expect(payoutDetails).toHaveLength(1);
    for (const key of payoutDetails) expect(payoutSchema.safeParse(first[key]).success).toBe(true);

    // Sin UUID aleatorios: solo los fijos.
    const uuids = JSON.stringify(first).match(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g,
    );
    for (const id of uuids ?? []) expect(id.startsWith('00000000-0000-7000-8000-')).toBe(true);
  });

  it('una ruta que no responde 200 hace fallar la foto', async () => {
    await expect(
      buildDemoSnapshot({ endpoints: [{ path: '/v1/no-existe', auth: true }] }),
    ).rejects.toThrow('GET /v1/no-existe respondió 404');
  });

  it('una ruta repetida hace fallar la foto', async () => {
    const twice = [
      { path: '/v1/countries', auth: false },
      { path: '/v1/countries', auth: false },
    ];
    await expect(buildDemoSnapshot({ endpoints: twice })).rejects.toThrow('dos veces');
  });
});

describe('escenarios de retiro (S5·→, S5·!)', () => {
  it('scenarioKeys guarda solo lo que cambia, con el prefijo del escenario', () => {
    const base = { 'GET /v1/a': { n: 1 }, 'GET /v1/b': { n: 2 } };
    const scenario = { 'GET /v1/a': { n: 1 }, 'GET /v1/b': { n: 3 }, 'GET /v1/c': { n: 4 } };
    expect(scenarioKeys(base, scenario, 'payout_failed')).toEqual({
      'SCENARIO payout_failed GET /v1/b': { n: 3 },
      'SCENARIO payout_failed GET /v1/c': { n: 4 },
    });
  });

  it('el mismo retiro de María, en camino o devuelto por la API con su aviso', async () => {
    const [inFlight, failed] = await Promise.all([
      buildDemoSnapshot({ payoutOutcome: DEMO_SCENARIOS.payout_in_flight }),
      buildDemoSnapshot({ payoutOutcome: DEMO_SCENARIOS.payout_failed }),
    ]);
    const payoutId = (inFlight['GET /v1/payouts'] as { items: { id: string }[] }).items[0]?.id;
    expect(payoutId).toBeDefined();

    // En camino: el dinero ya salió de «disponible» ($12.50) y Mi dinero muestra el seguimiento.
    expect(inFlight['GET /v1/me/balance']).toMatchObject({
      availableCents: 1250,
      notice: 'payout_in_flight',
      latestPayoutId: payoutId,
    });
    expect(inFlight[`GET /v1/payouts/${payoutId}`]).toMatchObject({ status: 'processing' });

    // No llegó: vuelve a «disponible» ($22.50) y Mi dinero avisa con «Corregir mi correo».
    expect(failed['GET /v1/me/balance']).toMatchObject({
      availableCents: 2250,
      notice: 'payout_failed',
      latestPayoutId: payoutId,
    });
    expect(failed[`GET /v1/payouts/${payoutId}`]).toMatchObject({
      status: 'reversed',
      failureCode: 'destination_not_found',
    });
  });
});
