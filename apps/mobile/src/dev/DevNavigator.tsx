import { usePathname, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { isDemoMode } from '../lib/config';
import { setDemoScenario } from '../lib/demo';
import { useTourStore } from '../lib/tour-store';
import { DEMO_TOKEN, useSession } from '../lib/session';
import { ArrowLeft, ArrowRight, Close } from '../ui/icons';
import { Text } from '../ui/Text';
import { DEV_SCREENS, devIndexOf, type DevScreen } from './screens';

/**
 * SOLO PARA DESARROLLO (Expo Go). Nunca sale en la app publicada: `__DEV__` es falso en las
 * builds de producción, y en los tests tampoco se dibuja. Se quita del todo antes de publicar.
 */
export const SHOW_DEV_NAVIGATOR = __DEV__ && process.env.NODE_ENV !== 'test';

// Última pantalla elegida con la flecha: si la actual no está en la lista, se sigue desde ahí.
let lastIndex = -1;

/**
 * Flecha de desarrollador: «‹» y «›» recorren todas las pantallas del mapa y el número del medio
 * abre la lista para saltar a cualquiera. En modo demo, entra con la sesión de María (sin código)
 * o la cierra para ver la entrada.
 */
export function DevNavigator() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const [listOpen, setListOpen] = useState(false);
  const client = useQueryClient();

  const found = devIndexOf(pathname);
  const index = found >= 0 ? found : lastIndex;
  const total = DEV_SCREENS.length;

  const goTo = async (target: number) => {
    const screen = DEV_SCREENS[(target + total) % total];
    if (!screen) return;
    lastIndex = DEV_SCREENS.indexOf(screen);
    setListOpen(false);
    await prepareSession(screen);
    // Un recorrido a medias no sigue en la pantalla siguiente.
    useTourStore.getState().end();
    // Si venía de S5·→ o S5·!, el resto de pantallas vuelve a la foto normal.
    if (isDemoMode()) {
      setDemoScenario(null);
      void client.invalidateQueries();
    }
    if (router.canDismiss()) router.dismissAll();
    router.replace(screen.href);
  };

  return (
    <>
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', right: 8 + insets.right, bottom: insets.bottom + 96 }}
      >
        <View className="flex-row items-center rounded-full bg-action opacity-90">
          <Pressable
            onPress={() => void goTo(index - 1)}
            accessibilityRole="button"
            accessibilityLabel={t('dev.previous')}
            className="h-11 w-11 items-center justify-center"
          >
            <ArrowLeft size={18} color="onAction" />
          </Pressable>
          <Pressable
            onPress={() => setListOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t('dev.openList')}
            className="min-h-11 justify-center px-1"
          >
            <Text variant="caption" tone="onAction" className="font-semibold">
              {index >= 0
                ? `${DEV_SCREENS[index]?.id ?? ''} · ${index + 1}/${total}`
                : t('dev.label')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => void goTo(index + 1)}
            accessibilityRole="button"
            accessibilityLabel={t('dev.next')}
            className="h-11 w-11 items-center justify-center"
          >
            <ArrowRight size={18} color="onAction" />
          </Pressable>
        </View>
      </View>

      <Modal
        visible={listOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setListOpen(false)}
      >
        <View className="flex-1 bg-bg">
          <View className="flex-row items-center justify-between px-4 pb-2 pt-4">
            <View className="min-w-0 flex-1">
              <Text variant="title3" accessibilityRole="header">
                {t('dev.title')}
              </Text>
              <Text variant="footnote" tone="secondary">
                {t('dev.subtitle')}
              </Text>
            </View>
            <Pressable
              onPress={() => setListOpen(false)}
              accessibilityRole="button"
              accessibilityLabel={t('actions.close')}
              className="h-11 w-11 items-center justify-center rounded-full bg-surface"
            >
              <Close size={18} />
            </Pressable>
          </View>
          <ScrollView
            contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 6 }}
          >
            {DEV_SCREENS.map((screen, i) => (
              <Pressable
                key={screen.href}
                onPress={() => void goTo(i)}
                accessibilityRole="button"
                accessibilityState={{ selected: i === index }}
                className={`min-h-11 flex-row items-center gap-3 rounded-2xl px-4 py-2 ${i === index ? 'bg-selected' : 'bg-surface'}`}
              >
                <Text variant="footnote" tone="secondary" className="w-16 font-semibold">
                  {screen.id}
                </Text>
                <Text variant="body" className="min-w-0 flex-1">
                  {screen.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

/** En modo demo: entra con la sesión de María o la cierra, según lo que pida la pantalla. */
async function prepareSession(screen: DevScreen) {
  if (!isDemoMode() || !screen.session) return;
  const { status, setToken, clear } = useSession.getState();
  if (screen.session === 'in' && status !== 'signedIn') await setToken(DEMO_TOKEN);
  if (screen.session === 'out' && status === 'signedIn') await clear();
}
