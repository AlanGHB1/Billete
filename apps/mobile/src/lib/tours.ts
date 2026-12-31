/**
 * Recorridos guiados (mapa › «Recorrido · …», A1–A4, L1–L3, P1–P4, R1–R3, T1–T4): qué pasos tiene
 * cada uno, en qué pantalla real va cada paso y qué elemento señala.
 *
 * Vive en `lib` porque lo usan varias funcionalidades: las pantallas marcan sus elementos con
 * `TOUR_TARGETS`, Ayuda y el detalle del trabajo abren recorridos con `tourHref`, y
 * `features/recorridos` los pone en marcha. Los textos están en `locales/es/recorridos.json`.
 */

export const TOUR_IDS = [
  'asi-funciona',
  'copiar-link',
  'cuando-me-pagan',
  'video-no-aceptado',
  'como-se-hace',
] as const;

export type TourId = (typeof TOUR_IDS)[number];

export function isTourId(value: unknown): value is TourId {
  return typeof value === 'string' && (TOUR_IDS as readonly string[]).includes(value);
}

/** Elementos que se pueden señalar, con el `id` que lleva su `CoachMarkTarget`. */
export const TOUR_TARGETS = {
  /** S2: el botón de la primera tarjeta («Quiero este»). */
  jobsFirstAction: 'jobs.firstAction',
  /** S3: qué pide el trabajo, la calculadora, las reglas y el botón de abajo. */
  jobDescription: 'job.description',
  jobCalculator: 'job.calculator',
  jobRules: 'job.rules',
  jobAction: 'job.action',
  /** S4: «Subir mi video» y los videos según su estado. */
  workUpload: 'work.upload',
  workCountingVideo: 'work.countingVideo',
  workPaidVideo: 'work.paidVideo',
  workRejectedVideo: 'work.rejectedVideo',
  workRejectedReason: 'work.rejectedReason',
  /** S4a: «Pegar» y «Enviar mi video». */
  submitPaste: 'submit.paste',
  submitSend: 'submit.send',
  /** S5: «… en camino» y «Retirar mi dinero». */
  moneyPending: 'money.pending',
  moneyWithdraw: 'money.withdraw',
} as const;

export type TourTarget = (typeof TOUR_TARGETS)[keyof typeof TOUR_TARGETS];

/**
 * Pantalla real de cada paso. La dirección exacta (qué trabajo) la decide la pantalla del recorrido
 * con los datos de la persona: el trabajo que mira, o el primero en el que ya está.
 */
export type TourScreenKey = 'jobs' | 'jobDetail' | 'myWork' | 'submit' | 'money';

export interface TourStepDef {
  /** Clave del paso en `recorridos.json` (`tours.<id>.steps.<key>`). */
  key: string;
  screen: TourScreenKey;
  target: TourTarget;
  /**
   * Datos que pone la pantalla en el texto («Cuando tengas {{min}} o más»). Si faltan, se usa el
   * texto `bodyFallback`, sin la cifra: nunca se escribe un valor de negocio en el código.
   */
  params?: readonly string[];
}

export interface TourDef {
  steps: readonly TourStepDef[];
  /** Adónde lleva al terminar o saltar: Inicio (S1), Ayuda (S7) o se queda donde está. */
  end: 'home' | 'help' | 'stay';
  /** Texto del botón del último paso: «Empezar» o «Entendido». */
  finish: 'start' | 'gotIt';
}

const T = TOUR_TARGETS;

export const TOURS: Record<TourId, TourDef> = {
  'asi-funciona': {
    end: 'home',
    finish: 'start',
    steps: [
      { key: 'chooseJob', screen: 'jobs', target: T.jobsFirstAction },
      { key: 'calculate', screen: 'jobDetail', target: T.jobCalculator },
      { key: 'upload', screen: 'myWork', target: T.workUpload },
      { key: 'withdraw', screen: 'money', target: T.moneyWithdraw, params: ['min'] },
    ],
  },
  'copiar-link': {
    end: 'help',
    finish: 'gotIt',
    steps: [
      { key: 'copy', screen: 'myWork', target: T.workUpload },
      { key: 'paste', screen: 'submit', target: T.submitPaste },
      { key: 'send', screen: 'submit', target: T.submitSend, params: ['count'] },
    ],
  },
  'cuando-me-pagan': {
    end: 'help',
    finish: 'gotIt',
    steps: [
      { key: 'counting', screen: 'myWork', target: T.workCountingVideo },
      { key: 'paid', screen: 'myWork', target: T.workPaidVideo },
      { key: 'onTheWay', screen: 'money', target: T.moneyPending },
      { key: 'withdraw', screen: 'money', target: T.moneyWithdraw, params: ['min'] },
    ],
  },
  'video-no-aceptado': {
    end: 'help',
    finish: 'gotIt',
    steps: [
      { key: 'where', screen: 'myWork', target: T.workRejectedVideo },
      { key: 'why', screen: 'myWork', target: T.workRejectedReason },
      { key: 'again', screen: 'myWork', target: T.workUpload },
    ],
  },
  'como-se-hace': {
    end: 'stay',
    finish: 'gotIt',
    steps: [
      { key: 'what', screen: 'jobDetail', target: T.jobDescription },
      { key: 'pay', screen: 'jobDetail', target: T.jobCalculator, params: ['rate'] },
      { key: 'rules', screen: 'jobDetail', target: T.jobRules, params: ['count'] },
      { key: 'start', screen: 'jobDetail', target: T.jobAction },
    ],
  },
};

/**
 * Dirección que abre un recorrido. `trabajo`: el trabajo de «Cómo se hace este trabajo».
 * `aqui`: la pantalla que lo abre es la del primer paso (S3): el recorrido vuelve a ella en vez
 * de abrir otra copia encima.
 */
export function tourHref(
  id: TourId,
  options: { trabajo?: string; paso?: number; aqui?: boolean } = {},
) {
  const params = new URLSearchParams();
  if (options.trabajo) params.set('trabajo', options.trabajo);
  if (options.aqui) params.set('aqui', '1');
  if (options.paso) params.set('paso', String(options.paso));
  const query = params.toString();
  return `/recorrido/${id}${query ? `?${query}` : ''}`;
}
