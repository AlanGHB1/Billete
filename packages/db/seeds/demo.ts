import { deepLinks, notificationTitleKey, type LedgerTransactionType } from '@billete/shared';
import { and, eq, isNull } from 'drizzle-orm';
import type { Database, Transaction } from '../src/client';
import {
  campaignInviteCodes,
  campaignMembers,
  campaignRules,
  campaigns,
  campaignSteps,
  conversations,
  ledgerAccounts,
  ledgerEntries,
  ledgerTransactions,
  messages,
  notificationPrefs,
  notifications,
  socialAccounts,
  staffRoles,
  submissions,
  termsVersions,
  users,
  viewSnapshots,
} from '../schema';

/**
 * Datos de ejemplo para desarrollo, armados con lo que muestra el mapa «Billete Simple»:
 * los 5 trabajos de S2, María con $22.50 disponibles y $10.20 en camino (S5), y sus videos de
 * Warzone tal como se ven en S4 ($18.60 ganados, uno en revisión, uno contando vistas, uno no
 * aceptado). **Nunca se cargan en producción.** Las marcas entre corchetes son de relleno.
 *
 * No incluye retiros ni datos para cobrar: necesitan cifrado, que llega en la Fase 7.
 */

export const DEMO_PHONE = '+584125550134';
/** Código de invitación de ejemplo para entrar a «[Marca de moda]» (privada). Solo demo. */
export const DEMO_INVITE_CODE = 'MODA-DEMO';
export const DEMO_TERMS_VERSION = '2026-12-demo';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

type RuleSeed = readonly ['do' | 'dont', string];
type StepSeed = readonly [title: string, body: string];

const VERTICAL_RULE: RuleSeed = ['do', 'Video vertical, de 15 a 45 segundos.'];
const NO_COPYRIGHT_RULE: RuleSeed = ['dont', 'No uses música con derechos de autor.'];

