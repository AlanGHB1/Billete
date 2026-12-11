import { useTranslation } from 'react-i18next';
import { WipScreen } from '../../src/features/onboarding';

// Provisional: R2 «Crear cuenta» llega en la tarea 3 de la fase 2.
export default function CrearCuenta() {
  const { t } = useTranslation('onboarding');
  return <WipScreen screenName={t('wip.screens.signUp')} task={3} />;
}
