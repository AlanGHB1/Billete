import '../../../lib/i18n';
import { beforeEach, describe, expect, it } from '@jest/globals';
import { jobDetailResponseSchema } from '@billete/shared';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { readDemo, setDemoResponse } from '../../../lib/demo';
import { DEMO_INVALID_INVITE_CODE } from '../demo';
import { renderApp } from '../test-app';
import { detail, IDS, loadJobList, moda, page, signIn } from '../test-data';

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

function loadModa() {
  setDemoResponse(
    `/v1/campaigns/${IDS.moda}`,
    detail(moda, {
      requirements: [
        { kind: 'social_connected', met: true },
        { kind: 'min_followers', minFollowers: 1000, met: true },
      ],
    }),
  );
  loadJobList(page([moda]));
}

function accessInDemo() {
  const job = jobDetailResponseSchema.parse(
    readDemo(`/v1/campaigns/${IDS.moda}`, { guest: false }),
  );
  return job.locked ? null : job.viewer?.access;
}

beforeEach(() => {
  signIn();
  loadModa();
});

describe('S2b · Pedir acceso', () => {
  it('muestra la campaña, lo que piden y el código opcional', async () => {
    await renderApp(`/trabajo/${IDS.moda}/pedir-acceso`);
    expect(await screen.findByRole('header', { name: 'Pide acceso' })).toBeOnTheScreen();
    expect(screen.getByText('Gana $5 por cada video')).toBeOnTheScreen();
    expect(screen.getByText('Lo que piden · ya lo cumples')).toBeOnTheScreen();
    expect(
      screen.getByLabelText('Tener tu TikTok o Instagram conectado: ya lo cumples'),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Tener 1.000 seguidores o más: ya lo cumples')).toBeOnTheScreen();
    expect(
      screen.getByLabelText('¿Te dieron un código de invitación? (opcional)'),
    ).toBeOnTheScreen();
  });

  it('sin código: «¡Pedido enviado!» y queda pendiente', async () => {
    const app = await renderApp(`/trabajo/${IDS.moda}/pedir-acceso`);
    await screen.findByRole('header', { name: 'Pide acceso' });
    await press('Pedir acceso');

    expect(await screen.findByRole('header', { name: '¡Pedido enviado!' })).toBeOnTheScreen();
    expect(
      screen.getByText('[Marca de moda] va a ver tu perfil. Te avisamos cuando decida.'),
    ).toBeOnTheScreen();
    expect(accessInDemo()).toBe('pending');

    await press('Ver otros trabajos');
    await waitFor(() => expect(app.getPathname()).toBe('/trabajos'));
    expect(await screen.findByText('Pediste acceso · te avisamos')).toBeOnTheScreen();
  });

  it('con un código válido entra al momento', async () => {
    const app = await renderApp(`/trabajo/${IDS.moda}/pedir-acceso`);
    await screen.findByRole('header', { name: 'Pide acceso' });
    await fireEvent.changeText(
      screen.getByLabelText('¿Te dieron un código de invitación? (opcional)'),
      'moda 2026',
    );
    await press('Pedir acceso');

    expect(await screen.findByRole('header', { name: '¡Ya tienes acceso!' })).toBeOnTheScreen();
    expect(accessInDemo()).toBe('approved');
    await press('Ver el trabajo');
    await waitFor(() => expect(app.getPathname()).toBe(`/trabajo/${IDS.moda}`));
  });

  it('un código que no sirve lo dice junto al campo', async () => {
    await renderApp(`/trabajo/${IDS.moda}/pedir-acceso`);
    await screen.findByRole('header', { name: 'Pide acceso' });
    await fireEvent.changeText(
      screen.getByLabelText('¿Te dieron un código de invitación? (opcional)'),
      DEMO_INVALID_INVITE_CODE,
    );
    await press('Pedir acceso');
    expect(
      await screen.findByText(
        'Ese código no sirve. Revisa que esté bien escrito o pide otro a la marca.',
      ),
    ).toBeOnTheScreen();
    expect(accessInDemo()).toBe('none');
  });

  it('un código mal escrito no se manda', async () => {
    await renderApp(`/trabajo/${IDS.moda}/pedir-acceso`);
    await screen.findByRole('header', { name: 'Pide acceso' });
    await fireEvent.changeText(
      screen.getByLabelText('¿Te dieron un código de invitación? (opcional)'),
      'a!',
    );
    await press('Pedir acceso');
    expect(
      screen.getByText('Revisa el código: solo letras, números y guiones, de 4 a 32.'),
    ).toBeOnTheScreen();
    expect(accessInDemo()).toBe('none');
  });

  it('✕ cierra la hoja', async () => {
    const app = await renderApp(`/trabajo/${IDS.moda}/pedir-acceso`);
    await screen.findByRole('header', { name: 'Pide acceso' });
    await press('Cerrar');
    await waitFor(() => expect(app.getPathname()).toBe(`/trabajo/${IDS.moda}`));
  });
});
