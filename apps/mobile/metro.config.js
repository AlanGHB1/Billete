const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

// Expo ya configura Metro para el monorepo (pnpm y paquetes de packages/).
const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, {
  input: './global.css',
  configPath: './tailwind.config.js',
  // 1rem = 16 pt, como Tailwind en la web. NativeWind usa 14 por defecto, y entonces
  // `min-h-11` daría 38,5 en vez de 44 (área táctil mínima) y todo el espaciado quedaría chico.
  inlineRem: 16,
});
