import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import catalogo from '../../locales/es/catalogo.json';
import common from '../../locales/es/common.json';
import dinero from '../../locales/es/dinero.json';
import errors from '../../locales/es/errors.json';
import ayuda from '../../locales/es/ayuda.json';
import notifications from '../../locales/es/notifications.json';
import onboarding from '../../locales/es/onboarding.json';
import perfil from '../../locales/es/perfil.json';
import publicar from '../../locales/es/publicar.json';
import recorridos from '../../locales/es/recorridos.json';
import trabajos from '../../locales/es/trabajos.json';

/**
 * Textos de la app (CLAUDE.md §12): ningún texto de UI va escrito en un componente.
 * Por ahora solo español. Cuando haya otro idioma, se elige con expo-localization.
 */
export const defaultNS = 'common';
export const resources = {
  es: {
    common,
    catalogo,
    dinero,
    errors,
    notifications,
    onboarding,
    trabajos,
    perfil,
    ayuda,
    publicar,
    recorridos,
  },
} as const;

void i18n.use(initReactI18next).init({
  resources,
  lng: 'es',
  fallbackLng: 'es',
  defaultNS,
  // React ya escapa el texto.
  interpolation: { escapeValue: false },
  // Los textos vienen en el paquete: se carga de inmediato, sin esperar.
  initAsync: false,
});

export default i18n;
