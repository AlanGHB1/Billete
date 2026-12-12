import {
  campaignMembers,
  campaigns,
  conversations,
  notifications,
  outboxEvents,
  users,
} from '@billete/db';
import {
  campaignChatResponseSchema,
  conversationListResponseSchema,
  messageListResponseSchema,
  messageSentResponseSchema,
} from '@billete/shared';
import { and, eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createRecordingPushSender } from '../../providers/push';
import { createMoneyTestbed, errorCode, newKey, type MoneyTestbed } from '../../test-utils/money';
import * as service from './service';

/** «Escríbenos» (S7a/S7b), mis conversaciones y el chat con el admin de un trabajo (S4g). */

let bed: MoneyTestbed;
let maria: string;
let carlosId: string;
let supportId: string;
let reviewerId: string;
const campaignIds = { warzone: '', podcast: '', noches: '' };

const deps = () => ({ push: createRecordingPushSender(), logger: pino({ level: 'silent' }) });

async function userIdByEmail(email: string): Promise<string> {
  const [row] = await bed.db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (!row) throw new Error(`falta ${email} en el seed demo`);
  return row.id;
}

beforeAll(async () => {
  bed = await createMoneyTestbed();
  maria = await bed.sessionFor(bed.mariaId);
  carlosId = await userIdByEmail('carlos.demo@billete.app');
  supportId = await userIdByEmail('soporte.demo@billete.app');
  reviewerId = await userIdByEmail('revision.demo@billete.app');
  for (const [key, title] of [
    ['warzone', 'Streamer de Warzone'],
    ['podcast', 'Podcast Negocios Locales'],
    ['noches', 'Noches de Caracas'],
  ] as const) {
    const [row] = await bed.db
      .select({ id: campaigns.id })
      .from(campaigns)
      .where(eq(campaigns.title, title));
    campaignIds[key] = row?.id ?? '';
  }
});

afterAll(async () => {
  await bed.close();
});

async function newPerson() {
  const id = await bed.createUser();
  return { id, token: await bed.sessionFor(id) };
}

const screenshot = (userId: string) => `screenshots/${userId}/${randomUUID()}.jpg`;

describe('POST /v1/me/conversations (S7a «Enviar»)', () => {
  it('pide Idempotency-Key', async () => {
    const res = await bed.call('POST', '/v1/me/conversations', {
      token: maria,
      body: { topic: 'money', body: 'Hola' },
    });
    expect(await errorCode(res)).toBe('IDEMPOTENCY_KEY_REQUIRED');
  });

  it('abre la conversación con su mensaje y la captura; repetir la clave no duplica', async () => {
    const person = await newPerson();
    const key = newKey();
    const attachmentPath = screenshot(person.id);
    const body = { topic: 'money', body: '  Retiré y todavía no me llega.  ', attachmentPath };
    const res = await bed.call('POST', '/v1/me/conversations', {
      token: person.token,
      idempotencyKey: key,
      body,
    });
    expect(res.status).toBe(200);
    const sent = messageSentResponseSchema.parse(await res.json());
    expect(sent.conversation).toMatchObject({
      type: 'support',
      topic: 'money',
      status: 'open',
      campaign: null,
      lastMessage: { body: 'Retiré y todavía no me llega.', fromMe: true },
    });
    expect(sent.message).toMatchObject({
      body: 'Retiré y todavía no me llega.',
      attachment: { path: attachmentPath, url: null },
      fromMe: true,
      senderName: null,
    });

    const again = await bed.call('POST', '/v1/me/conversations', {
      token: person.token,
      idempotencyKey: key,
      body,
    });
    expect(again.headers.get('Idempotent-Replayed')).toBe('true');
    expect(await again.json()).toEqual(sent);

    const list = await bed.call('GET', '/v1/me/conversations', { token: person.token });
    expect(conversationListResponseSchema.parse(await list.json()).items).toHaveLength(1);

    // Para la bandeja del panel, sin el texto del mensaje.
    const events = await bed.db
      .select({ payload: outboxEvents.payload })
      .from(outboxEvents)
      .where(eq(outboxEvents.type, 'support.conversation_created'));
    expect(JSON.stringify(events)).toContain(sent.conversation.id);
    expect(JSON.stringify(events)).not.toContain('todavía no me llega');
  });

  it('rechaza un tema que no existe, un mensaje vacío o la captura de otra persona', async () => {
    const person = await newPerson();
    for (const body of [
      { topic: 'pagos', body: 'Hola' },
      { topic: 'money', body: '   ' },
      { topic: 'money', body: 'x'.repeat(2001) },
      { topic: 'money', body: 'Hola', attachmentPath: 'screenshots/../../kyc/x.jpg' },
      { topic: 'money', body: 'Hola', attachmentPath: screenshot(bed.mariaId) },
    ]) {
      const res = await bed.call('POST', '/v1/me/conversations', {
        token: person.token,
        idempotencyKey: newKey(),
        body,
      });
      expect(await errorCode(res)).toBe('VALIDATION_ERROR');
    }
  });
});

