import { formatPhone, otpCodeSchema, phoneE164Schema } from '@billete/shared';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Bubble, Button, FormCard, Header, IdCard, Lock, Screen, Text, TikTok } from '../../../ui';
import { OtpFields } from '../components/PhoneOtpFields';
import { useCodeRequest } from '../useCodeRequest';
import type { RecoverMethod } from './RecoverScreen';

/**
 * R2e · Confirma tu número nuevo. Viene de R2d con `phone` (E.164) y `method`.
 * Se elige WhatsApp o SMS, llega el código al número nuevo y «Confirmar y entrar».
 *
 * Por ahora sin servidor: el código no se comprueba y entra a Inicio (provisional). La API
 * hará el cambio de verdad: comprobar que eres tú, desactivar el número viejo y guardar el nuevo.
 */
export function RecoverConfirmScreen() {
  const { t } = useTranslation('onboarding');
  const router = useRouter();
  const params = useLocalSearchParams<{ phone?: string; method?: string }>();
  const phone = phoneE164Schema.safeParse(params.phone);
  const request = useCodeRequest(phone.success ? phone.data : null);
  const [code, setCode] = useState('');

  const method: RecoverMethod | null =
    params.method === 'tiktok' || params.method === 'document' ? params.method : null;
  // Sin número válido o sin forma de confirmar, no hay nada que confirmar: vuelve a R2d.
  if (!phone.success || !method) return <Redirect href="/recuperar" />;

  const canConfirm = request.codeSent && otpCodeSchema.safeParse(code).success;

  return (
    <Screen className="gap-6">
      <View className="gap-4">
        <Header
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/recuperar'))}
        />
        <View className="gap-2">
          <Text variant="largeTitle" accessibilityRole="header">
            {t('recoverConfirm.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('recoverConfirm.subtitle')}{' '}
            <Text variant="body" className="font-semibold">
              {formatPhone(phone.data)}
            </Text>
            .
          </Text>
        </View>
      </View>

      <FormCard>
        <OtpFields
          channel={request.channel}
          onChangeChannel={request.setChannel}
          canSend
          sentChannel={request.sentChannel}
          sendCount={request.sendCount}
          onSendCode={() => {
            // Más adelante: aquí se pide el código a la API para el número nuevo.
            setCode('');
            if (phone.success) request.markSent(phone.data, request.channel);
          }}
          code={code}
          onChangeCode={setCode}
        />
      </FormCard>

      <Bubble padded className="gap-3">
        <View className="flex-row items-center gap-3">
          {method === 'tiktok' ? (
            <TikTok size={22} color="link" />
          ) : (
            <IdCard size={22} color="link" />
          )}
          <Text variant="callout" className="min-w-0 flex-1">
            {method === 'tiktok' ? t('recoverConfirm.viaTiktok') : t('recoverConfirm.viaDocument')}
          </Text>
        </View>
        <View className="flex-row gap-3">
          <Lock size={18} color="text2" />
          <Text variant="footnote" tone="secondary" className="min-w-0 flex-1">
            {t('recoverConfirm.oldNumber')}
          </Text>
        </View>
      </Bubble>

      <Button
        label={t('recoverConfirm.submit')}
        disabled={!canConfirm}
        onPress={() => router.replace('/inicio')}
      />
    </Screen>
  );
}
