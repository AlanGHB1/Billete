import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Bubble } from './Bubble';
import { Button } from './Button';
import { cx } from './cx';
import { Lock, Warning, WifiOff } from './icons';
import { PastelGradient } from './PastelGradient';
import { Screen } from './Screen';
import { Text } from './Text';

export interface FullScreenStateProps {
  /** «Reintentar»: vuelve a pedir lo que la pantalla necesita. */
  onRetry: () => void;
  /** Mientras se vuelve a pedir, el botón muestra que está trabajando. */
  retrying?: boolean;
}

function FullScreenState({
  icon,
  tileClass,
  title,
  body,
  safe,
  onRetry,
  retrying,
  extra,
}: FullScreenStateProps & {
  icon: ReactNode;
  tileClass: string;
  title: string;
  body: string;
  safe: string;
  extra?: ReactNode;
}) {
  const { t } = useTranslation('common');
  return (
    // Sin la franja X3: esta pantalla ya es el aviso.
    <Screen centered offlineBanner={false}>
      <View className="flex-1 justify-center gap-6">
        <View className="items-center gap-4">
          <View
            className={cx('h-28 w-28 items-center justify-center rounded-card-large', tileClass)}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {icon}
          </View>
          <Text variant="largeTitle" accessibilityRole="header" className="text-center">
            {title}
          </Text>
          <Text variant="body" tone="secondary" className="text-center">
            {body}
          </Text>
        </View>
        <Bubble padded className="flex-row items-center gap-3" accessible>
          <PastelGradient />
          <Lock size={20} color="link" />
          <Text variant="body" className="min-w-0 flex-1">
            {safe}
          </Text>
        </Bubble>
      </View>
      <View className="gap-2">
        <Button label={t('actions.retry')} loading={retrying} onPress={onRetry} />
        {extra}
      </View>
    </Screen>
  );
}

/**
 * X1 · No hay conexión (mapa 16-00-SC1): la pantalla entera, cuando lo principal no cargó por
 * falta de conexión y no hay nada guardado que enseñar. Si sí hay algo, basta la franja X3.
 */
export function OfflineScreen(props: FullScreenStateProps) {
  const { t } = useTranslation('common');
  return (
    <FullScreenState
      {...props}
      icon={<WifiOff size={48} color="text2" />}
      tileClass="bg-fill"
      title={t('fullState.offlineTitle')}
      body={t('fullState.offlineBody')}
      safe={t('fullState.offlineSafe')}
    />
  );
}

/**
 * X2 · Algo salió mal (mapa 16-01-SC2): lo principal no cargó por un error del servidor, o la app
 * se rompió. «No es tu culpa»: el aviso usa el rojo suave de errores, no alarma.
 */
export function ErrorScreen({
  onWriteUs,
  ...props
}: FullScreenStateProps & {
  /** «Si sigue pasando, escríbenos». */
  onWriteUs?: () => void;
}) {
  const { t } = useTranslation('common');
  return (
    <FullScreenState
      {...props}
      icon={<Warning size={48} color="danger" />}
      tileClass="bg-danger-soft"
      title={t('fullState.errorTitle')}
      body={t('fullState.errorBody')}
      safe={t('fullState.errorSafe')}
      extra={
        onWriteUs ? (
          <Button variant="link" label={t('fullState.writeUs')} onPress={onWriteUs} />
        ) : null
      }
    />
  );
}
