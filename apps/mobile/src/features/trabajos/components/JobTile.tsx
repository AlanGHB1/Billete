import type { CampaignCategory } from '@billete/shared';
import type { Palette } from '@billete/ui-tokens';
import type { JSX } from 'react';
import { Image, View } from 'react-native';
import { cx, Film, Heart, Lock, Scissors, VideoCamera, type IconProps } from '../../../ui';

const CATEGORY_ICON: Record<CampaignCategory, (props: IconProps) => JSX.Element> = {
  clip: Film,
  edit: Scissors,
  fan_page: Heart,
  on_camera: VideoCamera,
};

export function CategoryIcon({
  category,
  size,
  color = 'link',
}: {
  category: CampaignCategory;
  size?: number;
  color?: keyof Palette;
}) {
  const Icon = CATEGORY_ICON[category];
  return <Icon size={size} color={color} />;
}

const SIZE_CLASS = { large: 'h-[72px] w-[72px]', medium: 'h-14 w-14' } as const;

/**
 * Icono cuadrado de un trabajo (estilo icono de app). Con foto, la foto; sin foto (el seed no trae
 * imágenes), el icono de su categoría sobre lila. Con candado, una privada vista sin sesión.
 * Es decorativo: el nombre del trabajo va al lado.
 */
export function JobTile({
  category,
  imageUrl,
  locked = false,
  size = 'large',
}: {
  category?: CampaignCategory;
  imageUrl?: string | null;
  locked?: boolean;
  size?: keyof typeof SIZE_CLASS;
}) {
  const iconSize = size === 'large' ? 32 : 26;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cx(
        'items-center justify-center overflow-hidden rounded-tile',
        locked ? 'bg-fill' : 'bg-selected',
        SIZE_CLASS[size],
      )}
    >
      {imageUrl && !locked ? (
        <Image source={{ uri: imageUrl }} className="h-full w-full" resizeMode="cover" />
      ) : locked || !category ? (
        <View className="h-11 w-11 items-center justify-center rounded-full bg-surface">
          <Lock size={22} color="text" />
        </View>
      ) : (
        <CategoryIcon category={category} size={iconSize} />
      )}
    </View>
  );
}
