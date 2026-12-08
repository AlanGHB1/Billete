import {
  AA,
  COLOR_TOKENS,
  colors,
  cssVarName,
  radii,
  sizes,
  TEXT_PAIRS,
  textPairContrast,
  typography,
  type ColorScheme,
  type TypographyToken,
} from '@billete/ui-tokens';
import type { Metadata } from 'next';
import Link from 'next/link';
import common from '../../../locales/es/common.json';
import t from '../../../locales/es/catalogo.json';
import { ThemePreview } from './ThemePreview';

export const metadata: Metadata = { title: t.title };

const SCHEMES = ['light', 'dark'] as const satisfies readonly ColorScheme[];
const schemeName = (scheme: ColorScheme) => (scheme === 'light' ? common.light : common.dark);

/** Clases escritas completas para que Tailwind las encuentre (no se arman con variables). */
const TYPE_CLASS: Record<TypographyToken, string> = {
  display: 'text-display',
  largeTitle: 'text-large-title',
  title1: 'text-title-1',
  title2: 'text-title-2',
  title3: 'text-title-3',
  button: 'text-button',
  amount: 'text-amount',
  headline: 'text-headline',
  body: 'text-body',
  callout: 'text-callout',
  subhead: 'text-subhead',
  footnote: 'text-footnote',
  caption: 'text-caption',
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-title-2">{title}</h2>
      {children}
    </section>
  );
}

export default function CatalogPage() {
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-10">
      <header className="flex flex-col gap-2">
        <Link href="/" className="text-subhead text-link">
          ← {t.back}
        </Link>
        <h1 className="text-large-title">{t.title}</h1>
        <p className="text-body text-text-2">{t.intro}</p>
      </header>

      <Section title={t.previewTitle}>
        <p className="text-subhead text-text-2">{t.previewNote}</p>
        <div className="grid gap-6 md:grid-cols-2">
          {SCHEMES.map((scheme) => (
            <ThemePreview key={scheme} scheme={scheme} />
          ))}
        </div>
      </Section>

      <Section title={t.paletteTitle}>
        <div className="grid gap-6 md:grid-cols-2">
          {SCHEMES.map((scheme) => (
            <div
              key={scheme}
              data-theme={scheme}
              className="flex flex-col gap-2 rounded-card-large bg-bg p-4 text-text"
            >
              <p className="text-footnote text-text-2">{schemeName(scheme)}</p>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {COLOR_TOKENS.map((token) => (
                  <li key={token} className="flex items-center gap-3">
                    <span
                      aria-hidden
                      className="size-10 shrink-0 rounded-field border border-separator"
                      style={{ backgroundColor: `var(${cssVarName(token)})` }}
                    />
                    <span className="flex min-w-0 flex-col">
                      <span className="text-callout">{token}</span>
                      <span className="truncate text-footnote text-text-2">
                        {colors[scheme][token]}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section title={t.contrastTitle}>
        <p className="text-subhead text-text-2">{t.contrastIntro}</p>
        <div className="overflow-x-auto rounded-card bg-surface">
          <table className="w-full text-left text-subhead">
            <thead>
              <tr className="border-b border-separator">
                <th scope="col" className="p-3 font-semibold" />
                {SCHEMES.map((scheme) => (
                  <th key={scheme} scope="col" className="p-3 font-semibold">
                    {schemeName(scheme)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TEXT_PAIRS.map((pair) => (
                <tr key={pair.name} className="border-b border-separator last:border-b-0">
                  <th scope="row" className="p-3 font-normal">
                    {pair.name}
                  </th>
                  {SCHEMES.map((scheme) => {
                    const ratio = textPairContrast(colors[scheme], pair);
                    const passes = ratio >= AA.text;
                    return (
                      <td key={scheme} className={passes ? 'p-3' : 'p-3 text-danger'}>
                        {ratio.toFixed(2)} · {passes ? t.contrastPass : t.contrastFail}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title={t.typographyTitle}>
        <ul className="flex flex-col gap-3 rounded-card bg-surface p-4">
          {(Object.keys(typography) as TypographyToken[]).map((name) => {
            const style = typography[name];
            return (
              <li
                key={name}
                className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"
              >
                <span className={TYPE_CLASS[name]}>{t.sample.typeSample}</span>
                <span className="text-footnote text-text-2">
                  {name} · {style.fontSize} / {style.lineHeight} · {style.fontWeight}
                </span>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title={t.radiiTitle}>
        <ul className="flex flex-wrap gap-4">
          {Object.entries(radii)
            .filter(([name]) => name !== 'pill')
            .map(([name, value]) => (
              <li key={name} className="flex flex-col items-center gap-2">
                <span aria-hidden className="size-20 bg-selected" style={{ borderRadius: value }} />
                <span className="text-footnote text-text-2">
                  {name} · {value}
                </span>
              </li>
            ))}
        </ul>
      </Section>

      <Section title={t.sizesTitle}>
        <ul className="flex flex-wrap items-end gap-4">
          {Object.entries(sizes).map(([name, value]) => (
            <li key={name} className="flex flex-col items-center gap-2">
              <span
                aria-hidden
                className="w-16 rounded-field bg-fill"
                style={{ minHeight: value }}
              />
              <span className="text-footnote text-text-2">
                {name} · {value}
              </span>
            </li>
          ))}
        </ul>
      </Section>
    </main>
  );
}
