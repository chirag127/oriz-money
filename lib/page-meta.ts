import type { Metadata } from 'next';
import { buildMoneyMetadata } from './seo';
import { getMoneyTool, toolHref } from './tools';

export function toolMetadata(slug: string): Metadata {
  const tool = getMoneyTool(slug);
  return buildMoneyMetadata({
    title: tool.name,
    description: tool.description,
    subpath: toolHref(slug),
    keywords: tool.keywords,
  });
}
