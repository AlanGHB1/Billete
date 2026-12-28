import { MESSAGE_MAX_LENGTH, type Message } from '@billete/shared';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, KeyboardAvoidingView, Platform, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DevNavigator, SHOW_DEV_NAVIGATOR } from '../../../dev/DevNavigator';
import { newIdempotencyKey } from '../../../lib/api';
import { useErrorText } from '../../../lib/useErrorText';
import { useTheme } from '../../../theme';
import { ArrowLeft, Button, cx, IconButton, Text } from '../../../ui';
import { inputBoxClass } from '../../../ui/Field';
import { formatDayMonth, formatTime, relativeDay, sameLocalDay } from '../format';
import { AdminAvatar } from './AdminAvatar';
import { ArrowUp } from './icons';
import { ErrorState, LoadingState } from './StateViews';

/**
 * Piezas de un chat: S4g (chat con el admin del trabajo) y la respuesta de «Escríbenos»
 * (`/ayuda/mensajes/:id`) se ven igual. Se exportan en `publicar/index.ts` para Ayuda.
 */

/** Pantalla de chat: sin `Screen` (la lista ocupa todo el alto) y con el teclado que no tapa. */
export function ChatLayout({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-bg"
      style={{ paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }}
    >
      {children}
      {/* SOLO DESARROLLO: el chat no usa `Screen`, así que la flecha va aquí. */}
      {SHOW_DEV_NAVIGATOR ? <DevNavigator /> : null}
    </KeyboardAvoidingView>
  );
}

/** Atrás · inicial de quien responde · nombre y una línea de contexto. */
export function ChatHeader({
  title,
  subtitle,
  avatarName,
  onBack,
}: {
  title: string;
  subtitle?: string | null;
  avatarName?: string | null;
  onBack: () => void;
}) {
  const { t: tCommon } = useTranslation('common');
  return (
    <View className="flex-row items-center gap-3 border-b border-separator px-4 pb-3 pt-2">
      <IconButton
        accessibilityLabel={tCommon('actions.back')}
        icon={<ArrowLeft />}
        onPress={onBack}
      />
      {avatarName ? <AdminAvatar name={avatarName} /> : null}
      <View className="min-w-0 flex-1">
        <Text variant="headline" accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="subhead" tone="secondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** Estado de carga o de error en el cuerpo del chat. */
export function ChatBodyState({ error, onRetry }: { error?: unknown; onRetry?: () => void }) {
  if (error !== undefined && onRetry) {
    return (
      <View className="flex-1 px-4 pt-4">
        <ErrorState error={error} onRetry={onRetry} />
      </View>
    );
  }
  return (
    <View className="flex-1 px-4">
      <LoadingState />
    </View>
  );
}

/**
 * Mensajes del más nuevo al más viejo: la lista va invertida (el último, abajo) y «Ver mensajes
 * anteriores» carga la página siguiente. `notice` va arriba de todo, encima del primer mensaje.
 */
export function ChatMessageList({
  items,
  otherName,
  notice,
  empty,
  hasOlder,
  loadingOlder,
  onLoadOlder,
}: {
  items: Message[];
  /** Nombre de quien responde si el mensaje no lo trae. */
  otherName: string;
  notice?: ReactNode;
  /** Texto cuando todavía no hay mensajes. */
  empty?: string;
  hasOlder: boolean;
  loadingOlder: boolean;
  onLoadOlder: () => void;
}) {
  const { t } = useTranslation('publicar');
  return (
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
          otherName={otherName}
          showDay={
            !items[index + 1] || !sameLocalDay(items[index + 1]?.createdAt ?? '', item.createdAt)
          }
        />
      )}
      // En una lista invertida, el «pie» queda arriba de todo.
      ListFooterComponent={
        <View className="gap-3">
          {notice}
          {hasOlder ? (
            <Button
              variant="link"
              label={t('chat.older')}
              loading={loadingOlder}
              onPress={onLoadOlder}
            />
          ) : null}
        </View>
      }
      ListHeaderComponent={
        items.length === 0 && empty ? (
          <Text variant="body" tone="secondary" className="py-6 text-center">
            {empty}
          </Text>
        ) : undefined
      }
    />
  );
}

/**
 * Caja para escribir y botón de enviar. Una `Idempotency-Key` por mensaje: si falla y se vuelve a
 * tocar «Enviar», se repite la misma (CLAUDE.md §4); al llegar, se vacía la caja.
 */
export function ChatComposer({
  placeholder,
  inputLabel,
  sending,
  error,
  onClearError,
  onSend,
}: {
  placeholder: string;
  inputLabel: string;
  sending: boolean;
  error: unknown;
  onClearError: () => void;
  onSend: (body: string, idempotencyKey: string) => Promise<unknown>;
}) {
  const { t } = useTranslation('publicar');
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const errorText = useErrorText();
  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(newIdempotencyKey);
  const body = draft.trim();
  const disabled = !body || sending;

  const submit = () => {
    if (disabled) return;
    onSend(body, idempotencyKey).then(
      () => {
        setDraft('');
        setIdempotencyKey(newIdempotencyKey());
      },
      // El error ya se ve encima de la caja (lo guarda la mutación).
      () => undefined,
    );
  };

  return (
    <View className="gap-2 px-4 pt-2" style={{ paddingBottom: insets.bottom + 8 }}>
      {error ? (
        <Text variant="subhead" tone="danger" accessibilityRole="alert">
          {errorText(error)}
        </Text>
      ) : null}
      <View className="flex-row items-end gap-2">
        <TextInput
          value={draft}
          onChangeText={(value) => {
            setDraft(value);
            if (error) onClearError();
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          placeholderTextColor={palette.text2}
          accessibilityLabel={inputLabel}
          multiline
          maxLength={MESSAGE_MAX_LENGTH}
          className={cx('flex-1 rounded-card', inputBoxClass(focused, false))}
        />
        <IconButton
          accessibilityLabel={t('chat.send')}
          accessibilityState={{ disabled, busy: sending }}
          disabled={disabled}
          icon={<ArrowUp color="onAction" />}
          onPress={submit}
          className={cx('bg-action', disabled && 'opacity-50')}
        />
      </View>
    </View>
  );
}

function ChatMessage({
  message,
  otherName,
  showDay,
}: {
  message: Message;
  otherName: string;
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
  const name = message.senderName ?? otherName;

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
        <View className="max-w-full flex-row items-end gap-2">
          {message.fromMe ? null : <AdminAvatar name={name} small />}
          {/* `shrink`: sin él, un mensaje largo no salta de línea y se sale por la derecha. */}
          <View
            className={cx(
              'shrink rounded-card px-4 py-3',
              message.fromMe ? 'bg-action' : 'bg-surface',
            )}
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
