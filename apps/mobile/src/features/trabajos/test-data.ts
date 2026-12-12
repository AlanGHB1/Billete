import type {
  Balance,
  JobDetail,
  JobListResponse,
  JobSummary,
  MyJob,
  MyJobListResponse,
} from '@billete/shared';
import { setDemoResponse } from '../../lib/demo';
import { useSession } from '../../lib/session';

/**
 * Datos de prueba de Trabajos (solo tests). Cumplen los esquemas de `@billete/shared` y no
 * dependen de la foto de demo: cada test carga lo que necesita con `setDemoResponse`.
 */

export const IDS = {
  warzone: '01930000-0000-7000-8000-000000000001',
  noches: '01930000-0000-7000-8000-000000000002',
  moda: '01930000-0000-7000-8000-000000000003',
  podcast: '01930000-0000-7000-8000-000000000004',
} as const;

const ENDS_AT = '2026-12-18T15:00:00.000Z';

export function summary(overrides: Partial<JobSummary> & Pick<JobSummary, 'id'>): JobSummary {
  return {
    locked: false,
    title: 'Streamer de Warzone',
    brandName: '[Streamer]',
    category: 'clip',
    imageUrl: null,
    visibility: 'public',
    status: 'active',
    pay: { model: 'per_1k_views', rateCents: 200, currency: 'USD' },
    endsAt: ENDS_AT,
    daysLeft: 6,
    slotsLeft: 63,
    slotsTotal: 100,
    viewer: { joined: false, access: 'not_needed', slotAlert: false },
    ...overrides,
  };
}

export const warzone = summary({ id: IDS.warzone });

export const noches = summary({
  id: IDS.noches,
  title: 'Noches de Caracas',
  brandName: '[Artista]',
  category: 'edit',
  status: 'full',
  pay: { model: 'per_1k_views', rateCents: 150, currency: 'USD' },
  slotsLeft: 0,
  slotsTotal: 50,
});

export const moda = summary({
  id: IDS.moda,
  title: '[Marca de moda]',
  brandName: '[Marca de moda]',
  category: 'on_camera',
  visibility: 'private',
  pay: { model: 'per_video', rateCents: 500, currency: 'USD' },
  slotsLeft: 40,
  viewer: { joined: false, access: 'none', slotAlert: false },
});

export const podcast = summary({
  id: IDS.podcast,
  title: 'Podcast Negocios Locales',
  brandName: '[Podcast]',
  pay: { model: 'per_1k_views', rateCents: 150, currency: 'USD' },
  daysLeft: 9,
});

export function detail(job: JobSummary, overrides: Partial<JobDetail> = {}): JobDetail {
  const isPrivateWithoutAccess = job.visibility === 'private' && job.viewer?.access !== 'approved';
  return {
    ...job,
    content: isPrivateWithoutAccess
      ? null
      : {
          description: 'Recorta las mejores jugadas del stream y súbelas a TikTok o Instagram.',
          requiredHashtag: '#WarzoneClips',
          requiredMention: '@streamer',
          viewWindowDays: 7,
          stepsCount: 4,
          rules: [
            {
              id: '01930000-0000-7000-8000-0000000000a1',
              kind: 'do',
              text: 'Video vertical, de 15 a 45 segundos.',
            },
            {
              id: '01930000-0000-7000-8000-0000000000a2',
              kind: 'do',
              text: 'Escribe #WarzoneClips y menciona al streamer.',
            },
            {
              id: '01930000-0000-7000-8000-0000000000a3',
              kind: 'dont',
              text: 'No uses música con derechos de autor.',
            },
          ],
        },
    earningExamples:
      job.pay.model === 'per_video'
        ? []
        : [
            { views: 1000, earningsCents: 200 },
            { views: 10_000, earningsCents: 2000 },
            { views: 50_000, earningsCents: 10_000 },
          ],
    requirements: [],
    ...overrides,
  };
}

export function myJob(overrides: Partial<MyJob> & Pick<MyJob, 'id' | 'title'>): MyJob {
  return {
    brandName: '[Streamer]',
    category: 'clip',
    imageUrl: null,
    status: 'active',
    endsAt: ENDS_AT,
    joinedAt: '2026-12-01T15:00:00.000Z',
    videos: { total: 3, accepted: 3 },
    earnedCents: 1860,
    pendingCents: 0,
    currency: 'USD',
    ...overrides,
  };
}

export function balance(overrides: Partial<Balance> = {}): Balance {
  return {
    currency: 'USD',
    available_cents: 0,
    pending_cents: 0,
    this_week_cents: 0,
    min_payout_cents: 1000,
    missing_cents: 1000,
    pending_covers_missing: false,
    can_withdraw: false,
    notice: null,
    latest_payout_id: null,
    ...overrides,
  };
}

export const page = <T>(items: T[], nextCursor: string | null = null) => ({ items, nextCursor });

/** Entra como María en modo demo (sin pasar por el login). */
export function signIn() {
  useSession.setState({ status: 'signedIn', token: 'demo' });
}

/** Lista de S2 con sesión. */
export function loadJobList(list: JobListResponse, path = '/v1/campaigns') {
  setDemoResponse(path, list);
}

export function loadMyJobs(list: MyJobListResponse) {
  setDemoResponse('/v1/me/campaigns', list);
}
