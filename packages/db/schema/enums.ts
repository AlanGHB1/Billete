import {
  ACCESS_REQUEST_STATUSES,
  APPEAL_REASONS,
  APPEAL_STATUSES,
  CAMPAIGN_ASSET_KINDS,
  CAMPAIGN_CATEGORIES,
  CAMPAIGN_MEMBER_STATUSES,
  CAMPAIGN_RULE_KINDS,
  CAMPAIGN_STATUSES,
  CAMPAIGN_VISIBILITIES,
  CONVERSATION_STATUSES,
  CONVERSATION_TOPICS,
  CONVERSATION_TYPES,
  CURRENCIES,
  DEVICE_PLATFORMS,
  FONT_SCALE_PREFS,
  FRAUD_ACTIONS,
  LEDGER_ACCOUNT_KINDS,
  LEDGER_OWNER_TYPES,
  LEDGER_TRANSACTION_TYPES,
  NOTIFICATION_CATEGORIES,
  OTP_CHANNELS,
  PAY_MODELS,
  PAYOUT_METHODS,
  PAYOUT_STATUSES,
  REJECTION_REASONS,
  SOCIAL_ACCOUNT_STATUSES,
  SOCIAL_PLATFORMS,
  STAFF_ROLES,
  SUBMISSION_STATUSES,
  THEME_PREFS,
  USER_STATUSES,
} from '@billete/shared';
import { pgEnum } from 'drizzle-orm/pg-core';

/** Enums de Postgres. Los valores salen de `@billete/shared` (fuente única). */

export const currencyEnum = pgEnum('currency', CURRENCIES);

export const userStatusEnum = pgEnum('user_status', USER_STATUSES);
export const fontScalePrefEnum = pgEnum('font_scale_pref', FONT_SCALE_PREFS);
export const themePrefEnum = pgEnum('theme_pref', THEME_PREFS);
export const staffRoleEnum = pgEnum('staff_role', STAFF_ROLES);
export const socialPlatformEnum = pgEnum('social_platform', SOCIAL_PLATFORMS);
export const socialAccountStatusEnum = pgEnum('social_account_status', SOCIAL_ACCOUNT_STATUSES);
export const otpChannelEnum = pgEnum('otp_channel', OTP_CHANNELS);
export const devicePlatformEnum = pgEnum('device_platform', DEVICE_PLATFORMS);
export const payoutMethodEnum = pgEnum('payout_method', PAYOUT_METHODS);

export const campaignCategoryEnum = pgEnum('campaign_category', CAMPAIGN_CATEGORIES);
export const payModelEnum = pgEnum('pay_model', PAY_MODELS);
export const campaignVisibilityEnum = pgEnum('campaign_visibility', CAMPAIGN_VISIBILITIES);
export const campaignStatusEnum = pgEnum('campaign_status', CAMPAIGN_STATUSES);
export const campaignRuleKindEnum = pgEnum('campaign_rule_kind', CAMPAIGN_RULE_KINDS);
export const campaignAssetKindEnum = pgEnum('campaign_asset_kind', CAMPAIGN_ASSET_KINDS);
export const campaignMemberStatusEnum = pgEnum('campaign_member_status', CAMPAIGN_MEMBER_STATUSES);
export const accessRequestStatusEnum = pgEnum('access_request_status', ACCESS_REQUEST_STATUSES);

export const submissionStatusEnum = pgEnum('submission_status', SUBMISSION_STATUSES);
export const rejectionReasonEnum = pgEnum('rejection_reason', REJECTION_REASONS);
export const appealReasonEnum = pgEnum('appeal_reason', APPEAL_REASONS);
export const appealStatusEnum = pgEnum('appeal_status', APPEAL_STATUSES);

export const ledgerOwnerTypeEnum = pgEnum('ledger_owner_type', LEDGER_OWNER_TYPES);
export const ledgerAccountKindEnum = pgEnum('ledger_account_kind', LEDGER_ACCOUNT_KINDS);
export const ledgerTransactionTypeEnum = pgEnum(
  'ledger_transaction_type',
  LEDGER_TRANSACTION_TYPES,
);
export const payoutStatusEnum = pgEnum('payout_status', PAYOUT_STATUSES);

export const notificationCategoryEnum = pgEnum('notification_category', NOTIFICATION_CATEGORIES);
export const conversationTypeEnum = pgEnum('conversation_type', CONVERSATION_TYPES);
export const conversationTopicEnum = pgEnum('conversation_topic', CONVERSATION_TOPICS);
export const conversationStatusEnum = pgEnum('conversation_status', CONVERSATION_STATUSES);

export const fraudActionEnum = pgEnum('fraud_action', FRAUD_ACTIONS);
