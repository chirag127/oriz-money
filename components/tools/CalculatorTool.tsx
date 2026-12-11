'use client';

// Renders any calculator from its config (lib/finance/registry.ts). Inputs stay on the device and are mirrored into
// the URL hash so a result can be shared. Below the result: no-AI template sentences, then an optional AI panel.
import { RotateCcwIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { explainResult, resultContext } from '@/lib/explain';
import { defaultRaw, type Field, parseValues } from '@/lib/finance/calculators';
import { readHashParams, writeHashParams } from '@/lib/finance/format';
import { findCalculator } from '@/lib/finance/registry';
import { AiPanel } from './ai/AiPanel';

export function CalculatorTool({ slug, toolName }: { readonly slug: string; readonly toolName: string }) {
  const config = findCalculator(slug);
  if (!config) throw new Error(`No calculator config for "${slug}"`);
  const [raw, setRaw] = useState<Record<string, string>>(() => defaultRaw(config));
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const fromHash = readHashParams();
    setRaw((prev) => {
      const next = { ...prev };
      for (const f of config.fields) {
        const value = fromHash[f.name];
        if (typeof value === 'string') next[f.name] = value;
      }
      return next;
    });
    setLoaded(true);
  }, [config]);

  useEffect(() => {
    if (loaded) writeHashParams(raw);
  }, [raw, loaded]);

  const { values, errors } = useMemo(() => parseValues(config, raw), [config, raw]);
  const output = useMemo(
    () => (errors.length === 0 ? config.compute(values) : null),
    [config, values, errors],
  );
  const sentences = output ? explainResult(slug, output) : [];
  const errorFor = new Map(errors.map((e) => [e.name, e.message]));
  const idFor = (name: string): string => `${slug}-${name}`;
  const update = (name: string, value: string): void => setRaw((prev) => ({ ...prev, [name]: value }));

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <section
          aria-labelledby={`${slug}-inputs`}
          className="rounded-xl border bg-card p-4 shadow-xs sm:p-6"
        >
          <h2 id={`${slug}-inputs`} className="text-lg font-semibold tracking-tight">
            Your numbers
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Results update as you type.</p>
          <form noValidate onSubmit={(e) => e.preventDefault()} className="mt-5 flex flex-col gap-5">
            {config.fields.map((field) => (
              <FieldControl
                key={field.name}
                field={field}
                id={idFor(field.name)}
                value={raw[field.name] ?? ''}
                error={errorFor.get(field.name)}
                onChange={(value) => update(field.name, value)}
              />
            ))}
            <div>
              <Button type="button" variant="outline" onClick={() => setRaw(defaultRaw(config))}>
                <RotateCcwIcon aria-hidden="true" />
                Reset to example values
              </Button>
            </div>
          </form>
        </section>

        <section aria-labelledby={`${slug}-results`} className="flex min-w-0 flex-col gap-4">
          <h2 id={`${slug}-results`} className="text-lg font-semibold tracking-tight">
            Results
          </h2>
          {errors.length > 0 && (
            <div role="alert" className="rounded-lg border border-destructive/50 p-4 text-sm">
              <p className="font-medium text-destructive">
                Fix {errors.length === 1 ? 'this entry' : `these ${errors.length} entries`} to see results
              </p>
              <ul className="mt-1 list-disc pl-5">
                {errors.map((e) => (
                  <li key={e.name}>
                    <a href={`#${idFor(e.name)}`} className="underline">
                      {e.label}: {e.message}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {output?.error && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/50 p-4 text-sm text-destructive"
            >
              {output.error}
            </div>
          )}
          {output && !output.error && (
            <>
              <dl className="grid gap-3 sm:grid-cols-2" aria-live="polite" data-testid="results">
                {output.summary.map((item, i) => (
                  <div
                    key={item.label}
                    className={
                      i === 0
                        ? 'rounded-xl border bg-primary p-4 text-primary-foreground shadow-xs sm:col-span-2'
                        : 'rounded-xl border bg-card p-4 text-card-foreground shadow-xs'
                    }
                  >
                    <dt className={i === 0 ? 'text-sm' : 'text-sm text-muted-foreground'}>{item.label}</dt>
                    <dd
                      className={
                        i === 0 ? 'mt-1 text-3xl font-bold tracking-tight' : 'mt-1 text-xl font-semibold'
                      }
                    >
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
              {sentences.length > 0 && (
                <div className="rounded-xl border p-4" data-testid="explain">
                  <h3 className="text-sm font-semibold">What this means</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                    {sentences.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
              {output.notes && output.notes.length > 0 && (
                <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  {output.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              )}
              {output.tables?.map((table) => (
                <details
                  key={table.caption}
                  className="rounded-xl border bg-card text-card-foreground shadow-xs"
                >
                  <summary className="cursor-pointer rounded-xl px-4 py-3 text-sm font-medium outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50">
                    {table.caption}
                  </summary>
                  <div className="overflow-x-auto border-t px-2 pb-2">
                    <table className="w-full text-sm">
                      <caption className="sr-only">{table.caption}</caption>
                      <thead>
                        <tr>
                          {table.columns.map((col) => (
                            <th
                              key={col}
                              scope="col"
                              className="px-2 py-2 text-left font-medium text-muted-foreground"
                            >
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {table.rows.map((row) => (
                          <tr key={row.join('|')} className="border-t">
                            {row
                              .map((cell, j) => ({ cell, col: table.columns[j] ?? cell }))
                              .map(({ cell, col }, k) =>
                                k === 0 ? (
                                  <th key={col} scope="row" className="px-2 py-1.5 text-left font-medium">
                                    {cell}
                                  </th>
                                ) : (
                                  <td key={col} className="px-2 py-1.5 tabular-nums">
                                    {cell}
                                  </td>
                                ),
                              )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              ))}
            </>
          )}
        </section>
      </div>
      {output && !output.error && (
        <AiPanel feature="money-explain" context={resultContext(toolName, output)} />
      )}
    </div>
  );
}

interface FieldControlProps {
  readonly field: Field;
  readonly id: string;
  readonly value: string;
  readonly error: string | undefined;
  readonly onChange: (value: string) => void;
}

function FieldControl({ field, id, value, error, onChange }: FieldControlProps) {
  const hintId = field.hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  const hint = field.hint ? (
    <p className="text-sm text-muted-foreground" id={hintId}>
      {field.hint}
    </p>
  ) : null;
  const errorText = error ? (
    <p className="text-sm font-medium text-destructive" id={errorId}>
      Error: {error}
    </p>
  ) : null;

  if (field.kind === 'checkbox') {
    return (
      <div className="grid gap-1.5">
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            className="size-4 shrink-0 accent-primary"
            id={id}
            checked={value === '1'}
            aria-describedby={describedBy}
            onChange={(e) => onChange(e.target.checked ? '1' : '0')}
          />
          <Label htmlFor={id} className="font-normal">
            {field.label}
          </Label>
        </div>
        {hint}
      </div>
    );
  }

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{field.label}</Label>
      {hint}
      {errorText}
      {field.kind === 'select' ? (
        <NativeSelect
          id={id}
          value={value}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
        >
          {field.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </NativeSelect>
      ) : field.kind === 'textarea' ? (
        <Textarea
          className="font-mono"
          id={id}
          value={value}
          rows={6}
          spellCheck={false}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}
