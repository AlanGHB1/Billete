import { cssVariables } from '@billete/ui-tokens';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import common from '../../locales/es/common.json';
import './globals.css';

export const metadata: Metadata = {
  title: common.appTitle,
  // El panel es interno: que ningún buscador lo indexe.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <head>
        {/* Variables de color de los dos modos, generadas desde los tokens (sin hex sueltos). */}
        <style dangerouslySetInnerHTML={{ __html: cssVariables() }} />
      </head>
      <body className="min-h-screen bg-bg text-text antialiased">{children}</body>
    </html>
  );
}
