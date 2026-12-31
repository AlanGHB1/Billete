import {
  formatMoney,
  type Kyc,
  type Payout,
  type PayoutAccount,
  type PayoutMethod,
  type PayoutMethodOption,
} from '@billete/shared';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import countryNames from '../../../../locales/es/countries.json';
import {
  Bubble,
  Button,
  ChevronRight,
  cx,
  Lock,
  MoneyText,
  PastelGradient,
  Screen,
  Header,
  Text,
} from '../../../ui';
import { ErrorBlock, LoadingBlock } from '../components/LoadStates';
import { MethodTile } from '../components/PayoutOption';
import { formatDayMonth } from '../format';
import { useKyc, usePayoutAccounts, usePayoutMethods, usePayouts } from '../queries';
import { MY_DATA_HREF, payoutHref, PROFILE_HREF, WITHDRAW_HREFS, WRITE_US_HREF } from '../routes';
import { useMethodDetail } from '../useMethodDetail';

const names: Readonly<Record<string, string>> = countryNames;

/** Una fila de «Tus cuentas»: la cuenta guardada de ese método, si la hay, y el método en el país. */
interface MethodRow {
  method: PayoutMethod;
  account: PayoutAccount | undefined;
  option: PayoutMethodOption | undefined;
}

/**
 * Primero las cuentas guardadas (también si su método ya no está en el país), luego los métodos
 * del país que aún no tienen cuenta. Qué métodos hay lo decide la API.
 */
function methodRows(accounts: PayoutAccount[], options: PayoutMethodOption[]): MethodRow[] {
  const sorted = [...accounts].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  const saved = sorted.map((account) => ({
    method: account.method,
    account,
    option: options.find((option) => option.method === account.method),
  }));
  const free = options
    .filter((option) => !accounts.some((account) => account.method === option.method))
    .map((option) => ({ method: option.method, account: undefined, option }));
  return [...saved, ...free];
}

/** Título de sección como en el mapa: gris y seminegrita, sobre la burbuja. */
function SectionLabel({ children }: { children: string }) {
  return (
    <Text
      variant="subhead"
      tone="secondary"
      className="px-1 font-semibold"
      accessibilityRole="header"
    >
      {children}
    </Text>
  );
}

/**
 * S6b · Cómo cobro (mapa 17-03-CC): las formas de cobro del país con la cuenta guardada
 * (enmascarada), los datos para cobrar y los retiros. Todo lo da la API; la app no decide qué
 * método hay ni cuánto cuesta.
 *
 * Cambiar o agregar otra cuenta pide un código que confirma que eres tú (CLAUDE.md §13), y ese
 * código aún no existe (la API responde `VERIFICATION_CODE_REQUIRED`). Hasta entonces, con una
 * cuenta ya guardada, «Cambiar» y «Agregar» explican que llega pronto (Diego, 27/12: «Pantalla
 * ahora, código después»). Sin ninguna cuenta, «Agregar» lleva a S5a2, que sí funciona.
 */