const DEMO_CAMPAIGNS = {
  warzone: {
    title: 'Streamer de Warzone',
    brandName: '[Streamer]',
    category: 'clip',
    description: 'Recorta las mejores jugadas del stream y súbelas a TikTok o Instagram.',
    payModel: 'per_1k_views',
    rateCents: 200,
    budgetCents: 50_000,
    slotsTotal: 100,
    slotsTaken: 37,
    startsInDays: -10,
    endsInDays: 6,
    visibility: 'public',
    requiredHashtag: '#WarzoneClips',
    requiredMention: '@streamer',
    status: 'active',
    rules: [
      VERTICAL_RULE,
      ['do', 'Escribe #WarzoneClips y menciona al streamer.'],
      NO_COPYRIGHT_RULE,
    ],
    steps: [
      [
        'Elige una jugada',
        'Mira el stream y busca un momento bueno: una jugada, una reacción o algo gracioso.',
      ],
      ['Recórtala', 'Haz un video vertical de 15 a 45 segundos. Sin música con derechos de autor.'],
      ['Publícala en TikTok', 'Escribe #WarzoneClips en la descripción y menciona al streamer.'],
      ['Pega el link aquí', 'Copia el link de tu video y pégalo en «Subir mi video».'],
    ],
  },
  noches: {
    title: 'Noches de Caracas',
    brandName: '[Artista]',
    category: 'edit',
    description: 'Edita un video con la canción nueva y súbelo a TikTok o Instagram.',
    payModel: 'per_1k_views',
    rateCents: 150,
    budgetCents: 30_000,
    slotsTotal: 50,
    slotsTaken: 50,
    startsInDays: -20,
    endsInDays: 10,
    visibility: 'public',
    requiredHashtag: '#NochesDeCaracas',
    requiredMention: '@artista',
    status: 'full',
    rules: [
      VERTICAL_RULE,
      ['do', 'Escribe #NochesDeCaracas y menciona al artista.'],
      ['dont', 'No le pongas otra música encima a la canción.'],
    ],
    steps: [],
  },
  moda: {
    title: '[Marca de moda]',
    brandName: '[Marca de moda]',
    category: 'on_camera',
    description: 'Sal en cámara mostrando tu prenda favorita de la marca.',
    payModel: 'per_video',
    rateCents: 500,
    budgetCents: 50_000,
    slotsTotal: 100,
    slotsTaken: 60,
    startsInDays: -5,
    endsInDays: 20,
    visibility: 'private',
    requiredHashtag: '#MarcaDeModa',
    requiredMention: '@marcademoda',
    // S2b: «Tener 1.000 seguidores o más».
    minFollowers: 1000,
    status: 'active',
    rules: [
      VERTICAL_RULE,
      ['do', 'Escribe #MarcaDeModa y menciona a la marca.'],
      NO_COPYRIGHT_RULE,
    ],
    steps: [],
  },
  podcast: {
    title: 'Podcast Negocios Locales',
    brandName: '[Podcast]',
    category: 'clip',
    description: 'Recorta las mejores ideas del episodio y súbelas a TikTok o Instagram.',
    payModel: 'per_1k_views',
    rateCents: 150,
    budgetCents: 20_000,
    slotsTotal: 100,
    slotsTaken: 12,
    startsInDays: -25,
    endsInDays: 9,
    visibility: 'public',
    requiredHashtag: '#NegociosLocales',
    requiredMention: '@podcast',
    status: 'active',
    rules: [
      VERTICAL_RULE,
      ['do', 'Escribe #NegociosLocales y menciona al podcast.'],
      NO_COPYRIGHT_RULE,
    ],
    steps: [
      ['Elige un momento', 'Escucha el episodio y busca una idea útil o una frase que enganche.'],
      ['Recórtalo', 'Haz un video vertical de 15 a 45 segundos. Sin música con derechos de autor.'],
      ['Publícalo en TikTok', 'Escribe #NegociosLocales en la descripción y menciona al podcast.'],
      ['Pega el link aquí', 'Copia el link de tu video y pégalo en «Subir mi video».'],
    ],
  },
  artista: {
    title: '[Artista urbano]',
    brandName: '[Artista urbano]',
    category: 'fan_page',
    description: 'Arma videos para la página de fans del artista y súbelos a TikTok o Instagram.',
    payModel: 'per_1k_views',
    rateCents: 180,
    budgetCents: 40_000,
    slotsTotal: 50,
    slotsTaken: 20,
    startsInDays: -15,
    endsInDays: 5,
    visibility: 'private',
    requiredHashtag: '#ArtistaUrbanoFans',
    requiredMention: '@artistaurbano',
    status: 'active',
    rules: [
      VERTICAL_RULE,
      ['do', 'Escribe #ArtistaUrbanoFans y menciona al artista.'],
      NO_COPYRIGHT_RULE,
    ],
    steps: [],
  },
} as const satisfies Record<
  string,
  {
    rules: readonly RuleSeed[];
    steps: readonly StepSeed[];
    [key: string]: unknown;
  }
>;

type DemoCampaignKey = keyof typeof DEMO_CAMPAIGNS;

/**
 * Videos de María. `earningsCents` sale de vistas × tarifa (los mismos montos del mapa):
 * Warzone a $2 / 1.000 → 6.200 vistas = $12.40; 3.100 = $6.20; 3.400 = $6.80.
 * Podcast a $1.50 / 1.000 → 2.600 = $3.90; 2.267 = $3.40.
 * Disponible: 12.40 + 6.20 + 3.90 = $22.50. En camino: 6.80 + 3.40 = $10.20.
 */
