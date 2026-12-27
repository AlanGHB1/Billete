import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { fetchActiveCountries } from './api';
import { buildCatalog } from './countries';

export const onboardingKeys = {
  all: ['onboarding'] as const,
  countries: () => [...onboardingKeys.all, 'countries'] as const,
};

/**
 * Todos los países para escribir el número, con los activos según la API (idea de Alan).
 * `status` dice si la lista de activos ya llegó: mientras carga o si falló, ningún país está
 * activo, porque eso no lo decide la app (CLAUDE.md §0.3).
 */
export function useCountryCatalog() {
  const query = useQuery({
    queryKey: onboardingKeys.countries(),
    queryFn: fetchActiveCountries,
    // La lista cambia poco (la API la deja guardar 5 minutos).
    staleTime: 5 * 60_000,
  });
  const catalog = useMemo(() => buildCatalog(query.data), [query.data]);
  return { ...catalog, status: query.status, retry: () => void query.refetch() };
}
