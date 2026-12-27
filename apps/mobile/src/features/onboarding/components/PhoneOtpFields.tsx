import { OTP_LENGTH, type OtpChannel } from '@billete/shared';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Button,
  ChannelPicker,
  ChatBubble,
  CountdownLink,
  Message,
  OtpInput,
  PhoneField,
  Text,
} from '../../../ui';
import type { Country } from '../countries';

export interface OtpFieldsProps {
  channel: OtpChannel;
  onChangeChannel: (value: OtpChannel) => void;
  /** Se puede pedir el código (el número es válido). */
  canSend: boolean;
  /**
   * Canal por el que salió el último código a este número (`useCodeRequest`). Con él se ven las
   * casillas y el reenvío, y el aviso dice por dónde llegó. `null`: aún no se pidió.
   */
  sentChannel: OtpChannel | null;
  /** Cambia con cada envío: reinicia la cuenta atrás de 30 s. */
  sendCount: number;
  onSendCode: () => void;
  /** Se está pidiendo el código a la API. */
  sending?: boolean;
  /** No se pudo mandar el código (texto ya traducido). */
  sendError?: string;
  code: string;
  onChangeCode: (value: string) => void;
  codeError?: string;
  /** Debajo del reenvío: «¿Cambiaste de número?» en R2b. */
  afterCode?: ReactNode;
}

/**
 * Canal (WhatsApp o SMS), «Mandarme el código», las 6 casillas y el reenvío. Lo comparten
 * R2, R2b y R2e («Confirma tu número nuevo», que no vuelve a pedir el teléfono).
 */
export function OtpFields({
  channel,
  onChangeChannel,
  canSend,
  sentChannel,
  sendCount,
  onSendCode,
  sending = false,
  sendError,
  code,
  onChangeCode,
  codeError,
  afterCode,
}: OtpFieldsProps) {
  const { t } = useTranslation('onboarding');

  return (
    <>
      <ChannelPicker<OtpChannel>
        label={t('phone.channel')}
        value={channel}
        onChange={onChangeChannel}
        options={[
          {
            value: 'whatsapp',
            label: t('phone.whatsapp'),
            icon: (selected) => <ChatBubble size={20} color={selected ? 'onAction' : 'text'} />,
          },
          {
            value: 'sms',
            label: t('phone.sms'),
            icon: (selected) => <Message size={20} color={selected ? 'onAction' : 'text'} />,
          },
        ]}
      />
      {sentChannel ? (
        <>
          <Text variant="footnote" tone="secondary" accessibilityLiveRegion="polite">
            {t('phone.sentTo', {
              channel: sentChannel === 'whatsapp' ? t('phone.whatsapp') : t('phone.sms'),
            })}
          </Text>
          <OtpInput
            label={t('phone.code')}
            progressLabel={(typed, total) => t('phone.codeProgress', { typed, total })}
            length={OTP_LENGTH}
            value={code}
            onChange={onChangeCode}
            error={codeError}
            autoFocus
          />
          <CountdownLink
            label={t('phone.resend')}
            waitingLabel={(time) => t('phone.resendWaiting', { time })}
            restartKey={sendCount}
            onPress={onSendCode}
          />
        </>
      ) : (
        <Button
          variant="soft"
          label={t('phone.sendCode')}
          disabled={!canSend}
          loading={sending}
          onPress={onSendCode}
        />
      )}
      {sendError ? (
        <Text variant="footnote" tone="danger" accessibilityLiveRegion="polite">
          {sendError}
        </Text>
      ) : null}
      {afterCode}
    </>
  );
}

export interface PhoneOtpFieldsProps extends OtpFieldsProps {
  country: Country;
  onPressDialCode: () => void;
  phone: string;
  onChangePhone: (value: string) => void;
  onBlurPhone?: () => void;
  phoneError?: string;
  /** Entre el teléfono y el canal: la tarjeta «¿Vives en Venezuela?» de R2. */
  afterPhone?: ReactNode;
}

/** Teléfono, canal y código: el corazón de R2 y R2b. Sin lógica de red (la pone la pantalla). */
export function PhoneOtpFields({
  country,
  onPressDialCode,
  phone,
  onChangePhone,
  onBlurPhone,
  phoneError,
  afterPhone,
  ...otp
}: PhoneOtpFieldsProps) {
  const { t } = useTranslation('onboarding');

  return (
    <>
      <PhoneField
        label={t('phone.label')}
        placeholder={t('phone.placeholder')}
        dialCode={country.dialCode}
        dialCodeLabel={t('phone.dialCodeLabel', {
          dialCode: country.dialCode,
          country: country.name,
        })}
        onPressDialCode={onPressDialCode}
        value={phone}
        onChangeText={onChangePhone}
        onBlur={onBlurPhone}
        error={phoneError}
      />
      {afterPhone}
      <OtpFields {...otp} />
    </>
  );
}
