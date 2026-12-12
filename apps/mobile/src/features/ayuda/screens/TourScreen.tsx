import { useTranslation } from 'react-i18next';
import { WipScreen } from '../../onboarding';

/** Recorridos guiados (coach marks): llegan en la fase 9. Provisional. */
export function TourScreen() {
  const { t } = useTranslation('ayuda');
  return <WipScreen screenName={t('wip.tour')} phase={9} />;
}
