import type { ThemePref } from '@billete/shared';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme';
import { IconButton } from './IconButton';
import { Moon, Sun, ThemeAuto } from './icons';

/** Orden al tocar: como el teléfono → claro → oscuro → como el teléfono. */
const NEXT: Record<ThemePref, ThemePref> = { system: 'light', light: 'dark', dark: 'system' };

/**
 * Botón pequeño para elegir el tema a mano (Diego, 11/12). El icono dice el modo elegido:
 * medio círculo = como el teléfono, sol = claro, luna = oscuro.
 *
 * Provisional: el sitio definitivo es Perfil › Ajustes (S6), que además lo guardará.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useTranslation('common');
  const { preference, setPreference } = useTheme();
  const next = NEXT[preference];
  const icon =
    preference === 'light' ? (
      <Sun size={20} color="text2" />
    ) : preference === 'dark' ? (
      <Moon size={20} color="text2" />
    ) : (
      <ThemeAuto size={20} color="text2" />
    );

  return (
    <IconButton
      accessibilityLabel={t('theme.toggleA11y', {
        current: t(`theme.${preference}`),
        next: t(`theme.${next}`),
      })}
      icon={icon}
      onPress={() => setPreference(next)}
      className={className}
    />
  );
}
