import NetInfo, { useNetInfo } from '@react-native-community/netinfo';
import { QueryClientContext } from '@tanstack/react-query';
import { useCallback, useContext } from 'react';

/**
 * Conexión del teléfono (X1–X3). `@react-native-community/netinfo` viene en Expo Go.
 *
 * Sin conexión = no hay red, o hay red pero no llega a internet (wifi sin datos, algo común con
 * señal irregular). Mientras el teléfono no lo sabe (`null`), se da por conectado para no
 * asustar a nadie al abrir.
 */
export function useConnection() {
  const { isConnected, isInternetReachable } = useNetInfo();
  // Sin proveedor de datos (algunos tests) «Reintentar» solo vuelve a mirar la conexión.
  const client = useContext(QueryClientContext);
  const offline = isConnected === false || isInternetReachable === false;

  const retry = useCallback(() => {
    void NetInfo.refresh();
    void client?.refetchQueries({ type: 'active' });
  }, [client]);

  return { offline, retry };
}