export function PayoutSettingsScreen() {
  const { t } = useTranslation('dinero');
  const router = useRouter();
  const methods = usePayoutMethods();
  const accounts = usePayoutAccounts();
  const kyc = useKyc();
  const payouts = usePayouts();
  const methodDetail = useMethodDetail();
  const [codeSoon, setCodeSoon] = useState(false);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace(PROFILE_HREF));

  const header = (
    <View className="gap-4">
      <Header onBack={goBack} />
      <View className="gap-2">
        <Text variant="largeTitle" accessibilityRole="header">
          {t('howPaid.title')}
        </Text>
        <Text variant="body" tone="secondary">
          {t('howPaid.subtitle')}
        </Text>
      </View>
    </View>
  );

  let accountsBlock: ReactNode;
  if (methods.isPending || accounts.isPending) {
    accountsBlock = <LoadingBlock label={t('loading')} />;
  } else if (methods.isError || accounts.isError) {
    accountsBlock = (
      <ErrorBlock
        title={t('howPaid.loadError')}
        error={methods.error ?? accounts.error}
        onRetry={() => void Promise.all([methods.refetch(), accounts.refetch()])}
      />
    );
  } else {
    const items = accounts.data.items;
    const rows = methodRows(items, methods.data.items);
    const primary = items.find((account) => account.isPrimary) ?? items[0];
    const country = methods.data.countryCode ? names[methods.data.countryCode] : undefined;
    const add = () =>
      items.length === 0 ? router.push(WITHDRAW_HREFS.account) : setCodeSoon(true);

    accountsBlock = (
      <View className="gap-3">
        <SectionLabel>
          {country ? t('howPaid.accountsIn', { country }) : t('howPaid.accounts')}
        </SectionLabel>
        {rows.length === 0 ? (
          <Bubble padded>
            <Text variant="body">{t('account.noMethods')}</Text>
          </Bubble>
        ) : (
          rows.map((row) => (
            <MethodCard
              key={row.account?.id ?? row.method}
              row={row}
              detail={row.option ? methodDetail(row.option) : t('howPaid.notInCountry')}
              onAdd={add}
            />
          ))
        )}
        {primary ? (
          <Button
            variant="soft"
            label={t('howPaid.change', { method: t(`methods.${primary.method}`) })}
            onPress={() => setCodeSoon(true)}
          />
        ) : null}
        {codeSoon ? <CodeSoonNotice onWriteUs={() => router.push(WRITE_US_HREF)} /> : null}
        <Text variant="subhead" tone="secondary" className="px-1">
          {t('howPaid.note')}
        </Text>
      </View>
    );
  }

  return (
    <Screen refreshable className="gap-8">
      {header}
      {accountsBlock}

      <View className="gap-3">
        <SectionLabel>{t('howPaid.dataTitle')}</SectionLabel>
        {kyc.isPending ? (
          <LoadingBlock label={t('loading')} />
        ) : kyc.isError ? (
          <ErrorBlock
            title={t('howPaid.dataError')}
            error={kyc.error}
            onRetry={() => void kyc.refetch()}
          />
        ) : (
          <PayoutDataCard kyc={kyc.data} onPress={() => router.push(MY_DATA_HREF)} />
        )}
      </View>

      <View className="gap-3">
        <SectionLabel>{t('howPaid.payoutsTitle')}</SectionLabel>
        {payouts.isPending ? (
          <LoadingBlock label={t('loading')} />
        ) : payouts.isError ? (
          <ErrorBlock
            title={t('howPaid.payoutsError')}
            error={payouts.error}
            onRetry={() => void payouts.refetch()}
          />
        ) : payouts.data.items.length === 0 ? (
          <Bubble padded>
            <Text variant="body" tone="secondary">
              {t('howPaid.noPayouts')}
            </Text>
          </Bubble>
        ) : (
          <Bubble>
            <PastelGradient />
            {payouts.data.items.map((payout, index) => (
              <PayoutRow
                key={payout.id}
                payout={payout}
                separator={index < payouts.data.items.length - 1}
                onPress={() => router.push(payoutHref(payout.id))}
              />
            ))}
          </Bubble>
        )}
      </View>

      <View className="flex-row gap-2 px-1" accessible>
        <View className="pt-0.5">
          <Lock size={16} color="text2" />
        </View>
        <Text variant="subhead" tone="secondary" className="min-w-0 flex-1">
          {t('howPaid.lock')}
        </Text>
      </View>
    </Screen>
  );
}

/** Tarjeta de un método: cuadrito, nombre, cuenta (o cuándo llega y cuánto cuesta) y su acción. */
function MethodCard({ row, detail, onAdd }: { row: MethodRow; detail: string; onAdd: () => void }) {
  const { t } = useTranslation('dinero');
  const name = t(`methods.${row.method}`);
  return (
    <Bubble className="min-h-[76px] flex-row items-center gap-3 px-4 py-3">
      <MethodTile method={row.method} />
      <View
        className="min-w-0 flex-1 gap-0.5"
        accessible
        accessibilityLabel={[
          name,
          row.account?.destinationMasked ?? detail,
          row.account?.isPrimary ? t('howPaid.primary') : null,
        ]
          .filter(Boolean)
          .join('. ')}
      >
        <Text variant="headline">{name}</Text>
        <Text variant="subhead" tone="secondary">
          {row.account ? row.account.destinationMasked : detail}
        </Text>
      </View>
      {row.account ? (
        row.account.isPrimary ? (
          <View className="rounded-full bg-selected px-3 py-1.5">
            <Text variant="callout" tone="link" className="font-semibold">
              {t('howPaid.primary')}
            </Text>
          </View>
        ) : null
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('howPaid.addA11y', { method: name })}
          onPress={onAdd}
          className="min-h-11 items-center justify-center rounded-full bg-selected px-4 active:opacity-80"
        >
          <Text variant="headline" tone="link">
            {t('howPaid.add')}
          </Text>
        </Pressable>
      )}
    </Bubble>
  );
}