const DEMO_SUBMISSIONS = [
  {
    key: 'v1',
    campaign: 'warzone',
    title: 'Clip de hace 20 min',
    status: 'in_review',
    createdAgo: 20 * MINUTE,
  },
  {
    key: 'v2',
    campaign: 'warzone',
    title: 'Jugada del minuto 42',
    status: 'paid',
    createdAgo: 7 * DAY + 2 * HOUR,
    views: 6200,
    earningsCents: 1240,
    releasedAgo: 30 * MINUTE,
  },
  {
    key: 'v3',
    campaign: 'warzone',
    title: 'Reacción al final',
    status: 'paid',
    createdAgo: 8 * DAY + 2 * HOUR,
    views: 3100,
    earningsCents: 620,
    releasedAgo: 1 * DAY - HOUR,
  },
  {
    key: 'v4',
    campaign: 'warzone',
    title: 'Clip de hoy',
    status: 'counting',
    createdAgo: 4 * HOUR,
    views: 3400,
    earningsCents: 680,
  },
  {
    key: 'v5',
    campaign: 'warzone',
    title: 'Clip con música',
    status: 'rejected',
    createdAgo: 6 * DAY,
    rejectionReason: 'copyright_music',
    // Texto de S4·✕ en el mapa.
    rejectionNote:
      'La canción que suena desde el segundo 0:12 tiene dueño. TikTok puede silenciar el video y la marca no puede pagarlo.',
  },
  {
    key: 'v6',
    campaign: 'podcast',
    title: 'La idea del minuto 8',
    status: 'paid',
    createdAgo: 18 * DAY,
    views: 2600,
    earningsCents: 390,
    releasedAgo: 10 * DAY,
  },
  {
    key: 'v7',
    campaign: 'podcast',
    title: 'Consejo para vender más',
    status: 'counting',
    createdAgo: 2 * DAY,
    views: 2267,
    earningsCents: 340,
  },
] as const satisfies readonly {
  key: string;
  campaign: DemoCampaignKey;
  title: string;
  status: 'in_review' | 'counting' | 'paid' | 'rejected';
  createdAgo: number;
  views?: number;
  earningsCents?: number;
  releasedAgo?: number;
  rejectionReason?: 'copyright_music';
  rejectionNote?: string;
}[];

function first<T>(rows: T[], what: string): T {
  const row = rows[0];
  if (!row) throw new Error(`seedDemo: no se pudo crear ${what}`);
  return row;
}

async function createAccount(
  tx: Transaction,
  owner: { type: 'user' | 'campaign'; id: string },
  kind: 'available' | 'pending' | 'campaign_budget',
  at: Date,
): Promise<string> {
  const rows = await tx
    .insert(ledgerAccounts)
    .values({ ownerType: owner.type, ownerId: owner.id, kind, createdAt: at, updatedAt: at })
    .returning({ id: ledgerAccounts.id });
  return first(rows, `la cuenta ${kind}`).id;
}

async function post(
  tx: Transaction,
  input: {
    type: LedgerTransactionType;
    key: string;
    at: Date;
    reference: { type: string; id: string };
    entries: readonly (readonly [accountId: string, amountCents: number])[];
  },
): Promise<void> {
  const rows = await tx
    .insert(ledgerTransactions)
    .values({
      type: input.type,
      idempotencyKey: input.key,
      referenceType: input.reference.type,
      referenceId: input.reference.id,
      createdAt: input.at,
      updatedAt: input.at,
    })
    .returning({ id: ledgerTransactions.id });
  const transactionId = first(rows, `la transacción ${input.key}`).id;
  await tx.insert(ledgerEntries).values(
    input.entries.map(([accountId, amountCents]) => ({
      transactionId,
      accountId,
      amountCents,
      createdAt: input.at,
      updatedAt: input.at,
    })),
  );
}

