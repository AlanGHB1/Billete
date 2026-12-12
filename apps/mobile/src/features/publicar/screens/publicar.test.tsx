import '../../../lib/i18n';
import type {
  MyJobListResponse,
  MyWork,
  SubmissionDetail,
  SubmissionListResponse,
} from '@billete/shared';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { readDemo, setDemoResponse } from '../../../lib/demo';
import { DEMO_TOKEN, useSession } from '../../../lib/session';
import { TestProviders } from '../../../test-utils';
import {
  AdminChatScreen,
  AppealScreen,
  AppealSentScreen,
  ConnectSocialScreen,
  ExplainerVideoScreen,
  MyWorkScreen,
  NotificationsAskScreen,
  RejectedVideoScreen,
  SubmitVideoScreen,
  VideoSentScreen,
} from '../index';

// El botón «Pegar» lee el portapapeles del teléfono: aquí, un link de TikTok de ejemplo.
const COPIED_LINK = 'https://www.tiktok.com/@maria.clips/video/7300000000000000001';
jest.mock('expo-clipboard', () => ({
  getStringAsync: () =>
    Promise.resolve('https://www.tiktok.com/@maria.clips/video/7300000000000000001'),
}));

// IDs fijos de la foto de demo (src/lib/demo/snapshot.json).
const WARZONE = '00000000-0000-7000-8000-000000000001';
const PODCAST = '00000000-0000-7000-8000-000000000004';
const REJECTED_VIDEO = '00000000-0000-7000-8000-00000000001f';
const NEW_LINK = 'https://www.tiktok.com/@maria.clips/video/7300000000000000002';

// Las mismas direcciones que en app/.
const ROUTES = {
  'trabajo/[id]/mi-trabajo': MyWorkScreen,
  'trabajo/[id]/video': ExplainerVideoScreen,
  'trabajo/[id]/chat': AdminChatScreen,
  'subir/[campaignId]': SubmitVideoScreen,
  'subir/permiso-notificaciones': NotificationsAskScreen,
  'subir/enviado': VideoSentScreen,
  'perfil/redes/conectar': ConnectSocialScreen,
  'video/[id]': RejectedVideoScreen,
  'video/[id]/apelar': AppealScreen,
  'video/[id]/revision': AppealSentScreen,
};

function renderApp(initialUrl: string) {
  return renderRouter(ROUTES, {
    initialUrl,
    wrapper: ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>,
  });
}

const myWork = (id: string) => readDemo(`/v1/me/campaigns/${id}`, { guest: false }) as MyWork;
const button = (name: string | RegExp) => screen.getByRole('button', { name });

async function fillLinkAndRules(link: string) {
  await fireEvent.changeText(screen.getByLabelText('Link de tu video'), link);
  for (const rule of myWork(WARZONE).rules) {
    await fireEvent.press(screen.getByRole('checkbox', { name: rule.text }));
  }
}

beforeEach(() => {
  // Publicar es todo con sesión: María, la usuaria demo.
  useSession.setState({ status: 'signedIn', token: DEMO_TOKEN });
});

