import { JsonLd } from '@chirag127/seo';
import { ShieldCheckIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { buildToolJsonLd, type Crumb } from '@/lib/seo';
import { getMoneyTool, toolHref } from '@/lib/tools';
import { AdArea } from './AdArea';
import { Breadcrumbs } from './Breadcrumbs';

export const MONEY_DISCLAIMER =
  'Educational estimates only, not tax, legal or SEBI-registered investment advice. Rates and rules change: check the official source linked on each page or ask a qualified adviser before you act.';

export function ToolPage({ slug, children }: { readonly slug: string; readonly children: ReactNode }) {
  const tool = getMoneyTool(slug);
  const crumbs: Crumb[] = [
    { label: 'Oriz', href: 'https://oriz.in/' },
    { label: 'Money', href: '/' },
    { label: tool.shortName, href: toolHref(slug) },
  ];
  const jsonLd = buildToolJsonLd({
    name: tool.name,
    description: tool.description,
    subpath: toolHref(slug),
    crumbs,
    seo: tool.seo,
  });

  return (
    <article className="space-y-8">
      <Breadcrumbs items={crumbs} />
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{tool.name}</h1>
        <p className="text-muted-foreground">{tool.description}</p>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <ShieldCheckIcon className="size-3.5" aria-hidden="true" />
          Runs in your browser. Nothing you type is uploaded.
        </p>
      </header>

      <section aria-label={`${tool.shortName} tool`} className="space-y-6">
        {children}
      </section>

      {tool.formula.length > 0 && (
        <section aria-labelledby="formula" className="space-y-3">
          <h2 id="formula" className="text-xl font-semibold">
            How it is calculated
          </h2>
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            {tool.formula.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          {tool.sources.length > 0 && (
            <div className="space-y-1 text-sm">
              <p className="font-medium">Official sources</p>
              <ul className="space-y-1">
                {tool.sources.map((s) => (
                  <li key={s.url + s.label}>
                    <a href={s.url} className="underline-offset-4 hover:underline" rel="noopener">
                      {s.label}
                    </a>{' '}
                    <span className="text-muted-foreground">(checked {s.checkedOn})</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <AdArea />

      <section aria-labelledby="how-to" className="space-y-3">
        <h2 id="how-to" className="text-xl font-semibold">
          {tool.seo.howToTitle}
        </h2>
        <ol className="list-decimal space-y-2 pl-5">
          {tool.seo.steps.map((step) => (
            <li key={step.title}>
              <span className="font-medium">{step.title}.</span>{' '}
              <span className="text-muted-foreground">{step.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="faq" className="space-y-3">
        <h2 id="faq" className="text-xl font-semibold">
          Frequently asked questions
        </h2>
        <dl className="space-y-4">
          {tool.seo.faqs.map((faq) => (
            <div key={faq.question}>
              <dt className="font-medium">{faq.question}</dt>
              <dd className="mt-1 text-muted-foreground">{faq.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="rounded-lg border bg-muted/40 p-3 text-sm text-muted-foreground">{MONEY_DISCLAIMER}</p>

      <JsonLd data={jsonLd} />
    </article>
  );
}
