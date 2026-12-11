import { campaigns } from '@billete/db';
import { DEMO_PHONE } from '@billete/db/seeds';
import {
  jobDetailResponseSchema,
  jobListResponseSchema,
  myJobListResponseSchema,
  nextStepResponseSchema,
  type JobDetail,
  type JobListResponse,
  type JobSummary,
} from '@billete/shared';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { jobsDemoEndpoints } from '../../../scripts/demo-endpoints.jobs';
import { createTestApp, errorCode } from '../../testing/test-app';

/** Lecturas de trabajos: «Solo mirar» sin sesión, S2/S3 con sesión y «Tus trabajos» de S1. */

/** UUID v7 válido que no es de ningún trabajo. */
const MISSING_ID = '01900000-0000-7000-8000-000000000000';

let t: Awaited<ReturnType<typeof createTestApp>>;
let maria: string;
const ids: Record<'warzone' | 'noches' | 'moda' | 'podcast' | 'artista', string> = {
  warzone: '',
  noches: '',
  moda: '',
  podcast: '',
  artista: '',
};
const TITLES = {
  warzone: 'Streamer de Warzone',
  noches: 'Noches de Caracas',
  moda: '[Marca de moda]',
  podcast: 'Podcast Negocios Locales',
  artista: '[Artista urbano]',
} as const;

beforeAll(async () => {
  t = await createTestApp({ demo: true });
  for (const [key, title] of Object.entries(TITLES) as [keyof typeof TITLES, string][]) {
    const [row] = await t.db
      .select({ id: campaigns.id })
      .from(campaigns)
      .where(eq(campaigns.title, title));
    ids[key] = row?.id ?? '';
  }
  maria = await t.login(DEMO_PHONE);
});

afterAll(async () => {
  await t.close();
});

const get = (path: string, token?: string) =>
  t.app.request(path, token ? { headers: { authorization: `Bearer ${token}` } } : {});

async function list(path: string, token?: string): Promise<JobListResponse> {
  const res = await get(path, token);
  expect(res.status).toBe(200);
  return jobListResponseSchema.parse(await res.json());
}

async function detail(id: string, token?: string) {
  const res = await get(`/v1/campaigns/${id}`, token);
  expect(res.status).toBe(200);
  return jobDetailResponseSchema.parse(await res.json());
}

function unlocked<T extends { locked: boolean }>(
  item: T | undefined,
): Extract<T, { locked: false }> {
  if (!item || item.locked) throw new Error('se esperaba un trabajo sin candado');
  return item as Extract<T, { locked: false }>;
}

describe('GET /v1/campaigns sin sesión (S0a «Solo mirar»)', () => {
  it('lista los 5 trabajos del mapa en el orden de S2, con las privadas bajo candado', async () => {
    const body = await list('/v1/campaigns');
    expect(body.nextCursor).toBeNull();
    expect(body.items.map((item) => item.id)).toEqual([
      ids.warzone,
      ids.noches,
      ids.moda,
      ids.podcast,
      ids.artista,
    ]);
    expect(body.items[2]).toEqual({ locked: true, id: ids.moda, visibility: 'private' });
    expect(body.items[4]).toEqual({ locked: true, id: ids.artista, visibility: 'private' });
    // Ni la marca ni el pago de las privadas.
    const raw = JSON.stringify(body);
    expect(raw).not.toContain('Marca de moda');
    expect(raw).not.toContain('Artista urbano');
  });

  it('cada tarjeta trae el pago en centavos, los días y lugares que quedan, sin viewer', async () => {
    const body = await list('/v1/campaigns');
    expect(unlocked(body.items[0])).toEqual({
      locked: false,
      id: ids.warzone,
      title: 'Streamer de Warzone',
      brandName: '[Streamer]',
      category: 'clip',
      imageUrl: null,
      visibility: 'public',
      status: 'active',
      pay: { model: 'per_1k_views', rateCents: 200, currency: 'USD' },
      endsAt: expect.any(String) as string,
      daysLeft: 6,
      slotsLeft: 63,
      slotsTotal: 100,
      viewer: null,
    } satisfies JobSummary);
    const noches = unlocked(body.items[1]);
    expect(noches.status).toBe('full');
    expect(noches.slotsLeft).toBe(0);
  });

  it('filtra por categoría (los filtros de S2)', async () => {
    const body = await list('/v1/campaigns?category=clip');
    expect(body.items.map((item) => item.id)).toEqual([ids.warzone, ids.podcast]);
  });

  it('pagina con cursor sin repetir ni saltar trabajos', async () => {
    const seen: string[] = [];
    let cursor: string | null = null;
    let pages = 0;
    do {
      const query: string = cursor ? `&cursor=${cursor}` : '';
      const body = await list(`/v1/campaigns?limit=2${query}`);
      seen.push(...body.items.map((item) => item.id));
      cursor = body.nextCursor;
      pages++;
    } while (cursor && pages < 10);
    expect(pages).toBe(3);
    expect(seen).toEqual(Object.values(ids));
  });

  it('un cursor roto o un filtro que no existe responden VALIDATION_ERROR', async () => {
    const broken = await get('/v1/campaigns?cursor=no-es-un-cursor');
    expect(broken.status).toBe(400);
    expect(await errorCode(broken)).toBe('VALIDATION_ERROR');
    const category = await get('/v1/campaigns?category=baile');
    expect(category.status).toBe(400);
    expect(await errorCode(category)).toBe('VALIDATION_ERROR');
  });
});

