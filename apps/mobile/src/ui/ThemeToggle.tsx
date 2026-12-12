import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme';
import { IconButton } from './IconButton';
import { Moon, Sun } from './icons';

/**
 * Botón pequeño para cambiar entre claro y oscuro (Diego, 11/12: solo esos dos). El icono dice el
 * modo que se ve: sol = claro, luna = oscuro. Al abrir, la app empieza como el teléfono (Alan).
 *
 * Lo elegido se guarda en el teléfono (igual que en Perfil › Tema). Se queda en la Bienvenida
 * mientras Diego quiera ver los dos modos sin entrar (decisiones.md, 2026-12-12); el sitio
 * definitivo, con «Como el teléfono», es Perfil › Tema.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useTranslation('common');
  const { scheme, setPreference } = useTheme();
  const next = scheme === 'dark' ? 'light' : 'dark';

  return (
    <IconButton
      accessibilityLabel={t('theme.toggleA11y', {
        current: t(`theme.${scheme}`),
        next: t(`theme.${next}`),
      })}
      icon={scheme === 'dark' ? <Moon size={20} color="text2" /> : <Sun size={20} color="text2" />}
      onPress={() => setPreference(next)}
      className={className}
    />
  );
}
