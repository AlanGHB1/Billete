import { useTranslation } from 'react-i18next';
import { WipScreen } from '../../src/features/onboarding';

// Provisional: «Solo mirar» (S0a y la hoja S0b) llega en la tarea 7 de la fase 2.
export default function Mirar() {
  const { t } = useTranslation('onboarding');
  return <WipScreen screenName={t('wip.screens.guest')} task={7} />;
}
