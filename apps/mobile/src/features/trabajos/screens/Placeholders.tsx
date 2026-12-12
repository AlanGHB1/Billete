import { useTranslation } from 'react-i18next';
import { WipScreen } from '../../onboarding';

/**
 * Pantallas provisionales a las que ya llevan los botones de la fase 3. Cada una la sustituye la
 * tarea que construye la pantalla de verdad.
 */

/** S4 · Mi trabajo (y S4·fin): fase 4. Aquí lleva «Quiero este trabajo». */
export function MyJobPlaceholder() {
  const { t } = useTranslation('trabajos');
  return <WipScreen screenName={t('wip.myJob')} phase={4} />;
}

/** S5 · Mi dinero (pestaña): fase 6. */
export function MoneyTabPlaceholder() {
  const { t } = useTranslation('trabajos');
  return <WipScreen screenName={t('wip.money')} phase={6} inTab />;
}

/** S7 · Ayuda (pestaña): fase 8. */
export function HelpTabPlaceholder() {
  const { t } = useTranslation('trabajos');
  return <WipScreen screenName={t('wip.help')} phase={8} inTab />;
}

/** S8 · Notificaciones (la campana de Inicio): fase 8. */
export function NotificationsPlaceholder() {
  const { t } = useTranslation('trabajos');
  return <WipScreen screenName={t('wip.notifications')} phase={8} />;
}