describe('GET /v1/campaigns/:id sin sesión', () => {
  it('detalle de S3: reglas, hashtag, pasos y la calculadora ya calculada', async () => {
    const body = (await detail(ids.warzone)) as JobDetail;
    expect(body.viewer).toBeNull();
    expect(body.content).toMatchObject({
      description: expect.stringContaining('Recorta') as string,
      requiredHashtag: '#WarzoneClips',
      requiredMention: '@streamer',
      viewWindowDays: 7,
      stepsCount: 4,
    });
    expect(body.content?.rules.map((rule) => rule.kind)).toEqual(['do', 'do', 'dont']);
    // S3: «Si tu video llega a 10.000… ganas $20.00».
    expect(body.earningExamples).toEqual([
      { views: 1000, earningsCents: 200 },
      { views: 10_000, earningsCents: 2000 },
      { views: 50_000, earningsCents: 10_000 },
    ]);
    expect(body.requirements).toEqual([]);
  });

  it('trabajo lleno (S3·lleno): estado full y su calculadora ($15.00 con 10.000 vistas)', async () => {
    const body = (await detail(ids.noches)) as JobDetail;
    expect(body.status).toBe('full');
    expect(body.earningExamples[1]).toEqual({ views: 10_000, earningsCents: 1500 });
  });

  it('una privada sin sesión solo dice que es privada', async () => {
    expect(await detail(ids.moda)).toEqual({ locked: true, id: ids.moda, visibility: 'private' });
  });

  it('un trabajo que no existe responde NOT_FOUND; un id mal formado, VALIDATION_ERROR', async () => {
    const missing = await get(`/v1/campaigns/${MISSING_ID}`);
    expect(missing.status).toBe(404);
    expect(await errorCode(missing)).toBe('NOT_FOUND');
    const bad = await get('/v1/campaigns/123');
    expect(bad.status).toBe(400);
    expect(await errorCode(bad)).toBe('VALIDATION_ERROR');
  });
});

describe('borradores y trabajos terminados', () => {
  const extra = { draft: '', ended: '' };

  beforeAll(async () => {
    const base = {
      brandName: '[Prueba]',
      category: 'clip' as const,
      description: 'Prueba',
      payModel: 'per_video' as const,
      rateCents: 100,
      budgetCents: 1000,
      slotsTotal: 10,
      viewWindowDays: 7,
      requiredHashtag: '#Prueba',
    };
    const day = 24 * 60 * 60 * 1000;
    const rows = await t.db
      .insert(campaigns)
      .values([
        {
          ...base,
          title: 'Borrador',
          status: 'draft',
          startsAt: new Date(Date.now() - day),
          endsAt: new Date(Date.now() + 10 * day),
        },
        {
          ...base,
          title: 'Ya terminó',
          status: 'active',
          startsAt: new Date(Date.now() - 10 * day),
          endsAt: new Date(Date.now() - day),
        },
      ])
      .returning({ id: campaigns.id, title: campaigns.title });
    extra.draft = rows.find((row) => row.title === 'Borrador')?.id ?? '';
    extra.ended = rows.find((row) => row.title === 'Ya terminó')?.id ?? '';
  });

  afterAll(async () => {
    await t.db.delete(campaigns).where(eq(campaigns.brandName, '[Prueba]'));
  });

  it('no salen en la lista', async () => {
    const body = await list('/v1/campaigns');
    expect(body.items.map((item) => item.id)).not.toContain(extra.draft);
    expect(body.items.map((item) => item.id)).not.toContain(extra.ended);
  });

  it('el terminado se puede abrir y dice ended; el borrador no existe', async () => {
    const ended = (await detail(extra.ended)) as JobDetail;
    expect(ended.status).toBe('ended');
    expect(ended.daysLeft).toBe(0);
    expect(ended.earningExamples).toEqual([]);
    expect((await get(`/v1/campaigns/${extra.draft}`)).status).toBe(404);
  });
});

