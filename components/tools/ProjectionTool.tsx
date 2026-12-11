'use client';

// Wealth projection migrated from oriz-portfolio-lab: steady case plus a seeded Monte Carlo range.
import dynamic from 'next/dynamic';
import { useId, useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatINR } from '@/lib/finance/format';
import { monteCarlo, projectDeterministic } from '@/lib/wealth/projection';
import { AiPanel } from './ai/AiPanel';
import type { ProjectionPoint } from './ProjectionChart';

const ProjectionChart = dynamic(() => import('./ProjectionChart'), {
  ssr: false,
  loading: () => <p className="h-72 text-sm text-muted-foreground">Loading the chart…</p>,
});

interface Inputs {
  start: string;
  monthly: string;
  ret: string;
  vol: string;
  years: string;
}

const DEFAULTS: Inputs = { start: '500000', monthly: '20000', ret: '11', vol: '16', years: '20' };

function toNum(s: string, min: number, max: number): number | null {
  const n = Number(s.replace(/[,\s]/g, ''));
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}

export function ProjectionTool() {
  const id = useId();
  const [inp, setInp] = useState<Inputs>(DEFAULTS);
  const start = toNum(inp.start, 0, 1e11);
  const monthly = toNum(inp.monthly, 0, 1e9);
  const ret = toNum(inp.ret, -20, 40);
  const vol = toNum(inp.vol, 0, 60);
  const years = toNum(inp.years, 1, 50);
  const valid = start !== null && monthly !== null && ret !== null && vol !== null && years !== null;

  const data = useMemo<ProjectionPoint[]>(() => {
    if (!valid) return [];
    const y = Math.round(years);
    const steady = projectDeterministic(start, monthly, ret / 100, y);
    const mc = monteCarlo(start, monthly, ret / 100, vol / 100, y, 1000, 42);
    return steady.map((s, i) => ({
      year: s.year,
      steady: Math.round(s.value),
      p10: Math.round(mc[i]?.p10 ?? 0),
      p50: Math.round(mc[i]?.p50 ?? 0),
      p90: Math.round(mc[i]?.p90 ?? 0),
    }));
  }, [valid, start, monthly, ret, vol, years]);

  const last = data[data.length - 1];
  const invested = valid ? start + monthly * 12 * Math.round(years) : 0;
  const field = (key: keyof Inputs, label: string, hint?: string) => (
    <div className="grid gap-1.5">
      <Label htmlFor={`${id}-${key}`}>{label}</Label>
      <Input
        id={`${id}-${key}`}
        inputMode="decimal"
        value={inp[key]}
        aria-describedby={hint ? `${id}-${key}-hint` : undefined}
        onChange={(e) => setInp((p) => ({ ...p, [key]: e.target.value }))}
      />
      {hint && (
        <p id={`${id}-${key}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-5">
        {field('start', 'Starting amount (Rs)')}
        {field('monthly', 'Monthly investment (Rs)')}
        {field('ret', 'Expected yearly return (%)')}
        {field('vol', 'Volatility (%)', 'Yearly ups and downs. Indian equity is often 15% to 20%.')}
        {field('years', 'Years')}
      </div>
      {!valid && (
        <p role="alert" className="text-sm text-destructive">
          Check the numbers: years from 1 to 50, return from -20% to 40%, volatility from 0% to 60%.
        </p>
      )}
      {valid && last && (
        <>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" data-testid="results">
            <div className="rounded-xl border bg-primary p-4 text-primary-foreground sm:col-span-2">
              <dt className="text-sm">Middle case after {last.year} years</dt>
              <dd className="mt-1 text-3xl font-bold tracking-tight">{formatINR(last.p50)}</dd>
            </div>
            <div className="rounded-xl border p-4">
              <dt className="text-sm text-muted-foreground">Bad case (10%)</dt>
              <dd className="mt-1 text-xl font-semibold">{formatINR(last.p10)}</dd>
            </div>
            <div className="rounded-xl border p-4">
              <dt className="text-sm text-muted-foreground">Good case (90%)</dt>
              <dd className="mt-1 text-xl font-semibold">{formatINR(last.p90)}</dd>
            </div>
            <div className="rounded-xl border p-4">
              <dt className="text-sm text-muted-foreground">Steady return</dt>
              <dd className="mt-1 text-xl font-semibold">{formatINR(last.steady)}</dd>
            </div>
            <div className="rounded-xl border p-4">
              <dt className="text-sm text-muted-foreground">Total you put in</dt>
              <dd className="mt-1 text-xl font-semibold">{formatINR(invested)}</dd>
            </div>
          </dl>
          <div className="rounded-xl border p-4">
            <h2 className="mb-3 text-base font-semibold">Projected value by year</h2>
            <ProjectionChart data={data} />
          </div>
          <div className="rounded-xl border p-4" data-testid="explain">
            <h3 className="text-sm font-semibold">What this means</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              <li>
                You put in {formatINR(invested)}. In half of 1,000 simulated markets the value ended above{' '}
                {formatINR(last.p50)}.
              </li>
              <li>
                In 1 out of 10 simulations it ended below {formatINR(last.p10)}, and in 1 out of 10 above{' '}
                {formatINR(last.p90)}.
              </li>
              <li>This is a model with assumed returns, not a forecast or a promise.</li>
            </ul>
          </div>
          <AiPanel
            feature="money-wealth-explain"
            context={[
              'Calculator: Wealth projection (Monte Carlo)',
              `Years: ${last.year}`,
              `Total invested: ${formatINR(invested)}`,
              `Steady return value: ${formatINR(last.steady)}`,
              `10th percentile: ${formatINR(last.p10)}`,
              `Median: ${formatINR(last.p50)}`,
              `90th percentile: ${formatINR(last.p90)}`,
            ].join('\n')}
          />
        </>
      )}
    </div>
  );
}
