'use client';

import { SiteShell as KitShell, type SiteFooterProps, type SiteNav } from '@chirag127/layout';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

interface MoneyShellProps {
  readonly nav: SiteNav;
  readonly footer: Omit<SiteFooterProps, 'linkComponent'>;
  readonly brandIcon: ReactNode;
  readonly children: ReactNode;
}

/** Client wrapper around the oriz-kit shell: reads the current path (without the /money base path) and passes next/link. */
export function MoneyShell({ nav, footer, brandIcon, children }: MoneyShellProps) {
  const pathname = usePathname() ?? '/';
  return (
    <div className="oriz-shell">
      <KitShell
        brand={{ name: 'Oriz Money', href: '/', icon: brandIcon }}
        nav={nav}
        currentPath={pathname}
        linkComponent={Link}
        footer={footer}
        search={false}
        mainClassName="block"
      >
        {children}
      </KitShell>
    </div>
  );
}
