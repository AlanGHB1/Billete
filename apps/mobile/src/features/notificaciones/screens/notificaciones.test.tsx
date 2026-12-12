import '../../../lib/i18n';
import { describe, expect, it } from '@jest/globals';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { readDemo, setDemoResponse } from '../../../lib/demo';
import { NOTIFICACIONES_PATHS } from '../demo';
import { notificationOf, pageOf, renderNotificaciones } from './test-routes';

const unreadInDemo = () =>
  (readDemo(NOTIFICACIONES_PATHS.unreadCount, { guest: false }) as { unreadCount: number })
    .unreadCount;

/** «Te pagamos $12.40» de la foto de María (sin leer). */
const PAID_ID = '00000000-0000-7000-8000-000000000023';

const readAtInDemo = (id: string) =>
  (
    readDemo(NOTIFICACIONES_PATHS.list, { guest: false }) as {
      items: { id: string; readAt: string | null }[];
    }
  ).items.find((item) => item.id === id)?.readAt ?? null;

describe('S8 · Notificaciones', () => {
  it('con la foto de María: «Nuevos» y «Antes», cada una con su texto', async () => {
    await renderNotificaciones('/notificaciones');

    expect(screen.getByRole('header', { name: 'Notificaciones' })).toBeOnTheScreen();
    expect(screen.getByText('Lo que pasa con tus videos y tu dinero.')).toBeOnTheScreen();
    expect(await screen.findByRole('header', { name: 'Nuevos' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Antes' })).toBeOnTheScreen();

    // Las nuevas dicen «Nueva» al lector de pantalla (el punto es solo dibujo).
    const fresh = screen.getAllByRole('button', { name: /^Nueva\./ });
    expect(fresh).toHaveLength(2);
    expect(
      screen.getByRole('button', { name: /^Nueva\. Te pagamos \$12\.40\. Ya está en Mi dinero\./ }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', {
        name: /^Nueva\. Tu video fue aceptado\. Streamer de Warzone · ya está contando vistas\./,
      }),
    ).toBeOnTheScreen();

    // Las de antes, sin «Nueva».
    expect(screen.getByRole('button', { name: /^Carlos te respondió\./ })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Un video no se aceptó\./ })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Te pagamos \$3\.90\./ })).toBeOnTheScreen();

    // «Notificaciones», nunca «Avisos» (CLAUDE.md §5). Sin más páginas, sin «Ver más».
    expect(screen.queryByText(/Avisos/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Ver más notificaciones' })).toBeNull();
  });

  it('mientras carga, un esqueleto que el lector de pantalla anuncia', async () => {
    await renderNotificaciones('/notificaciones');
    expect(screen.getByLabelText('Cargando tus notificaciones…')).toBeOnTheScreen();
    expect(await screen.findByRole('header', { name: 'Nuevos' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Cargando tus notificaciones…')).toBeNull();
  });

  it('tocar una nueva la marca como leída y abre su pantalla', async () => {
    const app = await renderNotificaciones('/notificaciones');
    expect(unreadInDemo()).toBe(2);

    await fireEvent.press(
      await screen.findByRole('button', { name: /^Nueva\. Te pagamos \$12\.40/ }),
    );

    await waitFor(() => expect(app.getPathname()).toBe('/mi-dinero'));
    expect(screen.getByText('Pantalla de Mi dinero')).toBeOnTheScreen();
    // La API (aquí la demo) la guardó como leída.
    await waitFor(() => expect(readAtInDemo(PAID_ID)).not.toBeNull());
  });

  it('una ya leída también abre su pantalla', async () => {
    const app = await renderNotificaciones('/notificaciones');
    await fireEvent.press(await screen.findByRole('button', { name: /^Carlos te respondió\./ }));
    await waitFor(() =>
      expect(app.getPathname()).toBe('/trabajo/00000000-0000-7000-8000-000000000001/chat'),
    );
  });

  it('un enlace que no es de la app se ignora: solo se marca como leída', async () => {
    const outside = notificationOf({
      type: 'news',
      params: {},
      deepLink: 'https://otra.web/premio',
    });
    const oldOutside = notificationOf({
      type: 'news',
      params: {},
      isNew: false,
      deepLink: '//otra.web',
    });
    setDemoResponse(NOTIFICACIONES_PATHS.list, pageOf([outside, oldOutside]));
    setDemoResponse(NOTIFICACIONES_PATHS.unreadCount, { unreadCount: 1 });
    const app = await renderNotificaciones('/notificaciones');

    await fireEvent.press(
      await screen.findByRole('button', { name: /^Nueva\. Novedades de Billete\./ }),
    );

    // Se queda en S8 y la notificación pasa a «Antes».
    await waitFor(() => expect(screen.queryByRole('header', { name: 'Nuevos' })).toBeNull());
    expect(app.getPathname()).toBe('/notificaciones');
    await waitFor(() => expect(unreadInDemo()).toBe(0));
    // Ya leídas y sin enlace válido: no son botones (no harían nada).
    expect(screen.queryByRole('button', { name: /Novedades de Billete/ })).toBeNull();
    expect(screen.getAllByLabelText(/^Novedades de Billete\./)).toHaveLength(2);
  });

  it('un tipo que esta versión no conoce muestra un texto genérico', async () => {
    setDemoResponse(
      NOTIFICACIONES_PATHS.list,
      pageOf([notificationOf({ type: 'tipo_del_futuro', params: {}, deepLink: null })]),
    );
    await renderNotificaciones('/notificaciones');
    expect(
      await screen.findByRole('button', {
        name: /^Nueva\. Tienes una notificación nueva\. Actualiza Billete para verla completa\./,
      }),
    ).toBeOnTheScreen();
  });

  it('textos con el monto y el método: «Tu dinero llegó a PayPal»', async () => {
    setDemoResponse(
      NOTIFICACIONES_PATHS.list,
      pageOf([
        notificationOf({
          type: 'payout_completed',
          params: { amountCents: 2000, method: 'paypal' },
          deepLink: '/mi-dinero',
          isNew: false,
        }),
        notificationOf({
          type: 'access_approved',
          params: { campaignTitle: 'Marca de moda' },
          deepLink: '/trabajo/00000000-0000-7000-8000-000000000001',
          isNew: false,
        }),
      ]),
    );
    await renderNotificaciones('/notificaciones');
    expect(await screen.findByText('Tu dinero llegó a PayPal')).toBeOnTheScreen();
    expect(screen.getByText('$20.00')).toBeOnTheScreen();
    expect(screen.getByText('Marca de moda te aceptó')).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Nuevos' })).toBeNull();
  });

  it('vacío: lo dice y no muestra secciones', async () => {
    setDemoResponse(NOTIFICACIONES_PATHS.list, pageOf([]));
    await renderNotificaciones('/notificaciones');
    expect(await screen.findByText('Todavía no tienes notificaciones')).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Nuevos' })).toBeNull();
    expect(screen.queryByRole('header', { name: 'Antes' })).toBeNull();
  });

  it('si no carga, lo dice con texto y deja reintentar', async () => {
    setDemoResponse(NOTIFICACIONES_PATHS.list, { roto: true });
    await renderNotificaciones('/notificaciones');
    expect(await screen.findByText('No pudimos cargar tus notificaciones')).toBeOnTheScreen();
    // Qué pasó, con texto (no solo el color rojo).
    expect(screen.getByText('Algo salió mal. Inténtalo otra vez.')).toBeOnTheScreen();

    setDemoResponse(NOTIFICACIONES_PATHS.list, pageOf([notificationOf()]));
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('header', { name: 'Nuevos' })).toBeOnTheScreen();
    expect(screen.queryByText('No pudimos cargar tus notificaciones')).toBeNull();
  });

  it('«Ver más notificaciones» trae la página siguiente', async () => {
    setDemoResponse(
      NOTIFICACIONES_PATHS.list,
      pageOf([notificationOf({ isNew: false })], 'pagina-2'),
    );
    setDemoResponse(
      `${NOTIFICACIONES_PATHS.list}?limit=20&cursor=pagina-2`,
      pageOf([
        notificationOf({
          type: 'submission_paid',
          params: { amountCents: 390, campaignTitle: 'Podcast Negocios Locales' },
          deepLink: '/mi-dinero',
          isNew: false,
        }),
      ]),
    );
    await renderNotificaciones('/notificaciones');
    await fireEvent.press(await screen.findByRole('button', { name: 'Ver más notificaciones' }));
    expect(await screen.findByText('Te pagamos $3.90')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Ver más notificaciones' })).toBeNull();
  });

  it('«Ajustes» abre Perfil › Notificaciones', async () => {
    const app = await renderNotificaciones('/notificaciones');
    await screen.findByRole('header', { name: 'Nuevos' });
    await fireEvent.press(screen.getByRole('button', { name: 'Ajustes de notificaciones' }));
    await waitFor(() => expect(app.getPathname()).toBe('/perfil/notificaciones'));
  });

  it('al salir, las que quedaban nuevas se marcan como leídas', async () => {
    const app = await renderNotificaciones('/notificaciones');
    await screen.findByRole('header', { name: 'Nuevos' });
    expect(unreadInDemo()).toBe(2);

    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
    await waitFor(() => expect(app.getPathname()).toBe('/inicio'));
    await waitFor(() => expect(unreadInDemo()).toBe(0));
  });
});
