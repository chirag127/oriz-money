'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GLOSSARY } from '@/lib/glossary';
import { toolHref } from '@/lib/tools';

export function GlossaryTool() {
  const id = useId();
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const terms = needle
    ? GLOSSARY.filter(
        (t) => t.term.toLowerCase().includes(needle) || t.meaning.toLowerCase().includes(needle),
      )
    : GLOSSARY;
  return (
    <div className="space-y-4">
      <div className="grid max-w-md gap-1.5">
        <Label htmlFor={`${id}-q`}>Search terms</Label>
        <Input
          id={`${id}-q`}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="For example: rebate"
        />
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {terms.length} {terms.length === 1 ? 'term' : 'terms'}
      </p>
      <dl className="grid gap-3 sm:grid-cols-2">
        {terms.map((t) => (
          <div key={t.term} className="rounded-xl border p-4">
            <dt className="font-semibold">{t.term}</dt>
            <dd className="mt-1 text-sm text-muted-foreground">{t.meaning}</dd>
            {t.tool && (
              <dd className="mt-2 text-sm">
                <Link href={toolHref(t.tool)} className="underline-offset-4 hover:underline">
                  Open the related calculator
                </Link>
              </dd>
            )}
          </div>
        ))}
      </dl>
    </div>
  );
}
