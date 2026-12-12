import { MESSAGE_MAX_LENGTH } from '@billete/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { newIdempotencyKey } from '../../../lib/api';
import { useErrorText } from '../../../lib/useErrorText';
import { useSessionStatus } from '../../auth';
import { useMe } from '../../perfil';
import {
  Bubble,
  Button,
  Chip,
  Field,
  FormCard,
  Header,
  ImageIcon,
  Screen,
  Text,
} from '../../../ui';
import { isSupportTopic, SUPPORT_TOPICS, type SupportTopic } from '../api';
import { useSendSupportMessage } from '../queries';

/** Mínimo de letras del mensaje: un límite técnico para que llegue algo que se pueda responder. */
const MIN_MESSAGE_LENGTH = 10;

/**
 * S7a · Escríbenos (`POST /v1/me/conversations`). Desde Ayuda, Retiro en camino y R2d. Tema,
 * mensaje y captura opcional. La API pide sesión: sin sesión, la pantalla lo explica y lleva a
 * entrar (pregunta abierta #37, R2d «No tengo ninguno de los dos»).
 *
 * - El número para responder es el de la cuenta, solo de lectura: la API no guarda otro
 *   (pregunta #29, ligada a #5 «Te respondemos por mensaje»).
 * - La captura opcional está apagada: no hay subida de archivos todavía.
 * - Cada intento lleva su `Idempotency-Key`; si cambia el contenido, se usa una nueva.
 */
export function ContactScreen() {
  const { t } = useTranslation('ayuda');
  const router = useRouter();
  const status = useSessionStatus();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/ayuda'));

  return (
    <Screen className="gap-6">
      <View className="gap-4">
        <Header onBack={goBack} />
        <View className="gap-2">
          <Text variant="largeTitle" accessibilityRole="header">
            {t('contact.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('contact.subtitle')}
          </Text>
        </View>
      </View>

      {status === 'signedIn' ? (
        <ContactForm />
      ) : (
        <Bubble padded className="gap-3">
          <Text variant="headline">{t('contact.signInTitle')}</Text>
          <Text variant="body" tone="secondary">
            {t('contact.signInBody')}
          </Text>
          <Button label={t('contact.signIn')} onPress={() => router.push('/entrar')} />
        </Bubble>
      )}
    </Screen>
  );
}

function ContactForm() {
  const { t } = useTranslation('ayuda');
  const router = useRouter();
  const params = useLocalSearchParams<{ topic?: string }>();
  const me = useMe();
  const send = useSendSupportMessage();
  const errorText = useErrorText();
  const [topic, setTopic] = useState<SupportTopic | null>(
    isSupportTopic(params.topic) ? params.topic : null,
  );
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const keyRef = useRef<string | null>(null);

  const phone = me.data?.phone?.display;
  const messageOk = message.trim().length >= MIN_MESSAGE_LENGTH;

  const changed =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      keyRef.current = null;
      setter(value);
    };

  const submit = () => {
    setSubmitted(true);
    if (!topic || !messageOk) return;
    keyRef.current ??= newIdempotencyKey();
    send.mutate(
      { input: { topic, body: message.trim() }, idempotencyKey: keyRef.current },
      {
        onSuccess: () => {
          keyRef.current = null;
          router.replace({ pathname: '/ayuda/enviado', params: phone ? { phone } : {} });
        },
      },
    );
  };

  return (
    <>
      <View className="gap-3">
        <Text variant="subhead" tone="secondary" className="px-1 font-semibold">
          {t('contact.topicTitle')}
        </Text>
        <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup">
          {SUPPORT_TOPICS.map((key) => (
            <Chip
              key={key}
              accessibilityRole="radio"
              label={t(`contact.topics.${key}`)}
              selected={topic === key}
              onPress={() => changed(setTopic)(key)}
              className="min-w-36 flex-1"
            />
          ))}
        </View>
        {submitted && !topic ? (
          <Text variant="footnote" tone="danger" accessibilityRole="alert">
            {t('contact.topicError')}
          </Text>
        ) : null}
      </View>

      <FormCard>
        <Field
          label={t('contact.messageLabel')}
          placeholder={t('contact.messagePlaceholder')}
          value={message}
          onChangeText={changed(setMessage)}
          multiline
          numberOfLines={4}
          maxLength={MESSAGE_MAX_LENGTH}
          textAlignVertical="top"
          error={
            submitted && !messageOk
              ? t('contact.messageError', { min: MIN_MESSAGE_LENGTH })
              : undefined
          }
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('contact.attach')}
          accessibilityHint={t('contact.attachSoon')}
          accessibilityState={{ disabled: true }}
          disabled
          className="min-h-11 flex-row items-center gap-3 rounded-field bg-selected px-4 py-3 opacity-50"
        >
          <ImageIcon size={20} color="link" />
          <Text variant="callout" tone="link" className="min-w-0 flex-1">
            {t('contact.attach')}
          </Text>
        </Pressable>
        <Text variant="footnote" tone="secondary">
          {t('contact.attachSoon')}
        </Text>
        {phone ? (
          <Field
            label={t('contact.phoneLabel')}
            value={phone}
            editable={false}
            hint={t('contact.phoneHint')}
          />
        ) : null}
      </FormCard>

      {send.isError ? (
        <Text variant="subhead" tone="danger" accessibilityRole="alert">
          {errorText(send.error)}
        </Text>
      ) : null}

      <Button label={t('contact.send')} loading={send.isPending} onPress={submit} />
    </>
  );
}
