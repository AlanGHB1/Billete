import { MESSAGE_MAX_LENGTH, type Message } from '@billete/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, KeyboardAvoidingView, Platform, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DevNavigator, SHOW_DEV_NAVIGATOR } from '../../../dev/DevNavigator';
import { newIdempotencyKey } from '../../../lib/api';
import { useErrorText } from '../../../lib/useErrorText';
import { useTheme } from '../../../theme';
import { ArrowLeft, Button, cx, IconButton, Lock, Text } from '../../../ui';
import { inputBoxClass } from '../../../ui/Field';
import { AdminAvatar } from '../components/AdminAvatar';
import { ArrowUp } from '../components/icons';
import { ErrorState, LoadingState } from '../components/StateViews';
import { formatDayMonth, formatTime, relativeDay, sameLocalDay } from '../format';
import { flattenPages, useCampaignChat, useChatMessages, useSendChatMessage } from '../queries';
import { publicarRoutes } from '../routes';

/**
 * S4g · Chat con el admin. Solo para dudas del trabajo; el dinero y la cuenta van a Ayuda. Los
 * mensajes llegan del más nuevo al más viejo (la lista va invertida: el último, abajo) y «Ver
 * mensajes anteriores» carga la página siguiente. El primer mensaje abre la conversación.
 */
export function AdminChatScreen() {
  const { t } = useTranslation('publicar');
  const { t: tCommon } = useTranslation('common');
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const campaignId = String(id ?? '');
  const chat = useCampaignChat(campaignId);
  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace(publicarRoutes.myWork(campaignId));

  const adminName = chat.data?.admin?.name ?? null;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-bg"
      style={{ paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }}
    >
      <View className="flex-row items-center gap-3 border-b border-separator px-4 pb-3 pt-2">
        <IconButton
          accessibilityLabel={tCommon('actions.back')}
          icon={<ArrowLeft />}
          onPress={goBack}
        />
        {adminName ? <AdminAvatar name={adminName} /> : null}
        <View className="min-w-0 flex-1">
          <Text variant="headline" accessibilityRole="header">
            {adminName ?? t('chat.noAdmin')}
          </Text>
          {chat.data ? (
            <Text variant="subhead" tone="secondary">
              {t('chat.adminOf', { job: chat.data.campaign.title })}
            </Text>
          ) : null}
        </View>
      </View>

      {chat.isPending ? (
        <View className="flex-1 px-4">
          <LoadingState />
        </View>
      ) : chat.isError ? (
        <View className="flex-1 px-4 pt-4">
          <ErrorState error={chat.error} onRetry={() => void chat.refetch()} />
        </View>
      ) : (
        <ChatBody
          campaignId={campaignId}
          conversationId={chat.data.conversationId}
          adminName={adminName}
          bottomInset={insets.bottom}
          onHelp={() => router.push(publicarRoutes.help)}
        />
      )}
      {/* SOLO DESARROLLO: el chat no usa `Screen`, así que la flecha va aquí. */}
      {SHOW_DEV_NAVIGATOR ? <DevNavigator /> : null}
    </KeyboardAvoidingView>
  );
}