describe('GET /v1/me/conversations y mensajes', () => {
  it('María ve el chat de Warzone y su «Escríbenos», el más reciente primero', async () => {
    const res = await bed.call('GET', '/v1/me/conversations', { token: maria });
    const { items } = conversationListResponseSchema.parse(await res.json());
    expect(items.map((item) => [item.type, item.campaign?.title ?? item.topic])).toEqual([
      ['campaign_admin', 'Streamer de Warzone'],
      ['support', 'video'],
    ]);
    expect(items[0]?.lastMessage).toMatchObject({ fromMe: false });

    const onlySupport = await bed.call('GET', '/v1/me/conversations?type=support', {
      token: maria,
    });
    expect(conversationListResponseSchema.parse(await onlySupport.json()).items).toHaveLength(1);
  });

  it('los mensajes van del más nuevo al más viejo, con el nombre de quien responde', async () => {
    const list = conversationListResponseSchema.parse(
      await (await bed.call('GET', '/v1/me/conversations', { token: maria })).json(),
    );
    const chatId = list.items[0]?.id ?? '';
    const page1 = messageListResponseSchema.parse(
      await (
        await bed.call('GET', `/v1/me/conversations/${chatId}/messages?limit=2`, { token: maria })
      ).json(),
    );
    expect(page1.items.map((m) => [m.fromMe, m.senderName])).toEqual([
      [false, 'Carlos'],
      [true, null],
    ]);
    expect(page1.nextCursor).not.toBeNull();
    const page2 = messageListResponseSchema.parse(
      await (
        await bed.call(
          'GET',
          `/v1/me/conversations/${chatId}/messages?limit=2&cursor=${page1.nextCursor}`,
          { token: maria },
        )
      ).json(),
    );
    expect(page2.items.map((m) => m.body)).toEqual([
      '¡Hola María! Soy Carlos y llevo esta campaña. Si tienes dudas sobre qué subir, escríbeme aquí.',
    ]);
    expect(page2.nextCursor).toBeNull();
  });

  it('la conversación de otra persona responde NOT_FOUND (leer y escribir)', async () => {
    const list = conversationListResponseSchema.parse(
      await (await bed.call('GET', '/v1/me/conversations', { token: maria })).json(),
    );
    const other = await newPerson();
    const id = list.items[1]?.id ?? '';
    const read = await bed.call('GET', `/v1/me/conversations/${id}/messages`, {
      token: other.token,
    });
    expect(await errorCode(read)).toBe('NOT_FOUND');
    const write = await bed.call('POST', `/v1/me/conversations/${id}/messages`, {
      token: other.token,
      idempotencyKey: newKey(),
      body: { body: 'Hola' },
    });
    expect(await errorCode(write)).toBe('NOT_FOUND');
  });
});

