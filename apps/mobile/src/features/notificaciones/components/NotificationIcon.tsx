import type { NotificationType } from '@billete/shared';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Bell, ChatBubble, Check, Close, cx, Grid, Lock, Send } from '../../../ui';
import { Alert, Plus } from './icons';

/**
 * Icono redondo de cada tipo (S8): aceptado (✓), pagado (+), la marca te aceptó (candado), no se
 * aceptó (✕), el dinero llegó (avión de papel). Fondos suaves con tokens Luma, como los movimientos de Mi dinero: verde solo
 * para dinero, rojo para lo que salió mal, lila (selección) para lo demás. Es decorativo: el tipo
 * se dice con el título.
 */
const ICONS: Record<NotificationType, { tile: string; icon: ReactNode }> = {
  submission_accepted: { tile: 'bg-selected', icon: <Check color="link" /> },
  submission_rejected: { tile: 'bg-danger-soft', icon: <Close color="danger" /> },
  submission_paid: { tile: 'bg-money-soft', icon: <Plus color="money" /> },
  payout_completed: { tile: 'bg-selected', icon: <Send color="link" /> },
  payout_failed: { tile: 'bg-danger-soft', icon: <Alert color="danger" /> },
  access_approved: { tile: 'bg-selected', icon: <Lock color="link" /> },
  access_rejected: { tile: 'bg-fill', icon: <Close color="text2" /> },
  slots_opened: { tile: 'bg-selected', icon: <Grid color="link" /> },
  new_job: { tile: 'bg-selected', icon: <Grid color="link" /> },
  news: { tile: 'bg-fill', icon: <Bell color="text2" /> },
  support_reply: { tile: 'bg-selected', icon: <ChatBubble color="link" /> },
  chat_reply: { tile: 'bg-selected', icon: <ChatBubble color="link" /> },
};

const FALLBACK = { tile: 'bg-fill', icon: <Bell color="text2" /> };

export function NotificationIcon({ type }: { type: NotificationType | null }) {
  const { tile, icon } = type ? ICONS[type] : FALLBACK;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cx('h-11 w-11 items-center justify-center rounded-full', tile)}
    >
      {icon}
    </View>
  );
}
