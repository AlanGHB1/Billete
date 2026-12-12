import { devices, notifications } from '@billete/db';
import {
  deviceResponseSchema,
  notificationListResponseSchema,
  notificationSettingsSchema,
  unreadCountResponseSchema,
  type Notification,
} from '@billete/shared';
import { eq } from 'drizzle-orm';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createRecordingPushSender } from '../../providers/push';
import { createMoneyTestbed, errorCode, type MoneyTestbed } from '../../test-utils/money';
import * as service from './service';

/** Notificaciones: S8 (lista, «Nuevos» y «Antes»), la campana de S1, S6g y los tokens push. */

let bed: MoneyTestbed;
let maria: string;

const TOKEN_A = 'ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]';
const TOKEN_B = 'ExponentPushToken[bbbbbbbbbbbbbbbbbbbbbb]';

beforeAll(async () => {
  bed = await createMoneyTestbed();
  maria = await bed.sessionFor(bed.mariaId);
});

afterAll(async () => {
  await bed.close();
});

async function list(token: string, query = ''): Promise<Notification[]> {
  const res = await bed.call('GET', `/v1/me/notifications${query}`, { token });
  expect(res.status).toBe(200);
  return notificationListResponseSchema.parse(await res.json()).items;
}

async function unread(token: string): Promise<number> {
  const res = await bed.call('GET', '/v1/me/notifications/unread-count', { token });
  expect(res.status).toBe(200);
  return unreadCountResponseSchema.parse(await res.json()).unreadCount;
}

/** Persona nueva con sesión. */
async function newPerson() {
  const id = await bed.createUser();
  return { id, token: await bed.sessionFor(id) };
}

describe('sin sesión', () => {
  it.each([
    ['GET', '/v1/me/notifications'],
    ['GET', '/v1/me/notifications/unread-count'],
    ['POST', '/v1/me/notifications/read'],
    ['GET', '/v1/me/notification-settings'],
    ['PUT', '/v1/me/devices'],
  ])('%s %s responde UNAUTHORIZED', async (method, path) => {
    const res = await bed.call(method, path, method === 'GET' ? {} : { body: {} });
    expect(res.status).toBe(401);
    expect(await errorCode(res)).toBe('UNAUTHORIZED');
  });
});

describe('GET /v1/me/notifications (S8)', () => {
  it('María ve las del seed: de la más nueva a la más vieja, dos «Nuevos» y el resto «Antes»', async () => {
    const items = await list(maria);
    expect(items.map((item) => item.type)).toEqual([
      'submission_paid',
      'submission_accepted',
      'chat_reply',
      'submission_paid',
      'support_reply',
      'submission_rejected',
      'submission_paid',
    ]);
    expect(items.filter((item) => item.isNew)).toHaveLength(2);
    expect(items[0]).toMatchObject({
      category: 'money',
      titleKey: 'notifications:types.submission_paid.title',
      params: { amountCents: 1240, campaignTitle: 'Streamer de Warzone' },
      deepLink: '/mi-dinero',
      isNew: true,
      readAt: null,
    });
    expect(items[1]?.deepLink).toMatch(/^\/trabajo\/[0-9a-f-]{36}\/mi-trabajo$/);
    expect(items[5]?.deepLink).toMatch(/^\/video\/[0-9a-f-]{36}$/);
    expect(await unread(maria)).toBe(2);
  });

  it('pagina con cursor sin repetir ni saltar ninguna', async () => {
    const all = await list(maria);
    const seen: string[] = [];
    let cursor: string | null = null;
    let pages = 0;
    do {
      const query: string = `?limit=3${cursor ? `&cursor=${cursor}` : ''}`;
      const res = await bed.call('GET', `/v1/me/notifications${query}`, { token: maria });
      const body = notificationListResponseSchema.parse(await res.json());
      seen.push(...body.items.map((item) => item.id));
      cursor = body.nextCursor;
      pages++;
    } while (cursor && pages < 10);
    expect(pages).toBe(3);
    expect(seen).toEqual(all.map((item) => item.id));
  });

  it('un cursor roto responde VALIDATION_ERROR', async () => {
    const res = await bed.call('GET', '/v1/me/notifications?cursor=roto', { token: maria });
    expect(await errorCode(res)).toBe('VALIDATION_ERROR');
  });

  it('cada persona solo ve las suyas', async () => {
    const other = await newPerson();
    expect(await list(other.token)).toEqual([]);
    expect(await unread(other.token)).toBe(0);
  });
});

