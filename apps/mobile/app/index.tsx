import { Redirect } from 'expo-router';

// Provisional: hasta la fase 2 (Bienvenida, R1), la app abre en el catálogo de diseño.
export default function Index() {
  return <Redirect href="/catalogo" />;
}
