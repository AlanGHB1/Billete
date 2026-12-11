import { useTranslation } from 'react-i18next';
import { WipScreen } from '../../src/features/onboarding';

// Provisional: R2b «Entrar» llega en la tarea 3 de la fase 2.
export default function Entrar() {
  const { t } = useTranslation('onboarding');
  return <WipScreen screenName={t('wip.screens.login')} task={3} />;
}
