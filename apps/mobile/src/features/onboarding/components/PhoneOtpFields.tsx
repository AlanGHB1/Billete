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
import type { ActiveCountry } from '../countries';

export interface PhoneOtpFieldsProps {
  country: ActiveCountry;
  onPressDialCode: () => void;
  phone: string;
  onChangePhone: (value: string) => void;
  onBlurPhone?: () => void;
  phoneError?: string;
  /** Entre el teléfono y el canal: la tarjeta «¿Vives en Venezuela?» de R2. */
  afterPhone?: ReactNode;
  channel: OtpChannel;
  onChangeChannel: (value: OtpChannel) => void;
  /** Se puede pedir el código (el número es válido). */
  canSend: boolean;
  /** Ya se pidió un código: se muestran las casillas y el reenvío. */
  codeSent: boolean;
  /** Cambia con cada envío: reinicia la cuenta atrás de 30 s. */
  sendCount: number;
  onSendCode: () => void;
  code: string;
  onChangeCode: (value: string) => void;
  codeError?: string;
  /** Debajo del reenvío: «¿Cambiaste de número?» en R2b. */
  afterCode?: ReactNode;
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
  channel,
  onChangeChannel,
  canSend,
  codeSent,
  sendCount,
  onSendCode,
  code,
  onChangeCode,
  codeError,
  afterCode,
}: PhoneOtpFieldsProps) {
  const { t } = useTranslation('onboarding');
  const channelName = channel === 'whatsapp' ? t('phone.whatsapp') : t('phone.sms');

  return (
    <>
      <PhoneField
        label={t('phone.label')}
        placeholder={t('phone.placeholder')}
        dialCode={country.dialCode}
        dialCodeLabel={t('phone.dialCodeLabel', {
          dialCode: country.dialCode,
          country: t(`countries.${country.code}`),
        })}
        onPressDialCode={onPressDialCode}
        value={phone}
        onChangeText={onChangePhone}
        onBlur={onBlurPhone}
        error={phoneError}
      />
      {afterPhone}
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
      {codeSent ? (
        <>
          <Text variant="footnote" tone="secondary" accessibilityLiveRegion="polite">
            {t('phone.sentTo', { channel: channelName })}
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
          onPress={onSendCode}
        />
      )}
      {afterCode}
    </>
  );
}
