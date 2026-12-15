import { useTranslation } from 'react-i18next';
import { WipScreen } from '../../src/features/onboarding';

// Provisional: el detalle del trabajo (S3) llega en la fase 3. Aquí vuelve «Solo mirar» (S0c, S0d).
export default function Trabajo() {
  const { t } = useTranslation('onboarding');
  return <WipScreen screenName={t('wip.screens.job')} phase={3} />;
}
