import {
  type BreadcrumbItem,
  breadcrumbListJsonLd,
  buildMetadata,
  type FaqItem,
  faqPageJsonLd,
  type HowToStepInput,
  howToJsonLd,
  type JsonLdObject,
  type SiteConfig,
  webApplicationJsonLd,
  webSiteJsonLd,
} from '@chirag127/seo';
import type { Metadata } from 'next';

export const BASE_PATH = '/money';

export const SITE: SiteConfig = {
  name: 'Oriz Money',
  url: 'https://oriz.in/money/',
  tagline: 'Free India money calculators that run in your browser.',
  description:
    'Free India money calculators on oriz.in/money: income tax for tax year 2026-27, salary in-hand, HRA, capital gains, SIP, EMI, PPF, EPF, NPS, FD, FIRE, a private net worth tracker and a wealth projection. No sign-up. Your numbers stay on your device.',
  locale: 'en_IN',
  defaultOgImage: 'favicon.svg',
  icons: {
    icon: [{ url: '/money/favicon.svg', type: 'image/svg+xml' }],
  },
  manifest: 'manifest.webmanifest',
};

export interface Crumb {
  readonly label: string;
  readonly href: string;
}

export interface ToolSeoContent {
  readonly howToTitle: string;
  readonly steps: readonly { readonly title: string; readonly text: string }[];
  readonly faqs: readonly FaqItem[];
}

/** `/sip/` becomes `/money/sip/`. Used for canonical URLs; next/link adds the base path itself. */
export function moneyPath(subpath: string): string {
  const clean = subpath.startsWith('/') ? subpath : `/${subpath}`;
  if (clean === '/') return `${BASE_PATH}/`;
  const withSlash = clean.endsWith('/') ? clean : `${clean}/`;
  return `${BASE_PATH}${withSlash}`;
}

export function absoluteMoneyUrl(subpath: string): string {
  return new URL(moneyPath(subpath), 'https://oriz.in').href;
}

export function buildMoneyMetadata(input: {
  readonly title: string;
  readonly description: string;
  readonly subpath: string;
  readonly noindex?: boolean;
  readonly keywords?: readonly string[];
}): Metadata {
  return buildMetadata({
    site: SITE,
    page: {
      title: input.title,
      description: input.description,
      path: moneyPath(input.subpath),
      noindex: input.noindex,
      keywords: input.keywords,
    },
  });
}

export function buildToolJsonLd(input: {
  readonly name: string;
  readonly description: string;
  readonly subpath: string;
  readonly crumbs: readonly Crumb[];
  readonly seo: ToolSeoContent;
}): readonly JsonLdObject[] {
  const url = absoluteMoneyUrl(input.subpath);
  const breadcrumbItems: BreadcrumbItem[] = input.crumbs.map((c) => ({
    name: c.label,
    url: c.href.startsWith('http') ? c.href : absoluteMoneyUrl(c.href),
  }));
  const steps: HowToStepInput[] = input.seo.steps.map((s) => ({ name: s.title, text: s.text }));
  return [
    webApplicationJsonLd({
      name: `${input.name} | ${SITE.name}`,
      description: input.description,
      url,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Any (Web Browser)',
      price: '0',
      priceCurrency: 'INR',
    }),
    howToJsonLd({
      name: input.seo.howToTitle,
      description: input.description,
      url,
      tools: [`${input.name} by Oriz`],
      steps,
    }),
    faqPageJsonLd(input.seo.faqs),
    breadcrumbListJsonLd(breadcrumbItems),
  ];
}

export function buildHomeJsonLd(): readonly JsonLdObject[] {
  return [
    webSiteJsonLd({ name: SITE.name, url: SITE.url, description: SITE.description, inLanguage: 'en-IN' }),
  ];
}
