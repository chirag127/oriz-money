// Every calculator page. Other tool kinds have their own static route (app/net-worth/ and so on), so this
// route ships only the calculator UI.
import type { Metadata } from 'next';
import { ToolPage } from '@/components/shell/ToolPage';
import { CalculatorTool } from '@/components/tools/CalculatorTool';
import { toolMetadata } from '@/lib/page-meta';
import { getMoneyTool, MONEY_TOOLS } from '@/lib/tools';

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return MONEY_TOOLS.filter((t) => t.kind === 'calculator').map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return toolMetadata(slug);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = getMoneyTool(slug);
  return (
    <ToolPage slug={slug}>
      <CalculatorTool slug={slug} toolName={tool.name} />
    </ToolPage>
  );
}
