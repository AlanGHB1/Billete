import { Redirect, useRouter } from 'expo-router';
import { ErrorScreen, OfflineScreen } from '../ui';
import { isWebPreview } from './webPreview';

/** En desarrollo, o en la vista previa web (que se genera como versión publicada). */
const allowed = () => __DEV__ || isWebPreview();

/**
 * SOLO PARA DESARROLLO. X1 y X2 no son rutas (salen cuando una pestaña no tiene nada que
 * enseñar); estas dos páginas las enseñan para la flecha de desarrollador y la vista previa web.
 * Fuera de desarrollo (y de la vista previa web) llevan a la entrada. Se quitan antes de publicar (docs/decisiones.md).
 */
export function OfflinePreview() {
  const router = useRouter();
  if (!allowed()) return <Redirect href="/" />;
  return <OfflineScreen onRetry={() => (router.canGoBack() ? router.back() : undefined)} />;
}

export function ErrorPreview() {
  const router = useRouter();
  if (!allowed()) return <Redirect href="/" />;
  return (
    <ErrorScreen
      onRetry={() => (router.canGoBack() ? router.back() : undefined)}
      onWriteUs={() => router.push('/ayuda/escribenos')}
    />
  );
}
