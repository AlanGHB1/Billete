import { isApiError } from '../lib/api';
import { useConnection } from '../lib/network';
import { ErrorScreen, OfflineScreen, type FullScreenStateProps } from './FullScreenState';

export interface LoadFailureScreenProps extends FullScreenStateProps {
  /** El error de lo principal de la pantalla. */
  error: unknown;
  /** «Si sigue pasando, escríbenos» (solo en X2). */
  onWriteUs?: () => void;
}

/**
 * Lo principal de una pestaña no cargó y no hay nada guardado que enseñar (Diego, 28/12: «cuando
 * no hay nada que enseñar»): sin conexión, X1; cualquier otro error, X2. Si solo falla un bloque,
 * cada pantalla sigue con su aviso pequeño.
 */
export function LoadFailureScreen({ error, onWriteUs, ...props }: LoadFailureScreenProps) {
  const { offline } = useConnection();
  return offline || isApiError(error, 'OFFLINE') ? (
    <OfflineScreen {...props} />
  ) : (
    <ErrorScreen {...props} onWriteUs={onWriteUs} />
  );
}
