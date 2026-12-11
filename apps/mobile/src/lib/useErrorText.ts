import { useTranslation } from 'react-i18next';
import type errors from '../../locales/es/errors.json';
import { errorMessageKey } from './api';

type ErrorKey = keyof typeof errors;

/**
 * Texto para la persona de un error de la API (`locales/es/errors.json`). Nunca el mensaje
 * técnico: un código que esta versión no conoce muestra el genérico.
 */
export function useErrorText() {
  const { t } = useTranslation('errors');
  return (error: unknown): string | undefined =>
    error ? t(errorMessageKey(error).replace('errors:', '') as ErrorKey) : undefined;
}
