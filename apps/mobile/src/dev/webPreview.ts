import { Platform } from 'react-native';
import { isDemoMode } from '../lib/config';
import { DEMO_TOKEN, useSession } from '../lib/session';

/**
 * SOLO PARA DESARROLLO. Vista previa de pantallas en el navegador (capturas para Diego junto al
 * mapa). Con `?sesion=maria` la pantalla se abre con la sesión demo de María; con
 * `?sesion=invitado`, sin sesión. Solo actúa en la web y en modo demo (sin API): en el teléfono o
 * con una API de verdad no hace nada. Se quita antes de publicar, con el resto de `src/dev/`.
 */
export function applyPreviewSession(): void {
  if (Platform.OS !== 'web' || !isDemoMode() || typeof window === 'undefined') return;
  const session = new URLSearchParams(window.location.search).get('sesion');
  if (session === 'maria') useSession.setState({ status: 'signedIn', token: DEMO_TOKEN });
  if (session === 'invitado') useSession.setState({ status: 'signedOut', token: null });
}
