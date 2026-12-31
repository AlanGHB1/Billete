import { useRouter, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useFontScale, useTheme } from '../../../theme';
import {
  Avatar,
  Bell,
  Bubble,
  ChatBubble,
  Contrast,
  Document,
  Dollar,
  Header,
  LinkIcon,
  ListRow,
  MoneyText,
  Person,
  Screen,
  SignOut,
  Text,
  TextSize,
} from '../../../ui';
import { LoadState } from '../components/LoadState';
import { OptionIcon } from '../components/OptionIcon';
import { useMe } from '../queries';

interface Option {
  key: string;
  title: string;
  body: string;
  icon: ReactNode;
  href: Href;
}

/**
 * S6 · Perfil: se abre desde el avatar de Inicio (y de Ayuda). Foto, nombre y las opciones del
 * mapa, más «Tema» (claro, oscuro o como el teléfono), que el mapa no dibuja. «Avisos» se llama
 * «Notificaciones» (CLAUDE.md §5).
 *
 * La lista se ve aunque falle la carga de tus datos: «Cerrar sesión» y «Ayuda» siempre a mano.
 */
export function ProfileScreen() {
  const { t } = useTranslation('perfil');
  const router = useRouter();
  const me = useMe();
  const { preference: themePref } = useTheme();
  const { preference: fontPref } = useFontScale();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/inicio'));

  const settings: Option[] = [
    {
      key: 'myData',
      title: t('profile.myDataTitle'),
      body: t('profile.myDataBody'),
      icon: <Person size={22} color="link" />,
      href: '/perfil/mis-datos',
    },
    {
      key: 'payout',
      title: t('profile.payoutTitle'),
      body: t('profile.payoutBody'),
      icon: <Dollar size={22} color="link" />,
      href: '/perfil/como-cobro',
    },
    {
      key: 'socials',
      title: t('profile.socialsTitle'),
      body: t('profile.socialsBody'),
      icon: <LinkIcon size={22} color="link" />,
      href: '/perfil/redes',
    },
    {
      key: 'notifications',
      title: t('profile.notificationsTitle'),
      body: t('profile.notificationsBody'),
      icon: <Bell size={22} color="link" />,
      href: '/perfil/notificaciones',
    },
    {
      key: 'textSize',
      title: t('profile.textSizeTitle'),
      body: t(`textSize.current.${fontPref}`),
      icon: <TextSize size={22} color="link" />,
      href: '/perfil/tamano-letra',
    },
    {
      key: 'theme',
      title: t('profile.themeTitle'),
      body: t(`theme.${themePref}`),
      icon: <Contrast size={22} color="link" />,
      href: '/perfil/tema',
    },
  ];
  const more: Option[] = [
    {
      key: 'help',
      title: t('profile.helpTitle'),
      body: t('profile.helpBody'),
      icon: <ChatBubble size={22} color="link" />,
      href: '/ayuda',
    },
    {
      key: 'terms',
      title: t('profile.termsTitle'),
      body: t('profile.termsBody'),
      icon: <Document size={22} color="link" />,
      href: '/perfil/terminos',
    },
  ];

  const renderRow = (option: Option, separator: boolean) => (
    <ListRow
      key={option.key}
      title={option.title}
      subtitle={option.body}
      leading={<OptionIcon>{option.icon}</OptionIcon>}
      separator={separator}
      accessibilityLabel={t('profile.optionA11y', { title: option.title, body: option.body })}
      onPress={() => router.push(option.href)}
    />
  );

  const name = me.data?.name;
  const earned = me.data?.totalEarnedCents;

  return (
    <Screen refreshable className="gap-6">
      <Header onBack={goBack} />

      <View className="items-center gap-3">
        <Avatar name={name} size={88} />
        <Text variant="title1" accessibilityRole="header" className="text-center">
          {name ?? t('profile.nameFallback')}
        </Text>
        {/* Con $0 no se dice «Ganaste $0.00»: todavía no hay nada que celebrar. */}
        {earned !== undefined && earned > 0 ? (
          <Text variant="body" tone="secondary" className="text-center">
            {t('profile.earnedBefore')}
            <MoneyText cents={earned} tone="money" variant="headline" />
            {t('profile.earnedAfter')}
          </Text>
        ) : null}
      </View>

      {me.isError ? <LoadState error={me.error} onRetry={() => void me.refetch()} /> : null}

      <Bubble>{settings.map((option, i) => renderRow(option, i < settings.length - 1))}</Bubble>

      <Bubble>
        {/* Todas llevan línea: debajo va «Cerrar sesión». */}
        {more.map((option) => renderRow(option, true))}
        <ListRow
          title={t('profile.signOut')}
          titleTone="danger"
          leading={
            <OptionIcon danger>
              <SignOut size={22} color="danger" />
            </OptionIcon>
          }
          onPress={() => router.push('/perfil/cerrar-sesion')}
        />
      </Bubble>
    </Screen>
  );
}
