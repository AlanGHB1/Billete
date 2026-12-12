import { useTranslation } from 'react-i18next';
import { WipScreen } from '../../onboarding';

/** S6b · Cómo cobro: llega con los retiros (fase 7). Provisional. */
export function PayoutMethodsScreen() {
  const { t } = useTranslation('perfil');
  return <WipScreen screenName={t('wip.payout')} phase={7} />;
}

/** S6c · Mis redes: llega al conectar TikTok (fase 4). Provisional. */
export function SocialAccountsScreen() {
  const { t } = useTranslation('perfil');
  return <WipScreen screenName={t('wip.socials')} phase={4} />;
}
