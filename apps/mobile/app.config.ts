import type { ExpoConfig } from 'expo/config';

/**
 * Configuración de Expo. Por ahora la app se prueba con **Expo Go** (docs/decisiones.md,
 * 2026-12-08). Los identificadores de las tiendas (`ios.bundleIdentifier`,
 * `android.package`) se definen antes de la primera build con EAS: no se pueden cambiar después.
 */
const config: ExpoConfig = {
  name: 'Billete',
  slug: 'billete',
  version: '0.1.0',
  // Esquema para abrir la app desde un enlace (billete://…). Los universal links llegan después.
  scheme: 'billete',
  // Sigue el modo claro u oscuro del teléfono.
  userInterfaceStyle: 'automatic',
  // Solo en vertical, como el diseño: los videos que se hacen también son verticales.
  orientation: 'portrait',
  plugins: ['expo-router', 'expo-status-bar', 'expo-secure-store'],
};

export default config;
