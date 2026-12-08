import { sql } from 'drizzle-orm';
import { check, pgTable, unique, uuid } from 'drizzle-orm/pg-core';
import { id, timestamps } from './_columns';
import { campaigns } from './campaigns';
import { staffRoleEnum } from './enums';
import { users } from './users';

/**
 * Roles del panel (§9). `campaign_admin` va siempre atado a una campaña; los demás son globales.
 */
export const staffRoles = pgTable(
  'staff_roles',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    role: staffRoleEnum('role').notNull(),
    campaignId: uuid('campaign_id').references(() => campaigns.id),
    ...timestamps(),
  },
  (t) => [
    unique('staff_roles_user_role_campaign').on(t.userId, t.role, t.campaignId).nullsNotDistinct(),
    check(
      'staff_roles_campaign_only_for_campaign_admin',
      sql`(${t.role} = 'campaign_admin') = (${t.campaignId} IS NOT NULL)`,
    ),
  ],
).enableRLS();
