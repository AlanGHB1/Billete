import { z } from 'zod';
import {
  campaignCategorySchema,
  campaignRuleKindSchema,
  campaignVisibilitySchema,
  payModelSchema,
} from './enums';
import { idSchema } from './ids';
import { currencySchema } from './money';
import { paginatedSchema, paginationQuerySchema } from './pagination';
import { ACCESS_REQUEST_STATUSES, accessRequestStatusSchema } from './states';

/**
 * Trabajos (campañas) tal como los ve la persona: S0a «Solo mirar», S1 Inicio, S2 Trabajos,
 * S3 Detalle, S2b/S2c Pedir acceso y S3·lleno. La API responde con estas formas y la app las
 * reutiliza para tipar y validar. **Todo el dinero llega en centavos y calculado por la API.**
 */

// ── Valores ────────────────────────────────────────────────────────────────

/**
 * Estado del trabajo que ve la persona. Lo calcula la API con el estado guardado, los lugares y
 * las fechas (un trabajo sin lugares es `full` aunque el job horario no haya pasado todavía).
 */
export const JOB_STATUSES = ['active', 'full', 'ended'] as const;
export const jobStatusSchema = z.enum(JOB_STATUSES);
export type JobStatus = z.infer<typeof jobStatusSchema>;

/**
 * Acceso de la persona a un trabajo:
 * - `not_needed`: es público.
 * - `none`: es privado y no pidió acceso.
 * - `pending` / `approved` / `rejected`: estado de su pedido (o `approved` si entró con código).
 */
export const JOB_ACCESS_STATES = ['not_needed', 'none', ...ACCESS_REQUEST_STATUSES] as const;
export const jobAccessStateSchema = z.enum(JOB_ACCESS_STATES);
export type JobAccessState = z.infer<typeof jobAccessStateSchema>;

/** Vistas de la calculadora de S3 («Si tu video llega a… 1.000 · 10.000 · 50.000»). Del mapa. */
export const JOB_EARNING_EXAMPLE_VIEWS = [1000, 10_000, 50_000] as const;

/** Código de invitación: letras, números y guiones. La API lo pasa a mayúsculas. */
export const INVITE_CODE_PATTERN = /^[A-Z0-9-]{4,32}$/;

// ── Peticiones ─────────────────────────────────────────────────────────────

/** `GET /v1/campaigns?category=&cursor=&limit=` (S0a y S2, con los filtros de S2). */
export const jobListQuerySchema = paginationQuerySchema.extend({
  category: campaignCategorySchema.optional(),
});
export type JobListQuery = z.infer<typeof jobListQuerySchema>;

/**
 * `POST /v1/campaigns/:id/access-requests` (S2b). El código es opcional: con uno válido se entra
 * al momento; sin código, la marca decide. Se aceptan espacios y minúsculas al escribirlo.
 */
export const accessRequestCreateSchema = z.object({
  inviteCode: z
    .string()
    .transform((value) => value.replace(/\s+/g, '').toUpperCase())
    .pipe(z.string().regex(INVITE_CODE_PATTERN, { error: 'invite_code_format' }))
    .optional(),
});
export type AccessRequestCreate = z.input<typeof accessRequestCreateSchema>;

// ── Respuestas ─────────────────────────────────────────────────────────────

/** Fecha y hora en UTC, en ISO 8601 («2026-12-18T15:00:00.000Z»). */
const isoDateTimeSchema = z.iso.datetime();

/** Cuánto paga: «$2 por cada 1.000 vistas» o «$5 por cada video». */
export const jobPaySchema = z.object({
  model: payModelSchema,
  rateCents: z.int().positive(),
  currency: currencySchema,
});
export type JobPay = z.infer<typeof jobPaySchema>;

/** Lo de la persona con sesión. Sin sesión, `viewer` es `null`. */
export const jobViewerSchema = z.object({
  /** Ya tomó el trabajo («Quiero este trabajo»). */
  joined: z.boolean(),
  access: jobAccessStateSchema,
  /** Pidió «Avísame si se abren lugares» y todavía no le avisamos. */
  slotAlert: z.boolean(),
});
export type JobViewer = z.infer<typeof jobViewerSchema>;

/** Privada vista sin sesión (S0a): ni la marca ni cuánto paga. Solo sirve para pedir entrar. */
export const lockedJobSchema = z.object({
  locked: z.literal(true),
  id: idSchema,
  visibility: z.literal('private'),
});
export type LockedJob = z.infer<typeof lockedJobSchema>;

