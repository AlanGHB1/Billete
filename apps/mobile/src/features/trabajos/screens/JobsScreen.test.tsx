import '../../../lib/i18n';
import { beforeEach, describe, expect, it } from '@jest/globals';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { setDemoResponse } from '../../../lib/demo';
import { renderApp } from '../test-app';
import {
  IDS,
  loadJobList,
  moda,
  noches,
  page,
  podcast,
  signIn,
  summary,
  warzone,
} from '../test-data';

const press = (role: 'button' | 'tab' | 'radio', name: string) =>
  fireEvent.press(screen.getByRole(role, { name }));

beforeEach(() => {
  signIn();
});

describe('S2 · Trabajos', () => {
  it('muestra las tarjetas con lo que paga y el botón que corresponde', async () => {
    loadJobList(page([warzone, noches, moda]));
    await renderApp('/trabajos');

    expect(await screen.findByText('Streamer de Warzone')).toBeOnTheScreen();
    expect(screen.getByText('Gana $2 por cada 1.000 vistas')).toBeOnTheScreen();
    expect(screen.getByText('Termina en 6 días')).toBeOnTheScreen();
    expect(screen.getByText('Gana $1.50 por cada 1.000 vistas')).toBeOnTheScreen();
    expect(screen.getByText('Se llenó · sin lugares por ahora')).toBeOnTheScreen();
    expect(screen.getByText('Privada · por invitación')).toBeOnTheScreen();
    expect(screen.getByText('Gana $5 por cada video')).toBeOnTheScreen();
    expect(screen.getByText('Quedan 40 lugares')).toBeOnTheScreen();

    expect(
      screen.getByRole('button', { name: 'Quiero este: Streamer de Warzone' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Ver detalles: Noches de Caracas' }),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Pedir acceso: [Marca de moda]' })).toBeOnTheScreen();
    // La barra de pestañas, con Trabajos elegida.
    expect(screen.getByRole('tab', { name: 'Trabajos' })).toBeSelected();
  });

  it('«Quiero este» abre el detalle y «Pedir acceso» la hoja de la privada', async () => {
    loadJobList(page([warzone, moda]));
    const app = await renderApp('/trabajos');
    await screen.findByText('[Marca de moda]');
    await press('button', 'Pedir acceso: [Marca de moda]');
    await waitFor(() => expect(app.getPathname()).toBe(`/trabajo/${IDS.moda}/pedir-acceso`));

    const again = await renderApp('/trabajos');
    await screen.findByText('Streamer de Warzone');
    await press('button', 'Quiero este: Streamer de Warzone');
    await waitFor(() => expect(again.getPathname()).toBe(`/trabajo/${IDS.warzone}`));
  });

  it('un trabajo que ya tomó lleva a «Mi trabajo»', async () => {
    loadJobList(
      page([
        summary({
          id: IDS.warzone,
          viewer: { joined: true, access: 'not_needed', slotAlert: false },
        }),
      ]),
    );
    const app = await renderApp('/trabajos');
    expect(await screen.findByText('Estás dentro')).toBeOnTheScreen();
    await press('button', 'Ir a mi trabajo: Streamer de Warzone');
    await waitFor(() => expect(app.getPathname()).toBe(`/trabajo/${IDS.warzone}/mi-trabajo`));
  });

  it('filtra por categoría', async () => {
    loadJobList(page([warzone, noches]));
    loadJobList(page([noches]), '/v1/campaigns?category=edit');
    await renderApp('/trabajos');
    await screen.findByText('Streamer de Warzone');
    expect(screen.getByRole('radio', { name: 'Todos' })).toBeSelected();

    await press('radio', 'Editar videos');
    expect(await screen.findByText('Noches de Caracas')).toBeOnTheScreen();
    expect(screen.queryByText('Streamer de Warzone')).toBeNull();
    expect(screen.getByRole('radio', { name: 'Editar videos' })).toBeSelected();
  });

  it('carga la página siguiente con el cursor', async () => {
    loadJobList(page([warzone], 'c2'));
    setDemoResponse('/v1/campaigns?cursor=c2&limit=20', page([podcast]));
    await renderApp('/trabajos');
    await screen.findByText('Streamer de Warzone');
    expect(screen.queryByText('Podcast Negocios Locales')).toBeNull();

    await press('button', 'Ver más trabajos');
    expect(await screen.findByText('Podcast Negocios Locales')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Ver más trabajos' })).toBeNull();
  });

  it('vacío: lo dice y ofrece ver todos', async () => {
    loadJobList(page([warzone]));
    loadJobList(page([]), '/v1/campaigns?category=fan_page');
    await renderApp('/trabajos');
    await screen.findByText('Streamer de Warzone');
    await press('radio', 'Página de fans');
    expect(await screen.findByText('No hay trabajos aquí por ahora')).toBeOnTheScreen();
    await press('button', 'Ver todos los trabajos');
    expect(await screen.findByText('Streamer de Warzone')).toBeOnTheScreen();
  });

  it('error sin nada que enseñar: X2 a pantalla completa y «Reintentar» vuelve a pedirla', async () => {
    // Una respuesta que no cumple el esquema es un error, no datos raros.
    setDemoResponse('/v1/campaigns', { roto: true });
    await renderApp('/trabajos');
    expect(await screen.findByText('Algo salió mal')).toBeOnTheScreen();
    expect(
      screen.getByText('No es tu culpa. Espera un momento e inténtalo otra vez.'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Si sigue pasando, escríbenos' })).toBeOnTheScreen();

    loadJobList(page([warzone]));
    await press('button', 'Reintentar');
    expect(await screen.findByText('Streamer de Warzone')).toBeOnTheScreen();
  });

  it('las pestañas llevan a Inicio y a Mi dinero', async () => {
    loadJobList(page([warzone]));
    const app = await renderApp('/trabajos');
    await press('tab', 'Mi dinero');
    await waitFor(() => expect(app.getPathname()).toBe('/mi-dinero'));
    expect(screen.getByRole('header', { name: 'Mi dinero' })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Mi dinero' })).toBeSelected();
    await press('tab', 'Inicio');
    await waitFor(() => expect(app.getPathname()).toBe('/inicio'));
  });

  it('el avatar abre Perfil', async () => {
    loadJobList(page([warzone]));
    const app = await renderApp('/trabajos');
    await press('button', 'Tu perfil');
    await waitFor(() => expect(app.getPathname()).toBe('/perfil'));
  });
});
