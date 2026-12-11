import { detectCountry, normalizePhone, otpCodeSchema, type OtpChannel } from '@billete/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Button, FormCard, Header, Screen, Text } from '../../../ui';
import { PhoneOtpFields } from '../components/PhoneOtpFields';
import { ReturnToCard } from '../components/ReturnToCard';
import { DEFAULT_COUNTRY, findActiveCountry, useCountryChoice } from '../countries';
import { readReturnTo, type ReturnToParams } from '../returnTo';

/**
 * R2b · Entrar. Por ahora sin servidor (tarea 3): «Mandarme el código» solo muestra las casillas
 * y «Entrar» lleva a Inicio (provisional). La tarea 6 conecta los dos con la API.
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
  const [channel, setChannel] = useState<OtpChannel>('whatsapp');
  const [sendCount, setSendCount] = useState(0);
  const [code, setCode] = useState('');

  const chosen = findActiveCountry(chosenCode ?? undefined);
  const phoneE164 = normalizePhone(phone, (chosen ?? DEFAULT_COUNTRY).code);
  // Para entrar no se confirma el país: el prefijo sale del número o de la hoja de países.
  const dialCountry =
    chosen ??
    findActiveCountry(phoneE164 ? detectCountry(phoneE164) : undefined) ??
    DEFAULT_COUNTRY;
  const codeSent = sendCount > 0;
  const canEnter = phoneE164 !== null && codeSent && otpCodeSchema.safeParse(code).success;

  const sendCode = () => {
    // Tarea 6: aquí se pide el código a la API (POST /api/auth/phone-number/send-otp).
    setCode('');
    setSendCount((n) => n + 1);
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
          onChangePhone={(value) => {
            setPhone(value);
            // Otro número: el código anterior ya no vale.
            if (codeSent) {
              setSendCount(0);
              setCode('');
            }
          }}
          onBlurPhone={() => setPhoneTouched(true)}
          phoneError={phoneTouched && phone && !phoneE164 ? t('phone.invalid') : undefined}
          channel={channel}
          onChangeChannel={setChannel}
          canSend={phoneE164 !== null}
          codeSent={codeSent}
          sendCount={sendCount}
          onSendCode={sendCode}
          code={code}
          onChangeCode={setCode}
          afterCode={
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={t('login.changedNumberA11y')}
              onPress={() => router.push('/cambie-numero')}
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
          // Tarea 6: aquí se verifica el código; si el número no tiene cuenta, la API responde
          // NEEDS_SIGN_UP y se va a Crear cuenta con el número ya escrito.
          onPress={() => router.replace(back?.path ?? '/inicio')}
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
