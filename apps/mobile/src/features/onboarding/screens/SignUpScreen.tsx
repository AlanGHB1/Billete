import {
  countryCodeSchema,
  detectCountry,
  normalizePhone,
  otpCodeSchema,
  personNameSchema,
  type OtpChannel,
} from '@billete/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { z } from 'zod';
import { Button, Checkbox, Field, FormCard, Header, Screen, Text } from '../../../ui';
import { CountryConfirmCard } from '../components/CountryConfirmCard';
import { ReturnToCard } from '../components/ReturnToCard';
import { PhoneOtpFields } from '../components/PhoneOtpFields';
import { DEFAULT_COUNTRY, findActiveCountry, useCountryChoice } from '../countries';
import { readReturnTo, type ReturnToParams } from '../returnTo';

// Las reglas salen de @billete/shared: las mismas que aplicará la API (CLAUDE.md §0.4).
const signUpFormSchema = z
  .object({
    firstName: personNameSchema,
    lastName: personNameSchema,
    phone: z.string(),
    /** País con el que se lee un número escrito sin prefijo. Lo pone la pantalla. */
    dialCountry: countryCodeSchema,
    code: otpCodeSchema,
    // Las dos casillas tienen que estar marcadas (docs/flujos.md).
    isAdult: z.boolean().refine(Boolean),
    acceptsTerms: z.boolean().refine(Boolean),
  })
  .superRefine((form, ctx) => {
    if (!normalizePhone(form.phone, form.dialCountry)) {
      ctx.addIssue({ code: 'custom', path: ['phone'], message: 'phone_invalid' });
    }
  });

type SignUpForm = z.input<typeof signUpFormSchema>;

/**
 * R2 · Crear cuenta. Por ahora sin servidor (tarea 3): «Mandarme el código» solo muestra las
 * casillas y «Continuar» lleva a «Así funciona». La tarea 6 conecta los dos con la API.
 */
