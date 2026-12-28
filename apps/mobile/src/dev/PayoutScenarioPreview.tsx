import { useQueryClient } from '@tanstack/react-query';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { isDemoMode } from '../lib/config';
import { setDemoScenario, type DemoScenario } from '../lib/demo';
import { isWebPreview } from './webPreview';

/** En modo demo y en desarrollo, o en la vista previa web (que se genera como versión publicada). */
const allowed = () => isDemoMode() && (__DEV__ || isWebPreview());

/**
 * SOLO PARA DESARROLLO. S5·→ «Retiro en camino» y S5·! «Tu retiro no llegó» son Mi dinero con
 * el retiro en ese estado (como en el mapa); en la foto de demo el de María ya llegó. Estas
 * páginas ponen su escenario (las respuestas reales de la API con el proveedor falso en camino o
 * fallando) y abren Mi dinero. La flecha de desarrollador quita el escenario al ir a otra
 * pantalla. Se quitan antes de publicar, con el resto de `src/dev/` y `app/dev/`.
 */
function ScenarioPreview({ scenario }: { scenario: DemoScenario }) {
  const client = useQueryClient();
  // El escenario se pone una sola vez, al dibujar, antes de abrir Mi dinero (no es estado de React).
  useState(() => {
    if (allowed()) setDemoScenario(scenario);
    return scenario;
  });
  // Las pantallas que ya tenían la foto normal la vuelven a pedir.
  useEffect(() => {
    if (allowed()) void client.invalidateQueries();
  }, [client]);

  if (!allowed()) return <Redirect href="/" />;
  return <Redirect href="/mi-dinero" />;
}

export function PayoutInFlightPreview() {
  return <ScenarioPreview scenario="payout_in_flight" />;
}

export function PayoutFailedPreview() {
  return <ScenarioPreview scenario="payout_failed" />;
}
