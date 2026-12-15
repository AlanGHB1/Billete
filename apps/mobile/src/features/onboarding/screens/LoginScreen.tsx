import { detectCountry, normalizePhone, otpCodeSchema } from '@billete/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { errorCodeOf, errorMessageKey } from '../../../lib/errors';
import { Button, FormCard, Header, Screen, Text } from '../../../ui';
import { useRequestCode, useVerifyCode } from '../../auth';
import { PhoneOtpFields } from '../components/PhoneOtpFields';
import { ReturnToCard } from '../components/ReturnToCard';
import { useCountryChoice } from '../countries';
import { isCodeError } from '../otpErrors';
import { useCountryCatalog } from '../queries';
import { readReturnTo, type ReturnToParams } from '../returnTo';
import { useCodeRequest } from '../useCodeRequest';

/**
 * R2b · Entrar. «Mandarme el código» lo pide a la API y «Entrar» lo verifica y abre la sesión;
 * después va a Inicio o al trabajo del que venía. Si el número no tiene cuenta (NEEDS_SIGN_UP),
 * pasa a Crear cuenta con el número ya escrito.
 *
 * Tres campos y ninguna regla cruzada: no hace falta un formulario con react-hook-form.
 */
export function LoginScreen() {
  const { t } = useTranslation(['onboarding', 'errors']);
  const router = useRouter();
  // S0d: viene de «Solo mirar» y al entrar vuelve al trabajo que tocó.
  const back = readReturnTo(useLocalSearchParams<ReturnToParams>());
  const returnParams = back ? { returnTo: back.path, returnLabel: back.label } : {};
  const chosenCode = useCountryChoice((s) => s.confirmed);
  const catalog = useCountryCatalog();
  const requestCode = useRequestCode();
  const verify = useVerifyCode();
  const [phone, setPhone] = useState('');
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [code, setCode] = useState('');

  const chosen = catalog.find(chosenCode);
  const phoneE164 = normalizePhone(phone, (chosen ?? catalog.defaultCountry).code);
  // Para entrar no se confirma el país: el prefijo sale del número o de la hoja de países.
  const dialCountry =
    chosen ??
    catalog.find(phoneE164 ? detectCountry(phoneE164) : undefined) ??
    catalog.defaultCountry;
  // El código vale solo para el número al que se mandó (también si cambia el país).
  const request = useCodeRequest(phoneE164, (to, channel) =>
    requestCode.mutateAsync({ phoneE164: to, channel }),
  );
  const canEnter = request.codeSent && otpCodeSchema.safeParse(code).success;
  // Un código equivocado o vencido se dice debajo de las casillas; lo demás, sobre «Entrar».
  // Sin cuenta (NEEDS_SIGN_UP) no hay aviso aquí: se pasa a Crear cuenta, que lo explica.
  const codeError = isCodeError(verify.error) ? t(errorMessageKey(verify.error)) : undefined;
  const submitError =
    verify.error && !codeError && errorCodeOf(verify.error) !== 'NEEDS_SIGN_UP'
      ? t(errorMessageKey(verify.error))
      : undefined;

  const goToSignUp = (withNotice: boolean) =>
    router.replace({
      pathname: '/crear-cuenta',
      params: {
        ...returnParams,
        // Tal como lo escribió: Crear cuenta lo lee con el mismo país (`useCountryChoice`).
        ...(phone ? { phone } : {}),
        ...(withNotice ? { notice: 'needs-sign-up' } : {}),
      },
    });

  const sendCode = async () => {
    if (await request.send()) {
      setCode('');
      verify.reset();
    }
  };

  const enter = () => {
    if (!phoneE164) return;
    verify.mutate(
      { intent: 'login', phoneE164, code },
      {
        onSuccess: () => router.replace(back?.path ?? '/inicio'),
        onError: (error) => {
          if (errorCodeOf(error) === 'NEEDS_SIGN_UP') goToSignUp(true);
        },
      },
    );
  };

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
          onChangePhone={setPhone}
          onBlurPhone={() => setPhoneTouched(true)}
          phoneError={phoneTouched && phone && !phoneE164 ? t('phone.invalid') : undefined}
          channel={request.channel}
          onChangeChannel={request.setChannel}
          canSend={phoneE164 !== null}
          sentChannel={request.sentChannel}
          sendCount={request.sendCount}
          onSendCode={() => void sendCode()}
          sending={request.sending}
          sendError={request.error ? t(errorMessageKey(request.error)) : undefined}
          code={code}
          onChangeCode={(value) => {
            if (verify.error) verify.reset();
            setCode(value);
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
        {submitError ? (
          <Text variant="footnote" tone="danger" accessibilityRole="alert" className="px-2">
            {submitError}
          </Text>
        ) : null}
        <Button
          label={t('login.submit')}
          disabled={!canEnter}
          loading={verify.isPending}
          onPress={enter}
        />
        <Button variant="link" label={t('login.noAccount')} onPress={() => goToSignUp(false)} />
      </View>
    </Screen>
  );
}
