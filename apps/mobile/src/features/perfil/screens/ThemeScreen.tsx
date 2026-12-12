import { THEME_PREFS } from '@billete/shared';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useTheme } from '../../../theme';
import { Bubble, Header, Screen, Text } from '../../../ui';
import { RadioRow } from '../components/RadioRow';

/**
 * Perfil › Tema (el mapa no lo dibuja; es el sitio definitivo del botón provisional de la
 * Bienvenida, decisiones.md 2026-12-11). Como el teléfono (por defecto), claro u oscuro. Se
 * guarda en el teléfono (`billete.theme`) y cambia al momento.
 */
export function ThemeScreen() {
  const { t } = useTranslation('perfil');
  const router = useRouter();
  const { preference, setPreference } = useTheme();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/perfil'));

  return (
    <Screen className="gap-6">
      <View className="gap-4">
        <Header onBack={goBack} />
        <View className="gap-2">
          <Text variant="largeTitle" accessibilityRole="header">
            {t('theme.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('theme.subtitle')}
          </Text>
        </View>
      </View>

      <Bubble accessibilityRole="radiogroup">
        {THEME_PREFS.map((pref, index) => (
          <RadioRow
            key={pref}
            title={t(`theme.${pref}`)}
            subtitle={t(`theme.${pref}Body`)}
            selected={preference === pref}
            onPress={() => setPreference(pref)}
            separator={index < THEME_PREFS.length - 1}
          />
        ))}
      </Bubble>
    </Screen>
  );
}
