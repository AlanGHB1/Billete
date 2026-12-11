import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Check, FormCard, Header, Screen, Text } from '../../../ui';

type TermKey = 'adult' | 'videos' | 'views' | 'minimum' | 'sell' | 'delete';

const SECTIONS: readonly { title: 'useTitle' | 'dataTitle'; items: readonly TermKey[] }[] = [
  { title: 'useTitle', items: ['adult', 'videos', 'views'] },
  { title: 'dataTitle', items: ['minimum', 'sell', 'delete'] },
];

/**
 * R2c · Términos y privacidad: el resumen en palabras simples. Se abre desde las casillas de R2
 * (y de S0c) y «Entendido» vuelve a donde estabas.
 *
 * Los enlaces «Leer los Términos completos» y «Leer la Política de privacidad completa» del mapa
 * esperan a que existan esas páginas (versión «2026-12-v1», URL todavía sin definir).
 */
export function TermsScreen() {
  const { t } = useTranslation('onboarding');
  const router = useRouter();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen className="gap-6">
      <View className="gap-4">
        <Header onBack={goBack} />
        <View className="gap-2">
          <Text variant="largeTitle" accessibilityRole="header">
            {t('terms.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('terms.subtitle')}
          </Text>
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

      <Button label={t('terms.ok')} onPress={goBack} />
    </Screen>
  );
}
