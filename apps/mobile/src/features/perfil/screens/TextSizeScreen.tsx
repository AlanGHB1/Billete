import { formatMoney, type FontScalePref } from '@billete/shared';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, View } from 'react-native';
import { useFontScale } from '../../../theme';
import { Bubble, cx, Dollar, FormCard, Header, Screen, SwitchRow, Text } from '../../../ui';

type CustomSize = Exclude<FontScalePref, 'system'>;
const SIZES: readonly { key: CustomSize; variant: 'headline' | 'title3' | 'title1' }[] = [
  { key: 'normal', variant: 'headline' },
  { key: 'large', variant: 'title3' },
  { key: 'xlarge', variant: 'title1' },
];

// Contenido de muestra de la vista previa, como en el mapa (S6h): un trabajo de ejemplo que paga
// $2 por cada 1.000 vistas. No es un dato de negocio: es solo para ver la letra.
const SAMPLE_RATE_CENTS = 200;

/**
 * S6h · Tamaño de letra. Por defecto «Igual que en mi teléfono»; al apagarlo se elige Normal,
 * Grande o Muy grande solo para Billete. Se guarda en el teléfono (`billete.fontScale`) y cambia
 * toda la app al momento, también esta pantalla y su vista previa. Los multiplicadores son
 * provisionales (pregunta #10) y nunca achican la letra por debajo de la del teléfono.
 */
export function TextSizeScreen() {
  const { t } = useTranslation('perfil');
  const router = useRouter();
  const { preference, setPreference } = useFontScale();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/perfil'));
  const followsPhone = preference === 'system';

  return (
    <Screen className="gap-6">
      <View className="gap-4">
        <Header onBack={goBack} />
        <View className="gap-2">
          <Text variant="largeTitle" accessibilityRole="header">
            {t('textSize.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('textSize.subtitle')}
          </Text>
        </View>
      </View>

      <FormCard>
        <Text variant="subhead" tone="secondary" className="font-semibold">
          {t('textSize.previewTitle')}
        </Text>
        <Bubble padded className="flex-row items-center gap-4">
          <View className="h-14 w-14 items-center justify-center rounded-tile bg-selected">
            <Dollar size={28} color="link" />
          </View>
          <View className="min-w-0 flex-1 gap-1">
            <Text variant="title3">{t('textSize.previewJob')}</Text>
            <Text variant="headline" tone="money">
              {t('textSize.previewRate', { amount: formatMoney(SAMPLE_RATE_CENTS) })}
            </Text>
          </View>
        </Bubble>
      </FormCard>

      <View className="gap-3">
        <Bubble>
          <SwitchRow
            title={t('textSize.system')}
            subtitle={t('textSize.systemBody')}
            value={followsPhone}
            onValueChange={(on) => setPreference(on ? 'system' : 'normal')}
          />
        </Bubble>

        <View className={cx('gap-3', followsPhone && 'opacity-50')}>
          <Text variant="subhead" tone="secondary" className="px-1 font-semibold">
            {t('textSize.chooseTitle')}
          </Text>
          <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup">
            {SIZES.map(({ key, variant }) => {
              const selected = preference === key;
              return (
                <Pressable
                  key={key}
                  accessibilityRole="radio"
                  accessibilityLabel={t(`textSize.${key}`)}
                  accessibilityState={{ checked: selected, disabled: followsPhone }}
                  disabled={followsPhone}
                  onPress={() => setPreference(key)}
                  className={cx(
                    'min-h-20 min-w-24 flex-1 items-center justify-center gap-1 rounded-field border-2 px-2 py-2 active:opacity-80',
                    selected ? 'border-action bg-selected' : 'border-transparent bg-surface',
                  )}
                >
                  <Text variant={variant} accessibilityElementsHidden>
                    A
                  </Text>
                  <Text variant="footnote" className="text-center">
                    {t(`textSize.${key}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      <Text variant="footnote" tone="secondary" className="px-1">
        {Platform.OS === 'ios' ? t('textSize.phoneHintIos') : t('textSize.phoneHintAndroid')}
      </Text>
    </Screen>
  );
}
