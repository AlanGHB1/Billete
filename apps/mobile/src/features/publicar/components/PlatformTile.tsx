import type { SocialPlatform } from '@billete/shared';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { TikTok } from '../../../ui';
import { Instagram } from './icons';

/** Logo de la red, en el color sobre la acción. Decorativo: el nombre va al lado. */
export function PlatformIcon({ platform, size = 28 }: { platform: SocialPlatform; size?: number }) {
  return platform === 'tiktok' ? (
    <TikTok size={size} color="onAction" />
  ) : (
    <Instagram size={size} color="onAction" />
  );
}

/** Cuadrito con el logo de la red (S4b, S4c, S6c). */
export function PlatformTile({
  platform,
  children,
}: {
  platform: SocialPlatform;
  children?: ReactNode;
}) {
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
