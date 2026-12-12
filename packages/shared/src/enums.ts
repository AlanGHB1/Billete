import { z } from 'zod';

/**
 * Valores fijos del dominio que no son estados con transiciones (esos están en `states.ts`).
 * Son la fuente única: la base de datos (`pgEnum`), la API (Zod) y las apps usan estas listas.
 * Agregar un valor = cambiarlo aquí + una migración nueva en `packages/db`.
 */

// ── Personas ────────────────────────────────────────────────────────────────

export const USER_STATUSES = ['active', 'blocked', 'deleted'] as const;
export const userStatusSchema = z.enum(USER_STATUSES);
export type UserStatus = z.infer<typeof userStatusSchema>;

/** S6h «Tamaño de letra». Los multiplicadores están pendientes (decisiones.md #10). */
export const FONT_SCALE_PREFS = ['system', 'normal', 'large', 'xlarge'] as const;
export const fontScalePrefSchema = z.enum(FONT_SCALE_PREFS);
export type FontScalePref = z.infer<typeof fontScalePrefSchema>;

export const THEME_PREFS = ['system', 'light', 'dark'] as const;
export const themePrefSchema = z.enum(THEME_PREFS);
export type ThemePref = z.infer<typeof themePrefSchema>;

/** Roles del panel (CLAUDE.md §9). */
export const STAFF_ROLES = ['superadmin', 'campaign_admin', 'reviewer', 'support'] as const;
export const staffRoleSchema = z.enum(STAFF_ROLES);
export type StaffRole = z.infer<typeof staffRoleSchema>;

export const SOCIAL_PLATFORMS = ['tiktok', 'instagram'] as const;
export const socialPlatformSchema = z.enum(SOCIAL_PLATFORMS);
export type SocialPlatform = z.infer<typeof socialPlatformSchema>;

/** `expired`: el token venció y hay que reconectar. `revoked`: la persona la desconectó. */
export const SOCIAL_ACCOUNT_STATUSES = ['active', 'expired', 'revoked'] as const;
export const socialAccountStatusSchema = z.enum(SOCIAL_ACCOUNT_STATUSES);
export type SocialAccountStatus = z.infer<typeof socialAccountStatusSchema>;

export const DEVICE_PLATFORMS = ['ios', 'android'] as const;
export const devicePlatformSchema = z.enum(DEVICE_PLATFORMS);
export type DevicePlatform = z.infer<typeof devicePlatformSchema>;

// ── Cobros ──────────────────────────────────────────────────────────────────

/** Métodos de cobro con adaptador en `apps/api/src/providers`. Por país se activan en la base. */
export const PAYOUT_METHODS = ['paypal', 'binance'] as const;
export const payoutMethodSchema = z.enum(PAYOUT_METHODS);
export type PayoutMethod = z.infer<typeof payoutMethodSchema>;

// ── Trabajos ────────────────────────────────────────────────────────────────

/** Filtros de S2: «Recortar videos», «Editar videos», «Página de fans», «Salir en cámara». */
export const CAMPAIGN_CATEGORIES = ['clip', 'edit', 'fan_page', 'on_camera'] as const;
export const campaignCategorySchema = z.enum(CAMPAIGN_CATEGORIES);
export type CampaignCategory = z.infer<typeof campaignCategorySchema>;

export const PAY_MODELS = ['per_1k_views', 'per_video'] as const;
export const payModelSchema = z.enum(PAY_MODELS);
export type PayModel = z.infer<typeof payModelSchema>;

export const CAMPAIGN_VISIBILITIES = ['public', 'private'] as const;
export const campaignVisibilitySchema = z.enum(CAMPAIGN_VISIBILITIES);
export type CampaignVisibility = z.infer<typeof campaignVisibilitySchema>;

/** Reglas de S3: lo que sí (✓) y lo que no (✕). */
export const CAMPAIGN_RULE_KINDS = ['do', 'dont'] as const;
export const campaignRuleKindSchema = z.enum(CAMPAIGN_RULE_KINDS);
export type CampaignRuleKind = z.infer<typeof campaignRuleKindSchema>;

/** `explainer_video`: «Mira cómo se hace · 1 min» (S4). `material`: el stream, la canción… */
export const CAMPAIGN_ASSET_KINDS = ['explainer_video', 'material'] as const;
export const campaignAssetKindSchema = z.enum(CAMPAIGN_ASSET_KINDS);
export type CampaignAssetKind = z.infer<typeof campaignAssetKindSchema>;

export const CAMPAIGN_MEMBER_STATUSES = ['active', 'left', 'removed'] as const;
export const campaignMemberStatusSchema = z.enum(CAMPAIGN_MEMBER_STATUSES);
export type CampaignMemberStatus = z.infer<typeof campaignMemberStatusSchema>;

