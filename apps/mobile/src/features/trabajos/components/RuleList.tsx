import type { JobRule } from '@billete/shared';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Check, Close, cx, PastelGradient, Text } from '../../../ui';

/** El texto de la regla con el hashtag del trabajo en negrita, como en el mapa. */
function RuleText({ text, hashtag }: { text: string; hashtag?: string }) {
  const parts = hashtag ? text.split(hashtag) : [text];
  return (
    <Text variant="body" className="min-w-0 flex-1">
      {parts.map((part, index) => (
        <Text key={index} variant="body">
          {part}
          {index < parts.length - 1 ? (
            <Text variant="body" className="font-bold">
              {hashtag}
            </Text>
          ) : null}
        </Text>
      ))}
    </Text>
  );
}

/**
 * «3. Las reglas» (S3): lo que sí (✓ en color de acción: el verde es solo para dinero) y lo que no
 * (✕ en rojo). El lector de pantalla oye «Sí» o «No» antes de cada una.
 */
export function RuleList({ rules, hashtag }: { rules: JobRule[]; hashtag?: string }) {
  const { t } = useTranslation('trabajos');
  return (
    <View className="gap-4 overflow-hidden rounded-card-large bg-card-base p-4">
      <PastelGradient />
      {rules.map((rule) => {
        const isDo = rule.kind === 'do';
        return (
          <View
            key={rule.id}
            accessible
            accessibilityLabel={`${isDo ? t('detail.ruleDo') : t('detail.ruleDont')}: ${rule.text}`}
            className="flex-row items-start gap-3"
          >
            <View
              className={cx(
                'h-8 w-8 items-center justify-center rounded-full',
                isDo ? 'bg-action' : 'bg-danger',
              )}
            >
              {isDo ? <Check size={18} color="onAction" /> : <Close size={18} color="onDanger" />}
            </View>
            <RuleText text={rule.text} hashtag={hashtag} />
          </View>
        );
      })}
    </View>
  );
}
