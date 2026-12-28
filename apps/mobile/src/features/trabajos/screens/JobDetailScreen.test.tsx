import '../../../lib/i18n';
import { describe, expect, it } from '@jest/globals';
import { myJobListResponseSchema, nextStepResponseSchema } from '@billete/shared';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { readDemo, setDemoResponse } from '../../../lib/demo';
import { renderApp } from '../test-app';
import {
  detail,
  IDS,
  loadJobList,
  moda,
  noches,
  page,
  signIn,
  summary,
  warzone,
} from '../test-data';

const press = (role: 'button' | 'radio', name: string) =>
  fireEvent.press(screen.getByRole(role, { name }));

describe('S3 · Detalle del trabajo', () => {
  it('muestra la calculadora con los montos de la API y las 3 reglas', async () => {
    signIn();
    setDemoResponse(`/v1/campaigns/${IDS.warzone}`, detail(warzone));
    await renderApp(`/trabajo/${IDS.warzone}`);

    expect(await screen.findByRole('header', { name: 'Streamer de Warzone' })).toBeOnTheScreen();
    // «1. Cómo se hace»: el recorrido de este trabajo (T1–T4).
    expect(screen.getByRole('header', { name: '1. Cómo se hace' })).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: /^Haz el recorrido de este trabajo\. 4 pasos/ }),
    ).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: '2. Cuánto te pagan' })).toBeOnTheScreen();
    expect(screen.getByText('$2 por cada 1.000 vistas')).toBeOnTheScreen();
    // Empieza en 10.000 vistas, como el mapa.
    expect(screen.getByRole('radio', { name: '10.000 vistas' })).toBeSelected();
    expect(screen.getByText('$20.00')).toBeOnTheScreen();
    await press('radio', '50.000 vistas');
    expect(screen.getByText('$100.00')).toBeOnTheScreen();
    expect(screen.getByText('Contamos las vistas de cada video durante 7 días.')).toBeOnTheScreen();

    expect(screen.getByRole('header', { name: '3. Las reglas' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Sí: Video vertical, de 15 a 45 segundos.')).toBeOnTheScreen();
    expect(screen.getByLabelText('No: No uses música con derechos de autor.')).toBeOnTheScreen();
  });

  it('«Quiero este trabajo» lo toma, abre «Mi trabajo» y aparece en Inicio', async () => {
    signIn();
    setDemoResponse(`/v1/campaigns/${IDS.warzone}`, detail(warzone));
    loadJobList(page([warzone]));
    setDemoResponse('/v1/me/campaigns', page([]));
    setDemoResponse('/v1/me/next-step', { step: 'choose' });
    const app = await renderApp(`/trabajo/${IDS.warzone}`);

    await screen.findByRole('header', { name: 'Streamer de Warzone' });
    await press('button', 'Quiero este trabajo');
    await waitFor(() => expect(app.getPathname()).toBe(`/trabajo/${IDS.warzone}/mi-trabajo`));

    const mine = myJobListResponseSchema.parse(readDemo('/v1/me/campaigns', { guest: false }));
    expect(mine.items.map((job) => job.id)).toEqual([IDS.warzone]);
    const next = nextStepResponseSchema.parse(readDemo('/v1/me/next-step', { guest: false }));
    expect(next).toMatchObject({ step: 'publish', job: { id: IDS.warzone } });
  });

  it('si ya lo tomó, dice «Estás dentro» y lleva a «Mi trabajo»', async () => {
    signIn();
    const joined = summary({
      id: IDS.warzone,
      viewer: { joined: true, access: 'not_needed', slotAlert: false },
    });
    setDemoResponse(`/v1/campaigns/${IDS.warzone}`, detail(joined));
    const app = await renderApp(`/trabajo/${IDS.warzone}`);
    expect(await screen.findByRole('header', { name: 'Estás dentro' })).toBeOnTheScreen();
    await press('button', 'Ir a mi trabajo');
    await waitFor(() => expect(app.getPathname()).toBe(`/trabajo/${IDS.warzone}/mi-trabajo`));
  });

  it('S3·lleno: activa y quita «Avísame si se abren lugares»', async () => {
    signIn();
    setDemoResponse(`/v1/campaigns/${IDS.noches}`, detail(noches));
    await renderApp(`/trabajo/${IDS.noches}`);

    expect(await screen.findByRole('header', { name: 'Este trabajo se llenó' })).toBeOnTheScreen();
    await press('button', 'Avísame si se abren lugares');
    expect(await screen.findByText('Listo: te avisamos si se abre un lugar.')).toBeOnTheScreen();
    await press('button', 'Ya no quiero el aviso');
    expect(
      await screen.findByRole('button', { name: 'Avísame si se abren lugares' }),
    ).toBeOnTheScreen();
  });

  it('terminado: lo dice y lleva a otros trabajos', async () => {
    signIn();
    const ended = summary({ id: IDS.podcast, title: 'Podcast Negocios Locales', status: 'ended' });
    setDemoResponse(`/v1/campaigns/${IDS.podcast}`, detail(ended));
    loadJobList(page([warzone]));
    const app = await renderApp(`/trabajo/${IDS.podcast}`);
    expect(await screen.findByRole('header', { name: 'Este trabajo terminó' })).toBeOnTheScreen();
    await press('button', 'Ver otros trabajos');
    await waitFor(() => expect(app.getPathname()).toBe('/trabajos'));
  });

  it('privada sin acceso: no enseña las reglas y lleva a «Pedir acceso»', async () => {
    signIn();
    setDemoResponse(`/v1/campaigns/${IDS.moda}`, detail(moda));
    const app = await renderApp(`/trabajo/${IDS.moda}`);
    expect(
      await screen.findByRole('header', { name: 'Esta campaña es privada' }),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: '3. Las reglas' })).toBeNull();
    await press('button', 'Pedir acceso');
    await waitFor(() => expect(app.getPathname()).toBe(`/trabajo/${IDS.moda}/pedir-acceso`));
  });

  it('sin sesión: «Quiero este trabajo» pide la cuenta y guarda a dónde volver', async () => {
    setDemoResponse(`/v1/campaigns/${IDS.warzone}`, detail({ ...warzone, viewer: null }), {
      guest: true,
    });
    const app = await renderApp(`/trabajo/${IDS.warzone}`);
    await screen.findByRole('header', { name: 'Streamer de Warzone' });
    await press('button', 'Quiero este trabajo');
    await waitFor(() => expect(app.getPathname()).toBe('/solo-mirando'));
    expect(app.getSearchParams()).toMatchObject({
      returnTo: `/trabajo/${IDS.warzone}`,
      returnLabel: 'Streamer de Warzone',
    });
  });

  it('sin sesión, una privada sale con candado', async () => {
    setDemoResponse(
      `/v1/campaigns/${IDS.moda}`,
      { locked: true, id: IDS.moda, visibility: 'private' },
      { guest: true },
    );
    await renderApp(`/trabajo/${IDS.moda}`);
    expect(await screen.findByRole('header', { name: 'Campaña privada' })).toBeOnTheScreen();
    expect(screen.queryByText('[Marca de moda]')).toBeNull();
    expect(screen.getByRole('button', { name: 'Inicia sesión para verla' })).toBeOnTheScreen();
  });

  it('un trabajo que no existe lo dice', async () => {
    signIn();
    await renderApp('/trabajo/01930000-0000-7000-8000-0000000000ff');
    expect(await screen.findByText('No encontramos este trabajo')).toBeOnTheScreen();
  });
});
