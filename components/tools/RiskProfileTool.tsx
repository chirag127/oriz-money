'use client';

// Risk self-check migrated from oriz-portfolio-lab. Answers stay in page memory only.
import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { QUESTIONS, type RiskProfile, scoreAnswers } from '@/lib/wealth/questionnaire';

const PROFILE_TEXT: Readonly<Record<RiskProfile, string>> = {
  conservative:
    'You put safety first. Portfolios for this profile usually hold mostly deposits, debt funds and gold, with a small equity share.',
  balanced:
    'You accept some ups and downs for steady growth. Portfolios for this profile often split money between equity and debt.',
  growth:
    'You can ride out large falls for long-term growth. Portfolios for this profile usually hold mostly equity, with some debt and gold.',
  aggressive:
    'You aim for maximum long-term growth and can stomach deep falls. Portfolios for this profile are almost all equity.',
};

const PROFILE_NAME: Readonly<Record<RiskProfile, string>> = {
  conservative: 'Conservative',
  balanced: 'Balanced',
  growth: 'Growth',
  aggressive: 'Aggressive',
};

// The old ESG question does not change the score (every option scores 50), so it is left out here.
const SCORED = QUESTIONS.filter((q) => new Set(q.options.map((o) => o.score)).size > 1);

export function RiskProfileTool() {
  const id = useId();
  // Selected option value per question id.
  const [picked, setPicked] = useState<Record<string, string>>({});
  const answers: Record<string, number> = {};
  for (const q of QUESTIONS) {
    const opt = q.options.find((o) => o.value === picked[q.id]);
    if (opt) answers[q.id] = opt.score;
  }
  const answered = SCORED.filter((q) => answers[q.id] !== undefined).length;
  const done = answered === SCORED.length;
  const scored = scoreAnswers(
    Object.fromEntries([...QUESTIONS.map((q) => [q.id, 50]), ...Object.entries(answers)]),
  );

  return (
    <div className="space-y-6">
      <ol className="space-y-5">
        {SCORED.map((q, qi) => (
          <li key={q.id}>
            <fieldset className="space-y-2 rounded-xl border p-4">
              <legend className="px-1 font-medium">
                {qi + 1}. {q.prompt}
              </legend>
              {q.help && <p className="text-sm text-muted-foreground">{q.help}</p>}
              <div className="grid gap-2 sm:grid-cols-2">
                {q.options.map((o) => {
                  const inputId = `${id}-${q.id}-${o.value}`;
                  return (
                    <label
                      key={o.value}
                      htmlFor={inputId}
                      className="flex cursor-pointer items-center gap-2 rounded-md border p-2 text-sm transition-colors hover:bg-muted has-[:checked]:border-primary"
                    >
                      <input
                        type="radio"
                        id={inputId}
                        name={`${id}-${q.id}`}
                        className="accent-primary"
                        checked={picked[q.id] === o.value}
                        onChange={() => setPicked((p) => ({ ...p, [q.id]: o.value }))}
                      />
                      {o.label}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>
      <section aria-live="polite" className="space-y-3 rounded-xl border p-4" data-testid="results">
        <p className="text-sm text-muted-foreground">
          {answered} of {SCORED.length} questions answered.
        </p>
        {done ? (
          <>
            <p className="text-2xl font-bold">
              {PROFILE_NAME[scored.profile]} ({Math.round(scored.riskScore)} out of 100)
            </p>
            <p data-testid="explain">{PROFILE_TEXT[scored.profile]}</p>
            <p className="text-sm text-muted-foreground">
              This is an educational self-check, not a suitability assessment or investment advice.
            </p>
          </>
        ) : (
          <p>Answer every question to see your profile.</p>
        )}
        <Button type="button" variant="outline" onClick={() => setPicked({})}>
          Start again
        </Button>
      </section>
    </div>
  );
}
