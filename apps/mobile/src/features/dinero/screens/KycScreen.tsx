import { kycUpsertSchema, type KycUpsert } from '@billete/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useErrorText } from '../../../lib/useErrorText';
import { Button, Field, FormCard, Lock, Screen, Text } from '../../../ui';
import { FlowHeader } from '../components/FlowHeader';
import { InlineError } from '../components/LoadStates';
import { documentLabel } from '../format';
import { useKyc, usePayoutAccounts, usePayoutMethods, useSaveKyc } from '../queries';
import { MONEY_HREF, nextStepParams, stepOf, WITHDRAW_HREFS } from '../routes';

const FIELDS = ['legalName', 'documentNumber', 'city', 'address'] as const;

/**
 * S5a · Tus datos (1.ª vez): «Antes de tu primer retiro». `PUT /v1/me/kyc`, validado con
 * `kycUpsertSchema` de `@billete/shared` (el mismo que usa la API). Documento y dirección se
 * mandan una vez y la API los guarda cifrados; nunca vuelven.
 */
export function KycScreen() {
  const { t } = useTranslation('dinero');
  const router = useRouter();
  const params = useLocalSearchParams<{ paso?: string; de?: string }>();
  const step = stepOf(params.paso, params.de);
  const kyc = useKyc();
  const methods = usePayoutMethods();
  const accounts = usePayoutAccounts();
  const save = useSaveKyc();
  const errorText = useErrorText();
  const doc = documentLabel(kyc.data?.kyc?.documentType, methods.data?.countryCode);

  const { control, handleSubmit, formState } = useForm<KycUpsert>({
    resolver: zodResolver(kycUpsertSchema),
    mode: 'onTouched',
    defaultValues: { legalName: '', documentNumber: '', city: '', address: '' },
  });

  // Se lee aquí (y no dentro de `Controller`) para que react-hook-form avise al cambiar.
  const submitted = formState.isSubmitted;

  const submit = handleSubmit((form) => {
    save.mutate(form, {
      onSuccess: () => {
        const needsAccount = (accounts.data?.items.length ?? 0) === 0;
        router.replace({
          pathname: needsAccount ? WITHDRAW_HREFS.account : WITHDRAW_HREFS.amount,
          params: nextStepParams(step),
        });
      },
    });
  });

  const labels: Record<(typeof FIELDS)[number], string> = {
    legalName: t(`kyc.legalName.${doc}`),
    documentNumber: t(`kyc.documentNumber.${doc}`),
    city: t('kyc.city'),
    address: t('kyc.address'),
  };

  return (
    <Screen className="gap-6">
      <View className="gap-4">
        <FlowHeader step={step} onClose={() => router.dismissTo(MONEY_HREF)} />
        <View className="gap-2">
          <Text variant="title1" accessibilityRole="header">
            {t('kyc.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('kyc.subtitle')}
          </Text>
        </View>
      </View>

      <FormCard>
        {FIELDS.map((name) => (
          <Controller
            key={name}
            control={control}
            name={name}
            render={({ field, fieldState }) => (
              <Field
                label={labels[name]}
                placeholder={
                  name === 'documentNumber' ? t(`kyc.documentPlaceholder.${doc}`) : undefined
                }
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={
                  fieldState.error && (fieldState.isTouched || submitted)
                    ? t(`kyc.errors.${name}`)
                    : undefined
                }
                autoCapitalize={name === 'documentNumber' ? 'characters' : 'words'}
                autoCorrect={false}
                multiline={name === 'address'}
                textContentType={
                  name === 'legalName'
                    ? 'name'
                    : name === 'city'
                      ? 'addressCity'
                      : name === 'address'
                        ? 'fullStreetAddress'
                        : 'none'
                }
              />
            )}
          />
        ))}
      </FormCard>

      <View className="flex-row items-center gap-2 px-1">
        <Lock size={16} color="text2" />
        <Text variant="footnote" tone="secondary" className="flex-1">
          {t('kyc.protected')}
        </Text>
      </View>

      <InlineError message={save.isError ? errorText(save.error) : undefined} />

      <Button
        label={t('flow.saveAndContinue')}
        loading={save.isPending}
        onPress={() => void submit()}
      />
    </Screen>
  );
}
