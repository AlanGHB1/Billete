import { formatMoney, type FormatMoneyOptions } from '@billete/shared';
import { Text, type TextProps } from './Text';

export interface MoneyTextProps extends Omit<TextProps, 'children' | 'tone'> {
  /** Monto en **centavos enteros**, como lo devuelve la API. La app no hace cuentas. */
  cents: number;
  sign?: FormatMoneyOptions['sign'];
  /** Verde (`money`) para lo ganado: «+$12.40». El saldo y lo que sale van en el color del texto. */
  tone?: 'money' | 'default';
}

/** Monto con el formato del mapa (`$22.50`, `+$4.20`, `−$20.00`), siempre con `formatMoney`. */
export function MoneyText({
  cents,
  sign = 'auto',
  tone = 'default',
  variant = 'amount',
  ...props
}: MoneyTextProps) {
  return (
    <Text variant={variant} tone={tone} {...props}>
      {formatMoney(cents, { sign })}
    </Text>
  );
}
