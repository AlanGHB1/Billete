import { SOCIAL_PLATFORMS, type SocialAccount, type SocialPlatform } from '@billete/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { newIdempotencyKey } from '../../../lib/api';
import { useErrorText } from '../../../lib/useErrorText';
import { Bubble, Button, Check, Header, Lock, PastelGradient, Screen, Text } from '../../../ui';
import { PlatformTile } from '../components/PlatformTile';
import { ErrorState, LoadingState } from '../components/StateViews';
import { useConnectSocial, useDisconnectSocial, useSocialAccounts } from '../queries';

const PROFILE_HREF = '/perfil';

/**
 * S6c · Mis redes (mapa 17-04-MR): TikTok e Instagram, conectadas o no. Desde aquí se conecta la
 * que falta (el mismo login de prueba que S4b) y se desconecta una conectada
 * (`DELETE /v1/me/social-accounts/:platform`).
 *
 * Desconectar deja de contar las vistas de sus videos, así que se confirma antes. El mapa no
 * dibuja ese paso: se propone con el mismo estilo (docs/decisiones.md).
 */
export function MySocialsScreen() {
  const { t } = useTranslation('publicar');
  const router = useRouter();
  const accounts = useSocialAccounts();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace(PROFILE_HREF));

  return (
    <Screen refreshable className="gap-6">
      <View className="gap-4">
        <Header onBack={goBack} />
        <View className="gap-2">
          <Text variant="largeTitle" accessibilityRole="header">
            {t('socials.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('socials.subtitle')}
          </Text>
        </View>
      </View>
      {accounts.data === undefined && !accounts.isError ? (
        <LoadingState />
      ) : accounts.data === undefined ? (
        <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />
      ) : (
        <SocialsContent accounts={accounts.data.items} />
      )}
    </Screen>
  );
}

function SocialsContent({ accounts }: { accounts: SocialAccount[] }) {
  const { t } = useTranslation('publicar');
  const errorText = useErrorText();
  const connect = useConnectSocial();
  const disconnect = useDisconnectSocial();
  const [connecting, setConnecting] = useState<SocialPlatform | null>(null);
  const [confirming, setConfirming] = useState<SocialPlatform | null>(null);
  // Una clave por intento: si falla la red y vuelve a tocar, se repite la misma.
  const [keys, setKeys] = useState<Record<SocialPlatform, string>>(() => ({
    tiktok: newIdempotencyKey(),
    instagram: newIdempotencyKey(),
  }));

  const byPlatform = (platform: SocialPlatform) =>
    accounts.find((account) => account.platform === platform);
  const connected = SOCIAL_PLATFORMS.filter((p) => byPlatform(p)?.status === 'active');

  const start = (platform: SocialPlatform) => {
    disconnect.reset();
    setConnecting(platform);
    connect.mutate(
      { platform, idempotencyKey: keys[platform] },
      {
        onSuccess: () => setKeys((current) => ({ ...current, [platform]: newIdempotencyKey() })),
        onSettled: () => setConnecting(null),
      },
    );
  };

  const confirmDisconnect = (platform: SocialPlatform) => {
    connect.reset();
    disconnect.mutate(platform, { onSuccess: () => setConfirming(null) });
  };

  const error = connect.error ?? disconnect.error;
  // El aviso de qué pasa al desconectar habla de la primera red conectada (TikTok antes).
  const warnPlatform = connected[0];

  return (
    <>
      <View className="gap-3">
        {SOCIAL_PLATFORMS.map((platform) => {
          const account = byPlatform(platform);
          const name = t(`platform.${platform}`);
          if (account?.status === 'active') {
            return (
              <Bubble
                key={platform}
                padded
                accessible
                accessibilityLabel={t('connect.connectedA11y', {
                  handle: account.handle,
                  platform: name,
                })}
                className="flex-row items-center gap-3"
              >
                <PlatformTile platform={platform} />
                <View className="min-w-0 flex-1 gap-0.5">
                  <Text variant="headline">{account.handle}</Text>
                  <Text variant="subhead" tone="secondary">
                    {t('connect.connected', { platform: name })}
                  </Text>
                </View>
                <View className="h-8 w-8 items-center justify-center rounded-full bg-action">
                  <Check size={18} color="onAction" />
                </View>
              </Bubble>
            );
          }
          return (
            <Bubble key={platform} padded className="flex-row items-center gap-3">
              <PlatformTile platform={platform} />
              <View className="min-w-0 flex-1 gap-0.5">
                <Text variant="headline">{name}</Text>
                <Text variant="subhead" tone="secondary">
                  {account?.status === 'expired'
                    ? t('connect.expired', { platform: name })
                    : t('socials.notConnected')}
                </Text>
              </View>
              <Button
                variant="soft"
                label={t('connect.connect')}
                accessibilityLabel={t('connect.connectA11y', { platform: name })}
                loading={connecting === platform}
                disabled={connecting !== null || disconnect.isPending}
                onPress={() => start(platform)}
                className="px-4"
              />
            </Bubble>
          );
        })}
      </View>

      <Bubble padded className="gap-3">
        <PastelGradient />
        <View className="flex-row items-start gap-3">
          <Lock size={20} color="link" />
          <Text variant="body" className="min-w-0 flex-1">
            {t('connect.privacyPosts')}
          </Text>
        </View>
        {warnPlatform ? (
          <Text variant="subhead" tone="secondary">
            {t('socials.disconnectWarning', { platform: t(`platform.${warnPlatform}`) })}
          </Text>
        ) : null}
      </Bubble>

      {error ? (
        <Text variant="subhead" tone="danger" accessibilityRole="alert">
          {errorText(error)}
        </Text>
      ) : null}

      {confirming ? (
        <Bubble padded className="gap-3 bg-danger-soft">
          <View accessible accessibilityRole="alert" className="gap-1">
            <Text variant="headline">
              {t('socials.confirmTitle', { platform: t(`platform.${confirming}`) })}
            </Text>
            <Text variant="subhead">
              {t('socials.disconnectWarning', { platform: t(`platform.${confirming}`) })}
            </Text>
          </View>
          <Button
            variant="danger"
            label={t('socials.confirmYes')}
            loading={disconnect.isPending}
            onPress={() => confirmDisconnect(confirming)}
          />
          <Button
            variant="soft"
            label={t('socials.confirmNo')}
            disabled={disconnect.isPending}
            onPress={() => setConfirming(null)}
          />
        </Bubble>
      ) : (
        connected.map((platform) => (
          <Pressable
            key={platform}
            accessibilityRole="button"
            onPress={() => {
              connect.reset();
              disconnect.reset();
              setConfirming(platform);
            }}
            disabled={connecting !== null}
            className="min-h-11 items-center justify-center active:opacity-70"
          >
            <Text variant="headline" tone="danger">
              {t('socials.disconnect', { platform: t(`platform.${platform}`) })}
            </Text>
          </Pressable>
        ))
      )}
    </>
  );
}