/** Aviso provisional mientras no existe el código para cambiar la cuenta. */
function CodeSoonNotice({ onWriteUs }: { onWriteUs: () => void }) {
  const { t } = useTranslation('dinero');
  return (
    <Bubble padded className="gap-3">
      <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" className="gap-1">
        <Text variant="headline">{t('howPaid.codeSoonTitle')}</Text>
        <Text variant="subhead" tone="secondary">
          {t('howPaid.codeSoon')}
        </Text>
      </View>
      <Button variant="link" label={t('howPaid.writeUs')} onPress={onWriteUs} />
    </Bubble>
  );
}

/** «Tus datos para cobrar»: nombre y documento enmascarado · ciudad. Toca para ver Mis datos. */
function PayoutDataCard({ kyc, onPress }: { kyc: Kyc; onPress: () => void }) {
  const { t } = useTranslation('dinero');
  if (!kyc.kyc) {
    return (
      <Bubble padded>
        <Text variant="body" tone="secondary">
          {t('howPaid.dataMissing')}
        </Text>
      </Bubble>
    );
  }
  const detail = t('movements.detail', { what: kyc.kyc.documentNumberMasked, date: kyc.kyc.city });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('howPaid.dataA11y', { name: kyc.kyc.legalName, detail })}
      onPress={onPress}
      className="active:opacity-80"
    >
      <Bubble className="min-h-[76px] flex-row items-center gap-3 px-4 py-3">
        <PastelGradient />
        <View className="min-w-0 flex-1 gap-0.5">
          <Text variant="headline">{kyc.kyc.legalName}</Text>
          <Text variant="subhead" tone="secondary">
            {detail}
          </Text>
          {kyc.status === 'pending' ? (
            <Text variant="subhead" tone="pending">
              {t('howPaid.dataPending')}
            </Text>
          ) : null}
        </View>
        <ChevronRight />
      </Bubble>
    </Pressable>
  );
}

/** Una fila de «Tus retiros»: a dónde, cuándo y cómo va, y lo que salió de tu Billetera. */
function PayoutRow({
  payout,
  separator,
  onPress,
}: {
  payout: Payout;
  separator: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation('dinero');
  const method = t(`methods.${payout.method}`);
  const inFlight = payout.status === 'requested' || payout.status === 'processing';
  const returned = payout.status === 'failed' || payout.status === 'reversed';
  const title = inFlight
    ? t('movements.payoutInFlight', { method })
    : returned
      ? t('movements.payoutReturned', { method })
      : t('movements.payoutDone', { method });
  const state = inFlight
    ? t('howPaid.state.onTheWay')
    : returned
      ? t('howPaid.state.returned')
      : t('howPaid.state.arrived');
  const subtitle = t('movements.detail', { what: formatDayMonth(payout.createdAt), date: state });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('movements.a11y', {
        title,
        subtitle,
        amount: formatMoney(payout.amountCents),
      })}
      onPress={onPress}
      className={cx(
        'min-h-16 flex-row items-center gap-3 px-4 py-3 active:opacity-80',
        separator && 'border-b border-separator',
      )}
    >
      <View className="min-w-0 flex-1 gap-0.5">
        <Text variant="headline">{title}</Text>
        <Text variant="subhead" tone="secondary">
          {subtitle}
        </Text>
      </View>
      {returned ? (
        // Volvió a tu Billetera: sin signo, en gris (el detalle está en Movimientos).
        <Text variant="headline" tone="secondary">
          {formatMoney(payout.amountCents)}
        </Text>
      ) : (
        <MoneyText cents={-payout.amountCents} sign="always" variant="headline" />
      )}
    </Pressable>
  );
}
