import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSessionStatus } from '../../auth';
import {
  ChatBodyState,
  ChatComposer,
  ChatHeader,
  ChatLayout,
  ChatMessageList,
} from '../../publicar';
import { Bubble, Button, ChatBubble, Text } from '../../../ui';
import { useReplyToSupport, useSupportConversations, useSupportMessages } from '../queries';

/**
 * Respuesta de «Escríbenos» (`/ayuda/mensajes/:id`). El mapa no la tiene (pregunta #29): se abre
 * desde la notificación «Te respondimos» o desde S7 «Tus mensajes», y se ve como el chat con el
 * admin (S4g, decidido con Diego el 2026-12-28). Si el equipo cerró la conversación, no hay caja
 * para escribir: «Escribir otra vez» abre S7a con una conversación nueva.
 */
export function ConversationScreen() {
  const { t } = useTranslation('ayuda');
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const conversationId = String(id ?? '');
  const signedIn = useSessionStatus() === 'signedIn';
  const conversations = useSupportConversations(signedIn);
  const conversation = conversations.data?.items.find((item) => item.id === conversationId);
  const messages = useSupportMessages(conversationId);
  const reply = useReplyToSupport(conversationId);
  const team = t('conversation.team');
  // «Sobre: Mi video». Mientras no llega la lista, sin esa línea (no se inventa el tema).
  const topic = conversation?.topic
    ? t('conversation.about', { topic: t(`contact.topics.${conversation.topic}`) })
    : null;
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/ayuda'));

  const notice = (
    <View className="flex-row items-start gap-2 rounded-card bg-surface p-4">
      <ChatBubble size={18} color="text2" />
      <Text variant="subhead" tone="secondary" className="flex-1">
        {t('conversation.notice')}
      </Text>
    </View>
  );

  return (
    <ChatLayout>
      <ChatHeader title={team} subtitle={topic} avatarName={team} onBack={goBack} />

      {messages.isPending ? (
        <ChatBodyState />
      ) : messages.isError ? (
        <ChatBodyState error={messages.error} onRetry={() => void messages.refetch()} />
      ) : (
        <ChatMessageList
          items={messages.data.pages.flatMap((page) => page.items)}
          otherName={team}
          notice={notice}
          hasOlder={messages.hasNextPage}
          loadingOlder={messages.isFetchingNextPage}
          onLoadOlder={() => void messages.fetchNextPage()}
        />
      )}

      {conversation?.status === 'closed' ? (
        <ClosedFooter onWriteAgain={() => router.push('/ayuda/escribenos')} />
      ) : messages.isSuccess ? (
        <ChatComposer
          placeholder={t('conversation.placeholder')}
          inputLabel={t('conversation.inputA11y')}
          sending={reply.isPending}
          error={reply.error}
          onClearError={() => reply.reset()}
          onSend={(body, idempotencyKey) => reply.mutateAsync({ body, idempotencyKey })}
        />
      ) : null}
    </ChatLayout>
  );
}

function ClosedFooter({ onWriteAgain }: { onWriteAgain: () => void }) {
  const { t } = useTranslation('ayuda');
  const insets = useSafeAreaInsets();
  return (
    <View className="px-4 pt-2" style={{ paddingBottom: insets.bottom + 8 }}>
      <Bubble padded className="gap-3">
        <View className="gap-1" accessible>
          <Text variant="headline">{t('conversation.closedTitle')}</Text>
          <Text variant="subhead" tone="secondary">
            {t('conversation.closedBody')}
          </Text>
        </View>
        <Button variant="soft" label={t('conversation.writeAgain')} onPress={onWriteAgain} />
      </Bubble>
    </View>
  );
}
