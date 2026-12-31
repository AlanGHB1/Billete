import { personNameSchema, type Kyc } from '@billete/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { z } from 'zod';
import { useErrorText } from '../../../lib/useErrorText';
import { Avatar, Bubble, Button, Field, FormCard, Header, Lock, Screen, Text } from '../../../ui';
import { LoadState } from '../components/LoadState';
// «Tus datos» son de Mi dinero: una sola caché, así se ven aquí en cuanto se guardan al retirar.
import { useKyc } from '../../dinero';
import { useMe, useUpdateMe } from '../queries';
import type { Me } from '../types';

const formSchema = z.object({ firstName: personNameSchema, lastName: personNameSchema });
type FormValues = z.infer<typeof formSchema>;

/** Nombre y apellido de la cuenta. Las cuentas viejas solo traen `name`: se parte en dos. */
function namesOf(me: Me): FormValues {
  if (me.firstName || me.lastName) {
    return { firstName: me.firstName ?? '', lastName: me.lastName ?? '' };
  }
  const [firstName = '', ...rest] = me.name.trim().split(/\s+/);
  return { firstName, lastName: rest.join(' ') };
}

/**
 * S6a · Mis datos. Se cambian nombre y apellido (`PATCH /v1/me`, dos campos como en R2). El
 * teléfono no se cambia aquí (hace falta confirmar el número nuevo). «Para cobrar» es solo de
 * lectura: el documento llega enmascarado y la dirección no vuelve (CLAUDE.md §13). La foto
 * espera a poder subir archivos: por ahora, las iniciales.
 */
export function MyDataScreen() {
  const { t } = useTranslation('perfil');
  const router = useRouter();
  const me = useMe();
  const kyc = useKyc();
  const update = useUpdateMe();
  const errorText = useErrorText();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/perfil'));

  const { control, handleSubmit, reset, formState } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { firstName: '', lastName: '' },
  });

  useEffect(() => {
    if (me.data) reset(namesOf(me.data));
  }, [me.data, reset]);

  const save = handleSubmit((values) =>
    update.mutate({ firstName: values.firstName.trim(), lastName: values.lastName.trim() }),
  );

  return (
    <Screen className="gap-6">
      <View className="gap-4">
        <Header onBack={goBack} />
        <View className="gap-2">
          <Text variant="largeTitle" accessibilityRole="header">
            {t('myData.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('myData.subtitle')}
          </Text>
        </View>
      </View>

      {!me.data ? (
        <LoadState error={me.error} onRetry={() => void me.refetch()} />
      ) : (
        <>
          <FormCard className="flex-row items-center gap-4">
            <Avatar name={me.data.name} size={64} />
            <View className="min-w-0 flex-1 gap-0.5" accessible>
              <Text variant="headline">{t('myData.photoTitle')}</Text>
              <Text variant="subhead" tone="secondary">
                {t('myData.photoBody')}
              </Text>
              <Text variant="footnote" tone="secondary">
                {t('myData.photoSoon')}
              </Text>
            </View>
          </FormCard>

          <View className="gap-2">
            <Text variant="subhead" tone="secondary" className="px-1 font-semibold">
              {t('myData.accountTitle')}
            </Text>
            <FormCard>
              <Controller
                control={control}
                name="firstName"
                render={({ field, fieldState }) => (
                  <Field
                    label={t('myData.firstName')}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    autoComplete="given-name"
                    textContentType="givenName"
                    error={fieldState.error ? t('myData.nameError') : undefined}
                  />
                )}
              />
              <Controller
                control={control}
                name="lastName"
                render={({ field, fieldState }) => (
                  <Field
                    label={t('myData.lastName')}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    autoComplete="family-name"
                    textContentType="familyName"
                    error={fieldState.error ? t('myData.lastNameError') : undefined}
                  />
                )}
              />
              <Field
                label={t('myData.phone')}
                value={me.data.phone?.display ?? ''}
                editable={false}
                hint={t('myData.phoneHint')}
              />
            </FormCard>
          </View>

          <PayoutData kyc={kyc.data} error={kyc.error} onRetry={() => void kyc.refetch()} />

          <View className="flex-row gap-2 px-1" accessible>
            <Lock size={16} color="text2" />
            <Text variant="footnote" tone="secondary" className="min-w-0 flex-1">
              {t('myData.kycNote')}
            </Text>
          </View>

          {update.isError ? (
            <Text variant="subhead" tone="danger" accessibilityRole="alert">
              {errorText(update.error)}
            </Text>
          ) : null}
          {update.isSuccess && !formState.isDirty ? (
            <Text variant="subhead" accessibilityRole="alert">
              {t('myData.saved')}
            </Text>
          ) : null}

          <View className="gap-2">
            <Button
              label={t('myData.save')}
              loading={update.isPending}
              disabled={!formState.isDirty}
              onPress={() => {
                void save();
              }}
            />
            <Button
              variant="link"
              label={t('myData.delete')}
              className="self-center"
              onPress={() => router.push('/perfil/borrar-cuenta')}
            />
          </View>
        </>
      )}
    </Screen>
  );
}

/** «Para cobrar · como en tu documento»: lo que se guardó en el primer retiro, enmascarado. */
function PayoutData({
  kyc,
  error,
  onRetry,
}: {
  kyc: Kyc | undefined;
  error: unknown;
  onRetry: () => void;
}) {
  const { t } = useTranslation('perfil');
  const rows = kyc?.kyc
    ? [
        { label: t('myData.kycLegalName'), value: kyc.kyc.legalName },
        { label: t('myData.kycDocument'), value: kyc.kyc.documentNumberMasked },
        { label: t('myData.kycCity'), value: kyc.kyc.city },
      ]
    : [];

  return (
    <View className="gap-2">
      <Text variant="subhead" tone="secondary" className="px-1 font-semibold">
        {t('myData.payoutTitle')}
      </Text>
      {!kyc ? (
        <LoadState error={error} onRetry={onRetry} />
      ) : (
        <Bubble padded className="gap-3">
          {rows.length === 0 ? (
            <Text variant="body">{t('myData.kycMissing')}</Text>
          ) : (
            <>
              {rows.map((row) => (
                <View key={row.label} className="gap-0.5" accessible>
                  <Text variant="subhead" tone="secondary">
                    {row.label}
                  </Text>
                  <Text variant="body">{row.value}</Text>
                </View>
              ))}
              {kyc.status === 'pending' ? (
                <Text variant="subhead" tone="pending">
                  {t('myData.kycPending')}
                </Text>
              ) : null}
              <Text variant="footnote" tone="secondary">
                {t('myData.kycChange')}
              </Text>
            </>
          )}
        </Bubble>
      )}
    </View>
  );
}