export async function seedDemo(db: Database, now = new Date()): Promise<{ skipped: boolean }> {
  const ago = (ms: number) => new Date(now.getTime() - ms);
  const inDays = (days: number) => new Date(now.getTime() + days * DAY);

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.phoneE164, DEMO_PHONE))
    .limit(1);
  if (existing.length > 0) return { skipped: true };

  await db.transaction(async (tx) => {
    const externalRows = await tx
      .select({ id: ledgerAccounts.id })
      .from(ledgerAccounts)
      .where(
        and(
          eq(ledgerAccounts.ownerType, 'system'),
          eq(ledgerAccounts.kind, 'external'),
          isNull(ledgerAccounts.ownerId),
        ),
      );
    const externalAccountId = first(externalRows, 'la cuenta external (corre seedBase primero)').id;

    // ── Personas ──
    await tx
      .insert(termsVersions)
      .values({
        version: DEMO_TERMS_VERSION,
        url: 'https://billete.app/terminos',
        publishedAt: ago(60 * DAY),
      })
      .onConflictDoNothing();

    const maria = first(
      await tx
        .insert(users)
        .values({
          name: 'María González',
          phoneE164: DEMO_PHONE,
          phoneVerified: true,
          countryCode: 'VE',
          termsVersionAccepted: DEMO_TERMS_VERSION,
          termsAcceptedAt: ago(30 * DAY),
          isAdultConfirmed: true,
          createdAt: ago(30 * DAY),
        })
        .returning({ id: users.id }),
      'a María',
    );
    const carlos = first(
      await tx
        .insert(users)
        .values({
          name: 'Carlos',
          email: 'carlos.demo@billete.app',
          emailVerified: true,
          countryCode: 'VE',
        })
        .returning({ id: users.id }),
      'a Carlos',
    );
    const reviewer = first(
      await tx
        .insert(users)
        .values({
          name: 'Equipo de revisión',
          email: 'revision.demo@billete.app',
          emailVerified: true,
        })
        .returning({ id: users.id }),
      'al equipo de revisión',
    );

    await tx.insert(notificationPrefs).values({ userId: maria.id });
    const tiktok = first(
      await tx
        .insert(socialAccounts)
        .values({
          userId: maria.id,
          platform: 'tiktok',
          handle: '@maria.clips',
          externalId: 'demo-tiktok-maria',
          followerCount: 1200,
          statsUpdatedAt: ago(1 * HOUR),
          connectedAt: ago(25 * DAY),
        })
        .returning({ id: socialAccounts.id }),
      'la cuenta de TikTok',
    );

    const mariaAvailable = await createAccount(
      tx,
      { type: 'user', id: maria.id },
      'available',
      ago(30 * DAY),
    );
    const mariaPending = await createAccount(
      tx,
      { type: 'user', id: maria.id },
      'pending',
      ago(30 * DAY),
    );

    // ── Trabajos ──
    const campaignIds = {} as Record<DemoCampaignKey, string>;
    const budgetAccounts = {} as Record<DemoCampaignKey, string>;
    const checklists = {} as Record<DemoCampaignKey, { rule_id: string; text: string }[]>;

    // Se crean al revés: la lista de trabajos muestra primero el más nuevo, y así sale en el
    // mismo orden que S2 (Warzone arriba, [Artista urbano] abajo).
    for (const [key, seed] of (
      Object.entries(DEMO_CAMPAIGNS) as [
        DemoCampaignKey,
        (typeof DEMO_CAMPAIGNS)[DemoCampaignKey],
      ][]
    ).reverse()) {
      const { rules, steps, startsInDays, endsInDays, ...fields } = seed;
      const startsAt = inDays(startsInDays);
      const campaign = first(
        await tx
          .insert(campaigns)
          .values({
            ...fields,
            startsAt,
            endsAt: inDays(endsInDays),
            viewWindowDays: 7,
            createdBy: carlos.id,
          })
          .returning({ id: campaigns.id }),
        `el trabajo ${key}`,
      );
      campaignIds[key] = campaign.id;

      const ruleRows = await tx
        .insert(campaignRules)
        .values(
          rules.map(([kind, text], i) => ({
            campaignId: campaign.id,
            kind,
            text,
            sortOrder: i + 1,
          })),
        )
        .returning({ id: campaignRules.id, text: campaignRules.text });
      checklists[key] = ruleRows.map((rule) => ({ rule_id: rule.id, text: rule.text }));

      if (steps.length > 0) {
        await tx.insert(campaignSteps).values(
          steps.map(([title, body], i) => ({
            campaignId: campaign.id,
            title,
            body,
            sortOrder: i + 1,
          })),
        );
      }

      budgetAccounts[key] = await createAccount(
        tx,
        { type: 'campaign', id: campaign.id },
        'campaign_budget',
        startsAt,
      );
      await post(tx, {
        type: 'campaign_funding',
        key: `demo:campaign_funding:${campaign.id}`,
        at: startsAt,
        reference: { type: 'campaign', id: campaign.id },
        entries: [
          [externalAccountId, -seed.budgetCents],
          [budgetAccounts[key], seed.budgetCents],
        ],
      });
    }

    await tx.insert(campaignInviteCodes).values({
      campaignId: campaignIds.moda,
      code: DEMO_INVITE_CODE,
      maxUses: 50,
      createdBy: carlos.id,
    });

    await tx.insert(staffRoles).values([
      { userId: carlos.id, role: 'campaign_admin', campaignId: campaignIds.warzone },
      { userId: reviewer.id, role: 'reviewer' },
    ]);
    await tx.insert(campaignMembers).values([
      { campaignId: campaignIds.warzone, userId: maria.id, joinedAt: ago(9 * DAY) },
      { campaignId: campaignIds.podcast, userId: maria.id, joinedAt: ago(20 * DAY) },
    ]);

    // ── Videos y dinero ──
    for (const seed of DEMO_SUBMISSIONS) {
      const createdAt = ago(seed.createdAgo);
      const videoId = `demo-${seed.key}`;
      const counts = 'views' in seed;
      const countingStartedAt = counts ? new Date(createdAt.getTime() + HOUR) : null;
      const submission = first(
        await tx
          .insert(submissions)
          .values({
            campaignId: campaignIds[seed.campaign],
            userId: maria.id,
            socialAccountId: tiktok.id,
            url: `https://www.tiktok.com/@maria.clips/video/${videoId}`,
            platform: 'tiktok',
            externalVideoId: videoId,
            videoTitle: seed.title,
            durationSeconds: 30,
            videoPublishedAt: new Date(createdAt.getTime() - 10 * MINUTE),
            checklistConfirmed: checklists[seed.campaign],
            status: seed.status,
            rejectionReasonCode: 'rejectionReason' in seed ? seed.rejectionReason : null,
            rejectionNote: 'rejectionNote' in seed ? seed.rejectionNote : null,
            reviewedBy: seed.status === 'in_review' ? null : reviewer.id,
            reviewedAt: seed.status === 'in_review' ? null : new Date(createdAt.getTime() + HOUR),
            countingStartedAt,
            countingEndsAt: countingStartedAt
              ? new Date(countingStartedAt.getTime() + 7 * DAY)
              : null,
            createdAt,
          })
          .returning({ id: submissions.id }),
        `el video ${seed.key}`,
      );

      if (!counts || !countingStartedAt) continue;

      // Dos capturas: a la mitad y la última. Interacción normal (8 % likes, 1 % comentarios…).
      const lastCapture =
        'releasedAgo' in seed
          ? new Date(countingStartedAt.getTime() + 7 * DAY - MINUTE)
          : ago(10 * MINUTE);
      const midCapture = new Date((countingStartedAt.getTime() + lastCapture.getTime()) / 2);
      await tx.insert(viewSnapshots).values(
        [
          [Math.round(seed.views / 2), midCapture],
          [seed.views, lastCapture],
        ].map(([views, capturedAt]) => ({
          submissionId: submission.id,
          views: views as number,
          likes: Math.round((views as number) * 0.08),
          comments: Math.round((views as number) * 0.01),
          shares: Math.round((views as number) * 0.005),
          capturedAt: capturedAt as Date,
        })),
      );

      const reference = { type: 'submission', id: submission.id };
      await post(tx, {
        type: 'earning_accrual',
        key: `demo:earning_accrual:${submission.id}`,
        at: lastCapture,
        reference,
        entries: [
          [budgetAccounts[seed.campaign], -seed.earningsCents],
          [mariaPending, seed.earningsCents],
        ],
      });

      if ('releasedAgo' in seed) {
        await post(tx, {
          type: 'earning_release',
          key: `demo:earning_release:${submission.id}`,
          at: ago(seed.releasedAgo),
          reference,
          entries: [
            [mariaPending, -seed.earningsCents],
            [mariaAvailable, seed.earningsCents],
          ],
        });
      }
    }
  });

  // Notificaciones, «Escríbenos» y el chat con el admin (S8, S7a, S4g).
  await seedDemoCommunication(db, now);

  return { skipped: false };
}