describe('con la sesión de María (S2 y S3)', () => {
  it('cada tarjeta trae lo suyo, y las privadas se ven (sin candado) para pedir acceso', async () => {
    const body = await list('/v1/campaigns', maria);
    const byId = new Map(body.items.map((item) => [item.id, unlocked(item)]));
    expect(byId.get(ids.warzone)?.viewer).toEqual({
      joined: true,
      access: 'not_needed',
      slotAlert: false,
    });
    expect(byId.get(ids.noches)?.viewer).toEqual({
      joined: false,
      access: 'not_needed',
      slotAlert: false,
    });
    const moda = byId.get(ids.moda);
    expect(moda?.brandName).toBe('[Marca de moda]');
    expect(moda?.pay).toEqual({ model: 'per_video', rateCents: 500, currency: 'USD' });
    expect(moda?.slotsLeft).toBe(40);
    expect(moda?.viewer).toEqual({ joined: false, access: 'none', slotAlert: false });
  });

  it('privada sin acceso: tarjeta y requisitos, pero sin reglas ni hashtag', async () => {
    const body = (await detail(ids.moda, maria)) as JobDetail;
    expect(body.locked).toBe(false);
    expect(body.content).toBeNull();
    // S2b: «Tener tu TikTok o Instagram conectado» y «1.000 seguidores o más». María tiene 1.200.
    expect(body.requirements).toEqual([
      { kind: 'social_connected', met: true },
      { kind: 'min_followers', minFollowers: 1000, met: true },
    ]);
    // Paga por video: no hay calculadora.
    expect(body.earningExamples).toEqual([]);
    expect(JSON.stringify(body)).not.toContain('#MarcaDeModa');
  });

  it('sin sesión, los requisitos salen sin saber si se cumplen', async () => {
    await t.db.update(campaigns).set({ minFollowers: 500 }).where(eq(campaigns.id, ids.podcast));
    const body = (await detail(ids.podcast)) as JobDetail;
    expect(body.requirements).toEqual([
      { kind: 'social_connected', met: null },
      { kind: 'min_followers', minFollowers: 500, met: null },
    ]);
    await t.db.update(campaigns).set({ minFollowers: null }).where(eq(campaigns.id, ids.podcast));
  });
});

describe('GET /v1/me/campaigns y /v1/me/next-step (S1)', () => {
  it('«Tus trabajos»: el último que tomó primero, con sus videos y lo ganado desde el ledger', async () => {
    const res = await get('/v1/me/campaigns', maria);
    expect(res.status).toBe(200);
    const body = myJobListResponseSchema.parse(await res.json());
    expect(body.nextCursor).toBeNull();
    expect(body.items.map((item) => item.id)).toEqual([ids.warzone, ids.podcast]);
    // S1: «Streamer de Warzone · 3 videos · ganaste $18.60» ($6.80 todavía en camino).
    expect(body.items[0]).toMatchObject({
      title: 'Streamer de Warzone',
      status: 'active',
      videos: { total: 5, accepted: 3 },
      earnedCents: 1860,
      pendingCents: 680,
      currency: 'USD',
    });
    // «Podcast Negocios Locales · ganaste $3.90» ($3.40 en camino).
    expect(body.items[1]).toMatchObject({
      videos: { total: 2, accepted: 2 },
      earnedCents: 390,
      pendingCents: 340,
    });
  });

  it('pagina «Tus trabajos» con cursor', async () => {
    const first = myJobListResponseSchema.parse(
      await (await get('/v1/me/campaigns?limit=1', maria)).json(),
    );
    expect(first.items.map((item) => item.id)).toEqual([ids.warzone]);
    expect(first.nextCursor).not.toBeNull();
    const second = myJobListResponseSchema.parse(
      await (await get(`/v1/me/campaigns?limit=1&cursor=${first.nextCursor}`, maria)).json(),
    );
    expect(second.items.map((item) => item.id)).toEqual([ids.podcast]);
    expect(second.nextCursor).toBeNull();
  });

  it('«Tu siguiente paso»: subir el video del último trabajo que tomó', async () => {
    const res = await get('/v1/me/next-step', maria);
    expect(res.status).toBe(200);
    expect(nextStepResponseSchema.parse(await res.json())).toEqual({
      step: 'publish',
      job: { id: ids.warzone, title: 'Streamer de Warzone', category: 'clip', imageUrl: null },
    });
  });

  it('sin sesión responden UNAUTHORIZED', async () => {
    for (const path of ['/v1/me/campaigns', '/v1/me/next-step']) {
      const res = await get(path);
      expect(res.status).toBe(401);
      expect(await errorCode(res)).toBe('UNAUTHORIZED');
    }
  });

  it('un token inventado cuenta como sin sesión', async () => {
    expect((await get('/v1/me/campaigns', 'token-inventado')).status).toBe(401);
    const body = await list('/v1/campaigns', 'token-inventado');
    expect(body.items[2]?.locked).toBe(true);
  });
});

describe('rutas para la foto de demo (scripts/demo-endpoints.jobs.ts)', () => {
  it('todas responden 200 sobre el seed demo, con y sin sesión', async () => {
    const endpoints = await jobsDemoEndpoints(t.db);
    expect(endpoints.length).toBeGreaterThan(10);
    for (const endpoint of endpoints) {
      const res = await get(endpoint.path, endpoint.auth ? maria : undefined);
      expect({ path: endpoint.path, status: res.status }).toEqual({
        path: endpoint.path,
        status: 200,
      });
    }
  });
});
