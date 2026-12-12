import type { ReactNode } from 'react';
import { View } from 'react-native';
import { MoneyText } from './MoneyText';
import { PastelGradient } from './PastelGradient';
import { Skeleton } from './Skeleton';
import { Text } from './Text';

export interface WalletCardProps {
  title: string;
  /** Marca arriba a la derecha («BILLETE»). Decorativa. */
  brand?: string;
  /** Etiqueta sobre el monto: «Tu dinero». */
  label: string;
  /**
   * Saldo disponible en centavos, tal como lo devuelve la API. Sin él (cargando o sin datos) se
   * muestra un bloque gris en su sitio: nunca un monto inventado.
   */
  amountCents?: number;
  /** Debajo del monto: fichas («+$4.20 esta semana», «$10.20 en camino»). */
  children?: ReactNode;
}

/** Tarjeta Billetera de Inicio (S1) y Mi dinero (S5). */
export function WalletCard({ title, brand, label, amountCents, children }: WalletCardProps) {
  return (
    <View className="gap-8 overflow-hidden rounded-card bg-card-base p-6">
      <PastelGradient />
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <Text variant="headline">{title}</Text>
        {brand ? (
          <Text
            variant="footnote"
            className="font-bold tracking-widest"
            accessibilityElementsHidden
            importantForAccessibility="no"
          >
            {brand}
          </Text>
        ) : null}
      </View>
      <View className="gap-2">
        <View>
          <Text variant="footnote" tone="secondary">
            {label}
          </Text>
          {amountCents === undefined ? (
            <Skeleton className="my-2 h-10 w-40 rounded-field" />
          ) : (
            <MoneyText cents={amountCents} variant="display" />
          )}
        </View>
        {children ? <View className="flex-row flex-wrap gap-2">{children}</View> : null}
      </View>
    </View>
  );
}
