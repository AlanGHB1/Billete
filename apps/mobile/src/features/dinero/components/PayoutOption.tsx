import type { PayoutMethod } from '@billete/shared';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Check, cx, Text } from '../../../ui';

/**
 * Una forma de cobro para elegir (S5a2, S5b): cuadrito con la inicial, nombre, detalle y un
 * círculo que se marca. Va dentro de un grupo `radiogroup`.
 */
export function PayoutOption({
  method,
  detail,
  selected,
  onPress,
}: {
  method: PayoutMethod;
  detail: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation('dinero');
  const name = t(`methods.${method}`);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={t('account.optionA11y', { method: name, detail })}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className={cx(
        'min-h-[76px] flex-row items-center gap-3 rounded-card border-2 bg-surface px-4 py-3 active:opacity-80',
        selected ? 'border-action' : 'border-transparent',
      )}
    >
      <MethodTile method={method} />
      <View className="min-w-0 flex-1 gap-0.5">
        <Text variant="headline">{name}</Text>
        <Text variant="subhead" tone="secondary">
          {detail}
        </Text>
      </View>
      <View
        className={cx(
          'h-7 w-7 items-center justify-center rounded-full border-2',
          selected ? 'border-action bg-action' : 'border-separator',
        )}
      >
        {selected ? <Check size={16} color="onAction" /> : null}
      </View>
    </Pressable>
  );
}

/** Cuadrito con la inicial de la forma de cobro (S5a2, S5b, S6b). Decorativo: el nombre va al lado. */
export function MethodTile({ method }: { method: PayoutMethod }) {
  const { t } = useTranslation('dinero');
  return (
    <View
      className="h-12 w-12 items-center justify-center rounded-field bg-selected"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text variant="title3" tone="link">
        {t(`methods.${method}`).slice(0, 1)}
      </Text>
    </View>
  );
}
