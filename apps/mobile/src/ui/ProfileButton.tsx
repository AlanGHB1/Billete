import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { IconButton } from './IconButton';
import { Person } from './icons';

/**
 * Avatar redondo que abre Perfil (S6), arriba a la derecha de las cuatro pestañas (Inicio,
 * Trabajos, Mi dinero y Ayuda), como en el mapa. Sin foto: la silueta sobre lila.
 */
export function ProfileButton() {
  const { t } = useTranslation('common');
  const router = useRouter();
  return (
    <IconButton
      accessibilityLabel={t('profileA11y')}
      icon={<Person color="link" />}
      className="bg-selected"
      onPress={() => router.push('/perfil')}
    />
  );
}
