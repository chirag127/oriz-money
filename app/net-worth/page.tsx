import type { Metadata } from 'next';
import { ToolPage } from '@/components/shell/ToolPage';
import { NetWorthTool } from '@/components/tools/NetWorthTool';
import { toolMetadata } from '@/lib/page-meta';

export const metadata: Metadata = toolMetadata('net-worth');

export default function Page() {
  return (
    <ToolPage slug="net-worth">
      <NetWorthTool />
    </ToolPage>
  );
}
