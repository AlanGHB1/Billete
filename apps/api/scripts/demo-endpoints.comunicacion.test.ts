import {
  accountDeletionCheckSchema,
  campaignChatResponseSchema,
  conversationListResponseSchema,
  meSchema,
  messageListResponseSchema,
  notificationListResponseSchema,
  notificationSettingsSchema,
  termsStatusSchema,
  unreadCountResponseSchema,
} from '@billete/shared';
import type { ZodType } from 'zod';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createMoneyTestbed, type MoneyTestbed } from '../src/test-utils/money';
import type { DemoEndpoint } from './demo-endpoints';
import { comunicacionDemoEndpoints } from './demo-endpoints.comunicacion';

/** Cada ruta de la foto de demo responde 200 para María con la forma que espera la app. */
function schemaFor(path: string): ZodType {
  if (path === '/v1/me') return meSchema;
  if (path === '/v1/me/terms') return termsStatusSchema;
  if (path === '/v1/me/deletion') return accountDeletionCheckSchema;
  if (path === '/v1/me/notifications') return notificationListResponseSchema;
  if (path === '/v1/me/notifications/unread-count') return unreadCountResponseSchema;
  if (path === '/v1/me/notification-settings') return notificationSettingsSchema;
  if (path === '/v1/me/conversations' || path === '/v1/me/conversations?type=support') {
    return conversationListResponseSchema;
  }
  if (/^\/v1\/me\/conversations\/[0-9a-f-]+\/messages$/.test(path)) {
    return messageListResponseSchema;
  }
  if (/^\/v1\/campaigns\/[0-9a-f-]+\/chat$/.test(path)) return campaignChatResponseSchema;
  throw new Error(`ruta sin esquema: ${path}`);
}

let bed: MoneyTestbed;
let token: string;
let endpoints: DemoEndpoint[];

beforeAll(async () => {
  bed = await createMoneyTestbed();
  token = await bed.sessionFor(bed.mariaId);
  endpoints = await comunicacionDemoEndpoints(bed.db);
});

afterAll(async () => {
  await bed.close();
});

describe('comunicacionDemoEndpoints', () => {
  it('lista el perfil, las notificaciones, las conversaciones (todas y las de Escríbenos) y los 2 chats', () => {
    expect(endpoints).toHaveLength(12);
    expect(endpoints.every((endpoint) => endpoint.auth)).toBe(true);
  });

  it('cada ruta responde 200 con su esquema de @billete/shared', async () => {
    for (const { path } of endpoints) {
      const res = await bed.call('GET', path, { token });
      expect(res.status, path).toBe(200);
      expect(schemaFor(path).safeParse(await res.json()).success, path).toBe(true);
    }
  });
});
