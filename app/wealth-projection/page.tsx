import type { Metadata } from 'next';
import { ToolPage } from '@/components/shell/ToolPage';
import { ProjectionTool } from '@/components/tools/ProjectionTool';
import { toolMetadata } from '@/lib/page-meta';

export const metadata: Metadata = toolMetadata('wealth-projection');

export default function Page() {
  return (
    <ToolPage slug="wealth-projection">
      <ProjectionTool />
    </ToolPage>
  );
}
