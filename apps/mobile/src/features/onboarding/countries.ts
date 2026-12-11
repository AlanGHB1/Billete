import { create } from 'zustand';

export interface ActiveCountry {
  /** ISO de 2 letras: «VE». El nombre sale de `onboarding:countries.<code>`. */
  code: 'VE' | 'US';
  dialCode: string;
  /** Cómo se cobra en ese país (R2f). */
  payoutMethods: readonly string[];
}

/**
 * Países activos en el lanzamiento (CLAUDE.md §12), copiados del seed base
 * (`packages/db/seeds/base.ts`: VE con PayPal y Binance, EE. UU. solo con PayPal).
 *
 * Provisional: en la tarea 6 esta lista la da la API (`GET /v1/countries`), que es quien decide.
 */
export const ACTIVE_COUNTRIES: readonly ActiveCountry[] = [
  { code: 'VE', dialCode: '+58', payoutMethods: ['PayPal', 'Binance'] },
  { code: 'US', dialCode: '+1', payoutMethods: ['PayPal'] },
];

/** País que se propone antes de escribir el número: el mercado principal. */
export const DEFAULT_COUNTRY = ACTIVE_COUNTRIES[0]!;

export function findActiveCountry(code: string | undefined): ActiveCountry | undefined {
  return ACTIVE_COUNTRIES.find((country) => country.code === code);
}

interface CountryChoiceState {
  /** País que la persona confirmó («Sí, vivo aquí») o eligió en R2f. `null`: aún no confirmó. */
  confirmed: ActiveCountry['code'] | null;
  confirm: (code: ActiveCountry['code']) => void;
  reset: () => void;
}

/**
 * El país elegido se comparte entre Crear cuenta (R2) y la hoja de país (R2f), que son dos
 * pantallas distintas. Es estado de interfaz: vive solo mientras la app está abierta.
 */
export const useCountryChoice = create<CountryChoiceState>((set) => ({
  confirmed: null,
  confirm: (code) => set({ confirmed: code }),
  reset: () => set({ confirmed: null }),
}));