function ChatBody({
  campaignId,
  conversationId,
  adminName,
  bottomInset,
  onHelp,
}: {
  campaignId: string;
  conversationId: string | null;
  adminName: string | null;
  bottomInset: number;
  onHelp: () => void;
}) {
  const { t } = useTranslation('publicar');
  const { palette } = useTheme();
  const errorText = useErrorText();
  const messages = useChatMessages(conversationId);
  const send = useSendChatMessage(campaignId);
  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);
  // Una clave por mensaje: si falla y vuelve a tocar «Enviar», se repite la misma.
  const [idempotencyKey, setIdempotencyKey] = useState(newIdempotencyKey);

  const items = flattenPages(messages.data);
  const body = draft.trim();

  const submit = () => {
    if (!body || send.isPending) return;
    send.mutate(
      { body, idempotencyKey },
      {
        onSuccess: () => {
          setDraft('');
          setIdempotencyKey(newIdempotencyKey());
        },
      },
    );
  };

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

  const loadingMessages = Boolean(conversationId) && messages.isPending;

  return (
    <>
      {loadingMessages ? (
        <View className="flex-1 px-4">
          <LoadingState />
        </View>
      ) : messages.isError ? (
        <View className="flex-1 px-4 pt-4">
          <ErrorState error={messages.error} onRetry={() => void messages.refetch()} />
        </View>
      ) : (
        <FlatList
          inverted
          data={items}
          keyExtractor={(message) => message.id}
          className="flex-1"
          contentContainerClassName="gap-3 px-4 py-4"
          keyboardShouldPersistTaps="handled"
          renderItem={({ item, index }) => (
            <ChatMessage
              message={item}
              adminName={adminName}
              showDay={
                !items[index + 1] ||
                !sameLocalDay(items[index + 1]?.createdAt ?? '', item.createdAt)
              }
            />
          )}
          // En una lista invertida, el «pie» queda arriba de todo.
          ListFooterComponent={
            <View className="gap-3">
              {notice}
              {messages.hasNextPage ? (
                <Button
                  variant="link"
                  label={t('chat.older')}
                  loading={messages.isFetchingNextPage}
                  onPress={() => void messages.fetchNextPage()}
                />
              ) : null}
            </View>
          }
          ListHeaderComponent={
            items.length === 0 ? (
              <Text variant="body" tone="secondary" className="py-6 text-center">
                {adminName ? t('chat.empty', { name: adminName }) : t('chat.emptyNoAdmin')}
              </Text>
            ) : undefined
          }
        />
      )}

      <View className="gap-2 px-4 pt-2" style={{ paddingBottom: bottomInset + 8 }}>
        {send.error ? (
          <Text variant="subhead" tone="danger" accessibilityRole="alert">
            {errorText(send.error)}
          </Text>
        ) : null}
        <View className="flex-row items-end gap-2">
          <TextInput
            value={draft}
            onChangeText={(value) => {
              setDraft(value);
              if (send.error) send.reset();
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={t('chat.placeholder')}
            placeholderTextColor={palette.text2}
            accessibilityLabel={t('chat.inputA11y')}
            multiline
            maxLength={MESSAGE_MAX_LENGTH}
            className={cx('flex-1 rounded-card', inputBoxClass(focused, false))}
          />
          <IconButton
            accessibilityLabel={t('chat.send')}
            accessibilityState={{ disabled: !body || send.isPending, busy: send.isPending }}
            disabled={!body || send.isPending}
            icon={<ArrowUp color="onAction" />}
            onPress={submit}
            className={cx('bg-action', (!body || send.isPending) && 'opacity-50')}
          />
        </View>
      </View>
    </>
  );
}

function ChatMessage({
  message,
  adminName,
  showDay,
}: {
  message: Message;
  adminName: string | null;
  showDay: boolean;
}) {
  const { t } = useTranslation('publicar');
  const time = formatTime(message.createdAt);
  const text = message.body ?? t('chat.deleted');
  const day = relativeDay(message.createdAt);
  const dayLabel =
    day === 'today'
      ? t('state.today')
      : day === 'yesterday'
        ? t('state.yesterday')
        : formatDayMonth(message.createdAt);
  const name = message.senderName ?? adminName ?? t('chat.noAdmin');

  return (
    <View className="gap-3">
      {showDay ? (
        <Text variant="footnote" tone="secondary" className="text-center font-semibold">
          {dayLabel}
        </Text>
      ) : null}
      <View
        accessible
        accessibilityLabel={
          message.fromMe
            ? t('chat.iWrote', { body: text, time })
            : t('chat.theyWrote', { name, body: text, time })
        }
        className={cx('max-w-[85%] gap-1', message.fromMe ? 'self-end items-end' : 'self-start')}
      >
        <View className="flex-row items-end gap-2">
          {message.fromMe ? null : <AdminAvatar name={name} small />}
          <View
            className={cx('rounded-card px-4 py-3', message.fromMe ? 'bg-action' : 'bg-surface')}
          >
            <Text variant="body" tone={message.fromMe ? 'onAction' : 'default'}>
              {text}
            </Text>
          </View>
        </View>
        <Text variant="caption" tone="secondary" className={message.fromMe ? undefined : 'pl-10'}>
          {time}
        </Text>
      </View>
    </View>
  );
}
