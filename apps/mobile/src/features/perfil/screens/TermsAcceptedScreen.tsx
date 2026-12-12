import { CURRENT_TERMS_VERSION } from '@billete/shared';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Check, FormCard, Header, Screen, Text } from '../../../ui';
import { formatLongDate } from '../format';
import { useMe } from '../queries';

type TermKey = 'adult' | 'videos' | 'views' | 'minimum' | 'sell' | 'delete';

const SECTIONS: readonly { title: 'useTitle' | 'dataTitle'; items: readonly TermKey[] }[] = [
  { title: 'useTitle', items: ['adult', 'videos', 'views'] },
  { title: 'dataTitle', items: ['minimum', 'sell', 'delete'] },
];

/**
 * S6d · Términos y privacidad, desde Perfil: lo que la persona aceptó, con la fecha y la versión
 * que guarda su cuenta (`termsAcceptedAt`, `termsVersionAccepted`; si no llegan, la versión
 * actual `CURRENT_TERMS_VERSION`). El resumen es el mismo de R2c.
 *
 * Los enlaces «Leer los Términos completos» y «… Política de privacidad completa» esperan a que
 * existan esas páginas, igual que en R2c.
 */
export function TermsAcceptedScreen() {
  const { t } = useTranslation('perfil');
  const router = useRouter();
  const me = useMe();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/perfil'));

  const date = me.data?.termsAcceptedAt ? formatLongDate(me.data.termsAcceptedAt) : null;
  const version = me.data?.termsVersionAccepted ?? CURRENT_TERMS_VERSION;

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
          <Text variant="footnote" tone="secondary">
            {t('terms.version', { version })}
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

      <Button variant="soft" label={t('terms.back')} onPress={goBack} />
    </Screen>
  );
}
