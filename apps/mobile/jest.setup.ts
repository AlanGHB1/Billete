import { beforeEach, jest } from '@jest/globals';
import { resetDemo } from './src/lib/demo';
import { useSession } from './src/lib/session';

// Zonas seguras en cero: en los tests no hay muesca ni barra de gestos.
jest.mock(
  'react-native-safe-area-context',
  () =>
    jest.requireActual<{ default: unknown }>('react-native-safe-area-context/jest/mock').default,
);

// Almacén cifrado en memoria: en los tests no hay llavero del teléfono.
jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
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

// Cada test empieza sin sesión y con la foto de demo original.
beforeEach(() => {
  useSession.setState({ status: 'signedOut', token: null });
  resetDemo();
});
