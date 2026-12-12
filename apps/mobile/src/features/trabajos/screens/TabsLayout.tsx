import { Redirect, Tabs } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useTranslation } from 'react-i18next';
import { useSession } from '../../../lib/session';
import { useTheme } from '../../../theme';
import { ChatBubble, Grid, Home, TabBar, Wallet, type TabBarItem } from '../../../ui';

/** Nombres de las rutas de `app/(tabs)/`. */
const MAIN_TABS = ['inicio', 'trabajos', 'mi-dinero'] as const;
const HELP_TAB = 'ayuda';

function AppTabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const { t } = useTranslation('trabajos');
  const items: TabBarItem[] = [
    { key: 'inicio', label: t('tabs.home'), icon: (color) => <Home color={color} /> },
    { key: 'trabajos', label: t('tabs.jobs'), icon: (color) => <Grid color={color} /> },
    { key: 'mi-dinero', label: t('tabs.money'), icon: (color) => <Wallet color={color} /> },
  ];
  const help: TabBarItem = {
    key: HELP_TAB,
    label: t('tabs.help'),
    icon: (color) => <ChatBubble color={color} />,
  };
  const active = state.routes[state.index]?.name;

  const select = (name: string) => {
    const route = state.routes.find((r) => r.name === name);
    if (route && name !== active) navigateToTab(route.key);
  };

  return (
    <TabBar
      items={items}
      aside={help}
      activeKey={active}
      onSelect={select}
      bottomInset={insets.bottom}
    />
  );
}

/**
 * Pestañas de la app con sesión (S1, S2, S5 y Ayuda), como en el mapa: Inicio, Trabajos y
 * Mi dinero en una cápsula, y Ayuda aparte. Perfil se abre desde el avatar. Sin sesión, vuelve a
 * la Bienvenida.
 */
export function TabsLayout() {
  const { palette } = useTheme();
  const status = useSession((s) => s.status);
  if (status === 'loading') return null;
  if (status === 'signedOut') return <Redirect href="/" />;
  return (
    <Tabs
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: palette.bg } }}
    >
      {MAIN_TABS.map((name) => (
        <Tabs.Screen key={name} name={name} />
      ))}
      <Tabs.Screen name={HELP_TAB} />
    </Tabs>
  );
}
