import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import {
  createPayoutAccount,
  fetchBalance,
  fetchKyc,
  fetchMovements,
  fetchPayout,
  fetchPayoutAccounts,
  fetchPayoutMethods,
  fetchPayouts,
  fetchPendingEarnings,
  requestPayout,
  saveKyc,
} from './api';

/** Claves de caché de Mi dinero (CLAUDE.md §4: centralizadas por funcionalidad). */
export const dineroKeys = {
  all: ['dinero'] as const,
  balance: () => [...dineroKeys.all, 'balance'] as const,
  movements: () => [...dineroKeys.all, 'movements'] as const,
  pendingEarnings: () => [...dineroKeys.all, 'pending-earnings'] as const,
  kyc: () => [...dineroKeys.all, 'kyc'] as const,
  methods: () => [...dineroKeys.all, 'payout-methods'] as const,
  accounts: () => [...dineroKeys.all, 'payout-accounts'] as const,
  payouts: () => [...dineroKeys.all, 'payouts'] as const,
  payout: (id: string) => [...dineroKeys.payouts(), id] as const,
};

/** Cada cuánto se mira otra vez algo que está cambiando (un retiro en camino). */
const LIVE_REFRESH_MS = 60_000;

/** Con un retiro en camino, Mi dinero se pone al día sola mientras está en pantalla. */
export const useBalance = () =>
  useQuery({
    queryKey: dineroKeys.balance(),
    queryFn: fetchBalance,
    refetchInterval: (query) =>
      query.state.data?.notice === 'payout_in_flight' ? LIVE_REFRESH_MS : false,
  });

export const useMovements = () =>
  useInfiniteQuery({
    queryKey: dineroKeys.movements(),
    queryFn: ({ pageParam }) => fetchMovements(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });

export const usePendingEarnings = () =>
  useQuery({ queryKey: dineroKeys.pendingEarnings(), queryFn: fetchPendingEarnings });

export const useKyc = () => useQuery({ queryKey: dineroKeys.kyc(), queryFn: fetchKyc });

export const usePayoutMethods = () =>
  useQuery({ queryKey: dineroKeys.methods(), queryFn: fetchPayoutMethods });

export const usePayoutAccounts = () =>
  useQuery({ queryKey: dineroKeys.accounts(), queryFn: fetchPayoutAccounts });

/** Los retiros de la persona, del más nuevo al más viejo (S6b «Tus retiros»). */
export const usePayouts = () => useQuery({ queryKey: dineroKeys.payouts(), queryFn: fetchPayouts });

export const usePayout = (id: string | null | undefined) =>
  useQuery({
    queryKey: dineroKeys.payout(id ?? ''),
    queryFn: () => fetchPayout(id ?? ''),
    enabled: Boolean(id),
    // «Tu retiro va en camino»: se pone al día sola hasta que llega o falla.
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'requested' || status === 'processing' ? LIVE_REFRESH_MS : false;
    },
  });

/** Lo que cambia con un retiro: saldo, movimientos y retiros (y el aviso de arriba). */
function invalidateMoney(client: QueryClient) {
  return Promise.all([
    client.invalidateQueries({ queryKey: dineroKeys.balance() }),
    client.invalidateQueries({ queryKey: dineroKeys.movements() }),
    client.invalidateQueries({ queryKey: dineroKeys.payouts() }),
  ]);
}

export function useSaveKyc() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: saveKyc,
    onSuccess: (kyc) => client.setQueryData(dineroKeys.kyc(), kyc),
  });
}

export function useCreatePayoutAccount() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: createPayoutAccount,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: dineroKeys.accounts() }),
        client.invalidateQueries({ queryKey: dineroKeys.balance() }),
      ]),
  });
}

export function useRequestPayout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: requestPayout,
    onSuccess: (payout) => {
      // S5c lo muestra en seguida; `payouts()` también lo invalida, porque el GET ya puede
      // estar en `processing`.
      client.setQueryData(dineroKeys.payout(payout.id), payout);
      return invalidateMoney(client);
    },
  });
}

/** Tras un error de saldo o de mínimo, se vuelve a pedir lo que la pantalla muestra. */
export function useRefreshWithdrawData() {
  const client = useQueryClient();
  return () =>
    Promise.all([
      client.invalidateQueries({ queryKey: dineroKeys.balance() }),
      client.invalidateQueries({ queryKey: dineroKeys.methods() }),
      client.invalidateQueries({ queryKey: dineroKeys.kyc() }),
    ]);
}
