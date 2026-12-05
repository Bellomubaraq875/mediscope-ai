import type { UseFormRegisterReturn } from 'react-hook-form';
import { SEVERITIES } from '@/lib/validation/assessment-schema';

const copy: Record<(typeof SEVERITIES)[number], { label: string; hint: string }> = {
  mild: { label: 'Mild', hint: 'Noticeable, but I can carry on as usual' },
  moderate: { label: 'Moderate', hint: 'Disrupting my day' },
  severe: { label: 'Severe', hint: 'Hard to function or very distressing' },
};

export function SeveritySelector({ register, error }: { register: UseFormRegisterReturn; error?: string }) {
  return (
    <fieldset aria-describedby={error ? 'severity-error' : undefined}>
      <legend className="mb-2 text-sm font-semibold text-ink">How severe is it?</legend>
      <div className="grid gap-3 sm:grid-cols-3">
        {SEVERITIES.map((value) => (
          <label key={value} className="relative cursor-pointer">
            <input type="radio" value={value} {...register} className="peer sr-only" />
            <span className="block h-full rounded-control border border-line-strong bg-surface p-3.5 transition-colors hover:border-ink-muted peer-checked:border-brand-600 peer-checked:bg-brand-50 peer-checked:ring-2 peer-checked:ring-brand-600/30 peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-600">
              <span className="block text-sm font-semibold text-ink">{copy[value].label}</span>
              <span className="mt-0.5 block text-xs leading-5 text-ink-muted">{copy[value].hint}</span>
            </span>
          </label>
        ))}
      </div>
      {error && <p id="severity-error" role="alert" className="mt-2 text-sm text-high-fg">{error}</p>}
    </fieldset>
  );
}