/** Tarjeta de S2 (y de S0a si es pública). */
export const jobSummarySchema = z.object({
  locked: z.literal(false),
  id: idSchema,
  title: z.string(),
  brandName: z.string(),
  category: campaignCategorySchema,
  imageUrl: z.string().nullable(),
  visibility: campaignVisibilitySchema,
  status: jobStatusSchema,
  pay: jobPaySchema,
  endsAt: isoDateTimeSchema,
  /** «Termina en 6 días»: días que faltan, redondeados hacia arriba (0 si ya terminó). */
  daysLeft: z.int().nonnegative(),
  /** «Quedan 40 lugares». */
  slotsLeft: z.int().nonnegative(),
  slotsTotal: z.int().positive(),
  viewer: jobViewerSchema.nullable(),
});
export type JobSummary = z.infer<typeof jobSummarySchema>;

export const jobListItemSchema = z.discriminatedUnion('locked', [
  jobSummarySchema,
  lockedJobSchema,
]);
export type JobListItem = z.infer<typeof jobListItemSchema>;

export const jobListResponseSchema = paginatedSchema(jobListItemSchema);
export type JobListResponse = z.infer<typeof jobListResponseSchema>;

/** «Si tu video llega a 10.000… ganas $20.00» (S3). Lo calcula la API (decisiones.md #11). */
export const jobEarningExampleSchema = z.object({
  views: z.int().positive(),
  earningsCents: z.int().nonnegative(),
});
export type JobEarningExample = z.infer<typeof jobEarningExampleSchema>;

/**
 * Lo que pide el trabajo (S2b «Lo que piden · ya lo cumples»). `met` es `null` sin sesión.
 * Por ahora solo sale de `campaigns.min_followers`: tener una red conectada y esos seguidores.
 */
export const jobRequirementSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('social_connected'), met: z.boolean().nullable() }),
  z.object({
    kind: z.literal('min_followers'),
    minFollowers: z.int().positive(),
    met: z.boolean().nullable(),
  }),
]);
export type JobRequirement = z.infer<typeof jobRequirementSchema>;

export const jobRuleSchema = z.object({
  id: idSchema,
  kind: campaignRuleKindSchema,
  text: z.string(),
});
export type JobRule = z.infer<typeof jobRuleSchema>;

/** Lo que solo se ve de un trabajo público, o de uno privado con acceso. */
export const jobContentSchema = z.object({
  description: z.string(),
  requiredHashtag: z.string(),
  requiredMention: z.string().nullable(),
  /** Días que se cuentan las vistas de cada video (diseño: 7). */
  viewWindowDays: z.int().positive(),
  rules: z.array(jobRuleSchema),
  /** «Haz el recorrido de este trabajo · 4 pasos». */
  stepsCount: z.int().nonnegative(),
});
export type JobContent = z.infer<typeof jobContentSchema>;

/**
 * Detalle (S3, S3·lleno y la cabecera de S2b). En una privada sin acceso, `content` es `null`:
 * se ve la tarjeta y lo que piden, pero no la descripción, el hashtag ni las reglas.
 */
export const jobDetailSchema = jobSummarySchema.extend({
  content: jobContentSchema.nullable(),
  earningExamples: z.array(jobEarningExampleSchema),
  requirements: z.array(jobRequirementSchema),
});
export type JobDetail = z.infer<typeof jobDetailSchema>;

export const jobDetailResponseSchema = z.discriminatedUnion('locked', [
  jobDetailSchema,
  lockedJobSchema,
]);
export type JobDetailResponse = z.infer<typeof jobDetailResponseSchema>;

/** `POST /v1/campaigns/:id/join` («Quiero este trabajo»). */
export const jobJoinResponseSchema = z.object({
  campaignId: idSchema,
  joinedAt: isoDateTimeSchema,
});
export type JobJoinResponse = z.infer<typeof jobJoinResponseSchema>;

/** `POST /v1/campaigns/:id/access-requests`: `approved` con código válido; si no, `pending`. */
export const accessRequestResponseSchema = z.object({
  campaignId: idSchema,
  status: accessRequestStatusSchema,
  viaInviteCode: z.boolean(),
  requestedAt: isoDateTimeSchema,
  decidedAt: isoDateTimeSchema.nullable(),
});
export type AccessRequestResponse = z.infer<typeof accessRequestResponseSchema>;

/** `PUT` / `DELETE /v1/campaigns/:id/slot-alert` («Avísame si se abren lugares»). */
export const slotAlertResponseSchema = z.object({
  campaignId: idSchema,
  slotAlert: z.boolean(),
});
export type SlotAlertResponse = z.infer<typeof slotAlertResponseSchema>;

