import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { IconButton, Person } from '../../../ui';

/**
 * Avatar redondo que abre Perfil (S6), arriba a la derecha de Inicio y Trabajos. Sin foto todavía:
 * la silueta sobre lila. La pantalla `/perfil` la construye otra tarea.
 */
export function ProfileButton() {
  const { t } = useTranslation('trabajos');
  const router = useRouter();
  return (
    <IconButton
      accessibilityLabel={t('home.profile')}
      icon={<Person color="link" />}
      className="bg-selected"
      onPress={() => router.push('/perfil')}
    />
  );
}
