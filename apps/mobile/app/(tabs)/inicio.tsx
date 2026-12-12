import { useTranslation } from 'react-i18next';
import { WipScreen } from '../src/features/onboarding';

// Provisional: Inicio (S1) llega en la fase 3.
export default function Inicio() {
  const { t } = useTranslation('onboarding');
  return <WipScreen screenName={t('wip.screens.home')} phase={3} />;
}
