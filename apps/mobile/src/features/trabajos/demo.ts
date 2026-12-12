import {
  CAMPAIGN_CATEGORIES,
  ERRORS,
  jobDetailResponseSchema,
  jobListResponseSchema,
  myJobListResponseSchema,
  nextStepResponseSchema,
  type AccessRequestResponse,
  type ErrorCode,
  type JobDetail,
  type JobJoinResponse,
  type JobListItem,
  type JobViewer,
  type MyJob,
  type SlotAlertResponse,
} from '@billete/shared';
import { ApiError } from '../../lib/api';
import { readDemo, setDemoResponse } from '../../lib/demo';

/**
 * Modo demo de Trabajos: lo que haría la API al tomar un trabajo, pedir acceso o activar el aviso
 * de lugares, sobre la foto de demo. Cambia lo que devuelven los GET (`setDemoResponse`) para que
 * las pantallas siguientes se vean como si hubiera pasado de verdad. Solo en memoria.
 */

/** En demo vale cualquier código bien escrito menos este, que simula uno que no sirve. */
export const DEMO_INVALID_INVITE_CODE = 'NOVALE';

const LIST_PATHS = [
  '/v1/campaigns',
  ...CAMPAIGN_CATEGORIES.map((category) => `/v1/campaigns?category=${category}`),
];
const detailPath = (id: string) => `/v1/campaigns/${id}`;
const MY_JOBS_PATH = '/v1/me/campaigns';
const NEXT_STEP_PATH = '/v1/me/next-step';

const demoError = (code: ErrorCode) => new ApiError(code, ERRORS[code].httpStatus);

function readDetail(id: string): JobDetail {
  const parsed = jobDetailResponseSchema.safeParse(readDemo(detailPath(id), { guest: false }));
  if (!parsed.success) throw demoError('NOT_FOUND');
  if (parsed.data.locked) throw demoError('ACCESS_REQUIRED');
  return parsed.data;
}

const defaultViewer = (job: JobDetail): JobViewer => ({
  joined: false,
  access: job.visibility === 'private' ? 'none' : 'not_needed',
  slotAlert: false,
});

/** Guarda el detalle y copia lo que cambió a las tarjetas de las listas. */
function saveJob(job: JobDetail) {
  setDemoResponse(detailPath(job.id), job);
  for (const path of LIST_PATHS) {
    const parsed = jobListResponseSchema.safeParse(readDemo(path, { guest: false }));
    if (!parsed.success) continue;
    const items = parsed.data.items.map((item): JobListItem =>
      item.id === job.id && !item.locked
        ? { ...item, status: job.status, slotsLeft: job.slotsLeft, viewer: job.viewer }
        : item,
    );
    setDemoResponse(path, { ...parsed.data, items });
  }
}

export function demoJoin(id: string): JobJoinResponse {
  const job = readDetail(id);
  const viewer = job.viewer ?? defaultViewer(job);
  const mine = myJobListResponseSchema.safeParse(readDemo(MY_JOBS_PATH, { guest: false }));
  const myJobs = mine.success ? mine.data : { items: [], nextCursor: null };

  if (viewer.joined) {
    const existing = myJobs.items.find((item) => item.id === id);
    return { campaignId: id, joinedAt: existing?.joinedAt ?? new Date().toISOString() };
  }
  if (job.visibility === 'private' && viewer.access !== 'approved') {
    throw demoError('ACCESS_REQUIRED');
  }
  if (job.status === 'ended') throw demoError('CAMPAIGN_ENDED');
  if (job.status === 'full') throw demoError('CAMPAIGN_FULL');

  const joinedAt = new Date().toISOString();
  const slotsLeft = Math.max(job.slotsLeft - 1, 0);
  saveJob({
    ...job,
    slotsLeft,
    status: slotsLeft === 0 ? 'full' : job.status,
    viewer: { ...viewer, joined: true },
  });

  const myJob: MyJob = {
    id: job.id,
    title: job.title,
    brandName: job.brandName,
    category: job.category,
    imageUrl: job.imageUrl,
    status: slotsLeft === 0 ? 'full' : job.status,
    endsAt: job.endsAt,
    joinedAt,
    videos: { total: 0, accepted: 0 },
    earnedCents: 0,
    pendingCents: 0,
    currency: job.pay.currency,
  };
  setDemoResponse(MY_JOBS_PATH, { ...myJobs, items: [myJob, ...myJobs.items] });

  const next = nextStepResponseSchema.safeParse(readDemo(NEXT_STEP_PATH, { guest: false }));
  if (!next.success || next.data.step === 'choose') {
    setDemoResponse(NEXT_STEP_PATH, {
      step: 'publish',
      job: { id: job.id, title: job.title, category: job.category, imageUrl: job.imageUrl },
    });
  }
  return { campaignId: id, joinedAt };
}

export function demoRequestAccess(id: string, inviteCode?: string): AccessRequestResponse {
  const job = readDetail(id);
  if (job.visibility === 'public') throw demoError('ACCESS_NOT_NEEDED');
  if (job.status === 'ended') throw demoError('CAMPAIGN_ENDED');
  const viewer = job.viewer ?? defaultViewer(job);
  const now = new Date().toISOString();

  if (inviteCode) {
    if (inviteCode === DEMO_INVALID_INVITE_CODE) throw demoError('INVITE_CODE_INVALID');
    saveJob({ ...job, viewer: { ...viewer, access: 'approved' } });
    return {
      campaignId: id,
      status: 'approved',
      viaInviteCode: true,
      requestedAt: now,
      decidedAt: now,
    };
  }
  if (viewer.access === 'rejected') throw demoError('ACCESS_REJECTED');
  if (viewer.access === 'approved') {
    return {
      campaignId: id,
      status: 'approved',
      viaInviteCode: false,
      requestedAt: now,
      decidedAt: now,
    };
  }
  saveJob({ ...job, viewer: { ...viewer, access: 'pending' } });
  return {
    campaignId: id,
    status: 'pending',
    viaInviteCode: false,
    requestedAt: now,
    decidedAt: null,
  };
}

export function demoSlotAlert(id: string, enabled: boolean): SlotAlertResponse {
  const job = readDetail(id);
  if (enabled && job.status === 'ended') throw demoError('CAMPAIGN_ENDED');
  if (enabled && job.status === 'active') throw demoError('CAMPAIGN_NOT_FULL');
  const viewer = job.viewer ?? defaultViewer(job);
  saveJob({ ...job, viewer: { ...viewer, slotAlert: enabled } });
  return { campaignId: id, slotAlert: enabled };
}
