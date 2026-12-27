import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, SectionList, View } from 'react-native';
import { Button, Check, cx, Field, FormCard, Screen, SheetHeader, Text } from '../../../ui';
import {
  DEFAULT_COUNTRY_CODE,
  searchCountries,
  useCountryChoice,
  type Country,
} from '../countries';
import { useCountryCatalog } from '../queries';

interface CountrySection {
  key: string;
  title: string;
  data: readonly Country[];
}

/**
 * R2f · ¿En qué país vives? Hoja que se abre con «No, cambiar» o tocando el prefijo.
 * Lista todos los países con su prefijo y un buscador (Diego, 11/12). Arriba, los activos (los
 * dice la API); si se elige uno donde aún no estamos, se puede escribir el número pero no crear
 * la cuenta (decisión de Alan: solo países activos).
 *
 * Arriba (título y buscador) y abajo («Listo») quedan fijos; solo se desplaza la lista.
 *
 * Parámetros: `current` (país que se ve ahora en el prefijo) y `flow` (`login` si viene de Entrar, `recover` si viene de R2d).
 */
export function CountryScreen() {
  const { t } = useTranslation('onboarding');
  const { t: tc } = useTranslation('common');
  const router = useRouter();
  const params = useLocalSearchParams<{ current?: string; flow?: string }>();
  const confirm = useCountryChoice((s) => s.confirm);
  const catalog = useCountryCatalog();
  // Se guarda el código y no el país: así, cuando llega la lista de la API, se ve si está activo.
  const [selectedCode, setSelectedCode] = useState(() => params.current ?? DEFAULT_COUNTRY_CODE);
  const selected = catalog.find(selectedCode) ?? catalog.defaultCountry;
  const [query, setQuery] = useState('');
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const sections = useMemo<CountrySection[]>(() => {
    if (query.trim()) {
      const results = searchCountries(catalog.all, query);
      // Sin secciones, la lista enseña «No encontramos ningún país…».
      return results.length
        ? [{ key: 'results', title: t('countryPicker.resultsSection'), data: results }]
        : [];
    }
    return [
      { key: 'active', title: t('countryPicker.activeSection'), data: catalog.active },
      {
        key: 'all',
        title: t('countryPicker.allSection'),
        data: catalog.all.filter((c) => !c.active),
      },
    ];
  }, [query, t, catalog.active, catalog.all]);

  return (
    <Screen sheet scroll={false} className="gap-4 pb-2">
      <View className="gap-4">
        <SheetHeader
          title={
            params.flow === 'login'
              ? t('countryPicker.sheetTitleLogin')
              : params.flow === 'recover'
                ? t('countryPicker.sheetTitleRecover')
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
        <Field
          label={t('countryPicker.search')}
          placeholder={t('countryPicker.searchPlaceholder')}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
        />
      </View>

      <SectionList<Country, CountrySection>
        className="flex-1"
        sections={sections}
        keyExtractor={(country) => country.code}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        stickySectionHeadersEnabled={false}
        accessibilityRole="radiogroup"
        renderSectionHeader={({ section }) =>
          section.data.length ? (
            <Text
              variant="footnote"
              tone="secondary"
              className="px-2 pb-2 pt-3 font-semibold uppercase"
            >
              {section.title}
            </Text>
          ) : null
        }
        renderItem={({ item: country, index, section }) => {
          const isSelected = country.code === selected.code;
          const isFirst = index === 0;
          const isLast = index === section.data.length - 1;
          return (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              accessibilityLabel={t('countryPicker.selectedA11y', {
                country: country.name,
                dialCode: country.dialCode,
              })}
              onPress={() => setSelectedCode(country.code)}
              className={cx(
                'min-h-14 flex-row items-center gap-3 bg-surface px-4 py-3 active:bg-fill',
                isFirst && 'rounded-t-card',
                isLast ? 'rounded-b-card' : 'border-b border-separator',
                isSelected && 'bg-selected',
              )}
            >
              <View className="min-w-9 items-center rounded-checkbox bg-fill px-1.5 py-1">
                <Text variant="caption" className="font-bold">
                  {country.code}
                </Text>
              </View>
              <Text variant="headline" className="min-w-0 flex-1">
                {country.name}
              </Text>
              <Text variant="body" tone="secondary">
                {country.dialCode}
              </Text>
              {isSelected ? <Check size={20} color="link" /> : <View className="w-5" />}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <Text variant="body" tone="secondary" className="px-2 pt-3">
            {t('countryPicker.noResults')}
          </Text>
        }
      />

      <View className="gap-3">
        <FormCard className="gap-3">
          {catalog.status === 'pending' ? (
            <Text variant="callout" tone="secondary" accessibilityLiveRegion="polite">
              {t('countryPicker.checking')}
            </Text>
          ) : catalog.status === 'error' ? (
            <>
              <Text variant="callout" tone="danger" accessibilityRole="alert">
                {t('countryPicker.loadError')}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tc('actions.retry')}
                onPress={catalog.retry}
                className="min-h-11 justify-center self-start active:opacity-60"
              >
                <Text variant="callout" tone="link" className="font-semibold">
                  {tc('actions.retry')}
                </Text>
              </Pressable>
            </>
          ) : selected.active ? (
            <>
              <Text variant="subhead" tone="secondary" className="font-semibold">
                {t('countryPicker.howYouGetPaid', { country: selected.name })}
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {selected.payoutMethods.map((method) => (
                  <View key={method} className="rounded-full bg-selected px-3 py-1.5">
                    <Text variant="subhead" tone="link" className="font-semibold">
                      {tc(`payoutMethods.${method}`)}
                    </Text>
                  </View>
                ))}
              </View>
              <Text variant="footnote" tone="secondary">
                {t('countryPicker.alwaysUsd')}
              </Text>
            </>
          ) : (
            <Text variant="callout" tone="secondary" accessibilityLiveRegion="polite">
              {t('countryPicker.notActive', { country: selected.name })}
            </Text>
          )}
        </FormCard>
        <Button
          label={t('countryPicker.done')}
          onPress={() => {
            confirm(selected.code);
            close();
          }}
        />
      </View>
    </Screen>
  );
}
