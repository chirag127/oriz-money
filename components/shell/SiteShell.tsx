// Server component: builds the sidebar from lib/tools.ts at build time. Header, sidebar, drawer and footer come
// from @chirag127/layout (oriz-kit). Nothing in the shell is sticky.
import type { NavGroup, SiteNav } from '@chirag127/layout';
import type { ReactNode } from 'react';
import { MONEY_GROUPS, MONEY_TOOLS, toolHref } from '@/lib/tools';
import { GROUP_ICONS } from './icons';
import { MoneyShell } from './MoneyShell';

const groups: NavGroup[] = MONEY_GROUPS.map((group, index) => {
  const Icon = GROUP_ICONS[group.id];
  return {
    title: group.title,
    icon: <Icon aria-hidden="true" />,
    defaultOpen: index < 2,
    items: MONEY_TOOLS.filter((t) => t.group === group.id).map((t) => ({
      title: t.shortName,
      href: toolHref(t.slug),
    })),
  };
});

const NAV: SiteNav = {
  label: 'Money tools',
  items: [{ title: 'All money tools', href: '/' }],
  groups,
  bottomItems: [
    { title: 'Privacy', href: '/privacy/' },
    { title: 'AI settings', href: 'https://oriz.in/settings/' },
  ],
};

const BRAND_ICON = (
  <span
    className="grid size-7 place-items-center rounded-md bg-primary text-sm font-bold text-primary-foreground"
    aria-hidden="true"
  >
    ₹
  </span>
);

export function SiteShell({ children }: { readonly children: ReactNode }) {
  const year = new Date().getFullYear();
  return (
    <MoneyShell
      nav={NAV}
      brandIcon={BRAND_ICON}
      footer={{
        brandName: 'Oriz Money',
        tagline:
          'Free India money calculators that run in your browser. Educational estimates only, not tax or investment advice.',
        columns: [
          ...MONEY_GROUPS.slice(0, 4).map((group) => ({
            title: group.title,
            items: MONEY_TOOLS.filter((t) => t.group === group.id)
              .slice(0, 6)
              .map((t) => ({ title: t.shortName, href: toolHref(t.slug) })),
          })),
          {
            title: 'More',
            items: [
              { title: 'Net worth tracker', href: '/net-worth/' },
              { title: 'Privacy policy', href: '/privacy/' },
              { title: 'Oriz home', href: 'https://oriz.in/' },
              { title: 'Source code (MIT)', href: 'https://github.com/chirag127/oriz-money' },
            ],
          },
        ],
        bottom: `© ${year} Oriz by Chirag Singhal. Not tax, legal or SEBI-registered investment advice.`,
      }}
    >
      {children}
    </MoneyShell>
  );
}
