import type { defaultNS, resources } from './i18n';

// Claves de texto con tipos: `t('sample.walletTitle')` falla en el typecheck si la clave no existe.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof defaultNS;
    resources: (typeof resources)['es'];
  }
}
