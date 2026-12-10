import type { Metadata } from 'next';
import { ToolPage } from '@/components/shell/ToolPage';
import { RiskProfileTool } from '@/components/tools/RiskProfileTool';
import { toolMetadata } from '@/lib/page-meta';

export const metadata: Metadata = toolMetadata('risk-profile');

export default function Page() {
  return (
    <ToolPage slug="risk-profile">
      <RiskProfileTool />
    </ToolPage>
  );
}
