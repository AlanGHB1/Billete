import type { NextConfig } from 'next';

const config: NextConfig = {
  // Los paquetes internos exportan TypeScript fuente (sin build): Next los compila.
  transpilePackages: ['@billete/shared', '@billete/ui-tokens'],
  poweredByHeader: false,
  reactStrictMode: true,
  typedRoutes: true,
};

export default config;
