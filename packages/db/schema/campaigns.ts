import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgTable,
  text,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { id, timestamps, tstz } from './_columns';
import {
  accessRequestStatusEnum,
  campaignAssetKindEnum,
  campaignCategoryEnum,
  campaignMemberStatusEnum,
  campaignRuleKindEnum,
  campaignStatusEnum,
  campaignVisibilityEnum,
  currencyEnum,
  payModelEnum,
} from './enums';
import { users } from './users';

/** Trabajos (campañas). En la UI se dicen «trabajos» (docs/glosario.md). */
export const campaigns = pgTable(
  'campaigns',
  {
    id: id(),
    title: text('title').notNull(),
    brandName: text('brand_name').notNull(),
    category: campaignCategoryEnum('category').notNull(),
    imageUrl: text('image_url'),
    description: text('description').notNull(),
    payModel: payModelEnum('pay_model').notNull(),
    /** Centavos por cada 1.000 vistas o por video, según `pay_model`. */
    rateCents: integer('rate_cents').notNull(),
    currency: currencyEnum('currency').notNull().default('USD'),
    budgetCents: integer('budget_cents').notNull(),
    slotsTotal: integer('slots_total').notNull(),
    slotsTaken: integer('slots_taken').notNull().default(0),
    startsAt: tstz('starts_at').notNull(),
    endsAt: tstz('ends_at').notNull(),
    /** Días que se cuentan las vistas de cada video aceptado (diseño: 7). */
    viewWindowDays: integer('view_window_days').notNull(),
    visibility: campaignVisibilityEnum('visibility').notNull().default('public'),
    /** Cada campaña define su hashtag (§5): `#WarzoneClips`. */
    requiredHashtag: text('required_hashtag').notNull(),
    requiredMention: text('required_mention'),
    minFollowers: integer('min_followers'),
    status: campaignStatusEnum('status').notNull().default('draft'),
    createdBy: uuid('created_by').references(() => users.id),
    ...timestamps(),
  },
  (t) => [
    index('campaigns_status_visibility_idx').on(t.status, t.visibility),
    check('campaigns_rate_positive', sql`${t.rateCents} > 0`),
    check('campaigns_budget_non_negative', sql`${t.budgetCents} >= 0`),
    check(
      'campaigns_slots_valid',
      sql`${t.slotsTotal} > 0 AND ${t.slotsTaken} >= 0 AND ${t.slotsTaken} <= ${t.slotsTotal}`,
    ),
    check('campaigns_dates_valid', sql`${t.endsAt} > ${t.startsAt}`),
    check('campaigns_view_window_positive', sql`${t.viewWindowDays} > 0`),
    check('campaigns_hashtag_format', sql`${t.requiredHashtag} ~ '^#[^[:space:]#]+$'`),
    check('campaigns_min_followers_non_negative', sql`${t.minFollowers} >= 0`),
  ],
).enableRLS();

/** Reglas de S3 (✓ / ✕). El checklist que la persona confirma al subir sale de aquí. */
export const campaignRules = pgTable(
  'campaign_rules',
  {
    id: id(),
    campaignId: uuid('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    text: text('text').notNull(),
    kind: campaignRuleKindEnum('kind').notNull(),
    sortOrder: integer('sort_order').notNull(),
    ...timestamps(),
  },
  (t) => [unique('campaign_rules_campaign_order').on(t.campaignId, t.sortOrder)],
).enableRLS();

/** Los 4 pasos de «Cómo hacer tu video» (S4). */
export const campaignSteps = pgTable(
  'campaign_steps',
  {
    id: id(),
    campaignId: uuid('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    body: text('body').notNull(),
    sortOrder: integer('sort_order').notNull(),
    ...timestamps(),
  },
  (t) => [unique('campaign_steps_campaign_order').on(t.campaignId, t.sortOrder)],
).enableRLS();

/** Video explicativo y material de la campaña. Va en Storage o es un enlace externo. */
export const campaignAssets = pgTable(
  'campaign_assets',
  {
    id: id(),
    campaignId: uuid('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    kind: campaignAssetKindEnum('kind').notNull(),
    title: text('title').notNull(),
    storagePath: text('storage_path'),
    externalUrl: text('external_url'),
    durationSeconds: integer('duration_seconds'),
    sortOrder: integer('sort_order').notNull().default(0),
    ...timestamps(),
  },
  (t) => [
    index('campaign_assets_campaign_idx').on(t.campaignId),
    check(
      'campaign_assets_one_location',
      sql`(${t.storagePath} IS NULL) <> (${t.externalUrl} IS NULL)`,
    ),
  ],
).enableRLS();

/** Quién tomó el trabajo («Quiero este trabajo» → «Estás dentro»). */
export const campaignMembers = pgTable(
  'campaign_members',
  {
    id: id(),
    campaignId: uuid('campaign_id')
      .notNull()
      .references(() => campaigns.id),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    status: campaignMemberStatusEnum('status').notNull().default('active'),
    /** El video tiene que publicarse después de esta fecha (§10.1). */
    joinedAt: tstz('joined_at').notNull().defaultNow(),
    ...timestamps(),
  },
  (t) => [
    unique('campaign_members_campaign_user').on(t.campaignId, t.userId),
    index('campaign_members_user_idx').on(t.userId),
  ],
).enableRLS();

/** Códigos de invitación a campañas privadas. `code` es la referencia pública corta. */
export const campaignInviteCodes = pgTable(
  'campaign_invite_codes',
  {
    id: id(),
    campaignId: uuid('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    code: text('code').notNull().unique(),
    maxUses: integer('max_uses'),
    usesCount: integer('uses_count').notNull().default(0),
    expiresAt: tstz('expires_at'),
    revokedAt: tstz('revoked_at'),
    createdBy: uuid('created_by').references(() => users.id),
    ...timestamps(),
  },
  (t) => [
    check(
      'campaign_invite_codes_uses_valid',
      sql`${t.usesCount} >= 0 AND (${t.maxUses} IS NULL OR ${t.usesCount} <= ${t.maxUses})`,
    ),
  ],
).enableRLS();

/** «Pedir acceso» (S2b). Con un código válido se aprueba al instante. */
export const campaignAccessRequests = pgTable(
  'campaign_access_requests',
  {
    id: id(),
    campaignId: uuid('campaign_id')
      .notNull()
      .references(() => campaigns.id),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    status: accessRequestStatusEnum('status').notNull().default('pending'),
    inviteCodeId: uuid('invite_code_id').references(() => campaignInviteCodes.id),
    decidedBy: uuid('decided_by').references(() => users.id),
    decidedAt: tstz('decided_at'),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('campaign_access_requests_one_pending')
      .on(t.campaignId, t.userId)
      .where(sql`${t.status} = 'pending'`),
    index('campaign_access_requests_status_idx').on(t.campaignId, t.status),
  ],
).enableRLS();

/** «Avísame si se abren lugares» (S3, trabajo lleno). */
export const campaignSlotAlerts = pgTable(
  'campaign_slot_alerts',
  {
    id: id(),
    campaignId: uuid('campaign_id')
      .notNull()
      .references(() => campaigns.id),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    notifiedAt: tstz('notified_at'),
    ...timestamps(),
  },
  (t) => [unique('campaign_slot_alerts_campaign_user').on(t.campaignId, t.userId)],
).enableRLS();
