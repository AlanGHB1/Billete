import { useTranslation } from 'react-i18next';
import { WipScreen } from '../../src/features/onboarding';

// Provisional: S7a «Escríbenos» llega en la fase 8 (Comunicación). Desde R2d «No tengo ninguno
// de los dos» la persona pedirá aquí ayuda para recuperar su cuenta.
export default function Escribenos() {
  const { t } = useTranslation('onboarding');
  return <WipScreen screenName={t('wip.screens.contactUs')} phase={8} />;
}
