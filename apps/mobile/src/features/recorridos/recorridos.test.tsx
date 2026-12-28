import '../../lib/i18n';
import { beforeEach, describe, expect, it } from '@jest/globals';
import { Stack } from 'expo-router';
import { render } from '@testing-library/react-native';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import i18n from '../../lib/i18n';
import { DEMO_TOKEN, useSession } from '../../lib/session';
import { TOURS, TOUR_IDS, tourHref } from '../../lib/tours';
import { TestProviders } from '../../test-utils';
import { CoachMarkProvider, TabBar, Text, type CoachMarkStep } from '../../ui';
import { HelpScreen } from '../ayuda';
import { MoneyScreen } from '../dinero';
import { MyWorkScreen, SubmitVideoScreen } from '../publicar';
import { HomeScreen, JobDetailScreen, JobsScreen, TabsLayout } from '../trabajos';
import { TourProvider } from './TourProvider';
import { TourScreen } from './screens/TourScreen';
import { useTourStore } from '../../lib/tour-store';

// IDs fijos de la foto de demo (src/lib/demo/snapshot.json).
const WARZONE = '00000000-0000-7000-8000-000000000001';

// Las mismas direcciones que en app/, con el recorrido en la raíz como en app/_layout.tsx.
const ROUTES = {
  _layout: () => (
    <TourProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </TourProvider>
  ),
  '(tabs)/_layout': TabsLayout,
  '(tabs)/inicio': HomeScreen,
  '(tabs)/trabajos': JobsScreen,
  '(tabs)/mi-dinero': MoneyScreen,
  '(tabs)/ayuda': HelpScreen,
  'trabajo/[id]/index': JobDetailScreen,
  'trabajo/[id]/mi-trabajo': MyWorkScreen,
  'subir/[campaignId]': SubmitVideoScreen,
  'recorrido/[id]': TourScreen,
};

function renderApp(initialUrl: string) {
  return renderRouter(ROUTES, {
    initialUrl,
    wrapper: ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>,
  });
}

const next = (label = 'Siguiente') => fireEvent.press(screen.getByRole('button', { name: label }));

async function expectStep(counter: string, title: string) {
  expect(await screen.findByText(counter)).toBeOnTheScreen();
  expect(await screen.findByRole('header', { name: title })).toBeOnTheScreen();
}

beforeEach(() => {
  useTourStore.setState({ tour: null });
  useSession.setState({ status: 'signedIn', token: DEMO_TOKEN });
});

