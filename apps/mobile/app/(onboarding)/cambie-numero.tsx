import { useTranslation } from 'react-i18next';
import { WipScreen } from '../../src/features/onboarding';

// Provisional: R2d «¿Cambiaste de número?» llega más adelante (necesita soporte y verificación).
export default function CambieNumero() {
  const { t } = useTranslation('onboarding');
  return <WipScreen screenName={t('wip.screens.changedNumber')} />;
}
