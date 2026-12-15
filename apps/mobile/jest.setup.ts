import { beforeEach, jest } from '@jest/globals';
import { useSessionStore } from './src/features/auth';
import { resetApiMock } from './src/test-api';

// Zonas seguras en cero: en los tests no hay muesca ni barra de gestos.
jest.mock(
  'react-native-safe-area-context',
  () =>
    jest.requireActual<{ default: unknown }>('react-native-safe-area-context/jest/mock').default,
);

// El almacenamiento seguro del teléfono, en memoria.
jest.mock('expo-secure-store', () => {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItemAsync: (key: string, value: string) => {
      items.set(key, value);
      return Promise.resolve();
    },
    deleteItemAsync: (key: string) => {
      items.delete(key);
      return Promise.resolve();
    },
  };
});

beforeEach(async () => {
  // Cada test empieza sin sesión y con la API de prueba recién puesta.
  await useSessionStore.getState().signOut();
  resetApiMock();
});
