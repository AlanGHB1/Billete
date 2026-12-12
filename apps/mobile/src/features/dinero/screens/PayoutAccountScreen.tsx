import {
  formatMoney,
  payoutAccountCreateSchema,
  type PayoutMethod,
  type PayoutMethodOption,
} from '@billete/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { newIdempotencyKey } from '../../../lib/api';
import { useErrorText } from '../../../lib/useErrorText';
import { Button, Field, FormCard, Screen, Text } from '../../../ui';
import { FlowHeader } from '../components/FlowHeader';
import { ErrorBlock, InlineError, LoadingBlock } from '../components/LoadStates';
import { PayoutOption } from '../components/PayoutOption';
import { etaKey } from '../format';
import { useCreatePayoutAccount, usePayoutMethods } from '../queries';
import { MONEY_HREF, nextStepParams, stepOf, WITHDRAW_HREFS } from '../routes';

function useMethodDetail() {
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

/**
 * S5a2 · Cuenta para cobrar (1.ª vez): PayPal (correo) o Binance (Pay ID), con los métodos
 * activos en el país (`GET /v1/me/payout-methods`). Guarda con `POST /v1/me/payout-accounts`.
 *
 * Con `corregir=1` viene de S5·! «Corregir mi correo». Hoy la API pide un código para cambiar
 * la cuenta (`VERIFICATION_CODE_REQUIRED`) que aún no existe: se muestra ese texto.
 */
export function PayoutAccountScreen() {
  const { t } = useTranslation('dinero');
  const router = useRouter();
  const params = useLocalSearchParams<{ paso?: string; de?: string; corregir?: string }>();
  const fixing = params.corregir === '1';
  const step = fixing ? null : stepOf(params.paso, params.de);
  const methods = usePayoutMethods();
  const create = useCreatePayoutAccount();
  const errorText = useErrorText();
  const methodDetail = useMethodDetail();
  const [chosen, setChosen] = useState<PayoutMethod | null>(null);
  const [destination, setDestination] = useState('');
  const [touched, setTouched] = useState(false);
  // Una clave por pedido distinto; si se reintenta lo mismo, la misma clave (no duplica).
  const attempt = useRef<{ body: string; key: string } | null>(null);

  const close = () => router.dismissTo(MONEY_HREF);
  const header = (
    <View className="gap-4">
      <FlowHeader step={step} onClose={close} />
      <View className="gap-2">
        <Text variant="title1" accessibilityRole="header">
          {fixing ? t('account.titleFix') : t('account.title')}
        </Text>
        <Text variant="body" tone="secondary">
          {fixing ? t('account.subtitleFix') : t('account.subtitle')}
        </Text>
      </View>
    </View>
  );

  if (methods.isPending) {
    return (
      <Screen className="gap-6">
        {header}
        <LoadingBlock label={t('loading')} />
      </Screen>
    );
  }
  if (methods.isError) {
    return (
      <Screen className="gap-6">
        {header}
        <ErrorBlock
          title={t('loadError')}
          error={methods.error}
          onRetry={() => void methods.refetch()}
        />
      </Screen>
    );
  }

  const options = methods.data.items;
  const method = chosen ?? options[0]?.method ?? null;
  const parsed = method ? payoutAccountCreateSchema.safeParse({ method, destination }) : null;
  const invalid = !parsed?.success;
  const fieldError =
    invalid && touched && method
      ? method === 'paypal'
        ? t('account.paypalError')
        : t('account.binanceError')
      : undefined;

  const submit = () => {
    setTouched(true);
    if (!parsed?.success) return;
    const body = JSON.stringify(parsed.data);
    const previous = attempt.current;
    const key = previous && previous.body === body ? previous.key : newIdempotencyKey();
    attempt.current = { body, key };
    create.mutate(
      { input: parsed.data, idempotencyKey: key },
      {
        onSuccess: () => {
          if (fixing) {
            close();
            return;
          }
          router.replace({ pathname: WITHDRAW_HREFS.amount, params: nextStepParams(step) });
        },
      },
    );
  };

  if (options.length === 0 || !method) {
    return (
      <Screen className="gap-6">
        {header}
        <Text variant="body">{t('account.noMethods')}</Text>
        <Button label={t('flow.backToMoney')} onPress={close} />
      </Screen>
    );
  }

  return (
    <Screen className="gap-6">
      {header}

      <View
        className="gap-3"
        accessibilityRole="radiogroup"
        accessibilityLabel={t('account.methodsLabel')}
      >
        {options.map((option) => (
          <PayoutOption
            key={option.method}
            method={option.method}
            detail={methodDetail(option)}
            selected={option.method === method}
            onPress={() => {
              setChosen(option.method);
              setDestination('');
              setTouched(false);
              create.reset();
            }}
          />
        ))}
      </View>

      <FormCard>
        <Field
          label={method === 'paypal' ? t('account.paypalLabel') : t('account.binanceLabel')}
          placeholder={
            method === 'paypal' ? t('account.paypalPlaceholder') : t('account.binancePlaceholder')
          }
          hint={method === 'paypal' ? t('account.paypalHint') : t('account.binanceHint')}
          error={fieldError}
          value={destination}
          onChangeText={(text) => {
            setDestination(text);
            if (create.isError) create.reset();
          }}
          onBlur={() => setTouched(true)}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType={method === 'paypal' ? 'email-address' : 'number-pad'}
          textContentType={method === 'paypal' ? 'emailAddress' : 'none'}
          autoComplete={method === 'paypal' ? 'email' : 'off'}
        />
      </FormCard>

      <InlineError message={create.isError ? errorText(create.error) : undefined} />

      <Button
        label={t('flow.saveAndContinue')}
        loading={create.isPending}
        disabled={touched && invalid}
        onPress={submit}
      />
    </Screen>
  );
}