describe('respuestas del equipo (replyAsStaff, sin ruta pública)', () => {
  it('soporte responde, la persona recibe la notificación y el push; puede seguir escribiendo', async () => {
    const person = await newPerson();
    await bed.call('PUT', '/v1/me/devices', {
      token: person.token,
      body: { expoPushToken: 'ExponentPushToken[dddddddddddddddddddddd]', platform: 'ios' },
    });
    const sent = messageSentResponseSchema.parse(
      await (
        await bed.call('POST', '/v1/me/conversations', {
          token: person.token,
          idempotencyKey: newKey(),
          body: { topic: 'account', body: 'No puedo cambiar mi foto.' },
        })
      ).json(),
    );
    const d = deps();
    const reply = await service.replyAsStaff(
      bed.db,
      d,
      { staffUserId: supportId, conversationId: sent.conversation.id, body: 'Ya lo revisamos.' },
      new Date(),
    );
    expect(reply).toMatchObject({ fromMe: false, senderName: 'Equipo de Billete' });
    expect(d.push.sent).toHaveLength(1);

    const [notification] = await bed.db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, person.id));
    expect(notification).toMatchObject({
      type: 'support_reply',
      category: 'replies',
      bodyParams: { topic: 'account' },
      deepLink: `/ayuda/mensajes/${sent.conversation.id}`,
    });

    const follow = await bed.call('POST', `/v1/me/conversations/${sent.conversation.id}/messages`, {
      token: person.token,
      idempotencyKey: newKey(),
      body: { body: '¡Gracias!' },
    });
    expect(follow.status).toBe(200);
  });

  it('sin el rol que toca responde FORBIDDEN', async () => {
    const person = await newPerson();
    const sent = messageSentResponseSchema.parse(
      await (
        await bed.call('POST', '/v1/me/conversations', {
          token: person.token,
          idempotencyKey: newKey(),
          body: { topic: 'other', body: 'Hola' },
        })
      ).json(),
    );
    for (const staffUserId of [reviewerId, carlosId, person.id]) {
      await expect(
        service.replyAsStaff(
          bed.db,
          deps(),
          { staffUserId, conversationId: sent.conversation.id, body: 'x' },
          new Date(),
        ),
      ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    }
  });

  it('en «Escríbenos» cerrada ya no se escribe: CONVERSATION_CLOSED', async () => {
    const person = await newPerson();
    const sent = messageSentResponseSchema.parse(
      await (
        await bed.call('POST', '/v1/me/conversations', {
          token: person.token,
          idempotencyKey: newKey(),
          body: { topic: 'video', body: 'Hola' },
        })
      ).json(),
    );
    await bed.db
      .update(conversations)
      .set({ status: 'closed' })
      .where(eq(conversations.id, sent.conversation.id));
    const res = await bed.call('POST', `/v1/me/conversations/${sent.conversation.id}/messages`, {
      token: person.token,
      idempotencyKey: newKey(),
      body: { body: 'Otra cosa' },
    });
    expect(await errorCode(res)).toBe('CONVERSATION_CLOSED');
  });
});

