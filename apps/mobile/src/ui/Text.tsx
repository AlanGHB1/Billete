import type { TypographyToken } from '@billete/ui-tokens';
import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';
import { useScaledType } from '../theme';
import { cx } from './cx';

/** Color del texto. Cada uno tiene una función fija (CLAUDE.md §5): `money` es solo para dinero. */
export type TextTone =
  | 'default'
  | 'secondary'
  | 'link'
  | 'money'
  | 'pending'
  | 'danger'
  | 'onAction'
  | 'onDanger'
  /** Sobre un fondo del color del texto (aviso «Sin conexión»): el color del fondo. */
  | 'inverse';

// Clases escritas completas para que Tailwind las encuentre.
const VARIANT_CLASS: Record<TypographyToken, string> = {
  display: 'text-display',
  largeTitle: 'text-large-title',
  title1: 'text-title-1',
  title2: 'text-title-2',
  title3: 'text-title-3',
  button: 'text-button',
  amount: 'text-amount',
  headline: 'text-headline',
  body: 'text-body',
  callout: 'text-callout',
  subhead: 'text-subhead',
  footnote: 'text-footnote',
  caption: 'text-caption',
};

const TONE_CLASS: Record<TextTone, string> = {
  default: 'text-text',
  secondary: 'text-text-2',
  link: 'text-link',
  money: 'text-money',
  pending: 'text-pending',
  danger: 'text-danger',
  onAction: 'text-on-action',
  onDanger: 'text-on-danger',
  inverse: 'text-bg',
};

export interface TextProps extends NativeTextProps {
  /** Tamaño de la escala tipográfica. Crece con el tamaño de letra del sistema. */
  variant?: TypographyToken;
  tone?: TextTone;
}

/**
 * Texto con la escala y los colores de los tokens. Respeta el tamaño de letra del teléfono y,
 * si la persona eligió uno solo para Billete (S6h), lo aplica aquí: así cambia en toda la app.
 */
export function Text({
  variant = 'body',
  tone = 'default',
  className,
  style,
  allowFontScaling,
  ...props
}: TextProps) {
  const scaled = useScaledType(variant);
  return (
    <NativeText
      {...props}
      allowFontScaling={scaled.allowFontScaling ?? allowFontScaling}
      style={scaled.style ? [scaled.style, style] : style}
      className={cx(VARIANT_CLASS[variant], TONE_CLASS[tone], className)}
    />
  );
}