// ── Videos ──────────────────────────────────────────────────────────────────

/** Motivo de «No se aceptó» (S4·✕). `other` va con la nota del revisor. */
export const REJECTION_REASONS = [
  'copyright_music',
  'missing_hashtag',
  'not_vertical',
  'other',
] as const;
export const rejectionReasonSchema = z.enum(REJECTION_REASONS);
export type RejectionReason = z.infer<typeof rejectionReasonSchema>;

/** «Pide otra revisión» (S4·?): música libre, sí tiene el hashtag, sí es vertical, otra. */
export const APPEAL_REASONS = [
  'royalty_free_music',
  'has_hashtag',
  'is_vertical',
  'other',
] as const;
export const appealReasonSchema = z.enum(APPEAL_REASONS);
export type AppealReason = z.infer<typeof appealReasonSchema>;

export const APPEAL_STATUSES = ['pending', 'accepted', 'rejected'] as const;
export const appealStatusSchema = z.enum(APPEAL_STATUSES);
export type AppealStatus = z.infer<typeof appealStatusSchema>;

// ── Dinero (ledger de doble entrada, ver docs/modelo-datos.md) ──────────────

export const LEDGER_OWNER_TYPES = ['user', 'campaign', 'system'] as const;
export const ledgerOwnerTypeSchema = z.enum(LEDGER_OWNER_TYPES);
export type LedgerOwnerType = z.infer<typeof ledgerOwnerTypeSchema>;

/**
 * - `available` / `pending`: de cada persona («Tu dinero» / «en camino»).
 * - `campaign_budget`: presupuesto de cada trabajo.
 * - `payout_clearing`, `fees`, `external`: del sistema. `external` es la contrapartida del dinero
 *   que entra (marcas) y sale (retiros completados).
 */
export const LEDGER_ACCOUNT_KINDS = [
  'available',
  'pending',
  'campaign_budget',
  'payout_clearing',
  'fees',
  'external',
] as const;
export const ledgerAccountKindSchema = z.enum(LEDGER_ACCOUNT_KINDS);
export type LedgerAccountKind = z.infer<typeof ledgerAccountKindSchema>;

export const LEDGER_TRANSACTION_TYPES = [
  'campaign_funding',
  'earning_accrual',
  'earning_reversal',
  'earning_release',
  'payout',
  'payout_settlement',
  'payout_reversal',
  'fee',
  'adjustment',
] as const;
export const ledgerTransactionTypeSchema = z.enum(LEDGER_TRANSACTION_TYPES);
export type LedgerTransactionType = z.infer<typeof ledgerTransactionTypeSchema>;

// ── Comunicación ────────────────────────────────────────────────────────────

/**
 * De qué trata cada notificación. Las cuatro primeras son los interruptores de S6g;
 * `replies` (respuestas del equipo, del admin de un trabajo o de una marca a lo que pediste)
 * no tiene interruptor: siempre se avisa, porque la persona está esperando esa respuesta.
 */
export const NOTIFICATION_CATEGORIES = ['money', 'videos', 'new_jobs', 'news', 'replies'] as const;
export const notificationCategorySchema = z.enum(NOTIFICATION_CATEGORIES);
export type NotificationCategory = z.infer<typeof notificationCategorySchema>;

export const CONVERSATION_TYPES = ['campaign_admin', 'support'] as const;
export const conversationTypeSchema = z.enum(CONVERSATION_TYPES);
export type ConversationType = z.infer<typeof conversationTypeSchema>;

/** Temas de «Escríbenos» (S7a): Mi dinero, Mi video, Mi cuenta, Otra cosa. */
export const CONVERSATION_TOPICS = ['money', 'video', 'account', 'other'] as const;
export const conversationTopicSchema = z.enum(CONVERSATION_TOPICS);
export type ConversationTopic = z.infer<typeof conversationTopicSchema>;

export const CONVERSATION_STATUSES = ['open', 'closed'] as const;
export const conversationStatusSchema = z.enum(CONVERSATION_STATUSES);
export type ConversationStatus = z.infer<typeof conversationStatusSchema>;

// ── Vistas falsas (CLAUDE.md §10.1) ─────────────────────────────────────────

/** Qué se hace según el puntaje de riesgo. Los umbrales viven en la tabla `fraud_score_bands`. */
export const FRAUD_ACTIONS = ['pay', 'freeze', 'withhold_suspicious'] as const;
export const fraudActionSchema = z.enum(FRAUD_ACTIONS);
export type FraudAction = z.infer<typeof fraudActionSchema>;
