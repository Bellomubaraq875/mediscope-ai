import { HeartPulse, ListChecks, ShieldAlert, Info } from 'lucide-react';
import type { PossibleCondition } from '@/lib/validation/response-schema';

export function ConditionCard({ condition }: { condition: PossibleCondition }) {
  return (
    <li className="rounded-card border border-line bg-surface p-4 shadow-card">
      <p className="flex items-center gap-2 text-base font-semibold text-ink"><HeartPulse aria-hidden className="shrink-0 text-accent-600" size={18} />{condition.name}</p>
      <p className="mt-1.5 text-sm leading-6 text-ink-soft">{condition.explanation}</p>
    </li>
  );
}

export function RecommendationCard({ recommendation }: { recommendation: string }) {
  return (
    <section aria-labelledby="rec-heading" className="rounded-card border border-brand-100 bg-brand-50 p-5">
      <h3 id="rec-heading" className="flex items-center gap-2 text-base font-semibold text-ink"><ListChecks aria-hidden className="text-brand-700" size={20} />Recommended next steps</h3>
      <p className="mt-2 text-sm leading-7 text-ink">{recommendation}</p>
    </section>
  );
}

export function WarningSigns({ signs }: { signs: string[] }) {
  return (
    <section aria-labelledby="warn-heading" className="rounded-card border border-medium-line bg-medium-bg p-5">
      <h3 id="warn-heading" className="flex items-center gap-2 text-base font-semibold text-ink"><ShieldAlert aria-hidden className="text-medium-fg" size={20} />Seek urgent care if you notice</h3>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-6 text-ink marker:text-medium-fg">
        {signs.map((s) => <li key={s}>{s}</li>)}
      </ul>
    </section>
  );
}

export function MedicalDisclaimer({ text }: { text: string }) {
  return (
    <aside aria-label="Medical disclaimer" className="flex items-start gap-2 rounded-card bg-canvas p-4 text-xs leading-5 text-ink-muted">
      <Info aria-hidden className="mt-0.5 shrink-0" size={15} />
      <p>{text}</p>
    </aside>
  );
}