export function SignUpScreen() {
  const { t } = useTranslation('onboarding');
  const router = useRouter();
  const params = useLocalSearchParams<{ phone?: string } & ReturnToParams>();
  // S0c: viene de «Solo mirar» y al terminar vuelve al trabajo que tocó.
  const back = readReturnTo(params);
  const confirmedCode = useCountryChoice((s) => s.confirmed);
  const confirmCountry = useCountryChoice((s) => s.confirm);
  const [channel, setChannel] = useState<OtpChannel>('whatsapp');
  const [sendCount, setSendCount] = useState(0);

  const { control, setValue, formState, handleSubmit } = useForm<SignUpForm>({
    resolver: zodResolver(signUpFormSchema),
    mode: 'onChange',
    defaultValues: {
      firstName: '',
      lastName: '',
      // Si viene de «Entrar» con un número sin cuenta, llega ya escrito (decisión de Alan).
      phone: params.phone ?? '',
      dialCountry: DEFAULT_COUNTRY.code,
      code: '',
      isAdult: false,
      acceptsTerms: false,
    },
  });

  const confirmed = findActiveCountry(confirmedCode ?? undefined);
  const [phone, code, isAdult, acceptsTerms] = useWatch({
    control,
    name: ['phone', 'code', 'isAdult', 'acceptsTerms'],
  });
  const phoneE164 = normalizePhone(phone, (confirmed ?? DEFAULT_COUNTRY).code);
  const detectedCode = phoneE164 ? detectCountry(phoneE164) : undefined;
  const suggested = findActiveCountry(detectedCode);
  const dialCountry = confirmed ?? suggested ?? DEFAULT_COUNTRY;
  const codeSent = sendCount > 0;
  const bothChecked = isAdult && acceptsTerms;
  // El país sale del número o lo eligió la persona; si es uno donde no estamos, no se sigue.
  const countryReady = confirmed !== undefined;

  useEffect(() => {
    setValue('dialCountry', dialCountry.code, { shouldValidate: true });
  }, [dialCountry.code, setValue]);

  const openCountryPicker = () =>
    router.push({ pathname: '/pais', params: { current: dialCountry.code } });

  const sendCode = () => {
    // Tarea 6: aquí se pide el código a la API (POST /api/auth/phone-number/send-otp).
    setValue('code', '', { shouldValidate: true });
    setSendCount((n) => n + 1);
  };

  const submit = handleSubmit(() => {
    // Tarea 6: aquí se verifica el código y se crea la cuenta en la API.
    // R3 se ve una vez (Alan) y luego «Empezar» lleva al trabajo, si venía de uno.
    router.replace({ pathname: '/asi-funciona', params: back ? { returnTo: back.path } : {} });
  });

  return (
    <Screen className="gap-6">
      <View className="gap-4">
        <Header onBack={() => router.back()} />
        <View className="gap-2">
          <Text variant="largeTitle" accessibilityRole="header">
            {t('signUp.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('signUp.subtitle')}
          </Text>
        </View>
      </View>

      {back ? <ReturnToCard label={back.label} /> : null}

      <FormCard>
        <Controller
          control={control}
          name="firstName"
          render={({ field, fieldState }) => (
            <Field
              label={t('signUp.firstName')}
              placeholder={t('signUp.firstNamePlaceholder')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={
                fieldState.isTouched && fieldState.error ? t('signUp.nameRequired') : undefined
              }
              textContentType="givenName"
              autoComplete="name-given"
              autoCapitalize="words"
              returnKeyType="next"
            />
          )}
        />
        <Controller
          control={control}
          name="lastName"
          render={({ field, fieldState }) => (
            <Field
              label={t('signUp.lastName')}
              placeholder={t('signUp.lastNamePlaceholder')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={
                fieldState.isTouched && fieldState.error ? t('signUp.lastNameRequired') : undefined
              }
              textContentType="familyName"
              autoComplete="name-family"
              autoCapitalize="words"
              returnKeyType="next"
            />
          )}
        />
        <Controller
          control={control}
          name="phone"
          render={({ field, fieldState }) => (
            <PhoneOtpFields
              country={dialCountry}
              onPressDialCode={() => openCountryPicker()}
              phone={field.value}
              onChangePhone={(value) => {
                field.onChange(value);
                // Otro número: el código anterior ya no vale.
                if (codeSent) {
                  setSendCount(0);
                  setValue('code', '', { shouldValidate: true });
                }
              }}
              onBlurPhone={field.onBlur}
              phoneError={fieldState.isTouched && fieldState.error ? t('phone.invalid') : undefined}
              afterPhone={
                phoneE164 ? (
                  <CountryConfirmCard
                    suggested={suggested}
                    confirmed={confirmed}
                    onConfirm={() => suggested && confirmCountry(suggested.code)}
                    onChange={() => openCountryPicker()}
                  />
                ) : null
              }
              channel={channel}
              onChangeChannel={setChannel}
              canSend={phoneE164 !== null}
              codeSent={codeSent}
              sendCount={sendCount}
              onSendCode={sendCode}
              code={code}
              onChangeCode={(value) => setValue('code', value, { shouldValidate: true })}
            />
          )}
        />
      </FormCard>

      <View className="gap-2">
        <FormCard className="gap-2">
          <Controller
            control={control}
            name="isAdult"
            render={({ field }) => (
              <Checkbox
                checked={field.value}
                onChange={field.onChange}
                accessibilityLabel={t('signUp.adultA11y')}
              >
                {t('signUp.adultBefore')}
                <Text className="font-bold">{t('signUp.adultBold')}</Text>
              </Checkbox>
            )}
          />
          <Controller
            control={control}
            name="acceptsTerms"
            render={({ field }) => (
              <Checkbox
                checked={field.value}
                onChange={field.onChange}
                accessibilityLabel={t('signUp.termsA11y')}
              >
                {t('signUp.termsBefore')}
                <Text
                  tone="link"
                  className="font-semibold"
                  accessibilityRole="link"
                  onPress={() => router.push('/terminos')}
                >
                  {t('signUp.termsLink')}
                </Text>
                {t('signUp.termsMiddle')}
                <Text
                  tone="link"
                  className="font-semibold"
                  accessibilityRole="link"
                  onPress={() => router.push('/terminos')}
                >
                  {t('signUp.privacyLink')}
                </Text>
              </Checkbox>
            )}
          />
        </FormCard>
        {bothChecked ? null : (
          <Text variant="footnote" tone="secondary" className="px-2">
            {t('signUp.checkboxHint')}
          </Text>
        )}
      </View>

      <Button
        label={t('signUp.continue')}
        disabled={!formState.isValid || !codeSent || !countryReady}
        onPress={() => void submit()}
      />
    </Screen>
  );
}