describe('Mi trabajo (S4)', () => {
  it('muestra lo ganado, los pasos, el admin y «Tus videos» con su estado', async () => {
    await renderApp(`/trabajo/${WARZONE}/mi-trabajo`);
    expect(await screen.findByRole('header', { name: 'Streamer de Warzone' })).toBeOnTheScreen();
    expect(screen.getByText('Estás dentro')).toBeOnTheScreen();
    expect(screen.getByText('$18.60')).toBeOnTheScreen();
    expect(screen.getByText('con 3 videos')).toBeOnTheScreen();
    expect(screen.getByText('Y $6.80 en camino')).toBeOnTheScreen();
    expect(button('Subir mi video')).toBeEnabled();
    expect(screen.getByText('Elige una jugada')).toBeOnTheScreen();
    expect(button(/¿Dudas\? Escríbele al admin/)).toBeOnTheScreen();

    expect(await screen.findByText('Clip de hace 20 min')).toBeOnTheScreen();
    expect(screen.getByText('Clip de hoy · 3.400 vistas')).toBeOnTheScreen();
    expect(screen.getByText('Contando vistas')).toBeOnTheScreen();
    expect(screen.getAllByText('Te pagamos')).toHaveLength(2);
    expect(screen.getByText('+$12.40')).toBeOnTheScreen();
    expect(
      screen.getByText(
        '«No se aceptó»: usaste música con derechos de autor. Toca el video para ver qué hacer.',
      ),
    ).toBeOnTheScreen();
  });

  it('un video «No se aceptó» abre su detalle (S4·✕)', async () => {
    const app = await renderApp(`/trabajo/${WARZONE}/mi-trabajo`);
    await fireEvent.press(await screen.findByRole('button', { name: /Clip con música/ }));
    await waitFor(() => expect(app.getPathname()).toBe(`/video/${REJECTED_VIDEO}`));
    expect(await screen.findByText('Tiene música con derechos de autor')).toBeOnTheScreen();
  });

  it('sin admin no muestra el chat', async () => {
    await renderApp(`/trabajo/${PODCAST}/mi-trabajo`);
    expect(
      await screen.findByRole('header', { name: 'Podcast Negocios Locales' }),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Escríbele al admin/ })).toBeNull();
  });

  it('S4·fin: trabajo terminado, ya no se suben videos', async () => {
    const work = myWork(WARZONE);
    setDemoResponse(`/v1/me/campaigns/${WARZONE}`, {
      ...work,
      job: { ...work.job, status: 'ended' },
      canSubmit: false,
    } satisfies MyWork);
    await renderApp(`/trabajo/${WARZONE}/mi-trabajo`);
    expect(await screen.findByText(/^Terminó el/)).toBeOnTheScreen();
    expect(button('Ya no se pueden subir videos')).toBeDisabled();
    expect(screen.getByText(/Tus videos siguen contando vistas hasta el/)).toBeOnTheScreen();
  });

  it('un trabajo que no tomó muestra el error con «Reintentar»', async () => {
    await renderApp('/trabajo/00000000-0000-7000-8000-000000000002/mi-trabajo');
    expect(await screen.findByText('No encontramos lo que buscabas.')).toBeOnTheScreen();
    expect(button('Reintentar')).toBeOnTheScreen();
  });
});

