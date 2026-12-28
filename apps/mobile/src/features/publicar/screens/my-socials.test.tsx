import '../../../lib/i18n';
import type { MyWork } from '@billete/shared';
import { beforeEach, describe, expect, it } from '@jest/globals';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { readDemo, setDemoResponse } from '../../../lib/demo';
import { DEMO_TOKEN, useSession } from '../../../lib/session';
import { TestProviders } from '../../../test-utils';
import { MySocialsScreen } from '../index';

// Trabajo tomado de la foto de demo (src/lib/demo/snapshot.json).
const WARZONE = '00000000-0000-7000-8000-000000000001';
const SOCIAL_PATH = '/v1/me/social-accounts';

function renderSocials() {
  return renderRouter(
    { 'perfil/redes': MySocialsScreen },
    {
      initialUrl: '/perfil/redes',
      wrapper: ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>,
    },
  );
}

const social = () => readDemo(SOCIAL_PATH, { guest: false }) as { items: { platform: string }[] };
const myWork = () => readDemo(`/v1/me/campaigns/${WARZONE}`, { guest: false }) as MyWork;

beforeEach(() => {
  useSession.setState({ status: 'signedIn', token: DEMO_TOKEN });
});

describe('Mis redes (S6c)', () => {
  it('con la foto de María: su TikTok conectado e Instagram para conectar', async () => {
    await renderSocials();
    expect(await screen.findByLabelText('@maria.clips, TikTok conectado')).toBeOnTheScreen();
    expect(screen.getByText('No conectado')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Conectar Instagram' })).toBeOnTheScreen();
    expect(screen.getByText('No publicamos nada por ti ni vemos tus mensajes.')).toBeOnTheScreen();
    expect(screen.getByText(/Si desconectas tu TikTok, dejamos de contar/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Desconectar TikTok' })).toBeOnTheScreen();
  });

  it('desconectar pide confirmación; «Cancelar» no cambia nada', async () => {
    await renderSocials();
    await fireEvent.press(await screen.findByRole('button', { name: 'Desconectar TikTok' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/¿Desconectar tu TikTok\?/);
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(social().items).toHaveLength(1);
  });

  it('al confirmar, TikTok queda sin conectar y «Mi trabajo» vuelve a pedir una red', async () => {
    await renderSocials();
    await fireEvent.press(await screen.findByRole('button', { name: 'Desconectar TikTok' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Sí, desconectar' }));

    expect(await screen.findByRole('button', { name: 'Conectar TikTok' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Desconectar/ })).toBeNull();
    expect(screen.queryByText(/Si desconectas/)).toBeNull();
    expect(social().items).toHaveLength(0);
    expect(myWork().socialConnected).toBe(false);
  });

  it('conectar Instagram lo muestra conectado', async () => {
    await renderSocials();
    await fireEvent.press(await screen.findByRole('button', { name: 'Conectar Instagram' }));
    expect(await screen.findByLabelText('@maria.clips, Instagram conectado')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Desconectar Instagram' })).toBeOnTheScreen();
  });

  it('una red caducada pide volver a conectarla', async () => {
    setDemoResponse(SOCIAL_PATH, {
      items: [
        {
          id: '00000000-0000-7000-8000-000000000014',
          platform: 'tiktok',
          handle: '@maria.clips',
          status: 'expired',
          followerCount: 1200,
          connectedAt: '2026-11-17T15:00:00.000Z',
        },
      ],
    });
    await renderSocials();
    expect(await screen.findByText('TikTok · vuelve a conectarlo')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Conectar TikTok' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Desconectar/ })).toBeNull();
  });

  it('si la lista no carga, dice qué pasó y deja reintentar', async () => {
    setDemoResponse(SOCIAL_PATH, { not: 'valid' });
    await renderSocials();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Reintentar' })).toBeOnTheScreen(),
    );
  });
});
