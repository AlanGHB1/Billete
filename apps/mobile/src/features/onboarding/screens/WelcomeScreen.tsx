import { formatMoney } from '@billete/shared';
import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, useWindowDimensions, View } from 'react-native';
import phoneSample from '../../../../assets/onboarding/phone-sample.png';
import { Button, PastelGradient, Screen, Text, ThemeToggle } from '../../../ui';
import { useSessionStore } from '../../auth';

// Imagen de ejemplo (decisiones.md, 2026-12-11): un video de TikTok con #BILLETE.
// React Native elige sola @2x o @3x según la pantalla del teléfono (import de phoneSample).

// Lo que «ganó» el video de ejemplo, tal como sale en el mapa. Es contenido de muestra,
// no un dato de negocio: la app nunca calcula dinero.
const SAMPLE_EARNING_CENTS = 1240;

/** Alto de la imagen de ejemplo cuando hay sitio. */
const SAMPLE_HEIGHT = 200;
/** Más chica ya no se entiende: a partir de aquí, mejor desplazar que encoger. */
const SAMPLE_MIN_HEIGHT = 96;

/**
 * R1 · Bienvenida: lo primero que ve alguien sin sesión. Una sola acción principal.
 * Con la sesión abierta no se ve: pasa directo a Inicio.
 */
export function WelcomeScreen() {
  const { t } = useTranslation('onboarding');
  const { t: tc } = useTranslation('common');
  const router = useRouter();
  const signedIn = useSessionStore((s) => s.signedIn);

  // Si no cabe (móvil pequeño o letra grande), se encoge la imagen del ejemplo justo lo que falta,
  // nunca los textos ni los botones. Si cambia la pantalla o la letra, se mide de nuevo.
  const { height, fontScale } = useWindowDimensions();
  const sizeKey = `${height}:${fontScale}`;
  const [fit, setFit] = useState({ key: sizeKey, height: SAMPLE_HEIGHT });
  const sampleHeight = fit.key === sizeKey ? fit.height : SAMPLE_HEIGHT;
  const shrinkSample = (overflow: number) => {
    if (overflow < 1 || sampleHeight <= SAMPLE_MIN_HEIGHT) return;
    setFit({ key: sizeKey, height: Math.max(SAMPLE_MIN_HEIGHT, sampleHeight - overflow) });
  };

  if (signedIn) return <Redirect href="/inicio" />;

  return (
    // Se ve entera y centrada, con el rebote suave de las demás pantallas (Diego, 11/12). Si ni
    // con la imagen chica cabe, la pantalla se desplaza: nada queda cortado.
    <Screen centered onOverflowChange={shrinkSample} className="gap-5 pt-2">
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

      <View className="items-center gap-4 overflow-hidden rounded-card-large bg-card-base px-6 pb-5 pt-6">
        <PastelGradient />
        <Image
          source={phoneSample}
          accessible
          accessibilityRole="image"
          accessibilityLabel={t('welcome.sampleAlt')}
          style={{ height: sampleHeight, aspectRatio: 132 / 200 }}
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
