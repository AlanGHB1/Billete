import { listDialCodes } from '@billete/shared';
import { create } from 'zustand';
import countryNames from '../../../locales/es/countries.json';

export interface Country {
  /** ISO de 2 letras: «VE». */
  code: string;
  /** Nombre en español (`locales/es/countries.json`, ya ordenado alfabéticamente). */
  name: string;
  /** Prefijo internacional: «+58». Sale de libphonenumber (`listDialCodes`), no se escribe a mano. */
  dialCode: string;
  /** Billete ya funciona allí: se puede crear cuenta. */
  active: boolean;
  /** Cómo se cobra en ese país (R2f). Vacío si aún no estamos allí. */
  payoutMethods: readonly string[];
}

/**
 * Países activos en el lanzamiento (CLAUDE.md §12), copiados del seed base
 * (`packages/db/seeds/base.ts`: VE con PayPal y Binance, EE. UU. solo con PayPal).
 * El orden es el de la hoja de países: primero el mercado principal.
 *
 * Provisional: en la tarea 6 esta lista la da la API (`GET /v1/countries`), que es quien decide.
 */
const ACTIVE_PAYOUTS: Readonly<Record<string, readonly string[]>> = {
  VE: ['PayPal', 'Binance'],
  US: ['PayPal'],
};

const dialCodes = new Map(listDialCodes().map((c) => [c.code, c.dialCode]));
const names: Readonly<Record<string, string>> = countryNames;

/**
 * Todos los países con prefijo, en orden alfabético (Diego, 11/12: «añade todos los países»).
 * Que un país esté aquí solo sirve para escribir el número: crear cuenta exige `active`.
 */
export const ALL_COUNTRIES: readonly Country[] = Object.entries(names).flatMap(([code, name]) => {
  const dialCode = dialCodes.get(code);
  if (!dialCode) return [];
  const payoutMethods = ACTIVE_PAYOUTS[code];
  return [
    {
      code,
      name,
      dialCode,
      active: payoutMethods !== undefined,
      payoutMethods: payoutMethods ?? [],
    },
  ];
});

const byCode = new Map(ALL_COUNTRIES.map((c) => [c.code, c]));

export function findCountry(code: string | null | undefined): Country | undefined {
  return code ? byCode.get(code) : undefined;
}

/** Los activos, en el orden de `ACTIVE_PAYOUTS`. */
export const ACTIVE_COUNTRIES: readonly Country[] = Object.keys(ACTIVE_PAYOUTS).flatMap((code) => {
  const country = byCode.get(code);
  return country ? [country] : [];
});

/** País que se propone antes de escribir el número: el mercado principal. */
export const DEFAULT_COUNTRY = ACTIVE_COUNTRIES[0]!;

/** Tildes y demás marcas que `normalize('NFD')` separa de la letra (U+0300 a U+036F). */
const ACCENT_MARKS = new RegExp(
  `[${String.fromCharCode(0x300)}-${String.fromCharCode(0x36f)}]`,
  'g',
);

/** Sin tildes ni mayúsculas: «peru» encuentra «Perú». */
function simplify(text: string): string {
  return text.normalize('NFD').replace(ACCENT_MARKS, '').toLowerCase().trim();
}

/** Busca por nombre («espa»), por código («ES») o por prefijo («+34» o «34»). */
export function searchCountries(query: string): readonly Country[] {
  const q = simplify(query);
  if (!q) return ALL_COUNTRIES;
  const digits = q.replace(/^\+/, '');
  const byDial = /^[0-9]+$/.test(digits);
  return ALL_COUNTRIES.filter((c) =>
    byDial
      ? c.dialCode.slice(1).startsWith(digits)
      : simplify(c.name).includes(q) || c.code.toLowerCase() === q,
  );
}

interface CountryChoiceState {
  /** País que la persona confirmó («Sí, vivo aquí») o eligió en R2f. `null`: aún no eligió. */
  confirmed: string | null;
  confirm: (code: string) => void;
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
