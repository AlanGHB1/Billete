import { formatMoney, THEME_PREFS } from '@billete/shared';
import { COLOR_TOKENS, typography, type TypographyToken } from '@billete/ui-tokens';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useTheme } from '../../../theme';
import {
  CoachMarkBubble,
  Avatar,
  Bubble,
  Button,
  ChatBubble,
  Chip,
  Grid,
  Home,
  ListRow,
  MoneyText,
  OfflineBanner,
  ProgressBar,
  Screen,
  Section,
  Skeleton,
  SkeletonGroup,
  StatusPill,
  TabBar,
  SwitchRow,
  Text,
  Wallet,
  WalletCard,
  type TabBarItem,
} from '../../../ui';
import { FormSample } from './FormSample';

const TYPE_TOKENS = Object.keys(typography) as TypographyToken[];
const FILTERS = ['filterAll', 'filterClips', 'filterEdit'] as const;
type Filter = (typeof FILTERS)[number];

/**
 * Catálogo de los componentes base con la paleta Luma (Fase 1 · paso 7). Pantalla de desarrollo:
 * sirve para revisar el diseño en el teléfono. Los datos son de ejemplo, no de la API.
 */
export function CatalogScreen() {
  const { t } = useTranslation('catalogo');
  const { t: tc } = useTranslation('common');
  const { preference, setPreference, palette } = useTheme();
  const [filter, setFilter] = useState<Filter>('filterAll');
  const [tab, setTab] = useState('home');
  const tabs: TabBarItem[] = [
    { key: 'home', label: t('sample.tabHome'), icon: (color) => <Home color={color} /> },
    { key: 'jobs', label: t('sample.tabJobs'), icon: (color) => <Grid color={color} /> },
    { key: 'money', label: t('sample.tabMoney'), icon: (color) => <Wallet color={color} /> },
  ];
  const helpTab: TabBarItem = {
    key: 'help',
    label: t('sample.tabHelp'),
    icon: (color) => <ChatBubble color={color} />,
  };
  const [loading, setLoading] = useState(false);
  const [switchOn, setSwitchOn] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const showLoading = () => {
    setLoading(true);
    timer.current = setTimeout(() => setLoading(false), 1500);
  };

  return (
    <Screen>
      <View className="gap-2">
        <Text variant="largeTitle" accessibilityRole="header">
          {t('title')}
        </Text>
        <Text variant="subhead" tone="secondary">
          {t('intro')}
        </Text>
      </View>

      <Section title={t('themeTitle')}>
        <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup">
          {THEME_PREFS.map((pref) => (
            <Chip
              key={pref}
              accessibilityRole="radio"
              label={tc(`theme.${pref}`)}
              selected={preference === pref}
              onPress={() => setPreference(pref)}
            />
          ))}
        </View>
      </Section>

      <Section title={t('walletTitle')}>
        <WalletCard
          title={t('sample.walletTitle')}
          brand={tc('brand')}
          label={t('sample.walletLabel')}
          amountCents={2250}
        >
          <StatusPill
            tone="money"
            label={t('sample.thisWeek', { amount: formatMoney(420, { sign: 'always' }) })}
          />
          <StatusPill tone="pending" label={t('sample.onTheWay', { amount: formatMoney(1020) })} />
        </WalletCard>
      </Section>

      <Section title={t('buttonsTitle')}>
        <View className="gap-3">
          <Button label={t('sample.primary')} loading={loading} onPress={showLoading} />
          <Button variant="soft" label={t('sample.soft')} />
          <Button variant="danger" label={t('sample.danger')} />
          <Button variant="link" label={t('sample.link')} />
          <Text variant="footnote" tone="secondary">
            {t('buttonsNote')}
          </Text>
        </View>
      </Section>

      <FormSample />

      <Section title={t('movementsTitle')}>
        <Bubble>
          <ListRow
            separator
            title={t('sample.earned')}
            subtitle={t('sample.earnedDetail')}
            trailing={<MoneyText cents={1240} sign="always" tone="money" />}
          />
          <ListRow
            separator
            title={t('sample.withdrew')}
            subtitle={t('sample.withdrewDetail')}
            trailing={<MoneyText cents={-2000} />}
          />
          <ListRow
            title={t('sample.job')}
            subtitle={t('sample.jobDetail')}
            onPress={() => undefined}
          />
        </Bubble>
      </Section>

      <Section title={t('statesTitle')}>
        <View className="flex-row flex-wrap gap-2">
          <StatusPill tone="neutral" label={t('sample.inReview')} />
          <StatusPill tone="action" label={t('sample.counting')} />
          <StatusPill tone="money" label={t('sample.paid')} />
          <StatusPill tone="danger" label={t('sample.rejected')} />
        </View>
      </Section>

      <Section title={t('progressTitle')}>
        <Bubble padded className="gap-2">
          <Text variant="headline">{t('sample.missing', { amount: formatMoney(630) })}</Text>
          <ProgressBar
            progress={0.37}
            accessibilityLabel={t('sample.missingA11y', {
              current: formatMoney(370),
              minimum: formatMoney(1000),
            })}
          />
        </Bubble>
      </Section>

      <Section title={t('noticeTitle')}>
        <View className="rounded-card bg-danger-soft p-4" accessibilityRole="alert">
          <Text variant="headline" tone="danger">
            {t('sample.payoutFailed')}
          </Text>
        </View>
      </Section>

      <Section title={t('profileTitle')}>
        <View className="flex-row items-center gap-4">
          <Avatar name={t('sample.avatarName')} size={88} />
          <Avatar name={t('sample.avatarName')} />
          <Avatar />
        </View>
        <Bubble>
          <SwitchRow
            title={t('sample.switchTitle')}
            subtitle={t('sample.switchBody')}
            value={switchOn}
            onValueChange={setSwitchOn}
          />
        </Bubble>
        <Button variant="dangerSoft" label={t('sample.dangerSoft')} />
      </Section>

      <Section title={t('offlineTitle')}>
        <OfflineBanner onRetry={() => undefined} />
      </Section>

      <Section title={t('filtersTitle')}>
        <View className="flex-row flex-wrap gap-2">
          {FILTERS.map((key) => (
            <Chip
              key={key}
              label={t(`sample.${key}`)}
              selected={filter === key}
              onPress={() => setFilter(key)}
            />
          ))}
        </View>
      </Section>

      <Section title={t('tabsTitle')}>
        <View className="-mx-4">
          <TabBar items={tabs} aside={helpTab} activeKey={tab} onSelect={setTab} />
        </View>
      </Section>

      {/* La burbuja de los recorridos; en la app va sobre un velo y señala un elemento real. */}
      <Section title={t('coachMarkTitle')}>
        <View className="rounded-card-large bg-scrim p-4">
          <CoachMarkBubble
            tourName={t('sample.coachMarkTour')}
            title={t('sample.coachMarkTitle')}
            body={t('sample.coachMarkBody')}
            current={2}
            total={4}
            nextLabel={t('sample.coachMarkNext')}
            step={{ onNext: () => undefined, onBack: () => undefined, onSkip: () => undefined }}
          />
        </View>
      </Section>

      <Section title={t('skeletonTitle')}>
        <Bubble padded>
          <SkeletonGroup label={t('sample.loading')}>
            <Skeleton className="h-14 w-14 rounded-tile" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="w-1/2" />
          </SkeletonGroup>
        </Bubble>
      </Section>

      <Section title={t('typographyTitle')}>
        <Bubble padded className="gap-3">
          {TYPE_TOKENS.map((name) => {
            const style = typography[name];
            return (
              <View key={name}>
                <Text variant={name}>{t('sample.typeSample')}</Text>
                <Text variant="footnote" tone="secondary">
                  {`${name} · ${style.fontSize} / ${style.lineHeight} · ${style.fontWeight}`}
                </Text>
              </View>
            );
          })}
        </Bubble>
      </Section>

      <Section title={t('paletteTitle')}>
        <View className="flex-row flex-wrap gap-y-3">
          {COLOR_TOKENS.map((token) => (
            <View key={token} className="w-1/2 flex-row items-center gap-3 pr-2">
              <View
                className="size-10 rounded-field border border-separator"
                style={{ backgroundColor: palette[token] }}
              />
              <View className="min-w-0 flex-1">
                <Text variant="callout">{token}</Text>
                <Text variant="caption" tone="secondary">
                  {palette[token]}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </Section>
    </Screen>
  );
}
