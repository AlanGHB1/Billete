import { listDialCodes, type Country as ApiCountry, type PayoutMethod } from '@billete/shared';
import { create } from 'zustand';
import { useSession } from '../../lib/session';
import countryNames from '../../../locales/es/countries.json';

export interface Country {
  /** ISO de 2 letras: «VE». */
  code: string;
  /** Nombre en español (`locales/es/countries.json`, ya ordenado alfabéticamente). */
  name: string;
  /** Prefijo internacional: «+58». Sale de libphonenumber (`listDialCodes`), no se escribe a mano. */
  dialCode: string;
  /** Billete ya funciona allí: se puede crear cuenta. Lo dice la API. */
  active: boolean;
  /** Cómo se cobra en ese país (R2f). Vacío si aún no estamos allí. */
  payoutMethods: readonly PayoutMethod[];
  /** Desde cuánto se retira allí, en centavos (R3). `null` si aún no estamos. */
  minPayoutCents: number | null;
}

/**
 * País que se propone antes de escribir el número: el mercado principal (CLAUDE.md §1). Solo
 * elige el prefijo de partida; si está activo o no, lo dice la API.
 */
export const DEFAULT_COUNTRY_CODE = 'VE';

const dialCodes = new Map(listDialCodes().map((c) => [c.code, c.dialCode]));
const names: Readonly<Record<string, string>> = countryNames;

/**
 * Todos los países con prefijo, en orden alfabético (Diego, 11/12: «añade todos los países»), sin
 * activar. Sirven para escribir el número; cuáles están activos lo dice `GET /v1/countries`.
 */
export const ALL_COUNTRIES: readonly Country[] = Object.entries(names).flatMap(([code, name]) => {
  const dialCode = dialCodes.get(code);
  if (!dialCode) return [];
  return [{ code, name, dialCode, active: false, payoutMethods: [], minPayoutCents: null }];
});

export interface CountryCatalog {
  /** Todos, en orden alfabético, con los datos de la API en los activos. */
  all: readonly Country[];
  /** Los activos: primero el mercado principal y luego el resto, en orden alfabético. */
  active: readonly Country[];
  find: (code: string | null | undefined) => Country | undefined;
  /** El país del prefijo de partida (`DEFAULT_COUNTRY_CODE`). */
  defaultCountry: Country;
}

/**
 * Junta la lista local con la de la API. Sin datos de la API (cargando o sin conexión), ningún
 * país está activo: eso no lo decide la app (CLAUDE.md §0.3).
 */
export function buildCatalog(apiCountries: readonly ApiCountry[] | undefined): CountryCatalog {
  const fromApi = new Map((apiCountries ?? []).map((c) => [c.code, c]));
  const all = ALL_COUNTRIES.map((country): Country => {
    const api = fromApi.get(country.code);
    if (!api) return country;
    return {
      ...country,
      active: true,
      payoutMethods: api.payoutMethods,
      minPayoutCents: api.minPayoutCents,
    };
  });
  const byCode = new Map(all.map((c) => [c.code, c]));
  const isDefault = (c: Country) => (c.code === DEFAULT_COUNTRY_CODE ? 1 : 0);
  const active = all.filter((c) => c.active).sort((a, b) => isDefault(b) - isDefault(a));
  return {
    all,
    active,
    find: (code) => (code ? byCode.get(code) : undefined),
    defaultCountry: byCode.get(DEFAULT_COUNTRY_CODE)!,
  };
}

/** Tildes y demás marcas que `normalize('NFD')` separa de la letra (U+0300 a U+036F). */
const ACCENT_MARKS = new RegExp(
  `[${String.fromCharCode(0x300)}-${String.fromCharCode(0x36f)}]`,
  'g',
);

/** Sin tildes ni mayúsculas: «peru» encuentra «Perú». */
function simplify(text: string): string {
  return text.normalize('NFD').replace(ACCENT_MARKS, '').toLowerCase().trim();
}

/** Busca en `countries` por nombre («espa»), por código («ES») o por prefijo («+34» o «34»). */
export function searchCountries(countries: readonly Country[], query: string): readonly Country[] {
  const q = simplify(query);
  if (!q) return countries;
  const digits = q.replace(/^\+/, '');
  const byDial = /^[0-9]+$/.test(digits);
  return countries.filter((c) =>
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

// Al cerrar sesión se olvida el país elegido: quien cree otra cuenta en este teléfono lo elige
// de nuevo. (Al entrar no se borra: R3 lo usa para decir desde cuánto se retira allí.)
useSession.subscribe((state, previous) => {
  if (previous.status === 'signedIn' && state.status === 'signedOut') {
    useCountryChoice.getState().reset();
  }
});
