import { useMutation } from '@tanstack/react-query';
import { sendSupportMessage, type SupportMessageInput } from './api';

export const useSendSupportMessage = () =>
  useMutation({
    mutationFn: ({
      input,
      idempotencyKey,
    }: {
      input: SupportMessageInput;
      idempotencyKey: string;
    }) => sendSupportMessage(input, idempotencyKey),
  });
