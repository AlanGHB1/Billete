import Link from 'next/link';
import t from '../../locales/es/inicio.json';
import { isApiUp } from '../lib/api';

// Revisa la API en cada visita (no se guarda en caché).
export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const apiUp = await isApiUp();

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-large-title">{t.title}</h1>
        <p className="text-body text-text-2">{t.subtitle}</p>
      </header>

      <section
        aria-labelledby="api-status"
        className="flex min-h-14 flex-wrap items-center justify-between gap-3 rounded-card bg-surface p-4"
      >
        <h2 id="api-status" className="text-headline">
          {t.apiTitle}
        </h2>
        <div className="flex flex-col items-end gap-1">
          {/* El estado se dice con texto y forma, no solo con color. */}
          <span
            className={
              apiUp
                ? 'rounded-full bg-selected px-3 py-1 text-callout text-text'
                : 'rounded-full bg-danger-soft px-3 py-1 text-callout text-danger'
            }
          >
            {apiUp ? `● ${t.apiOk}` : `○ ${t.apiDown}`}
          </span>
          {!apiUp && <span className="text-footnote text-text-2">{t.apiDownHint}</span>}
        </div>
      </section>

      <Link
        href="/catalogo"
        className="flex min-h-14 flex-col gap-1 rounded-card bg-surface p-4 outline-offset-2 hover:bg-card-base focus-visible:outline-2 focus-visible:outline-action"
      >
        <span className="text-headline text-link">{t.catalogTitle} →</span>
        <span className="text-subhead text-text-2">{t.catalogBody}</span>
      </Link>
    </main>
  );
}
