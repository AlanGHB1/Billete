import { jest } from '@jest/globals';

// Zonas seguras en cero: en los tests no hay muesca ni barra de gestos.
jest.mock(
  'react-native-safe-area-context',
  () =>
    jest.requireActual<{ default: unknown }>('react-native-safe-area-context/jest/mock').default,
);
