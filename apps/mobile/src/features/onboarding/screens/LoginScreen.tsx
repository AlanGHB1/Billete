import { detectCountry, normalizePhone, otpCodeSchema } from '@billete/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { isApiError } from '../../../lib/api';
import { useErrorText } from '../../../lib/useErrorText';
import { Button, FormCard, Header, Screen, Text } from '../../../ui';
import { useSendOtp, useVerifyOtp } from '../../auth';
import { PhoneOtpFields } from '../components/PhoneOtpFields';
import { ReturnToCard } from '../components/ReturnToCard';
import { DEFAULT_COUNTRY, findCountry, useCountryChoice } from '../countries';
import { readReturnTo, type ReturnToParams } from '../returnTo';
import { useCodeRequest } from '../useCodeRequest';

/**
 * R2b · Entrar. Pide el código a la API y lo verifica (tarea 6). Si el número no tiene cuenta,
 * la API responde `NEEDS_SIGN_UP` (solo tras acertar el código) y se va a Crear cuenta con el
 * número ya escrito (decisión de Alan). En modo demo vale cualquier código menos 111111.
 *
 * Tres campos y ninguna regla cruzada: no hace falta un formulario con react-hook-form.
 */
export function LoginScreen() {
  const { t } = useTranslation('onboarding');
  const router = useRouter();
  // S0d: viene de «Solo mirar» y al entrar vuelve al trabajo que tocó.
  const back = readReturnTo(useLocalSearchParams<ReturnToParams>());
  const returnParams = back ? { returnTo: back.path, returnLabel: back.label } : {};
  const chosenCode = useCountryChoice((s) => s.confirmed);
  const [phone, setPhone] = useState('');
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [code, setCode] = useState('');
  const send = useSendOtp();
  const verify = useVerifyOtp();
  const errorText = useErrorText();

  const chosen = findCountry(chosenCode);
  const phoneE164 = normalizePhone(phone, (chosen ?? DEFAULT_COUNTRY).code);
  // Para entrar no se confirma el país: el prefijo sale del número o de la hoja de países.
  const dialCountry =
    chosen ?? findCountry(phoneE164 ? detectCountry(phoneE164) : undefined) ?? DEFAULT_COUNTRY;
  // El código vale solo para el número al que se mandó (también si cambia el país).
  const request = useCodeRequest(phoneE164);
  const canEnter = phoneE164 !== null && request.codeSent && otpCodeSchema.safeParse(code).success;

  const sendCode = () => {
    if (!phoneE164) return;
    const via = request.channel;
    verify.reset();
    send.mutate(
      { phoneE164, channel: via },
      {
        onSuccess: () => {
          setCode('');
          request.markSent(phoneE164, via);
        },
      },
    );
  };

  const enter = () => {
    if (!phoneE164) return;
    verify.mutate(
      { phoneE164, code },
      {
        onSuccess: () => router.replace(back?.path ?? '/inicio'),
        onError: (error) => {
          if (isApiError(error, 'NEEDS_SIGN_UP')) {
            router.replace({ pathname: '/crear-cuenta', params: { ...returnParams, phone } });
          }
        },
      },
    );
  };
  const codeError =
    verify.error && !isApiError(verify.error, 'NEEDS_SIGN_UP')
      ? errorText(verify.error)
      : undefined;

  return (
    <Screen className="gap-6">
      <View className="gap-4">
        <Header onBack={() => router.back()} />
        <View className="gap-2">
          <Text variant="largeTitle" accessibilityRole="header">
            {t('login.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('login.subtitle')}
          </Text>
        </View>
      </View>

      {back ? <ReturnToCard label={back.label} /> : null}

      <FormCard>
        <PhoneOtpFields
          country={dialCountry}
          onPressDialCode={() =>
            router.push({ pathname: '/pais', params: { current: dialCountry.code, flow: 'login' } })
          }
          phone={phone}
          onChangePhone={(value) => {
            setPhone(value);
            // Otro número: el error del código anterior ya no aplica.
            if (verify.error) verify.reset();
          }}
          onBlurPhone={() => setPhoneTouched(true)}
          phoneError={phoneTouched && phone && !phoneE164 ? t('phone.invalid') : undefined}
          channel={request.channel}
          onChangeChannel={request.setChannel}
          canSend={phoneE164 !== null}
          sentChannel={request.sentChannel}
          sendCount={request.sendCount}
          onSendCode={sendCode}
          sending={send.isPending}
          sendError={errorText(send.error)}
          code={code}
          onChangeCode={(value) => {
            setCode(value);
            if (verify.error) verify.reset();
          }}
          codeError={codeError}
          afterCode={
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={t('login.changedNumberA11y')}
              onPress={() => router.push('/recuperar')}
              className="min-h-11 justify-center self-start active:opacity-60"
            >
              <Text variant="callout" tone="link" className="font-semibold">
                {t('login.changedNumber')}
              </Text>
            </Pressable>
          }
        />
      </FormCard>

      <View className="gap-2">
        <Button
          label={t('login.submit')}
          disabled={!canEnter}
          loading={verify.isPending}
          onPress={enter}
        />
        <Button
          variant="link"
          label={t('login.noAccount')}
          onPress={() =>
            router.replace({
              pathname: '/crear-cuenta',
              params: { ...returnParams, ...(phone ? { phone } : {}) },
            })
          }
        />
      </View>
    </Screen>
  );
}
