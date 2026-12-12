import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Linking, View } from 'react-native';
import { Button, Check, FormCard, Header, Screen, Text } from '../../../ui';
import { formatLongDate } from '../format';
import { useTerms } from '../queries';

type TermKey = 'adult' | 'videos' | 'views' | 'minimum' | 'sell' | 'delete';

const SECTIONS: readonly { title: 'useTitle' | 'dataTitle'; items: readonly TermKey[] }[] = [
  { title: 'useTitle', items: ['adult', 'videos', 'views'] },
  { title: 'dataTitle', items: ['minimum', 'sell', 'delete'] },
];

/**
 * S6d · Términos y privacidad, desde Perfil: lo que la persona aceptó, con la fecha y la versión
 * que devuelve `GET /v1/me/terms`. El resumen es el mismo de R2c. «Leer los Términos completos»
 * abre la página de esa versión si la API manda su enlace; la de privacidad espera a que exista.
 */
export function TermsAcceptedScreen() {
  const { t } = useTranslation('perfil');
  const router = useRouter();
  const terms = useTerms();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/perfil'));

  const accepted = terms.data?.accepted;
  const date = accepted ? formatLongDate(accepted.acceptedAt) : null;
  const url = accepted?.url;

  return (
    <Screen className="gap-6">
      <View className="gap-4">
        <Header onBack={goBack} />
        <View className="gap-2">
          <Text variant="largeTitle" accessibilityRole="header">
            {t('terms.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {date ? t('terms.acceptedOn', { date }) : t('terms.acceptedUnknown')}
          </Text>
          {accepted ? (
            <Text variant="footnote" tone="secondary">
              {t('terms.version', { version: accepted.version })}
            </Text>
          ) : null}
        </View>
      </View>

      {SECTIONS.map((section) => (
        <View key={section.title} className="gap-2">
          <Text variant="subhead" tone="secondary" className="px-1 font-semibold">
            {t(`terms.${section.title}`)}
          </Text>
          <FormCard className="gap-5">
            {section.items.map((item) => (
              <View key={item} className="flex-row gap-3" accessible>
                <View className="mt-0.5 h-6 w-6 items-center justify-center rounded-full bg-action">
                  <Check size={14} color="onAction" />
                </View>
                <View className="min-w-0 flex-1 gap-0.5">
                  <Text variant="headline">{t(`terms.${item}Title`)}</Text>
                  <Text variant="subhead" tone="secondary">
                    {t(`terms.${item}Body`)}
                  </Text>
                </View>
              </View>
            ))}
          </FormCard>
        </View>
      ))}

      {url ? (
        <Button
          variant="link"
          label={t('terms.readFull')}
          onPress={() => void Linking.openURL(url)}
        />
      ) : null}
      <Button variant="soft" label={t('terms.back')} onPress={goBack} />
    </Screen>
  );
}
