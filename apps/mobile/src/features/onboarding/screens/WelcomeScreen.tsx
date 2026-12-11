import { formatMoney } from '@billete/shared';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, View } from 'react-native';
import phoneSample from '../../../../assets/onboarding/phone-sample.png';
import { Button, PastelGradient, Screen, Text, ThemeToggle } from '../../../ui';

// Imagen de ejemplo (decisiones.md, 2026-12-11): un video de TikTok con #BILLETE.
// React Native elige sola @2x o @3x según la pantalla del teléfono (import de phoneSample).

// Lo que «ganó» el video de ejemplo, tal como sale en el mapa. Es contenido de muestra,
// no un dato de negocio: la app nunca calcula dinero.
const SAMPLE_EARNING_CENTS = 1240;

/** R1 · Bienvenida: lo primero que ve alguien sin sesión. Una sola acción principal. */
export function WelcomeScreen() {
  const { t } = useTranslation('onboarding');
  const { t: tc } = useTranslation('common');
  const router = useRouter();

  return (
    // Se ve entera y centrada, con el rebote suave de las demás pantallas (Diego, 11/12).
    // Si no cabe (móvil pequeño o letra grande), encoge la tarjeta del ejemplo, nunca los textos
    // ni los botones.
    <Screen centered className="gap-5 pt-2">
      {/* Logo centrado y, a su derecha, el botón del tema (un hueco igual a la izquierda lo
          mantiene centrado). */}
      <View className="flex-row items-center">
        <View className="w-11" />
        <Text
          variant="title2"
          className="flex-1 text-center tracking-[7px]"
          accessibilityLabel={t('welcome.brandLabel')}
        >
          {tc('brand')}
        </Text>
        <ThemeToggle />
      </View>

      <View className="min-h-0 shrink items-center gap-4 overflow-hidden rounded-card-large bg-card-base px-6 pb-5 pt-6">
        <PastelGradient />
        <Image
          source={phoneSample}
          accessible
          accessibilityRole="image"
          accessibilityLabel={t('welcome.sampleAlt')}
          style={{ height: 200, aspectRatio: 132 / 200, flexShrink: 1, minHeight: 0 }}
          resizeMode="contain"
        />
        <View className="rounded-full bg-surface px-5 py-2.5">
          <Text variant="headline" tone="money">
            {t('welcome.sampleEarning', {
              amount: formatMoney(SAMPLE_EARNING_CENTS, { sign: 'always' }),
            })}
          </Text>
        </View>
      </View>

      <View className="gap-3">
        <Text variant="largeTitle" accessibilityRole="header" className="text-center">
          {t('welcome.title')}
        </Text>
        <Text variant="body" tone="secondary" className="text-center">
          {t('welcome.subtitle')}
        </Text>
      </View>

      <View className="gap-3">
        <Button label={t('welcome.create')} onPress={() => router.push('/crear-cuenta')} />
        <Button variant="soft" label={t('welcome.login')} onPress={() => router.push('/entrar')} />
        <Button variant="link" label={t('welcome.guest')} onPress={() => router.push('/mirar')} />
      </View>
    </Screen>
  );
}
