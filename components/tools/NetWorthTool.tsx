'use client';

// Private net worth tracker (migrated from oriz-networth). Data lives only in this browser's localStorage;
// export and import a JSON file for backups. Personal data: no AI panel here (privacy floor).
import { DownloadIcon, PlusIcon, Trash2Icon, UploadIcon } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { formatINR, formatPercent } from '@/lib/finance/format';
import {
  addHolding,
  addLiability,
  deleteHolding,
  deleteLiability,
  emptyPortfolio,
  parse,
  serialize,
} from '@/lib/networth/crud';
import { analyze } from '@/lib/networth/networth';
import sample from '@/lib/networth/sample.json';
import type { AssetClass, LiabilityKind, Portfolio } from '@/lib/networth/types';

const STORAGE_KEY = 'oriz-money:networth';

const ASSET_CLASSES: readonly { value: AssetClass; label: string }[] = [
  { value: 'indian-equity', label: 'Indian shares' },
  { value: 'mutual-fund', label: 'Mutual fund' },
  { value: 'us-equity', label: 'US shares or ETF' },
  { value: 'gold', label: 'Gold or SGB' },
  { value: 'silver', label: 'Silver' },
  { value: 'fd', label: 'Fixed deposit' },
  { value: 'rd', label: 'Recurring deposit' },
  { value: 'epf', label: 'EPF' },
  { value: 'ppf', label: 'PPF' },
  { value: 'nps', label: 'NPS' },
  { value: 'savings', label: 'Savings account' },
  { value: 'cash', label: 'Cash or wallet' },
  { value: 'crypto', label: 'Crypto' },
  { value: 'real-estate', label: 'Property' },
  { value: 'bond', label: 'Bond' },
  { value: 'other', label: 'Other' },
];

const LIABILITY_KINDS: readonly { value: LiabilityKind; label: string }[] = [
  { value: 'home-loan', label: 'Home loan' },
  { value: 'car-loan', label: 'Car loan' },
  { value: 'personal-loan', label: 'Personal loan' },
  { value: 'education-loan', label: 'Education loan' },
  { value: 'credit-card', label: 'Credit card' },
  { value: 'other-loan', label: 'Other loan' },
];

const CATEGORY_LABELS: Readonly<Record<string, string>> = {
  equity: 'Equity',
  debt: 'Debt and deposits',
  'gold-silver': 'Gold and silver',
  cash: 'Cash',
  crypto: 'Crypto',
  'real-estate': 'Property',
  other: 'Other',
};

function load(): Portfolio {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? parse(raw) : emptyPortfolio();
  } catch {
    return emptyPortfolio();
  }
}

const num = (s: string): number => {
  const n = Number(s.replace(/[,\s]/g, ''));
  return Number.isFinite(n) ? n : Number.NaN;
};

