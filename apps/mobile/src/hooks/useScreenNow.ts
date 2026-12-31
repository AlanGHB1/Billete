import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

/**
 * «Ahora» para textos como «hoy», «ayer» o «hace 2 días». Se pone al día cada vez que la pantalla
 * vuelve a verse y cada vez que llegan datos nuevos (`dataUpdatedAt` de TanStack Query): una
 * pestaña abierta desde ayer no sigue diciendo «hoy».
 */
export function useScreenNow(dataUpdatedAt = 0): Date {
  const [focusedAt, setFocusedAt] = useState(() => Date.now());
  useFocusEffect(
    useCallback(() => {
      setFocusedAt(Date.now());
    }, []),
  );
  return useMemo(() => new Date(Math.max(focusedAt, dataUpdatedAt)), [focusedAt, dataUpdatedAt]);
}