describe('POST /v1/me/notifications/read', () => {
  it('marca por ids (solo las propias) y después todas', async () => {
    const person = await newPerson();
    const now = new Date();
    const own = await bed.db.transaction(async (tx) => [
      await service.createNotification(
        tx,
        { userId: person.id, type: 'submission_accepted', params: { campaignTitle: 'X' } },
        new Date(now.getTime() - 2000),
      ),
      await service.createNotification(
        tx,
        { userId: person.id, type: 'news' },
        new Date(now.getTime() - 1000),
      ),
    ]);
    const [mariaFirst] = await list(maria);
    expect(await unread(person.token)).toBe(2);

    // Un id ajeno (de María) se ignora.
    const res = await bed.call('POST', '/v1/me/notifications/read', {
      token: person.token,
      body: { ids: [own[0]?.id, mariaFirst?.id] },
    });
    expect(unreadCountResponseSchema.parse(await res.json())).toEqual({ unreadCount: 1 });
    expect((await list(maria))[0]?.isNew).toBe(true);

    const items = await list(person.token);
    expect(items.map((item) => [item.type, item.isNew])).toEqual([
      ['news', true],
      ['submission_accepted', false],
    ]);

    const all = await bed.call('POST', '/v1/me/notifications/read', {
      token: person.token,
      body: { all: true },
    });
    expect(unreadCountResponseSchema.parse(await all.json())).toEqual({ unreadCount: 0 });
    // Repetirlo no cambia la fecha de lectura.
    const readAt = (await list(person.token))[0]?.readAt;
    await bed.call('POST', '/v1/me/notifications/read', {
      token: person.token,
      body: { all: true },
    });
    expect((await list(person.token))[0]?.readAt).toBe(readAt);
  });

  it('un cuerpo vacío o con ids que no son UUID responde VALIDATION_ERROR', async () => {
    for (const body of [{}, { ids: [] }, { ids: ['x'] }, { all: false }]) {
      const res = await bed.call('POST', '/v1/me/notifications/read', { token: maria, body });
      expect(await errorCode(res)).toBe('VALIDATION_ERROR');
    }
  });
});

describe('GET|PUT /v1/me/notification-settings (S6g)', () => {
  it('sin ajustes guardados devuelve los del mapa (todo encendido menos Novedades)', async () => {
    const person = await newPerson();
    const res = await bed.call('GET', '/v1/me/notification-settings', { token: person.token });
    expect(notificationSettingsSchema.parse(await res.json())).toEqual({
      money: true,
      videos: true,
      newJobs: true,
      news: false,
    });
  });

  it('PUT guarda los cuatro interruptores y GET los devuelve', async () => {
    const person = await newPerson();
    const settings = { money: true, videos: false, newJobs: false, news: true };
    const put = await bed.call('PUT', '/v1/me/notification-settings', {
      token: person.token,
      body: settings,
    });
    expect(await put.json()).toEqual(settings);
    const again = await bed.call('PUT', '/v1/me/notification-settings', {
      token: person.token,
      body: { ...settings, money: false },
    });
    expect(await again.json()).toEqual({ ...settings, money: false });
    const get = await bed.call('GET', '/v1/me/notification-settings', { token: person.token });
    expect(await get.json()).toEqual({ ...settings, money: false });
  });

  it('le falta un interruptor o trae uno que no existe: VALIDATION_ERROR', async () => {
    for (const body of [
      { money: true, videos: true, newJobs: true },
      { money: true, videos: true, newJobs: true, news: true, replies: false },
    ]) {
      const res = await bed.call('PUT', '/v1/me/notification-settings', { token: maria, body });
      expect(await errorCode(res)).toBe('VALIDATION_ERROR');
    }
  });
});

