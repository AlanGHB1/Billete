import { beforeEach, jest } from '@jest/globals';
import * as SecureStore from 'expo-secure-store';
import { resetDemo } from './src/lib/demo';
import { useSession } from './src/lib/session';

// Zonas seguras en cero: en los tests no hay muesca ni barra de gestos.
jest.mock(
  'react-native-safe-area-context',
  () =>
    jest.requireActual<{ default: unknown }>('react-native-safe-area-context/jest/mock').default,
);

// Estado de la conexión: el simulado de la librería (con conexión). Cada test puede cambiarlo.
jest.mock('@react-native-community/netinfo', () =>
  jest.requireActual('@react-native-community/netinfo/jest/netinfo-mock.js'),
);

// Caché guardada en el teléfono (AsyncStorage): en memoria, la simulada de la librería.
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Almacén cifrado en memoria: en los tests no hay llavero del teléfono.
jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    getItemAsync: (key: string) => Promise.resolve(store.get(key) ?? null),
    setItemAsync: (key: string, value: string) => {
      store.set(key, value);
      return Promise.resolve();
    },
    deleteItemAsync: (key: string) => {
      store.delete(key);
      return Promise.resolve();
    },
  };
});

// Cada test empieza sin sesión, sin preferencias guardadas y con la foto de demo original.
beforeEach(async () => {
  useSession.setState({ status: 'signedOut', token: null });
  resetDemo();
  await SecureStore.deleteItemAsync('billete.theme');
  await SecureStore.deleteItemAsync('billete.fontScale');
});
