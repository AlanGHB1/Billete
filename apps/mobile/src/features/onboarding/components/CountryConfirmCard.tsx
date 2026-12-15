import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Bubble, Check, cx, Text } from '../../../ui';
import type { Country } from '../countries';

export interface CountryConfirmCardProps {
  /** País que sugiere el número; `undefined` si no se sabe. */
  suggested: Country | undefined;
  /** País ya confirmado o elegido. */
  confirmed: Country | undefined;
  /** Confirma el país que muestra la tarjeta (el elegido o, si aún no hay, el sugerido). */
  onConfirm: (code: string) => void;
  onChange: () => void;
}

/** Código de país en una cajita: «VE». Decorativo, el nombre completo va al lado. */
function CountryBadge({ code }: { code: string }) {
  return (
    <View
      className="min-w-9 items-center rounded-checkbox bg-surface px-1.5 py-1"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text variant="footnote" className="font-bold">
        {code}
      </Text>
    </View>
  );
}

/**
 * R2: «¿Vives en Venezuela? Lo vimos por tu número» con «Sí, vivo aquí» / «No, cambiar».
 * El país solo se **propone**: la persona confirma y la API decide si está activo.
 */
export function CountryConfirmCard({
  suggested,
  confirmed,
  onConfirm,
  onChange,
}: CountryConfirmCardProps) {
  const { t } = useTranslation('onboarding');
  const shown = confirmed ?? suggested;

  // Un país donde aún no estamos (o que no se sabe): aviso y elegir otro.
  if (!shown?.active) {
    return (
      <Bubble padded className="gap-3 bg-danger-soft">
        <Text variant="callout" tone="danger" accessibilityRole="alert">
          {t('country.notAvailable')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('country.chooseOther')}
          onPress={onChange}
          className="min-h-11 justify-center self-start active:opacity-60"
        >
          <Text variant="callout" tone="link" className="font-semibold">
            {t('country.chooseOther')}
          </Text>
        </Pressable>
      </Bubble>
    );
  }

  const name = shown.name;
  const isConfirmed = confirmed !== undefined;
  return (
    <Bubble padded className="gap-3 border border-separator bg-selected">
      <View className="flex-row items-center gap-3">
        <CountryBadge code={shown.code} />
        <View className="flex-1">
          <Text variant="headline">
            {isConfirmed
              ? t('country.confirmed', { country: name })
              : t('country.question', { country: name })}
          </Text>
          {isConfirmed ? null : (
            <Text variant="footnote" tone="secondary">
              {t('country.detected')}
            </Text>
          )}
        </View>
      </View>
      <View className="flex-row gap-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('country.yesA11y', { country: name })}
          accessibilityState={{ selected: isConfirmed }}
          onPress={() => onConfirm(shown.code)}
          className={cx(
            'min-h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-full px-3 active:opacity-80',
            isConfirmed ? 'bg-action' : 'bg-surface',
          )}
        >
          {isConfirmed ? <Check size={18} color="onAction" /> : null}
          <Text
            variant="callout"
            tone={isConfirmed ? 'onAction' : 'link'}
            className="font-semibold"
          >
            {t('country.yes')}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('country.changeA11y')}
          onPress={onChange}
          className="min-h-11 flex-1 items-center justify-center rounded-full bg-surface px-3 active:opacity-80"
        >
          <Text variant="callout" tone="link" className="font-semibold">
            {t('country.change')}
          </Text>
        </Pressable>
      </View>
    </Bubble>
  );
}
