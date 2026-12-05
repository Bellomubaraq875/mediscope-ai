import { Siren } from 'lucide-react';

/** Always rendered from deterministic safety-rule text, never from model output. */
export function EmergencyBanner({ guidance, source }: { guidance: string; source?: 'browser' | 'server' }) {
  return (
    <div role="alert" data-testid="emergency-banner" className="rounded-card border-2 border-high-fg bg-high-bg p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <Siren aria-hidden className="mt-0.5 shrink-0 text-high-fg" size={26} />
        <div>
          <h2 className="text-lg font-bold text-high-fg">This may be an emergency. Get help now.</h2>
          <p className="mt-2 text-base leading-7 text-ink">{guidance}</p>
          <p className="mt-3 text-xs leading-5 text-ink-soft">
            {source === 'browser' ? 'This warning was produced by built-in safety rules while your assessment is being prepared.' : 'This warning was produced by built-in safety rules, not by the AI model. It cannot detect every emergency, and the absence of a warning never means there is no emergency.'}
          </p>
        </div>
      </div>
    </div>
  );
}
