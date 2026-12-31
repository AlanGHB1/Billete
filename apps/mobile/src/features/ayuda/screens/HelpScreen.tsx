import { useCanGoBack, useRouter } from 'expo-router';
import type { ConversationSummary } from '@billete/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { tourHref } from '../../../lib/tours';
import { useSessionStatus } from '../../auth';
import { useMe } from '../../perfil';
import {
  Avatar,
  Bubble,
  Button,
  ChatBubble,
  ChevronDown,
  ChevronRight,
  cx,
  Header,
  ListRow,
  Screen,
  Smartphone,
  StatusPill,
  type StatusTone,
  Tap,
  Text,
} from '../../../ui';
import { FAQ, type FaqKey } from '../faq';
import { useSupportConversations } from '../queries';

/**
 * S7 · Ayuda: preguntas frecuentes y «Escríbenos». En el mapa cada pregunta abre su recorrido
 * guiado sobre la app; los recorridos llegan en la fase 9, así que por ahora cada pregunta se
 * despliega con la respuesta escrita y un botón al recorrido (provisional).
 *
 * Arriba a la derecha, el avatar abre Perfil (con sesión). En la barra de pestañas (otro agente)
 * esta pantalla será la pestaña «Ayuda»; mientras tanto vive en `/ayuda` con «Atrás».
 */
export function HelpScreen() {
  const { t } = useTranslation('ayuda');
  const { t: tc } = useTranslation('common');
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const status = useSessionStatus();
  const me = useMe();
  const [open, setOpen] = useState<FaqKey | null>(null);

  return (
    <Screen refreshable className="gap-6">
      {canGoBack ? <Header onBack={() => router.back()} /> : null}

      <View className="flex-row items-start gap-3">
        <View className="min-w-0 flex-1 gap-2">
          <Text variant="largeTitle" accessibilityRole="header">
            {t('help.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('help.subtitle')}
          </Text>
        </View>
        {status === 'signedIn' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tc('profileA11y')}
            hitSlop={4}
            onPress={() => router.push('/perfil')}
            className="active:opacity-70"
          >
            <Avatar name={me.data?.name} />
          </Pressable>
        ) : null}
      </View>

      <View className="gap-4">
        <View className="gap-1">
          <Text variant="title2" accessibilityRole="header">
            {t('help.faqTitle')}
          </Text>
          <Text variant="subhead" tone="secondary">
            {t('help.faqSubtitle')}
          </Text>
        </View>
        <Bubble>
          {FAQ.map((item, index) => {
            const expanded = open === item.key;
            const question = t(`faq.${item.key}.question`);
            return (
              <View
                key={item.key}
                className={cx(index < FAQ.length - 1 && 'border-b border-separator')}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={question}
                  accessibilityHint={t('help.expandHint')}
                  accessibilityState={{ expanded }}
                  onPress={() => setOpen(expanded ? null : item.key)}
                  className="min-h-14 flex-row items-center gap-3 px-4 py-3 active:bg-fill"
                >
                  <View className="h-11 w-11 items-center justify-center rounded-field bg-selected">
                    <Tap size={22} color="link" />
                  </View>
                  <View className="min-w-0 flex-1 gap-0.5">
                    <Text variant="headline">{question}</Text>
                    <Text variant="subhead" tone="secondary">
                      {t('help.steps', { count: item.steps })}
                    </Text>
                  </View>
                  <View style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }}>
                    <ChevronDown size={20} color="text2" />
                  </View>
                </Pressable>
                {expanded ? (
                  <View className="gap-2 px-4 pb-4">
                    <Text variant="body">{t(`faq.${item.key}.answer`)}</Text>
                    <Button
                      variant="link"
                      label={t('help.tour')}
                      className="self-start px-0"
                      onPress={() => router.push(tourHref(item.tour))}
                    />
                  </View>
                ) : null}
              </View>
            );
          })}
        </Bubble>
      </View>

      <Bubble>
        <ListRow
          title={t('help.howItWorksTitle')}
          subtitle={t('help.howItWorksBody')}
          leading={
            <View className="h-11 w-11 items-center justify-center rounded-field bg-selected">
              <Smartphone size={22} color="link" />
            </View>
          }
          onPress={() =>
            router.push({
              pathname: '/asi-funciona',
              // Con el país de la cuenta, «Así funciona» dice desde cuánto se retira allí.
              params: me.data?.countryCode
                ? { from: 'help', country: me.data.countryCode }
                : { from: 'help' },
            })
          }
        />
      </Bubble>

      {status === 'signedIn' ? <MyMessages /> : null}

      <Bubble>
        <ListRow
          title={t('help.contactTitle')}
          subtitle={t('help.contactBody')}
          leading={
            <View className="h-11 w-11 items-center justify-center rounded-field bg-selected">
              <ChatBubble size={22} color="link" />
            </View>
          }
          onPress={() => router.push('/ayuda/escribenos')}
        />
      </Bubble>
    </Screen>
  );
}

