import { detectCountry, normalizePhone } from '@billete/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Button, FormCard, Header, IdCard, PhoneField, Screen, Text, TikTok } from '../../../ui';
import { MethodOption } from '../components/MethodOption';
import { useCountryChoice } from '../countries';
import { useCountryCatalog } from '../queries';

/** Cómo confirma la persona que la cuenta es suya (CLAUDE.md §7, «Recuperar por cambio de número»). */
export type RecoverMethod = 'tiktok' | 'document';

/**
 * R2d · ¿Cambiaste de número? Desde Entrar (R2b). Pide el número nuevo y cómo confirmamos
 * que eres tú: con el TikTok conectado o con la cédula (si ya cobraste).
 *
 * Por ahora solo la pantalla: «Continuar» lleva a R2e sin comprobar nada. La comprobación real
 * (entrar a TikTok, revisar la cédula) llega con la API y la conexión con TikTok.
 */
export function RecoverScreen() {
  const { t } = useTranslation('onboarding');
  const router = useRouter();
  const chosenCode = useCountryChoice((s) => s.confirmed);
  const catalog = useCountryCatalog();
  const [phone, setPhone] = useState('');
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [method, setMethod] = useState<RecoverMethod | null>(null);

  const chosen = catalog.find(chosenCode);
  const phoneE164 = normalizePhone(phone, (chosen ?? catalog.defaultCountry).code);
  const dialCountry =
    chosen ??
    catalog.find(phoneE164 ? detectCountry(phoneE164) : undefined) ??
    catalog.defaultCountry;
  const canContinue = phoneE164 !== null && method !== null;

  return (
    <Screen className="gap-6">
      <View className="gap-4">
        <Header onBack={() => (router.canGoBack() ? router.back() : router.replace('/entrar'))} />
        <View className="gap-2">
          <Text variant="largeTitle" accessibilityRole="header">
            {t('recover.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('recover.subtitle')}
          </Text>
        </View>
      </View>

      <FormCard>
        <PhoneField
          label={t('recover.newPhone')}
          placeholder={t('phone.placeholder')}
          dialCode={dialCountry.dialCode}
          dialCodeLabel={t('phone.dialCodeLabel', {
            dialCode: dialCountry.dialCode,
            country: dialCountry.name,
          })}
          onPressDialCode={() =>
            router.push({
              pathname: '/pais',
              params: { current: dialCountry.code, flow: 'recover' },
            })
          }
          value={phone}
          onChangeText={setPhone}
          onBlur={() => setPhoneTouched(true)}
          error={phoneTouched && phone && !phoneE164 ? t('phone.invalid') : undefined}
        />
      </FormCard>

      <View className="gap-3">
        <Text variant="subhead" tone="secondary" className="px-1 font-semibold">
          {t('recover.methodTitle')}
        </Text>
        <View
          className="gap-3"
          accessibilityRole="radiogroup"
          accessibilityLabel={t('recover.methodTitle')}
        >
          <MethodOption
            title={t('recover.tiktok')}
            subtitle={t('recover.tiktokHint')}
            icon={<TikTok size={26} color="bg" />}
            iconTileClassName="bg-text"
            selected={method === 'tiktok'}
            onPress={() => setMethod('tiktok')}
          />
          <MethodOption
            title={t('recover.document')}
            subtitle={t('recover.documentHint')}
            icon={<IdCard size={26} color="onAction" />}
            iconTileClassName="bg-action"
            selected={method === 'document'}
            onPress={() => setMethod('document')}
          />
        </View>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={t('recover.noneOfThemA11y')}
          onPress={() => router.push('/ayuda/escribenos')}
          className="min-h-11 items-center justify-center active:opacity-60"
        >
          <Text variant="callout" tone="link" className="text-center font-semibold">
            {t('recover.noneOfThem')}
          </Text>
        </Pressable>
      </View>

      <Button
        label={t('recover.continue')}
        disabled={!canContinue}
        onPress={() =>
          phoneE164 &&
          method &&
          router.push({ pathname: '/recuperar/confirmar', params: { phone: phoneE164, method } })
        }
      />
    </Screen>
  );
}