describe('Conecta tus redes (S4b y S4c)', () => {
  it('sin redes, «Subir mi video» abre S4b; «Conectar» lleva a S4c y luego a S4a', async () => {
    setDemoResponse(`/v1/me/campaigns/${WARZONE}`, {
      ...myWork(WARZONE),
      socialConnected: false,
    } satisfies MyWork);
    setDemoResponse('/v1/me/social-accounts', { items: [] });
    const app = await renderApp(`/trabajo/${WARZONE}/mi-trabajo`);

    await fireEvent.press(await screen.findByRole('button', { name: 'Subir mi video' }));
    await waitFor(() => expect(app.getPathname()).toBe('/perfil/redes/conectar'));
    expect(
      await screen.findByRole('header', { name: 'Conecta tu TikTok o Instagram' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('No publicamos nada por ti ni vemos tus mensajes.')).toBeOnTheScreen();

    await fireEvent.press(button('Conectar TikTok'));
    expect(
      await screen.findByRole('header', { name: '¡Tu TikTok ya está conectado!' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('@maria.clips')).toBeOnTheScreen();
    expect(screen.getByText('Opcional · puedes hacerlo luego')).toBeOnTheScreen();
    // La API también lo sabe: «Mi trabajo» ya tiene una red conectada.
    expect(myWork(WARZONE).socialConnected).toBe(true);

    await fireEvent.press(button('Subir mi video'));
    await waitFor(() => expect(app.getPathname()).toBe(`/subir/${WARZONE}`));
  });
});

describe('Subir mi video (S4a)', () => {
  it('S4a·!: un texto que no es link sale en rojo con cómo copiarlo y no deja enviar', async () => {
    await renderApp(`/subir/${WARZONE}`);
    const input = await screen.findByLabelText('Link de tu video');
    await fireEvent.changeText(input, 'mira mi video de warzone');
    await fireEvent(input, 'blur');
    expect(screen.getByRole('alert')).toHaveTextContent(/Esto no es un link de video/);
    expect(screen.getByText('Cómo copiarlo bien')).toBeOnTheScreen();
    expect(button('Enviar mi video')).toBeDisabled();

    await fireEvent.changeText(input, NEW_LINK);
    expect(screen.queryByText('Esto no es un link de video')).toBeNull();
    expect(button('Enviar mi video')).toBeEnabled();
  });

  it('S4a·!!: las reglas sin marcar salen en rojo y «Enviar» se apaga hasta marcarlas', async () => {
    await renderApp(`/subir/${WARZONE}`);
    const [first, ...rest] = (await screen.findAllByRole('checkbox')).slice();
    await fireEvent.changeText(screen.getByLabelText('Link de tu video'), NEW_LINK);
    if (first) await fireEvent.press(first);
    await fireEvent.press(button('Enviar mi video'));

    expect(
      screen.getByRole('header', { name: 'Te faltan 2 cosas por confirmar' }),
    ).toBeOnTheScreen();
    expect(
      screen.getAllByText('Si tu video no lo cumple, arréglalo antes de enviarlo.'),
    ).toHaveLength(2);
    expect(button('Enviar mi video')).toBeDisabled();

    for (const rule of rest) await fireEvent.press(rule);
    expect(screen.getByRole('header', { name: 'Pega el link de tu video' })).toBeOnTheScreen();
    expect(button('Enviar mi video')).toBeEnabled();
  });

  it('«Pegar» pone el link que copió', async () => {
    await renderApp(`/subir/${WARZONE}`);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Pegar el link que copiaste' }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText('Link de tu video')).toHaveDisplayValue(COPIED_LINK),
    );
  });

  it('desde el segundo video abre S4e y el video sale «En revisión» en Mi trabajo', async () => {
    const app = await renderApp(`/trabajo/${WARZONE}/mi-trabajo`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Subir mi video' }));
    await waitFor(() => expect(app.getPathname()).toBe(`/subir/${WARZONE}`));
    await screen.findByLabelText('Link de tu video');
    await fillLinkAndRules(NEW_LINK);
    await fireEvent.press(button('Enviar mi video'));

    await waitFor(() => expect(app.getPathname()).toBe('/subir/enviado'));
    expect(await screen.findByRole('header', { name: '¡Video enviado!' })).toBeOnTheScreen();
    expect(await screen.findByText('En revisión · menos de 1 hora')).toBeOnTheScreen();

    await fireEvent.press(button('Listo'));
    await waitFor(() => expect(app.getPathname()).toBe(`/trabajo/${WARZONE}/mi-trabajo`));
    await waitFor(() =>
      expect(screen.getAllByText('En revisión · menos de 1 hora')).toHaveLength(2),
    );
    expect(myWork(WARZONE).earnings.totalVideos).toBe(6);
  });

  it('el primer video abre S4d y «Ahora no» lleva a S4e', async () => {
    const jobs = readDemo('/v1/me/campaigns', { guest: false }) as MyJobListResponse;
    setDemoResponse('/v1/me/campaigns', {
      ...jobs,
      items: jobs.items.map((job) => ({ ...job, videos: { total: 0, accepted: 0 } })),
    } satisfies MyJobListResponse);
    const app = await renderApp(`/subir/${WARZONE}`);
    await screen.findByLabelText('Link de tu video');
    await fillLinkAndRules(NEW_LINK);
    await fireEvent.press(button('Enviar mi video'));

    await waitFor(() => expect(app.getPathname()).toBe('/subir/permiso-notificaciones'));
    expect(
      screen.getByRole('header', { name: '¡Video enviado! ¿Activamos las notificaciones?' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('Aceptemos tu video')).toBeOnTheScreen();
    await fireEvent.press(button('Ahora no'));
    await waitFor(() => expect(app.getPathname()).toBe('/subir/enviado'));
  });

  it('un video que ya envió muestra el error de la API', async () => {
    const path = `/v1/me/submissions?campaignId=${WARZONE}`;
    const list = readDemo(path, { guest: false }) as SubmissionListResponse;
    const [first, ...others] = list.items;
    if (!first) throw new Error('la foto no tiene videos');
    setDemoResponse(path, { ...list, items: [{ ...first, url: NEW_LINK }, ...others] });

    await renderApp(`/subir/${WARZONE}`);
    await screen.findByLabelText('Link de tu video');
    await fillLinkAndRules(NEW_LINK);
    await fireEvent.press(button('Enviar mi video'));
    expect(await screen.findByText('Ese video ya lo enviaste. Sube otro video.')).toBeOnTheScreen();
  });
});

describe('Video no aceptado y otra revisión (S4·✕, S4·?, S4·✓)', () => {
  it('pide otra revisión con un motivo y queda registrada', async () => {
    const app = await renderApp(`/video/${REJECTED_VIDEO}`);
    expect(await screen.findByText('Tiene música con derechos de autor')).toBeOnTheScreen();
    expect(screen.getByText(/La canción que suena desde el segundo 0:12/)).toBeOnTheScreen();
    expect(button('Subir otro video')).toBeOnTheScreen();

    await fireEvent.press(button('No estoy de acuerdo'));
    await waitFor(() => expect(app.getPathname()).toBe(`/video/${REJECTED_VIDEO}/apelar`));
    expect(await screen.findByRole('header', { name: 'Pide otra revisión' })).toBeOnTheScreen();
    expect(button('Pedir otra revisión')).toBeDisabled();
    expect(await screen.findByRole('radio', { name: 'Sí tiene #WarzoneClips' })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('radio', { name: 'La música es libre' }));
    await fireEvent.changeText(
      screen.getByLabelText('Cuéntanos más (opcional)'),
      'La saqué de la biblioteca de sonidos libres de TikTok.',
    );
    await fireEvent.press(button('Pedir otra revisión'));

    await waitFor(() => expect(app.getPathname()).toBe(`/video/${REJECTED_VIDEO}/revision`));
    expect(screen.getByRole('header', { name: 'Lo revisamos otra vez' })).toBeOnTheScreen();
    const detail = readDemo(`/v1/submissions/${REJECTED_VIDEO}`, {
      guest: false,
    }) as SubmissionDetail;
    expect(detail.status).toBe('appealed');
    expect(detail.canAppeal).toBe(false);
    expect(detail.appeal).toMatchObject({
      reason: 'royalty_free_music',
      note: 'La saqué de la biblioteca de sonidos libres de TikTok.',
      status: 'pending',
    });
  });

  it('una segunda vez no deja pedirla', async () => {
    const detail = readDemo(`/v1/submissions/${REJECTED_VIDEO}`, {
      guest: false,
    }) as SubmissionDetail;
    setDemoResponse(`/v1/submissions/${REJECTED_VIDEO}`, {
      ...detail,
      status: 'appealed',
      canAppeal: false,
    } satisfies SubmissionDetail);
    await renderApp(`/video/${REJECTED_VIDEO}`);
    expect(await screen.findByText('Pediste otra revisión')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'No estoy de acuerdo' })).toBeNull();
  });
});

describe('Chat con el admin (S4g)', () => {
  it('muestra los mensajes y envía uno nuevo', async () => {
    await renderApp(`/trabajo/${WARZONE}/chat`);
    expect(await screen.findByRole('header', { name: 'Carlos' })).toBeOnTheScreen();
    expect(screen.getByText('Admin de Streamer de Warzone')).toBeOnTheScreen();
    expect(
      await screen.findByText('¿Puedo usar clips de un stream de la semana pasada?'),
    ).toBeOnTheScreen();

    expect(button('Enviar mensaje')).toBeDisabled();
    await fireEvent.changeText(
      screen.getByLabelText('Escribe tu pregunta'),
      '¿Puedo subir dos clips del mismo stream?',
    );
    await fireEvent.press(button('Enviar mensaje'));
    expect(await screen.findByText('¿Puedo subir dos clips del mismo stream?')).toBeOnTheScreen();
    expect(screen.getByLabelText('Escribe tu pregunta')).toHaveDisplayValue('');
  });

  it('el primer mensaje abre la conversación', async () => {
    await renderApp(`/trabajo/${PODCAST}/chat`);
    expect(
      await screen.findByText('Escribe tu pregunta. Quien lleva este trabajo te responde aquí.'),
    ).toBeOnTheScreen();
    await fireEvent.changeText(
      screen.getByLabelText('Escribe tu pregunta'),
      'Hola, ¿qué episodio?',
    );
    await fireEvent.press(button('Enviar mensaje'));
    expect(await screen.findByText('Hola, ¿qué episodio?')).toBeOnTheScreen();
  });
});

describe('Cómo hacer tu video (S4f)', () => {
  it('sin video muestra el estado vacío con los pasos', async () => {
    await renderApp(`/trabajo/${WARZONE}/video`);
    expect(await screen.findByText('Este trabajo todavía no tiene video')).toBeOnTheScreen();
    expect(screen.getByText('Recórtala')).toBeOnTheScreen();
  });

  it('con video ofrece abrirlo', async () => {
    setDemoResponse(`/v1/me/campaigns/${WARZONE}`, {
      ...myWork(WARZONE),
      explainerVideo: {
        title: 'Cómo hacer un clip que paga',
        url: 'https://example.com/v',
        durationSeconds: 60,
      },
    } satisfies MyWork);
    await renderApp(`/trabajo/${WARZONE}/video`);
    expect(await screen.findByText('Cómo hacer un clip que paga')).toBeOnTheScreen();
    expect(screen.getByText('1 min')).toBeOnTheScreen();
    expect(button(/Ver el video/)).toBeOnTheScreen();
  });
});
