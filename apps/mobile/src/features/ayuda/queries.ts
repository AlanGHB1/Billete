import type { SupportConversationCreate } from '@billete/shared';
import { useMutation } from '@tanstack/react-query';
import { sendSupportMessage } from './api';

export const useSendSupportMessage = () =>
  useMutation({
    mutationFn: ({
      input,
      idempotencyKey,
    }: {
      input: SupportConversationCreate;
      idempotencyKey: string;
    }) => sendSupportMessage(input, idempotencyKey),
  });