describe('PUT|DELETE /v1/me/devices (token push)', () => {
  it('registra el teléfono, lo pasa a quien entra después y lo quita', async () => {
    const a = await newPerson();
    const b = await newPerson();
    const put = await bed.call('PUT', '/v1/me/devices', {
      token: a.token,
      body: { expoPushToken: TOKEN_A, platform: 'ios' },
    });
    expect(put.status).toBe(200);
    deviceResponseSchema.parse(await put.json());

    // Otra persona entra en el mismo teléfono: el token pasa a ella.
    await bed.call('PUT', '/v1/me/devices', {
      token: b.token,
      body: { expoPushToken: TOKEN_A, platform: 'ios' },
    });
    const rows = await bed.db.select().from(devices).where(eq(devices.expoPushToken, TOKEN_A));
    expect(rows.map((row) => row.userId)).toEqual([b.id]);

    // A ya no lo puede quitar; B sí.
    const notMine = await bed.call('DELETE', '/v1/me/devices', {
      token: a.token,
      body: { expoPushToken: TOKEN_A },
    });
    expect(await notMine.json()).toEqual({ removed: false });
    const removed = await bed.call('DELETE', '/v1/me/devices', {
      token: b.token,
      body: { expoPushToken: TOKEN_A },
    });
    expect(await removed.json()).toEqual({ removed: true });
  });

  it('un token que no es de Expo responde VALIDATION_ERROR', async () => {
    const res = await bed.call('PUT', '/v1/me/devices', {
      token: maria,
      body: { expoPushToken: 'cualquier-cosa', platform: 'ios' },
    });
    expect(await errorCode(res)).toBe('VALIDATION_ERROR');
  });
});

describe('notify: fila siempre, push según S6g', () => {
  const logger = pino({ level: 'silent' });

  it('con «Mi dinero» apagado guarda la notificación pero no manda push; «replies» siempre va', async () => {
    const person = await newPerson();
    await bed.call('PUT', '/v1/me/devices', {
      token: person.token,
      body: { expoPushToken: TOKEN_B, platform: 'android' },
    });
    await bed.call('PUT', '/v1/me/notification-settings', {
      token: person.token,
      body: { money: false, videos: false, newJobs: false, news: false },
    });
    const push = createRecordingPushSender();

    const paid = await bed.db.transaction((tx) =>
      service.createNotification(
        tx,
        { userId: person.id, type: 'submission_paid', params: { amountCents: 500 } },
        new Date(),
      ),
    );
    expect(await service.deliverPush(bed.db, { push, logger }, paid)).toBe(0);

    const reply = await bed.db.transaction((tx) =>
      service.createNotification(
        tx,
        { userId: person.id, type: 'support_reply', params: { topic: 'money' } },
        new Date(),
      ),
    );
    expect(await service.deliverPush(bed.db, { push, logger }, reply)).toBe(1);
    expect(push.sent).toEqual([
      {
        to: TOKEN_B,
        titleKey: 'notifications:types.support_reply.title',
        params: { topic: 'money' },
        deepLink: null,
      },
    ]);

    // Las dos quedaron en S8.
    const stored = await bed.db
      .select({ type: notifications.type })
      .from(notifications)
      .where(eq(notifications.userId, person.id));
    expect(stored.map((row) => row.type).sort()).toEqual(['submission_paid', 'support_reply']);
  });

  it('si el proveedor de push falla, no rompe nada', async () => {
    const person = await newPerson();
    await bed.call('PUT', '/v1/me/devices', {
      token: person.token,
      body: { expoPushToken: 'ExponentPushToken[cccccccccccccccccccccc]', platform: 'ios' },
    });
    const row = await bed.db.transaction((tx) =>
      service.createNotification(tx, { userId: person.id, type: 'chat_reply' }, new Date()),
    );
    const failing = { send: () => Promise.reject(new Error('Expo caído')) };
    expect(await service.deliverPush(bed.db, { push: failing, logger }, row)).toBe(0);
  });
});