describe('chat con el admin (S4g)', () => {
  it('María ve a Carlos y su conversación de Warzone', async () => {
    const res = await bed.call('GET', `/v1/campaigns/${campaignIds.warzone}/chat`, {
      token: maria,
    });
    expect(res.status).toBe(200);
    const body = campaignChatResponseSchema.parse(await res.json());
    expect(body.campaign).toEqual({ id: campaignIds.warzone, title: 'Streamer de Warzone' });
    expect(body.admin).toEqual({ name: 'Carlos' });
    expect(body.conversationId).not.toBeNull();
  });

  it('en un trabajo sin admin, admin es null y no hay conversación todavía', async () => {
    const res = await bed.call('GET', `/v1/campaigns/${campaignIds.podcast}/chat`, {
      token: maria,
    });
    expect(campaignChatResponseSchema.parse(await res.json())).toMatchObject({
      admin: null,
      conversationId: null,
    });
  });

  it('sin haber tomado el trabajo: CAMPAIGN_NOT_JOINED; sin sesión: UNAUTHORIZED', async () => {
    const get = await bed.call('GET', `/v1/campaigns/${campaignIds.noches}/chat`, {
      token: maria,
    });
    expect(await errorCode(get)).toBe('CAMPAIGN_NOT_JOINED');
    const post = await bed.call('POST', `/v1/campaigns/${campaignIds.noches}/chat/messages`, {
      token: maria,
      idempotencyKey: newKey(),
      body: { body: 'Hola' },
    });
    expect(await errorCode(post)).toBe('CAMPAIGN_NOT_JOINED');
    const anonymous = await bed.call('GET', `/v1/campaigns/${campaignIds.warzone}/chat`);
    expect(anonymous.status).toBe(401);
  });

  it('el primer mensaje abre el chat, el segundo va al mismo y Carlos responde', async () => {
    const person = await newPerson();
    await bed.db
      .insert(campaignMembers)
      .values({ campaignId: campaignIds.warzone, userId: person.id });

    const first = messageSentResponseSchema.parse(
      await (
        await bed.call('POST', `/v1/campaigns/${campaignIds.warzone}/chat/messages`, {
          token: person.token,
          idempotencyKey: newKey(),
          body: { body: '¿Sirven clips de 50 segundos?' },
        })
      ).json(),
    );
    expect(first.conversation).toMatchObject({
      type: 'campaign_admin',
      topic: null,
      campaign: { id: campaignIds.warzone, title: 'Streamer de Warzone' },
    });
    const second = messageSentResponseSchema.parse(
      await (
        await bed.call('POST', `/v1/campaigns/${campaignIds.warzone}/chat/messages`, {
          token: person.token,
          idempotencyKey: newKey(),
          body: { body: '¿O mejor de 45?' },
        })
      ).json(),
    );
    expect(second.conversation.id).toBe(first.conversation.id);

    await service.replyAsStaff(
      bed.db,
      deps(),
      { staffUserId: carlosId, conversationId: first.conversation.id, body: 'Mejor de 45.' },
      new Date(),
    );
    const [notification] = await bed.db
      .select()
      .from(notifications)
      .where(and(eq(notifications.userId, person.id), eq(notifications.type, 'chat_reply')));
    expect(notification).toMatchObject({
      bodyParams: { campaignTitle: 'Streamer de Warzone', senderName: 'Carlos' },
      deepLink: `/trabajo/${campaignIds.warzone}/chat`,
    });

    // Si deja el trabajo, ya no escribe en su chat.
    await bed.db
      .update(campaignMembers)
      .set({ status: 'left' })
      .where(eq(campaignMembers.userId, person.id));
    const left = await bed.call('POST', `/v1/me/conversations/${first.conversation.id}/messages`, {
      token: person.token,
      idempotencyKey: newKey(),
      body: { body: 'Hola' },
    });
    expect(await errorCode(left)).toBe('CAMPAIGN_NOT_JOINED');
  });

  it('Carlos no responde chats de trabajos que no lleva', async () => {
    const person = await newPerson();
    await bed.db
      .insert(campaignMembers)
      .values({ campaignId: campaignIds.podcast, userId: person.id });
    const sent = messageSentResponseSchema.parse(
      await (
        await bed.call('POST', `/v1/campaigns/${campaignIds.podcast}/chat/messages`, {
          token: person.token,
          idempotencyKey: newKey(),
          body: { body: 'Hola' },
        })
      ).json(),
    );
    await expect(
      service.replyAsStaff(
        bed.db,
        deps(),
        { staffUserId: carlosId, conversationId: sent.conversation.id, body: 'x' },
        new Date(),
      ),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});