/**
 * Comunicación de María, como en las capturas pero con los datos de este seed (no inventa
 * retiros ni accesos que no existen):
 * - S8: «Nuevos» con el pago de $12.40 y el video aceptado; «Antes» con los otros pagos, el chat,
 *   el video no aceptado y la respuesta de «Escríbenos».
 * - S4g: el chat con Carlos, el admin de Warzone.
 * - S7a: una conversación de «Escríbenos» sobre el video no aceptado, ya respondida.
 *
 * Va aparte y al final de `seedDemo` para no mezclarse con los trabajos y los videos.
 */
async function seedDemoCommunication(db: Database, now: Date): Promise<void> {
  const ago = (ms: number) => new Date(now.getTime() - ms);

  await db.transaction(async (tx) => {
    const maria = first(
      await tx.select({ id: users.id }).from(users).where(eq(users.phoneE164, DEMO_PHONE)),
      'a María',
    );
    const carlos = first(
      await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, 'carlos.demo@billete.app')),
      'a Carlos',
    );
    const campaignId = async (title: string) =>
      first(
        await tx.select({ id: campaigns.id }).from(campaigns).where(eq(campaigns.title, title)),
        `el trabajo ${title}`,
      ).id;
    const videoId = async (title: string) =>
      first(
        await tx
          .select({ id: submissions.id })
          .from(submissions)
          .where(and(eq(submissions.userId, maria.id), eq(submissions.videoTitle, title))),
        `el video ${title}`,
      ).id;
    const warzone = {
      id: await campaignId(DEMO_CAMPAIGNS.warzone.title),
      title: DEMO_CAMPAIGNS.warzone.title,
    };
    const podcast = {
      id: await campaignId(DEMO_CAMPAIGNS.podcast.title),
      title: DEMO_CAMPAIGNS.podcast.title,
    };
    const rejectedVideo = await videoId('Clip con música');

    // Nombre y apellido por separado, como las cuentas nuevas (Alan, fase 2).
    await tx
      .update(users)
      .set({ firstName: 'María', lastName: 'González' })
      .where(eq(users.id, maria.id));

    // ── Equipo de soporte («Escríbenos») ──
    const support = first(
      await tx
        .insert(users)
        .values({
          name: 'Equipo de Billete',
          email: 'soporte.demo@billete.app',
          emailVerified: true,
        })
        .returning({ id: users.id }),
      'al equipo de soporte',
    );
    await tx.insert(staffRoles).values({ userId: support.id, role: 'support' });

    // ── S4g: chat con Carlos ──
    const chat = first(
      await tx
        .insert(conversations)
        .values({
          type: 'campaign_admin',
          campaignId: warzone.id,
          userId: maria.id,
          createdAt: ago(DAY + 3 * HOUR),
          updatedAt: ago(5 * HOUR),
        })
        .returning({ id: conversations.id }),
      'el chat con el admin',
    );
    await tx.insert(messages).values([
      {
        conversationId: chat.id,
        senderId: carlos.id,
        body: '¡Hola María! Soy Carlos y llevo esta campaña. Si tienes dudas sobre qué subir, escríbeme aquí.',
        createdAt: ago(DAY + 3 * HOUR),
      },
      {
        conversationId: chat.id,
        senderId: maria.id,
        body: '¿Puedo usar clips de un stream de la semana pasada?',
        createdAt: ago(DAY + 2 * HOUR + 30 * MINUTE),
      },
      {
        conversationId: chat.id,
        senderId: carlos.id,
        body: 'Sí, mientras sean de este mes. Recuerda poner #WarzoneClips y mencionar al streamer.',
        createdAt: ago(5 * HOUR),
      },
    ]);

    // ── S7a: «Escríbenos» sobre el video no aceptado, ya respondida ──
    const ticket = first(
      await tx
        .insert(conversations)
        .values({
          type: 'support',
          topic: 'video',
          userId: maria.id,
          createdAt: ago(5 * DAY + 3 * HOUR),
          updatedAt: ago(5 * DAY),
        })
        .returning({ id: conversations.id }),
      'la conversación de soporte',
    );
    await tx.insert(messages).values([
      {
        conversationId: ticket.id,
        senderId: maria.id,
        body: 'Mi video «Clip con música» no se aceptó. ¿Qué música puedo usar?',
        createdAt: ago(5 * DAY + 3 * HOUR),
      },
      {
        conversationId: ticket.id,
        senderId: support.id,
        body: 'Hola, María. Usa el audio original del stream o música sin derechos de autor. Puedes subir otro video cuando quieras.',
        createdAt: ago(5 * DAY),
      },
    ]);

    // ── S8: notificaciones (las de «Nuevos» sin leer) ──
    const myJob = deepLinks.myJob(warzone.id);
    await tx.insert(notifications).values([
      {
        userId: maria.id,
        category: 'money',
        type: 'submission_paid',
        titleKey: notificationTitleKey('submission_paid'),
        bodyParams: { amountCents: 1240, campaignTitle: warzone.title },
        deepLink: deepLinks.wallet(),
        createdAt: ago(30 * MINUTE),
      },
      {
        userId: maria.id,
        category: 'videos',
        type: 'submission_accepted',
        titleKey: notificationTitleKey('submission_accepted'),
        bodyParams: { campaignTitle: warzone.title, videoTitle: 'Clip de hoy' },
        deepLink: myJob,
        createdAt: ago(3 * HOUR),
      },
      {
        userId: maria.id,
        category: 'replies',
        type: 'chat_reply',
        titleKey: notificationTitleKey('chat_reply'),
        bodyParams: { campaignTitle: warzone.title, senderName: 'Carlos' },
        deepLink: deepLinks.campaignChat(warzone.id),
        readAt: ago(4 * HOUR),
        createdAt: ago(5 * HOUR),
      },
      {
        userId: maria.id,
        category: 'money',
        type: 'submission_paid',
        titleKey: notificationTitleKey('submission_paid'),
        bodyParams: { amountCents: 620, campaignTitle: warzone.title },
        deepLink: deepLinks.wallet(),
        readAt: ago(20 * HOUR),
        createdAt: ago(DAY - HOUR),
      },
      {
        userId: maria.id,
        category: 'replies',
        type: 'support_reply',
        titleKey: notificationTitleKey('support_reply'),
        bodyParams: { topic: 'video' },
        deepLink: deepLinks.supportConversation(ticket.id),
        readAt: ago(4 * DAY),
        createdAt: ago(5 * DAY),
      },
      {
        userId: maria.id,
        category: 'videos',
        type: 'submission_rejected',
        titleKey: notificationTitleKey('submission_rejected'),
        bodyParams: { campaignTitle: warzone.title, reason: 'copyright_music' },
        deepLink: deepLinks.video(rejectedVideo),
        readAt: ago(5 * DAY + 4 * HOUR),
        createdAt: ago(6 * DAY - HOUR),
      },
      {
        userId: maria.id,
        category: 'money',
        type: 'submission_paid',
        titleKey: notificationTitleKey('submission_paid'),
        bodyParams: { amountCents: 390, campaignTitle: podcast.title },
        deepLink: deepLinks.wallet(),
        readAt: ago(9 * DAY),
        createdAt: ago(10 * DAY),
      },
    ]);
  });
}
