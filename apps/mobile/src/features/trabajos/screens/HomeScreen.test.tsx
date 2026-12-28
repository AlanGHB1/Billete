import '../../../lib/i18n';
import { beforeEach, describe, expect, it } from '@jest/globals';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { setDemoResponse } from '../../../lib/demo';
import { useSession } from '../../../lib/session';
import { renderApp } from '../test-app';
import { balance, IDS, loadMyJobs, myJob, page, signIn } from '../test-data';

const press = (role: 'button' | 'tab', name: string) =>
  fireEvent.press(screen.getByRole(role, { name }));

beforeEach(() => {
  signIn();
});

describe('S1 · Inicio', () => {
  it('S1·0 primera vez: $0, «Elige» y sin trabajos', async () => {
    setDemoResponse('/v1/me/balance', balance());
    setDemoResponse('/v1/me/next-step', { step: 'choose' });
    loadMyJobs(page([]));
    await renderApp('/inicio');

    expect(await screen.findByText('$0.00')).toBeOnTheScreen();
    expect(screen.getByText('Tu primer dinero llega con tu primer video')).toBeOnTheScreen();
    expect(await screen.findByText('Elige tu primer trabajo')).toBeOnTheScreen();
    expect(screen.getByLabelText('Paso 1 de 3, Elige: ahora')).toBeOnTheScreen();
    expect(screen.getByLabelText('Paso 3 de 3, Cobra: después')).toBeOnTheScreen();
    expect(await screen.findByText('Todavía no tienes trabajos')).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Inicio' })).toBeSelected();
  });

  it('con trabajos: saldo, «Sube tu video» y «Tus trabajos» con lo ganado', async () => {
    setDemoResponse(
      '/v1/me/balance',
      balance({ availableCents: 2250, pendingCents: 1020, thisWeekCents: 420 }),
    );
    setDemoResponse('/v1/me/next-step', {
      step: 'publish',
      job: { id: IDS.warzone, title: 'Streamer de Warzone', category: 'clip', imageUrl: null },
    });
    loadMyJobs(
      page([
        myJob({ id: IDS.warzone, title: 'Streamer de Warzone' }),
        myJob({
          id: IDS.podcast,
          title: 'Podcast Negocios Locales',
          status: 'ended',
          videos: { total: 1, accepted: 1 },
          earnedCents: 390,
        }),
      ]),
    );
    const app = await renderApp('/inicio');

    expect(await screen.findByText('$22.50')).toBeOnTheScreen();
    expect(screen.getByText('+$4.20 esta semana')).toBeOnTheScreen();
    expect(screen.getByText('$10.20 en camino')).toBeOnTheScreen();
    expect(
      await screen.findByText(
        'Ya estás en «Streamer de Warzone». Publica tu video y pega el link aquí.',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Paso 1 de 3, Elige: hecho')).toBeOnTheScreen();
    expect(
      await screen.findByRole('button', {
        name: 'Streamer de Warzone. 3 videos · ganaste $18.60',
      }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Podcast Negocios Locales. Terminó · ganaste $3.90' }),
    ).toBeOnTheScreen();

    await press('button', 'Subir mi video');
    await waitFor(() => expect(app.getPathname()).toBe(`/trabajo/${IDS.warzone}/mi-trabajo`));
  });

  it('si el saldo no carga, lo dice y no inventa un monto', async () => {
    setDemoResponse('/v1/me/balance', { roto: true });
    setDemoResponse('/v1/me/next-step', { step: 'choose' });
    loadMyJobs(page([]));
    await renderApp('/inicio');
    expect(await screen.findByText('No pudimos cargar tu saldo.')).toBeOnTheScreen();
    expect(screen.queryByText(/^\$/)).toBeNull();

    setDemoResponse('/v1/me/balance', balance({ availableCents: 2250 }));
    await press('button', 'Reintentar');
    expect(await screen.findByText('$22.50')).toBeOnTheScreen();
  });

  it('si no carga nada (saldo, siguiente paso y trabajos): X2 a pantalla completa', async () => {
    setDemoResponse('/v1/me/balance', { roto: true });
    setDemoResponse('/v1/me/next-step', { roto: true });
    setDemoResponse('/v1/me/campaigns', { roto: true });
    await renderApp('/inicio');
    expect(await screen.findByText('Algo salió mal')).toBeOnTheScreen();
    // Las pestañas siguen ahí para ir a otra parte.
    expect(screen.getByRole('tab', { name: 'Trabajos' })).toBeOnTheScreen();

    setDemoResponse('/v1/me/balance', balance());
    setDemoResponse('/v1/me/next-step', { step: 'choose' });
    loadMyJobs(page([]));
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('$0.00')).toBeOnTheScreen();
  });

  it('la campana tiene el punto rojo si hay notificaciones sin leer', async () => {
    setDemoResponse('/v1/me/balance', balance());
    setDemoResponse('/v1/me/next-step', { step: 'choose' });
    loadMyJobs(page([]));
    setDemoResponse('/v1/me/notifications/unread-count', { unreadCount: 3 });
    const app = await renderApp('/inicio');

    expect(
      await screen.findByRole('button', { name: 'Notificaciones: tienes 3 nuevas' }),
    ).toBeOnTheScreen();
    // El punto es dibujo (oculto al lector de pantalla): lo dice la etiqueta del botón.
    expect(screen.getByTestId('notifications-dot', { includeHiddenElements: true })).toBeTruthy();

    await press('button', 'Notificaciones: tienes 3 nuevas');
    await waitFor(() => expect(app.getPathname()).toBe('/notificaciones'));
    expect(await screen.findByRole('header', { name: 'Notificaciones' })).toBeOnTheScreen();
  });

  it('con una sola sin leer lo dice en singular; con ninguna, sin punto', async () => {
    setDemoResponse('/v1/me/balance', balance());
    setDemoResponse('/v1/me/next-step', { step: 'choose' });
    loadMyJobs(page([]));
    setDemoResponse('/v1/me/notifications/unread-count', { unreadCount: 1 });
    await renderApp('/inicio');
    expect(
      await screen.findByRole('button', { name: 'Notificaciones: tienes 1 nueva' }),
    ).toBeOnTheScreen();

    setDemoResponse('/v1/me/notifications/unread-count', { unreadCount: 0 });
    await renderApp('/inicio');
    await screen.findByText('Elige tu primer trabajo');
    expect(screen.getByRole('button', { name: 'Notificaciones' })).toBeOnTheScreen();
    expect(screen.queryByTestId('notifications-dot', { includeHiddenElements: true })).toBeNull();
  });

  it('«Ver trabajos», la campana y el avatar llevan a su sitio', async () => {
    setDemoResponse('/v1/me/balance', balance());
    setDemoResponse('/v1/me/next-step', { step: 'choose' });
    loadMyJobs(page([]));
    setDemoResponse('/v1/campaigns', page([]));
    setDemoResponse('/v1/me/notifications/unread-count', { unreadCount: 0 });
    const app = await renderApp('/inicio');

    await screen.findByText('Elige tu primer trabajo');
    await press('button', 'Notificaciones');
    await waitFor(() => expect(app.getPathname()).toBe('/notificaciones'));

    const again = await renderApp('/inicio');
    await screen.findByText('Elige tu primer trabajo');
    await press('button', 'Tu perfil');
    await waitFor(() => expect(again.getPathname()).toBe('/perfil'));

    const third = await renderApp('/inicio');
    await screen.findByText('Elige tu primer trabajo');
    // El de «Tu siguiente paso» (el vacío de «Tus trabajos» tiene otro igual, como en el mapa).
    const [mainCta] = screen.getAllByRole('button', { name: 'Ver trabajos' });
    if (!mainCta) throw new Error('Falta «Ver trabajos»');
    await fireEvent.press(mainCta);
    await waitFor(() => expect(third.getPathname()).toBe('/trabajos'));
    expect(screen.getByRole('tab', { name: 'Trabajos' })).toBeSelected();
  });

  it('sin sesión, las pestañas vuelven a la Bienvenida', async () => {
    useSession.setState({ status: 'signedOut', token: null });
    const app = await renderApp('/inicio');
    await waitFor(() => expect(app.getPathname()).toBe('/'));
  });
});