/** «Tus trabajos» de S1: «Streamer de Warzone · 3 videos · ganaste $18.60». */
export const myJobSchema = z.object({
  id: idSchema,
  title: z.string(),
  brandName: z.string(),
  category: campaignCategorySchema,
  imageUrl: z.string().nullable(),
  status: jobStatusSchema,
  endsAt: isoDateTimeSchema,
  joinedAt: isoDateTimeSchema,
  videos: z.object({
    /** Todos los que envió, en cualquier estado. */
    total: z.int().nonnegative(),
    /** Los aceptados: contando vistas, por pagar o pagados («3 videos»). */
    accepted: z.int().nonnegative(),
  }),
  /** Lo que ya pasó a su dinero disponible por este trabajo («ganaste $18.60»). */
  earnedCents: z.int(),
  /** Lo que sigue en camino por este trabajo. */
  pendingCents: z.int(),
  currency: currencySchema,
});
export type MyJob = z.infer<typeof myJobSchema>;

export const myJobListResponseSchema = paginatedSchema(myJobSchema);
export type MyJobListResponse = z.infer<typeof myJobListResponseSchema>;

/**
 * «Tu siguiente paso» de S1. `choose` = «Elige tu primer trabajo»; `publish` = «Sube tu video ·
 * Ya estás en «…»». `collect` (Cobra) llega con el saldo, en la fase 6.
 */
export const nextStepResponseSchema = z.discriminatedUnion('step', [
  z.object({ step: z.literal('choose') }),
  z.object({
    step: z.literal('publish'),
    job: z.object({
      id: idSchema,
      title: z.string(),
      category: campaignCategorySchema,
      imageUrl: z.string().nullable(),
    }),
  }),
]);
export type NextStepResponse = z.infer<typeof nextStepResponseSchema>;

/** Un paso de «Cómo hacer tu video» (S4): «1 · Elige una jugada · Mira el stream y…». */
export const jobStepSchema = z.object({
  id: idSchema,
  title: z.string(),
  body: z.string(),
});
export type JobStep = z.infer<typeof jobStepSchema>;

/**
 * `GET /v1/me/campaigns/:id`: «Mi trabajo» (S4 y S4·fin). Solo si la persona tomó el trabajo.
 * «Tus videos» va aparte, paginado: `GET /v1/me/submissions?campaignId=`.
 */
export const myWorkSchema = z.object({
  job: z.object({
    id: idSchema,
    title: z.string(),
    brandName: z.string(),
    category: campaignCategorySchema,
    imageUrl: z.string().nullable(),
    status: jobStatusSchema,
    endsAt: isoDateTimeSchema,
    pay: jobPaySchema,
    requiredHashtag: z.string(),
    requiredMention: z.string().nullable(),
    viewWindowDays: z.int().positive(),
  }),
  joinedAt: isoDateTimeSchema,
  /** «Ganaste en este trabajo $18.60 · con 3 videos». */
  earnings: z.object({
    /** Lo que ya pasó a «Tu dinero» por los videos de este trabajo. */
    earnedCents: z.int(),
    /** Lo que sigue «en camino». */
    pendingCents: z.int(),
    /** Videos aceptados: contando vistas, por pagar o pagados. */
    acceptedVideos: z.int().nonnegative(),
    totalVideos: z.int().nonnegative(),
    currency: currencySchema,
  }),
  /** «Subir mi video». `false` si el trabajo terminó (S4·fin «Ya no se pueden subir videos»). */
  canSubmit: z.boolean(),
  /** S4·fin: «Tu video sigue contando vistas hasta el 19 de octubre». `null` si no cuenta ninguno. */
  countingUntil: isoDateTimeSchema.nullable(),
  /** Tiene alguna red conectada. Si no, «Subir mi video» abre antes S4b «Conecta tus redes». */
  socialConnected: z.boolean(),
  /** Las reglas: el checklist de S4a sale de aquí (todas, en este orden). */
  rules: z.array(jobRuleSchema),
  /** «Cómo hacer tu video»: los pasos, en orden. */
  steps: z.array(jobStepSchema),
  /** «Mira cómo se hace · 1 min» (S4f). `null` si el trabajo no tiene video explicativo. */
  explainerVideo: z
    .object({
      title: z.string(),
      url: z.string(),
      durationSeconds: z.int().nonnegative().nullable(),
    })
    .nullable(),
  /** «¿Dudas? Escríbele al admin · Carlos lleva esta campaña» (S4g). `null` si no hay admin. */
  admin: z.object({ name: z.string() }).nullable(),
});
export type MyWork = z.infer<typeof myWorkSchema>;
