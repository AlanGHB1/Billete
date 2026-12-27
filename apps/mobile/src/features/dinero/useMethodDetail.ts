import { formatMoney, type PayoutMethodOption } from '@billete/shared';
import { useTranslation } from 'react-i18next';
import { etaKey } from './format';

/** «Llega en minutos · cuesta $0.50»: cuándo llega y cuánto cuesta, tal como lo da la API. */
export function useMethodDetail() {
  const { t } = useTranslation('dinero');
  return (option: PayoutMethodOption) => {
    const eta = etaKey(option.etaTextKey);
    const cost =
      option.feeCents > 0
        ? t('methods.costs', { amount: formatMoney(option.feeCents) })
        : t('methods.free');
    return eta ? t('movements.detail', { what: t(`eta.${eta}.arrives`), date: cost }) : cost;
  };
}
