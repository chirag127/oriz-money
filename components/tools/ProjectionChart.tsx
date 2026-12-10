'use client';

// Loaded only through next/dynamic from ProjectionTool, so recharts stays out of the first-load bundle.
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatINRCompact } from '@/lib/finance/format';

export interface ProjectionPoint {
  readonly year: number;
  readonly steady: number;
  readonly p10: number;
  readonly p50: number;
  readonly p90: number;
}

export default function ProjectionChart({ data }: { readonly data: readonly ProjectionPoint[] }) {
  const rows = data.map((d) => ({ ...d, band: [d.p10, d.p90] as [number, number] }));
  return (
    <div
      className="h-72 w-full"
      role="img"
      aria-label="Chart of projected wealth by year with a range of outcomes"
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="year" stroke="var(--muted-foreground)" fontSize={12} />
          <YAxis
            stroke="var(--muted-foreground)"
            fontSize={12}
            tickFormatter={(v: number) => formatINRCompact(v)}
            width={80}
          />
          <Tooltip
            formatter={(v) =>
              Array.isArray(v)
                ? v.map((x) => formatINRCompact(Number(x))).join(' to ')
                : formatINRCompact(Number(v))
            }
            labelFormatter={(l) => `Year ${l}`}
            contentStyle={{
              background: 'var(--popover)',
              border: '1px solid var(--border)',
              color: 'var(--popover-foreground)',
            }}
          />
          <Area
            dataKey="band"
            name="10% to 90% range"
            fill="var(--muted-foreground)"
            fillOpacity={0.2}
            stroke="none"
          />
          <Line dataKey="p50" name="Middle case" stroke="var(--foreground)" dot={false} strokeWidth={2} />
          <Line
            dataKey="steady"
            name="Steady return"
            stroke="var(--muted-foreground)"
            strokeDasharray="5 4"
            dot={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