const shortDate = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' });

/**
 * «Tus mensajes» (propuesta, no está en el mapa; decidido con Diego el 2026-12-28): las
 * conversaciones de «Escríbenos», para volver a leer una respuesta aunque ya no esté la
 * notificación. Solo aparece si hay alguna; si la lista no carga, no se muestra (no tapa la Ayuda).
 */
function MyMessages() {
  const { t } = useTranslation('ayuda');
  const router = useRouter();
  const conversations = useSupportConversations(true);
  const items = conversations.data?.items ?? [];
  if (items.length === 0) return null;

  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text variant="title2" accessibilityRole="header">
          {t('messages.title')}
        </Text>
        <Text variant="subhead" tone="secondary">
          {t('messages.subtitle')}
        </Text>
      </View>
      <Bubble>
        {items.map((conversation, index) => (
          <MessageRow
            key={conversation.id}
            conversation={conversation}
            separator={index < items.length - 1}
            onPress={() => router.push(`/ayuda/mensajes/${conversation.id}`)}
          />
        ))}
      </Bubble>
    </View>
  );
}

function MessageRow({
  conversation,
  separator,
  onPress,
}: {
  conversation: ConversationSummary;
  separator: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation('ayuda');
  const topic = conversation.topic
    ? t(`contact.topics.${conversation.topic}`)
    : t('contact.topics.other');
  const last = conversation.lastMessage;
  const body = last?.body ?? t('messages.deleted');
  const preview = last
    ? last.fromMe
      ? t('messages.you', { body })
      : t('messages.team', { body })
    : '';
  const state: { label: string; tone: StatusTone } =
    conversation.status === 'closed'
      ? { label: t('messages.closed'), tone: 'neutral' }
      : last && !last.fromMe
        ? { label: t('messages.replied'), tone: 'action' }
        : { label: t('messages.waiting'), tone: 'neutral' };
  const date = shortDate.format(new Date(conversation.updatedAt));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('messages.rowA11y', { topic, state: state.label, date, preview })}
      onPress={onPress}
      className={cx(
        'min-h-14 flex-row items-center gap-3 px-4 py-3 active:bg-fill',
        separator && 'border-b border-separator',
      )}
    >
      <View className="h-11 w-11 items-center justify-center rounded-field bg-selected">
        <ChatBubble size={22} color="link" />
      </View>
      <View className="min-w-0 flex-1 gap-1">
        <View className="flex-row flex-wrap items-center gap-2">
          <Text variant="headline">{topic}</Text>
          <Text variant="footnote" tone="secondary">
            {date}
          </Text>
        </View>
        {preview ? (
          <Text variant="subhead" tone="secondary" numberOfLines={2}>
            {preview}
          </Text>
        ) : null}
        <StatusPill label={state.label} tone={state.tone} />
      </View>
      <ChevronRight />
    </Pressable>
  );
}
