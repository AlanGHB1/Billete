import { useTranslation } from 'react-i18next';
import { WipScreen } from '../../onboarding';

/** S6c · Mis redes: llega al conectar TikTok (fase 4). Provisional. */
export function SocialAccountsScreen() {
  const { t } = useTranslation('perfil');
  return <WipScreen screenName={t('wip.socials')} phase={4} />;
}
