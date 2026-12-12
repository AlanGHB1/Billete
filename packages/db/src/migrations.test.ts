import { NOTIFICATION_CATEGORIES } from '@billete/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, pgErrorCode } from './testing';

type TestDb = Awaited<ReturnType<typeof createTestDb>>;

const PUBLIC_ROLES = ['anon', 'authenticated'] as const;

describe('migraciones y seguridad (CLAUDE.md §8)', () => {
  let t: TestDb;

  beforeAll(async () => {
    t = await createTestDb({
      // Simula Supabase: roles públicos que reciben permisos sobre todo lo que se cree en `public`.
      beforeMigrate: async (client) => {
        await client.exec(`
          CREATE ROLE anon NOLOGIN;
          CREATE ROLE authenticated NOLOGIN;
          GRANT USAGE ON SCHEMA public TO anon, authenticated;
          ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;
          ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated;
        `);
      },
    });
  });

  afterAll(async () => {
    await t.close();
  });

  it('crea las 40 tablas y todas tienen RLS activado', async () => {
    const { rows } = await t.client.query<{ relname: string; relrowsecurity: boolean }>(`
      SELECT c.relname, c.relrowsecurity
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r'
    `);
    expect(rows).toHaveLength(40);
    expect(rows.filter((row) => !row.relrowsecurity).map((row) => row.relname)).toEqual([]);
  });

  it('las categorías de notificación son las de @billete/shared (0004 agrega «replies»)', async () => {
    const { rows } = await t.client.query<{ value: string }>(`
      SELECT e.enumlabel AS value FROM pg_enum e JOIN pg_type ty ON ty.oid = e.enumtypid
      WHERE ty.typname = 'notification_category' ORDER BY e.enumsortorder
    `);
    expect(rows.map((row) => row.value)).toEqual([...NOTIFICATION_CATEGORIES]);
  });

  it('no hay políticas: RLS niega todo a quien no sea el dueño', async () => {
    const { rows } = await t.client.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM pg_policies WHERE schemaname = 'public'`,
    );
    expect(rows[0]?.count).toBe(0);
  });

  it('anon y authenticated no tienen permisos sobre ninguna tabla', async () => {
    const { rows } = await t.client.query<{ count: number }>(`
      SELECT count(*)::int AS count FROM information_schema.role_table_grants
      WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated')
    `);
    expect(rows[0]?.count).toBe(0);
  });

  it.each(PUBLIC_ROLES)('%s no puede leer usuarios', async (role) => {
    await t.client.exec(`SET ROLE ${role}`);
    try {
      const error = await t.client.query('SELECT * FROM users').then(
        () => null,
        (e: unknown) => e,
      );
      expect(pgErrorCode(error)).toBe('42501'); // insufficient_privilege
    } finally {
      await t.client.exec('RESET ROLE');
    }
  });

  it('las tablas de migraciones futuras tampoco quedan abiertas', async () => {
    await t.client.exec('CREATE TABLE public.future_table (id int)');
    const { rows } = await t.client.query<{ allowed: boolean }>(
      `SELECT has_table_privilege('anon', 'public.future_table', 'SELECT') AS allowed`,
    );
    expect(rows[0]?.allowed).toBe(false);
    await t.client.exec('DROP TABLE public.future_table');
  });
});
