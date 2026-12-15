// Tipos globales de Expo (imágenes, process.env.EXPO_PUBLIC_*…). Expo también crea
// expo-env.d.ts al arrancar, pero ese no se versiona: este sí, para el typecheck del CI.
/// <reference types="expo/types" />

// Imágenes importadas con `import foto from './foto.png'`: Metro las convierte en un id numérico
// que entiende <Image source>. Expo 58 ya no trae esta declaración.
declare module '*.png' {
  const asset: number;
  export default asset;
}