describe('Recorridos guiados', () => {
  it('«¿Cuándo me pagan?» desde Ayuda: pasa por Mi trabajo y Mi dinero y vuelve a Ayuda', async () => {
    const app = await renderApp('/ayuda');
    await fireEvent.press(screen.getByRole('button', { name: '¿Cuándo me pagan?' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Ver el recorrido paso a paso' }));

    await expectStep('Recorrido · 1 de 4', 'Contamos tus vistas 7 días');
    expect(app.getPathname()).toBe(`/trabajo/${WARZONE}/mi-trabajo`);
    expect(screen.getByText('¿Cuándo me pagan?', { exact: true })).toBeOnTheScreen();
    // En el primer paso no hay «Paso anterior».
    expect(screen.queryByRole('button', { name: 'Paso anterior' })).toBeNull();

    await next();
    await expectStep('Recorrido · 2 de 4', 'Luego te pagamos');
    expect(app.getPathname()).toBe(`/trabajo/${WARZONE}/mi-trabajo`);

    await next();
    await expectStep('Recorrido · 3 de 4', 'Dinero en camino');
    expect(app.getPathname()).toBe('/mi-dinero');

    await next();
    await expectStep('Recorrido · 4 de 4', 'Retíralo cuando quieras');
    // El mínimo sale de la API (`minPayoutCents`), no del código.
    expect(
      screen.getByText(/^Desde \$10(\.00)? lo mandas a tu PayPal o Binance/),
    ).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Paso anterior' }));
    await expectStep('Recorrido · 3 de 4', 'Dinero en camino');
    await next();
    await expectStep('Recorrido · 4 de 4', 'Retíralo cuando quieras');

    await next('Entendido');
    await waitFor(() => expect(app.getPathname()).toBe('/ayuda'));
    expect(screen.queryByText(/^Recorrido · \d+ de \d+$/)).toBeNull();
    expect(useTourStore.getState().tour).toBeNull();
  });

  it('«Así funciona»: Trabajos, el detalle, Mi trabajo y Mi dinero; «Empezar» lleva a Inicio', async () => {
    const app = await renderApp(tourHref('asi-funciona'));

    await expectStep('Recorrido · 1 de 4', 'Elige un trabajo');
    expect(app.getPathname()).toBe('/trabajos');

    await next();
    await expectStep('Recorrido · 2 de 4', 'Mira cuánto ganarías');
    expect(app.getPathname()).toBe(`/trabajo/${WARZONE}`);

    await next();
    await expectStep('Recorrido · 3 de 4', 'Sube tu video');
    expect(app.getPathname()).toBe(`/trabajo/${WARZONE}/mi-trabajo`);

    await next();
    await expectStep('Recorrido · 4 de 4', 'Cobra tu dinero');
    expect(screen.getByText(/^Cuando tengas \$10(\.00)? o más, toca aquí/)).toBeOnTheScreen();

    await next('Empezar');
    await waitFor(() => expect(app.getPathname()).toBe('/inicio'));
    expect(useTourStore.getState().tour).toBeNull();
  });

  it('«Cómo se hace este trabajo» desde S3: se queda en el detalle con datos del trabajo', async () => {
    const app = await renderApp(`/trabajo/${WARZONE}`);
    await fireEvent.press(
      await screen.findByRole('button', { name: /^Haz el recorrido de este trabajo\. 4 pasos/ }),
    );

    await waitFor(() => expect(useTourStore.getState().tour?.id).toBe('como-se-hace'));
    await expectStep('Recorrido · 1 de 4', 'Qué tienes que hacer');
    expect(app.getPathname()).toBe(`/trabajo/${WARZONE}`);

    await next();
    await expectStep('Recorrido · 2 de 4', 'Cuánto ganas');
    expect(
      screen.getByText(
        'Te pagan $2 por cada 1.000 vistas. Mira aquí cuánto ganarías con tu video.',
      ),
    ).toBeOnTheScreen();

    await next();
    await expectStep('Recorrido · 3 de 4', 'Cumple las 3 reglas');

    await fireEvent.press(screen.getByRole('button', { name: 'Saltar el recorrido' }));
    await waitFor(() => expect(screen.queryByText(/^Recorrido · \d+ de \d+$/)).toBeNull());
    expect(app.getPathname()).toBe(`/trabajo/${WARZONE}`);
  });

  it('«¿Cómo copio el link?»: de Mi trabajo a la hoja de subir, con el número de reglas', async () => {
    const app = await renderApp(tourHref('copiar-link'));

    await expectStep('Recorrido · 1 de 3', 'Primero, copia el link en TikTok');
    await next();
    await expectStep('Recorrido · 2 de 3', 'Toca «Pegar»');
    expect(app.getPathname()).toBe(`/subir/${WARZONE}`);
    await next();
    await expectStep('Recorrido · 3 de 3', 'Envíalo');
    expect(screen.getByText(/^Marca las 3 reglas si tu video las cumple/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Paso anterior' }));
    await expectStep('Recorrido · 2 de 3', 'Toca «Pegar»');
    await fireEvent.press(screen.getByRole('button', { name: 'Paso anterior' }));
    await expectStep('Recorrido · 1 de 3', 'Primero, copia el link en TikTok');
    expect(app.getPathname()).toBe(`/trabajo/${WARZONE}/mi-trabajo`);
  });

  it('«paso» empieza en otro paso (capturas de la vista previa)', async () => {
    const app = await renderApp(tourHref('video-no-aceptado', { paso: 2 }));
    await expectStep('Recorrido · 2 de 3', 'Y aquí, el motivo');
    expect(app.getPathname()).toBe(`/trabajo/${WARZONE}/mi-trabajo`);
  });

  it('un recorrido que no existe lo dice y deja volver', async () => {
    await renderApp('/recorrido/no-existe');
    expect(screen.getByRole('header', { name: 'No encontramos este recorrido' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Volver' })).toBeOnTheScreen();
  });
});

describe('CoachMark', () => {
  const step = (overrides: Partial<CoachMarkStep> = {}): CoachMarkStep => ({
    key: 'test:0',
    targetId: 'no.esta',
    content: () => ({
      tourName: 'Recorrido de prueba',
      title: 'Un paso',
      body: 'Texto del paso.',
      current: 1,
      total: 2,
      nextLabel: 'Siguiente',
    }),
    onNext: () => undefined,
    onSkip: () => undefined,
    ...overrides,
  });

  it('si el elemento no aparece, la burbuja sale igual para poder seguir o saltar', async () => {
    const view = await render(
      <TestProviders>
        <CoachMarkProvider step={step()}>
          <Text>Pantalla</Text>
        </CoachMarkProvider>
      </TestProviders>,
    );
    expect(view.queryByRole('header', { name: 'Un paso' })).toBeNull();
    expect(
      await view.findByRole('header', { name: 'Un paso' }, { timeout: 3000 }),
    ).toBeOnTheScreen();
    expect(view.getByRole('button', { name: 'Saltar el recorrido' })).toBeOnTheScreen();
  });

  it('con un recorrido en marcha, la barra de pestañas queda bajo el velo', async () => {
    const tabs = (active: CoachMarkStep | null) => (
      <TestProviders>
        <CoachMarkProvider step={active}>
          <TabBar
            items={[{ key: 'inicio', label: 'Inicio', icon: () => null }]}
            onSelect={() => undefined}
          />
        </CoachMarkProvider>
      </TestProviders>
    );
    const view = await render(tabs(null));
    // El velo no se lee en voz alta: se busca también entre lo oculto al lector de pantalla.
    const hidden = { includeHiddenElements: true };
    expect(view.queryByTestId('tab-bar-scrim', hidden)).toBeNull();
    await view.rerender(tabs(step()));
    expect(view.getByTestId('tab-bar-scrim', hidden)).toBeTruthy();
  });
});

describe('Textos de los recorridos', () => {
  // Claves que dependen del recorrido: se buscan sin los tipos de i18next.
  const tr = i18n.t.bind(i18n) as unknown as (key: string, options?: object) => string;
  const usesParam = (key: string, name: string) => tr(key, { [name]: '§' }).includes('§');

  it.each(TOUR_IDS)('«%s» tiene nombre, y título y texto en cada paso', (id) => {
    expect(i18n.exists(`recorridos:tours.${id}.name`)).toBe(true);
    for (const step of TOURS[id].steps) {
      const base = `recorridos:tours.${id}.steps.${step.key}`;
      expect(i18n.exists(`${base}.title`)).toBe(true);
      expect(i18n.exists(`${base}.body`)).toBe(true);
      for (const name of step.params ?? []) {
        // Cada dato que da la pantalla sale en el texto…
        expect(usesParam(`${base}.title`, name) || usesParam(`${base}.body`, name)).toBe(true);
        // …y si no llega, hay un texto sin él.
        for (const field of ['title', 'body'] as const) {
          if (usesParam(`${base}.${field}`, name)) {
            expect(i18n.exists(`${base}.${field}Fallback`)).toBe(true);
          }
        }
      }
    }
  });
});