export function NetWorthTool() {
  const id = useId();
  const [portfolio, setPortfolio] = useState<Portfolio>(emptyPortfolio);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const [hName, setHName] = useState('');
  const [hClass, setHClass] = useState<AssetClass>('mutual-fund');
  const [hQty, setHQty] = useState('1');
  const [hCost, setHCost] = useState('');
  const [hPrice, setHPrice] = useState('');
  const [lName, setLName] = useState('');
  const [lKind, setLKind] = useState<LiabilityKind>('home-loan');
  const [lOwed, setLOwed] = useState('');

  useEffect(() => {
    setPortfolio(load());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, serialize(portfolio));
    } catch {
      setMessage('Could not save in this browser. Export a file to keep your data.');
    }
  }, [portfolio, loaded]);

  const summary = useMemo(() => analyze(portfolio), [portfolio]);

  const addAsset = (): void => {
    const quantity = num(hQty);
    const avgCost = num(hCost);
    const price = hPrice.trim() === '' ? avgCost : num(hPrice);
    if (!hName.trim() || !(quantity > 0) || !(avgCost >= 0) || !(price >= 0)) {
      setMessage('Enter a name, a quantity above 0 and a cost.');
      return;
    }
    const [next] = addHolding(portfolio, {
      name: hName.trim(),
      assetClass: hClass,
      quantity,
      avgCost,
      currentPrice: price,
    });
    setPortfolio(next);
    setHName('');
    setHCost('');
    setHPrice('');
    setHQty('1');
    setMessage(`Added ${hName.trim()}.`);
  };

  const addLoan = (): void => {
    const outstanding = num(lOwed);
    if (!lName.trim() || !(outstanding >= 0)) {
      setMessage('Enter a loan name and the amount you still owe.');
      return;
    }
    const [next] = addLiability(portfolio, { name: lName.trim(), kind: lKind, outstanding });
    setPortfolio(next);
    setLName('');
    setLOwed('');
    setMessage(`Added ${lName.trim()}.`);
  };

  const exportFile = (): void => {
    const blob = new Blob([serialize(portfolio)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'oriz-net-worth.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const importFile = async (file: File): Promise<void> => {
    try {
      setPortfolio(parse(await file.text()));
      setMessage(`Imported ${file.name}.`);
    } catch (err) {
      setMessage(`Could not import: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <div className="space-y-6">
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" data-testid="networth-summary">
        <div className="rounded-xl border bg-primary p-4 text-primary-foreground shadow-xs sm:col-span-2">
          <dt className="text-sm">Net worth</dt>
          <dd className="mt-1 text-3xl font-bold tracking-tight">{formatINR(summary.netWorth)}</dd>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <dt className="text-sm text-muted-foreground">Assets today</dt>
          <dd className="mt-1 text-xl font-semibold">{formatINR(summary.totalCurrent)}</dd>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <dt className="text-sm text-muted-foreground">Loans owed</dt>
          <dd className="mt-1 text-xl font-semibold">{formatINR(summary.totalLiabilities)}</dd>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <dt className="text-sm text-muted-foreground">Gain on cost</dt>
          <dd className="mt-1 text-xl font-semibold">
            {formatINR(summary.absoluteReturn)} ({formatPercent(summary.returnPct * 100)})
          </dd>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <dt className="text-sm text-muted-foreground">Idle cash share</dt>
          <dd className="mt-1 text-xl font-semibold">{formatPercent(summary.idleCashPct * 100)}</dd>
        </div>
      </dl>

      {summary.byCategory.length > 0 && (
        <section aria-labelledby={`${id}-alloc`} className="space-y-2 rounded-xl border p-4">
          <h2 id={`${id}-alloc`} className="text-base font-semibold">
            Allocation by asset type
          </h2>
          <ul className="space-y-2">
            {summary.byCategory.map((s) => (
              <li key={s.key} className="text-sm">
                <div className="flex justify-between">
                  <span>{CATEGORY_LABELS[s.key] ?? s.key}</span>
                  <span className="tabular-nums">
                    {formatINR(s.value)} ({formatPercent(s.weight * 100, 1)})
                  </span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-muted" aria-hidden="true">
                  <div
                    className="h-2 rounded-full bg-primary"
                    style={{ width: `${Math.round(s.weight * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          {summary.concentrationFlags.length > 0 && (
            <p className="text-sm text-muted-foreground">
              Concentration check:{' '}
              {summary.concentrationFlags
                .map((f) => `${f.name} is ${formatPercent(f.weight * 100, 1)}`)
                .join(', ')}{' '}
              of your assets. A single holding above 25% raises risk.
            </p>
          )}
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby={`${id}-add-asset`} className="space-y-3 rounded-xl border p-4">
          <h2 id={`${id}-add-asset`} className="text-base font-semibold">
            Add an asset
          </h2>
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-hn`}>Name</Label>
            <Input
              id={`${id}-hn`}
              value={hName}
              onChange={(e) => setHName(e.target.value)}
              placeholder="For example: Nifty 50 index fund"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-hc`}>Type</Label>
            <NativeSelect
              id={`${id}-hc`}
              value={hClass}
              onChange={(e) => setHClass(e.target.value as AssetClass)}
            >
              {ASSET_CLASSES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="grid gap-1.5">
              <Label htmlFor={`${id}-hq`}>Units</Label>
              <Input
                id={`${id}-hq`}
                inputMode="decimal"
                value={hQty}
                onChange={(e) => setHQty(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={`${id}-hcost`}>Cost per unit (Rs)</Label>
              <Input
                id={`${id}-hcost`}
                inputMode="decimal"
                value={hCost}
                onChange={(e) => setHCost(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={`${id}-hp`}>Price now (Rs)</Label>
              <Input
                id={`${id}-hp`}
                inputMode="decimal"
                value={hPrice}
                onChange={(e) => setHPrice(e.target.value)}
                placeholder="Same as cost"
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            For a deposit or PPF, use 1 unit and the balance as the cost.
          </p>
          <Button type="button" onClick={addAsset}>
            <PlusIcon aria-hidden="true" />
            Add asset
          </Button>
        </section>

        <section aria-labelledby={`${id}-add-loan`} className="space-y-3 rounded-xl border p-4">
          <h2 id={`${id}-add-loan`} className="text-base font-semibold">
            Add a loan
          </h2>
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-ln`}>Name</Label>
            <Input
              id={`${id}-ln`}
              value={lName}
              onChange={(e) => setLName(e.target.value)}
              placeholder="For example: SBI home loan"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-lk`}>Type</Label>
            <NativeSelect
              id={`${id}-lk`}
              value={lKind}
              onChange={(e) => setLKind(e.target.value as LiabilityKind)}
            >
              {LIABILITY_KINDS.map((k) => (
                <option key={k.value} value={k.value}>
                  {k.label}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-lo`}>Amount still owed (Rs)</Label>
            <Input
              id={`${id}-lo`}
              inputMode="decimal"
              value={lOwed}
              onChange={(e) => setLOwed(e.target.value)}
            />
          </div>
          <Button type="button" onClick={addLoan}>
            <PlusIcon aria-hidden="true" />
            Add loan
          </Button>
        </section>
      </div>

      <p role="status" className="min-h-5 text-sm text-muted-foreground">
        {message}
      </p>

      {(portfolio.holdings.length > 0 || portfolio.liabilities.length > 0) && (
        <section aria-labelledby={`${id}-list`} className="space-y-2">
          <h2 id={`${id}-list`} className="text-base font-semibold">
            Your list
          </h2>
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th scope="col" className="px-3 py-2 font-medium">
                    Name
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Value now
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Gain
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {summary.holdings.map((h) => (
                  <tr key={h.id} className="border-t">
                    <th scope="row" className="px-3 py-2 text-left font-medium">
                      {h.name}
                    </th>
                    <td className="px-3 py-2 tabular-nums">{formatINR(h.current)}</td>
                    <td className="px-3 py-2 tabular-nums">{formatINR(h.pnl)}</td>
                    <td className="px-3 py-2 text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setPortfolio(deleteHolding(portfolio, h.id))}
                        aria-label={`Remove ${h.name}`}
                      >
                        <Trash2Icon aria-hidden="true" />
                      </Button>
                    </td>
                  </tr>
                ))}
                {portfolio.liabilities.map((l) => (
                  <tr key={l.id} className="border-t">
                    <th scope="row" className="px-3 py-2 text-left font-medium">
                      {l.name} (loan)
                    </th>
                    <td className="px-3 py-2 tabular-nums">-{formatINR(l.outstanding)}</td>
                    <td className="px-3 py-2" />
                    <td className="px-3 py-2 text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setPortfolio(deleteLiability(portfolio, l.id))}
                        aria-label={`Remove ${l.name}`}
                      >
                        <Trash2Icon aria-hidden="true" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={exportFile}>
          <DownloadIcon aria-hidden="true" />
          Export file
        </Button>
        <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
          <UploadIcon aria-hidden="true" />
          Import file
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          aria-label="Import a net worth file"
          tabIndex={-1}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void importFile(f);
            e.target.value = '';
          }}
        />
        <Button type="button" variant="outline" onClick={() => setPortfolio(parse(JSON.stringify(sample)))}>
          Load sample data
        </Button>
        <Button
          type="button"
          variant="destructive"
          onClick={() => {
            if (window.confirm('Remove everything from this list on this device?'))
              setPortfolio(emptyPortfolio());
          }}
        >
          Clear all
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Private by design: your list is stored only in this browser. No AI is used on this page.
      </p>
    </div>
  );
}
