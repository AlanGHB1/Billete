import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import {
  ChannelPicker,
  ChatBubble,
  Checkbox,
  CountdownLink,
  Divider,
  Field,
  FormCard,
  Header,
  Message,
  OtpInput,
  PhoneField,
  Section,
  SheetHeader,
  Text,
} from '../../../ui';

type Channel = 'whatsapp' | 'sms';

/** Las piezas del formulario de la fase 2 (R2, R2b), con datos de ejemplo. */
export function FormSample() {
  const { t } = useTranslation('catalogo');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('412 555 0134');
  const [channel, setChannel] = useState<Channel>('whatsapp');
  const [code, setCode] = useState('482');
  const [adult, setAdult] = useState(false);
  const [terms, setTerms] = useState(false);
  const [resends, setResends] = useState(0);

  return (
    <Section title={t('formTitle')}>
      <Header onBack={() => undefined} onClose={() => undefined} />
      <FormCard>
        <Field
          label={t('form.name')}
          placeholder={t('form.namePlaceholder')}
          value={name}
          onChangeText={setName}
          error={name.trim() === '' ? t('form.nameError') : undefined}
          textContentType="givenName"
          autoComplete="name-given"
        />
        <PhoneField
          label={t('form.phone')}
          dialCode="+58"
          dialCodeLabel={t('form.dialCode', { code: '+58' })}
          onPressDialCode={() => undefined}
          value={phone}
          onChangeText={setPhone}
        />
        <ChannelPicker<Channel>
          label={t('form.channel')}
          value={channel}
          onChange={setChannel}
          options={[
            {
              value: 'whatsapp',
              label: t('form.whatsapp'),
              icon: (selected) => <ChatBubble size={20} color={selected ? 'onAction' : 'text'} />,
            },
            {
              value: 'sms',
              label: t('form.sms'),
              icon: (selected) => <Message size={20} color={selected ? 'onAction' : 'text'} />,
            },
          ]}
        />
        <OtpInput
          label={t('form.code')}
          progressLabel={(typed, total) => t('form.codeProgress', { typed, total })}
          value={code}
          onChange={setCode}
        />
        <CountdownLink
          label={t('form.resend')}
          waitingLabel={(time) => t('form.resendWaiting', { time })}
          restartKey={resends}
          onPress={() => setResends((n) => n + 1)}
        />
      </FormCard>
      <FormCard className="gap-2">
        <Checkbox checked={adult} onChange={setAdult} accessibilityLabel={t('form.adult')}>
          {t('form.adult')}
        </Checkbox>
        <Checkbox checked={terms} onChange={setTerms} accessibilityLabel={t('form.terms')}>
          {t('form.termsBefore')}
          <Text tone="link" className="font-semibold" onPress={() => undefined}>
            {t('form.termsLink')}
          </Text>
          {t('form.termsMiddle')}
          <Text tone="link" className="font-semibold" onPress={() => undefined}>
            {t('form.privacyLink')}
          </Text>
        </Checkbox>
      </FormCard>
      <Divider label={t('form.or')} />
      <View className="rounded-card bg-surface p-4">
        <SheetHeader title={t('form.sheet')} onClose={() => undefined} />
      </View>
    </Section>
  );
}
