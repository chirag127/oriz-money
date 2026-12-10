import type { MetadataRoute } from 'next';
import { absoluteMoneyUrl } from '@/lib/seo';
import { MONEY_TOOLS, toolHref } from '@/lib/tools';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const paths = ['/', ...MONEY_TOOLS.map((t) => toolHref(t.slug)), '/privacy/'];
  return paths.map((p) => ({ url: absoluteMoneyUrl(p), lastModified }));
}
