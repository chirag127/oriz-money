import { JsonLd } from '@chirag127/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import { GROUP_ICONS } from '@/components/shell/icons';
import { MONEY_DISCLAIMER } from '@/components/shell/ToolPage';
import { absoluteMoneyUrl, buildHomeJsonLd, buildMoneyMetadata, SITE } from '@/lib/seo';
import { MONEY_GROUPS, MONEY_TOOLS, toolHref } from '@/lib/tools';

export const metadata: Metadata = buildMoneyMetadata({
  title: 'Free India money calculators in your browser',
  description: SITE.description ?? '',
  subpath: '/',
});

export default function HomePage() {
  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Oriz money tools',
    itemListElement: MONEY_TOOLS.map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: t.name,
      url: absoluteMoneyUrl(toolHref(t.slug)),
    })),
  };
  return (
    <>
      <section className="space-y-3 py-4">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Free India money calculators in your browser
        </h1>
        <p className="max-w-3xl text-lg text-muted-foreground">
          Income tax for tax year 2026-27, take-home salary, capital gains, SIP, EMI, PPF, EPF, NPS, FIRE and
          a private net worth tracker. No sign-up. Your numbers stay on your device.
        </p>
      </section>
      {MONEY_GROUPS.map((group) => {
        const Icon = GROUP_ICONS[group.id];
        return (
          <section key={group.id} aria-labelledby={`g-${group.id}`} className="mt-6 space-y-3">
            <div>
              <h2 id={`g-${group.id}`} className="flex items-center gap-2 text-xl font-semibold">
                <Icon className="size-5" aria-hidden="true" />
                {group.title}
              </h2>
              <p className="text-sm text-muted-foreground">{group.description}</p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {MONEY_TOOLS.filter((t) => t.group === group.id).map((t) => (
                <li key={t.slug}>
                  <Link
                    href={toolHref(t.slug)}
                    className="flex h-full flex-col gap-2 rounded-xl border bg-card p-4 shadow-xs transition-colors hover:bg-muted"
                  >
                    <span className="font-semibold">{t.shortName}</span>
                    <span className="text-sm text-muted-foreground">{t.description}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <p className="mt-8 rounded-lg border bg-muted/40 p-3 text-sm text-muted-foreground">
        {MONEY_DISCLAIMER}
      </p>
      <JsonLd data={[...buildHomeJsonLd(), itemList]} />
    </>
  );
}
