import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Lock, Text } from '../../../ui';
import {
  ChatBodyState,
  ChatComposer,
  ChatHeader,
  ChatLayout,
  ChatMessageList,
} from '../components/ChatThread';
import { flattenPages, useCampaignChat, useChatMessages, useSendChatMessage } from '../queries';
import { publicarRoutes } from '../routes';

/**
 * S4g · Chat con el admin. Solo para dudas del trabajo; el dinero y la cuenta van a Ayuda. Los
 * mensajes llegan del más nuevo al más viejo (la lista va invertida: el último, abajo) y «Ver
 * mensajes anteriores» carga la página siguiente. El primer mensaje abre la conversación.
 */
export function AdminChatScreen() {
  const { t } = useTranslation('publicar');
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const campaignId = String(id ?? '');
  const chat = useCampaignChat(campaignId);
  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace(publicarRoutes.myWork(campaignId));

  const adminName = chat.data?.admin?.name ?? null;

  return (
    <ChatLayout>
      <ChatHeader
        title={adminName ?? t('chat.noAdmin')}
        subtitle={chat.data ? t('chat.adminOf', { job: chat.data.campaign.title }) : null}
        avatarName={adminName}
        onBack={goBack}
      />

      {chat.data === undefined && !chat.isError ? (
        <ChatBodyState />
      ) : chat.data === undefined ? (
        <ChatBodyState error={chat.error} onRetry={() => void chat.refetch()} />
      ) : (
        <ChatBody
          campaignId={campaignId}
          conversationId={chat.data.conversationId}
          adminName={adminName}
          onHelp={() => router.push(publicarRoutes.help)}
        />
      )}
    </ChatLayout>
  );
}

function ChatBody({
  campaignId,
  conversationId,
  adminName,
  onHelp,
}: {
  campaignId: string;
  conversationId: string | null;
  adminName: string | null;
  onHelp: () => void;
}) {
  const { t } = useTranslation('publicar');
  const messages = useChatMessages(conversationId);
  const send = useSendChatMessage(campaignId);

  const notice = (
    <View className="flex-row items-start gap-2 rounded-card bg-surface p-4">
      <Lock size={18} color="text2" />
      <Text variant="subhead" tone="secondary" className="flex-1">
        {t('chat.notice')}
        <Text
          variant="subhead"
          tone="link"
          className="font-semibold"
          accessibilityRole="link"
          onPress={onHelp}
        >
          {t('chat.noticeLink')}
        </Text>
        {t('chat.noticeAfter')}
      </Text>
    </View>
  );

  return (
    <>
      {Boolean(conversationId) && messages.isPending ? (
        <ChatBodyState />
      ) : messages.isError && messages.data === undefined ? (
        <ChatBodyState error={messages.error} onRetry={() => void messages.refetch()} />
      ) : (
        <ChatMessageList
          items={flattenPages(messages.data)}
          otherName={adminName ?? t('chat.noAdmin')}
          notice={notice}
          empty={adminName ? t('chat.empty', { name: adminName }) : t('chat.emptyNoAdmin')}
          hasOlder={messages.hasNextPage}
          loadingOlder={messages.isFetchingNextPage}
          onLoadOlder={() => void messages.fetchNextPage()}
        />
      )}

      <ChatComposer
        placeholder={t('chat.placeholder')}
        inputLabel={t('chat.inputA11y')}
        sending={send.isPending}
        error={send.error}
        onClearError={() => send.reset()}
        onSend={(body, idempotencyKey) => send.mutateAsync({ body, idempotencyKey })}
      />
    </>
  );
}
