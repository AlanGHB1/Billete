import { SOCIAL_PLATFORMS, type SocialAccount, type SocialPlatform } from '@billete/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { newIdempotencyKey } from '../../../lib/api';
import { useErrorText } from '../../../lib/useErrorText';
import {
  Bubble,
  Button,
  Check,
  FormCard,
  Lock,
  Screen,
  SheetHeader,
  Text,
  TikTok,
} from '../../../ui';
import { Eye, Instagram } from '../components/icons';
import { ErrorState, LoadingState } from '../components/StateViews';
import { useConnectSocial, useSocialAccounts } from '../queries';
import { publicarRoutes } from '../routes';

function PlatformIcon({ platform, size = 28 }: { platform: SocialPlatform; size?: number }) {
  return platform === 'tiktok' ? (
    <TikTok size={size} color="onAction" />
  ) : (
    <Instagram size={size} color="onAction" />
  );
}

function PlatformTile({ platform, children }: { platform: SocialPlatform; children?: ReactNode }) {
  return (
    <View
      className="h-14 w-14 items-center justify-center rounded-tile bg-action"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <PlatformIcon platform={platform} />
      {children}
    </View>
  );
}

/**
 * S4b · Conecta tus redes (1.ª vez) y S4c · Redes conectadas. Sin ninguna red conectada se ve S4b;
 * con alguna, S4c. Con `campaignId` (viene de «Subir mi video»), S4c sigue a S4a; sin él (Perfil),
 * «Listo» cierra.
 *
 * El login de la red es de prueba (ver `socialLogin.ts`): la API usa un proveedor falso.
 */
export function ConnectSocialScreen() {
  const { t } = useTranslation('publicar');
  const router = useRouter();
  const { campaignId } = useLocalSearchParams<{ campaignId?: string }>();
  const accounts = useSocialAccounts();
  const close = () => (router.canGoBack() ? router.back() : router.replace(publicarRoutes.home));

  return (
    <Screen sheet className="gap-6">
      <SheetHeader
        title={campaignId ? t('connect.sheetTitle') : t('connect.sheetTitleProfile')}
        onClose={close}
      />
      {accounts.isPending ? (
        <LoadingState />
      ) : accounts.isError ? (
        <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />
      ) : (
        <ConnectContent
          accounts={accounts.data.items}
          campaignId={campaignId}
          onClose={close}
          onUpload={(id) => router.replace(publicarRoutes.submit(id))}
        />
      )}
    </Screen>
  );
}

function ConnectContent({
  accounts,
  campaignId,
  onClose,
  onUpload,
}: {
  accounts: SocialAccount[];
  campaignId: string | undefined;
  onClose: () => void;
  onUpload: (campaignId: string) => void;
}) {
  const { t } = useTranslation('publicar');
  const errorText = useErrorText();
  const connect = useConnectSocial();
  const [connecting, setConnecting] = useState<SocialPlatform | null>(null);
  // Una clave por intento: si falla la red y vuelve a tocar, se repite la misma.
  const [keys, setKeys] = useState<Record<SocialPlatform, string>>(() => ({
    tiktok: newIdempotencyKey(),
    instagram: newIdempotencyKey(),
  }));

  const active = accounts.filter((account) => account.status === 'active');
  const byPlatform = (platform: SocialPlatform) =>
    accounts.find((account) => account.platform === platform);

  const start = (platform: SocialPlatform) => {
    setConnecting(platform);
    connect.mutate(
      { platform, idempotencyKey: keys[platform] },
      {
        onSuccess: () => setKeys((current) => ({ ...current, [platform]: newIdempotencyKey() })),
        onSettled: () => setConnecting(null),
      },
    );
  };

  const connectButton = (platform: SocialPlatform) => {
    const name = t(`platform.${platform}`);
    return (
      <Button
        variant="soft"
        label={t('connect.connect')}
        accessibilityLabel={t('connect.connectA11y', { platform: name })}
        loading={connecting === platform}
        disabled={connecting !== null}
        onPress={() => start(platform)}
        className="px-4"
      />
    );
  };

  const error = connect.error ? (
    <Text variant="subhead" tone="danger" accessibilityRole="alert">
      {errorText(connect.error)}
    </Text>
  ) : null;

  // ── S4b: ninguna red conectada ──
  const first = active[0];
  if (!first) {
    return (
      <>
        <View className="gap-2">
          <Text variant="title1" accessibilityRole="header">
            {t('connect.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('connect.body')}
          </Text>
        </View>
        <View className="gap-3">
          {SOCIAL_PLATFORMS.map((platform) => {
            const expired = byPlatform(platform)?.status === 'expired';
            const name = t(`platform.${platform}`);
            return (
              <Bubble key={platform} padded className="flex-row items-center gap-3">
                <PlatformTile platform={platform} />
                <View className="min-w-0 flex-1 gap-0.5">
                  <Text variant="headline">{name}</Text>
                  <Text variant="subhead" tone="secondary">
                    {expired ? t('connect.expired', { platform: name }) : t('connect.enter')}
                  </Text>
                </View>
                {connectButton(platform)}
              </Bubble>
            );
          })}
        </View>
        <FormCard className="gap-3">
          <View className="flex-row items-start gap-3">
            <Lock size={20} color="link" />
            <Text variant="body" className="flex-1">
              {t('connect.privacyPosts')}
            </Text>
          </View>
          <View className="flex-row items-start gap-3">
            <Eye size={20} color="link" />
            <Text variant="body" className="flex-1">
              {t('connect.privacyViews')}
            </Text>
          </View>
        </FormCard>
        {error}
        <Button variant="soft" label={t('connect.notNow')} onPress={onClose} />
      </>
    );
  }

  // ── S4c: ya hay una red conectada ──
  const latest = [...active].sort((a, b) => b.connectedAt.localeCompare(a.connectedAt))[0] ?? first;
  const latestName = t(`platform.${latest.platform}`);
  return (
    <>
      <View className="items-center gap-3 pt-2">
        <View>
          <View
            className="h-24 w-24 items-center justify-center rounded-card bg-action"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <PlatformIcon platform={latest.platform} size={48} />
          </View>
          <View className="absolute -bottom-2 -right-2 h-9 w-9 items-center justify-center rounded-full border-2 border-bg bg-action">
            <Check size={18} color="onAction" />
          </View>
        </View>
        <Text variant="title1" accessibilityRole="header" className="text-center">
          {t('connect.doneTitle', { platform: latestName })}
        </Text>
        <Text variant="body" tone="secondary" className="text-center">
          {t('connect.doneBody')}
        </Text>
      </View>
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
                    : t('connect.optional')}
                </Text>
              </View>
              {connectButton(platform)}
            </Bubble>
          );
        })}
      </View>
      {error}
      {campaignId ? (
        <Button label={t('connect.upload')} onPress={() => onUpload(campaignId)} />
      ) : (
        <Button label={t('connect.done')} onPress={onClose} />
      )}
    </>
  );
}
