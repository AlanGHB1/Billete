import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Bubble, Button, Check, cx, FormCard, Screen, SheetHeader, Text } from '../../../ui';
import {
  ACTIVE_COUNTRIES,
  DEFAULT_COUNTRY,
  findActiveCountry,
  useCountryChoice,
} from '../countries';

/**
 * R2f · ¿En qué país vives? Hoja que se abre con «No, cambiar» o tocando el prefijo.
 * Solo lista los países activos (decisión de Alan): los demás ven «Todavía no estamos ahí».
 *
 * Parámetros: `current` (país que se ve ahora en el prefijo) y `flow` (`login` si viene de Entrar).
 */
export function CountryScreen() {
  const { t } = useTranslation('onboarding');
  const router = useRouter();
  const params = useLocalSearchParams<{ current?: string; flow?: string }>();
  const confirm = useCountryChoice((s) => s.confirm);
  const [selected, setSelected] = useState(
    () => findActiveCountry(params.current) ?? DEFAULT_COUNTRY,
  );
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const countryName = t(`countries.${selected.code}`);

  return (
    <Screen sheet className="gap-6">
      <SheetHeader
        title={
          params.flow === 'login'
            ? t('countryPicker.sheetTitleLogin')
            : t('countryPicker.sheetTitle')
        }
        onClose={close}
      />
      <View className="gap-2">
        <Text variant="title1" accessibilityRole="header">
          {t('countryPicker.title')}
        </Text>
        <Text variant="body" tone="secondary">
          {t('countryPicker.subtitle')}
        </Text>
      </View>

      <View className="gap-2">
        <Bubble accessibilityRole="radiogroup">
          {ACTIVE_COUNTRIES.map((country, index) => {
            const isSelected = country.code === selected.code;
            const name = t(`countries.${country.code}`);
            return (
              <Pressable
                key={country.code}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
                accessibilityLabel={t('countryPicker.selectedA11y', {
                  country: name,
                  dialCode: country.dialCode,
                })}
                onPress={() => setSelected(country)}
                className={cx(
                  'min-h-14 flex-row items-center gap-3 px-4 py-3 active:bg-fill',
                  index < ACTIVE_COUNTRIES.length - 1 && 'border-b border-separator',
                  isSelected && 'bg-selected',
                )}
              >
                <View className="min-w-9 items-center rounded-checkbox bg-fill px-1.5 py-1">
                  <Text variant="caption" className="font-bold">
                    {country.code}
                  </Text>
                </View>
                <Text variant="headline" className="min-w-0 flex-1">
                  {name}
                </Text>
                <Text variant="body" tone="secondary">
                  {country.dialCode}
                </Text>
                {isSelected ? <Check size={20} color="link" /> : <View className="w-5" />}
              </Pressable>
            );
          })}
        </Bubble>
        <Text variant="footnote" tone="secondary" className="px-2">
          {t('countryPicker.notListed')}
        </Text>
      </View>

      <FormCard className="gap-3">
        <Text variant="subhead" tone="secondary" className="font-semibold">
          {t('countryPicker.howYouGetPaid', { country: countryName })}
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {selected.payoutMethods.map((method) => (
            <View key={method} className="rounded-full bg-selected px-3 py-1.5">
              <Text variant="subhead" tone="link" className="font-semibold">
                {method}
              </Text>
            </View>
          ))}
        </View>
        <Text variant="footnote" tone="secondary">
          {t('countryPicker.alwaysUsd')}
        </Text>
      </FormCard>

      <Button
        label={t('countryPicker.done')}
        onPress={() => {
          confirm(selected.code);
          close();
        }}
      />
    </Screen>
  );
}
